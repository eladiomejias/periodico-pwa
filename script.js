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

let currentSource = null;
let currentEndpoint = "";
let currentQueryParams = {};
let currentPage = 0;
let hasMoreArticles = false;
let loadingMoreArticles = false;
let lastArticleElement = null;
let loadMoreSentinel = null;
let loadMoreObserver = null;
let sourceReorder = null;
let sourceReorderTime = 0;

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

const translateReset = document.getElementById("translate_reset");
const translateContainer = document.getElementById("google_translate_element");
let translateResetTimer;

function isPageTranslated() {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (!match) return false;

    const parts = decodeURIComponent(match[1]).split("/");
    return Boolean(parts[2]) && parts[2] !== parts[1];
}

function updateTranslateReset() {
    const translated = isPageTranslated();
    translateReset.classList.toggle("active", translated);
    return translated;
}

function watchTranslateChange() {
    clearInterval(translateResetTimer);

    let attempts = 0;
    translateResetTimer = setInterval(function () {
        attempts += 1;
        if (updateTranslateReset() || attempts >= 30) {
            clearInterval(translateResetTimer);
        }
    }, 200);
}

function bindTranslateCombo() {
    if (!translateContainer) return;

    const combo = translateContainer.querySelector("select");
    if (!combo) return;

    if (!combo.dataset.resetBound) {
        combo.dataset.resetBound = "true";
        combo.addEventListener("change", watchTranslateChange);
    }

    buildTranslateDropdown(combo);
}

function buildTranslateDropdown(combo) {
    const slot = document.getElementById("translate_dropdown");
    if (!slot || slot.dataset.built) return;

    const items = Array.prototype.slice.call(combo.options)
        .filter(function (option) { return option.value; })
        .map(function (option) {
            return { value: option.value, label: option.textContent.trim() };
        });
    if (items.length === 0) return;

    slot.dataset.built = "true";

    const dropdown = createDropdown(items, combo.value, "Idioma", function (value) {
        combo.value = value;
        combo.dispatchEvent(new Event("change", { bubbles: true }));
    }, "Seleccionar idioma");

    slot.appendChild(dropdown);
}

function clearGoogTransCookie() {
    const host = location.hostname;
    const base = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    const domains = [host, "." + host];
    const bare = host.replace(/^www\./, "");
    if (bare !== host) {
        domains.push(bare, "." + bare);
    }

    document.cookie = base;
    domains.forEach(function (domain) {
        document.cookie = base + "; domain=" + domain;
    });
}

translateReset.onclick = function () {
    clearGoogTransCookie();
    location.reload();
};

if (translateContainer) {
    new MutationObserver(bindTranslateCombo)
        .observe(translateContainer, { childList: true, subtree: true });
    bindTranslateCombo();
}

document.addEventListener("change", function (event) {
    if (event.target && event.target.classList
        && event.target.classList.contains("goog-te-combo")) {
        watchTranslateChange();
    }
});

updateTranslateReset();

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

let openDropdown = null;

function closeDropdown() {
    if (!openDropdown) return;

    openDropdown.classList.remove("open");
    const trigger = openDropdown.querySelector(".dropdown_trigger");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    openDropdown = null;
}

function createSvgIcon(pathData, className) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    svg.appendChild(path);
    return svg;
}

function createDropdown(items, selectedValue, ariaLabel, onSelect, placeholder) {
    const wrapper = document.createElement("div");
    wrapper.className = "dropdown";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "dropdown_trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", ariaLabel);

    const triggerLabel = document.createElement("span");
    triggerLabel.className = "dropdown_label";
    trigger.appendChild(triggerLabel);
    trigger.appendChild(createSvgIcon("M6 9l6 6 6-6", "dropdown_chevron"));

    wrapper.appendChild(trigger);

    const list = document.createElement("div");
    list.className = "dropdown_list";
    list.setAttribute("role", "listbox");
    wrapper.appendChild(list);

    let current = selectedValue;
    const options = [];

    function applySelection(value) {
        current = value;
        const match = items.filter(function (item) { return item.value === value; })[0];
        triggerLabel.innerText = match ? match.label : (placeholder || "");
        options.forEach(function (option) {
            const isSelected = option.dataset.value === value;
            option.classList.toggle("selected", isSelected);
            option.setAttribute("aria-selected", isSelected ? "true" : "false");
        });
    }

    function choose(value) {
        if (value !== current) {
            applySelection(value);
            if (onSelect) onSelect(value);
        }
        closeDropdown();
        trigger.focus();
    }

    items.forEach(function (item) {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "dropdown_option";
        option.dataset.value = item.value;
        option.setAttribute("role", "option");

        const label = document.createElement("span");
        label.className = "dropdown_option_label";
        label.innerText = item.label;
        option.appendChild(label);
        option.appendChild(createSvgIcon("M20 6L9 17l-5-5", "dropdown_check"));

        option.onclick = function () {
            choose(item.value);
        };
        option.onkeydown = function (event) {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            options[(options.indexOf(option) + step + options.length) % options.length].focus();
        };

        list.appendChild(option);
        options.push(option);
    });

    applySelection(current);

    trigger.onclick = function (event) {
        event.stopPropagation();
        if (wrapper.classList.contains("open")) {
            closeDropdown();
            return;
        }
        closeDropdown();
        wrapper.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
        openDropdown = wrapper;
    };

    trigger.onkeydown = function (event) {
        if (event.key === "Escape") {
            closeDropdown();
            return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

        event.preventDefault();
        if (!wrapper.classList.contains("open")) {
            wrapper.classList.add("open");
            trigger.setAttribute("aria-expanded", "true");
            openDropdown = wrapper;
        }
        const target = event.key === "ArrowDown" ? options[0] : options[options.length - 1];
        target.focus();
    };

    wrapper.setSelected = function (value) {
        applySelection(value);
    };

    return wrapper;
}

document.addEventListener("click", closeDropdown);
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeDropdown();
});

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

    const categoryDropdown = createDropdown(
        availableCategories.map(function (category) {
            return { value: category, label: categoryLabels[category] };
        }),
        activeCategory,
        "Categoría",
        function (category) {
            activeCategory = category;
            storage.set("category-" + language, activeCategory);
            renderSourceList(language, activeCategory);
            renderTabs(language, activeCategory);
        }
    );
    categoryDropdown.classList.add("dropdown_block");
    element.drawer.appendChild(categoryDropdown);

    const sourceList = document.createElement("div");
    sourceList.id = "drawer_sources";
    element.drawer.appendChild(sourceList);
    renderSourceList(language, activeCategory);
    renderTabs(language, activeCategory);
}

function sourceOrderKey(language, category) {
    return "order-" + language + "-" + category;
}

function getSavedSourceOrder(language, category) {
    const raw = storage.get(sourceOrderKey(language, category));
    if (!raw) return [];

    try {
        const order = JSON.parse(raw);
        if (Array.isArray(order)) {
            return order.filter(function (source) { return typeof source === "string"; });
        }
    } catch (error) {
        console.error("Could not read source order:", error);
    }
    return [];
}

function saveSourceOrder(language, category, order) {
    storage.set(sourceOrderKey(language, category), JSON.stringify(order));
}

function orderedCategorySources(language, category) {
    const categorySources = new Set(sourceCategories[language][category]);
    const defaults = Object.keys(sources[language]).filter(function (key) {
        return categorySources.has(key);
    });

    const ordered = [];
    getSavedSourceOrder(language, category).forEach(function (key) {
        if (categorySources.has(key) && ordered.indexOf(key) === -1) {
            ordered.push(key);
        }
    });
    defaults.forEach(function (key) {
        if (ordered.indexOf(key) === -1) {
            ordered.push(key);
        }
    });
    return ordered;
}

function applySavedTabOrder(language, category) {
    orderedCategorySources(language, category).forEach(function (key) {
        const tab = document.getElementById(key);
        if (tab && tab.parentNode === element.toolbar_tabs) {
            element.toolbar_tabs.appendChild(tab);
        }
    });

    const indicator = document.getElementById("toolbar_indicator");
    if (indicator) element.toolbar_tabs.appendChild(indicator);
}

function blockSourceReorderScroll(event) {
    event.preventDefault();
}

function bindSourceReorder(item, language, category) {
    let pressTimer = null;
    let startY = 0;
    let startX = 0;

    function cancelPress() {
        if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    }

    item.addEventListener("pointerdown", function (event) {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        startX = event.clientX;
        startY = event.clientY;
        cancelPress();
        pressTimer = setTimeout(function () {
            pressTimer = null;
            beginSourceReorder(item, language, category);
        }, 400);
    });

    item.addEventListener("pointermove", function (event) {
        if (!pressTimer) return;
        if (Math.abs(event.clientY - startY) > 10 || Math.abs(event.clientX - startX) > 10) {
            cancelPress();
        }
    });

    item.addEventListener("pointerup", cancelPress);
    item.addEventListener("pointercancel", cancelPress);
}

function beginSourceReorder(item, language, category) {
    const container = document.getElementById("drawer_sources");
    if (sourceReorder || !container || !container.contains(item)) return;

    sourceReorder = {
        item: item,
        container: container,
        language: language,
        category: category,
        moved: false
    };
    sourceReorderTime = Date.now();

    item.classList.add("source_dragging");
    element.drawer.style.touchAction = "none";
    element.drawer.addEventListener("touchmove", blockSourceReorderScroll, { passive: false });
    window.addEventListener("pointermove", onSourceReorderMove);
    window.addEventListener("pointerup", onSourceReorderEnd);
    window.addEventListener("pointercancel", onSourceReorderEnd);
}

function onSourceReorderMove(event) {
    const state = sourceReorder;
    if (!state) return;

    const pointerY = event.clientY;
    const items = Array.prototype.slice.call(state.container.querySelectorAll(".source"));
    let target = null;

    for (let index = 0; index < items.length; index++) {
        const sibling = items[index];
        if (sibling === state.item) continue;
        const rect = sibling.getBoundingClientRect();
        if (pointerY < rect.top + rect.height / 2) {
            target = sibling;
            break;
        }
    }

    if (target) {
        if (state.item.nextElementSibling !== target) {
            state.container.insertBefore(state.item, target);
            state.moved = true;
        }
    } else if (state.container.lastElementChild !== state.item) {
        state.container.appendChild(state.item);
        state.moved = true;
    }
}

function onSourceReorderEnd() {
    const state = sourceReorder;
    if (!state) return;

    window.removeEventListener("pointermove", onSourceReorderMove);
    window.removeEventListener("pointerup", onSourceReorderEnd);
    window.removeEventListener("pointercancel", onSourceReorderEnd);
    element.drawer.removeEventListener("touchmove", blockSourceReorderScroll, { passive: false });
    element.drawer.style.touchAction = "";

    sourceReorder = null;
    state.item.classList.remove("source_dragging");
    sourceReorderTime = Date.now();

    if (state.moved) {
        const order = Array.prototype.slice.call(state.container.querySelectorAll(".source"))
            .map(function (el) { return el.dataset.source; })
            .filter(Boolean);
        saveSourceOrder(state.language, state.category, order);
        applySavedTabOrder(state.language, state.category);
    }

    renderSourceList(state.language, state.category);
}

function renderSourceList(language, category) {
    const sourceList = document.getElementById("drawer_sources");
    while (sourceList.firstChild) {
        sourceList.removeChild(sourceList.firstChild);
    }

    const excludedSources = getExcludedSources();
    orderedCategorySources(language, category).forEach(function (key) {
        const item = document.createElement("div");
        item.className = "source";
        item.dataset.source = key;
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
            if (Date.now() - sourceReorderTime < 350) return;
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

        bindSourceReorder(item, language, category);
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

    while (element.toolbar_tabs.firstChild) {
        element.toolbar_tabs.removeChild(element.toolbar_tabs.firstChild);
    }

    clearArticleContent();

    orderedCategorySources(language, category).forEach(function (key) {
        if (excludedSources.includes(key)) return;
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
    removeLoadMoreSentinel();
    lastArticleElement = null;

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
    element.content.scrollTop = 0;

    const countryLow = storage.get("country") || "us";
    document.documentElement.lang = countryLow === "us" ? "en" : "es";

    if (!sources[countryLow] || !Object.prototype.hasOwnProperty.call(sources[countryLow], source)) {
        handleArticleLoadError(source, new Error("Source is not configured for " + countryLow));
        disableLoader();
        return;
    }

    currentSource = source;
    currentPage = 0;
    hasMoreArticles = false;
    loadingMoreArticles = false;

    if (serverSourceEndpoints[source]) {
        currentEndpoint = serverSourceEndpoints[source];
        currentQueryParams = {};
    } else {
        currentEndpoint = "currents";
        currentQueryParams = { source, country: countryLow };
    }

    getServerArticles(1);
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

async function getServerArticles(page) {
    const params = Object.assign({}, currentQueryParams, { page: page });
    const query = "?" + new URLSearchParams(params).toString();
    const request = new Request(new URL("/.netlify/functions/" + currentEndpoint + query, location.origin));
    let result;

    try {
        try {
            const response = await fetch(request);
            if (!response.ok) {
                throw new Error(currentEndpoint + " function returned HTTP " + response.status);
            }

            result = await response.clone().json();
            if (!result || !Array.isArray(result.news)) {
                throw new Error(currentEndpoint + " function returned an invalid response");
            }

            await saveArticlesForOfflineUse(request, response);
        } catch (error) {
            const cachedResponse = await getCachedArticles(request);
            if (!cachedResponse) throw error;

            result = await cachedResponse.json();
            if (!result || !Array.isArray(result.news)) {
                throw new Error("Cached " + currentEndpoint + " response is invalid");
            }
        }

        currentPage = typeof result.page === "number" ? result.page : page;
        hasMoreArticles = Boolean(result.hasMore);

        if (page === 1) {
            combineArticles(result.news);
        } else {
            appendArticles(result.news);
        }

        if (hasMoreArticles && result.news.length > 0) {
            addLoadMoreSentinel();
        } else {
            hasMoreArticles = false;
            removeLoadMoreSentinel();
        }
    } catch (error) {
        if (page === 1) {
            handleArticleLoadError(currentSource, error);
        } else {
            console.error("Could not load more articles for " + currentSource + ":", error);
            hasMoreArticles = false;
            removeLoadMoreSentinel();
        }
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

    element.content.classList.add("active");

    appendArticles(latest);
}

function appendArticles(latest) {
    if (!Array.isArray(latest) || latest.length === 0) return;

    if (lastArticleElement) {
        lastArticleElement.style.border = null;
    }

    latest.forEach(function (article) {
        renderArticle(article, false);
    });

    lastArticleElement = element.content.lastElementChild;
    if (lastArticleElement) {
        lastArticleElement.style.border = "none";
    }
}

function removeLoadMoreSentinel() {
    if (loadMoreObserver) {
        loadMoreObserver.disconnect();
        loadMoreObserver = null;
    }
    if (loadMoreSentinel && loadMoreSentinel.parentNode) {
        loadMoreSentinel.parentNode.removeChild(loadMoreSentinel);
    }
    loadMoreSentinel = null;
}

function addLoadMoreSentinel() {
    removeLoadMoreSentinel();

    loadMoreSentinel = document.createElement("div");
    loadMoreSentinel.id = "load_more";
    loadMoreSentinel.setAttribute("aria-hidden", "true");
    creator = document.createElement("span");
    creator.className = "load_more_spinner";
    loadMoreSentinel.appendChild(creator);
    element.content.appendChild(loadMoreSentinel);

    if ("IntersectionObserver" in window) {
        loadMoreObserver = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
                loadMoreArticles();
            }
        }, { root: null, rootMargin: "400px 0px" });
        loadMoreObserver.observe(loadMoreSentinel);
    }
}

function loadMoreArticles() {
    if (loadingMoreArticles || !hasMoreArticles || !currentEndpoint) return;

    loadingMoreArticles = true;
    getServerArticles(currentPage + 1).finally(function () {
        loadingMoreArticles = false;
    });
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
        const imageWrapper = document.createElement("div");
        imageWrapper.className = "article_image_wrapper";
        item.appendChild(imageWrapper);

        creator = document.createElement("img");
        creator.className = "article_image";
        creator.alt = article.title;
        creator.loading = "lazy";
        creator.decoding = "async";
        creator.onload = function () {
            imageWrapper.classList.add("loaded");
        };
        let usingOriginalImage = false;
        creator.onerror = function () {
            if (!usingOriginalImage) {
                usingOriginalImage = true;
                this.src = article.image;
            } else {
                imageWrapper.classList.add("error");
            }
        };
        creator.src = "https://images.weserv.nl/?url=" + article.image.replace("https://", "").replace("http://", "") + "&w=400&h=200&t=squaredown";
        imageWrapper.appendChild(creator);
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

    if (loadMoreSentinel && hasMoreArticles && !loadingMoreArticles
        && element.content.scrollTop + element.content.clientHeight >= element.content.scrollHeight - 400) {
        loadMoreArticles();
    }
};

document.getElementById("toolbar_favorite").onclick = function () {
    const toolbar_message = document.getElementById("toolbar_message");
    const toolbar_message_inner = document.getElementById("toolbar_message_inner");
    toolbar_message_inner.innerHTML = current.innerHTML + " seleccionado como fuente por defecto.";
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

let serviceWorkerRegistration = null;
let updateRequested = false;
const isStandaloneApp = window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;

function requestSkipWaiting(worker) {
    if (worker) worker.postMessage({ type: "SKIP_WAITING" });
}

function showUpdateBanner() {
    if (document.getElementById("update_banner")) return;

    const banner = document.createElement("div");
    banner.id = "update_banner";
    banner.setAttribute("role", "alert");

    const text = document.createElement("span");
    text.className = "update_banner_text";
    text.innerText = "Hay una nueva versión disponible.";
    banner.appendChild(text);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "update_banner_button";
    button.innerText = "Actualizar";
    button.onclick = function () {
        button.disabled = true;
        text.innerText = "Actualizando…";
        activateWaitingWorker();
    };
    banner.appendChild(button);

    document.body.appendChild(banner);
    requestAnimationFrame(function () {
        banner.classList.add("active");
    });
}

function activateWaitingWorker() {
    updateRequested = true;

    const worker = serviceWorkerRegistration
        && (serviceWorkerRegistration.waiting || serviceWorkerRegistration.installing);
    if (worker) {
        requestSkipWaiting(worker);
    } else {
        window.location.reload();
    }
}

function handleServiceWorkerUpdate(worker) {
    if (isStandaloneApp) {
        showUpdateBanner();
    } else {
        requestSkipWaiting(worker);
    }
}

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (updateRequested) window.location.reload();
    });

    window.addEventListener("load", function () {
        navigator.serviceWorker.register("/worker.js").then(function (registration) {
            serviceWorkerRegistration = registration;

            if (registration.waiting && navigator.serviceWorker.controller) {
                handleServiceWorkerUpdate(registration.waiting);
            }

            registration.addEventListener("updatefound", function () {
                const newWorker = registration.installing;
                if (!newWorker) return;

                newWorker.addEventListener("statechange", function () {
                    if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                        handleServiceWorkerUpdate(registration.waiting || newWorker);
                    }
                });
            });

            document.addEventListener("visibilitychange", function () {
                if (document.visibilityState === "visible") registration.update();
            });
            setInterval(function () {
                registration.update();
            }, 60 * 60 * 1000);
        }).catch(function (error) {
            console.error("Could not register service worker:", error);
        });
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