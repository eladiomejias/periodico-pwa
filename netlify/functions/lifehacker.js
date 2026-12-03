const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://lifehacker.com/rss",
    baseUrl: "https://lifehacker.com",
    defaultAuthor: "Lifehacker"
});
