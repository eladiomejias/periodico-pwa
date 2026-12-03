const cheerio = require("cheerio");

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://efe.com/espana/";
const BASE_URL = "https://efe.com";

function extractEfeArticles(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $(".elementor-widget-theme-post-title").each((_, widget) => {
        const titleWidget = $(widget);
        const link = titleWidget.find("a[href]").first().attr("href");
        const title = titleWidget.text().replace(/\s+/g, " ").trim();
        if (!link || !title) return;

        const url = new URL(link, BASE_URL).toString();
        if (!url.startsWith(BASE_URL + "/") || seenUrls.has(url)) return;
        seenUrls.add(url);

        const card = titleWidget.closest(".e-con-inner");
        const image = card.find(".elementor-widget-theme-post-featured-image img").first();
        const description = card.find(".elementor-widget-theme-post-excerpt").first()
            .text().replace(/\s+/g, " ").trim();

        news.push({
            title,
            image: image.attr("src") || image.attr("data-src") || "",
            description: description.length > 280
                ? description.slice(0, 277).trimEnd() + "..."
                : description,
            url,
            author: "EFE"
        });
    });

    return news;
}

exports.extractEfeArticles = extractEfeArticles;
exports.handler = async (event) => {
    if (event.httpMethod !== "GET") {
        return {
            statusCode: 405,
            headers: { ...JSON_HEADERS, Allow: "GET" },
            body: JSON.stringify({ error: "Method not allowed" })
        };
    }

    try {
        const response = await fetch(SOURCE_URL);
        if (!response.ok) {
            throw new Error("EFE returned HTTP " + response.status);
        }

        const news = extractEfeArticles(await response.text());
        if (news.length === 0) {
            throw new Error("No articles were found on EFE's Spain page");
        }

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load EFE headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve EFE headlines" })
        };
    }
};
