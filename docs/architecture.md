# コードの構造と開発手順

`game/index.html` の1つのファイルに、画面、処理、モデル、効果音をすべて含めています（約1,960行、約440KB）。1行が長いため、エディターの折り返し表示を有効にすると読みやすくなります。関数名で検索して移動してください。

## ファイル内の並び

上から次の順に並んでいます。見出しは `/* ---------- 名前 ---------- */` の形で検索できます。

| 見出し | 主な内容 |
| --- | --- |
| （先頭） | CSS、出撃準備の画面、戦闘中の画面、three.js の読み込み |
| 性能の設定 | `SHIPS`、`PLANES`、`TANKS`、`LCS`、`CARRIERS`、`DIFF`、`MAPS`、`cfg` |
| 描画の準備 | レンダラー、空、海。海の波は GPU と `sea()` で同じ式を使います |
| 部品から機体を組み立てる道具 | `Kit`、材質、模様 |
| 戦艦 | `buildShip` と、種類別の `buildBoat`、`buildSub`、`buildClassic`、`buildLiner`、`buildSail`、`buildModern`、`buildDread` |
| 航空機 | `buildPlane` と、`buildProp`、`buildJet2`、`buildBig`、`buildBig2`、`buildCopter`、`buildCopter2`、`buildChinook`、`buildDrone` |
| 怪獣 | `buildKaiju`、`buildTen`、`buildIwa`、`buildRobot` |
| 空母と艦載機 | `buildCarrier`、`deckMap` |
| 戦車と上陸用ホバークラフト | `buildTank`、`buildVeh`、`buildLander`、`buildBigLander` |
| 地形と敵基地 | `island`、`landH`、`ground`、`buildBase` |
| 粒子、航跡 / 音 | `blast`、`splash`、`smoke`、`fire`、`boom` |
| ゲームの状態 | `P`、`CV`、`craft`、`land` などの変数、怪獣の動き、`mkShip` などの生成、`wipe`、`setMap`、`launch` |
| 弾 | `shoot`、`stepShots`、`hurt`、`lose`、`finish` |
| 旗取り合戦、チームデスマッチ、艦隊決戦 | `setFlags`、`setDM`、`setFleet` と、それぞれの `step…` |
| 潜水艦、味方の無線、レーザー | `subAI`、`radio`、`laser` |
| 護衛ミッション | `setEscort`、`stepEscort`、`driveLiner` |
| 歩兵部隊、兵士の種類、戦車の輸送 | `MANC`、`stepTroops`、`driveMan`、`stepAT` |
| 船と飛行機の動き | `moveShip`、`salvo`、`missiles`、`enemies`、`player`、`go` |
| カメラ、画面表示、進行、操作 | `camera`、`hud`、`step`、`frame`、出撃準備の画面の処理 |

## 処理の流れ

1. 起動すると `menu()` が出撃準備の画面を表示し、`showcase()` が選択中の機体を背景に表示します。
2. 「この編成で出撃」で `launch()` が呼ばれます。`wipe()` で前回の内容を消し、`cfg.game` に応じて `setFlags`、`setDM`、`setFleet`、`setEscort`、`setIB` を呼び出します。
3. `frame()` が毎フレーム `camera()`、`step(dt)`、描画、`hud()` を実行します。
4. `step()` は、`player()`（自分の操作）、`enemies()`（敵と味方の自動操作）、各機能の `step…` を順に実行します。
5. `hurt()` が耐久力を減らし、0になると `lose()` を呼び出します。勝敗は `finish(勝ち)` で決まります。

## 主な変数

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

### 船を追加する

1. `SHIPS` に1行追加します。`hp`、`speed`、`guns`（砲塔の数）、`barrels`（1基の砲の数）、`color`、`L`（長さ）、`B`（幅）が基本の項目です。
2. 形を指定します。第二次世界大戦までの軍艦は `cl` に砲塔、艦橋、煙突の位置を書くと `buildClassic` が組み立てます。現代の船は `modern`、潜水艦は `subm:1` と `kind` を使います。
3. 分類は `cat`（4=巡洋艦、駆逐艦、5=歴史的な船）、画面での呼び名は `fl` で指定します。
4. `NAT` に国を追加します。追加しない船は「その他」になります。

### 航空機を追加する

`PLANES` に1行追加します。プロペラ機は `prop:1`、ジェット機は `j`（形の数値）、ヘリは `heli:1`、大型機は `big:1` を使います。`rk` と `rocket` がミサイル、`ord` が爆弾、`bombs` が爆撃、`torp` が魚雷、`dive` が急降下爆撃です。ロシア軍の機体は `ru:1` にします。

### 車両を追加する

`TANKS` に `v:1` を付けて1行追加し、`buildVeh` に形を追加します。`wp` が武器の種類、`mis` がミサイルの数、`g` が画面での分類です。

### 遊び方を追加する

1. `cfg.game` に使う名前を決め、読み込み時の確認の一覧（`['flag','dm',…]`）に追加します。
2. 状態の変数を1つ用意し、`launch()` から呼ぶ `set…()` と、`step()` から呼ぶ `step…()` を作成します。`wipe()` で null に戻します。
3. 出撃準備の画面の選択肢と、`changed()` の中の説明文を追加します。
4. 怪獣、敵基地、乗り換えのボタンを使わない場合は、`launch()` と `go()` の条件に追加します。

## 更新の手順

1. `game/index.html` を編集します。
2. `tests/` の関係するスクリプトを実行し、スクリーンショットで見た目を確認します。
3. `node tools/roster.js` と `sh tools/build-release.sh` を実行します。
4. `docs/` のドキュメントを更新し、変更を保存します。
5. Claudeの画面で遊べる版は `release/index.html` の内容です。GitHubに保存しても自動では更新されないため、Claudeに更新を依頼します。

## 注意点

- three.js は `importmap` で 0.187.0 に固定しています。版を上げるときは、海、空、影の表示を必ず確認します。
- 端末によって処理の速さが異なるため、描画の細かさ `ratio` を自動で調整しています。
- 艦隊決戦では、同じ種類の船で形を共有し、遠くの船は `lowShip` の簡単な形で描いています。船を増やすときもこの仕組みを使います。
- `shoot` などで材質や形を毎回作成すると動作が重くなります。共有できるものは一度だけ作成します。
