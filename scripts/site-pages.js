// Landing page stays separate from record generation. Future Denken-only shop
// pages can be added here; no shop link or product data is published today.
function createLandingPage({ documentHead, siteUrl, materialLinks = "" }) {
  const description = '数学の学びを生かし、物理への理解も深めたい。そんな思いから、電験三種の学習を始め、教材づくりにも挑戦することにしました。';
  return `<!doctype html>
<html lang="ja">
<head>
${documentHead({title: 'ゼロから電験｜電験三種・理論を基礎から学ぶ', description, url: `${siteUrl}/`})}
<link rel="stylesheet" href="./assets/landing.css">
</head>
<body>
<a class="skip-link" href="#main">本文へ移動</a>
<header class="hero">
  <h1 class="visually-hidden">ゼロから電験</h1>
  <img class="denken-banner" src="./assets/denken-banner.png" width="1672" height="941" fetchpriority="high" decoding="async" alt="ゼロから電験。電験に必要な数学を、基礎から。64歳からの挑戦と学習記録">
</header>
<main class="home-main" id="main">
  <p class="introduction">${description}</p>
  <div class="physics-update">
    <p>YouTubeではAIと一緒に電験の基礎から学び、このサイトでは、学習内容のまとめや疑問点の図解・補足解説、問題演習の記録などを残しています。</p>
    <p>資格取得に必要な知識だけでなく、電気の原理や仕組みも少しずつ理解していきたいと思っています。</p>
    <p><a href="https://www.youtube.com/@zero-denken">▼ YouTube「ゼロから電験」</a></p>
  </div>
  <nav class="entrances" aria-label="電験の学習記録">
    <a class="entrance" href="./study-log.html">
      <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12c-5-4-12-5-20-3v29c8-2 15-1 20 3 5-4 12-5 20-3V9c-8-2-15-1-20 3v29"/><path d="M10 16c3-.4 6 0 8 1m-8 6c3-.4 6 0 8 1m12-7c2-1 5-1.4 8-1m-8 8c2-1 5-1.4 8-1"/></svg>
      <h2>学習記録</h2>
      <p>日々の学びを、写真とコメントで。</p>
    </a>
  </nav>
  ${materialLinks ? `<p>${materialLinks}</p>` : ""}
</main>
<footer class="footer"><a href="https://sakurak02.github.io/some-clouds/">some clouds</a></footer>
</body>
</html>`;
}
module.exports = { createLandingPage };
