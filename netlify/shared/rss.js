const cheerio = require("cheerio");

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
};

function extractRssArticles(xml, baseUrl, defaultAuthor) {
    const $ = cheerio.load(xml, { xmlMode: true });
    const news = [];
    const entries = $("item").length > 0 ? $("item") : $("entry");

    entries.each((_, item) => {
        const entry = $(item);
        const getField = (name) => entry.children().filter((__, node) => node.tagName === name).first();
        const title = getField("title").text().trim();
        const linkField = getField("link");
        const articleUrl = linkField.attr("href") || linkField.text().trim();

        if (!title || !articleUrl) return;

        const rawDescription = getField("description").text().trim()
            || getField("media:description").text().trim()
            || getField("content:encoded").text().trim()
            || getField("summary").text().trim()
            || getField("content").text().trim();
        const rawContent = getField("content:encoded").text().trim()
            || getField("content").text().trim();
        const descriptionDocument = cheerio.load(rawDescription);
        const contentDocument = cheerio.load(rawContent);
        const cleanDescription = descriptionDocument.text().replace(/\s+/g, " ").trim();
        const description = cleanDescription.length > 280
            ? cleanDescription.slice(0, 277).trimEnd() + "..."
            : cleanDescription;
        const rawImage = getField("media:content").attr("url")
            || getField("enclosure").attr("url")
            || getField("media:thumbnail").attr("url")
            || entry.children().filter((__, node) =>
                node.tagName === "link" && $(node).attr("rel") === "enclosure"
            ).first().attr("href")
            || descriptionDocument("img").first().attr("src")
            || descriptionDocument("img").first().attr("data-src")
            || contentDocument("img").first().attr("src")
            || contentDocument("img").first().attr("data-src")
            || "";
        const rawAuthor = getField("dc:creator").text().trim()
            || getField("author").text().trim();

        news.push({
            title,
            image: rawImage ? new URL(rawImage, baseUrl).toString() : "",
            description,
            url: new URL(articleUrl, baseUrl).toString(),
            author: rawAuthor || defaultAuthor
        });
    });

    return news;
}

function createRssHandler({ feedUrl, baseUrl, defaultAuthor }) {
    return async (event) => {
        if (event.httpMethod !== "GET") {
            return {
                statusCode: 405,
                headers: { ...JSON_HEADERS, Allow: "GET" },
                body: JSON.stringify({ error: "Method not allowed" })
            };
        }

        try {
            const response = await fetch(feedUrl, {
                headers: { Accept: "application/rss+xml, application/xml, text/xml" }
            });
            if (!response.ok) {
                throw new Error(defaultAuthor + " RSS returned HTTP " + response.status);
            }

            const news = extractRssArticles(await response.text(), baseUrl, defaultAuthor);
            if (news.length === 0) {
                throw new Error("No articles were found in " + defaultAuthor + "'s RSS feed");
            }

            return {
                statusCode: 200,
                headers: JSON_HEADERS,
                body: JSON.stringify({ status: "ok", news })
            };
        } catch (error) {
            console.error("Could not load " + defaultAuthor + " RSS:", error);
            return {
                statusCode: 502,
                headers: JSON_HEADERS,
                body: JSON.stringify({ error: "Could not retrieve " + defaultAuthor + " headlines" })
            };
        }
    };
}

module.exports = { createRssHandler, extractRssArticles };
