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
- `.github/workflows/deploy.yml`：テスト・生成・GitHub Pages公開。

現在はショップページもショップへの入口も生成しません。将来、電験教材の販売開始時に、`site-pages.js` に専用ショップを追加し、`build.js` に出力・サイトマップ登録を追加できます。学習記録の保存方式はそのまま使えます。数学・物理サイトの教材データは含めていません。解析タグも流用していません。

## GitHub Pagesの設定

Settings → Pages → Build and deployment → Source を **GitHub Actions** にします。リポジトリのActionsが有効なら、mainへのPushで自動公開されます。手動再実行はActions → Deploy Denken Study Log → Run workflowです。

## サイトマップと検索エンジン

公開サイトマップは <https://sakurak02.github.io/denken-study-log/sitemap.xml> です。
mainへのpush時に、GitHub Actionsがページ生成後の公開HTMLを走査し、毎回自動更新して公開します。
トップ、学習記録一覧、日別ページ、カテゴリー別ページを掲載します。
`index.html` は末尾 `/` のURLに統一します。

今後の教材ページは `public/materials/` にHTMLと必要なファイルを追加してください（例：`public/materials/ohms-law/index.html`）。
このディレクトリはビルド時に保持され、HTMLはサイトマップに自動掲載されます。
将来スクリプトで教材を生成する場合も、`writeSitemap()` の呼び出し前に公開HTMLを出力すれば自動反映されます。
教材への案内リンクや各ページのcanonical URLは、教材作成時に設定してください。

Google所有権確認用HTML、404ページ、画像・アセット、`robots` または `googlebot` のmetaタグで `noindex` / `none` を指定したページは掲載しません。
所有権確認HTMLの内容はビルドで変更しません。
`robots.txt` はクロールを許可し、サイトマップのURLを通知します。
Search Consoleには上記の `sitemap.xml` を送信できます。掲載・送信によってインデックス登録が保証されるわけではありません。

## 開発時の確認

Node.js 22以上で実行します。

```sh
npm ci
npm test
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory public
```

`http://127.0.0.1:4173/` を開きます。生成されたHTMLはGitに含めず、GitHub Actionsが毎回生成して公開します。更新の元は `logs/`、スクリプト、`public/assets/` です。
