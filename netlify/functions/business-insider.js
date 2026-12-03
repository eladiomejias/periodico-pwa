const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.businessinsider.com/rss",
    baseUrl: "https://www.businessinsider.com",
    defaultAuthor: "Business Insider"
});
