#!/bin/sh
# 把一个插件目录打成 .sbzp 安装包
#
# 用法： sh tools/pack.sh examples/ui-theme [输出目录]
#
# .sbzp 就是 zip，要求 manifest.json 在压缩包根目录（不能多套一层文件夹），
# 否则助手安装时会提示「清单不合法」。

set -e

SRC="$1"
OUT="${2:-dist}"

if [ -z "$SRC" ]; then
  echo "用法: sh tools/pack.sh <插件目录> [输出目录]"
  exit 1
fi

if [ ! -f "$SRC/manifest.json" ]; then
  echo "!! $SRC 里没有 manifest.json"
  exit 1
fi

mkdir -p "$OUT"

NAME=$(sed -n 's/.*"id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$SRC/manifest.json" | head -1)
VER=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$SRC/manifest.json" | head -1)

if [ -z "$NAME" ]; then
  echo "!! 读不到 id"
  exit 1
fi

ZIP="$OUT/${NAME}-${VER}.sbzp"
rm -f "$ZIP"

# 必须在插件目录里打包，保证 manifest.json 位于压缩包根
( cd "$SRC" && zip -qr -X "$OLDPWD/$ZIP" . -x '*.DS_Store' '*/.git/*' )

echo "已生成: $ZIP"
unzip -l "$ZIP" | head -20
