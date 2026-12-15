"""Optional development utility. Rebuild only if a new line requires more Chinese glyphs."""
from pathlib import Path
import sys
from fontTools import subset

root = Path(__file__).resolve().parents[1]
original = sys.argv[1] if len(sys.argv)>1 else 'C:/Windows/Fonts/NotoSerifSC-VF.ttf'
opts = subset.Options()
opts.hinting = False
opts.name_IDs = ['*']
font = subset.load_font(original, opts)
needed = set(''.join(p.read_text(encoding='utf-8') for p in [*root.glob('src/*.js'),root/'src/main.css',root/'index.html']))
select = subset.Subsetter(options=opts)
select.populate(unicodes=set(map(ord, needed)) | set(range(32,127)))
select.subset(font)
subset.save_font(font,root/'assets/tide.ttf',opts)
print(len(needed),'unique characters in source')
