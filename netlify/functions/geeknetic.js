const cheerio = require("cheerio");
const { decodeHTML } = require("entities");

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://www.geeknetic.es/";
const BASE_URL = "https://www.geeknetic.es";

function extractGeekneticArticles(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $(".article-list-block .item").each((_, node) => {
        const item = $(node);
        const link = item.find(".item-content h3 a").first();
        const href = link.attr("href");
        if (!href) return;
        const url = new URL(href, BASE_URL).toString();
        if (seenUrls.has(url)) return;
        seenUrls.add(url);

        const title = decodeHTML(link.text()).replace(/\s+/g, " ").trim();
        if (!title) return;

        const rawDescription = decodeHTML(item.find(".item-content p").first().text());
        const description = rawDescription.replace(/\s+/g, " ").trim();
        const image = item.find(".item-header img").first().attr("src") || "";

        news.push({
            title,
            image: image ? new URL(image, BASE_URL).toString() : "",
            description: description.length > 280
                ? description.slice(0, 277).trimEnd() + "..."
                : description,
            url,
            author: "Geeknetic"
        });
    });

    return news;
}

exports.extractGeekneticArticles = extractGeekneticArticles;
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
            throw new Error("Geeknetic returned HTTP " + response.status);
        }

        const news = extractGeekneticArticles(await response.text());
        if (news.length === 0) {
            throw new Error("No articles were found on Geeknetic's homepage");
        }

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load Geeknetic headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve Geeknetic headlines" })
        };
    }
};
