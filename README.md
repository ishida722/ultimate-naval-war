# ULTIMATE NAVAL WAR

船、空母、航空機、車両、歩兵を操作して戦う3D海戦ゲームです。ブラウザで動作し、PCとスマホの両方に対応しています。

- 現在の版: v1.24（2026年12月30日）
- 遊べる版: https://claude.ai/artifact/UU2M31vzUDfDK3qZVtXRut （作成者だけが開けます）
- 技術: Vite、TypeScript、three.js 0.187.0。3Dモデルと効果音はコードで作成し、画像や音声のファイルは使っていません。

![戦艦の戦闘画面](docs/images/before-after/new_ship.jpg)

## 遊ぶ方法

Node.js のLTS版が必要です。リポジトリの最上位で次のコマンドを実行し、表示されたURLを開きます。

```sh
npm install
npm run dev
```

公開用のファイルは `npm run build:all` で作成します。`dist/multi/` が複数ファイル版、`dist/single/index.html` が1枚HTML版です。1枚HTML版は、ブラウザで直接開いて遊べます。

## フォルダの構成

| 場所 | 内容 |
| --- | --- |
| `index.html`、`src/` | ゲームのソース。構成は [docs/architecture.md](docs/architecture.md) にあります |
| `release/index.html` | 移行前のv1.24の配布用ファイル |
| `original/index-v1.24.html` | 移行前のv1.24のソース（1つのHTMLファイル） |
| `original/index-v0.3.html` | 作り直す前の最初の版 |
| `docs/` | 仕様、状況、開発手順などのドキュメント |
| `docs/slides/index.html` | 共有用のビフォーアフターの資料（v1.7までの内容） |
| `docs/images/` | スクリーンショット |
| `tests/` | ゲームを自動操作して確認するスクリプト |
| `tools/` | 兵器の一覧を作成するスクリプト |

## ドキュメント

| ファイル | 内容 |
| --- | --- |
| [docs/status.md](docs/status.md) | 現在の状況、未決定事項、今後の候補。再開するときに最初に読みます |
| [docs/spec.md](docs/spec.md) | 現在の仕様（操作、遊び方、ルール） |
| [docs/roster.md](docs/roster.md) | 選べる船、航空機、車両などの一覧 |
| [docs/architecture.md](docs/architecture.md) | コードの構造と、機能を追加する手順 |
| [docs/history.md](docs/history.md) | v0.3からv1.24までの更新履歴 |
| [docs/original-spec-v0.3.md](docs/original-spec-v0.3.md) | 最初の版の仕様と不具合 |
| [tests/README.md](tests/README.md) | 確認用スクリプトの使い方 |
| [CLAUDE.md](CLAUDE.md) | Claudeに開発を依頼するときの共通ルール |
