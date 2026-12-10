const cheerio = require("cheerio");
const { decodeHTML } = require("entities");

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://meridiano.net/";
const BASE_URL = "https://meridiano.net";

function extractMeridianoArticles(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $("article.nota").each((_, node) => {
        const card = $(node);
        const link = card.find(".nota__titulo-item a, .nota__titulo a").first();
        const href = link.attr("href");
        if (!href) return;

        const url = new URL(href, BASE_URL).toString();
        if (!url.startsWith(BASE_URL + "/") || seenUrls.has(url)) return;
        seenUrls.add(url);

        const title = decodeHTML(link.text()).replace(/\s+/g, " ").trim();
        if (!title) return;

        const image = card.find(".nota__media img, .nota__media amp-img").first().attr("src") || "";
        const rawDescription = decodeHTML(card.find(".nota__introduccion").first().text());
        const description = rawDescription.replace(/\s+/g, " ").trim();

        news.push({
            title,
            image: image ? new URL(image, BASE_URL).toString() : "",
            description: description.length > 280
                ? description.slice(0, 277).trimEnd() + "..."
                : description,
            url,
            author: "Meridiano"
        });
    });

    return news;
}

exports.extractMeridianoArticles = extractMeridianoArticles;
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
            throw new Error("Meridiano returned HTTP " + response.status);
        }

        const news = extractMeridianoArticles(await response.text());
        if (news.length === 0) {
            throw new Error("No articles were found on Meridiano's homepage");
        }

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load Meridiano headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve Meridiano headlines" })
        };
    }
};
