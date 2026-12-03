const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.20minutos.es/rss/",
    baseUrl: "https://www.20minutos.es",
    defaultAuthor: "20 Minutos"
});
