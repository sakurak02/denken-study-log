# ゼロから電験

数学の学びを生かし、物理への理解も深めたい。そんな思いから、電験三種の「理論」に絞って学習し、教材づくりにも挑戦することにしました。

公開URL：<https://sakurak02.github.io/denken-study-log/>

学習記録：<https://sakurak02.github.io/denken-study-log/study-log.html>

## 毎日の更新（VS Code・GitHub Desktop）

1. VS Codeで **denken-study-log** を開きます。
2. 学習日のフォルダを作成します。例：`logs/2026/12/05/`。
3. 公開する学習画像をWebPで保存します。`20261205-1.webp`、`20261205-2.webp` のように1から順に番号を付けます。1枚目が一覧の代表画像です。
4. 同じフォルダに `20261205.md` を作ります。`denkenlog` と入力してスニペットを選びます（候補が出なければ Control + Space）。または `templates/daily.md` の内容をコピーします。
5. `category:` に自由なカテゴリー名、区切り線の下にコメントを入力します。日付はフォルダから自動取得します。
6. GitHub Desktopで **denken-study-log** を選択し、画像とMarkdownを確認してCommitし、`Push origin` を押します。`main` へのPushで公開処理が始まります。
7. GitHubのActionsで **Deploy Denken Study Log** の成功を確認し、公開サイトを再読み込みします。

一覧HTMLやJSONの編集、some-cloudsの更新は不要です。通常、ローカルでのビルドも不要です。

```text
logs/2026/12/05/
├── 20261205.md
├── 20261205-1.webp
└── 20261205-2.webp
```

```markdown
---
category: 三角関数
---

今日は三角比と正弦波の関係を復習しました。
```

カテゴリーは固定の候補から選ぶ必要がありません。未入力は「未分類」です。コメントはMarkdownに対応し、空欄でも保存できます。画像がない日も記録できます。年は4桁、月日は2桁にし、Markdown・画像の日付をフォルダの日付と揃えてください。

複数カテゴリーに写真を分ける場合は、数学サイトと同じ形式で指定できます。

```markdown
---
categories:
  - category: 三角関数
    images: [1, 2]
  - category: 複素数
    images: [3]
---

ここにその日のコメントを書きます。
```

## 表示と画像の管理

- 日付の新しい順に表示します。PCは最新20件、画面幅600px以下は最新5件です。
- それ以前の記録は「過去の学習記録」の年・月から開けます。カテゴリー別一覧からも全記録にアクセスできます。
- 画像は連番の数値順です（1、2、…、10）。日別ページの画像をクリックすると新しいタブで原寸表示します。ブラウザの拡大操作も利用できます。
- 元画像は `logs/` に保存します。公開時に `public/daily/YYYYMMDD/images/` へコピーされます。
- 写真は公開可能なものだけ保存してください。未販売教材、個人情報、認証情報はこのリポジトリに入れないでください。`private/`・`drafts/` は誤追加防止のため無視しますが、機密資料は別の非公開フォルダで管理してください。

## 構成と将来の教材販売

- `scripts/site-pages.js`：トップページの生成。添付バナーと紹介文を使用。
- `scripts/build.js`：一覧、日別、カテゴリー別ページ、サイトマップの生成。
- `scripts/load-logs.js`：数学サイトと共通の保存形式の読み込み。自由カテゴリーをそのまま保持。
- `public/assets/`：バナー、スタイル、アイコン。
- `scripts/seo.js`：画像寸法、HTML属性の読み取り、Git履歴による更新日の取得。
- `scripts/check-seo.js`：公開前のSEO・内部リンク検査。
- `.github/workflows/deploy.yml`：テスト・生成・SEO検査・GitHub Pages公開。

現在は教材が未登録のため、教材ページも教材への入口も表示しません。今後の電験三種・理論の教材は、下記のMarkdownから生成できます。販売機能は追加していません。学習記録の保存方式はそのままです。数学・物理サイトの教材データや解析タグは含めていません。

## GitHub Pagesの設定

Settings → Pages → Build and deployment → Source を **GitHub Actions** にします。リポジトリのActionsが有効なら、mainへのPushで自動公開されます。手動再実行はActions → Deploy Denken Study Log → Run workflowです。

## サイトマップと検索エンジン

公開サイトマップは <https://sakurak02.github.io/denken-study-log/sitemap.xml> です。
mainへのpush時に、GitHub Actionsがページ生成後の公開HTMLを走査し、毎回自動更新して公開します。
トップ、学習記録一覧、日別ページ、教材などの正規URLを掲載します。
カテゴリー別写真のURLは維持し、canonicalを同じ日の日別本体に統一するため、サイトマップには日別本体だけを掲載します。
`index.html` は末尾 `/` のURLに統一します。

教材は下記の `materials/*.md` から追加する方法を推奨します。従来の `public/materials/` に置く手書きHTMLと画像も保持します。
手書きHTMLでは固有のtitle・description・自己参照canonical・h1・RSS自動検出リンクを設定し、公開ページからのリンクも追加してください。
生成済みHTMLと同じ出力先に手書きHTMLがある場合は、上書きせずビルドを停止します。

Google所有権確認用HTML、404ページ、画像・アセット、非正規URL、`robots` または `googlebot` のmetaタグで `noindex` / `none` を指定したページは掲載しません。
所有権確認HTMLの内容はビルドで変更しません。
`robots.txt` はクロールを許可し、サイトマップのURLを記載します。ただしクロール規則として参照されるのはホスト直下の `/robots.txt` です。プロジェクト配下のこのファイルだけを発見の根拠にはせず、Search Consoleにもサイトマップを登録してください。ホスト直下や他リポジトリの設定は変更しません。
Search Consoleには上記の `sitemap.xml` を送信できます。掲載・送信によってインデックス登録が保証されるわけではありません。

## SEO・RSSの自動管理

- 日別のtitle・description・画像altは、日付・カテゴリー・教材・範囲・コメントから自動生成します。説明文が空の日も日付とカテゴリー、写真枚数から固有の説明文を生成します。追加の入力欄は不要です。
- トップと学習記録一覧には異なるtitle・descriptionを設定し、電験三種の「理論」に絞ったサイトであることを伝えます。canonical、OGP、RSS自動検出リンクは既存の共通head生成処理で管理します。
- 各ページのh1は1件に統一します。コメントのMarkdown見出しはh3以下、教材の本文見出しはh2以下へ調整し、飛び越しを防ぎます。元の見出しレベルのクラスで従来の文字サイズを維持します。
- 既存の年月・カテゴリー・前後日のリンクを維持します。教材を登録するとトップ・学習記録一覧・日別から教材一覧へリンクし、教材からもトップ・学習記録へ戻れます。学習記録一覧にはRSSリンクがあります。
- WebPのヘッダーから画像の幅・高さを取得して領域を確保します。日別の最初の写真は通常読み込み、後続・一覧は遅延読み込みと非同期デコードです。Markdown内の画像も遅延読み込みし、ローカルのWebP・PNGでは寸法を取得します。画像データの変換や削除は行いません。
- トップのバナーは優先読み込み、案内画像には実寸を設定します。MathJaxは本文に数式の区切り（`$`、`\(`、`\[`）がある場合だけ読み込みます。
- サイトマップの `lastmod` は関連ファイルのGit最終コミット日時です。ビルド時刻は使いません。Git履歴のない環境では省略します。Actionsは完全な履歴を取得します。
- RSSは <https://sakurak02.github.io/denken-study-log/feed.xml> です。直近30件の学習記録を新しい日付順に配信します。学習記録のない現在も有効な空のフィードを生成します。`pubDate` は記録日の日本時間0時であり、実際の投稿時刻ではありません。教材の新着配信は含めません。

### 教材を追加する

`templates/material.md` をコピーして `materials/ohms-law.md` のように保存します。ファイル名は英数字・日本語・ハイフン・アンダースコアに対応し、先頭は文字か数字にします。画像用の `images.md`・`assets.md` は予約名です。フォルダは必要に応じて作成してください。

```markdown
---
title: オームの法則
description: 電験三種の理論に必要な、電圧・電流・抵抗の関係を基礎から解説します。
---

## 電圧と電流

ここに教材本文を書きます。
```

`title` は省略すると本文の最初のh1、なければファイル名から生成します。`description` は省略すると教材名と本文の抜粋から生成します。front matterは1行の `title:`・`description:` に対応し、本文は学習記録と同じMarkdownです。

mainへpushすると `/materials/ohms-law/` と教材一覧 `/materials/` を生成し、SEO設定・内部リンク・サイトマップも更新します。生成したHTMLを手編集する必要はありません。教材本文から特定の日別記録へのリンクを追加する場合は、例として `[関連する学習記録](../../daily/20261206/)` と書けます。実際に存在するURLを指定してください。

教材画像は `public/materials/images/` などに置けます。教材ページからは `![内容の説明](../images/filename.webp)` のように参照します。画像のaltに相当する説明を必ず記入し、装飾画像だけ空にしてください。

生成HTMLはGitの管理対象外です。ソースのMarkdownを削除すると次のビルドで対応する生成HTMLを削除し、サイトマップとリンクも更新します。手書きHTMLと画像は削除しません。教材が0件になれば生成した教材一覧と入口も表示しません。

### 公開前検査と失敗時の確認

`npm run check:seo` はビルド後の `public/` を検査します。GitHub Actionsも `npm test` → `npm run build` → `npm run check:seo` が成功した場合だけ公開します。

検査項目はtitle・descriptionの欠落/重複、canonical、h1と見出しレベル、意図しないnoindex/nofollow、画像alt、内部リンク・画像・スクリプト・フラグメントの参照先、トップからの到達性、サイトマップの正規URL・重複・掲載漏れ、RSSの記事・日付順・自己参照URLです。Google所有権確認用HTMLと404ページは通常のSEO検査対象から除外します。意図的なnoindexページを追加する場合も、通常コンテンツの公開検査では停止するため、用途を確認して検査対象の明示的な変更が必要です。

Actionsが失敗したら「Check SEO and internal links」または失敗したテストのログに出るファイル名と理由を確認し、Markdownのリンクや画像名、手書きHTMLのSEO設定を修正して再pushしてください。既存の公開版は検査失敗で置き換わりません。

2026年12月6日のローカル検証では7テストが成功し、現在の公開対象2HTML・2サイトマップURL・空RSSの検査が成功しています。テスト用の学習記録・教材でも、自動追加・削除、カテゴリー別canonical、画像寸法、XMLエスケープ、30記事の上限と、各種不備で検査が失敗することを確認しています。速度改善は実装上の確認であり、Core Web VitalsやLighthouseのスコアは測定していません。

## 開発時の確認

Node.js 22以上で実行します。

```sh
npm ci
npm test
npm run build
npm run check:seo
python3 -m http.server 4173 --bind 127.0.0.1 --directory public
```

`http://127.0.0.1:4173/` を開きます。生成されたHTMLはGitに含めず、GitHub Actionsが毎回生成して公開します。更新の元は `logs/`、スクリプト、`public/assets/` です。
