const cheerio = require("cheerio");
const { decodeHTML } = require("entities");

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};
const SOURCE_URL = "https://www.espn.com.ve/";
const BASE_URL = "https://www.espn.com.ve";

function firstImage(scope) {
    const img = scope.find("img[src], img[data-src], img[data-default-src]").first();
    if (img.length) {
        const src = img.attr("src") || img.attr("data-src") || img.attr("data-default-src");
        if (src) return src;
    }

    const source = scope.find("source[srcset], source[data-srcset]").first();
    if (source.length) {
        const set = source.attr("srcset") || source.attr("data-srcset") || "";
        const first = set.split(",")[0].trim().split(/\s+/)[0];
        if (first) return first;
    }

    return "";
}

function extractEspnVeArticles(html) {
    const $ = cheerio.load(html);
    const byUrl = new Map();

    $('a[href*="/nota/"]').each((_, node) => {
        const link = $(node);
        const href = link.attr("href");
        if (!href) return;

        const url = new URL(href, BASE_URL).toString();
        if (!url.startsWith(BASE_URL + "/")) return;

        let title = link.find(".contentItem__title").first().text();
        if (!title && link.find(".contentItem__contentWrapper").length === 0) {
            title = link.text();
        }
        title = decodeHTML(title).replace(/\s+/g, " ").trim();

        const image = firstImage(link);
        const rawDescription = link.find(".contentItem__subhead").first().text();
        const description = decodeHTML(rawDescription).replace(/\s+/g, " ").trim();

        const entry = byUrl.get(url) || { title: "", image: "", description: "", url };
        if (!entry.title && title) entry.title = title;
        if (!entry.image && image) entry.image = image;
        if (!entry.description && description) entry.description = description;
        byUrl.set(url, entry);
    });

    return Array.from(byUrl.values())
        .filter((article) => article.title)
        .map((article) => ({
            title: article.title,
            image: article.image ? new URL(article.image, BASE_URL).toString() : "",
            description: article.description.length > 280
                ? article.description.slice(0, 277).trimEnd() + "..."
                : article.description,
            url: article.url,
            author: "ESPN"
        }));
}

exports.extractEspnVeArticles = extractEspnVeArticles;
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
            throw new Error("ESPN VE returned HTTP " + response.status);
        }

        const news = extractEspnVeArticles(await response.text());
        if (news.length === 0) {
            throw new Error("No articles were found on ESPN VE's homepage");
        }

        return {
            statusCode: 200,
            headers: JSON_HEADERS,
            body: JSON.stringify({ status: "ok", news })
        };
    } catch (error) {
        console.error("Could not load ESPN VE headlines:", error);
        return {
            statusCode: 502,
            headers: JSON_HEADERS,
            body: JSON.stringify({ error: "Could not retrieve ESPN VE headlines" })
        };
    }
};
