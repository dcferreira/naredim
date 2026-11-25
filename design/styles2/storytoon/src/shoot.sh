#!/bin/zsh
# Render every page to shots/ with headless Brave.
D=${0:A:h:h}
B="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
for n in start hint reward language; do
  "$B" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=4000 --window-size=1600,900 --screenshot=$D/shots/$n.png file://$D/$n.html 2>/dev/null
done
"$B" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=4000 --window-size=1600,2300 --screenshot=$D/shots/objects.png file://$D/objects.html 2>/dev/null
ls -la $D/shots
