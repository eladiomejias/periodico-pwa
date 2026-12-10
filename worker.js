const cache_name = "elperiodico-v17";
const article_cache_name = "elperiodico-articles-v1";
const fine_caches = [cache_name, article_cache_name];
const max_cached_article_responses = 100;
const static_files = [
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

async function trimArticleCache(cache) {
    const keys = await cache.keys();
    const excess = keys.length - max_cached_article_responses;
    if (excess <= 0) return;

    await Promise.all(keys.slice(0, excess).map(function (request) {
        return cache.delete(request);
    }));
}

async function fetchArticles(request) {
    const cache = await caches.open(article_cache_name);

    try {
        const response = await fetch(request);
        if (!response.ok) {
            return await cache.match(request) || response;
        }

        const result = await response.clone().json();
        if (!result || !Array.isArray(result.news)) {
            return await cache.match(request) || response;
        }

        try {
            await cache.put(request, response.clone());
            await trimArticleCache(cache);
        } catch (error) {
            console.error("Could not cache articles for offline use:", error);
        }

        return response;
    } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
    }
}

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(cache_name).then(function (cache) {
            return cache.addAll(static_files);
        })
    );
});

self.addEventListener("message", function (event) {
    if (event.data && event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
});

self.addEventListener("fetch", function (event) {
    const url = new URL(event.request.url);

    if (url.origin == location.origin) {
        if (url.pathname === "/sources.json") {
            event.respondWith(
                fetch(event.request).then(function (response) {
                    if (!response.ok) return response;
                    return caches.open(cache_name).then(function (cache) {
                        return cache.put(event.request, response.clone()).catch(function (error) {
                            console.error("Could not cache source catalog:", error);
                        }).then(function () {
                            return response;
                        });
                    });
                }).catch(function () {
                    return caches.match(event.request).then(function (response) {
                        return response || Promise.reject(new Error("Source catalog is unavailable"));
                    });
                })
            );
            return;
        }

        if (url.pathname.startsWith("/.netlify/functions/") && event.request.method === "GET") {
            event.respondWith(fetchArticles(event.request));
            return;
        }

        event.respondWith(
            caches.match(event.request).then(function (response) {
                return response || fetch(event.request);
            })
        );
    }
});

self.addEventListener("activate", function (event) {
    event.waitUntil(Promise.all([
        self.clients.claim(),
        caches.keys().then(function (keys) {
            const oldCaches = keys.filter(function (key) {
                return key.startsWith("elperiodico-") && !fine_caches.includes(key);
            });
            return Promise.all(oldCaches.map(function (key) {
                return caches.delete(key);
            }));
        })
    ]));
});