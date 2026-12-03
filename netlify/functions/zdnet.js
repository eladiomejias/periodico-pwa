const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.zdnet.com/rss/all/",
    baseUrl: "https://www.zdnet.com",
    defaultAuthor: "ZDNET"
});
