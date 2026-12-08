const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const workerSource = fs.readFileSync(path.join(__dirname, "..", "worker.js"), "utf8");
const origin = "https://periodico.test";

function createServiceWorkerHarness() {
    const listeners = {};
    const cacheStore = new Map();
    let precachedFiles = [];
    let networkFetch = async function () {
        throw new TypeError("Network unavailable");
    };

    function requestUrl(request) {
        return typeof request === "string" ? new URL(request, origin).href : request.url;
    }

    function createCache(name) {
        const entries = new Map();
        return {
            async addAll(files) {
                precachedFiles = files;
            },
            async match(request) {
                const response = entries.get(requestUrl(request));
                return response ? response.clone() : undefined;
            },
            async put(request, response) {
                entries.set(requestUrl(request), response.clone());
            },
            async keys() {
                return Array.from(entries.keys(), (url) => new Request(url));
            },
            async delete(request) {
                return entries.delete(requestUrl(request));
            },
            name
        };
    }

    const caches = {
        async open(name) {
            if (!cacheStore.has(name)) cacheStore.set(name, createCache(name));
            return cacheStore.get(name);
        },
        async match(request) {
            for (const cache of cacheStore.values()) {
                const response = await cache.match(request);
                if (response) return response;
            }
            return undefined;
        },
        async keys() {
            return Array.from(cacheStore.keys());
        },
        async delete(name) {
            return cacheStore.delete(name);
        }
    };

    const self = {
        addEventListener(type, listener) {
            listeners[type] = listener;
        },
        skipWaiting() {},
        clients: {
            async claim() {}
        }
    };

    vm.runInNewContext(workerSource, {
        self,
        caches,
        fetch: (...args) => networkFetch(...args),
        location: { origin },
        URL,
        Request,
        console
    });

    return {
        caches,
        listeners,
        get precachedFiles() {
            return precachedFiles;
        },
        set networkFetch(fetcher) {
            networkFetch = fetcher;
        }
    };
}

async function installWorker(harness) {
    let installPromise;
    harness.listeners.install({
        waitUntil(promise) {
            installPromise = promise;
        }
    });
    await installPromise;
}

async function fetchThroughWorker(harness, request) {
    let responsePromise;
    harness.listeners.fetch({
        request,
        respondWith(promise) {
            responsePromise = promise;
        }
    });
    return responsePromise;
}

test("pre-caches the app shell and all referenced local offline assets", async () => {
    const harness = createServiceWorkerHarness();
    await installWorker(harness);

    const expectedFiles = [
        "/",
        "/index.html",
        "/script.js",
        "/css/style.css",
        "/manifest.json",
        "/sources.json",
        "/static/144.png",
        "/static/192.png",
        "/static/512.png",
        "/static/solid.png",
        "/static/el-periodico-black.svg",
        "/static/el-periodico-white.svg"
    ];

    assert.deepEqual(Array.from(harness.precachedFiles), expectedFiles);
    for (const file of expectedFiles.filter((entry) => entry !== "/")) {
        assert.ok(fs.existsSync(path.join(__dirname, "..", file.slice(1))), file);
    }
});

test("serves the last successful news response when the network is unavailable", async () => {
    const harness = createServiceWorkerHarness();
    const request = new Request(`${origin}/.netlify/functions/rss?source=marca`);
    const news = [{ title: "Headline available offline" }];

    harness.networkFetch = async () => new Response(JSON.stringify({ news }), {
        headers: { "Content-Type": "application/json" }
    });
    const onlineResponse = await fetchThroughWorker(harness, request);
    assert.deepEqual(await onlineResponse.json(), { news });

    harness.networkFetch = async () => new Response("Unavailable", { status: 503 });
    const errorResponseFallback = await fetchThroughWorker(harness, request);
    assert.deepEqual(await errorResponseFallback.json(), { news });

    harness.networkFetch = async () => {
        throw new TypeError("Network unavailable");
    };
    const offlineResponse = await fetchThroughWorker(harness, request);
    assert.deepEqual(await offlineResponse.json(), { news });
});

test("does not use a different source's cached response on a cache miss", async () => {
    const harness = createServiceWorkerHarness();
    const request = new Request(`${origin}/.netlify/functions/rss?source=marca`);

    harness.networkFetch = async () => new Response(JSON.stringify({ news: [{ title: "Marca" }] }), {
        headers: { "Content-Type": "application/json" }
    });
    await fetchThroughWorker(harness, request);

    harness.networkFetch = async () => {
        throw new TypeError("Network unavailable");
    };
    const otherSource = new Request(`${origin}/.netlify/functions/rss?source=efe`);
    await assert.rejects(fetchThroughWorker(harness, otherSource), /Network unavailable/);
});

test("keeps article responses while cleaning old app shell caches", async () => {
    const harness = createServiceWorkerHarness();
    await installWorker(harness);
    await harness.caches.open("elperiodico-articles-v1");
    await harness.caches.open("elperiodico-v12");
    await harness.caches.open("another-app-cache");

    let activationPromise;
    harness.listeners.activate({
        waitUntil(promise) {
            activationPromise = promise;
        }
    });
    await activationPromise;

    assert.deepEqual(await harness.caches.keys(), [
        "elperiodico-v13",
        "elperiodico-articles-v1",
        "another-app-cache"
    ]);
});
