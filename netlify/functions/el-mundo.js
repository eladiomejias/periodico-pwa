const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://e00-elmundo.uecdn.es/rss/portada.xml",
    baseUrl: "https://www.elmundo.es",
    defaultAuthor: "El Mundo"
});
