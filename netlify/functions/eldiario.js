const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://eldiario.com/feed/",
    baseUrl: "https://eldiario.com",
    defaultAuthor: "El Diario"
});
