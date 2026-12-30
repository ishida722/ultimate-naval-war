#!/bin/sh
# game/index.html から、配布用の release/index.html を作成する（確認用の行 TESTHOOK を除く）
cd "$(dirname "$0")/.." && grep -v 'TESTHOOK' game/index.html > release/index.html && echo "release/index.html を作成しました"
