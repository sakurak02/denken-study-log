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
