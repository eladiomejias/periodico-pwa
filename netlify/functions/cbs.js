const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.cbssports.com/rss/headlines/soccer/",
    baseUrl: "https://www.cbssports.com",
    defaultAuthor: "CBS Sports"
});
