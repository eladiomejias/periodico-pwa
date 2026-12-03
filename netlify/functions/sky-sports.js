const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.skysports.com/rss/11095",
    baseUrl: "https://www.skysports.com",
    defaultAuthor: "Sky Sports"
});
