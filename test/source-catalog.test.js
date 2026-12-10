const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const catalog = require("../sources.json");

test("source catalog has valid labels for every country", () => {
    for (const country of ["us", "es", "ve"]) {
        assert.ok(catalog.countries[country]);
        for (const [source, label] of Object.entries(catalog.countries[country])) {
            assert.ok(source);
            assert.equal(typeof label, "string");
            assert.ok(label.trim());
        }
    }
});

test("source routing only references sources in the catalog", () => {
    const sourceIds = new Set(
        Object.values(catalog.countries).flatMap((sources) => Object.keys(sources))
    );

    for (const source of Object.keys(catalog.serverlessFunctions)) {
        assert.ok(sourceIds.has(source), "Unknown serverless source: " + source);
    }
    for (const source of Object.keys(catalog.currentsOverrides)) {
        assert.ok(sourceIds.has(source), "Unknown Currents override source: " + source);
    }
});

test("every source belongs to exactly one valid category for its country", () => {
    for (const [country, sources] of Object.entries(catalog.countries)) {
        const categories = catalog.sourceCategories[country];
        assert.ok(categories, "Missing categories for " + country);

        const categorizedSources = Object.values(categories).flat();
        assert.equal(
            new Set(categorizedSources).size,
            categorizedSources.length,
            "A source is assigned to multiple categories in " + country
        );
        assert.deepEqual(
            new Set(categorizedSources),
            new Set(Object.keys(sources)),
            "Every source must belong to one category in " + country
        );
    }
});

test("every serverless source points to an existing Netlify function", () => {
    for (const endpoint of Object.values(catalog.serverlessFunctions)) {
        const functionPath = path.join(__dirname, "..", "netlify", "functions", endpoint + ".js");
        assert.ok(fs.existsSync(functionPath), "Missing Netlify function: " + endpoint);
    }
});

test("verified RSS publishers route through Netlify instead of Currents", () => {
    const rssSources = [
        "news.google.com", "espn.com", "nytimes.com", "bbc.com", "theverge.com",
        "cnet.com", "wired.com", "lifehacker.com", "mashable.com", "androidauthority.com",
        "businessinsider.com", "sciencedaily.com", "opensource.com", "sportbible.com",
        "talksport.com", "cbs", "the-guardian-sports", "noticia-al-dia",
        "elnacional", "elpitazo", "eldiario"
    ];

    for (const source of rssSources) {
        assert.ok(catalog.serverlessFunctions[source], "Missing RSS route for " + source);
        assert.ok(!catalog.currentsOverrides[source], "RSS source still has a Currents override: " + source);
    }
});

test("requested publishers are present in their country source lists", () => {
    const expectedSources = {
        us: ["skysports.com", "zdnet.com", "techradar.com", "engadget.com", "pcmag.com", "theguardian.com", "uefa.com", "cbs"],
        ve: ["la-patilla", "notitarde", "elnacional", "elpitazo", "eldiario"],
        es: ["elmundo.es", "20minutos.es", "wired-ai", "futbolred"]
    };

    for (const [country, sourceIds] of Object.entries(expectedSources)) {
        for (const source of sourceIds) {
            assert.ok(catalog.countries[country][source], "Missing " + source + " in " + country);
        }
    }
});
