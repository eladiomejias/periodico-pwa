const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://elpitazo.net/feed",
    baseUrl: "https://elpitazo.net",
    defaultAuthor: "El Pitazo"
});
