#!/bin/zsh
cd "${0:A:h}" || exit 1
if [[ -x .launchers/play-macos ]]; then
 exec .launchers/play-macos "$@"
fi
if [[ ! -f dist/index.html ]]; then
 if [[ ! -d node_modules/vite ]]; then npm ci || exit 1; fi
 npm run build || exit 1
fi
asset=$(sed -nE 's/.*src="\.\/(assets\/index-[^"]+\.js)".*/\1/p' dist/index.html)
for port in {5193..5203}; do
 url="http://127.0.0.1:$port/"
 if ! curl -s --max-time 1 -o /dev/null "$url"; then break; fi
 for prefix in '' dist/; do
  if [[ -n "$asset" ]] && curl -fsS --max-time 3 "${url}${prefix}" 2>/dev/null | grep -Fq "$asset"; then
   open "${url}${prefix}"
   exit $?
  fi
 done
 if (( port == 5203 )); then print '5193 到 5203 均已被其他服务占用。'; read -k 1; exit 1; fi
done
if ! command -v python3 >/dev/null; then
 print '启动本机服务需要 Python 3。源码目录也可以用 npm run dev -- --port 5193。'
 read -k 1
 exit 1
fi
python3 -m http.server "$port" --bind 127.0.0.1 --directory dist &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
trap 'exit' INT TERM
for i in {1..80}; do
 if ! kill -0 "$server" 2>/dev/null; then print '本地服务启动失败。'; read -k 1; exit 1; fi
 if curl -fsS --max-time 1 "$url" 2>/dev/null | grep -Fq "$asset"; then
  open "$url"
  print "《海岛上的日子》已打开，地址 $url 。请保留终端窗口，退出后可以关闭。"
  if (( port != 5193 )); then print '默认端口已被占用。浏览器按端口分别保存航海日志。'; fi
  wait "$server"
  exit $?
 fi
 sleep .12
done
print '本地游戏服务未就绪。'
exit 1
