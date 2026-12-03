const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.mundodeportivo.com/feed/rss/home/",
    baseUrl: "https://www.mundodeportivo.com",
    defaultAuthor: "Mundo Deportivo"
});
