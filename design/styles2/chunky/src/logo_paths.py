# Outline "Naredim" in Fredoka Bold to SVG path data (run: uv run --with fonttools python logo_paths.py <ttf>)
import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f = TTFont(sys.argv[1]); f = instantiateVariableFont(f, {"wght": 700, "wdth": 100})
gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
out=[]; x=0
for ch in "Naredim":
    g = cmap[ord(ch)]; pen = SVGPathPen(gs)
    tp = TransformPen(pen, (1,0,0,-1,x,0)); gs[g].draw(tp)
    out.append({"ch":ch,"x":x,"d":pen.getCommands(),"w":gs[g].width}); x += gs[g].width - 10
json.dump({"upm":upm,"glyphs":out,"width":x}, open("logo_glyphs.json","w"))
print(upm, x)
