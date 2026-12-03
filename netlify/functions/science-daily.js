const { createRssHandler } = require("../shared/rss");

exports.handler = createRssHandler({
    feedUrl: "https://www.sciencedaily.com/rss/top/science.xml",
    baseUrl: "https://www.sciencedaily.com",
    defaultAuthor: "ScienceDaily"
});
