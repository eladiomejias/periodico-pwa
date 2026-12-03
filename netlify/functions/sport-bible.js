const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.sportbible.com/index.rss",
    baseUrl: "https://www.sportbible.com",
    defaultAuthor: "Sport Bible"
});
