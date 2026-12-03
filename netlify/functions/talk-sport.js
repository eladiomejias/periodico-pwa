const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://talksport.com/feed/",
    baseUrl: "https://talksport.com",
    defaultAuthor: "talkSPORT"
});
