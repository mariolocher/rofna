"""Build dist/kitchen-studio.html: material library (tileable textures from the LEICHT swatches) + engine + scene.

Inputs : data/leicht_swatches.json (tools/extract_leicht_swatches.py), data/leicht_materials.json (tools/scrape_materials.py)
Output : data/studio_materials.json (library incl. inlined JPEG tiles) and dist/kitchen-studio.html
"""
import base64
import io
import json
import re
from pathlib import Path

import sys

import numpy as np
from PIL import Image, ImageChops, ImageStat

sys.path.insert(0, str(Path(__file__).resolve().parent))
from texsynth import synth  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
STUDIO = ROOT / 'studio'

# swatch section -> (group, real-world width of ONE swatch in m, roughness, specular, bump)
SECTIONS = {
    'COLOUR LACQUERED': ('lacquer', 1.0, 0.62, 0.05, 0.0),
    'LAMINATE': ('laminate', 0.6, 0.55, 0.06, 0.0),
    'FENIX': ('fenix', 0.8, 0.70, 0.03, 0.0),
    'IDEA': ('acrylic', 0.8, 0.45, 0.08, 0.0),
    'LAIKA': ('metallic', 0.6, 0.30, 0.25, 0.0),
    'WOOD VENEER': ('wood', 0.50, 0.55, 0.06, 0.6),
    'BOSSA': ('wood', 0.50, 0.55, 0.06, 0.8),
    'GLASS': ('glass', 0.8, 0.08, 0.60, 0.0),
    'CONTINO': ('lacquer', 1.0, 0.62, 0.05, 0.0),
    'CONCRETE': ('stone', 0.60, 0.50, 0.05, 0.5),
    'PEARL': ('metallic', 0.6, 0.20, 0.30, 0.0),
    'KERA': ('stone', 1.20, 0.30, 0.20, 0.0),
    'WORKTOPS LAMINATE': ('worktop', 0.6, 0.45, 0.08, 0.0),
    'WORKTOPS CERAMIC': ('stone', 1.20, 0.25, 0.22, 0.0),
    'WORKTOPS COMPACT': ('worktop', 0.6, 0.45, 0.08, 0.0),
    'WORKTOPS GLASS': ('wood', 0.5, 0.50, 0.08, 0.5),
    'WORKTOPS NATURAL': ('stone', 1.20, 0.28, 0.25, 0.0),
}
FLAT_STD = 1.5          # per-channel stddev below which a swatch is treated as a flat colour


def group_of(section):
    for k, v in SECTIONS.items():
        if k in section:
            return v
    return ('other', 0.6, 0.5, 0.05, 0.0)


def jpeg_uri(im, q=82):
    b = io.BytesIO()
    im.convert('RGB').save(b, 'JPEG', quality=q, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


def tile(im, w, h):
    """Crop to the w:h aspect, mirror 2x2 (seamless under REPEAT) and resample to w x h (power of two)."""
    iw, ih = im.size
    ar = w / h
    if iw / ih > ar:
        nw = round(ih * ar)
        im = im.crop(((iw - nw) // 2, 0, (iw - nw) // 2 + nw, ih))
    else:
        nh = round(iw / ar)
        im = im.crop((0, (ih - nh) // 2, iw, (ih - nh) // 2 + nh))
    iw, ih = im.size
    big = Image.new('RGB', (iw * 2, ih * 2))
    big.paste(im, (0, 0))
    big.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (iw, 0))
    big.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, ih))
    big.paste(im.transpose(Image.ROTATE_180), (iw, ih))
    return big.resize((w, h), Image.LANCZOS), (iw, ih)


def hexcol(im):
    r, g, b = [round(x) for x in ImageStat.Stat(im.convert('RGB')).mean]
    return '#%02x%02x%02x' % (r, g, b)


def thumb(im):
    t = im.convert('RGB').copy()
    t.thumbnail((96, 64))
    return jpeg_uri(t, 70)


CACHE = ROOT / 'data' / 'cache' / 'synth'
SYNTH_VERSION = 'v4'


def grain_axis(im):
    """'v' = grain/veins run along the image's vertical axis, 'u' = along the horizontal axis, 'n' = no clear direction."""
    g = np.asarray(im.convert('L').resize((min(im.width, 256), min(im.height, 128))), np.float32)
    gx, gy = np.abs(np.diff(g, axis=1)).mean(), np.abs(np.diff(g, axis=0)).mean()
    return 'v' if gx > gy * 1.3 else ('u' if gy > gx * 1.3 else 'n')


def grad_kurtosis(im):
    """Heavy-tailed gradient distribution = few strong edges = veined stone (kurtosis > ~12)."""
    g = np.asarray(im.convert('L'), np.float32)
    gm = np.hypot(np.diff(g, axis=1)[:-1], np.diff(g, axis=0)[:, :-1])
    return float(((gm - gm.mean()) ** 4).mean() / (gm.std() + 1e-6) ** 4)


def make_tex(job):
    """job: (key, src_path, out_w, out_h, src_width_m, scale, patch, overlap) -> (key, jpeg_bytes, size_m)"""
    key, path, W, H, wm, scale, patch, overlap, mode = job
    cf = CACHE / f'{SYNTH_VERSION}_{mode}_{key}_{W}x{H}.jpg'
    im = Image.open(path).convert('RGB')
    if mode == 'mirror':                       # veined stone: quilting destroys the long veins, so keep them and mirror-tile
        if not cf.exists():
            CACHE.mkdir(parents=True, exist_ok=True)
            t, (cw, ch) = tile(im, W, H)
            t.save(cf, 'JPEG', quality=80, optimize=True)
        iw, ih = im.size
        cw = round(ih * W / H) if iw / ih > W / H else iw                 # width of the crop that tile() mirrors
        ch = ih if iw / ih > W / H else round(iw * H / W)
        return key, cf.read_bytes(), [2 * wm * cw / iw, 2 * wm * ch / iw]
    if scale != 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    if not cf.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        synth(im, W, H, patch=patch, overlap=overlap).save(cf, 'JPEG', quality=68, optimize=True)
    return key, cf.read_bytes(), [W / im.width * wm, H / im.width * wm]


def build_library():
    lib, jobs, seen = [], [], set()
    sw = json.loads((ROOT / 'data' / 'leicht_swatches.json').read_text(encoding='utf8'))['swatches']
    for s in sw:
        key = (s['section'], s['code'], s['name'])
        if key in seen or not s['code']:
            continue
        seen.add(key)
        group, wm, rough, spec, bump = group_of(s['section'])
        im = Image.open(ROOT / s['file']).convert('RGB')
        std = max(ImageStat.Stat(im).stddev)
        mid = re.sub(r'[^a-z0-9]+', '-', f"{s['code']}-{s['name']}".lower()).strip('-') + '-p%d' % s['page']
        m = {'id': mid, 'label': f"{s['code']} {s['name']}", 'group': group, 'section': s['section'], 'src': 'LEICHT Modern Style 2026',
             'color': hexcol(im), 'rough': rough, 'spec': spec, 'bump': bump}
        if std < FLAT_STD:
            m['flat'] = True
        else:
            m.update(thumb=thumb(im), grain=grain_axis(im))
            H = 256 if group in ('wood', 'laminate', 'fenix') else 512
            mode = 'mirror' if group in ('stone', 'worktop') and grad_kurtosis(im) > 12 else 'synth'
            m['tiling'] = mode
            jobs.append((mid, str(ROOT / s['file']), 1024, 256 if mode == 'mirror' else H, wm, 1.0, 64, 20, mode))
        lib.append(m)
    # XXL-Keramik worktop swatches (larger photos from boehm-interieur.com), downscaled to ~600 px for synthesis
    mats = json.loads((ROOT / 'data' / 'leicht_materials.json').read_text(encoding='utf8'))
    for x in mats['worktops_xxl_keramik']:
        f = ROOT / x.get('file', '')
        if not f.is_file():
            continue
        im = Image.open(f).convert('RGB')
        mid = 'xxl-' + re.sub(r'[^a-z0-9]+', '-', x['name'].lower()).strip('-')
        lib.append({'id': mid, 'label': x['name'], 'group': 'stone', 'section': 'XXL-Keramik ' + (x['collection'] or ''),
                    'src': 'boehm-interieur.com XXL-Keramik', 'color': hexcol(im), 'rough': 0.25, 'spec': 0.22, 'bump': 0.0,
                    'thumb': thumb(im), 'grain': 'n'})
        jobs.append((mid, str(f), 1024, 512, 1.4, 600 / im.width, 72, 24, 'synth'))
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as ex:
        done = {k: (b, sz) for k, b, sz in ex.map(make_tex, jobs, chunksize=4)}
    for m in lib:
        if m['id'] in done:
            b, sz = done[m['id']]
            m['tex'] = 'data:image/jpeg;base64,' + base64.b64encode(b).decode()
            m['size'] = sz
    return lib


def build_refs():
    """Owner's reference renders (source/kitchen/k_*/N.jpg) as 1024x768 JPEG data URIs, for the studio's overlay."""
    refs = {}
    for k in ('OG', 'EG'):
        refs[k] = []
        for f in sorted((ROOT / 'source' / 'kitchen' / f'k_{k}').glob('*.jpg'), key=lambda q: int(q.stem)):
            im = Image.open(f).convert('RGB').resize((1024, 768), Image.LANCZOS)
            refs[k].append({'name': f'Ref {f.stem}', 'uri': jpeg_uri(im, 72)})
    return refs


def main():
    lib = build_library()
    (ROOT / 'data' / 'studio_materials.json').write_text(json.dumps(lib, ensure_ascii=False), encoding='utf8')
    rd = lambda p: (STUDIO / p).read_text(encoding='utf8')
    html = rd('shell.html')
    for k, v in {'__MATLIB__': json.dumps(lib, ensure_ascii=False), '__REFS__': json.dumps(build_refs()), '__ENGINE__': rd('engine.js'), '__KIT__': rd('kit.js'), '__SCENE__': rd('scene_og.js'), '__SCENE2__': rd('scene_eg.js')}.items():
        html = html.replace(k, v.replace('</script', '<\\/script'))
    out = ROOT / 'dist' / 'kitchen-studio.html'
    out.write_text(html, encoding='utf8')
    print(f'{len(lib)} materials ({sum(1 for m in lib if m.get("flat"))} flat) -> {out} {len(html) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
