const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.futbolred.com/rss-news/liga-de-espana.xml",
    baseUrl: "https://www.futbolred.com",
    defaultAuthor: "Futbolred"
});
