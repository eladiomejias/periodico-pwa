const cheerio = require("cheerio");

const ENRICH_LIMIT = 10;
const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://as.com/";

function extractAsArticleCards(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $("article.s").each((_, node) => {
        const card = $(node);
        const headline = card.find("h2 a[href], h3 a[href]").first();
        const title = headline.text().replace(/\s+/g, " ").trim();
        const href = headline.attr("href");
        if (!title || !href) return;

        const url = new URL(href, SOURCE_URL).toString();
        if (!url.startsWith("https://as.com/") || seenUrls.has(url)) return;
        seenUrls.add(url);

        const image = card.find("figure.s_m img").first();
        news.push({
            title,
            image: image.attr("src") || image.attr("data-src") || "",
            description: "",
            url,
            author: "Diario AS"
        });
    });

    return news;
}

async function addArticleDescriptions(articles) {
    return Promise.all(articles.map(async (article) => {
        try {
            const response = await fetch(article.url);
            if (!response.ok) {
                throw new Error("Diario AS article returned HTTP " + response.status);
            }

            const $ = cheerio.load(await response.text());
            const description = $('meta[name="description"]').attr("content")
                || $('meta[property="og:description"]').attr("content")
                || "";
            const image = $('meta[property="og:image"]').attr("content") || article.image;

            return {
                ...article,
                image,
                description: description.length > 280
                    ? description.slice(0, 277).trimEnd() + "..."
                    : description
            };
        } catch (error) {
            console.error("Could not load Diario AS article metadata for " + article.url + ":", error);
            return article;
        }
    }));
}

exports.extractAsArticleCards = extractAsArticleCards;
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
            throw new Error("Diario AS returned HTTP " + response.status);
        }

        const articles = extractAsArticleCards(await response.text());
        if (articles.length === 0) {
            throw new Error("No articles were found on Diario AS's homepage");
        }

        const enriched = await addArticleDescriptions(articles.slice(0, ENRICH_LIMIT));
        const news = enriched.concat(articles.slice(ENRICH_LIMIT));

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load Diario AS headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve Diario AS headlines" })
        };
    }
};
