#!/bin/zsh
set -eu
setopt NO_BG_NICE
cd -- "${0:A:h}"
url=http://127.0.0.1:4173/
if /usr/bin/curl -fsS --max-time 1 "$url" | /usr/bin/grep -q '<title>声音小屋'; then
  /usr/bin/open "$url"
  exit 0
fi
python3 -m http.server 4173 --bind 127.0.0.1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
for attempt in {1..25}; do
  if /usr/bin/curl -fsS --max-time 1 "$url" 2>/dev/null | /usr/bin/grep -q '<title>声音小屋'; then
    /usr/bin/open "$url"
    print '声音小屋已启动。关闭此终端窗口或按 Control+C 可结束。'
    wait "$server_pid"
    exit 0
  fi
  sleep .2
done
print '无法启动本地预览。可以直接打开「声音小屋-直接试玩.html」。'
read -r
