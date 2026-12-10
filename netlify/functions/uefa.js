const cheerio = require("cheerio");

const ENRICH_LIMIT = 10;
const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://www.uefa.com/";
const BASE_URL = "https://www.uefa.com";

function extractUefaArticles(html) {
    const $ = cheerio.load(html);
    const news = [];
    const seenUrls = new Set();

    $("a[href*='/news-media/news/']").each((_, node) => {
        const headline = $(node);
        const url = new URL(headline.attr("href"), BASE_URL).toString();
        if (!url.startsWith(BASE_URL + "/news-media/news/") || seenUrls.has(url)) return;
        seenUrls.add(url);

        const title = headline.text().replace(/\s+/g, " ").trim().replace(/^Live\s*/i, "");
        if (!title) return;

        const image = headline.closest(".card").find("img").first();
        news.push({
            title,
            image: image.attr("data-src") || image.attr("src") || "",
            description: "",
            url,
            author: "UEFA"
        });
    });

    return news;
}

async function addArticleMetadata(articles) {
    return Promise.all(articles.map(async (article) => {
        try {
            const response = await fetch(article.url);
            if (!response.ok) {
                throw new Error("UEFA article returned HTTP " + response.status);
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
            console.error("Could not load UEFA article metadata for " + article.url + ":", error);
            return article;
        }
    }));
}

exports.extractUefaArticles = extractUefaArticles;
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
            throw new Error("UEFA returned HTTP " + response.status);
        }

        const articles = extractUefaArticles(await response.text());
        if (articles.length === 0) {
            throw new Error("No articles were found on UEFA's homepage");
        }

        const enriched = await addArticleMetadata(articles.slice(0, ENRICH_LIMIT));
        const news = enriched.concat(articles.slice(ENRICH_LIMIT));

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load UEFA headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve UEFA headlines" })
        };
    }
};
