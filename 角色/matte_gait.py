"""按真实人类步态参考重制的侧视走路 / 跑步 8 帧抠图脚本（v0.28）。

输入：4 张横排 8 帧设定稿（纯灰底、人物面朝右、无文字）
输出：覆盖 src/assets/char-f|char-m 下的 walk_00..07.png、run_00..07.png（130x210）

与旧流程的差别：
  1) 用 2D 连通域逐帧精确抠取（不再按等分格切，碰到相邻帧也不会切到别人）；
  2) 同组统一缩放比例（以最高帧站立身高 = 210px），不逐帧拉伸；
  3) 以躯干（头肩—腰腹）质心作为水平锚点，步幅前后伸展不会让身体左右抖动；
  4) 以全组最低脚底为地面线，跑步腾空帧按原图离地高度保留少量离地抬升（封顶 10px），
     跑起来才有真实腾空相，不会贴地滑步；
  5) 背景按整行中位数估计并做边缘去色，鞋子底部的地面软阴影按低饱和浅灰剔除。

用法：python matte_gait.py
"""
from PIL import Image
import numpy as np
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
GEN = os.path.join(HERE, "generated-images")
SRC_ASSETS = os.path.join(HERE, "..", "src", "assets")
WORK = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))  # fallback not used

CANVAS_W, CANVAS_H = 170, 210
CX = CANVAS_W / 2

SHEETS = [
    # (源文件, 目标目录, 前缀, 归档文件名)
    ("女生侧面走路8帧_真实步态.png", "char-f", "walk", "女生侧面走路8帧_真实步态.png"),
    ("女生侧面跑步8帧_真实步态.png", "char-f", "run", "女生侧面跑步8帧_真实步态.png"),
    ("男生侧面走路8帧_真实步态.png", "char-m", "walk", "男生侧面走路8帧_真实步态.png"),
    ("男生侧面跑步8帧_真实步态.png", "char-m", "run", "男生侧面跑步8帧_真实步态.png"),
]


def background_model(a):
    """二维三次多项式拟合整张图的暖灰渐变背景（设定稿四角偏暗），比按行中位数更贴合。"""
    H, W, _ = a.shape
    yy, xx = np.mgrid[0:H, 0:W]
    X = (xx / (W - 1)) * 2 - 1
    Y = (yy / (H - 1)) * 2 - 1
    feats = [np.ones_like(X), X, Y, X * X, X * Y, Y * Y, X ** 3, X * X * Y, X * Y * Y, Y ** 3]
    F = np.stack([f.ravel() for f in feats], axis=1)
    smp = ((yy < 150) | (yy > 900)).ravel()  # 上下空白带没有人物
    bg = np.zeros_like(a)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(F[smp], a[..., c].ravel()[smp], rcond=None)
        bg[..., c] = (F @ coef).reshape(H, W)
    return bg


def foreground_mask(a, bg, thr=34.0):
    """按二维背景模型做色距阈值分割。只靠色距，不再用「低饱和浅灰」粗暴剔除——
    那会误伤黑色皮裤 / 皮靴的高光；阈值取 34 可把相邻帧之间淡灰的鞋带 / 阴影分开。"""
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    return dist > thr, dist


def cc_runs(mask):
    """基于行程并查集的 8 邻域连通域；返回 [(bbox, area, runs)]。"""
    H, W = mask.shape
    parent = []
    runs = []  # (y, s, e)

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    prev = []
    for y in range(H):
        row = mask[y]
        if not row.any():
            prev = []
            continue
        d = np.diff(np.concatenate(([0], row.view(np.int8), [0])))
        starts = np.where(d == 1)[0]
        ends = np.where(d == -1)[0]
        cur = []
        for s, e in zip(starts, ends):
            idx = len(runs)
            runs.append((y, int(s), int(e)))
            parent.append(idx)
            cur.append((int(s), int(e), idx))
        j = 0
        for s, e, idx in cur:
            while j < len(prev) and prev[j][1] < s:
                j += 1
            k = j
            while k < len(prev) and prev[k][0] <= e:
                union(idx, prev[k][2])
                k += 1
        prev = cur

    groups = {}
    for i, (y, s, e) in enumerate(runs):
        r = find(i)
        g = groups.get(r)
        if g is None:
            groups[r] = [[s, e, y, y], [(y, s, e)]]
        else:
            b = g[0]
            if s < b[0]: b[0] = s
            if e > b[1]: b[1] = e
            if y < b[2]: b[2] = y
            if y > b[3]: b[3] = y
            g[1].append((y, s, e))
    out = []
    for b, rs in groups.values():
        area = sum(e - s for _, s, e in rs)
        out.append((tuple(b), area, rs))
    return out


def dilate(m, n=1):
    o = m.copy()
    for _ in range(n):
        d = o.copy()
        d[1:, :] |= o[:-1, :]
        d[:-1, :] |= o[1:, :]
        d[:, 1:] |= o[:, :-1]
        d[:, :-1] |= o[:, 1:]
        o = d
    return o


def erode(m, n=1):
    o = m.copy()
    for _ in range(n):
        e = o.copy()
        e[1:, :] &= o[:-1, :]
        e[:-1, :] &= o[1:, :]
        e[:, 1:] &= o[:, :-1]
        e[:, :-1] &= o[:, 1:]
        o = e
    return o


def cut_frame(a, bg, bbox, runs, pad=8):
    H, W, _ = a.shape
    x0, x1, y0, y1 = bbox
    cx0, cx1 = max(0, x0 - pad), min(W, x1 + pad)
    cy0, cy1 = max(0, y0 - pad), min(H, y1 + pad)
    ch, cw = cy1 - cy0, cx1 - cx0
    sub = a[cy0:cy1, cx0:cx1]
    bgbg = bg[cy0:cy1, cx0:cx1]
    dist = np.sqrt(((sub - bgbg) ** 2).sum(2))
    mask = np.zeros((ch, cw), dtype=bool)
    for y, s, e in runs:
        ly = y - cy0
        ls, le = max(0, s - cx0), min(cw, e - cx0)
        if 0 <= ly < ch and le > ls:
            mask[ly, ls:le] = True
    # 以高阈值连通域为核心，向低阈值（22）区域膨胀 3 轮，补回浅色背心边缘 / 皮肤高光；
    # 但不吸收鞋子脚下「低饱和、比背景略暗」的灰色地面投影（否则脚下会拖一条灰影）。
    sat = sub.max(2) - sub.min(2)
    mean = sub.mean(2)
    bg_mean = bgbg.mean(2)
    shadow_like = (sat < 12) & (mean < bg_mean - 6) & (dist < 52)
    for _ in range(3):
        grow = dilate(mask, 1) & (dist > 22) & (~shadow_like) & ~mask
        if not grow.any():
            break
        mask |= grow
    # 底部 28% 区域（腿脚）再清一次地面软阴影：低饱和、与背景色接近的灰影直接剔除
    rows = np.arange(ch)[:, None]
    low_zone = rows > ch * 0.72
    gray_floor = (sat < 13) & (dist < 78) & (mean > bg_mean - 55)
    mask &= ~(low_zone & gray_floor)

    # 背景距离 → 内缘 1px 软 alpha（只在前景掩膜内羽化，掩膜外一律透明，
    # 避免把掩膜外 1px 的地面投影 / 背景噪点又用高 alpha 描回来）
    inner = erode(mask, 1)
    band = mask & ~inner
    soft = np.clip((dist - 14.0) / 22.0, 0.1, 1.0)
    alpha = np.zeros((ch, cw), dtype=np.float32)
    alpha[inner] = 1.0
    alpha[band] = soft[band]
    # 内部浅色小孔补实（衣物高光等）
    # （仅补完全被前景包围、面积很小的孔洞）
    bgm = ~mask
    border = np.zeros_like(bgm)
    border[0, :] = bgm[0, :]; border[-1, :] = bgm[-1, :]
    border[:, 0] = bgm[:, 0]; border[:, -1] = bgm[:, -1]
    for _ in range(1200):
        nxt = border.copy()
        nxt[1:, :] |= border[:-1, :]; nxt[:-1, :] |= border[1:, :]
        nxt[:, 1:] |= border[:, :-1]; nxt[:, :-1] |= border[:, 1:]
        nxt &= bgm
        if np.array_equal(nxt, border):
            break
        border = nxt
    holes = bgm & ~border
    if holes.any():
        # 用行程统计小孔面积，只填 < 900px² 的孔
        hc = cc_runs(holes)
        for _, area, hrs in hc:
            if area < 900:
                for y, s, e in hrs:
                    mask[y, s:e] = True
                    alpha[y, s:e] = 1.0
                    inner[y, s:e] = True

    # 去背景色溢出（只处理半透明边缘像素，实心像素保持原图像素）
    a_edge = np.clip(alpha, 0.22, 1.0)[..., None]
    fg = np.clip((sub - (1.0 - alpha[..., None]) * bgbg) / a_edge, 0, 255)
    rgb = np.where((alpha[..., None] >= 0.9), sub, fg).astype(np.uint8)
    rgba = np.dstack([rgb, np.clip(alpha * 255.0, 0, 255).astype(np.uint8)])
    img = Image.fromarray(rgba, mode="RGBA")
    ab = img.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if ab:
        img = img.crop(ab)
        x_trim = cx0 + ab[0]
        y_trim = cy0 + ab[1]
    else:
        x_trim, y_trim = cx0, cy0

    # 躯干质心（相对裁剪后图像）
    arr_a = np.asarray(img.getchannel("A")) > 60
    fh, fw = arr_a.shape
    r0, r1 = int(fh * 0.10), int(fh * 0.50)
    ys, xs = np.where(arr_a[r0:r1, :])
    torso_x = float(xs.mean()) if len(xs) else fw / 2.0
    return img, torso_x, y_trim, fh


def process(src_name, out_dir, prefix, archive_name):
    raw_path = None
    for base in (HERE,):
        p = os.path.join(base, src_name)
        if os.path.exists(p):
            raw_path = p
            break
    if raw_path is None:
        raw_path = os.path.join(GEN, src_name)  # 若已归档
    if not os.path.exists(raw_path):
        # 工作目录 raw（agent workspace）在首次运行时先复制归档
        alt = os.path.abspath(os.path.join(HERE, src_name))
        if os.path.exists(alt):
            raw_path = alt
        else:
            raise FileNotFoundError(src_name)

    sheet = Image.open(raw_path).convert("RGB")
    a = np.asarray(sheet).astype(np.float32)
    bg = background_model(a)
    fg, _ = foreground_mask(a, bg)
    comps = [c for c in cc_runs(fg) if c[1] > 3000]
    comps.sort(key=lambda c: (c[0][0] + c[0][1]) / 2.0)
    if len(comps) != 8:
        print("WARN", src_name, "components =", len(comps), [(c[0], c[1]) for c in comps])

    frames = []
    for bbox, area, runs in comps[:8]:
        img, torso_x, y_top_sheet, fh = cut_frame(a, bg, bbox, runs)
        bottom_sheet = y_top_sheet + fh
        frames.append({"img": img, "torso_x": torso_x, "top": y_top_sheet, "bottom": bottom_sheet, "h": fh})

    # 统一缩放 + 保留设定稿原有的垂直相对位置（头部起伏 / 跑步腾空脚离地都按原图保留）
    min_top = min(f["top"] for f in frames)
    ground = max(f["bottom"] for f in frames)
    span = float(ground - min_top)
    scale = (CANVAS_H - 4.0) / span
    base_y = CANVAS_H - 2.0  # 最低脚底贴到 y=208，留 2px 地面余量

    out_path = os.path.join(SRC_ASSETS, out_dir)
    os.makedirs(out_path, exist_ok=True)
    rows = []
    for i, f in enumerate(frames):
        im = f["img"]
        sw = max(1, int(round(im.width * scale)))
        sh = max(1, int(round(im.height * scale)))
        im2 = im.resize((sw, sh), Image.LANCZOS)
        x0 = int(round(CX - f["torso_x"] * scale))
        y0 = int(round(base_y - (ground - f["top"]) * scale))
        canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
        # 若横向超出画布，先裁剪（以躯干为中心）
        sx0 = max(0, -x0)
        dx0 = max(0, x0)
        cw = min(sw - sx0, CANVAS_W - dx0)
        if cw > 0:
            crop = im2.crop((sx0, 0, sx0 + cw, sh))
            canvas.paste(crop, (dx0, max(0, y0)), crop)
        # 收尾：清掉脚底最下方 8 行里残留的浅灰地面阴影（靴底本身很深，不会被误删）
        arr = np.asarray(canvas).astype(np.uint8).copy()
        tail = arr[CANVAS_H - 8:, :, :].astype(np.int16)
        sat_t = tail[..., :3].max(2) - tail[..., :3].min(2)
        mean_t = tail[..., :3].mean(2)
        bad = (sat_t < 12) & (mean_t > 112) & (tail[..., 3] > 0)
        tail[bad, 3] = 0
        arr[CANVAS_H - 8:, :, :] = tail.astype(np.uint8)
        canvas = Image.fromarray(arr, mode="RGBA")
        name = f"{prefix}_{i:02d}.png"
        canvas.save(os.path.join(out_path, name), optimize=True)
        rows.append((name, im.width, im.height, round(sw, 1), round(sh, 1), x0, y0, round(f["bottom"] - ground, 1)))

    print(f"[{out_dir}/{prefix}] span={span:.0f} scale={scale:.4f} ground={ground} min_top={min_top}")
    for r in rows:
        print("   ", r)

    # 归档原图到 generated-images
    dst = os.path.join(GEN, archive_name)
    if os.path.abspath(raw_path) != os.path.abspath(dst):
        shutil.copyfile(raw_path, dst)


if __name__ == "__main__":
    for s in SHEETS:
        process(*s)