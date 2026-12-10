const cheerio = require("cheerio");

const ENRICH_LIMIT = 10;
const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://es.wired.com/tag/inteligencia-artificial";
const BASE_URL = "https://es.wired.com";

function extractWiredArticles(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $(".summary-item__hed-link").each((_, node) => {
        const headline = $(node);
        const href = headline.attr("href");
        if (!href) return;
        const title = headline.text().replace(/\s+/g, " ").trim();
        const url = new URL(href, BASE_URL).toString();
        if (!title || !url.startsWith(BASE_URL + "/articulos/") || seenUrls.has(url)) return;
        seenUrls.add(url);

        const card = headline.closest(".summary-item");
        const description = card.find(".summary-item__dek").first()
            .text().replace(/\s+/g, " ").trim();
        news.push({
            title,
            image: "",
            description: description.length > 280
                ? description.slice(0, 277).trimEnd() + "..."
                : description,
            url,
            author: "WIRED"
        });
    });

    return news;
}

async function addArticleImages(articles) {
    return Promise.all(articles.map(async (article) => {
        try {
            const response = await fetch(article.url);
            if (!response.ok) {
                throw new Error("WIRED article returned HTTP " + response.status);
            }

            const $ = cheerio.load(await response.text());
            return {
                ...article,
                image: $('meta[property="og:image"]').attr("content") || ""
            };
        } catch (error) {
            console.error("Could not load WIRED article image for " + article.url + ":", error);
            return article;
        }
    }));
}

exports.extractWiredArticles = extractWiredArticles;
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
            throw new Error("WIRED IA returned HTTP " + response.status);
        }

        const articles = extractWiredArticles(await response.text());
        if (articles.length === 0) {
            throw new Error("No articles were found on WIRED's AI page");
        }

        const enriched = await addArticleImages(articles.slice(0, ENRICH_LIMIT));
        const news = enriched.concat(articles.slice(ENRICH_LIMIT));

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load WIRED IA headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve WIRED IA headlines" })
        };
    }
};
