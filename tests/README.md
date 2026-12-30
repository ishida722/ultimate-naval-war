# 確認用スクリプト

ゲームをブラウザで開き、自動操作で最後まで動かすスクリプトです。勝敗は毎回変わるため、エラーが出ないこと、`nan` が出ないこと、試合が進むことを確認します。

## 準備

Node.js のLTS版が必要です。リポジトリの最上位で次のコマンドを実行します。

```sh
npm install
npx playwright install chromium
```

画像は `tests/out/` に出力します。GitHubには保存しません。

## 使い方

`npm test` で主な遊び方をまとめて確認します。個別に実行するときは次のとおりです。

| スクリプト | 内容 | 例 |
| --- | --- | --- |
| `base-ship.js` | 基地攻略を船で実行 | `node tests/base-ship.js 大和 ニミッツ` |
| `flag.js` | 旗取り合戦。`x`=大和、`b`=ボート | `node tests/flag.js b ship normal` |
| `deathmatch.js` | チームデスマッチ。2番目は `ship`、`air`、`heli`、`prop` | `node tests/deathmatch.js x air normal` |
| `infantry.js` | 歩兵戦 | `node tests/infantry.js x normal` |
| `soldier.js` | 兵士の種類ごとの歩兵戦 | `node tests/soldier.js medic hard` |
| `fleet.js` | 艦隊決戦。`1`=自分も操作、`0`=操作なし | `node tests/fleet.js 大和 normal 1` |
| `fleet-edge.js` | 艦隊決戦で船が沈んだときの交代 | `node tests/fleet-edge.js` |
| `escort.js` | 護衛ミッション。`1`=護衛艦、`tt`=客船を操縦 | `node tests/escort.js 大和 normal tt` |
| `submarine.js` | 潜水艦。深さは `0`、`1`、`2`、`mix` | `node tests/submarine.js そうりゅう型 normal mix` |
| `transport.js` | 輸送機と歩兵。`simh`=CH-47J、`simc`=C-2 | `node tests/transport.js simc` |
| `vehicle.js` | 上陸と車両 | `node tests/vehicle.js 16式機動戦闘車` |
| `torpedo-drone.js` | 魚雷爆撃機（`t`）と無人攻撃機（`d`） | `node tests/torpedo-drone.js "MQ-9 リーパー" d` |
| `kaiju.js` | 怪獣。`f`=F-15、`b`=B-52、`z`=零戦 | `node tests/kaiju.js island f` |
| `robot.js` | ロボット | `node tests/robot.js` |
| `menu-shot.js` | 出撃準備の画面の撮影。`pc`、`ph`、`ls`（スマホの横） | `node tests/menu-shot.js ph ship jp 大和 menu` |
| `ship-shot.js` | 船の撮影。2番目は角度 | `node tests/ship-shot.js ship 2.4 ship 大和 三笠` |

名前に空白がある船は `_` に置き換えて指定します。

## 公開用のビルドの確認

`npm run build:all` の後に `npm run test:build` を実行します。複数ファイル版と1枚HTML版の両方を開き、出撃できることとエラーがないことを確認します。

## 仕組み

`lib.js` が Vite の開発サーバーを起動し、ゲームを開きます。開発サーバーでは `src/testing.ts` が、ゲーム内の状態と関数を `window.G` として使えるようにします。公開用のビルドには含めていません。

描画に時間がかかる環境では、試合中の描画を止めて実行しています。
