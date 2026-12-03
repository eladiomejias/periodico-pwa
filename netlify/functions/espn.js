const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.espn.com/espn/rss/news",
    baseUrl: "https://www.espn.com",
    defaultAuthor: "ESPN"
});
