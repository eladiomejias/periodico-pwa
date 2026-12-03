const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://opensource.com/feed",
    baseUrl: "https://opensource.com",
    defaultAuthor: "Open Source"
});
