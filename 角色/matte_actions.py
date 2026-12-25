from PIL import Image, ImageFilter
import numpy as np
import os

BASE = r"C:/Users/chen/WorkBuddy/2026-12-25-14-54-10"
IMG = os.path.join(BASE, "generated-images")
OUT = os.path.join(BASE, "demo", "assets", "female")
os.makedirs(OUT, exist_ok=True)

def bounds_from_centers(centers, W):
    mids = [round((centers[i] + centers[i + 1]) / 2) for i in range(len(centers) - 1)]
    return [0] + mids + [W]

SHEETS = [
    ("idle", "女生三视图E杯统一.png", bounds_from_centers([342, 882, 1382, 1866, 2374], 2688),
     ["front", "front34", "side", "back34", "back"]),
    ("walk", "女生走路8帧新版.png", bounds_from_centers([252, 608, 906, 1167, 1489, 1789, 2110, 2437], 2688),
     [f"{i:02d}" for i in range(8)]),
    ("sprint", "女生冲刺4式.png", None, [f"{i:02d}" for i in range(4)]),
    ("punch", "女生出拳格斗4式.png", None, [f"{i:02d}" for i in range(4)]),
    ("hurt", "女生受伤倒地4式.png", None, [f"{i:02d}" for i in range(4)]),
    ("jump", "女生跳跃闪避4式.png", None, [f"{i:02d}" for i in range(4)]),
    ("run", "女生跑步8帧重做.png", bounds_from_centers([259, 600, 910, 1198, 1503, 1803, 2110, 2440], 2688),
     [f"{i:02d}" for i in range(8)]),
]


def components(mask):
    h, w = mask.shape
    seen = np.zeros_like(mask)
    comps = []
    ys, xs = np.where(mask)
    for y0, x0 in zip(ys, xs):
        if seen[y0, x0]:
            continue
        stack = [(int(y0), int(x0))]
        seen[y0, x0] = True
        pts = []
        while stack:
            y, x = stack.pop()
            pts.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        comps.append(pts)
    return comps


def fill_small_holes(fg, max_area=4000):
    bg = ~fg
    border = np.zeros_like(fg)
    border[0, :] |= bg[0, :]
    border[-1, :] |= bg[-1, :]
    border[:, 0] |= bg[:, 0]
    border[:, -1] |= bg[:, -1]
    for _ in range(4000):
        nxt = border.copy()
        nxt[1:, :] |= border[:-1, :]
        nxt[:-1, :] |= border[1:, :]
        nxt[:, 1:] |= border[:, :-1]
        nxt[:, :-1] |= border[:, 1:]
        nxt &= bg
        if np.array_equal(nxt, border):
            break
        border = nxt
    out = fg.copy()
    for pts in components(bg & ~border):
        if len(pts) <= max_area:
            for y, x in pts:
                out[y, x] = True
    return out


def dilate(mask, n=1):
    out = mask.copy()
    for _ in range(n):
        d = out.copy()
        d[1:, :] |= out[:-1, :]
        d[:-1, :] |= out[1:, :]
        d[:, 1:] |= out[:, :-1]
        d[:, :-1] |= out[:, 1:]
        out = d
    return out


def erode(mask, n=1):
    out = mask.copy()
    for _ in range(n):
        e = out.copy()
        e[1:, :] &= out[:-1, :]
        e[:-1, :] &= out[1:, :]
        e[:, 1:] &= out[:, :-1]
        e[:, :-1] &= out[:, 1:]
        out = e
    return out


def matte(rgb, row_bg, panel_center):
    arr = rgb.astype(np.float32)
    rb = row_bg[:, None, :]
    dist = np.sqrt(((arr - rb) ** 2).sum(2))
    sat = arr.max(2) - arr.min(2)
    mean = arr.mean(2)
    row_mean = row_bg.mean(1)[:, None]
    shadow_like = (sat < 24) & (mean > row_mean - 45) & (mean > 105)
    solid = (dist > 34) & (~shadow_like)
    solid[-max(6, rgb.shape[0] // 30):, :] = False
    solid = dilate(erode(solid, 1), 1)
    comps = components(solid)
    if not comps:
        return None
    h, w = solid.shape
    target = None
    best_score = -1e18
    for pts in comps:
        area = len(pts)
        if area < 2000:
            continue
        cx = np.mean([p[1] for p in pts])
        score = area - abs(cx - panel_center) * 6000
        if score > best_score:
            best_score = score
            target = pts
    if target is None:
        target = max(comps, key=len)
    mask = np.zeros_like(solid)
    for y, x in target:
        mask[y, x] = True
    mask = fill_small_holes(mask)
    inner = erode(mask, 2)
    band = dilate(mask, 2) & ~inner
    alpha = np.where(mask, 255, 0).astype(np.float32)
    soft = np.clip((dist - 10.0) / 28.0, 0.0, 1.0) * 255.0
    alpha = np.where(band, np.minimum(alpha, soft), alpha)
    alpha = np.clip(alpha, 0, 255).astype(np.uint8)

    a = alpha.astype(np.float32) / 255.0
    safe = np.maximum(a, 0.08)[..., None]
    fg = (arr - (1.0 - a[..., None]) * rb) / safe
    fg = np.clip(fg, 0, 255)
    out_rgb = np.where(inner[..., None], arr, fg).astype(np.uint8)
    rgba = np.dstack([out_rgb, alpha])
    img = Image.fromarray(rgba, mode="RGBA")
    box = img.getchannel("A").getbbox()
    return img.crop(box) if box else img


for prefix, fname, custom_edges, labels in SHEETS:
    sheet = Image.open(os.path.join(IMG, fname)).convert("RGB")
    W, H = sheet.size
    left_edge = np.asarray(sheet.crop((0, 0, 18, H))).astype(np.float32)
    right_edge = np.asarray(sheet.crop((W - 18, 0, W, H))).astype(np.float32)
    row_bg = np.median(np.concatenate([left_edge, right_edge], axis=1), axis=1)
    edges = custom_edges if custom_edges else [round(i * W / len(labels)) for i in range(len(labels) + 1)]
    for i, label in enumerate(labels):
        x0, x1 = edges[i], edges[i + 1]
        pad = 0 if custom_edges else 20
        a = max(0, x0 - pad)
        b = min(W, x1 + pad)
        window = sheet.crop((a, 0, b, H))
        center = (x0 + x1) / 2 - a
        sp = matte(np.asarray(window), row_bg, center)
        if sp is None:
            print("FAILED", prefix, label)
            continue
        scale = 210 / sp.height
        sp = sp.resize((round(sp.width * scale), 210), Image.LANCZOS)
        out = os.path.join(OUT, f"{prefix}_{label}.png")
        sp.save(out, optimize=True)
        print(prefix, label, sp.size)
