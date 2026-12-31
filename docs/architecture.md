# コードの構造と開発手順

Vite、TypeScript、three.js で作成しています。画面は `index.html`、処理は `src/` にあります。画像や音声のファイルは使わず、モデルと効果音はコードで作成します。

## フォルダの構成

| 場所 | 主な内容 |
| --- | --- |
| `index.html`、`src/style.css` | 出撃準備の画面と戦闘中の画面の要素、見た目 |
| `src/main.ts`、`src/app.ts` | 入口と起動の処理。`main.ts` は読み込みに失敗したときの案内も表示します |
| `src/types.ts` | 兵器のデータ、設定、ゲームの状態の型 |
| `src/testing.ts` | 確認用スクリプトが使う `window.G`。開発サーバーだけで読み込みます |
| `src/core/` | 数学の関数、`$`、`V`、`dirOf` |
| `src/data/` | 兵器のデータ（`SHIPS`、`PLANES`、`TANKS`、`LCS`、`CARRIERS`）、難易度と海域（`rules.ts`）、自分で設計する船の初期値（`custom.ts`）、設定の `cfg`（`config.ts`）、設計を反映した性能の計算（`specs.ts`） |
| `src/render/` | レンダラー、空、海、材質、粒子、航跡、水中の景色、カメラ。海の波は GPU と `sea()` で同じ式を使います |
| `src/models/` | `Kit`（部品を組み立てる道具）と、船、航空機、車両、怪獣、ロボットの形 |
| `src/world/` | 島、敵基地、木、地面の高さ（`landH`、`ground`） |
| `src/audio/` | 効果音 |
| `src/game/` | ゲームの状態（`state.ts`）、生成（`spawn.ts`）、出撃（`launch.ts`）、弾（`shots.ts`）、損傷と勝敗（`damage.ts`）、自分の操作（`player.ts`）、敵の動き、怪獣、歩兵、潜水艦など |
| `src/modes/` | 遊び方。旗取り合戦、チームデスマッチ、艦隊決戦、護衛ミッション。歩兵戦は `src/game/infantry.ts` にあります |
| `src/ui/` | 戦闘中の表示（`hud.ts`）、操作（`input.ts`）、出撃準備の画面（`menu.ts`）、メッセージ |

船の形は、種類別に `src/models/ships/` にあります。`buildShip`（`battleship.ts`）が種類を判定し、`buildClassic`、`buildModern`、`buildSub` などを呼び出します。航空機は `buildPlane`（`planes/index.ts`）が同じ役割です。

## 処理の流れ

1. 起動すると `menu()` が出撃準備の画面を表示し、`showcase()` が選択中の機体を背景に表示します。
2. 「この編成で出撃」で `launch()` が呼ばれます。`wipe()` で前回の内容を消し、`cfg.game` に応じて `setFlags`、`setDM`、`setFleet`、`setEscort`、`setIB` を呼び出します。
3. `frame()` が毎フレーム `camera()`、`step(dt)`、描画、`hud()` を実行します。
4. `step()` は、`player()`（自分の操作）、`enemies()`（敵と味方の自動操作）、各機能の `step…` を順に実行します。
5. `hurt()` が耐久力を減らし、0になると `lose()` を呼び出します。勝敗は `finish(勝ち)` で決まります。

## 主な変数

複数のファイルから書き換える変数は、`src/game/state.ts` の `game` にまとめています。`game.state` のように使います。`cfg` は `src/data/config.ts`、`key` と `cur()` は `state.ts` にあります。

| 変数 | 内容 |
| --- | --- |
| `state` | `menu`、`play`、`pause`、`over` |
| `cfg` | プレイヤーの設定。localStorage の `unw` に保存します |
| `P`、`CV`、`craft`、`land` | 自分の船、空母、航空機、上陸部隊（車両、ロボット、歩兵） |
| `cur()` | 現在操作している乗り物 |
| `foes`、`airs`、`tanks`、`men` | 敵の船、航空機、戦車、歩兵 |
| `pals`、`wings`、`atanks`、`troops` | 味方の船と航空機、艦載機、送り込んだ戦車、歩兵 |
| `FL`、`DM`、`IB`、`FT`、`ES` | 旗取り合戦、チームデスマッチ、歩兵戦、艦隊決戦、護衛ミッションの状態。使わないモードでは null |
| `kj` | 出現中の怪獣 |
| `lock` | 照準で捕捉している敵 |
| `key` | 押されている操作。`fire`=攻撃、`launch`=E、`cargo`=G、`rise`=R、`sink`=F |

## 機能を追加する手順

新しい項目をデータに追加する場合は、`src/types.ts` の型にも追加します。

### 乗り物工房

設計は `src/data/workshop.ts` で検証し、7×7のマスを1段49文字で保存します。1段目は従来の `grid`、2段目は `middle`、3段目は `top` で、古い設計の上段は空として読み込みます。`src/ui/workshop.ts` が編集し、`src/models/ships/workshop.ts` が同じ配置で立体化します。

### 船を追加する

1. `src/data/ships.ts` の `SHIPS` に追加します。`hp`、`speed`、`guns`（砲塔の数）、`barrels`（1基の砲の数）、`color`、`L`（長さ）、`B`（幅）が基本の項目です。
2. 形を指定します。第二次世界大戦までの軍艦は `cl` に砲塔、艦橋、煙突の位置を書くと `buildClassic` が組み立てます。現代の船は `modern`、潜水艦は `subm:1` と `kind` を使います。
3. 分類は `cat`（4=巡洋艦、駆逐艦、5=歴史的な船）、画面での呼び名は `fl` で指定します。
4. `src/ui/menu.ts` の `NAT` に国を追加します。追加しない船は「その他」になります。

### 航空機を追加する

`src/data/planes.ts` の `PLANES` に追加します。プロペラ機は `prop:1`、ジェット機は `j`（形の数値）、ヘリは `heli:1`、大型機は `big:1` を使います。`rk` と `rocket` がミサイル、`ord` が爆弾、`bombs` が爆撃、`torp` が魚雷、`dive` が急降下爆撃です。ロシア軍の機体は `ru:1` にします。

### 車両を追加する

`src/data/vehicles.ts` の `TANKS` に `v:1` を付けて追加し、`src/models/vehicles/vehicle.ts` の `buildVeh` に形を追加します。`wp` が武器の種類、`mis` がミサイルの数、`g` が画面での分類です。

### 遊び方を追加する

1. `cfg.game` に使う名前を決め、`src/data/config.ts` にある読み込み時の確認の一覧（`['flag','dm',…]`）に追加します。
2. 状態の変数を1つ用意し、`launch()` から呼ぶ `set…()` と、`step()` から呼ぶ `step…()` を作成します。`wipe()` で null に戻します。
3. 出撃準備の画面の選択肢と、`changed()` の中の説明文を追加します。
4. 怪獣、敵基地、乗り換えのボタンを使わない場合は、`launch()` と `go()` の条件に追加します。

## 更新の手順

1. `npm run dev` で開発サーバーを起動し、`src/` を編集します。
2. `npm run typecheck` と、`tests/` の関係するスクリプトを実行し、スクリーンショットで見た目を確認します。
3. `node tools/roster.js` で兵器の一覧を更新します。
4. `npm run build:all` で公開用のファイルを作成し、`npm run test:build` で起動を確認します。
5. `docs/` のドキュメントを更新し、変更を保存します。
6. Claudeの画面で遊べる版は、GitHubに保存しても自動では更新されません。Claudeに更新を依頼します。先に「テスト版」を更新し、問題がなければ「安定版」を更新します。

## 公開用のファイル

| コマンド | 出力先 | 用途 |
| --- | --- | --- |
| `npm run build` | `dist/multi/` | 複数ファイル版。Claudeの画面での公開に使います |
| `npm run build:single` | `dist/single/index.html` | 1枚HTML版。ファイルで渡すときや itch.io への登録に使います |

どちらも three.js を含むため、文字のフォント以外はインターネットに接続しなくても表示できます。フォントを読み込めない場合は、端末のフォントで表示します。

## 注意点

- three.js は `package.json` で 0.187.0 に固定しています。版を上げるときは、海、空、影の表示を必ず確認します。
- 端末によって処理の速さが異なるため、描画の細かさ `ratio` を自動で調整しています。
- 艦隊決戦では、同じ種類の船で形を共有し、遠くの船は `lowShip` の簡単な形で描いています。船を増やすときもこの仕組みを使います。
- `shoot` などで材質や形を毎回作成すると動作が重くなります。共有できるものは一度だけ作成します。

### 起動速度の確認

公開用の複数ファイル版では、Vite が本体と Three.js の modulepreload を HTML に追加します。外部フォントの取得は不要です。空の反射は太陽の向きの変更時と WebGL の復旧時に再生成します。

`npm run build:all` の後に `node tests/startup.js` を実行すると、メニュー準備、最初の描画、出撃処理、出撃後の描画までの時間をミリ秒単位で確認できます。同じ端末でほかの描画テストを止めて比較してください。`node tests/menu-load.js` は編成画面での切り替えと出撃時の反射の再利用を確認します。
