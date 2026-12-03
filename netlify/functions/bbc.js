const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
    baseUrl: "https://www.bbc.com",
    defaultAuthor: "BBC News"
});
