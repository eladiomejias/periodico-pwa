const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.cnet.com/rss/news/",
    baseUrl: "https://www.cnet.com",
    defaultAuthor: "CNET"
});
