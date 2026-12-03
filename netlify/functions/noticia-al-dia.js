const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://noticialdia.com/feed/",
    baseUrl: "https://noticialdia.com",
    defaultAuthor: "Noticia al Día"
});
