"""Trace the nest wordmark PNG into an SVG path, with no dependencies.

The brand wordmark only exists as a 960x960 PNG (white letterforms on a
transparent canvas). This converts it to BMP with macOS `sips`, reads the
alpha channel, runs marching squares with sub-pixel interpolation at the 50%
alpha contour, simplifies each loop (Ramer-Douglas-Peucker), and writes a
single-path SVG cropped to the letterforms. fill="currentColor", so the mark
takes the text colour of wherever it sits.

    python3 scripts/design/trace-wordmark.py public/brand/nest-name-web.png public/brand/nest-wordmark.svg
"""
import os
import struct
import subprocess
import sys
import tempfile

src, dst = sys.argv[1], sys.argv[2]
ISO = 127.5
EPSILON = 0.12  # px of allowed deviation when simplifying, at source resolution

# --- read alpha ----------------------------------------------------------
with tempfile.TemporaryDirectory() as tmp:
    bmp = os.path.join(tmp, "w.bmp")
    subprocess.run(["sips", "-s", "format", "bmp", src, "--out", bmp],
                   check=True, capture_output=True)
    data = open(bmp, "rb").read()

offset = struct.unpack_from("<I", data, 10)[0]
width, height = struct.unpack_from("<ii", data, 18)
bpp = struct.unpack_from("<H", data, 28)[0]
assert bpp == 32, f"expected 32-bit BMP, got {bpp}"
bottom_up = height > 0
height = abs(height)
row = width * 4

def alpha(x, y):
    if x < 0 or y < 0 or x >= width or y >= height:
        return 0
    r = (height - 1 - y) if bottom_up else y
    return data[offset + r * row + x * 4 + 3]

A = [[alpha(x, y) for x in range(width)] for y in range(height)]

ys = [y for y in range(height) if any(v > ISO for v in A[y])]
xs = [x for x in range(width) if any(A[y][x] > ISO for y in ys)]
x0, x1, y0, y1 = min(xs) - 1, max(xs) + 1, min(ys) - 1, max(ys) + 1

def val(x, y):
    return A[y][x] if 0 <= x < width and 0 <= y < height else 0

# --- marching squares ----------------------------------------------------
def lerp(p, q, vp, vq):
    t = (ISO - vp) / (vq - vp)
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)

segments = []
for y in range(y0, y1):
    for x in range(x0, x1):
        tl, tr, br, bl = val(x, y), val(x + 1, y), val(x + 1, y + 1), val(x, y + 1)
        idx = (tl > ISO) << 3 | (tr > ISO) << 2 | (br > ISO) << 1 | (bl > ISO)
        if idx in (0, 15):
            continue
        top = lambda: lerp((x, y), (x + 1, y), tl, tr)
        right = lambda: lerp((x + 1, y), (x + 1, y + 1), tr, br)
        bottom = lambda: lerp((x, y + 1), (x + 1, y + 1), bl, br)
        left = lambda: lerp((x, y), (x, y + 1), tl, bl)
        centre_in = (tl + tr + br + bl) / 4 > ISO
        table = {
            1: [(left, bottom)], 2: [(bottom, right)], 3: [(left, right)],
            4: [(right, top)], 6: [(bottom, top)], 7: [(left, top)],
            8: [(top, left)], 9: [(top, bottom)], 11: [(top, right)],
            12: [(right, left)], 13: [(right, bottom)], 14: [(bottom, left)],
            5: [(left, top), (right, bottom)] if centre_in else [(left, bottom), (right, top)],
            10: [(top, right), (bottom, left)] if centre_in else [(top, left), (bottom, right)],
        }
        for a, b in table[idx]:
            segments.append((a(), b()))

# --- join segments into loops ---------------------------------------------
key = lambda p: (round(p[0], 4), round(p[1], 4))
starts = {}
for i, (a, b) in enumerate(segments):
    starts.setdefault(key(a), []).append(i)
used = [False] * len(segments)
loops = []
for i in range(len(segments)):
    if used[i]:
        continue
    used[i] = True
    loop = [segments[i][0], segments[i][1]]
    while True:
        nxt = [j for j in starts.get(key(loop[-1]), []) if not used[j]]
        if not nxt:
            break
        used[nxt[0]] = True
        loop.append(segments[nxt[0]][1])
    if len(loop) > 8:
        loops.append(loop[:-1])

# --- simplify -------------------------------------------------------------
def rdp(points, eps):
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    dx, dy = bx - ax, by - ay
    norm = (dx * dx + dy * dy) ** 0.5 or 1e-9
    far, idx = 0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        d = abs(dy * px - dx * py + bx * ay - by * ax) / norm
        if d > far:
            far, idx = d, i
    if far <= eps:
        return [points[0], points[-1]]
    return rdp(points[: idx + 1], eps)[:-1] + rdp(points[idx:], eps)

def simplify_loop(loop):
    # split the closed loop at two far-apart points so RDP has fixed ends
    half = len(loop) // 2
    a = rdp(loop[: half + 1], EPSILON)
    b = rdp(loop[half:] + [loop[0]], EPSILON)
    return a[:-1] + b[:-1]

loops = [simplify_loop(l) for l in loops]

# --- write SVG --------------------------------------------------------------
minx = min(p[0] for l in loops for p in l)
miny = min(p[1] for l in loops for p in l)
maxx = max(p[0] for l in loops for p in l)
maxy = max(p[1] for l in loops for p in l)
w, h = maxx - minx, maxy - miny
fmt = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
d = " ".join(
    "M" + " L".join(f"{fmt(px - minx)} {fmt(py - miny)}" for px, py in l) + "Z"
    for l in loops
)
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(w)} {fmt(h)}" '
    f'fill="currentColor" role="img" aria-label="nest">'
    f'<title>nest</title><path fill-rule="evenodd" d="{d}"/></svg>\n'
)
open(dst, "w").write(svg)
print(f"{len(loops)} contours, {sum(len(l) for l in loops)} points, "
      f"{w:.1f}x{h:.1f}, {len(svg)} bytes -> {dst}")
