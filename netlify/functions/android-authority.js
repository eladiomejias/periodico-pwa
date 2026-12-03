const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.androidauthority.com/feed/",
    baseUrl: "https://www.androidauthority.com",
    defaultAuthor: "Android Authority"
});
