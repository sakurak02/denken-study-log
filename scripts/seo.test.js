const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { checkSeo } = require('./check-seo');
const { webpSize, attr, isNoindex } = require('./seo');
const root = path.resolve(__dirname, '..');
const site = 'https://sakurak02.github.io/denken-study-log/';

function fixture(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'denken-seo-gate-'));
  try {
    fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
    fs.cpSync(path.join(root, 'public/assets'), path.join(dir, 'public/assets'), { recursive: true });
    fs.cpSync(path.join(root, 'public/images'), path.join(dir, 'public/images'), { recursive: true });
    const build = () => execFileSync(process.execPath, ['scripts/build.js'], { cwd: dir, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') } });
    run(dir, build);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function log(dir, day, body) {
  const key = `202611${String(day).padStart(2, '0')}`;
  const folder = path.join(dir, `logs/2026/11/${String(day).padStart(2, '0')}`);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, `${key}.md`), body);
  return folder;
}
function webp(width = 640, height = 480) {
  const bytes = Buffer.alloc(30);
  bytes.write('RIFF'); bytes.writeUInt32LE(22, 4); bytes.write('WEBPVP8X', 8);
  bytes.writeUInt32LE(10, 16); bytes.writeUIntLE(width - 1, 24, 3); bytes.writeUIntLE(height - 1, 27, 3);
  return bytes;
}

test('study themes and optional YouTube links keep daily URLs, full WebP images and SEO valid', () => fixture((dir, build) => {
  const folder = log(dir, 1, '---\ncategory: 理論・自由入力\n学習テーマ: "電圧と電流 <基礎>"\nYouTube: https://youtu.be/abcdefghijk?t=10\n---\n\nカラー図解で復習。');
  for (const n of [1, 2]) fs.writeFileSync(path.join(folder, `20261101-${n}.webp`), webp(1200, 1800));
  for (const ext of ['png', 'pdf']) fs.writeFileSync(path.join(folder, `20261101-3.${ext}`), 'not for publication');
  log(dir, 2, '---\ncategory: 復習\n学習テーマ:\nYouTube:\n---\n\n従来の記録');
  build();
  const publicDir = path.join(dir, 'public');
  assert.equal(checkSeo(publicDir).rssItems, 2);
  const url = `${site}daily/20261101/`;
  const file = path.join(publicDir, 'daily/20261101/index.html');
  let day = fs.readFileSync(file, 'utf8');
  assert.ok(day.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(day.includes('<p class="study-theme">電圧と電流 &lt;基礎&gt;</p>'));
  assert.ok(day.includes('href="https://youtu.be/abcdefghijk?t=10" target="_blank" rel="noopener noreferrer"'));
  assert.ok(day.includes('関連するYouTube動画'));
  assert.equal((day.match(/class="daily-sheet-image"/g) || []).length, 2);
  assert.ok(day.includes('href="./images/20261101-1.webp" target="_blank"'));
  assert.ok(day.includes('width="1200" height="1800"'));
  assert.deepEqual(fs.readdirSync(path.join(publicDir, 'daily/20261101/images')).sort(), ['20261101-1.webp', '20261101-2.webp']);
  assert.ok(!day.includes('download=') && !day.includes('<iframe'));
  const index = fs.readFileSync(path.join(publicDir, 'study-log.html'), 'utf8');
  assert.ok(index.includes('data-theme="電圧と電流 &lt;基礎&gt;"'));
  assert.ok(index.includes('theme.textContent = entry.theme'));
  const legacy = fs.readFileSync(path.join(publicDir, 'daily/20261102/index.html'), 'utf8');
  assert.ok(!legacy.includes('id="youtube-heading"') && !legacy.includes('<p class="study-theme">'));
  fs.appendFileSync(path.join(folder, '20261101.md'), '\n学習コメントを追記。');
  build();
  day = fs.readFileSync(file, 'utf8');
  assert.ok(day.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(day.includes('学習コメントを追記。'));
  assert.equal(checkSeo(publicDir).rssItems, 2);
}));

test('YouTube video links validate before publication, without changing legacy input', () => fixture((dir) => {
  const { loadLogs } = require('./load-logs');
  const folder = log(dir, 1, '');
  const file = path.join(folder, '20261101.md');
  const set = (value) => fs.writeFileSync(file, `---\ncategory: 自由分類\n学習テーマ: テーマ\nYouTube: ${value}\n---\n\nコメント`);
  for (const url of ['https://www.youtube.com/watch?v=abcdefghijk&list=sample', 'https://youtu.be/abcdefghijk', 'https://www.youtube.com/shorts/abcdefghijk', 'https://www.youtube.com/live/abcdefghijk']) {
    set(url);
    assert.equal(loadLogs(path.join(dir, 'logs'))[0].youtube, url);
  }
  for (const url of ['javascript:alert(1)', 'https://youtube.com.evil.example/watch?v=abcdefghijk', 'https://www.youtube.com/', 'http://youtu.be/abcdefghijk', 'https://user:password@youtu.be/abcdefghijk', 'https://youtu.be/']) {
    set(url);
    assert.throws(() => loadLogs(path.join(dir, 'logs')), /20261101\.md.*YouTube/);
  }
}));

test('SEO automation covers records, category canonical, material lifecycle, RSS and preserved files', () => fixture((dir, build) => {
  const folder = log(dir, 1, '---\ncategories:\n  - category: 直流回路\n    images: [1]\n  - category: 数学\n    images: [2]\n教材: 回路の基礎\n範囲: オームの法則\n---\n\n# 復習\n\n電圧と電流。\n\n#### 式\n\n$V=IR$');
  for (const n of [1, 2]) fs.writeFileSync(path.join(folder, `20261101-${n}.webp`), webp());
  log(dir, 2, '---\ncategory: 静電気\n---\n');
  fs.mkdirSync(path.join(dir, 'materials'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'materials/ohms-law.md'), '---\ntitle: オームの法則\n---\n\n# オームの法則\n\n電験三種の理論に必要な回路の基礎。\n\n### 電圧と電流\n\n[学習記録](../../daily/20261101/)\n\n![電験のバナー](../../assets/denken-banner.png)');
  const verification = fs.readFileSync(path.join(root, 'public/google296662f7c3e82eca.html'));
  const verificationFile = path.join(dir, 'public/google296662f7c3e82eca.html');
  fs.writeFileSync(verificationFile, verification);
  build();
  const publicDir = path.join(dir, 'public');
  const result = checkSeo(publicDir);
  assert.equal(result.pages, 8);
  assert.equal(result.sitemapUrls, 6);
  assert.equal(result.rssItems, 2);
  const day = fs.readFileSync(path.join(publicDir, 'daily/20261101/index.html'), 'utf8');
  assert.match(day, /電験三種・理論の学習記録/);
  assert.match(day, /オームの法則/);
  assert.match(day, /width="640" height="480" loading="eager" decoding="async"/);
  assert.match(day, /loading="lazy" decoding="async"/);
  assert.match(day, /h3 class="markdown-heading-original-1"/);
  assert.match(day, /h4 class="markdown-heading-original-4"/);
  assert.match(day, /mathjax@3/);
  assert.doesNotMatch(fs.readFileSync(path.join(publicDir, 'daily/20261102/index.html'), 'utf8'), /mathjax@3/);
  const category = fs.readFileSync(path.join(publicDir, 'daily/20261101/category-1.html'), 'utf8');
  assert.match(category, /rel="canonical" href="https:\/\/sakurak02.github.io\/denken-study-log\/daily\/20261101\/"/);
  const material = fs.readFileSync(path.join(publicDir, 'materials/ohms-law/index.html'), 'utf8');
  assert.match(material, /<h1>オームの法則<\/h1>/);
  assert.match(material, /<h2 class="markdown-heading-original-3">/);
  assert.match(material, /width="1672" height="941"/);
  const rss = fs.readFileSync(path.join(publicDir, 'feed.xml'), 'utf8');
  assert.ok(rss.indexOf('daily/20261102/') < rss.indexOf('daily/20261101/'));
  assert.match(rss, /Sat, 31 Oct 2026 15:00:00 GMT/);
  assert.deepEqual(fs.readFileSync(verificationFile), verification);
  // Repeated builds preserve content, and deletion removes only generated material HTML.
  build();
  assert.equal(checkSeo(publicDir).pages, 8);
  fs.unlinkSync(path.join(dir, 'materials/ohms-law.md'));
  fs.writeFileSync(path.join(publicDir, 'materials/ohms-law/keep.txt'), 'keep');
  build();
  assert.ok(!fs.existsSync(path.join(publicDir, 'materials/ohms-law/index.html')));
  assert.equal(fs.readFileSync(path.join(publicDir, 'materials/ohms-law/keep.txt'), 'utf8'), 'keep');
  assert.equal(checkSeo(publicDir).sitemapUrls, 4);
}));

test('SEO gate blocks broken metadata, headings, image alt, internal links, sitemap and RSS', () => fixture((dir, build) => {
  log(dir, 1, '---\ncategory: 回路\n---\n\n記録');
  build();
  const publicDir = path.join(dir, 'public');
  checkSeo(publicDir);
  const cases = [
    ['index.html', (s) => s.replace(/<title>[\s\S]*?<\/title>/, ''), /title/],
    ['index.html', (s) => s.replace(/<meta name="description"[^>]*>/, ''), /description/],
    ['index.html', (s) => s.replace(/rel="canonical" href="[^"]*"/, 'rel="canonical" href="https://example.com/"'), /canonical/],
    ['index.html', (s) => s.replace('</main>', '<h3>飛び越し</h3><h5>見出し</h5></main>'), /heading/],
    ['index.html', (s) => s.replace('</head>', "<META CONTENT='NOINDEX, FOLLOW' NAME='GOOGLEBOT'></head>"), /noindex/],
    ['index.html', (s) => s.replace('alt="ゼロから電験。電験に必要な数学を、基礎から。64歳からの挑戦と学習記録"', ''), /alt/],
    ['index.html', (s) => s.replace('href="./study-log.html"', 'href="./missing.html"'), /Missing local/],
    ['index.html', (s) => s.replace('href="#main"', 'href="#missing"'), /anchor/],
    ['index.html', (s) => s.replace('href="./study-log.html"', 'href="/study-log.html"'), /escapes project/],
    ['sitemap.xml', (s) => s.replace(/<url>\s*<loc>[^<]*daily[^]*?<\/url>/, ''), /missing from sitemap/],
    ['feed.xml', (s) => s.replace(/<item>[\s\S]*?<\/item>/, ''), /RSS records/],
    ['robots.txt', (s) => s + '\nDisallow: /\n', /blocks crawling/],
  ];
  for (const [name, mutate, error] of cases) {
    const file = path.join(publicDir, name);
    const source = fs.readFileSync(file, 'utf8');
    try { fs.writeFileSync(file, mutate(source)); assert.throws(() => checkSeo(publicDir), error, name); }
    finally { fs.writeFileSync(file, source); }
  }
  checkSeo(publicDir);
}));

test('RSS retains the newest 30 records and escapes XML content', () => fixture((dir, build) => {
  for (let day = 1; day <= 30; day++) log(dir, day, '---\ncategory: 回路 & 数学\n---\n\n電圧 < 電流 & 抵抗');
  const folder = path.join(dir, 'logs/2026/12/01');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, '20261201.md'), '---\ncategory: 最新\n---\n\n復習');
  build();
  assert.equal(checkSeo(path.join(dir, 'public')).rssItems, 30);
  const rss = fs.readFileSync(path.join(dir, 'public/feed.xml'), 'utf8');
  assert.ok(!rss.includes('daily/20261101/'));
  assert.match(rss, /回路 &amp; 数学/);
  assert.match(rss, /電圧 &lt; 電流 &amp; 抵抗/);
}));

test('WebP sizes and HTML attributes are read without changing assets', () => fixture((dir) => {
  const file = path.join(dir, 'image.webp');
  for (const kind of ['VP8X', 'VP8 ', 'VP8L']) {
    const bytes = webp(); bytes.write(kind, 12);
    if (kind === 'VP8 ') { Buffer.from('9d012a', 'hex').copy(bytes, 23); bytes.writeUInt16LE(640, 26); bytes.writeUInt16LE(480, 28); }
    if (kind === 'VP8L') { bytes[20] = 0x2f; bytes.writeUInt32LE((639 | (479 << 14)) >>> 0, 21); }
    fs.writeFileSync(file, bytes);
    assert.deepEqual(webpSize(file), { width: 640, height: 480 });
    assert.deepEqual(fs.readFileSync(file), bytes);
  }
  fs.writeFileSync(file, 'invalid'); assert.equal(webpSize(file), null);
  assert.equal(attr('<meta data-name="wrong" NAME=description content=hello>', 'name'), 'description');
  assert.ok(isNoindex("<META content='NOINDEX' NAME='robots'>"));
  assert.ok(!isNoindex('<!-- <meta name="robots" content="noindex"> -->'));
}));
