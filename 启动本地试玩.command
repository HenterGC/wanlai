#!/bin/zsh
set -eu
cd -- "${0:A:h}"
if ! command -v python3 >/dev/null; then
  print '找不到 Python 3，请打开同目录的「万籁-v7.3.0-离线试玩.html」。'
  exit 1
fi
exec python3 scripts/serve-local.py
