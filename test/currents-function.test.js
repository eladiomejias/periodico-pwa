const assert = require("node:assert/strict");
const test = require("node:test");
const { handler } = require("../netlify/functions/currents");

function restoreEnvironment(context) {
    const originalApiKey = process.env.CURRENTS_API_KEY;
    context.after(() => {
        if (originalApiKey === undefined) {
            delete process.env.CURRENTS_API_KEY;
        } else {
            process.env.CURRENTS_API_KEY = originalApiKey;
        }
    });
}

test("rejects methods other than GET", async () => {
    const response = await handler({ httpMethod: "POST" });

    assert.equal(response.statusCode, 405);
});

test("rejects unknown sources and extra query parameters", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async () => {
        throw new Error("Currents should not be requested");
    };
    context.after(() => {
        global.fetch = originalFetch;
    });

    const unknownSource = await handler({
        httpMethod: "GET",
        queryStringParameters: { source: "example.com", country: "us" }
    });
    const extraParameter = await handler({
        httpMethod: "GET",
        queryStringParameters: { source: "cnn.com", country: "us", url: "https://example.com" }
    });

    assert.equal(unknownSource.statusCode, 400);
    assert.equal(extraParameter.statusCode, 400);
});

test("returns Currents articles using a server-side API key and configured override", async (context) => {
    restoreEnvironment(context);
    process.env.CURRENTS_API_KEY = "test-api-key";
    const originalFetch = global.fetch;
    let requestUrl;
    let requestOptions;
    global.fetch = async (url, options) => {
        requestUrl = url;
        requestOptions = options;
        return {
            ok: true,
            json: async () => ({ status: "ok", news: [{ title: "Sports headline" }] })
        };
    };
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await handler({
        httpMethod: "GET",
        queryStringParameters: { source: "sports-int", country: "us" }
    });
    const body = JSON.parse(response.body);
    const url = new URL(requestUrl);

    assert.equal(response.statusCode, 200);
    assert.equal(url.origin + url.pathname, "https://api.currentsapi.services/v1/search");
    assert.equal(url.searchParams.get("category"), "sports");
    assert.equal(url.searchParams.get("domain_not"), "tmz.com,stltoday.com");
    assert.equal(requestOptions.headers.Authorization, "Bearer test-api-key");
    assert.deepEqual(body.news, [{ title: "Sports headline" }]);
    assert.match(response.headers["Cache-Control"], /s-maxage=300/);
});

test("uses the existing country search behavior for non-overridden sources", async (context) => {
    restoreEnvironment(context);
    process.env.CURRENTS_API_KEY = "test-api-key";
    const originalFetch = global.fetch;
    let requestUrl;
    global.fetch = async (url) => {
        requestUrl = url;
        return { ok: true, json: async () => ({ news: [] }) };
    };
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await handler({
        httpMethod: "GET",
        queryStringParameters: { source: "sport.es", country: "es" }
    });
    const url = new URL(requestUrl);

    assert.equal(response.statusCode, 200);
    assert.equal(url.pathname, "/v1/search");
    assert.equal(url.searchParams.get("country"), "ES");
    assert.equal(url.searchParams.get("domain"), "sport.es");
});

test("reports a missing API key without making an upstream request", async (context) => {
    restoreEnvironment(context);
    delete process.env.CURRENTS_API_KEY;
    const originalFetch = global.fetch;
    global.fetch = async () => {
        throw new Error("Currents should not be requested");
    };
    const originalConsoleError = console.error;
    console.error = () => {};
    context.after(() => {
        global.fetch = originalFetch;
        console.error = originalConsoleError;
    });

    const response = await handler({
        httpMethod: "GET",
        queryStringParameters: { source: "cnn.com", country: "us" }
    });

    assert.equal(response.statusCode, 503);
    assert.equal(JSON.parse(response.body).error, "Currents API is not configured");
});
