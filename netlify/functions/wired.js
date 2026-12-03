const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.wired.com/feed/rss",
    baseUrl: "https://www.wired.com",
    defaultAuthor: "WIRED"
});
