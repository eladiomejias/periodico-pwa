const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.lavanguardia.com/rss/home.xml",
    baseUrl: "https://www.lavanguardia.com",
    defaultAuthor: "La Vanguardia"
});
