const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml",
    baseUrl: "https://www.nytimes.com",
    defaultAuthor: "The New York Times"
});
