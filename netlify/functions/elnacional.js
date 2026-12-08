const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.elnacional.com/feed/",
    baseUrl: "https://www.elnacional.com",
    defaultAuthor: "El Nacional"
});
