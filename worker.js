const cache_name = "elperiodico-v7";
const fine_caches = [cache_name];
const static_files = [
    "/",
    "/script.js",
    "/css/style.css",
    "/index.html",
    "/sources.json"
];

self.addEventListener("install", function (event) {
    self.skipWaiting();

    event.waitUntil(
        caches.open(cache_name).then(function (cache) {
            return cache.addAll(static_files);
        })
    );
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

        event.respondWith(
            caches.match(event.request).then(function (response) {
                return response || fetch(event.request);
            })
        );
    }
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            Promise.all(
                keys.map(function (key) {
                    if (!fine_caches.includes(key)) {
                        return caches.delete(key);
                    }
                })
            );
        })
    )
});