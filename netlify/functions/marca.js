const { createRssHandler, extractRssArticles } = require("../shared/rss");

const config = {
    feedUrl: "https://www.marca.com/rss/googlenews/portada.xml",
    baseUrl: "https://www.marca.com",
    defaultAuthor: "Marca"
};

exports.extractMarcaArticles = (xml) =>
    extractRssArticles(xml, config.baseUrl, config.defaultAuthor);
exports.handler = createRssHandler(config);
