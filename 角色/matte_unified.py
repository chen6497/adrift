"""统一比例尺重建男女主全套透明精灵帧（共 146 帧）。

旧脚本把每一帧单独拉伸到 210px 高，导致下蹲帧被放大成站立高度、腿长忽长忽短。
本脚本改为：
  1) 同一张横排设定稿内所有帧共用同一个缩放比例（绝不逐帧拉伸）；
  2) 以该组最高帧（站立姿态）对齐到 210px 身高，下蹲/倒地帧自然矮下来；
  3) 所有帧统一画布 130x210，脚底贴底、按组内锚点对齐，避免帧间左右跳动；
  4) 背景色按整行中位数估计，低饱和衣物也能完整抠出。

用法：python matte_unified.py [f|m|all]
"""
from PIL import Image
import numpy as np
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE_OLD = r"C:/Users/chen/WorkBuddy/2026-12-25-14-54-10"
IMG_OLD = os.path.join(BASE_OLD, "generated-images")
IMG_NEW = os.path.join(HERE, "generated-images")
OUT_F = os.path.join(HERE, "..", "src", "assets", "char-f")
OUT_M = os.path.join(HERE, "..", "src", "assets", "char-m")

CANVAS_W, CANVAS_H = 130, 210
IDLE_LABELS = ["front", "front34", "side", "back34", "back"]


def bounds_from_centers(centers, W):
    mids = [round((centers[i] + centers[i + 1]) / 2) for i in range(len(centers) - 1)]
    return [0] + mids + [W]


# (前缀, 设定稿路径, 切分边界或帧数, 额外参数)
FEMALE = [
    ("idle",      os.path.join(IMG_OLD, "女生三视图E杯统一.png"), bounds_from_centers([342, 882, 1382, 1866, 2374], 2688), {}),
    ("walk",      os.path.join(IMG_NEW, "女生侧面大步走8帧.png"), 8, {}),
    ("run",       os.path.join(IMG_OLD, "女生跑步8帧重做.png"),   bounds_from_centers([259, 600, 910, 1198, 1503, 1803, 2110, 2440], 2688), {}),
    ("sprint",    os.path.join(IMG_OLD, "女生冲刺4式.png"),       4, {}),
    ("punch",     os.path.join(IMG_OLD, "女生出拳格斗4式.png"),   4, {}),
    ("hurt",      os.path.join(IMG_OLD, "女生受伤倒地4式.png"),   4, {}),
    ("jump",      os.path.join(IMG_OLD, "女生跳跃闪避4式.png"),   4, {}),
    ("frontwalk", os.path.join(IMG_NEW, "女生正面大步走8帧.png"), 8, {}),
    ("backwalk",  os.path.join(IMG_NEW, "女生背面大步走8帧.png"), 8, {}),
    ("chop",      os.path.join(IMG_NEW, "女生砍树4式无木桩.png"), 4, {}),
    ("gather",    os.path.join(IMG_NEW, "女生采集4式.png"),       4, {}),
    ("cook",      os.path.join(IMG_NEW, "女生烹饪4式.png"),       4, {}),
    ("eat",       os.path.join(IMG_NEW, "女生吃东西4式.png"),     4, {}),
    ("sick",      os.path.join(IMG_NEW, "女生生病4式.png"),       4, {}),
]

MALE = [
    ("idle",      os.path.join(IMG_OLD, "男生三视图贴脸.png"), bounds_from_centers([342, 882, 1382, 1866, 2374], 2688), {}),
    ("walk",      os.path.join(IMG_OLD, "男生走路8帧重做.png"), bounds_from_centers([259, 600, 910, 1198, 1503, 1803, 2110, 2440], 2688), {}),
    ("frontwalk", os.path.join(IMG_NEW, "男生正面走8帧.png"),  8, {}),
    ("backwalk",  os.path.join(IMG_NEW, "男生背面走8帧.png"),  8, {}),
    ("run",       os.path.join(IMG_NEW, "男生跑步8帧.png"),    8, {}),
    ("sprint",    os.path.join(IMG_NEW, "男生冲刺4式.png"),    4, {}),
    ("punch",     os.path.join(IMG_NEW, "男生出拳格斗4式.png"), 4, {}),
    ("hurt",      os.path.join(IMG_NEW, "男生受伤倒地4式.png"), 4, {}),
    ("jump",      os.path.join(IMG_NEW, "男生跳跃闪避4式.png"), 4, {}),
    ("chop",      os.path.join(IMG_NEW, "男生砍树4式.png"),    4, {}),
    ("gather",    os.path.join(IMG_NEW, "男生采集4式.png"),    4, {}),
    ("cook",      os.path.join(IMG_NEW, "男生烹饪4式.png"),    4, {}),
    ("eat",       os.path.join(IMG_NEW, "男生吃东西4式.png"),  4, {}),
    ("sick",      os.path.join(IMG_NEW, "男生生病4式.png"),    4, {}),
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


def window_bg(win, sheet_rb):
    """每个小格自己的背景色：贴合横排图的局部明暗，避免灰块残留。"""
    a = np.asarray(win).astype(np.float32)
    h, w = a.shape[:2]
    k = max(6, min(14, w // 12))
    local = np.median(np.concatenate([a[:, :k, :], a[:, w - k:, :]], axis=1), axis=1)
    bad = np.abs(local - sheet_rb).mean(1) > 22   # 边缘被人物贴边污染时回退
    local[bad] = sheet_rb[bad]
    return local


def matte(rgb, row_bg, panel_center, dist_thr=28):
    arr = rgb.astype(np.float32)
    rb = row_bg[:, None, :]
    dist = np.sqrt(((arr - rb) ** 2).sum(2))
    sat = arr.max(2) - arr.min(2)
    mean = arr.mean(2)
    gray_bg = (sat < 6) & (mean > 90)
    solid = (dist > dist_thr) & (~gray_bg)
    solid[-max(6, rgb.shape[0] // 30):, :] = False
    comps = components(solid)
    if not comps:
        return None
    w = solid.shape[1]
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
    soft = np.clip((dist - 12.0) / 28.0, 0.0, 1.0) * 255.0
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


def row_bg_of(sheet):
    # 整行中位数：每行背景占多数，比取左右边缘更抗人物贴边污染
    return np.median(np.asarray(sheet).astype(np.float32), axis=1)


def build(sheets, out_dir, tag):
    os.makedirs(out_dir, exist_ok=True)
    total = 0
    for prefix, path, edges_or_count, opt in sheets:
        sheet = Image.open(path).convert("RGB")
        W, H = sheet.size
        rb = row_bg_of(sheet)
        if isinstance(edges_or_count, int):
            n = edges_or_count
            edges = [round(i * W / n) for i in range(n + 1)]
            pad = 10
        else:
            edges = edges_or_count
            n = len(edges) - 1
            pad = 0

        # 第一遍：统一阈值抠出全部原始帧（不缩放）
        windows = []
        raw = []
        for i in range(n):
            x0, x1 = edges[i], edges[i + 1]
            a, b = max(0, x0 - pad), min(W, x1 + pad)
            win = sheet.crop((a, 0, b, H))
            wbg = window_bg(win, rb)
            sp = matte(np.asarray(win), wbg, (x0 + x1) / 2 - a,
                       opt.get("dist_thr", 28))
            if sp is None:
                print("FAILED", tag, prefix, i)
                continue
            windows.append((win, wbg, (x0 + x1) / 2 - a))
            raw.append(sp)

        # 第二遍：个别帧因头发 / 浅色衣物与背景接近被切掉上半身，用更宽松阈值补回
        base_h = float(np.percentile([s.height for s in raw], 90))
        fixes = []
        for i, sp in enumerate(raw):
            if sp.height >= base_h * 0.94:
                continue
            win, wbg, center = windows[i]
            rgb = np.asarray(win)
            for bg, thr in ((wbg, 24), (wbg, 20), (wbg, 16), (rb, 24), (rb, 20)):
                alt = matte(rgb, bg, center, thr)
                if alt and alt.height >= base_h * 0.94 and alt.height > sp.height * 1.15:
                    raw[i] = alt
                    fixes.append(i)
                    break

        # 组内统一比例：以最高帧（站立姿态）对齐到 210px，下蹲/倒地自然偏矮
        ref_h = max(sp.height for sp in raw)
        scale = CANVAS_H / ref_h
        centers = [sp.width / 2 for sp in raw]
        cx_base = float(np.median(centers))

        for i, sp in enumerate(raw):
            sw = max(1, round(sp.width * scale))
            sh = max(1, round(sp.height * scale))
            sp = sp.resize((sw, sh), Image.LANCZOS)
            cx = CANVAS_W / 2 + (centers[i] - cx_base) * scale
            x0 = round(cx - sw / 2)
            y0 = CANVAS_H - sh                      # 脚底贴底
            canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
            canvas.paste(sp, (x0, y0), sp)
            name = f"{prefix}_{IDLE_LABELS[i]}.png" if prefix == "idle" else f"{prefix}_{i:02d}.png"
            canvas.save(os.path.join(out_dir, name), optimize=True)
            total += 1
        print(f"{tag} {prefix:10s} n={n:2d} ref_h={ref_h:4d} fix={fixes} out_h={[round(s.height*scale) for s in raw]}")
    print(tag, "TOTAL", total)


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else "all"
    if arg in ("f", "all"):
        build(FEMALE, OUT_F, "female")
    if arg in ("m", "all"):
        build(MALE, OUT_M, "male")
