const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.techradar.com/feeds.xml",
    baseUrl: "https://www.techradar.com",
    defaultAuthor: "TechRadar"
});
