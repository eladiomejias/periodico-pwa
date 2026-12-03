const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.xataka.com/index.xml",
    baseUrl: "https://www.xataka.com",
    defaultAuthor: "Xataka"
});
