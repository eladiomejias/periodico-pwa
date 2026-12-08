document.getElementById("toolbar_logo").onclick = function () {
    location.reload(true);
};

let sources = {};
let sourceCategories = {};
let serverSourceEndpoints = {};
const articleCacheName = "elperiodico-articles-v1";
const maxCachedArticleResponses = 100;
const categoryLabels = {
    general: "General",
    sports: "Deportes",
    tech: "Tecnología"
};
let activeCategory = "general";

let creator, current, animate;

const element = {
    content: document.getElementById("content"),
    offline: document.getElementById("offline"),
    empty: document.getElementById("empty"),
    toolbar: document.getElementById("toolbar"),
    blocker: document.getElementById("blocker"),
    drawer: document.getElementById("drawer"),
    toolbar_tabs: document.getElementById("toolbar_tabs")
};

const storage = {
    available: function () {
        try {
            localStorage.setItem("available", "available");
            localStorage.removeItem("available");
            return true;
        } catch (e) {
            return false;
        }
    },
    get: function (key) {
        try {
            return localStorage.getItem(key);
        } catch (e) { }
    },
    set: function (key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) { }
    }
};

const themeToggle = document.getElementById("toolbar_theme");
const themeIcon = document.getElementById("toolbar_theme_icon");
const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
const moonIcon = "M12 2a9.9 9.9 0 00-1 .05 10 10 0 1010.95 10.95A9 9 0 0112 2z";
const sunIcon = "M12 8a4 4 0 100 8 4 4 0 000-8zm0-6a1 1 0 011 1v2a1 1 0 11-2 0V3a1 1 0 011-1zm0 16a1 1 0 011 1v2a1 1 0 11-2 0v-2a1 1 0 011-1zM4.22 4.22a1 1 0 011.42 0l1.41 1.41a1 1 0 01-1.42 1.42L4.22 5.64a1 1 0 010-1.42zm12.73 12.73a1 1 0 011.42 0l1.41 1.41a1 1 0 01-1.42 1.42l-1.41-1.41a1 1 0 010-1.42zM2 12a1 1 0 011-1h2a1 1 0 110 2H3a1 1 0 01-1-1zm16 0a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM4.22 19.78a1 1 0 010-1.42l1.41-1.41a1 1 0 011.42 1.42l-1.41 1.41a1 1 0 01-1.42 0zm12.73-12.73a1 1 0 010-1.42l1.41-1.41a1 1 0 011.42 1.42l-1.41 1.41a1 1 0 01-1.42 0z";

function updateThemeControl(isDark) {
    const nextTheme = isDark ? "light" : "dark";
    const label = "Switch to " + nextTheme + " theme";
    themeIcon.setAttribute("d", isDark ? sunIcon : moonIcon);
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
    document.querySelectorAll("meta[name=theme-color]").forEach(function (meta) {
        meta.setAttribute("content", isDark ? "#181818" : "#FFFFFF");
    });
}

const savedTheme = storage.get("theme");
if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", savedTheme);
} else {
    document.documentElement.removeAttribute("data-theme");
}
updateThemeControl(savedTheme ? savedTheme === "dark" : colorScheme.matches);

themeToggle.onclick = function () {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark"
        || (!document.documentElement.hasAttribute("data-theme") && colorScheme.matches);
    const nextTheme = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", nextTheme);
    storage.set("theme", nextTheme);
    updateThemeControl(nextTheme === "dark");
};

colorScheme.addEventListener("change", function (event) {
    if (storage.get("theme") !== "light" && storage.get("theme") !== "dark") {
        updateThemeControl(event.matches);
    }
});

const left = document.getElementById("toolbar_left");
const right = document.getElementById("toolbar_right");

left.onclick = function () {
    element.toolbar_tabs.scrollBy({
        left: -element.toolbar_tabs.clientWidth * 0.75,
        behavior: "smooth"
    });
};

right.onclick = function () {
    element.toolbar_tabs.scrollBy({
        left: element.toolbar_tabs.clientWidth * 0.75,
        behavior: "smooth"
    });
};

element.content.ontouchstart = function (down) {
    element.content.ontouchmove = function (up) {
        const x = up.targetTouches[0].pageX - down.targetTouches[0].pageX;
        const y = up.targetTouches[0].pageY - down.targetTouches[0].pageY;

        if (y <= 40 && y >= -40) {
            if (x > 80) {
                if (current.previousSibling) {
                    current.previousSibling.click();
                    element.content.ontouchmove = null;
                };
            } else if (x < -80) {
                if (current.nextSibling) {
                    current.nextSibling.click();
                    element.content.ontouchmove = null;
                }
            }
        } else {
            element.content.ontouchmove = null;
        }
    };
};

document.onkeyup = function (event) {
    const key = event.which || event.keyCode || 0;
    if (key === 37 && current.previousSibling) current.previousSibling.click();
    if (key === 39 && current.nextSibling) current.nextSibling.click();
};

let down, move, open = false;

document.getElementById("toolbar_drawer").onclick = function () {
    open = true;
    element.drawer.scrollTop = 0;
    element.blocker.classList.add("active");
    element.drawer.classList.add("active");
};

document.getElementById("blocker").onclick = function () {
    open = false;
    element.blocker.classList.remove("active");
    element.drawer.classList.remove("active");
};

element.blocker.ontouchstart = function (event) {
    if (!open) element.drawer.scrollTop = 0;
    down = event.targetTouches[0].pageX;
    element.blocker.style.width = "100%";
};

element.blocker.ontouchmove = function (event) {
    if (event.changedTouches[0].identifier !== 0) return;
    move = event.targetTouches[0].pageX;
    let delta = Math.min(move, element.drawer.clientWidth);
    const opacity = (delta / element.drawer.clientWidth) * 0.3;

    element.drawer.style.transition = "none";
    element.drawer.style.transform = "translateX(" + delta + "px)";
    element.blocker.style.transition = "none";
    element.blocker.style.background = "rgba(0,0,0," + opacity + ")";
    event.preventDefault();
};

element.blocker.ontouchend = element.blocker.ontouchcancel = function (event) {
    if (event.changedTouches[0].identifier !== 0) return;
    element.blocker.style.width = null;
    element.drawer.style.transition = null;
    element.drawer.style.transform = null;
    element.blocker.style.transition = null;
    element.blocker.style.background = null;

    if (move > element.drawer.clientWidth * (open ? 0.75 : 0.25)) {
        open = true;
        element.blocker.classList.add("active");
        element.drawer.classList.add("active");
    } else {
        open = false;
        element.blocker.classList.remove("active");
        element.drawer.classList.remove("active");
    }
};

function renderSources(language) {
    if (!sources[language]) return;

    while (element.drawer.lastChild.id !== "drawer_banner") {
        element.drawer.removeChild(element.drawer.lastChild);
    }

    const categories = sourceCategories[language];
    const savedCategory = storage.get("category-" + language);
    const availableCategories = Object.keys(categories).filter((category) =>
        categories[category].length > 0
    );
    activeCategory = availableCategories.includes(savedCategory)
        ? savedCategory
        : availableCategories[0];
    storage.set("category-" + language, activeCategory);

    const categoryWrapper = document.createElement("div");
    categoryWrapper.className = "source_category_wrapper";
    element.drawer.appendChild(categoryWrapper);

    const categoryLabel = document.createElement("label");
    categoryLabel.className = "source_category_label";
    categoryLabel.htmlFor = "source_category";
    categoryLabel.innerText = "Categoría";
    categoryWrapper.appendChild(categoryLabel);

    const categorySelect = document.createElement("select");
    categorySelect.id = "source_category";
    categorySelect.setAttribute("aria-label", "Categoría");
    categoryWrapper.appendChild(categorySelect);

    availableCategories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.innerText = categoryLabels[category];
        categorySelect.appendChild(option);
    });
    categorySelect.value = activeCategory;
    categorySelect.onchange = function () {
        activeCategory = categorySelect.value;
        storage.set("category-" + language, activeCategory);
        renderSourceList(language, activeCategory);
        renderTabs(language, activeCategory);
    };

    const sourceList = document.createElement("div");
    sourceList.id = "drawer_sources";
    element.drawer.appendChild(sourceList);
    renderSourceList(language, activeCategory);
    renderTabs(language, activeCategory);
}

function renderSourceList(language, category) {
    const sourceList = document.getElementById("drawer_sources");
    while (sourceList.firstChild) {
        sourceList.removeChild(sourceList.firstChild);
    }

    const excludedSources = getExcludedSources();
    const categorySources = new Set(sourceCategories[language][category]);
    Object.keys(sources[language]).filter((key) => categorySources.has(key)).forEach(function (key) {
        const item = document.createElement("div");
        item.className = "source";
        sourceList.appendChild(item);

        creator = document.createElement("span");
        creator.innerText = sources[language][key];
        item.appendChild(creator);

        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        creator = document.createElementNS("http://www.w3.org/2000/svg", "path");
        creator.setAttributeNS(null, "d", "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z");
        svg.appendChild(creator);
        item.appendChild(svg);

        if (excludedSources.includes(key)) {
            svg.style.opacity = "0";
        }

        item.onclick = function () {
            if (!storage.available()) return;
            const excluded = getExcludedSources();

            if (!excluded.includes(key)) {
                excluded.push(key);
                storage.set("excluded", JSON.stringify(excluded));
                svg.style.opacity = "0";
            } else {
                excluded.splice(excluded.indexOf(key), 1);
                storage.set("excluded", JSON.stringify(excluded));
                svg.style.opacity = "1";
            }
            renderTabs(language, category);
        };
    });
}

function getExcludedSources() {
    const raw = storage.get("excluded");
    if (!raw) return [];

    try {
        const excluded = JSON.parse(raw);
        if (Array.isArray(excluded)) {
            return excluded.filter((source) => typeof source === "string");
        }
        throw new Error("Excluded sources must be an array");
    } catch (error) {
        console.error("Could not read excluded sources:", error);
        return [];
    }
}

function renderTabs(language, category) {
    const excludedSources = getExcludedSources();
    const categorySources = new Set(sourceCategories[language][category]);

    while (element.toolbar_tabs.firstChild) {
        element.toolbar_tabs.removeChild(element.toolbar_tabs.firstChild);
    }

    clearArticleContent();

    Object.keys(sources[language]).forEach(function (key) {
        if (!categorySources.has(key) || excludedSources.includes(key)) return;
        creator = document.createElement("span");
        creator.id = key;
        creator.innerText = sources[language][key];
        element.toolbar_tabs.appendChild(creator);
    });

    creator = document.createElement("div");
    creator.id = "toolbar_indicator";
    element.toolbar_tabs.appendChild(creator);

    const favorite = document.getElementById(storage.get("favorite"));
    const firstTab = element.toolbar_tabs.querySelector("span");
    animate = false;

    if (!firstTab) {
        showEmptyState();
        disableLoader();
        return;
    }

    if (favorite) {
        favorite.click();
    } else {
        firstTab.click();
    }
}

function clearArticleContent() {
    while (element.content.lastChild !== element.offline) {
        element.content.removeChild(element.content.lastChild);
    }

    element.empty.classList.remove("active");
    element.offline.classList.remove("active");
    element.content.classList.remove("active");
}

function requestArticles(source) {
    addLoader();
    clearArticleContent();

    const countryLow = storage.get("country") || "us";
    document.documentElement.lang = countryLow === "us" ? "en" : "es";

    if (!sources[countryLow] || !Object.prototype.hasOwnProperty.call(sources[countryLow], source)) {
        handleArticleLoadError(source, new Error("Source is not configured for " + countryLow));
        disableLoader();
        return;
    }

    if (serverSourceEndpoints[source]) {
        getServerArticles(source, serverSourceEndpoints[source]);
        return;
    }

    getServerArticles(source, "currents", { source, country: countryLow });
}

function showEmptyState() {
    clearArticleContent();
    element.empty.classList.add("active");
    element.content.classList.add("active");
}

function showOfflineState() {
    clearArticleContent();
    element.offline.classList.add("active");
    element.content.classList.add("active");
}

function handleArticleLoadError(source, error) {
    console.error("Could not load articles for " + source + ":", error);
    showOfflineState();
}

async function getServerArticles(source, endpoint, queryParams) {
    try {
        const query = queryParams ? "?" + new URLSearchParams(queryParams).toString() : "";
        const request = new Request(new URL("/.netlify/functions/" + endpoint + query, location.origin));
        let result;

        try {
            const response = await fetch(request);
            if (!response.ok) {
                throw new Error(endpoint + " function returned HTTP " + response.status);
            }

            result = await response.clone().json();
            if (!result || !Array.isArray(result.news)) {
                throw new Error(endpoint + " function returned an invalid response");
            }

            await saveArticlesForOfflineUse(request, response);
        } catch (error) {
            const cachedResponse = await getCachedArticles(request);
            if (!cachedResponse) throw error;

            result = await cachedResponse.json();
            if (!result || !Array.isArray(result.news)) {
                throw new Error("Cached " + endpoint + " response is invalid");
            }
        }

        combineArticles(result.news);
    } catch (error) {
        handleArticleLoadError(source, error);
    } finally {
        disableLoader();
    }
}

async function saveArticlesForOfflineUse(request, response) {
    if (!("caches" in window)) return;

    try {
        const cache = await caches.open(articleCacheName);
        await cache.put(request, response.clone());

        const keys = await cache.keys();
        const excess = keys.length - maxCachedArticleResponses;
        if (excess > 0) {
            await Promise.all(keys.slice(0, excess).map(function (key) {
                return cache.delete(key);
            }));
        }
    } catch (error) {
        console.error("Could not cache articles for offline use:", error);
    }
}

async function getCachedArticles(request) {
    if (!("caches" in window)) return null;

    try {
        const cache = await caches.open(articleCacheName);
        return await cache.match(request);
    } catch (error) {
        console.error("Could not read cached articles:", error);
        return null;
    }
}

function validateSourceCatalog(catalog) {
    const requiredCountries = ["us", "es", "ve"];
    if (!catalog || typeof catalog !== "object" || !catalog.countries
        || !catalog.sourceCategories || !catalog.serverlessFunctions || !catalog.currentsOverrides) {
        throw new Error("Source catalog is missing required sections");
    }

    const sourceIds = new Set();
    for (const country of requiredCountries) {
        const countrySources = catalog.countries[country];
        if (!countrySources || typeof countrySources !== "object" || Array.isArray(countrySources)) {
            throw new Error("Source catalog has no valid " + country + " sources");
        }

        for (const [source, label] of Object.entries(countrySources)) {
            if (!source || typeof label !== "string" || !label.trim()) {
                throw new Error("Source catalog contains an invalid source in " + country);
            }
            sourceIds.add(source);
        }

        const countryCategories = catalog.sourceCategories[country];
        if (!countryCategories || typeof countryCategories !== "object" || Array.isArray(countryCategories)) {
            throw new Error("Source catalog has no valid " + country + " source categories");
        }

        const categorizedSources = new Set();
        for (const [category, categorySources] of Object.entries(countryCategories)) {
            if (!Object.prototype.hasOwnProperty.call(categoryLabels, category) || !Array.isArray(categorySources)) {
                throw new Error("Source catalog contains an invalid category in " + country);
            }
            for (const source of categorySources) {
                if (!Object.prototype.hasOwnProperty.call(countrySources, source) || categorizedSources.has(source)) {
                    throw new Error("Source catalog contains an invalid category assignment for " + source);
                }
                categorizedSources.add(source);
            }
        }
        if (categorizedSources.size !== Object.keys(countrySources).length) {
            throw new Error("Source catalog has uncategorized sources in " + country);
        }
    }

    for (const [source, endpoint] of Object.entries(catalog.serverlessFunctions)) {
        if (!sourceIds.has(source) || typeof endpoint !== "string" || !endpoint.trim()) {
            throw new Error("Source catalog contains an invalid serverless mapping for " + source);
        }
    }

    for (const [source, countryConfigs] of Object.entries(catalog.currentsOverrides)) {
        if (!sourceIds.has(source) || !countryConfigs || typeof countryConfigs !== "object") {
            throw new Error("Source catalog contains an invalid Currents override for " + source);
        }
        for (const [country, config] of Object.entries(countryConfigs)) {
            if (!requiredCountries.includes(country) || !config || typeof config.endpoint !== "string"
                || !config.params || typeof config.params !== "object" || Array.isArray(config.params)) {
                throw new Error("Source catalog contains an invalid Currents query for " + source);
            }
        }
    }
}

async function loadSourceCatalog() {
    try {
        const response = await fetch("/sources.json");
        if (!response.ok) {
            throw new Error("Source catalog returned HTTP " + response.status);
        }

        const catalog = await response.json();
        validateSourceCatalog(catalog);
        sources = catalog.countries;
        sourceCategories = catalog.sourceCategories;
        serverSourceEndpoints = catalog.serverlessFunctions;
        const savedCountry = storage.get("country");
        const country = Object.prototype.hasOwnProperty.call(sources, savedCountry) ? savedCountry : "us";
        storage.set("country", country);
        document.getElementById("drawer_" + country).click();
    } catch (error) {
        console.error("Could not load source catalog:", error);
        showOfflineState();
        disableLoader();
    }
}


function combineArticles(latest) {
    if (!Array.isArray(latest)) {
        showOfflineState();
        return;
    }

    if (latest.length === 0) {
        showEmptyState();
        return;
    }

    clearArticleContent();

    creator = document.createElement("div");
    creator.className = "title";
    creator.innerText = "Latest headlines";
    element.content.appendChild(creator);

    for (let counter = 0; counter < latest.length; counter++) {
        renderArticle(latest[counter], counter + 1 === latest.length);
    }

    element.content.classList.add("active");
}

// render articles / news
function renderArticle(article, last) {
    const item = document.createElement("div");
    item.className = "article";
    item.lang = storage.get("country") === "us" ? "en" : "es";
    item.setAttribute("translate", "yes");
    element.content.appendChild(item);

    item.onclick = function () {
        window.open(article.url);
    };

    if (article.image) {
        creator = document.createElement("img");
        creator.className = "article_image";
        creator.alt = article.title;
        creator.onload = function () {
            this.style.opacity = "1";
        };
        let usingOriginalImage = false;
        creator.onerror = function () {
            if (!usingOriginalImage) {
                usingOriginalImage = true;
                this.src = article.image;
            } else {
                this.style.display = "none";
            }
        };
        creator.src = "https://images.weserv.nl/?url=" + article.image.replace("https://", "").replace("http://", "") + "&w=400&h=200&t=squaredown";
        item.appendChild(creator);
    } else {
        creator = document.createElement("div");
        creator.className = "article_image_placeholder";
        creator.setAttribute("aria-hidden", "true");
        item.appendChild(creator);
    }

    creator = document.createElement("div");
    creator.className = "article_headline";
    creator.lang = item.lang;
    creator.setAttribute("translate", "yes");
    creator.innerText = article.title;
    item.appendChild(creator);

    if (typeof article.description === "string" && article.description.trim()) {
        creator = document.createElement("div");
        creator.className = "article_description";
        creator.lang = item.lang;
        creator.setAttribute("translate", "yes");
        creator.innerText = article.description;
        item.appendChild(creator);
    }

    const link = document.createElement("a");
    link.href = article.url;

    creator = document.createElement("div");
    creator.className = "article_information";
    item.appendChild(creator);

    if (article.publishedAt) {
        let minutes = Math.max(0, Math.ceil((new Date().getTime() - new Date(article.publishedAt).getTime()) / 60000));
        if (minutes < 60) {
            creator.innerText = minutes + ((minutes === 1) ? (" minute") : (" minutes"));
        } else if (minutes >= 60 && minutes < 1440) {
            minutes = Math.floor(minutes / 60);
            creator.innerText = minutes + ((minutes === 1) ? (" hour") : (" hours"));
        } else if (minutes >= 1440) {
            minutes = Math.floor(minutes / 1440);
            creator.innerText = minutes + ((minutes === 1) ? (" day") : (" days"));
        }
        creator.innerText += " ago on " + link.hostname.replace("www.", "");
    } else {
        creator.innerText = "On " + link.hostname.replace("www.", "");
    }

    if (last) {
        item.style.border = "none";
    }
}


element.toolbar_tabs.onclick = function (event) {
    if (event.target.tagName !== "SPAN") return;
    if (current) current.style.color = null;
    current = event.target;
    current.style.color = "var(--theme-title)";

    const toolbar_indicator = document.getElementById("toolbar_indicator");

    const scroll = current.offsetLeft - element.toolbar_tabs.scrollLeft - (element.toolbar_tabs.clientWidth / 2 - current.clientWidth / 2);
    const left = Math.max(scroll, -element.toolbar_tabs.scrollLeft);
    const right = Math.min(scroll, element.toolbar_tabs.scrollWidth - element.toolbar_tabs.clientWidth - element.toolbar_tabs.scrollLeft);

    const step_scroll = (scroll < 0 ? left : right) / 16;
    const step_width = (current.clientWidth - toolbar_indicator.clientWidth) / 16;
    const step_left = (current.offsetLeft - toolbar_indicator.offsetLeft) / 16;

    if (animate === false) {
        animate = undefined;
        element.toolbar_tabs.scrollLeft = current.offsetLeft - element.toolbar_tabs.clientWidth / 2 + current.clientWidth / 2;
        toolbar_indicator.style.width = (current.clientWidth - toolbar_indicator.clientWidth) + "px";
        toolbar_indicator.style.left = (current.offsetLeft - toolbar_indicator.offsetLeft) + "px";
        requestArticles(current.id);
        return;
    }

    let frame = 0;
    let fresh_scroll = element.toolbar_tabs.scrollLeft;
    let fresh_width = toolbar_indicator.clientWidth;
    let fresh_left = toolbar_indicator.offsetLeft;

    const interval = setInterval(function () {
        fresh_scroll += step_scroll;
        fresh_width += step_width;
        fresh_left += step_left;
        element.toolbar_tabs.scrollLeft = fresh_scroll;
        toolbar_indicator.style.width = fresh_width + "px";
        toolbar_indicator.style.left = fresh_left + "px";
        frame++;
        if (frame === 16) clearInterval(interval);
    }, 12);

    requestArticles(current.id);
};

let scroll = 0;

element.content.onscroll = function () {
    element.toolbar.className = (element.content.scrollTop > 56 && element.content.scrollTop > scroll) ? "active" : null;
    scroll = element.content.scrollTop;
};

document.getElementById("toolbar_favorite").onclick = function () {
    const toolbar_message = document.getElementById("toolbar_message");
    const toolbar_message_inner = document.getElementById("toolbar_message_inner");
    toolbar_message_inner.innerHTML = current.innerHTML + " set as default source.";
    toolbar_message.className = "active";
    toolbar_message_inner.style.transition = "transform 320ms";
    toolbar_message_inner.style.transform = "translateY(40px)";

    setTimeout(function () {
        toolbar_message.className = null;
        toolbar_message_inner.style.transform = "translateY(80px)";
    }, 800);

    setTimeout(function () {
        toolbar_message_inner.style.transition = null;
        toolbar_message_inner.style.transform = null;
    }, 1200);

    storage.set("favorite", current.id);
};

document.getElementById("drawer_us").onclick = function () {
    storage.set("country", "us");
    document.getElementById("drawer_us").className = "active";
    document.getElementById("drawer_es").className = null;
    document.getElementById("drawer_ve").className = null;
    renderSources("us");
};

document.getElementById("drawer_ve").onclick = function () {
    storage.set("country", "ve");
    document.getElementById("drawer_us").className = null;
    document.getElementById("drawer_es").className = null;
    document.getElementById("drawer_ve").className = "active";
    renderSources("ve");
};

document.getElementById("drawer_es").onclick = function () {
    storage.set("country", "es");
    document.getElementById("drawer_es").className = "active";
    document.getElementById("drawer_us").className = null;
    document.getElementById("drawer_ve").className = null;
    renderSources("es");
};

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/worker.js").catch(function (error) {
        console.error("Could not register service worker:", error);
    });
}

loadSourceCatalog();

/*
(function (i, s, o, g, r, a, m) {
    i["GoogleAnalyticsObject"] = r;
    i[r] = i[r] || function () {
        (i[r].q = i[r].q || []).push(arguments)
    }, i[r].l = 1 * new Date();
    a = s.createElement(o), m = s.getElementsByTagName(o)[0];
    a.async = 1;
    a.src = g;
    m.parentNode.insertBefore(a, m)
})(window, document, "script", "https://www.google-analytics.com/analytics.js", "ga");

ga("create", "UA-93476232-1", "auto");
ga("set", "anonymizeIp", true);
ga("send", "pageview");

*/

function disableLoader(){
    var element = document.getElementById("load");
    element.classList.add("hidden");
}

function addLoader(){
    var element = document.getElementById("load");
    element.classList.remove("hidden");
}