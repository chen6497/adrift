"""把补充生成的 7 张女主细节动作横排图抠成透明 PNG 帧。
输出目录：src/assets/char-f/（与原有 37 帧统一高度 210px）
"""
from PIL import Image
import numpy as np
import os

BASE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(BASE, 'generated-images')
OUT = os.path.join(BASE, '..', 'src', 'assets', 'char-f')
os.makedirs(OUT, exist_ok=True)

SHEETS = [
    ('frontwalk', '女生正面走8帧.png', 8),
    ('backwalk', '女生背面走8帧.png', 8),
    ('chop', '女生砍树4式.png', 4),
    ('gather', '女生采集4式.png', 4),
    ('cook', '女生烹饪4式.png', 4),
    ('eat', '女生吃东西4式.png', 4),
    ('sick', '女生生病4式.png', 4),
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


def matte(rgb, row_bg, panel_center, drop_right_prop=None, drop_wood=False):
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
        # 砍树图右侧的木桩：细长竖条，面积远小于人物且靠右，用中心距离排除
        score = area - abs(cx - panel_center) * 6000
        if drop_right_prop is not None and cx > w * drop_right_prop:
            score -= 1e7
        if score > best_score:
            best_score = score
            target = pts
    if target is None:
        target = max(comps, key=len)
    mask = np.zeros_like(solid)
    for y, x in target:
        mask[y, x] = True
    if drop_wood:
        # 砍树帧右侧木桩与斧刃相连：只清掉右侧棕色木桩，保留灰白石斧刃
        arr_i = rgb.astype(np.int16)
        sat_i = arr_i.max(2) - arr_i.min(2)
        mean_i = arr_i.mean(2)
        stone_blade = (sat_i < 22) & (mean_i > 120)
        strip = np.zeros_like(mask)
        strip[:, int(w * 0.76):] = True
        mask &= ~(strip & ~stone_blade)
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
    img = Image.fromarray(rgba, mode='RGBA')
    box = img.getchannel('A').getbbox()
    return img.crop(box) if box else img


for prefix, fname, count in SHEETS:
    sheet = Image.open(os.path.join(IMG, fname)).convert('RGB')
    W, H = sheet.size
    left_edge = np.asarray(sheet.crop((0, 0, 18, H))).astype(np.float32)
    right_edge = np.asarray(sheet.crop((W - 18, 0, W, H))).astype(np.float32)
    row_bg = np.median(np.concatenate([left_edge, right_edge], axis=1), axis=1)
    edges = [round(i * W / count) for i in range(count + 1)]
    for i in range(count):
        x0, x1 = edges[i], edges[i + 1]
        pad = 20
        a = max(0, x0 - pad)
        b = min(W, x1 + pad)
        window = sheet.crop((a, 0, b, H))
        center = (x0 + x1) / 2 - a
        drop = 0.72 if prefix == 'chop' else None
        wood = prefix == 'chop' and i in (1, 2)
        sp = matte(np.asarray(window), row_bg, center, drop, wood)
        if sp is None:
            print('FAILED', prefix, i)
            continue
        scale = 210 / sp.height
        sp = sp.resize((round(sp.width * scale), 210), Image.LANCZOS)
        out = os.path.join(OUT, f'{prefix}_{i:02d}.png')
        sp.save(out, optimize=True)
        print(prefix, i, sp.size)
