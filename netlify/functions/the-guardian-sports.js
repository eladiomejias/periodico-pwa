const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.theguardian.com/sport/rss",
    baseUrl: "https://www.theguardian.com",
    defaultAuthor: "The Guardian Sports"
});
