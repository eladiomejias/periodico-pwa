const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://lapatilla.com/feed/",
    baseUrl: "https://lapatilla.com",
    defaultAuthor: "La Patilla"
});
