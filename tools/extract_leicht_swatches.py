"""Extract the official per-colour swatches from the LEICHT 'Modern Style 2026' catalogue.

The catalogue (leicht.com/de/service/catalog) has a SURFACES / WORKTOPS chapter where every colour is an
embedded bitmap (~350x110 px, ~150 dpi) with its LEICHT number + name printed above it.

Writes  source/kitchen/materials/leicht_swatches/<section>/<code>_<name>.png
        data/leicht_swatches.json   (code, name, section, page, mean colour, file, footnote refs)

Usage: python tools/extract_leicht_swatches.py [path/to/ModernStyle2026Einzelseiten150dpi.pdf]
Needs pdfplumber + pypdfium2 (both already used by the pipeline).
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

import pdfplumber
import pypdfium2 as pdfium
import pypdfium2.raw as raw

ROOT = Path(__file__).resolve().parent.parent
CAT_URL = ('https://assets.caisy.io/assets/551e9be6-4efc-46d0-85a5-cad97ca9e6eb/36f61581-a579-4685-817b-d240983ac109/'
           '18bea14f-031a-4610-b52f-f5b104e98b00/ModernStyle2026Einzelseiten150dpi.pdf')
CACHE = ROOT / 'source' / 'kitchen' / 'materials' / '_cache' / 'ModernStyle2026.pdf'
OUT = ROOT / 'source' / 'kitchen' / 'materials' / 'leicht_swatches'
FIRST, LAST = 140, 176      # worktops + surfaces chapter
MIN_W, MAX_W = 120, 200     # swatch width in pt


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def section(pg):
    ws = [w for w in pg.extract_words() if w['top'] < 75 and w['text'].isupper() or w['text'] == '|' and w['top'] < 75]
    t = ' '.join(w['text'] for w in sorted(ws, key=lambda w: (round(w['top'] / 8), w['x0'])) if w['text'] != '|')
    t = re.sub(r'(?:[A-Z]{1,2} ){2,}[A-Z]{1,2}', lambda m: m.group(0).replace(' ', ''), t)  # 'L A M I N AT E' -> 'LAMINATE'
    return t.strip() or 'unknown'


def label(pg, x0, top, x1):
    """First text line printed on the swatch (number + name), then the footnote line."""
    ws = [w for w in pg.extract_words() if x0 - 2 <= w['x0'] < x1 and top - 3 <= w['top'] <= top + 52]
    ws.sort(key=lambda w: (round(w['top']), w['x0']))
    if not ws:
        return '', ''
    t0 = round(ws[0]['top'])
    first = ' '.join(w['text'] for w in ws if round(w['top']) == t0)
    foot = ' '.join(w['text'] for w in ws if w['text'].startswith('*') or round(w['top']) > t0 + 3 and re.match(r'[\d,*]', w['text']))
    return first, foot


def flat_swatches(plumb, items):
    """Colours drawn as vector rectangles (white fronts: filled or just an outlined box) instead of bitmaps."""
    from PIL import Image
    out = []
    for n in range(FIRST, LAST + 1):
        pg, seen = plumb.pages[n - 1], {}
        for r in pg.rects:                      # later rects paint over earlier ones at the same spot
            w, h = r['x1'] - r['x0'], r['bottom'] - r['top']
            if MIN_W <= w <= MAX_W and 35 <= h <= 70:
                seen[(round(r['x0'] / 4), round(r['top'] / 4))] = r
        for r in seen.values():
            first, foot = label(pg, r['x0'], r['top'], r['x1'])
            m = re.match(r'(\d{2,3})\s+(.*)', first)
            if not m:                           # legend boxes ('*13 CLASSIC ...', 'RAL | NCS') carry no colour number
                continue
            code, name = m.group(1), m.group(2)
            if any(i['page'] == n and i['code'] == code for i in items):   # already extracted as bitmap
                continue
            col = r.get('non_stroking_color') if r.get('fill') else None
            col = (col,) * 3 if isinstance(col, (int, float)) else col
            rgb = tuple(round(255 * c) for c in col) if col and len(col) == 3 else (255, 255, 255)
            sec = section(pg)
            d = OUT / slug(sec)
            d.mkdir(parents=True, exist_ok=True)
            f = d / f'{code}_{slug(name)}.png'
            Image.new('RGB', (64, 64), rgb).save(f)
            out.append({'code': code, 'name': name, 'section': sec, 'page': n, 'mean': '#%02x%02x%02x' % rgb,
                        'px': [64, 64], 'flat': True, 'footnote': foot, 'file': f.relative_to(ROOT).as_posix()})
    return out


def main():
    pdf_path = Path(sys.argv[1]) if len(sys.argv) > 1 else CACHE
    if not pdf_path.exists():
        pdf_path.parent.mkdir(parents=True, exist_ok=True)
        print('downloading catalogue (25 MB) ...')
        req = urllib.request.Request(CAT_URL, headers={'User-Agent': 'Mozilla/5.0'})
        pdf_path.write_bytes(urllib.request.urlopen(req, timeout=300).read())
    plumb, pdfi = pdfplumber.open(pdf_path), pdfium.PdfDocument(pdf_path)
    items = []
    for n in range(FIRST, LAST + 1):
        pg, H = plumb.pages[n - 1], plumb.pages[n - 1].height
        sec = section(pg)
        for o in pdfi[n - 1].get_objects(filter=[raw.FPDF_PAGEOBJ_IMAGE]):
            l, b, r, t = o.get_bounds()
            if not MIN_W <= r - l <= MAX_W:
                continue
            top = H - t
            first, foot = label(pg, l, top, r)
            m = re.match(r'(\w*\d+\w*)\s+(.*)', first)
            if not m:                           # RAL|NCS strip, legends
                continue
            code, name = m.group(1), m.group(2)
            im = o.get_bitmap().to_pil().convert('RGB')
            mean = '#%02x%02x%02x' % im.resize((1, 1)).getpixel((0, 0))
            d = OUT / slug(sec)
            d.mkdir(parents=True, exist_ok=True)
            f = d / f'{code}_{slug(name)}.png'
            im.save(f)
            items.append({'code': code, 'name': name, 'section': sec, 'page': n, 'mean': mean,
                          'px': list(im.size), 'footnote': foot, 'file': f.relative_to(ROOT).as_posix()})
    items.sort(key=lambda i: (i['page'], i['code']))
    items += flat_swatches(plumb, items)
    items.sort(key=lambda i: (i['page'], i['code']))
    (ROOT / 'data' / 'leicht_swatches.json').write_text(
        json.dumps({'source': CAT_URL, 'note': 'LEICHT Modern Style 2026, pp.140-176; swatches ~150 dpi',
                    'swatches': items}, indent=1, ensure_ascii=False), encoding='utf8')
    secs = {}
    for i in items:
        secs[i['section']] = secs.get(i['section'], 0) + 1
    print(len(items), 'swatches'); [print(' ', k, v) for k, v in secs.items()]


if __name__ == '__main__':
    main()
