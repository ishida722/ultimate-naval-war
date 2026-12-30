# ULTIMATE NAVAL WAR

船、空母、航空機、車両、歩兵を操作して戦う3D海戦ゲームです。ブラウザで動作し、PCとスマホの両方に対応しています。

- 現在の版: v1.24（2026年12月30日）
- 遊べる版: https://claude.ai/artifact/UU2M31vzUDfDK3qZVtXRut （作成者だけが開けます）
- 技術: three.js 0.187.0。1つのHTMLファイルに、ゲームの処理、3Dモデル、効果音をすべて含めています。画像や音声のファイルは使っていません。

![戦艦の戦闘画面](docs/images/before-after/new_ship.jpg)

## 遊ぶ方法

`release/index.html` をブラウザで開きます。three.js とフォントをインターネットから読み込むため、通信環境が必要です。

ファイルを直接開いて動作しない場合は、次のコマンドを実行し、 http://localhost:8000 を開きます。

```sh
python3 -m http.server 8000 --directory release
```

## フォルダの構成

| 場所 | 内容 |
| --- | --- |
| `game/index.html` | ゲームのソース。変更するときはこのファイルを編集します |
| `release/index.html` | 配布用のファイル。`game/index.html` から自動で作成します |
| `original/index-v0.3.html` | 作り直す前の最初の版 |
| `docs/` | 仕様、状況、開発手順などのドキュメント |
| `docs/slides/index.html` | 共有用のビフォーアフターの資料（v1.7までの内容） |
| `docs/images/` | スクリーンショット |
| `tests/` | ゲームを自動操作して確認するスクリプト |
| `tools/` | 配布用ファイルと兵器の一覧を作成するスクリプト |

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
