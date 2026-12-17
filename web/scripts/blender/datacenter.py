"""NMB-1 data centre campus (Konkan DataVault, 24 MW IT): the 3D twin model, built with Blender (bpy), one GLB for the web.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/datacenter.py --out web/public/models/datacenter.glb [--pack] [--renders DIR]

Same campus and layout as the old procedural twin: the data hall building with four 6 MW halls (four rack rows with
hot aisle containment and 10 CRAH fan walls each, two RPPs), the UPS and battery annex (2N, A and B sides apart),
the chiller plant room and six cooling tower cells, the DG yard with 16 containerised sets and the fuel farm, the two
110 kV incomers and transformers, the office with the NOC. Asset ids are those of demos/datacenter.js.
Cutaway: roofs and the walls above 1.6 m are `cutaway: "cover"`, so cutaway opens the halls (rack rows, aisles,
containment, CRAHs, pipes and busways), the UPS and battery rooms and the chiller plant room like a floor plan.
`heat` names the thermal value (heat table in datacenter-twin.jsx), `flow` the medium of the flow stripes.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, beam, material,  # noqa: E402
                 g_box, g_icosphere, g_lathe, build_objects)

# ---------------------------------------------------------------- layout (same as the old twin)
HALLS = [('HALL-1', -38, 2), ('HALL-2', 2, 2), ('HALL-3', -38, -24), ('HALL-4', 2, -24)]   # 36 x 22 m each
HW, HD = 36.0, 22.0
BX0, BX1, BY0, BY1, BH = -40.0, 40.0, -26.0, 26.0, 9.5        # data hall building
AX0, AX1, AY0, AY1, AH = 42.5, 56.5, -24.0, 24.0, 6.0          # UPS and battery annex
PX0, PX1, PY0, PY1, PH = -74.0, -53.0, -27.0, 26.0, 8.0        # chiller plant room
CUT = 1.6                                                      # cutaway section height of the walls
two = lambda n: f'{n:02d}'  # noqa: E731
CH = [(f'CH-{two(i + 1)}', -66.0, -22 + i * 8.6) for i in range(6)]
CT = [(f'CT-{two(i + 1)}', -84.0, -22 + i * 8.6) for i in range(6)]
DG = [(f'DG-{two(i + 1)}', -44 + i * 5.6, 41.5) for i in range(16)]
UPS = [(f'UPS-{s}', 46.0 + (i % 2) * 6.5, AY0 + (i // 2) * 11.0) for i, s in enumerate(['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'])]
TANKS = [(52.0, 39.0), (59.0, 39.0), (52.0, 46.0), (59.0, 46.0)]


def mats():
    material('wall', '#dfe2e5', 0.15, 0.55)          # insulated metal panel cladding
    material('wall2', '#c4c9ce', 0.2, 0.55)          # darker cladding accents
    material('plinth', '#8d9298', 0.1, 0.8)
    material('louvre', '#5b636c', 0.4, 0.5)
    material('roof', '#b8bdc2', 0.1, 0.8)            # roof membrane
    material('coping', '#9aa1a8', 0.5, 0.4)
    material('floor', '#d8dbde', 0.0, 0.7)           # sealed slab
    material('tile', '#eceeef', 0.0, 0.6)            # cold aisle floor
    material('partition', '#e9ebec', 0.05, 0.7)
    material('rack', '#262a31', 0.45, 0.5)
    material('rackdoor', '#3b424c', 0.6, 0.38)
    material('led', '#5fd0ff', 0.0, 0.4, emit=('#4cc3ff', 2.5))
    material('contain', '#bcc8d2', 0.3, 0.4)       # containment ceiling panels
    material('frame', '#7d8792', 0.6, 0.4)
    material('glass', '#5a6f84', 0.4, 0.12)
    material('crah', '#eceeee', 0.1, 0.5)
    material('fan', '#2c3138', 0.5, 0.45)
    material('tray', '#a3abb3', 0.7, 0.35)
    material('fibre', '#e1b23a', 0.1, 0.5)
    material('busway', '#8f98a2', 0.6, 0.35)
    material('ups', '#e4e6e8', 0.15, 0.45)
    material('upsdark', '#3a4048', 0.3, 0.5)
    material('battery', '#2f343b', 0.1, 0.6)
    material('battrack', '#6b7681', 0.6, 0.4)
    material('chill', '#4f7395', 0.35, 0.42)         # chiller shells (muted blue)
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors
    material('steel', '#8e969f', 0.55, 0.45)
    material('struct', '#56616c', 0.35, 0.55)
    material('dark', '#353b43', 0.3, 0.6)
    material('pipe_chw', '#3f7fb5', 0.25, 0.45)
    material('pipe_cw', '#5f8b73', 0.2, 0.5)
    material('pipe_oil', '#8a6d3b', 0.3, 0.5)
    material('ct', '#c3c8c6', 0.05, 0.7)             # FRP tower casing
    material('dg', '#d9dcd8', 0.25, 0.5)             # DG enclosures
    material('dgband', '#3b5d8c', 0.25, 0.45)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('white', '#ebebe7', 0.05, 0.55)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('redband', '#a9473d', 0.1, 0.6)
    material('pv', '#1e2c44', 0.5, 0.22)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('water', '#4d7f98', 0.1, 0.08)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)


# ---------------------------------------------------------------- walls and roofs with a cutaway section
def split_box(c, s, mat, bevel=0.0, stub=CUT, **kw):
    """Box whose part above the section height is a cutaway cover (hides in cutaway), the rest always shows."""
    x, y, z = c
    top = z + s[2]
    if z >= stub:
        box(c, s, mat, bevel=bevel, cut='cover', **kw)
    elif top <= stub:
        box(c, s, mat, bevel=bevel, **kw)
    else:
        box((x, y, z), (s[0], s[1], stub - z), mat, bevel=bevel, **kw)
        box((x, y, stub), (s[0], s[1], top - stub), mat, bevel=bevel, cut='cover', **kw)


def ext_wall(p0, p1, h, out, rib=2.4, louvre=None, gaps=()):
    """Outer wall from p0 to p1 (axis aligned), outward normal out: plinth, panel ribs, optional louvre band."""
    (x0, y0), (x1, y1) = p0, p1
    along_x = abs(y1 - y0) < 1e-6
    L = abs(x1 - x0) if along_x else abs(y1 - y0)
    nx, ny = out
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    sz = lambda t: (L, t) if along_x else (t, L)  # noqa: E731
    split_box((cx, cy, 0), (*sz(0.3), h), 'wall')
    box((cx + nx * 0.18, cy + ny * 0.18, 0), (*sz(0.12), 0.7), 'plinth', bevel=0)
    split_box((cx + nx * 0.02, cy + ny * 0.02, h), (*[v + (0.4 if v > 1 else 0.2) for v in sz(0.4)], 0.35), 'coping', bevel=0.03)
    k = int(L / rib)
    for i in range(1, k):
        t = (min(x0, x1) if along_x else min(y0, y1)) + i * L / k
        p = (t, cy + ny * 0.17) if along_x else (cx + nx * 0.17, t)
        split_box((p[0], p[1], 0.7), (0.1, 0.06, h - 0.7) if along_x else (0.06, 0.1, h - 0.7), 'wall2')
    if louvre:
        z0, z1 = louvre
        for (a, b) in _segments(L, gaps):
            o = (min(x0, x1) if along_x else min(y0, y1))
            m = o + (a + b) / 2
            p = (m, cy + ny * 0.2) if along_x else (cx + nx * 0.2, m)
            split_box((p[0], p[1], z0), ((b - a), 0.08, z1 - z0) if along_x else (0.08, (b - a), z1 - z0), 'louvre')


def _segments(L, gaps):
    segs, a = [], 1.0
    for g0, g1 in sorted(gaps):
        if g0 > a:
            segs.append((a, g0))
        a = g1
    if a < L - 1.0:
        segs.append((a, L - 1.0))
    return segs


def part_wall(p0, p1, h=CUT, t=0.2, gaps=()):
    """Interior partition shown as its section (the rest is under the roof and never seen)."""
    (x0, y0), (x1, y1) = p0, p1
    along_x = abs(y1 - y0) < 1e-6
    L = abs(x1 - x0) if along_x else abs(y1 - y0)
    o = min(x0, x1) if along_x else min(y0, y1)
    for (a, b) in _segments(L + 2.0, [(g0 + 1.0, g1 + 1.0) for g0, g1 in gaps]) if gaps else [(1.0, L + 1.0)]:
        m = o + (a + b) / 2 - 1.0
        if along_x:
            box((m, y0, 0), (b - a, t, h), 'partition', bevel=0)
        else:
            box((x0, m, 0), (t, b - a, h), 'partition', bevel=0)


def flat_roof(x0, y0, x1, y1, z, parapet=1.0):
    """Roof slab with parapet (all cover)."""
    with ctx(cut='cover'):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, z), (x1 - x0 + 0.5, y1 - y0 + 0.5, 0.35), 'roof', bevel=0.03)
        for (c, s) in (((cx, y0, z), (x1 - x0 + 0.5, 0.3, parapet)), ((cx, y1, z), (x1 - x0 + 0.5, 0.3, parapet)),
                       ((x0, cy, z), (0.3, y1 - y0 + 0.5, parapet)), ((x1, cy, z), (0.3, y1 - y0 + 0.5, parapet))):
            box(c, s, 'wall2', bevel=0.02)
            box((c[0], c[1], z + parapet), (s[0] + 0.1, s[1] + 0.1, 0.12), 'coping', bevel=0)


def tilted(x0, x1, yc, d, z, tilt, mat):
    """Flat panel row (solar modules) facing -y, tilted up by tilt."""
    h = d * math.sin(tilt)
    dd = d * math.cos(tilt) / 2
    verts = [V((x0, yc - dd, z)), V((x1, yc - dd, z)), V((x1, yc + dd, z + h)), V((x0, yc + dd, z + h))]
    emit((verts, [(0, 1, 2, 3)], None), mat)


# ---------------------------------------------------------------- equipment
def quad_y(x, y, z, w, h, face, mat, **kw):
    """One upright quad in the x-z plane at y, seen from the face side (+1 / -1 in y)."""
    vs = [V((x - w / 2, y, z)), V((x + w / 2, y, z)), V((x + w / 2, y, z + h)), V((x - w / 2, y, z + h))]
    emit((vs, [(0, 1, 2, 3) if face < 0 else (3, 2, 1, 0)], None), mat, **kw)


def rack_line(x0, n, yc, face, hot=None):
    """n racks of 0.6 m from x0, centred on yc, fronts facing face (+1 / -1 in y): one cabinet body per run of the
    line, a door and a status light per rack. hot: (i0, i1) racks with the hot inlet."""
    runs = [(0, n, 'inlet')] if not hot else [(0, hot[0], 'inlet'), (hot[0], hot[1] + 1, 'inlet_hot'), (hot[1] + 1, n, 'inlet')]
    for a, b, hk in runs:
        box((x0 + (a + b) * 0.3, yc, 0.1), ((b - a) * 0.6, 1.1, 2.2), 'rack', bevel=0, heat=hk)
        for i in range(a, b):
            x = x0 + 0.3 + i * 0.6
            quad_y(x, yc + face * 0.555, 0.18, 0.52, 2.04, face, 'rackdoor', heat=hk)
            quad_y(x - 0.17, yc + face * 0.56, 1.75, 0.05, 0.25, face, 'led')


def crah(x, y, face, asset):
    """CRAH fan wall unit: cabinet, four EC fans with guards on the hall side, controls, CHW pipe stubs on top."""
    with ctx(asset=asset, heat='crah'):
        box((x, y, 0.1), (3.2, 1.2, 2.6), 'crah', bevel=0.04)
    with ctx(asset=asset):
        box((x, y - face * 0.55, 0.1), (3.24, 0.12, 0.18), 'fan', bevel=0)
        fy = y + face * 0.61
        for dx in (-0.78, 0.78):
            for z in (0.85, 1.95):
                lathe((x + dx, fy, z), [(0.55, 0.0), (0.55, 0.09)], 'fan', ax=(0, face, 0), seg=12)
                emit(g_lathe((x + dx, fy + face * 0.03, z), [(0.0, 0.0), (0.5, 0.0)], (0, face, 0), 12), 'fan')
        box((x + 1.72, y, 0.1), (0.24, 0.9, 1.9), 'fan', bevel=0)                    # controls
        for dx, z1 in ((-0.9, 3.25), (-0.5, 3.65)):
            cyl((x + dx, y - face * 0.2, 2.7), (x + dx, y - face * 0.2, z1), 0.09, 'pipe_chw', seg=8, caps=False)
        box((x - 0.7, y - face * 0.2, 2.7), (0.6, 0.3, 0.25), 'pipe_chw', bevel=0)


def cabinet(c, s, mat='ups', door=True, face=(0, -1)):
    box(c, s, mat, bevel=0.02)
    if door:
        fx, fy = face
        x, y, z = c
        box((x + fx * (s[0] / 2 + 0.01), y + fy * (s[1] / 2 + 0.01), z + 0.1), (s[0] * 0.9 if fx == 0 else 0.02, 0.02 if fx == 0 else s[1] * 0.9, s[2] - 0.2), 'upsdark' if mat != 'upsdark' else 'steel', bevel=0)


def hall(id_, x0, y0, h):
    u = f'h{h}'
    with ctx(unit=u):
        with ctx(asset=id_):
            box((x0 + HW / 2, y0 + HD / 2, 0), (HW - 0.3, HD - 0.3, 0.1), 'floor', bevel=0)
            # four rack rows: two lines of 43 racks back to back over a contained hot aisle
            for r in range(4):
                yc = y0 + 4 + r * 4.6
                xs = x0 + 5.1
                for side, face in ((-1, -1), (1, 1)):
                    line = r * 2 + (0 if side < 0 else 1)          # A..H from the y0 side
                    rack_line(xs, 43, yc + side * 1.15, face, (13, 21) if (id_ == 'HALL-2' and line == 4) else None)
                    box((xs + 12.9, yc + side * 2.0, 0.1), (25.8, 0.62, 0.012), 'tile', bevel=0)   # cold aisle tiles
                with ctx(heat='hot'):
                    # containment ceiling over the hot aisle and end doors
                    box((xs + 12.9, yc, 2.3), (25.9, 1.3, 0.06), 'contain', bevel=0)
                    for xe in (xs - 0.05, xs + 25.85):
                        box((xe, yc, 0.1), (0.06, 1.2, 2.2), 'glass', bevel=0)
                        box((xe, yc, 2.3), (0.12, 1.3, 0.08), 'frame', bevel=0)
                for k in range(9):
                    box((xs + k * 3.225, yc, 2.36), (0.06, 1.3, 0.05), 'frame', bevel=0)
                # cable trays over both lines: ladder tray (power) and fibre runner (yellow)
                for side in (-1, 1):
                    box((xs + 12.9, yc + side * 1.0, 2.62), (25.8, 0.32, 0.07), 'tray', bevel=0)
                    box((xs + 12.9, yc + side * 1.45, 2.85), (25.8, 0.14, 0.08), 'fibre', bevel=0)
                for k in range(6):
                    for side in (-1, 1):
                        cyl((xs + 1 + k * 4.8, yc + side * 1.0, 2.66), (xs + 1 + k * 4.8, yc + side * 1.0, 3.6), 0.02, 'steel', seg=4, caps=False)
        for k in range(10):
            side = 0 if k < 5 else 1
            x = x0 + 4 + (k % 5) * 7
            y = y0 + 1.0 if side == 0 else y0 + HD - 1.0
            crah(x, y, 1 if side == 0 else -1, f'CRAH-H{h}-{two(k + 1)}')
        with ctx(asset=f'RPP-H{h}'):
            for k in range(2):
                cabinet((x0 + 1.3, y0 + 8 + k * 6, 0.1), (0.8, 1.6, 2.0), 'ups', face=(1, 0))
                box((x0 + 1.72, y0 + 8 + k * 6 + 0.4, 1.3), (0.02, 0.3, 0.2), 'led', bevel=0)
        # chilled water headers along both CRAH walls (supply blue, return lighter), drops to every unit
        for side in (0, 1):
            yy = y0 + 0.35 if side == 0 else y0 + HD - 0.35
            off = 1 if side == 0 else -1
            pipe([(x0 + 0.8, yy, 3.25), (x0 + 34.5, yy, 3.25)], 0.13, 'pipe_chw', seg=10, flow='chw', asset=None)
            pipe([(x0 + 0.8, yy + off * 0.4, 3.65), (x0 + 34.5, yy + off * 0.4, 3.65)], 0.13, 'pipe_chw', seg=10, flow='chwr', asset=None)
            for k in range(5):
                x = x0 + 4 + k * 7
                pipe([(x - 0.9, yy + off * 0.65, 3.25), (x - 0.9, yy, 3.25)], 0.07, 'pipe_chw', seg=8, bend=0)
        # risers at the west end join the headers of both walls
        pipe([(x0 + 0.8, y0 + 0.35, 3.25), (x0 + 0.8, y0 + HD - 0.35, 3.25)], 0.13, 'pipe_chw', seg=10, flow='chw', bend=0.4)
        pipe([(x0 + 1.2, y0 + 0.75, 3.65), (x0 + 1.2, y0 + HD - 0.75, 3.65)], 0.13, 'pipe_chw', seg=10, flow='chwr', bend=0.4)
        # hall walls (section) with doors to the corridor
        part_wall((x0, y0), (x0 + HW, y0), t=0.25, gaps=[(1.0, 3.0)])
        part_wall((x0, y0 + HD), (x0 + HW, y0 + HD), t=0.25, gaps=[(HW - 3.0, HW - 1.0)])
        part_wall((x0, y0), (x0, y0 + HD), t=0.25, gaps=[(9.6, 12.4)])
        part_wall((x0 + HW, y0), (x0 + HW, y0 + HD), t=0.25)


def ups_unit(asset, x, yb):
    """UPS room (cabinet line-up) and battery room (three racks of VRLA blocks) for one UPS."""
    with ctx(asset=asset, unit='ups'):
        with ctx(heat='ups'):
            for i in range(8):
                c = (x - 2.1 + i * 0.6 + 0.3, yb + 2.5, 0.1)
                cabinet(c, (0.58, 1.0, 2.1), 'ups' if i not in (0, 7) else 'upsdark', face=(0, -1))
            box((x - 0.45, yb + 1.99, 1.45), (0.4, 0.02, 0.28), 'led', bevel=0, heat=None)
        with ctx(heat='batt'):
            for r in range(3):
                y = yb + 6.6 + r * 1.45
                box((x, y, 0.1), (4.6, 0.8, 0.08), 'battrack', bevel=0)
                for z in (0.55, 1.0, 1.45):
                    box((x, y, z), (4.6, 0.8, 0.05), 'battrack', bevel=0)
                for sx in (-2.28, 0, 2.28):
                    for sy in (-0.38, 0.38):
                        box((x + sx, y + sy, 0.1), (0.05, 0.05, 1.45), 'battrack', bevel=0)
                for tz in (0.18, 0.6, 1.05):
                    for i in range(11):
                        box((x - 2.05 + i * 0.41, y, tz), (0.34, 0.62, 0.34), 'battery', bevel=0)
        # DC cable tray from the battery room to the UPS
        box((x + 2.6, yb + 5.0, 2.4), (0.35, 6.0, 0.08), 'tray', bevel=0)


def ups_annex():
    with ctx(unit='ups', asset=None):
        box(((AX0 + AX1) / 2, (AY0 + AY1) / 2, 0), (AX1 - AX0, AY1 - AY0, 0.1), 'floor', bevel=0)
        ext_wall((AX0, AY0), (AX1, AY0), AH, (0, -1))
        ext_wall((AX0, AY1), (AX1, AY1), AH, (0, 1))
        ext_wall((AX1, AY0), (AX1, AY1), AH, (1, 0), louvre=(3.6, 4.8))
        ext_wall((AX0, AY0), (AX0, AY1), AH, (-1, 0))
        flat_roof(AX0, AY0, AX1, AY1, AH, 0.8)
        with ctx(cut='cover'):
            for k in range(4):
                y = AY0 + 8 + k * 11
                box((AX0 + 3.5, y, AH + 0.35), (1.6, 1.6, 0.9), 'steel', bevel=0.05)        # battery room extract fans
                lathe((AX0 + 3.5, y, AH + 1.25), [(0.6, 0.0), (0.6, 0.25), (0.0, 0.35)], 'steel', seg=16, cap0=True)
                box((AX1 - 3.5, y - 4, AH + 0.35), (2.4, 1.4, 1.1), 'wall2', bevel=0.05)
        # A side and B side are separate rooms (2N): wall on x = 49.5; bays of 11 m for each hall pair
        xm = (UPS[0][1] + UPS[1][1]) / 2
        part_wall((xm, AY0), (xm, AY0 + 44), t=0.3)
        for j in range(1, 5):
            part_wall((AX0, AY0 + j * 11.0), (AX1, AY0 + j * 11.0), t=0.25, gaps=[(1.0, 2.6), (AX1 - AX0 - 2.6, AX1 - AX0 - 1.0)])
        for j in range(4):
            part_wall((AX0, AY0 + j * 11.0 + 5.0), (AX1, AY0 + j * 11.0 + 5.0), t=0.25, gaps=[(2.6, 4.0), (AX1 - AX0 - 4.0, AX1 - AX0 - 2.6)])
        # north strip: LV switchboards feeding the UPS input
        for i in range(12):
            cabinet((AX0 + 1.5 + i * 0.95 + (0.6 if i >= 6 else 0), AY0 + 46.0, 0.1), (0.9, 0.9, 2.2), 'ups', face=(0, -1))
    for asset, x, yb in UPS:
        ups_unit(asset, x, yb)


def chiller(asset, xc, yc):
    """Water-cooled centrifugal chiller: evaporator and condenser shells, compressor and motor, VFD and panel."""
    with ctx(asset=asset, unit='chw'):
        box((xc, yc, 0), (6.6, 3.2, 0.2), 'concrete', bevel=0.04)
        box((xc, yc, 0.2), (6.0, 2.7, 0.18), 'dark', bevel=0.02)
        for sx in (-2.2, 2.2):
            for sy in (-0.7, 0.7):
                box((xc + sx, yc + sy, 0.38), (0.4, 1.0, 0.5), 'dark', bevel=0.02)
        prof = lambda r, L: [(0.0, -0.32), (r * 0.7, -0.3), (r * 0.98, -0.12), (r, 0.0), (r, L), (r * 0.98, L + 0.12), (r * 0.7, L + 0.3), (0.0, L + 0.32)]  # noqa: E731
        lathe((xc - 2.7, yc - 0.7, 1.05), prof(0.62, 5.4), 'chill', ax=(1, 0, 0), seg=28, heat='chw')
        lathe((xc - 2.7, yc + 0.72, 1.12), prof(0.56, 5.4), 'chill', ax=(1, 0, 0), seg=28, heat='cond')
        for x in (xc - 2.72, xc + 2.72):
            for (y, r, z) in ((yc - 0.7, 0.66, 1.05), (yc + 0.72, 0.6, 1.12)):
                lathe((x, y, z), [(r + 0.05, -0.05), (r + 0.05, 0.05)], 'dark', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        # compressor: motor along x, volute, suction and discharge elbows
        lathe((xc - 1.9, yc, 2.25), [(0.2, -0.1), (0.42, 0.0), (0.44, 0.1), (0.44, 1.5), (0.4, 1.6), (0.15, 1.7)], 'blue', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
        for k in range(6):
            lathe((xc - 1.9, yc, 2.25), [(0.47, 0.2 + k * 0.22), (0.47, 0.26 + k * 0.22)], 'blue', ax=(1, 0, 0), seg=24)
        lathe((xc - 0.2, yc, 2.25), [(0.3, 0.0), (0.72, 0.1), (0.78, 0.35), (0.72, 0.62), (0.3, 0.72)], 'chill', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        pipe([(xc + 0.5, yc, 2.25), (xc + 1.3, yc, 2.25), (xc + 1.3, yc - 0.7, 1.6)], 0.28, 'chill', seg=16, bend=0.5)
        pipe([(xc - 0.1, yc + 0.6, 2.4), (xc - 0.1, yc + 0.72, 1.6)], 0.22, 'chill', seg=16, bend=0.3)
        box((xc - 1.2, yc, 1.75), (2.6, 0.5, 0.2), 'dark', bevel=0.02)
        box((xc + 2.0, yc + 1.55, 0.2), (1.6, 0.5, 1.9), 'upsdark', bevel=0.03)       # VFD
        box((xc - 2.0, yc + 1.5, 0.2), (0.8, 0.4, 1.5), 'white', bevel=0.03)          # control panel
        box((xc - 2.0, yc + 1.71, 1.0), (0.4, 0.02, 0.25), 'glass', bevel=0)
    with ctx(asset='CHP-01', unit='chw'):
        # evaporator (chilled water) nozzles at +x to the headers, condenser at -x to the CW headers
        pipe([(xc + 2.8, yc - 0.95, 0.95), (-61.0, yc - 0.95, 0.95), (-61.0, yc - 0.95, 3.6)], 0.2, 'pipe_chw', seg=12, bend=0.5, flow='chw')
        pipe([(xc + 2.8, yc - 0.45, 1.25), (-60.0, yc - 0.45, 1.25), (-60.0, yc - 0.45, 3.6)], 0.2, 'pipe_chw', seg=12, bend=0.5, flow='chwr')
        pipe([(xc - 2.8, yc + 0.45, 1.0), (-71.0, yc + 0.45, 1.0), (-71.0, yc + 0.45, 3.0)], 0.2, 'pipe_cw', seg=12, bend=0.5, flow='water')
        pipe([(xc - 2.8, yc + 0.98, 1.3), (-72.0, yc + 0.98, 1.3), (-72.0, yc + 0.98, 3.0)], 0.2, 'pipe_cw', seg=12, bend=0.5, flow='cwr')
        for x in (-61.0, -60.0, -71.0, -72.0):
            cyl((x + 0.35, yc - 0.6, 0), (x + 0.35, yc - 0.6, 3.2), 0.06, 'struct', seg=6)


def pump_inline(at, asset):
    """Vertical in-line pump: casing on the pipe, motor on top."""
    x, y, z = at
    with ctx(asset=asset, unit='chw'):
        box((x, y, 0), (1.3, 1.3, 0.2), 'concrete', bevel=0.03)
        lathe((x, y, 0.2), [(0.3, 0.0), (0.3, 0.15), (0.45, 0.2), (0.48, 0.55), (0.3, 0.7), (0.22, 1.0), (0.32, 1.05), (0.32, 1.15)], 'blue', seg=20, cap1=True)
        cyl((x - 0.75, y, 0.55), (x + 0.75, y, 0.55), 0.17, 'blue', seg=14)
        for sx in (-0.75, 0.75):
            lathe((sx + x, y, 0.55), [(0.27, -0.04), (0.27, 0.04)], 'steel', ax=(1, 0, 0), seg=14, cap0=True, cap1=True)
        lathe((x, y, 1.15), [(0.28, 0.0), (0.34, 0.05), (0.36, 0.2), (0.36, 0.95), (0.3, 1.05), (0.12, 1.15)], 'blue', seg=20, cap1=True)
        for k in range(5):
            lathe((x, y, 1.35 + k * 0.14), [(0.39, 0), (0.39, 0.05)], 'blue', seg=20)


def plant_room():
    with ctx(unit='chw', asset=None):
        box(((PX0 + PX1) / 2, (PY0 + PY1) / 2, 0), (PX1 - PX0, PY1 - PY0, 0.1), 'floor', bevel=0)
        ext_wall((PX0, PY0), (PX1, PY0), PH, (0, -1), louvre=(5.4, 6.8))
        ext_wall((PX0, PY1), (PX1, PY1), PH, (0, 1), louvre=(5.4, 6.8))
        ext_wall((PX0, PY0), (PX0, PY1), PH, (-1, 0), louvre=(5.4, 6.8), gaps=[(25.0, 29.0)])
        ext_wall((PX1, PY0), (PX1, PY1), PH, (1, 0), louvre=(5.4, 6.8), gaps=[(25.0, 29.0)])
        flat_roof(PX0, PY0, PX1, PY1, PH, 0.8)
        with ctx(cut='cover'):
            for k in range(5):
                y = PY0 + 6 + k * 10
                box((PX0 + 6, y, PH + 0.35), (2.6, 2.6, 0.8), 'steel', bevel=0.05)
                lathe((PX0 + 6, y, PH + 1.15), [(0.9, 0.0), (0.9, 0.5), (0.0, 0.6)], 'steel', seg=20)
        # overhead crane rail for chiller service
        for x in (-69.5, -62.5):
            box((x, (PY0 + PY1) / 2, PH - 1.4), (0.3, PY1 - PY0 - 1, 0.5), 'struct', bevel=0, cut='cover')
    for asset, x, y in CH:
        chiller(asset, x, y)
    with ctx(asset='CHP-01', unit='chw'):
        # headers: CHW supply x -61, CHW return (pump discharge) x -60, CW supply x -71, CW return x -72
        pipe([(-61.0, -24.0, 3.6), (-61.0, 22.0, 3.6)], 0.34, 'pipe_chw', seg=16, flow='chw', bend=0)
        pipe([(-60.0, -24.0, 3.6), (-60.0, 22.0, 3.6)], 0.34, 'pipe_chw', seg=16, flow='chwr', bend=0)
        pipe([(-71.0, -24.0, 3.0), (-71.0, 22.0, 3.0)], 0.34, 'pipe_cw', seg=16, flow='water', bend=0)
        pipe([(-72.0, -24.0, 3.0), (-72.0, 22.0, 3.0)], 0.34, 'pipe_cw', seg=16, flow='cwr', bend=0)
        for (x, z) in ((-61.0, 3.6), (-60.0, 3.6), (-71.0, 3.0), (-72.0, 3.0)):
            for y in (-24.0, 22.0):
                lathe((x, y, z), [(0.0, -0.05), (0.4, -0.05), (0.4, 0.05), (0.0, 0.05)], 'dark', ax=(0, 1, 0), seg=16)
        # chilled water pumps (4, N+1) between the return main and the return header
        pipe([(-56.0, -7.5, 0.55), (-56.0, 6.0, 0.55)], 0.3, 'pipe_chw', seg=14, flow='chwr', bend=0)
        for k in range(4):
            y = -6 + k * 3.4
            pump_inline((-57.0, y, 0), 'CHP-01')
            pipe([(-56.0, y, 0.55), (-56.25, y, 0.55)], 0.17, 'pipe_chw', seg=12, bend=0)
            pipe([(-57.8, y, 0.55), (-58.6, y, 0.55), (-58.6, y, 3.6), (-60.0, y, 3.6)], 0.17, 'pipe_chw', seg=12, bend=0.4, flow='chwr')
        # mains to the data hall building over the pipe bridge
        pipe([(-61.0, -1.0, 3.6), (-61.0, -1.0, 5.8), (-40.5, -1.0, 5.8)], 0.36, 'pipe_chw', seg=16, bend=0.8, flow='chw')
        pipe([(-40.5, 1.0, 5.8), (-56.0, 1.0, 5.8), (-56.0, 1.0, 0.55), (-56.0, 6.0, 0.55)], 0.36, 'pipe_chw', seg=16, bend=0.8, flow='chwr')
        # condenser water to and from the towers
        pipe([(-79.6, -1.5, 0.9), (-71.0, -1.5, 0.9), (-71.0, -1.5, 3.0)], 0.38, 'pipe_cw', seg=16, bend=0.8, flow='water')
        pipe([(-72.0, 1.5, 3.0), (-79.0, 1.5, 3.0), (-79.0, 1.5, 7.0), (-80.6, 1.5, 7.0)], 0.38, 'pipe_cw', seg=16, bend=0.8, flow='cwr')
        pipe([(-80.6, -25.0, 7.0), (-80.6, 24.0, 7.0)], 0.3, 'pipe_cw', seg=14, flow='cwr', bend=0)
        # pipe bridge over the service road
        for x in (-51.5, -47.0, -42.5):
            for y in (-2.2, 2.2):
                box((x, y, 0), (0.35, 0.35, 5.4), 'struct', bevel=0)
            beam((x, -2.4, 5.35), (x, 2.4, 5.35), 0.3, 'struct')
        for y in (-2.2, 2.2):
            beam((-52.8, y, 5.35), (-40.2, y, 5.35), 0.25, 'struct')


def cooling_towers():
    with ctx(unit='chw'):
        with ctx(asset=None):
            box((-84.0, -0.65, 0), (10.0, 53.8, 0.9), 'concrete', bevel=0.06)          # basin
            emit(g_box((-84.0, -0.65, 0.88), (9.4, 53.2, 0.04), 0), 'water')
            # stair to the fan deck along the south end
            for y in (-27.0, -28.2):
                beam((-89.0, y, 0.0), (-81.0, y, 7.0), 0.16, 'struct')
                beam((-81.0, y, 7.0), (-79.6, y, 7.0), 0.16, 'struct')
                for x in (-81.0, -79.6):
                    box((x, y, 0), (0.14, 0.14, 8.1), 'struct', bevel=0)
                beam((-89.0, y, 1.05), (-81.0, y, 8.05), 0.06, 'yellow')
            for k in range(14):
                t = (k + 0.5) / 14
                box((-89.0 + 8.0 * t, -27.6, 7.0 * t - 0.05), (0.32, 1.1, 0.05), 'struct', bevel=0)
            box((-80.3, -27.6, 6.95), (1.6, 1.3, 0.08), 'struct', bevel=0)
        for asset, x, y in CT:
            with ctx(asset=asset):
                with ctx(heat='ct'):
                    box((x, y, 0.9), (8.2, 8.5, 6.1), 'ct', bevel=0.05)
                for sx in (-1, 1):
                    for k in range(7):
                        box((x + sx * 4.12, y, 1.2 + k * 0.42), (0.1, 7.6, 0.2), 'louvre', bevel=0)
                    for dy in (-4.1, 4.1):
                        box((x + sx * 4.12, y + dy, 0.9), (0.18, 0.3, 6.1), 'ct', bevel=0)
                box((x, y, 7.0), (8.4, 8.6, 0.3), 'ct', bevel=0.04)                        # fan deck
                lathe((x, y, 7.3), [(3.3, 0.0), (3.3, 0.3), (3.05, 0.7), (3.1, 2.1), (3.4, 2.8)], 'ct', seg=40)
                lathe((x, y, 7.3), [(3.42, 2.75), (3.42, 2.85)], 'struct', seg=40)
                box((x + 2.6, y + 2.8, 7.3), (1.0, 0.8, 0.8), 'blue', bevel=0.04)      # fan motor
                with ctx(spin='y:2.0', origin=(x, y, 8.6), name=f'{asset}.fan'):
                    cyl((x, y, 8.4), (x, y, 8.85), 0.45, 'dark', seg=16)
                    for b in range(7):
                        emit(_fanblade((x, y, 8.6), b * 2 * math.pi / 7, 0.45, 2.95, 0.6), 'steel')
                for dy in (-4.25, 4.25):
                    box((x, y + dy, 7.3), (8.4, 0.05, 1.05), 'yellow', bevel=0)
                for dx in (-4.2, 4.2):
                    box((x + dx, y, 7.3), (0.05, 8.6, 1.05), 'yellow', bevel=0)


def _fanblade(c, t, r0, r1, w):
    verts = []
    for i, r in enumerate((r0, r1)):
        tw = 0.45 - 0.2 * i
        d = V((math.cos(t), math.sin(t), 0))
        tn = V((-math.sin(t), math.cos(t), 0))
        a = tn * math.cos(tw) * (w / 2) + V((0, 0, 1)) * math.sin(tw) * (w / 2)
        p = V(c) + d * r
        verts += [p - a, p + a]
    return verts, [(0, 1, 3, 2), (2, 3, 1, 0)], None


def dg_set(asset, x, yc):
    """Containerised 3 MVA DG set: plinth, acoustic enclosure, radiator end, roof silencer and stack, day tank."""
    with ctx(asset=asset, unit='dg'):
        box((x, yc, 0), (3.6, 11.4, 0.3), 'concrete', bevel=0.04)
        with ctx(heat='dg'):
            box((x, yc, 0.3), (2.9, 10.2, 3.1), 'dg', bevel=0.05)
        box((x, yc, 3.38), (3.0, 10.3, 0.1), 'dg', bevel=0.02)
        box((x, yc, 0.3), (2.94, 10.24, 0.35), 'dgband', bevel=0)
        for sx in (-1, 1):
            for k in range(7):
                box((x + sx * 1.47, yc - 4.6 + k * 1.53, 0.7), (0.04, 0.12, 2.55), 'dg', bevel=0)
            box((x + sx * 1.48, yc - 2.6, 1.1), (0.05, 2.0, 1.6), 'louvre', bevel=0)
            for dy in (0.4, 2.2):
                box((x + sx * 1.48, yc + dy, 0.75), (0.03, 1.0, 2.1), 'dgband', bevel=0)
        box((x, yc + 5.12, 0.7), (2.5, 0.06, 2.4), 'louvre', bevel=0)                  # radiator air outlet
        box((x, yc - 5.12, 0.9), (1.6, 0.06, 1.6), 'louvre', bevel=0)
        # roof silencer and exhaust stack
        for dy in (-2.4, 0.8):
            box((x, yc + dy, 3.48), (0.9, 0.25, 0.35), 'struct', bevel=0)
        lathe((x, yc - 3.0, 4.25), [(0.0, -0.1), (0.5, 0.0), (0.52, 0.1), (0.52, 4.2), (0.5, 4.3), (0.0, 4.4)], 'steel', ax=(0, 1, 0), seg=18)
        pipe([(x, yc + 1.4, 4.25), (x, yc + 1.9, 4.25), (x, yc + 1.9, 7.2)], 0.2, 'steel', seg=12, bend=0.35)
        lathe((x, yc + 1.9, 7.2), [(0.24, 0.0), (0.3, 0.25)], 'dark', seg=12)
        # day tank at the back end
        box((x, yc - 6.2, 0.3), (1.6, 1.0, 1.3), 'white', bevel=0.05)


def dg_yard():
    with ctx(unit='dg', asset=None):
        emit(g_box((-2.0, 41.5, 0), (96.0, 14.0, 0.1), 0), 'concrete2')
    for asset, x, y in DG:
        dg_set(asset, x, y)
    with ctx(asset='FUEL-01', unit='dg'):
        # fuel line from the transfer pumps behind the sets, with a branch to every day tank
        pipe([(46.5, 43.0, 0.5), (46.5, 34.6, 0.5), (-46.0, 34.6, 0.5)], 0.11, 'pipe_oil', seg=10, bend=0.6, flow='oil')
        for asset, x, y in DG:
            pipe([(x + 0.4, 34.6, 0.5), (x + 0.4, 34.6, 0.9), (x + 0.4, y - 6.7, 0.9)], 0.05, 'pipe_oil', seg=6, bend=0.15)
        for k in range(0, 92, 4):
            box((-45.0 + k, 34.6, 0), (0.3, 0.4, 0.42), 'struct', bevel=0)
        # bunded tank farm
        emit(g_box((55.5, 42.5, 0), (14.5, 14.5, 0.08), 0), 'concrete2')
        for (c, s) in (((55.5, 35.25, 0), (14.5, 0.3, 1.2)), ((55.5, 49.75, 0), (14.5, 0.3, 1.2)), ((48.25, 42.5, 0), (0.3, 14.5, 1.2)), ((62.75, 42.5, 0), (0.3, 14.5, 1.2))):
            box(c, s, 'concrete', bevel=0.03)
        with ctx(heat='fuel'):
            for (x, y) in TANKS:
                lathe((x, y, 0.08), [(2.6, 0.0), (2.6, 5.4), (2.5, 5.55), (0.4, 6.1), (0.0, 6.15)], 'white', seg=36, cap1=True)
                for z in (1.8, 3.6):
                    lathe((x, y, 0.08 + z), [(2.63, 0.0), (2.63, 0.08)], 'steel', seg=36)
        for (x, y) in TANKS:
            for dx in (-0.25, 0.25):
                box((x + dx, y - 2.66, 0.1), (0.05, 0.05, 6.0), 'yellow', bevel=0)
            cyl((x + 0.8, y + 0.5, 6.0), (x + 0.8, y + 0.5, 6.6), 0.08, 'steel', seg=8)
            pipe([(x - 2.2, y - 1.3, 0.5), (46.5, y - 1.3, 0.5)], 0.08, 'pipe_oil', seg=8, bend=0)
        # transfer pump skid
        box((45.6, 43.0, 0), (1.6, 3.2, 0.2), 'concrete', bevel=0.03)
        for dy in (-0.7, 0.7):
            cyl((45.2, 43.0 + dy, 0.5), (46.0, 43.0 + dy, 0.5), 0.2, 'blue', seg=14)
            box((45.9, 43.0 + dy, 0.2), (0.4, 0.4, 0.35), 'steel', bevel=0.02)


def transformer(asset, x, y):
    """110/22 kV 40 MVA transformer: tank, radiator banks, conservator, HV and LV bushings, cable box."""
    with ctx(asset=asset, unit='sub'):
        emit(g_box((x, y, 0), (10.0, 8.0, 0.1), 0), 'gravel')
        box((x, y, 0.1), (6.4, 4.0, 0.5), 'concrete', bevel=0.04)
        with ctx(heat='tx'):
            box((x, y, 0.6), (4.8, 2.8, 3.4), 'xfmr', bevel=0.08)
            box((x, y, 4.0), (5.0, 3.0, 0.2), 'xfmr', bevel=0.04)
            for sy in (-1, 1):
                for k in range(10):
                    box((x - 2.1 + k * 0.47, y + sy * 2.0, 0.9), (0.08, 1.1, 2.7), 'xfmr', bevel=0)
                box((x, y + sy * 2.0, 3.55), (4.8, 1.1, 0.12), 'xfmr', bevel=0)
                box((x, y + sy * 2.0, 0.75), (4.8, 1.1, 0.12), 'xfmr', bevel=0)
        cyl((x - 2.0, y + 1.0, 5.1), (x + 1.2, y + 1.0, 5.1), 0.42, 'xfmr', seg=18)
        for dx in (-1.6, 0.8):
            box((x + dx, y + 1.0, 4.2), (0.12, 0.12, 0.6), 'struct', bevel=0)
        for k in range(3):
            lathe((x - 1.2 + k * 1.2, y - 0.6, 4.2), [(0.16, 0)] + [(0.27 if j % 2 else 0.18, 0.12 + j * 0.15) for j in range(14)] + [(0.08, 2.3)], 'porcelain', seg=10)
            lathe((x + 2.0, y - 0.8 + k * 0.8, 4.2), [(0.09, 0), (0.14, 0.12), (0.1, 0.24), (0.14, 0.36), (0.06, 0.6)], 'porcelain', seg=8)
        box((x + 2.9, y, 1.0), (0.6, 2.4, 2.4), 'xfmr', bevel=0.04)                        # LV cable box
        box((x - 2.6, y - 1.6, 0.6), (0.5, 0.4, 0.9), 'white', bevel=0.02)                 # marshalling box
        # fire wall behind
        box((x, y + 4.4, 0), (8.0, 0.4, 6.0), 'concrete2', bevel=0.04)


def lattice_post(at, h):
    x, y = at
    for dx in (-0.4, 0.4):
        for dy in (-0.4, 0.4):
            beam((x + dx, y + dy, 0), (x + dx * 0.6, y + dy * 0.6, h), 0.12, 'steel')
    z = 0.0
    while z < h - 1:
        beam((x - 0.38, y - 0.38, z), (x + 0.36, y - 0.36, z + 1.2), 0.06, 'steel')
        beam((x - 0.38, y + 0.38, z), (x + 0.36, y + 0.36, z + 1.2), 0.06, 'steel')
        z += 1.2


def incomer(asset, x, y):
    """110 kV incoming bay: line gantry, lightning arresters, isolator, SF6 breaker, CTs, conductors to the TX."""
    with ctx(asset=asset, unit='sub'):
        emit(g_box((x, y, 0), (16.0, 12.0, 0.12), 0), 'gravel')
        for yy in (y - 4.5, y + 4.0):
            for xx in (x - 3.5, x + 3.5):
                lattice_post((xx, yy), 10.0 if yy < y else 8.0)
            beam((x - 3.5, yy, 10.0 if yy < y else 8.0), (x + 3.5, yy, 10.0 if yy < y else 8.0), 0.45, 'steel')
        for k, o in enumerate((-2.0, 0.0, 2.0)):
            xx = x + o
            for (yy, hh, top) in ((y - 2.2, 2.4, 1.5), (y + 0.2, 2.6, 2.0), (y + 2.4, 2.2, 1.6)):
                box((xx, yy, 0.12), (0.4, 0.4, hh), 'steel', bevel=0.02)
                lathe((xx, yy, hh + 0.12), [(0.14, 0)] + [(0.25 if j % 2 else 0.16, 0.1 + j * 0.12) for j in range(int(top / 0.12) - 1)] + [(0.1, top)], 'porcelain', seg=10)
            box((xx, y + 0.2, 2.7), (0.7, 0.5, 0.6), 'steel', bevel=0.04)                 # breaker head
            box((xx, y - 1.0, 0.12), (0.3, 0.3, 3.2), 'steel', bevel=0)                   # isolator post
            lathe((xx, y - 1.0, 3.3), [(0.12, 0)] + [(0.2 if j % 2 else 0.13, 0.1 + j * 0.12) for j in range(9)] + [(0.08, 1.2)], 'porcelain', seg=8)
            # conductors: line from off site to the gantry, down the bay, to the transformer bushings
            f = 'power' if k == 1 else None
            pipe([(xx, y - 14.0, 12.0), (xx, y - 4.5, 9.8)], 0.05, 'dark', seg=6, bend=0, flow=f)
            pipe([(xx, y - 4.5, 9.8), (xx, y - 2.2, 4.0), (xx, y + 0.2, 4.4), (xx, y + 2.4, 4.0), (xx, y + 4.0, 7.8), (x - 1.2 + k * 1.2, y + 13.4, 6.5)], 0.05, 'dark', seg=6, bend=0.3, flow=f)
        # fence
        for (p0, p1) in (((x - 8, y - 6), (x + 8, y - 6)), ((x + 8, y - 6), (x + 8, y + 6)), ((x - 8, y - 6), (x - 8, y + 6))):
            box(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0), (max(0.05, abs(p1[0] - p0[0])), max(0.05, abs(p1[1] - p0[1])), 2.2), 'struct', bevel=0)
    # off-site line tower
    with ctx(unit='site', asset=None):
        lattice_post((x, y - 14.0), 13.0)
        beam((x - 3, y - 14.0, 12.2), (x + 3, y - 14.0, 12.2), 0.3, 'steel')


# ---------------------------------------------------------------- the data hall building
def building():
    with ctx(unit='bldg', asset=None):
        # corridors and loading
        box(((BX0 + BX1) / 2, (BY0 + BY1) / 2, 0), (BX1 - BX0, BY1 - BY0, 0.08), 'tile', bevel=0)
        ext_wall((BX0, BY0), (BX1, BY0), BH, (0, -1), louvre=(BH - 2.6, BH - 1.3), gaps=[(60.0, 76.0)])
        ext_wall((BX0, BY1), (BX1, BY1), BH, (0, 1), louvre=(BH - 2.6, BH - 1.3))
        ext_wall((BX0, BY0), (BX0, BY1), BH, (-1, 0), louvre=(BH - 2.6, BH - 1.3), gaps=[(22.0, 30.0)])
        ext_wall((BX1, BY0), (BX1, BY1), BH, (1, 0), louvre=(BH - 2.6, BH - 1.3), gaps=[(22.0, 30.0)])
        flat_roof(BX0, BY0, BX1, BY1, BH, 1.1)
        # roof: solar rows over each hall, walkways, air handling units, hatches
        with ctx(cut='cover'):
            for (_, x0, y0) in HALLS:
                for r in range(5):
                    yc = y0 + 3.2 + r * 3.9
                    tilted(x0 + 2.5, x0 + HW - 2.5, yc, 2.3, BH + 0.75, math.radians(12), 'pv')
                    box((x0 + HW / 2, yc + 0.95, BH + 0.35), (HW - 5, 0.08, 0.85), 'frame', bevel=0)
            box((0, -1.0, BH + 0.35), (78, 1.2, 0.05), 'paving', bevel=0)                 # roof walkway
            for x in (-30, -10, 10, 30):
                box((x, 0.6, BH + 0.35), (5.0, 2.2, 1.7), 'wall2', bevel=0.06)               # make-up air units
                box((x - 1.6, 0.6, BH + 2.05), (1.2, 1.2, 0.3), 'steel', bevel=0.03)
                box((x + 1.2, -0.52, BH + 0.65), (2.0, 0.05, 0.9), 'louvre', bevel=0)
            for (x, y) in ((-38, -24.8), (38, 24.8)):
                box((x, y, BH + 0.35), (1.4, 1.4, 0.8), 'steel', bevel=0.04)
        # entrance lobby and canopy (south side, towards the office road)
        box((30.0, BY0 - 1.8, 0), (12.0, 3.6, 0.15), 'paving', bevel=0)
        box((30.0, BY0 - 1.6, 0.15), (11.0, 3.2, 4.4), 'glass', bevel=0.03)
        box((30.0, BY0 - 2.0, 4.55), (14.0, 4.6, 0.35), 'coping', bevel=0.04)
        for dx in (-5.4, 5.4):
            box((30.0 + dx, BY0 - 3.4, 0), (0.25, 0.25, 4.55), 'steel', bevel=0)
        # loading dock on the west side
        box((BX0 - 1.0, 0, 0), (2.0, 8.0, 1.1), 'concrete', bevel=0.03)
        box((BX0 - 2.2, 0, 4.6), (4.4, 10.0, 0.25), 'coping', bevel=0.03, cut='cover')
        # corridor section walls: the service ring round the halls
        part_wall((-2.0, -24.0), (-2.0, 24.0), t=0.2, gaps=[(22.0, 26.0)])
        part_wall((2.0, -24.0), (2.0, 24.0), t=0.2, gaps=[(22.0, 26.0)])
    for (id_, x0, y0), h in zip(HALLS, (1, 2, 3, 4)):
        hall(id_, x0, y0, h)
    # chilled water mains along the central corridor, branches into every hall's riser
    with ctx(unit='bldg', asset=None):
        pipe([(-40.5, -1.0, 5.8), (37.0, -1.0, 5.8)], 0.3, 'pipe_chw', seg=14, flow='chw', bend=0)
        pipe([(37.0, 1.0, 5.8), (-40.5, 1.0, 5.8)], 0.3, 'pipe_chw', seg=14, flow='chwr', bend=0)
        for (_, x0, y0) in HALLS:
            near = y0 + (0.35 if y0 > 0 else HD - 0.35)
            s = 1 if y0 > 0 else -1
            pipe([(x0 + 0.8, -1.0, 5.8), (x0 + 0.8, near, 5.8), (x0 + 0.8, near, 3.25)], 0.16, 'pipe_chw', seg=12, bend=0.5, flow='chw')
            pipe([(x0 + 1.2, 1.0, 6.3), (x0 + 1.2, near + s * 0.4, 6.3), (x0 + 1.2, near + s * 0.4, 3.65)], 0.16, 'pipe_chw', seg=12, bend=0.5, flow='chwr')
            cyl((x0 + 1.2, 1.0, 5.8), (x0 + 1.2, 1.0, 6.3), 0.16, 'pipe_chw', seg=12)
    # UPS output busways: annex to the corridor and down to the RPPs of every hall
    with ctx(unit='bldg', asset=None):
        duct([(AX0 + 3.0, 0.0, 4.2), (BX1 - 1.0, 0.0, 4.2), (BX1 - 2.0, 0.0, 6.9), (-36.7, 0.0, 6.9)], 0.42, 0.22, 'busway', bend=0.6, flow='power')
        for (_, x0, y0) in HALLS:
            ry = y0 + 8.0 if y0 > 0 else y0 + 14.0
            duct([(x0 + 1.3, 0.0, 6.9), (x0 + 1.3, ry, 6.9), (x0 + 1.3, ry, 2.1)], 0.3, 0.18, 'busway', bend=0.4, flow='power')
        # link corridor to the annex
        box((41.25, 0, 0), (2.5, 3.6, 0.1), 'tile', bevel=0)
        for y in (-1.8, 1.8):
            split_box((41.25, y, 0), (2.5, 0.25, 5.0), 'wall')
        box((41.25, 0, 5.0), (2.9, 4.0, 0.3), 'coping', bevel=0.03, cut='cover')


def substation():
    for (tx, inc, x) in (('TX-A', 'INC-A', -12.0), ('TX-B', 'INC-B', 12.0)):
        transformer(tx, x, -40.0)
        incomer(inc, x, -54.5)
        with ctx(asset=tx, unit='sub'):
            # 22 kV cables in a trench: transformer to the MV room at the south of the annex
            yy = -31.0 if x < 0 else -32.4
            box((x + 3.8, -36.0, 0), (0.9, 7.0, 0.25), 'concrete2', bevel=0)
            pipe([(x + 3.3, -40.0, 1.2), (x + 3.8, -40.0, 0.4), (x + 3.8, yy, 0.4), (AX0 + 2.0 + (0 if x < 0 else 1.2), yy, 0.4), (AX0 + 2.0 + (0 if x < 0 else 1.2), AY0 + 1.0, 0.4)], 0.18, 'dark', seg=8, bend=1.0, flow='power')


# ---------------------------------------------------------------- site
def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.22 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.6 * s), 1.9 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.8 * s), 1.2 * s, 1, 1.1), 'foliage2' if not alt else 'foliage')


def tree_row(p0, p1, step):
    n = int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / step)
    for i in range(n + 1):
        t = i / max(1, n)
        tree((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t), 1.0 + 0.15 * math.sin(i * 2.1), i % 2 == 1)


def car(at, rot, col):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (4.2, 1.8, 0.75), col, bevel=0.2, segs=2)
        box((-0.2, 0, 1.0), (2.3, 1.6, 0.6), 'glass', bevel=0.15)
        for dx in (-1.35, 1.35):
            for dy in (-0.82, 0.82):
                cyl((dx, dy, 0.33), (dx, dy * 1.12, 0.33), 0.33, 'dark', seg=10)


def office():
    """Office and NOC (campus metering, PUE): two storeys, curtain wall, roof plant."""
    x0, y0, x1, y1, h = 58.0, 12.0, 71.0, 28.0, 8.4
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    with ctx(asset='SITE-01', unit='site'):
        box((cx, cy, 0), (x1 - x0, y1 - y0, 0.5), 'plinth', bevel=0.04)
        box((cx, cy, 0.5), (x1 - x0 - 0.4, y1 - y0 - 0.4, h - 0.5), 'glass', bevel=0.05)
        for z in (0.5, 4.2, 7.7):
            box((cx, cy, z), (x1 - x0 + 0.1, y1 - y0 + 0.1, 0.7), 'wall', bevel=0.04)
        for k in range(1, 8):
            x = x0 + k * (x1 - x0) / 8
            for y in (y0 - 0.02, y1 + 0.02):
                box((x, y, 0.5), (0.1, 0.12, h - 0.5), 'coping', bevel=0)
        for k in range(1, 9):
            y = y0 + k * (y1 - y0) / 9
            for x in (x0 - 0.02, x1 + 0.02):
                box((x, y, 0.5), (0.12, 0.1, h - 0.5), 'coping', bevel=0)
        box((cx, cy, h), (x1 - x0 + 0.3, y1 - y0 + 0.3, 0.5), 'wall2', bevel=0.04)
        box((cx + 2, cy, h + 0.5), (4.0, 3.0, 1.4), 'steel', bevel=0.05)
        box((cx - 3, cy + 3, h + 0.5), (2.0, 2.0, 1.0), 'wall2', bevel=0.05)
        box((x0 - 1.6, cy, 3.4), (3.2, 6.0, 0.25), 'coping', bevel=0.03)                  # entrance canopy
        for dy in (-2.6, 2.6):
            box((x0 - 3.0, cy + dy, 0), (0.2, 0.2, 3.4), 'steel', bevel=0)


def site():
    with ctx(unit='site', asset=None):
        emit(g_box((-8.0, -9.0, -0.3), (190.0, 128.0, 0.3), 0), 'lawn')
        for i, (p0, p1, w) in enumerate((((-103, 31.5), (87, 31.5), 7), ((79.5, -73), (79.5, 31.5), 7), ((-50, -30.5), (79.5, -30.5), 6),
                            ((-47.5, -30.5), (-47.5, 31.5), 6), ((-103, -30.5), (-50, -30.5), 6), ((-12.0, -45.0), (-12.0, -30.5), 4), ((12.0, -45.0), (12.0, -30.5), 4))):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.06 + 0.006 * i), 0), 'asphalt')
        # paving round the buildings, aprons
        for (x0, y0, x1, y1) in ((-43, -28.5, 43, 28.5), (41, -26, 59, 26), (-77, -29, -51, 28), (-92, -30, -76, 29), (56, 10, 73, 30)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.03), 0), 'paving')
        # parking with cars
        emit(g_box((60.0, -40.0, 0), (30.0, 12.0, 0.08), 0), 'asphalt')
        cols = ['white', 'blue', 'steel', 'redband', 'white', 'dark', 'steel', 'white', 'blue', 'white']
        for k in range(10):
            car((47.0 + k * 2.8, -43.0), math.pi / 2, cols[k])
            box((45.6 + k * 2.8, -43.0, 0.08), (0.1, 5.0, 0.02), 'white', bevel=0)
        for k in range(6):
            car((50.0 + k * 3.6, -37.0), -math.pi / 2, cols[(k + 3) % 10])
        # diesel tanker at the unloading bay
        with xf((55.0, 31.5, 0), 0.0):
            box((0, 0, 0.5), (11, 2.4, 0.4), 'dark', bevel=0.04)
            box((4.4, 0, 0.9), (2.2, 2.4, 2.4), 'white', bevel=0.15)
            lathe((-4.6, 0, 2.2), [(0.0, -0.3), (1.15, 0), (1.15, 7.2), (0.0, 7.5)], 'white', ax=(1, 0, 0), seg=20)
            for dx in (-4, -2.8, 3.8):
                cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'dark', seg=12)
        # gatehouse and boom barrier
        box((79.5 - 5.5, -66.0, 0), (3.0, 3.0, 3.0), 'wall', bevel=0.06)
        box((79.5 - 5.5, -66.0, 3.0), (3.6, 3.6, 0.3), 'coping', bevel=0.04)
        box((79.5, -64.0, 1.0), (7.0, 0.12, 0.12), 'redband', bevel=0)
        # perimeter fence
        for (p0, p1) in (((-103, -73), (87, -73)), ((-103, 55), (87, 55)), ((-103, -73), (-103, 55)), ((87, -73), (87, 55))):
            box(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0), (max(0.06, abs(p1[0] - p0[0])), max(0.06, abs(p1[1] - p0[1])), 2.4), 'struct', bevel=0)
        # lamp posts on the main road
        for k in range(9):
            x = -95 + k * 21
            cyl((x, 27.6, 0), (x, 27.6, 8.5), 0.11, 'steel', seg=6)
            box((x, 28.3, 8.4), (0.35, 1.6, 0.18), 'steel', bevel=0)
        tree_row((-99, -70), (83, -70), 10)
        tree_row((-99, 51.5), (83, 51.5), 10)
        tree_row((-99, -64), (-99, 46), 10)
        tree_row((84, -64), (84, 46), 10)
        for at in ((-30, -36), (-38, -38), (-30, -46), (30, -40), (38, -36), (66, 8), (72, 8), (66, -22), (66, -12), (72, -2), (-94, 36), (-64, 38)):
            tree(at)


def build():
    mats()
    site()
    building()
    ups_annex()
    plant_room()
    cooling_towers()
    dg_yard()
    substation()
    office()


VIEWS = {
    'overview': ((-130, -150, 105), (-8, -6, 3), 30),
    'halls': ((-12, -62, 52), (0, 2, 0), 30),
    'hall2': ((8, -14, 22), (20, 12, 1), 26),
    'ups': ((80, -30, 34), (49, 2, 1), 30),
    'plant': ((-110, -52, 44), (-68, -2, 3), 30),
}


# ---------------------------------------------------------------- export and preview renders
def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'datacenter.glb'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Campus')
    bpy.context.scene.collection.children.link(col)
    build()
    objs = build_objects(col)
    nf = sum(len(o.data.polygons) for o in objs)
    print(f'objects {len(objs)}, faces {nf}')
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', export_extras=True, export_yup=True,
                              export_apply=False, export_texcoords=True, export_normals=True, export_materials='EXPORT',
                              export_cameras=False, export_lights=False, export_animations=False)
    if '--pack' in args:
        import shutil
        import subprocess
        raw = os.path.abspath(out) + '.raw.glb'
        shutil.move(os.path.abspath(out), raw)
        subprocess.run(['npx', '--yes', 'gltfpack@0.25.0', '-i', raw, '-o', os.path.abspath(out), '-cc', '-kn', '-ke', '-km'], check=True)
        os.remove(raw)
    print('wrote', out, os.path.getsize(out) // 1024, 'KB')
    if renders:
        import render
        render.VIEWS = VIEWS
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
