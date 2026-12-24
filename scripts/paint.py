"""Step 2 of the artwork: paints everything in the watercolour style of the four story pictures in art/.

Usage: python scripts/paint.py <drawn> <models> [only]     needs pillow, numpy, opencv-python-headless, onnxruntime
<drawn> comes from scripts/draw.mjs; <models> holds isnet.onnx (cut-outs) and lama.onnx (sky behind the unicorn).
The unicorn and the girl are the original paintings, only cut out. Nothing about them is repainted.
"""
import glob, os, sys
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); drawn, models = sys.argv[1:3]; only = sys.argv[3] if len(sys.argv) > 3 else ''
out = os.path.join(root, 'public/art'); os.makedirs(out, exist_ok=True); rng = np.random.default_rng(24)
story = lambda n: cv2.imread(f'{root}/art/story-{n}.jpg').astype(np.float32) / 255

def noise(h, w, size, seed):
    r = np.random.default_rng(seed); n = r.random((max(2, int(h / size) + 2), max(2, int(w / size) + 2))).astype(np.float32)
    n = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); return (n - n.mean()) / (n.std() + 1e-6)
def lab(x): return cv2.cvtColor(np.clip(x, 0, 1).astype(np.float32), cv2.COLOR_BGR2LAB)
def bgr(x): return np.clip(cv2.cvtColor(x.astype(np.float32), cv2.COLOR_LAB2BGR), 0, 1)
def soft(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def wash(img, seed=1, k=1.0, like=None, pull=0.0, calm=0.82):
    """Vector drawing (BGRA 0..1) to watercolour: wobbly edges, pooled pigment, granulation, a thin sepia line."""
    h, w = img.shape[:2]; a = img[..., 3:4]; c = img[..., :3] * a  # premultiplied from here on
    dx = noise(h, w, 34 * k, seed) * 1.5 * k + noise(h, w, 9 * k, seed + 1) * .55 * k; dy = noise(h, w, 34 * k, seed + 2) * 1.5 * k + noise(h, w, 9 * k, seed + 3) * .55 * k
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    both = cv2.remap(np.dstack([c, a]), gx + dx, gy + dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); a = np.clip(both[..., 3:4], 0, 1); c = np.clip(both[..., :3], 0, 1)
    flat = np.where(a > .02, c / np.maximum(a, .02), 1); flat = np.clip(flat, 0, 1)
    s = cv2.bilateralFilter(flat.astype(np.float32), 0, .09, 3.2 * k); L = lab(s)
    if like is not None:
        m, d = like; mm, dd = [np.array([np.average(L[..., i], weights=a[..., 0] + 1e-4) for i in range(3)]), np.array([L[..., i].std() + 1 for i in range(3)])]
        t = (L - mm) / dd * d + m; L = L * (1 - pull) + t * pull
    L[..., 1:] *= calm; L[..., 2] += 2.2  # quieter, slightly warmer pigments
    g = L[..., 0]; edge = np.abs(g - cv2.GaussianBlur(g, (0, 0), 3.4 * k)); edge = np.clip(edge / 22, 0, 1)
    dark = g < cv2.GaussianBlur(g, (0, 0), 3.4 * k); pool = edge * np.where(dark, 1.0, .25)
    flow = noise(h, w, 60 * k, seed + 5) * .55 + noise(h, w, 22 * k, seed + 6) * .35 + noise(h, w, 7 * k, seed + 7) * .22
    grain = noise(h, w, 1.6 * k, seed + 8) * .6 + noise(h, w, 3.2 * k, seed + 9) * .5
    L[..., 0] = g + flow * 3.4 - pool * 9 + grain * (1.0 + 1.5 * (1 - g / 100)); L[..., 1] += noise(h, w, 45 * k, seed + 10) * 1.6; L[..., 2] += noise(h, w, 45 * k, seed + 11) * 1.9
    q = (np.clip(g, 0, 100) * 2.55).astype(np.uint8); chroma = [np.clip(L[..., i] + 128, 0, 255).astype(np.uint8) for i in (1, 2)]
    ink = np.maximum.reduce([cv2.Canny(cv2.GaussianBlur(x, (0, 0), .9 * k), 34, 80) for x in (q, *chroma)]).astype(np.float32) / 255
    ink = np.clip(cv2.GaussianBlur(ink, (0, 0), .62 * k) * 1.5, 0, 1) * np.clip(.62 + noise(h, w, 16 * k, seed + 12) * .3, .1, 1)
    x = bgr(L); sepia = np.array([.20, .24, .33], np.float32); x = x * (1 - ink[..., None] * .5) + sepia * ink[..., None] * .5
    return np.dstack([np.clip(x, 0, 1), a])

def read(p):
    x = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; return x if x.ndim == 2 or x.shape[2] == 4 else np.dstack([x, np.ones(x.shape[:2], np.float32)])
def save(name, x, q=84):
    x = (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8); cv2.imwrite(f'{out}/{name}.webp', x, [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
def over(top, base): a = top[..., 3:4]; return top[..., :3] * a + base * (1 - a)
def stats(x): L = lab(x).reshape(-1, 3); return L.mean(0), L.std(0)
def session(n):
    import onnxruntime as ort; o = ort.SessionOptions(); o.intra_op_num_threads = 4; return ort.InferenceSession(f'{models}/{n}.onnx', o)

# ---- the original paintings ----
HORN = {3: [[1116, 321], [1235, 258], [1238, 261], [1139, 350], [1125, 349]], 2: [[946, 277], [1065, 208], [1068, 211], [972, 293], [956, 300]]}
def horn(n, h, w):
    m = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(m, [np.array(HORN[n]) * 4], 255); return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def glowing(n, x, a):
    """Gives the horn its golden light back."""
    g = np.clip(cv2.GaussianBlur(horn(n, *a.shape), (0, 0), 15) * 1.5 + cv2.GaussianBlur(horn(n, *a.shape), (0, 0), 38) * 1.6, 0, .72)[..., None]; a = a[..., None]; o = a + g * (1 - a)
    return (x * a + np.array([.55, .84, 1], np.float32) * g * (1 - a)) / np.maximum(o, 1e-3), o[..., 0]
def cutout(n):
    """Alpha of the unicorn (and the girl) in a story picture."""
    cache = f'{drawn}/alpha-{n}.png'
    if os.path.exists(cache): return read(cache)
    x = story(n); h, w = x.shape[:2]; i = cv2.resize(x[..., ::-1], (1024, 1024), interpolation=cv2.INTER_AREA) - .5; s = session('isnet')
    m = s.run(None, {s.get_inputs()[0].name: i.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze(); m = (m - m.min()) / (m.max() - m.min()); m = cv2.resize(m, (w, h), interpolation=cv2.INTER_CUBIC)
    guide = cv2.cvtColor(x, cv2.COLOR_BGR2GRAY); r = 7; box = lambda v: cv2.blur(v, (2 * r + 1,) * 2)  # guided filter: follows single hairs
    mi, mp = box(guide), box(m); A = (box(guide * m) - mi * mp) / (box(guide * guide) - mi * mi + 2e-4); B = mp - A * mi; fine = box(A) * guide + box(B)
    rim = np.clip(1 - np.abs(m - .5) * 2, 0, 1); a = np.clip(m * (1 - rim) + fine * rim, 0, 1); a = soft(.06, .86, a)
    if n == 3:  # streaks of wind behind the girl are not hair
        zone = np.zeros((h, w), np.uint8); cv2.fillPoly(zone, [np.array([[370, 130], [655, 130], [655, 338], [640, 350], [612, 350], [560, 310], [520, 282], [370, 250]])], 1); a = np.where(zone > 0, a * soft(3, 12, cv2.GaussianBlur(lab(x)[..., 2], (0, 0), 1.2)), a)
    if n == 2: fog = np.zeros((h, w), np.uint8); cv2.fillPoly(fog, [np.array([[994, 225], [1060, 190], [1060, 262], [984, 286]])], 1); a = np.where(fog > 0, 0, a)
    if n in HORN: a = np.maximum(a, horn(n, h, w))
    cv2.imwrite(cache, (a * 255).astype(np.uint8)); return a.astype(np.float32)
def clean_edge(x, a):
    """Takes the night sky out of half-transparent hair."""
    solid = (a > .93).astype(np.float32)[..., None]; near = cv2.GaussianBlur(x * solid, (0, 0), 7) / (cv2.GaussianBlur(solid[..., 0], (0, 0), 7)[..., None] + 1e-3); t = soft(.93, .25, a)[..., None] if False else (1 - np.clip(a / .93, 0, 1))[..., None]
    return x * (1 - t) + np.clip(near, 0, 1) * t
def night():
    """Story picture 2 without the riders: open sky, moon, lake and forest."""
    cache = f'{drawn}/night.png'
    if os.path.exists(cache): return read(cache)[..., :3]
    x = story(2); m = np.maximum(cv2.dilate((cutout(2) > .04).astype(np.uint8), np.ones((31, 31))), cv2.dilate((horn(2, *x.shape[:2]) > .1).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (131, 131)))).astype(np.float32); s = session('lama'); y = x
    small = cv2.resize(x[..., ::-1], (512, 512), interpolation=cv2.INTER_AREA); ms = (cv2.resize(m, (512, 512)) > .1).astype(np.float32); names = [i.name for i in s.get_inputs()]
    r = s.run(None, {names[0]: small.transpose(2, 0, 1)[None], names[1]: ms[None, None]})[0][0].transpose(1, 2, 0)[..., ::-1]; r = r / 255 if r.max() > 2 else r
    r = cv2.resize(r.astype(np.float32), (x.shape[1], x.shape[0]), interpolation=cv2.INTER_CUBIC); r = np.clip(r + noise(*x.shape[:2], 2, 5)[..., None] * .012 + noise(*x.shape[:2], 9, 6)[..., None] * .012, 0, 1)
    f = cv2.GaussianBlur(m, (0, 0), 5)[..., None]; y = x * (1 - f) + r * f; cv2.imwrite(cache, (y * 255).astype(np.uint8)); return y

W, H = 1920, 1200
def crop(x, x0, x1, y0=0): h = (x1 - x0) * H / W; return cv2.resize(x[int(y0):int(y0 + h), int(x0):int(x1)], (W, H), interpolation=cv2.INTER_CUBIC)
def tint(x, l=1.0, a=0, b=0): L = lab(x); L[..., 0] *= l; L[..., 1] += a; L[..., 2] += b; return bgr(L)
def scenes():
    plate = night(); outdoor, indoor = stats(story(2)), stats(story(4)); sky = crop(plate, 690, 1536)
    looks = {'village': (sky, .30, outdoor), 'tower': (tint(sky, 1.04, -2, -3), .30, outdoor), 'forest': (tint(crop(plate, 490, 1536), .95, -7, 2), .30, outdoor), 'castle': (tint(sky, 1.08, 3, -6), .25, outdoor), 'stage': (tint(sky, .95, 8, 4), .18, None)}
    for i, n in enumerate(['village', 'cottage', 'tower', 'library', 'forest', 'workshop', 'living', 'castle', 'stage']):
        if only and only not in ('scene', n): continue
        top = wash(read(f'{drawn}/scene-{n}.png'), 100 + i * 20, 1.5, looks[n][2] if n in looks else indoor, looks[n][1] if n in looks else .3)
        x = over(top, looks[n][0]) if n in looks else tint(top[..., :3], 1.03, -5, 7); save(f'scene-{n}', x, 80)

def faces():
    """The unicorn portraits among the avatars: the painted heads in the golden ring."""
    for n, name, cx, cy, r in ((3, 'unicorn', 1118, 372, 142), (4, 'babyunicorn', 852, 262, 236)):
        ring = wash(read(f'{drawn}/av-{name}.png'), 60 + n, 1.0, calm=.84); s = ring.shape[0]; k = int(s * .43); x = cv2.resize(story(n)[cy - r:cy + r, cx - r:cx + r], (2 * k, 2 * k), interpolation=cv2.INTER_AREA); c = ring[..., :3].copy(); m = s // 2; c[m - k:m + k, m - k:m + k] = x
        gy, gx = np.mgrid[0:s, 0:s]; t = (1 - soft(k - 4, k - 1, np.hypot(gx - m, gy - m)))[..., None]; save(f'av-{name}', cv2.resize(np.dstack([ring[..., :3] * (1 - t) + c * t, ring[..., 3]]), (240, 240), interpolation=cv2.INTER_AREA), 86)

def icons():
    """App icons: the wreath portrait on the painted night."""
    sky = tint(cv2.resize(night()[0:520, 1016:1536], (640, 640), interpolation=cv2.INTER_CUBIC), .9); uni = read(f'{out}/uni-near.webp')
    for name, size, k in (('icon-512', 512, .96), ('icon-192', 192, .96), ('apple-touch-icon', 180, .92), ('maskable-512', 512, .76)):
        w = int(640 * k); u = cv2.resize(uni, (w, w), interpolation=cv2.INTER_AREA); x = sky.copy(); o = (640 - w) // 2; x[o:o + w, o:o + w] = over(u, x[o:o + w, o:o + w])
        cv2.imwrite(f'{root}/public/icons/{name}.png', (cv2.resize(x, (size, size), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8))

def small():
    small_sky = {}
    if only in ('', 'card'): s = cv2.resize(crop(night(), 640, 1536), (640, 400), interpolation=cv2.INTER_AREA); small_sky = {True: s, False: tint(s, 1.02, 15, 14)}
    for i, p in enumerate(sorted(glob.glob(f'{drawn}/*.png'))):
        n = os.path.basename(p)[:-4]
        if n.startswith(('pic-', 'emo-')) and only in ('', n[:3]): x = wash(read(p), 1000 + i, 1.0, calm=.86); save(n, cv2.resize(np.dstack([x[..., :3], x[..., 3]]), (256, 256), interpolation=cv2.INTER_AREA), 82)
        if n.startswith('av-') and 'unicorn' not in n and only in ('', 'av'): x = wash(read(p), 1000 + i, 1.0, calm=.84); save(n, cv2.resize(x, (240, 240), interpolation=cv2.INTER_AREA), 84)
        if n.startswith('village-') and only in ('', 'card'): x = wash(read(p), 1000 + int(n[-1]) * 0 + (7 if 'snow' in n else 9), 1.25, stats(story(2 if 'snow' in n else 4)), .16); save(n, over(x, small_sky['snow' in n]), 80)

def riders():
    """The two flying pictures, cut out and trimmed."""
    for n, name in ((3, 'fly'), (2, 'glide')):
        a = cutout(n); a = np.where(a < .03, 0, a); big = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); keep = big[1] == 1 + np.argmax(big[2][1:, 4]); a = a * cv2.dilate(keep.astype(np.uint8), np.ones((9, 9)))
        ys, xs = np.where(a > .1); rgb, a = glowing(n, clean_edge(story(n), a), a); x0, x1, y0, y1 = max(0, xs.min() - 8), xs.max() + 46, max(0, ys.min() - 26), ys.max() + 8; x = np.dstack([rgb, a])[y0:y1, x0:x1]
        w = 1100; save(f'uni-{name}', cv2.resize(x, (w, int(w * x.shape[0] / x.shape[1])), interpolation=cv2.INTER_AREA), 88)
def alone():
    """Story picture 4 without the girl's hair next to the horn: meadow instead."""
    x = story(4); p = x[200:712, 600:1112]; L = lab(p); zone = np.zeros((512, 512), np.uint8); cv2.fillPoly(zone, [np.array([[0, 100], [84, 110], [104, 172], [135, 178], [172, 230], [190, 512], [0, 512]])], 1)
    pale = cv2.morphologyEx(((L[..., 0] > 74) & (L[..., 2] < 34)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))); keep = np.zeros((512, 512), np.uint8); keep[:235, 95:] = pale[:235, 95:]
    m = (zone * (1 - keep)).astype(np.float32); s = session('lama'); names = [i.name for i in s.get_inputs()]; r = s.run(None, {names[0]: p[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32), names[1]: m[None, None]})[0][0].transpose(1, 2, 0)[..., ::-1]; r = r / 255 if r.max() > 2 else r
    f = cv2.GaussianBlur(m, (0, 0), 1)[..., None]; x = x.copy(); x[200:712, 600:1112] = p * (1 - f) + r * f; return x
def portraits():
    """Half-length portraits (head, neck, chest) from the story pictures inside a painted Christmas wreath."""
    ring = wash(read(f'{drawn}/wreath-x.png'), 77, 1.3, calm=.9); gy, gx = np.mgrid[0:640, 0:640]
    for n, name, cx, cy, r in ((3, 'near', 1103, 452, 345), (4, 'rest', 985, 345, 545)):
        k = 320 / r; x = cv2.warpAffine(alone() if n == 4 else story(n), np.float32([[k, 0, 320 - cx * k], [0, k, 320 - cy * k]]), (640, 640), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        d = np.hypot(gx - 320, gy - 320) + noise(640, 640, 30, n) * 2.5; c = np.dstack([x, 1 - soft(226, 236, d)]).astype(np.float32); a = ring[..., 3:4]
        alpha = a + c[..., 3:4] * (1 - a); rgb = (ring[..., :3] * a + c[..., :3] * c[..., 3:4] * (1 - a)) / np.maximum(alpha, 1e-3); save(f'uni-{name}', np.dstack([rgb, alpha]), 88)

if __name__ == '__main__':
    if only in ('', 'pic', 'emo', 'av', 'card'): small()
    if only not in ('pic', 'emo', 'av', 'card', 'uni'): scenes()
    if only in ('', 'uni', 'look'):
        for n in (1, 2, 3, 4): a = cutout(n); x = clean_edge(story(n), a); cv2.imwrite(f'{drawn}/cut-{n}.png', (np.dstack([x, a]) * 255).astype(np.uint8))
        cv2.imwrite(f'{drawn}/plate.png', (night() * 255).astype(np.uint8)); riders(); portraits(); faces(); icons()
