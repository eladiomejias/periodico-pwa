const assert = require("node:assert/strict");
const test = require("node:test");
const { extractMarcaArticles, handler } = require("../netlify/functions/marca");
const { handler: mundoDeportivoHandler } = require("../netlify/functions/mundo-deportivo");
const { handler: futbolredHandler } = require("../netlify/functions/futbolred");
const { handler: cbsHandler } = require("../netlify/functions/cbs");
const { handler: xatakaHandler } = require("../netlify/functions/xataka");
const { handler: laVanguardiaHandler } = require("../netlify/functions/lavanguardia");
const { extractEfeArticles, handler: efeHandler } = require("../netlify/functions/efe");
const { extractAsArticleCards, handler: diarioAsHandler } = require("../netlify/functions/diario-as");
const { extractRssArticles } = require("../netlify/shared/rss");
const { handler: laPatillaHandler } = require("../netlify/functions/la-patilla");
const { handler: elMundoHandler } = require("../netlify/functions/el-mundo");
const { handler: veinteMinutosHandler } = require("../netlify/functions/veinte-minutos");
const { handler: skySportsHandler } = require("../netlify/functions/sky-sports");
const { handler: zdnetHandler } = require("../netlify/functions/zdnet");
const { handler: techRadarHandler } = require("../netlify/functions/techradar");
const { handler: theGuardianHandler } = require("../netlify/functions/the-guardian");
const { extractWiredArticles, handler: wiredEsAiHandler } = require("../netlify/functions/wired-es-ai");
const { extractUefaArticles, handler: uefaHandler } = require("../netlify/functions/uefa");
const { handler: googleNewsHandler } = require("../netlify/functions/google-news");
const { handler: espnHandler } = require("../netlify/functions/espn");
const { handler: newYorkTimesHandler } = require("../netlify/functions/new-york-times");
const { handler: bbcHandler } = require("../netlify/functions/bbc");
const { handler: theVergeHandler } = require("../netlify/functions/the-verge");
const { handler: cnetHandler } = require("../netlify/functions/cnet");
const { handler: wiredHandler } = require("../netlify/functions/wired");
const { handler: lifehackerHandler } = require("../netlify/functions/lifehacker");
const { handler: mashableHandler } = require("../netlify/functions/mashable");
const { handler: androidAuthorityHandler } = require("../netlify/functions/android-authority");
const { handler: businessInsiderHandler } = require("../netlify/functions/business-insider");
const { handler: scienceDailyHandler } = require("../netlify/functions/science-daily");
const { handler: openSourceHandler } = require("../netlify/functions/open-source");
const { handler: sportBibleHandler } = require("../netlify/functions/sport-bible");
const { handler: talkSportHandler } = require("../netlify/functions/talk-sport");
const { handler: guardianSportsHandler } = require("../netlify/functions/the-guardian-sports");
const { handler: noticiaAlDiaHandler } = require("../netlify/functions/noticia-al-dia");
const { handler: elNacionalHandler } = require("../netlify/functions/elnacional");
const { handler: elPitazoHandler } = require("../netlify/functions/elpitazo");
const { handler: elDiarioHandler } = require("../netlify/functions/eldiario");

test("extracts title, description, image, and link from Marca RSS", () => {
    const xml = `<?xml version="1.0"?>
        <rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/">
            <channel>
                <item>
                    <title><![CDATA[Titular de prueba]]></title>
                    <description><![CDATA[Descripción <b>de prueba</b>]]></description>
                    <link>/deportes/article.html</link>
                    <dc:creator>Marca</dc:creator>
                    <media:content url="https://images.example.com/article.jpg" type="image/jpeg"/>
                </item>
            </channel>
        </rss>`;

    assert.deepEqual(extractMarcaArticles(xml), [{
        title: "Titular de prueba",
        image: "https://images.example.com/article.jpg",
        description: "Descripción de prueba",
        url: "https://www.marca.com/deportes/article.html",
        author: "Marca"
    }]);
});

test("omits RSS entries without a title or link", () => {
    const xml = "<rss><channel><item><link>/without-title.html</link></item></channel></rss>";

    assert.deepEqual(extractMarcaArticles(xml), []);
});

test("uses encoded RSS content when a description is missing", () => {
    const xml = `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/">
        <channel><item>
            <title>Titular</title>
            <link>/deportes/article.html</link>
            <content:encoded><![CDATA[<p>Resumen alternativo de la noticia.</p>]]></content:encoded>
        </item></channel>
    </rss>`;

    assert.equal(extractMarcaArticles(xml)[0].description, "Resumen alternativo de la noticia.");
});

test("extracts an image embedded in the RSS description", () => {
    const xml = `<rss><channel><item>
        <title>Titular tecnológico</title>
        <link>/tecnologia/noticia.html</link>
        <description><![CDATA[<img src="/images/article.jpg"/>Resumen tecnológico.]]></description>
    </item></channel></rss>`;

    assert.equal(extractMarcaArticles(xml)[0].image, "https://www.marca.com/images/article.jpg");
});

test("extracts an image embedded in encoded RSS content", () => {
    const xml = `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/">
        <channel><item>
            <title>Titular venezolano</title>
            <description>Resumen de la noticia.</description>
            <link>https://lapatilla.com/noticia/</link>
            <content:encoded><![CDATA[<figure><img src="https://images.example.com/lapatilla.jpg"></figure>]]></content:encoded>
        </item></channel>
    </rss>`;

    assert.equal(
        extractRssArticles(xml, "https://lapatilla.com", "La Patilla")[0].image,
        "https://images.example.com/lapatilla.jpg"
    );
});

test("decodes named HTML entities in RSS titles and authors", () => {
    const xml = `<rss xmlns:dc="http://purl.org/dc/elements/1.1/">
        <channel><item>
            <title>Skydance&rsquo;s &ldquo;new&rdquo; deal &hellip;</title>
            <link>/business/article.html</link>
            <description>Tom &amp; Jerry&rsquo;s &nbsp;summary.</description>
            <dc:creator>O&rsquo;Brien</dc:creator>
        </item></channel>
    </rss>`;

    const [article] = extractRssArticles(xml, "https://www.example.com", "Fallback");

    assert.equal(article.title, "Skydance’s “new” deal …");
    assert.equal(article.author, "O’Brien");
    assert.equal(article.description, "Tom & Jerry’s summary.");
});

test("extracts Atom entries and their metadata", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
        <entry>
            <title>ZDNET headline</title>
            <link rel="alternate" href="https://www.zdnet.com/news/article/"/>
            <author><name>Reporter</name></author>
            <summary>A short summary.</summary>
            <media:content url="https://images.example.com/zdnet.jpg"/>
        </entry>
    </feed>`;

    assert.deepEqual(extractRssArticles(xml, "https://www.zdnet.com", "ZDNET"), [{
        title: "ZDNET headline",
        image: "https://images.example.com/zdnet.jpg",
        description: "A short summary.",
        url: "https://www.zdnet.com/news/article/",
        author: "Reporter"
    }]);
});

test("rejects methods other than GET", async () => {
    const response = await handler({ httpMethod: "POST" });

    assert.equal(response.statusCode, 405);
});

test("returns parsed articles from the Marca RSS feed", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async () => ({
        ok: true,
        text: async () => `
            <rss><channel><item>
                <title>Noticia actual</title>
                <description>Resumen de la noticia</description>
                <link>/deportes/live.html</link>
                <media:content url="https://images.example.com/live.jpg"/>
            </item></channel></rss>`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await handler({ httpMethod: "GET" });

    assert.equal(response.statusCode, 200);
    assert.equal(JSON.parse(response.body).news[0].title, "Noticia actual");
});

test("returns parsed articles from the Mundo Deportivo RSS feed", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async () => ({
        ok: true,
        text: async () => `
            <rss><channel><item>
                <title>Noticia deportiva</title>
                <description>Resumen deportivo</description>
                <link>/deportes/noticia.html</link>
                <enclosure url="https://images.example.com/sport.jpg"/>
            </item></channel></rss>`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await mundoDeportivoHandler({ httpMethod: "GET" });
    const article = JSON.parse(response.body).news[0];

    assert.equal(response.statusCode, 200);
    assert.equal(article.title, "Noticia deportiva");
    assert.equal(article.description, "Resumen deportivo");
    assert.equal(article.url, "https://www.mundodeportivo.com/deportes/noticia.html");
    assert.equal(article.image, "https://images.example.com/sport.jpg");
    assert.equal(article.author, "Mundo Deportivo");
});

for (const [source, handler, atom = false] of [
    ["Google News", googleNewsHandler],
    ["ESPN", espnHandler],
    ["CBS Sports", cbsHandler],
    ["The New York Times", newYorkTimesHandler],
    ["BBC News", bbcHandler],
    ["The Verge", theVergeHandler, true],
    ["CNET", cnetHandler, true],
    ["WIRED", wiredHandler],
    ["Lifehacker", lifehackerHandler],
    ["Mashable", mashableHandler],
    ["Android Authority", androidAuthorityHandler],
    ["Business Insider", businessInsiderHandler, true],
    ["ScienceDaily", scienceDailyHandler],
    ["Open Source", openSourceHandler],
    ["Sport Bible", sportBibleHandler, true],
    ["talkSPORT", talkSportHandler],
    ["The Guardian Sports", guardianSportsHandler],
    ["Noticia al Día", noticiaAlDiaHandler],
    ["El Nacional", elNacionalHandler],
    ["El Pitazo", elPitazoHandler],
    ["El Diario", elDiarioHandler]
]) {
    test("returns parsed articles from " + source + " feed", async (context) => {
        const originalFetch = global.fetch;
        const feed = atom
            ? `<feed xmlns="http://www.w3.org/2005/Atom"><entry>
                <title>Headline from ${source}</title>
                <link rel="alternate" href="https://example.com/article/"/>
                <summary>Feed summary</summary>
            </entry></feed>`
            : `<rss><channel><item>
                <title>Headline from ${source}</title>
                <description>Feed summary</description>
                <link>https://example.com/article/</link>
            </item></channel></rss>`;
        global.fetch = async () => ({ ok: true, text: async () => feed });
        context.after(() => {
            global.fetch = originalFetch;
        });

        const response = await handler({ httpMethod: "GET" });
        const article = JSON.parse(response.body).news[0];

        assert.equal(response.statusCode, 200);
        assert.equal(article.title, "Headline from " + source);
        assert.equal(article.description, "Feed summary");
    });
}

for (const [source, handler] of [
    ["Xataka", xatakaHandler],
    ["La Vanguardia", laVanguardiaHandler],
    ["La Patilla", laPatillaHandler],
    ["El Mundo", elMundoHandler],
    ["20 Minutos", veinteMinutosHandler],
    ["Sky Sports", skySportsHandler],
    ["TechRadar", techRadarHandler],
    ["The Guardian", theGuardianHandler],
    ["Futbolred", futbolredHandler]
]) {
    test("returns parsed articles from " + source + " RSS feed", async (context) => {
        const originalFetch = global.fetch;
        global.fetch = async () => ({
            ok: true,
            text: async () => `
                <rss><channel><item>
                    <title>Noticia de ${source}</title>
                    <description><![CDATA[<img src="https://images.example.com/article.jpg"/>Resumen]]></description>
                    <link>/actualidad/noticia.html</link>
                </item></channel></rss>`
        });
        context.after(() => {
            global.fetch = originalFetch;
        });

        const response = await handler({ httpMethod: "GET" });
        const article = JSON.parse(response.body).news[0];

        assert.equal(response.statusCode, 200);
        assert.equal(article.title, "Noticia de " + source);
        assert.equal(article.image, "https://images.example.com/article.jpg");
    });
}

test("returns parsed ZDNET Atom entries", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async () => ({
        ok: true,
        text: async () => `<feed xmlns="http://www.w3.org/2005/Atom">
            <entry>
                <title>Noticia de ZDNET</title>
                <link rel="alternate" href="https://www.zdnet.com/news/article/"/>
                <summary>Resumen de ZDNET</summary>
            </entry>
        </feed>`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await zdnetHandler({ httpMethod: "GET" });

    assert.equal(response.statusCode, 200);
    assert.equal(JSON.parse(response.body).news[0].title, "Noticia de ZDNET");
});

test("extracts WIRED AI tag cards", () => {
    const html = `<div class="summary-item">
        <div class="summary-item__content">
            <a class="summary-item__hed-link" href="/articulos/ia/">Titular WIRED IA</a>
            <div class="summary-item__dek">Resumen de WIRED.</div>
        </div>
    </div>`;

    assert.deepEqual(extractWiredArticles(html), [{
        title: "Titular WIRED IA",
        image: "",
        description: "Resumen de WIRED.",
        url: "https://es.wired.com/articulos/ia/",
        author: "WIRED"
    }]);
});

test("returns WIRED AI headlines with article images", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async (url) => ({
        ok: true,
        text: async () => url === "https://es.wired.com/tag/inteligencia-artificial"
            ? `<div class="summary-item">
                <a class="summary-item__hed-link" href="/articulos/ia/">Titular WIRED IA</a>
                <div class="summary-item__dek">Resumen de WIRED.</div>
            </div>`
            : `<meta property="og:image" content="https://images.example.com/wired.jpg">`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await wiredEsAiHandler({ httpMethod: "GET" });
    const article = JSON.parse(response.body).news[0];

    assert.equal(response.statusCode, 200);
    assert.equal(article.description, "Resumen de WIRED.");
    assert.equal(article.image, "https://images.example.com/wired.jpg");
});

test("extracts UEFA homepage article cards", () => {
    const html = `<div class="card editorial-content">
        <a class="card-content card-link" href="/news-media/news/example/">
            <span>Live</span><h2>Headline from UEFA</h2>
            <img src="https://images.example.com/uefa.jpg">
        </a>
    </div>`;

    assert.deepEqual(extractUefaArticles(html), [{
        title: "Headline from UEFA",
        image: "https://images.example.com/uefa.jpg",
        description: "",
        url: "https://www.uefa.com/news-media/news/example/",
        author: "UEFA"
    }]);
});

test("returns UEFA headlines with article metadata", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async (url) => ({
        ok: true,
        text: async () => url === "https://www.uefa.com/"
            ? `<div class="card editorial-content">
                <a href="/news-media/news/example/">Headline from UEFA</a>
            </div>`
            : `<meta name="description" content="UEFA summary">
                <meta property="og:image" content="https://images.example.com/uefa.jpg">`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await uefaHandler({ httpMethod: "GET" });
    const article = JSON.parse(response.body).news[0];

    assert.equal(response.statusCode, 200);
    assert.equal(article.description, "UEFA summary");
    assert.equal(article.image, "https://images.example.com/uefa.jpg");
});

test("extracts EFE headline, summary, image, and link from its section page", () => {
    const html = `<div class="e-con-inner">
        <div class="elementor-widget-theme-post-featured-image">
            <img src="https://images.example.com/efe.jpg">
        </div>
        <div class="elementor-widget-theme-post-title">
            <h2><a href="/espana/2025-01-01/example/">Titular de EFE</a></h2>
        </div>
        <div class="elementor-widget-theme-post-excerpt"><p>Resumen de EFE.</p></div>
    </div>`;

    assert.deepEqual(extractEfeArticles(html), [{
        title: "Titular de EFE",
        image: "https://images.example.com/efe.jpg",
        description: "Resumen de EFE.",
        url: "https://efe.com/espana/2025-01-01/example/",
        author: "EFE"
    }]);
});

test("returns parsed articles from the EFE section page", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async () => ({
        ok: true,
        text: async () => `<div class="e-con-inner">
            <div class="elementor-widget-theme-post-title"><h2><a href="/espana/noticia/">Titular EFE</a></h2></div>
            <div class="elementor-widget-theme-post-excerpt">Resumen</div>
        </div>`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await efeHandler({ httpMethod: "GET" });

    assert.equal(response.statusCode, 200);
    assert.equal(JSON.parse(response.body).news[0].title, "Titular EFE");
});

test("extracts Diario AS headline cards without duplicate links", () => {
    const html = `<article class="s s--scr s--v">
        <figure class="s_m"><img src="https://images.example.com/as.jpg"></figure>
        <h2><a href="/futbol/noticia/">Titular de AS</a></h2>
    </article>
    <article class="s s--scr s--v">
        <h2><a href="https://as.com/futbol/noticia/">Titular duplicado</a></h2>
    </article>`;

    assert.deepEqual(extractAsArticleCards(html), [{
        title: "Titular de AS",
        image: "https://images.example.com/as.jpg",
        description: "",
        url: "https://as.com/futbol/noticia/",
        author: "Diario AS"
    }]);
});

test("returns Diario AS articles with descriptions from article metadata", async (context) => {
    const originalFetch = global.fetch;
    global.fetch = async (url) => ({
        ok: true,
        text: async () => url === "https://as.com/"
            ? `<article class="s">
                <figure class="s_m"><img src="https://images.example.com/as.jpg"></figure>
                <h2><a href="/futbol/noticia/">Titular de AS</a></h2>
            </article>`
            : `<html><head><meta name="description" content="Resumen del artículo AS"></head></html>`
    });
    context.after(() => {
        global.fetch = originalFetch;
    });

    const response = await diarioAsHandler({ httpMethod: "GET" });
    const article = JSON.parse(response.body).news[0];

    assert.equal(response.statusCode, 200);
    assert.equal(article.description, "Resumen del artículo AS");
    assert.equal(article.image, "https://images.example.com/as.jpg");
});
