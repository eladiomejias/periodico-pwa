const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",
    baseUrl: "https://news.google.com",
    defaultAuthor: "Google News"
});
