const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('build publishes free categories, all records, numbered images and safe comments', () => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'denken-check-'));
  try {
    fs.cpSync(path.join(root, 'scripts'), path.join(fixture, 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(fixture, 'public/assets'), { recursive: true });
    for (let day = 1; day <= 25; day++) {
      const dd = String(day).padStart(2, '0');
      const key = `202611${dd}`;
      const folder = path.join(fixture, 'logs/2026/11', dd);
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, `${key}.md`), `---\ncategory: 電験の数学・自由分類\n---\n\n復習 ${day}\n\n<script>alert(1)</script>`);
      for (const number of [10, 2, 1]) fs.writeFileSync(path.join(folder, `${key}-${number}.webp`), `image-${number}`);
    }
    execFileSync(process.execPath, ['scripts/build.js'], { cwd: fixture, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') } });
    const index = fs.readFileSync(path.join(fixture, 'public/study-log.html'), 'utf8');
    assert.equal((index.match(/class="daily-log-card"/g) || []).length, 20);
    assert.equal((index.match(/class="daily-log-archive-item"/g) || []).length, 5);
    assert.ok(index.indexOf('data-date-key="20261125"') < index.indexOf('data-date-key="20261124"'));
    assert.ok(index.includes('mobile.matches ? 5 : 20'));
    assert.ok(index.includes('電験の数学・自由分類'));
    assert.ok(!index.includes('数学I｜数と式'));
    assert.ok(!index.includes('<script>alert(1)</script>'));
    const dayPage = fs.readFileSync(path.join(fixture, 'public/daily/20261125/index.html'), 'utf8');
    assert.ok(dayPage.indexOf('href="./images/20261125-2.webp"') < dayPage.indexOf('href="./images/20261125-10.webp"'));
    assert.ok(dayPage.includes('target="_blank" rel="noopener"'));
    assert.ok(dayPage.includes('を原寸で開く'));
    assert.ok(dayPage.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(dayPage.includes('コメント'));
    assert.ok(fs.readFileSync(path.join(fixture, 'public/daily/20261125/images/20261125-1.webp'), 'utf8') === 'image-1');
    const landing = fs.readFileSync(path.join(fixture, 'public/index.html'), 'utf8');
    assert.ok(landing.includes('数学の学びを生かし、物理への理解も深めたい。そんな思いから、電験三種の「理論」に絞って学習し、教材づくりにも挑戦することにしました。'));
    assert.ok(!landing.includes('Shop') && !landing.includes('shop/'));
    assert.ok(!fs.existsSync(path.join(fixture, 'public/shop')));
    const sitemap = fs.readFileSync(path.join(fixture, 'public/sitemap.xml'), 'utf8');
    assert.equal((sitemap.match(/<url>/g) || []).length, 27);
    assert.ok(!sitemap.includes('math-study-log') && !sitemap.includes('/shop/'));
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('an empty site builds without fabricated study records', () => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'denken-empty-'));
  try {
    fs.cpSync(path.join(root, 'scripts'), path.join(fixture, 'scripts'), { recursive: true });
    execFileSync(process.execPath, ['scripts/build.js'], { cwd: fixture, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') } });
    const page = fs.readFileSync(path.join(fixture, 'public/study-log.html'), 'utf8');
    assert.ok(page.includes('学習記録はまだありません。'));
    assert.ok(!page.includes('data-daily-log-entry'));
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('sitemap discovers category and material pages on each build and preserves verification HTML', () => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'denken-seo-'));
  const base = 'https://sakurak02.github.io/denken-study-log';
  try {
    fs.cpSync(path.join(root, 'scripts'), path.join(fixture, 'scripts'), { recursive: true });
    const publicDir = path.join(fixture, 'public');
    const materials = path.join(publicDir, 'materials');
    fs.mkdirSync(materials, { recursive: true });
    fs.writeFileSync(path.join(materials, 'index.html'), '<h1>教材</h1>');
    fs.writeFileSync(path.join(materials, 'hidden.html'), '<meta content="noindex, follow" name="robots">');
    fs.writeFileSync(path.join(materials, '404.html'), '<h1>Not found</h1>');
    const verification = fs.readFileSync(path.join(root, 'public/google296662f7c3e82eca.html'));
    const verificationPath = path.join(publicDir, 'google296662f7c3e82eca.html');
    fs.writeFileSync(verificationPath, verification);
    const logDir = path.join(fixture, 'logs/2026/12/06');
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(path.join(logDir, '20261206.md'), '---\ncategories:\n  - category: 数学\n    images: []\n  - category: 理論\n    images: []\n---\n\n復習');
    const build = () => execFileSync(process.execPath, ['scripts/build.js'], {
      cwd: fixture, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules') }
    });
    build();
    const readUrls = () => [...fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
    assert.deepEqual(readUrls(), [
      `${base}/`, `${base}/daily/20261206/`,
      `${base}/daily/20261206/category-1.html`, `${base}/daily/20261206/category-2.html`,
      `${base}/materials/`, `${base}/study-log.html`
    ]);
    fs.writeFileSync(path.join(materials, '新教材.html'), '<h1>新教材</h1>');
    fs.unlinkSync(path.join(materials, 'index.html'));
    fs.mkdirSync(path.join(fixture, 'logs/2026/12/07'), { recursive: true });
    fs.writeFileSync(path.join(fixture, 'logs/2026/12/07/20261207.md'), '新しい学習記録');
    build();
    assert.ok(readUrls().includes(`${base}/materials/${encodeURIComponent('新教材')}.html`));
    assert.ok(readUrls().includes(`${base}/daily/20261207/`));
    assert.ok(!readUrls().includes(`${base}/materials/`));
    assert.deepEqual(fs.readFileSync(verificationPath), verification);
    assert.equal(fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf8'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
