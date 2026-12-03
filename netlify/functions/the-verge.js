const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.theverge.com/rss/index.xml",
    baseUrl: "https://www.theverge.com",
    defaultAuthor: "The Verge"
});
