from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import os

BASE = r"C:/Users/chen/WorkBuddy/2026-12-25-14-54-10"
OUT = os.path.join(BASE, "demo", "assets")
os.makedirs(OUT, exist_ok=True)

SHEETS = [
    ("female", os.path.join(BASE, "generated-images", "女生三视图K杯加大.png")),
    ("male", os.path.join(BASE, "generated-images", "男生三视图贴脸.png")),
]
VIEWS = ["front", "front34", "side", "back34", "back"]


def remove_bg(panel):
    arr = np.asarray(panel.convert("RGB")).astype(np.int16)
    mx = arr.max(axis=2)
    mn = arr.min(axis=2)
    mean = arr.mean(axis=2)
    grayish = (mx - mn) <= 7
    mid = (mean >= 140) & (mean <= 195)
    cand = grayish & mid
    bg = np.zeros_like(cand)
    bg[0, :] = cand[0, :]
    bg[-1, :] = cand[-1, :]
    bg[:, 0] = cand[:, 0]
    bg[:, -1] = cand[:, -1]
    for _ in range(3000):
        nxt = bg.copy()
        nxt[1:, :] |= bg[:-1, :]
        nxt[:-1, :] |= bg[1:, :]
        nxt[:, 1:] |= bg[:, :-1]
        nxt[:, :-1] |= bg[:, 1:]
        nxt &= cand
        if np.array_equal(nxt, bg):
            break
        bg = nxt
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    fg = alpha > 80
    h, w = fg.shape
    visited = np.zeros_like(fg)
    best = []
    for y0, x0 in zip(*np.where(fg)):
        if visited[y0, x0]:
            continue
        stack = [(int(y0), int(x0))]
        visited[y0, x0] = True
        comp = []
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not visited[ny, nx]:
                    visited[ny, nx] = True
                    stack.append((ny, nx))
        if len(comp) > len(best):
            best = comp
    keep = np.zeros_like(fg)
    for y, x in best:
        keep[y, x] = True
    alpha = np.where(keep, 255, 0).astype(np.uint8)
    a_img = Image.fromarray(alpha, mode="L")
    a_img = a_img.filter(ImageFilter.MinFilter(3))
    a_img = a_img.filter(ImageFilter.GaussianBlur(0.7))
    rgba = panel.convert("RGBA")
    rgba.putalpha(a_img)
    bbox = rgba.getchannel("A").getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


for prefix, path in SHEETS:
    sheet = Image.open(path).convert("RGB")
    W, H = sheet.size
    for i, view in enumerate(VIEWS):
        x0 = round(i * W / 5)
        x1 = round((i + 1) * W / 5)
        panel = sheet.crop((x0, 0, x1, H))
        sprite = remove_bg(panel)
        scale = 560 / sprite.height
        sprite = sprite.resize((round(sprite.width * scale), 560), Image.LANCZOS)
        out_path = os.path.join(OUT, f"{prefix}_{view}.png")
        sprite.save(out_path, optimize=True)
        print(prefix, view, sprite.size, os.path.getsize(out_path))
