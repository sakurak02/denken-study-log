const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { decode, attr, tags, isNoindex } = require("./seo");
const { loadLogs } = require("./load-logs");

function checkSeo(publicDir = path.resolve(__dirname, "../public"), site = "https://sakurak02.github.io/denken-study-log/") {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? (!["assets", "images"].includes(entry.name) ? walk(file) : []) : entry.isFile() ? [file] : [];
  });
  const destination = (url) => {
    assert.ok(url.href.startsWith(site), `URL outside site: ${url.href}`);
    const file = path.resolve(publicDir, decodeURIComponent(url.pathname.slice(new URL(site).pathname.length)), url.pathname.endsWith("/") ? "index.html" : "");
    assert.ok(file.startsWith(path.resolve(publicDir) + path.sep), `Unsafe URL: ${url.href}`);
    assert.ok(fs.existsSync(file) && fs.statSync(file).isFile(), `Missing local file: ${url.href}`);
    return file;
  };
  const sitemap = fs.readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
  assert.match(sitemap, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decode(match[1]));
  assert.ok(urls.length, "Empty sitemap");
  assert.equal(new Set(urls).size, urls.length, "Duplicate sitemap URLs");
  const titles = new Map();
  const descriptions = new Map();
  const pages = new Map();
  let references = 0;
  for (const file of walk(publicDir).filter((file) => file.endsWith(".html") && !/^(?:google.*|404)\.html$/.test(path.basename(file)))) {
    const html = fs.readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const relative = path.relative(publicDir, file).split(path.sep).map(encodeURIComponent).join("/").replace(/(^|\/)index\.html$/, "$1");
    const currentUrl = new URL(relative, site).href;
    const canonicalTags = tags(html, "link").filter((tag) => attr(tag, "rel") === "canonical");
    assert.equal(canonicalTags.length, 1, `${relative}: canonical must be unique`);
    const canonical = attr(canonicalTags[0], "href");
    const expected = relative.match(/^daily\/\d{8}\/category-\d+\.html$/) ? new URL("./", currentUrl).href : currentUrl;
    assert.equal(canonical, expected, `${relative}: unexpected canonical`);
    destination(new URL(canonical));
    const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const headings = tags(body, "h[1-6]").map((tag) => Number(tag.match(/^<h([1-6])/i)[1]));
    assert.equal(headings.filter((level) => level === 1).length, 1, `${relative}: exactly one h1 required`);
    assert.equal(headings[0], 1, `${relative}: first heading must be h1`);
    for (let i = 1; i < headings.length; i++) assert.ok(headings[i] <= headings[i - 1] + 1, `${relative}: skipped heading level`);
    assert.ok(!isNoindex(html), `${relative}: noindex blocks indexing`);
    for (const meta of tags(html, "meta")) {
      if (/^(robots|googlebot)$/i.test(attr(meta, "name") || "")) assert.doesNotMatch(attr(meta, "content") || "", /\b(nofollow|none)\b/i, `${relative}: robots restriction`);
    }
    const titleTags = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
    const descriptionTags = tags(html, "meta").filter((tag) => attr(tag, "name")?.toLowerCase() === "description");
    assert.equal(titleTags.length, 1, `${relative}: exactly one title required`);
    assert.equal(descriptionTags.length, 1, `${relative}: exactly one description required`);
    const title = decode(titleTags[0][1]).trim();
    const description = attr(descriptionTags[0], "content")?.trim();
    assert.ok(title && description, `${relative}: empty metadata`);
    assert.ok(!titles.has(title), `${relative}: duplicate title with ${titles.get(title)}`);
    assert.ok(!descriptions.has(description), `${relative}: duplicate description with ${descriptions.get(description)}`);
    titles.set(title, relative);
    descriptions.set(description, relative);
    if (canonical === currentUrl) assert.ok(urls.includes(currentUrl), `${relative}: missing from sitemap`);
    else assert.ok(!urls.includes(currentUrl), `${relative}: noncanonical sitemap URL`);
    assert.ok(tags(html, "link").some((tag) => attr(tag, "rel") === "alternate" && attr(tag, "type") === "application/rss+xml" && attr(tag, "href") === `${site}feed.xml`), `${relative}: missing RSS discovery`);
    for (const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) JSON.parse(match[1]);
    const links = [];
    for (const tag of tags(body, "(?:a|img|link|script|source)")) {
      if (/^<img\b/i.test(tag)) assert.notEqual(attr(tag, "alt"), undefined, `${relative}: missing image alt`);
      const targets = [attr(tag, "href") ?? attr(tag, "src")].filter(Boolean);
      if (attr(tag, "srcset")) targets.push(...attr(tag, "srcset").split(",").map((value) => value.trim().split(/\s+/)[0]));
      for (const target of targets) {
        const url = new URL(target, currentUrl);
        if (!url.href.startsWith(site)) {
          if (target.startsWith("/")) assert.notEqual(url.origin, new URL(site).origin, `${relative}: root-relative link escapes project: ${target}`);
          continue;
        }
        const file = destination(url);
        if (url.hash && file.endsWith(".html")) assert.ok(tags(fs.readFileSync(file, "utf8"), "[a-z][a-z0-9-]*").some((tag) => attr(tag, "id") === decodeURIComponent(url.hash.slice(1))), `${relative}: missing anchor ${target}`);
        if (/^<a\b/i.test(tag) && file.endsWith(".html")) links.push(url.href.split("#")[0].split("?")[0]);
        references++;
      }
    }
    // External scripts are ignored, local script files must exist as well.
    for (const tag of tags(html, "script")) {
      const src = attr(tag, "src");
      if (src && new URL(src, currentUrl).href.startsWith(site)) destination(new URL(src, currentUrl));
    }
    pages.set(currentUrl, { canonical, links });
  }
  for (const url of urls) {
    destination(new URL(url));
    assert.equal(pages.get(url)?.canonical, url, `Sitemap must contain indexable canonical HTML only: ${url}`);
  }
  const reachable = new Set();
  const pending = [site];
  while (pending.length) {
    const url = pending.pop();
    if (reachable.has(url)) continue;
    reachable.add(url);
    pending.push(...(pages.get(url)?.links || []));
  }
  for (const url of urls) assert.ok(reachable.has(url), `Page is not linked from the homepage: ${url}`);
  const rss = fs.readFileSync(path.join(publicDir, "feed.xml"), "utf8");
  assert.match(rss, /<rss version="2\.0"/);
  assert.match(rss, /<language>ja<\/language>/);
  const self = tags(rss, "atom:link").find((tag) => attr(tag, "rel") === "self");
  assert.equal(attr(self || "", "href"), `${site}feed.xml`, "RSS self URL");
  const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  assert.ok(items.length <= 30, "RSS must contain at most 30 records");
  const guids = new Set();
  let previousDate = Infinity;
  for (const [, item] of items) {
    const link = decode(item.match(/<link>([^<]+)<\/link>/)?.[1]);
    assert.ok(urls.includes(link), "RSS item missing from sitemap");
    const guid = decode(item.match(/<guid\b[^>]*>([^<]+)<\/guid>/)?.[1]);
    assert.equal(guid, link, "RSS guid must be the permanent daily URL");
    assert.ok(!guids.has(guid), "Duplicate RSS item");
    guids.add(guid);
    const date = Date.parse(item.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1]);
    assert.ok(Number.isFinite(date) && date <= previousDate, "RSS dates must be newest first");
    previousDate = date;
  }
  const expectedRecords = loadLogs(path.join(publicDir, "../logs")).sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 30);
  assert.deepEqual([...guids], expectedRecords.map((log) => `${site}daily/${log.dateKey}/`), "RSS records do not match source records");
  const robots = fs.readFileSync(path.join(publicDir, "robots.txt"), "utf8");
  assert.ok(robots.includes(`Sitemap: ${site}sitemap.xml`), "Missing sitemap in robots.txt");
  assert.doesNotMatch(robots, /^Disallow:\s*\//im, "robots.txt blocks crawling");
  return { pages: pages.size, sitemapUrls: urls.length, references, rssItems: items.length };
}

if (require.main === module) {
  const result = checkSeo();
  console.log(`SEO checks passed: ${result.pages} HTML pages, ${result.sitemapUrls} sitemap URLs, ${result.references} local references, ${result.rssItems} RSS items.`);
}
module.exports = { checkSeo };
