#!/bin/zsh
# Render all screens with headless Brave into shots/
D=/Users/dcferreira/projects/naredim/design/styles2/chunky
B="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
for n in start hint reward language; do
  "$B" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=4000 --window-size=1600,900 --screenshot=$D/shots/$n.png file://$D/$n.html 2>/dev/null || echo "FAIL $n"
done
"$B" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=4000 --window-size=1500,2400 --screenshot=$D/shots/objects.png file://$D/objects.html 2>/dev/null || echo "FAIL objects"
