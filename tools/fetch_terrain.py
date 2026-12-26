"""Real surroundings from swisstopo -> data/surroundings.json (inlined into the viewer by build_html.py).

Placement: the site plan (page 1 of the plan set, rendered to a bitmap) shows the neighbouring buildings with their
address numbers. Seven of them (Rofna 8, 10, 12, 17, 19, 25, 29) are geocoded with the swisstopo address search and
matched to the building centres on the plan; a least-squares similarity transform maps the plan to LV95 (residuals
about +-4 m, as address points mark entrances). The house is the dark-red block on the plan (12.60 x 9.00 m, its area
matches the fitted scale within 1 %); world +x follows the plan's north arrow (bearing 148.2 deg).

Heights: swisstopo profile service (swissALTI3D / DHM25), only public coordinates are sent. Responses are cached in
data/cache/ so rebuilds work offline. Run: python3 tools/fetch_terrain.py
"""
import json, math, os, time, urllib.parse, urllib.request, hashlib, cmath

CACHE = 'data/cache/swisstopo'; os.makedirs(CACHE, exist_ok=True)
API = 'https://api3.geo.admin.ch/rest/services'
DATUM = 923.65            # ±0.00 (sections); plans say 923.35 - open question, the viewer uses 923.65 throughout
PXM = None                 # plan pixels per metre (fitted)

def get(url):
    k = hashlib.sha1(url.encode()).hexdigest()[:20]; p = os.path.join(CACHE, k + '.json')
    if os.path.exists(p): return json.load(open(p))
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'house-viewer-build'}), timeout=30) as r: d = json.load(r)
            json.dump(d, open(p, 'w')); time.sleep(0.15); return d
        except Exception as e:
            print('retry', t, e); time.sleep(2 + 3 * t)
    raise SystemExit('swisstopo not reachable: ' + url[:120])

def geocode(addr):
    d = get(API + '/api/SearchServer?' + urllib.parse.urlencode({'searchText': addr, 'type': 'locations', 'sr': 2056, 'limit': 3}))
    r = [x for x in d['results'] if x['attrs'].get('origin') == 'address'][0]['attrs']
    return r['y'], r['x']    # SearchServer: y = easting, x = northing

def profile(a, b, n):
    g = json.dumps({'type': 'LineString', 'coordinates': [[round(a[0], 2), round(a[1], 2)], [round(b[0], 2), round(b[1], 2)]]}, separators=(',', ':'))
    d = get(API + '/profile.json?' + urllib.parse.urlencode({'geom': g, 'sr': 2056, 'nb_points': n, 'distinct_points': 'true'}))
    return [p['alts']['COMB'] for p in d]

# ---- plan -> LV95 -------------------------------------------------------------------------------------------
# building centres on the site plan bitmap (2053 x 3000 px render of page 1, north up), see tasks/todo.md
PLAN = {'Rofna 8': (840, 1282), 'Rofna 10': (657, 875), 'Rofna 12': (478, 334), 'Rofna 25': (354, 1521),
        'Rofna 19': (740, 2086), 'Rofna 29': (215, 697), 'Rofna 17': (843, 2405)}
HOUSE_C = (1207.0, 1379.1)        # centroid of the dark-red main block (12.60 x 9.00 m)
NEIGHBOURS = [  # convex outlines of all grey buildings on the site plan bitmap (plan px), extracted by colour
    [[64, 1], [284, 1], [303, 87], [85, 117]],
    [[525, 225], [581, 393], [431, 443], [374, 276]],
    [[1, 260], [102, 405], [1, 477]],
    [[246, 607], [300, 736], [188, 790], [129, 662]],
    [[273, 752], [321, 729], [329, 737], [349, 777], [297, 801]],
    [[619, 784], [661, 737], [738, 805], [696, 852]],
    [[637, 804], [750, 904], [663, 1001], [550, 902]],
    [[709, 1264], [894, 1162], [976, 1294], [792, 1409], [704, 1270]],
    [[276, 1468], [401, 1434], [439, 1574], [308, 1610], [270, 1472]],
    [[267, 1563], [291, 1557], [302, 1605], [278, 1610]],
    [[764, 1937], [850, 2176], [717, 2235], [630, 1998]],
    [[769, 2369], [869, 2326], [892, 2381], [790, 2426]],
    [[895, 2384], [919, 2439], [815, 2485], [792, 2430]],
    [[430, 2619], [604, 2515], [689, 2645], [698, 2902], [535, 2999], [491, 2999], [406, 2859], [376, 2740]],
    [[374, 2741], [432, 2839], [404, 2856], [345, 2759]],
    [[308, 2790], [320, 2813], [273, 2839], [259, 2819]],
]

def fit():
    pts = [(complex(x, -y), complex(*geocode(a + ' Tumegl/Tomils'))) for a, (x, y) in PLAN.items()]
    zm = sum(z for z, _ in pts) / len(pts); wm = sum(w for _, w in pts) / len(pts)
    a = sum((w - wm) * (z - zm).conjugate() for z, w in pts) / sum(abs(z - zm) ** 2 for z, _ in pts); b = wm - a * zm
    res = [abs(a * z + b - w) for z, w in pts]
    print('plan->LV95: %.3f px/m, rotation %.2f deg, residuals max %.1f m' % (1 / abs(a), math.degrees(cmath.phase(a)), max(res)))
    return a, b

def main():
    a, b = fit(); pxm = 1 / abs(a)
    th = math.radians(148.2); ex = complex(math.sin(th), -math.cos(th)); ez = ex * 1j   # plan px axes of world +x / +z (y down)
    O = complex(*HOUSE_C) - (6.3 * ex + 4.5 * ez) * pxm                                  # world origin (outer NW/NE corner)
    img2lv = lambda p: a * complex(p.real, -p.imag) + b
    def W2L(x, z): w = img2lv(O + (x * ex + z * ez) * pxm); return (w.real, w.imag)
    def L2W(e, n):  # inverse
        p = (complex(e, n) - b) / a; p = complex(p.real, -p.imag) - O; p /= pxm
        # p = x*ex + z*ez with ex, ez orthonormal
        return ((p * ex.conjugate()).real, (p * ez.conjugate()).real)
    o = W2L(0, 0); ux = W2L(1, 0); uz = W2L(0, 1)
    print('world origin LV95 %.1f %.1f' % o)
    h0 = float(get(API + '/height?' + urllib.parse.urlencode({'easting': o[0], 'northing': o[1], 'sr': 2056}))['height'])
    print('ground at the origin %.1f m (datum %.2f)' % (h0, DATUM))
    # ---- near grid in world axes: x -250..+260 (step 5), z -252..+254 (step 5.5); aligned with the plan terrain (x -10..25, z -10..23)
    NX0, NDX, NNX, NZ0, NDZ, NNZ = -250.0, 5.0, 103, -252.0, 5.5, 93
    near = []
    for j in range(NNZ):
        z = NZ0 + j * NDZ
        near.append([round(v - DATUM, 1) for v in profile(W2L(NX0, z), W2L(NX0 + (NNX - 1) * NDX, z), NNX)])
        if j % 10 == 0: print('near row', j, '/', NNZ)
    # ---- far: rays from the house centre, 1.5 deg, 250 m .. 4 km (60 pts) and 4 .. 30 km (90 pts)
    C = (6.3, 4.5); NR = 240; R1 = [250 + (4000 - 250) * i / 59 for i in range(60)]; R2 = [4000 + 26000 * (i + 1) / 90 for i in range(90)]
    rays = []
    for k in range(NR):
        phi = 2 * math.pi * k / NR; d = (math.cos(phi), math.sin(phi))   # world direction: +x towards +z
        p = lambda r: W2L(C[0] + d[0] * r, C[1] + d[1] * r)
        h = profile(p(R1[0]), p(R1[-1]), len(R1)) + profile(p(R2[0]), p(R2[-1]), len(R2))
        rays.append([round(v - DATUM) for v in h])
        if k % 20 == 0: print('ray', k, '/', NR)
    R = R1 + R2
    # ---- skyline seen from the OG (eye +1.6) and earth curvature (k = 0.13 refraction)
    sky = []
    for k in range(NR):
        best = -90.0
        for r, h in zip(R, rays[k]):
            dh = h - 1.6 - r * r / (2 * 6371000) * 0.87
            best = max(best, math.degrees(math.atan2(dh, r)))
        sky.append(round(best, 2))
    # ---- neighbouring buildings: outline in world coordinates, ground from the near grid
    blds = []
    for poly in NEIGHBOURS:
        pts = [L2W(img2lv(complex(x, y)).real, img2lv(complex(x, y)).imag) for x, y in poly]
        blds.append([[round(x, 2), round(z, 2)] for x, z in pts])
    out = dict(src='© swisstopo (swissALTI3D / DHM25, address search)', datum=DATUM, lv95=dict(o=[round(v, 2) for v in o], ux=[round(ux[i] - o[i], 5) for i in (0, 1)], uz=[round(uz[i] - o[i], 5) for i in (0, 1)]),
               g0=round(h0 - DATUM, 2), near=dict(x0=NX0, dx=NDX, nx=NNX, z0=NZ0, dz=NDZ, nz=NNZ, h=near),
               rays=dict(n=NR, c=C, r=[round(v) for v in R], h=rays), sky=sky, buildings=blds)
    json.dump(out, open('data/surroundings.json', 'w'), separators=(',', ':'))
    print('data/surroundings.json', os.path.getsize('data/surroundings.json') // 1024, 'KB; skyline max %.1f deg' % max(sky))

if __name__ == '__main__':
    main()
