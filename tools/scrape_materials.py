"""Scrape the LEICHT kitchen material list from boehm-interieur.com.

Writes data/leicht_materials.json and downloads images to source/kitchen/materials/
  fronts/   one image per front series (the site has no per-colour swatches)
  carcass/  carcass colours
  worktops/ XXL-Keramik per-colour swatches (VidroStone, Kerlite, Laminam, Neolith ...)

Usage: python tools/scrape_materials.py [--no-images]
"""
import html as htmllib
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / 'data' / 'leicht_materials.json'
IMG = ROOT / 'source' / 'kitchen' / 'materials'
BASE = 'https://www.boehm-interieur.com'
PAGES = {
    'leicht': BASE + '/kueche/leicht-kuechen-programm/',
    'xxl': BASE + '/xxl-keramik/',
}
UA = {'User-Agent': 'Mozilla/5.0'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def text(s):
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    return re.sub(r'\s+', ' ', htmllib.unescape(s)).strip()


def category(name, desc):
    d = (name + ' ' + desc).lower()
    for key, cat in [('acryl', 'acrylic'), ('polymer', 'acrylic'), ('glas', 'glass'), ('furnier', 'veneer'), ('massivholz', 'veneer'),
                     ('naturstein', 'stone'), ('keramik', 'ceramic'), ('aluminium', 'metal'),
                     ('metall', 'metal'), ('beton', 'concrete'), ('schichtstoff', 'laminate'),
                     ('resopal', 'laminate'), ('fenix', 'laminate'), ('melamin', 'melamine'),
                     ('lack', 'lacquer')]:
        if key in d:
            return cat
    return 'other'


def parse_fronts(h):
    fronts = []
    for w in h.split('kuechenfronten-item-wrapper')[1:]:
        m = re.search(r'<h1>(.*?)</h1>', w)
        if not m:
            continue
        name = text(m.group(1))
        pg = re.search(r'Preisgruppe\s*<strong>(.*?)</strong>', w)
        img = re.search(r'class="main-image".*?href="([^"]+)"', w, re.S)
        desc = re.search(r'class="beschreibung-content">\s*<p>(.*?)</p>', w, re.S)
        farben = re.search(r'kuechenfronten-farben">(.*?)</div>', w, re.S)
        notes = re.findall(r'<li>(.*?)</li>', w, re.S)
        d = text(desc.group(1)) if desc else ''
        fronts.append({
            'series': name,
            'price_group': pg.group(1) if pg else None,
            'category': category(name, d),
            'description': d,
            'colours': [c.strip() for c in text(farben.group(1)).split(',') if c.strip()] if farben else [],
            'features': [text(n) for n in notes if text(n)],
            'image': img.group(1) if img else None,
        })
    return fronts


def parse_carcass(h):
    out = []
    for n in ('platin', 'carbongrau'):
        u = re.search(r'https://[^"\' )]*Korpusausfuehrung-%s\.jpg' % n, h)
        if u:
            out.append({'name': n, 'image': u.group(0)})
    return out


def parse_xxl(h):
    """Gallery swatches: title like 'VS016 pearl [PURE]' -> brand VidroStone, collection PURE."""
    out, seen = [], set()
    for m in re.finditer(r"<a title=\"([^\"]*)\"[^>]*href='([^']+)'", h):
        title, url = htmllib.unescape(m.group(1)), m.group(2)
        if url in seen:
            continue
        seen.add(url)
        c = re.search(r'\[(.*?)\]', title)
        out.append({'name': re.sub(r'\s*\[.*?\]', '', title).strip(),
                    'collection': c.group(1) if c else None, 'image': url})
    return out


def main():
    leicht = get(PAGES['leicht']).decode('utf8', 'replace')
    xxl = get(PAGES['xxl']).decode('utf8', 'replace')
    data = {
        'source': PAGES['leicht'],
        'note': 'Site lists colour NAMES only; per-series front image, no per-colour swatches or hex values.',
        'fronts': parse_fronts(leicht),
        'carcass': parse_carcass(leicht),
        'worktops_xxl_keramik': parse_xxl(xxl),
    }
    OUT_JSON.parent.mkdir(exist_ok=True)

    if '--no-images' not in sys.argv:
        for key, sub, field in [('fronts', 'fronts', 'image'), ('carcass', 'carcass', 'image'),
                                ('worktops_xxl_keramik', 'worktops', 'image')]:
            d = IMG / sub
            d.mkdir(parents=True, exist_ok=True)
            for item in data[key]:
                u = item.get(field)
                if not u:
                    continue
                f = d / u.rsplit('/', 1)[-1]
                if not f.exists():
                    try:
                        f.write_bytes(get(u))
                    except Exception as e:
                        print('FAILED', u, e)
                        continue
                item['file'] = f.relative_to(ROOT).as_posix()
    OUT_JSON.write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding='utf8')
    print('fronts', len(data['fronts']), 'colours', sum(len(f['colours']) for f in data['fronts']),
          'carcass', len(data['carcass']), 'xxl swatches', len(data['worktops_xxl_keramik']))


if __name__ == '__main__':
    main()
