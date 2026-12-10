const PAGE_SIZE = 10;

function readPageNumber(event) {
    const params = (event && event.queryStringParameters) || {};
    const page = Number.parseInt(params.page, 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
}

function paginateNews(articles, page) {
    const list = Array.isArray(articles) ? articles : [];
    const start = (page - 1) * PAGE_SIZE;
    const news = list.slice(start, start + PAGE_SIZE);

    return {
        page,
        pageSize: PAGE_SIZE,
        hasMore: start + PAGE_SIZE < list.length,
        news
    };
}

module.exports = { PAGE_SIZE, readPageNumber, paginateNews };
