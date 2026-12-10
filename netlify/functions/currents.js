const path = require("node:path");
const catalog = require("../../sources.json");
const { PAGE_SIZE, readPageNumber, paginateNews } = require("../shared/paginate");

require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
};
const SUCCESS_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
};
const ALLOWED_ENDPOINTS = new Set(["latest-news", "search"]);

function jsonResponse(statusCode, body, headers = JSON_HEADERS) {
    return {
        statusCode,
        headers,
        body: JSON.stringify(body)
    };
}

function getCurrentsRequest(source, country) {
    const sourceOverrides = catalog.currentsOverrides[source];
    const override = sourceOverrides && sourceOverrides[country];

    if (override) return override;
    if (country === "es" && source !== "latest-news") {
        return {
            endpoint: "search",
            params: { country: country.toUpperCase(), domain: source }
        };
    }

    return {
        endpoint: "latest-news",
        params: { domain: source }
    };
}

exports.handler = async (event) => {
    if (event.httpMethod !== "GET") {
        return jsonResponse(405, { error: "Method not allowed" }, {
            ...JSON_HEADERS,
            Allow: "GET"
        });
    }

    const query = event.queryStringParameters || {};
    if (Object.keys(query).some((key) => key !== "source" && key !== "country" && key !== "page")) {
        return jsonResponse(400, { error: "Invalid Currents query parameters" });
    }

    const { source, country } = query;
    const countrySources = catalog.countries[country];
    if (typeof source !== "string" || typeof country !== "string"
        || !countrySources || !Object.prototype.hasOwnProperty.call(countrySources, source)) {
        return jsonResponse(400, { error: "Unknown news source or country" });
    }

    const apiKey = process.env.CURRENTS_API_KEY;
    if (!apiKey) {
        console.error("CURRENTS_API_KEY is not configured");
        return jsonResponse(503, { error: "Currents API is not configured" });
    }

    try {
        const request = getCurrentsRequest(source, country);
        if (!ALLOWED_ENDPOINTS.has(request.endpoint) || !request.params
            || typeof request.params !== "object") {
            throw new Error("Invalid Currents request configuration for " + source);
        }

        const searchParams = new URLSearchParams(request.params).toString();
        const url = "https://api.currentsapi.services/v1/" + request.endpoint
            + (searchParams ? "?" + searchParams : "");
        const response = await fetch(url, {
            headers: {
                Accept: "application/json",
                Authorization: "Bearer " + apiKey
            }
        });

        if (!response.ok) {
            throw new Error("Currents API returned HTTP " + response.status);
        }

        const result = await response.json();
        if (!result || !Array.isArray(result.news)) {
            throw new Error("Currents API returned an invalid response");
        }

        const page = readPageNumber(event);
        const { news, hasMore } = paginateNews(result.news, page);

        return jsonResponse(200, {
            status: result.status || "ok",
            page,
            pageSize: PAGE_SIZE,
            hasMore,
            news
        }, SUCCESS_HEADERS);
    } catch (error) {
        console.error("Could not load Currents articles for " + source + ":", error);
        return jsonResponse(502, { error: "Could not retrieve Currents headlines" });
    }
};
