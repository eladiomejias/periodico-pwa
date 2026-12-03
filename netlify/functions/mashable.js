const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://mashable.com/feeds/rss/all",
    baseUrl: "https://mashable.com",
    defaultAuthor: "Mashable"
});
