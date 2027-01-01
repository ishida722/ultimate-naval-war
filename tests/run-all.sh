#!/bin/sh
# 主な遊び方を自動操作で確認する。通常は数分で終わる。勝敗ではなく、エラーと NaN がないことを確認する
cd "$(dirname "$0")" || exit 1
r(){ echo "--- $*"; timeout 280 node "$@" 2>&1 | grep -v ERR_FAILED || true; }
r deck.js
r duel.js
r story.js
r gouran.js
r space.js
r tank-mg.js
r catapult.js
r britain.js
r campaign.js
r city.js
r tenrai.js
r airdrop.js
r base-ship.js 大和 ニミッツ
r flag.js x ship normal
r deathmatch.js x ship normal
r infantry.js x normal
r soldier.js rifle normal
r uniform.js
r lab.js
r fleet.js 大和 normal 1
r fleet-edge.js
r escort.js 大和 normal 1
r submarine.js そうりゅう型 normal mix
r transport.js simh
r vehicle.js 10式戦車
r kaiju.js island f
r robot.js
