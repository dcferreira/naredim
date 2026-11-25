#!/bin/zsh
# Render every canvas SVG with headless Brave into design/canvas-img/shots/
D=/Users/dcferreira/projects/naredim/design/canvas-img
B="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
mkdir -p $D/shots
for f in $D/*.svg; do
  n=$(basename $f .svg)
  wh=$(grep -oE 'viewBox="0 0 [0-9]+ [0-9]+"' $f | head -1 | grep -oE '[0-9]+ [0-9]+"' | tr -d '"' | tr ' ' ',')
  "$B" --headless=new --disable-gpu --hide-scrollbars --window-size=$wh --screenshot=$D/shots/$n.png file://$f 2>/dev/null || echo "FAIL $n"
done
