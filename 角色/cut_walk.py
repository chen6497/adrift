from PIL import Image, ImageFilter
import numpy as np
import os

BASE = r"C:/Users/chen/WorkBuddy/2026-12-25-14-54-10"
OUT = os.path.join(BASE, "demo", "assets")
os.makedirs(OUT, exist_ok=True)

SHEETS = [
    ("female", os.path.join(BASE, "generated-images", "女生走路8帧.png"),
     [246, 586, 903, 1216, 1572, 1813, 2112, 2435]),
    ("male", os.path.join(BASE, "generated-images", "男生走路8帧重做.png"),
     [256, 597, 910, 1224, 1535, 1836, 2139, 2458]),
]


def alpha_for_window(rgb):
    arr = rgb.astype(np.int16)
    sat = arr.max(2) - arr.min(2)
    mean = arr.mean(2)
    cand = (sat <= 14) & (mean >= 120) & (mean <= 190)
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
    fg = ~bg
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
    alpha = np.zeros_like(fg)
    for y, x in best:
        alpha[y, x] = True
    return np.where(alpha, 255, 0).astype(np.uint8)


for prefix, path, centers in SHEETS:
    img = Image.open(path).convert("RGB")
    W, H = img.size
    edges = [0] + [round((centers[i] + centers[i + 1]) / 2) for i in range(len(centers) - 1)] + [W]
    for i in range(len(centers)):
        a, b = edges[i], edges[i + 1]
        rgba = img.crop((a, 0, b, H)).convert("RGBA")
        al = alpha_for_window(np.asarray(rgba.convert("RGB")))
        mask = Image.fromarray(al, mode="L").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
        rgba.putalpha(mask)
        box = rgba.getchannel("A").getbbox()
        if box:
            rgba = rgba.crop(box)
        scale = 190 / rgba.height
        rgba = rgba.resize((round(rgba.width * scale), 190), Image.LANCZOS)
        out = os.path.join(OUT, f"walk_{prefix}_{i:02d}.png")
        rgba.save(out, optimize=True)
        print(prefix, i, rgba.size)
