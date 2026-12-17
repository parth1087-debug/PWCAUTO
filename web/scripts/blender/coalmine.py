"""Nandira opencast mine and CHP (Brahmani Coal Mining): the 3D twin model, built with Blender (bpy), one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/coalmine.py --out web/public/models/coalmine.glb [--pack] [--renders DIR]

Same asset ids as demos/coalmine.js. The pit is a terrain (height field) with benches: the working benches on the south
side carry the overburden shovels SH-01, SH-03 and SH-04 with their dumpers, the drills on the top bench, the coal
shovels SH-02 (seam III) and SH-05 (seam II) on the floor with the coal dumpers, and the two in-pit feeder breakers.
Ramp 1 climbs the west wall to dump D-2, ramp 2 climbs the east wall (area E-7, under slope radar SSR-01) to dump D-5.
The dragline works the east strip. The pit conveyor climbs the north wall to the CHP crusher house (CR-01, CR-02);
CV-01 and CV-02 carry coal to the silo top shuttle CV-03 with the online analyser COA-01, over SILO-01 and SILO-02,
and the rapid loading system RLS-01 fills the rake on the siding, which runs over the in-motion weighbridge WB-01.

Cutaway: the crusher house walls and roof, the conveyor gallery cladding and the silo shells are covers; the coal in
the silos (live level) and the belts with moving coal show inside.
"""
import math
import os
import sys

import bpy  # noqa: F401  (bpy first: it makes bmesh importable)
import bmesh
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_frustum_rect, g_poly, build_objects, _bm_geom)

# ---------------------------------------------------------------- site layout (metres; x east, y north, z up)
PX0, PX1, PY0, PY1 = -140.0, 10.0, -70.0, 55.0      # pit rim
BH, NLEV, BAT = 8.0, 4, 5.0                           # bench height, benches, batter width
PITCH = {'N': 7.0, 'S': 15.0, 'W': 12.0, 'E': 12.0}   # bench pitch per wall (south: wide working benches)
ZF = -BH * NLEV                                       # pit floor
GX0, GX1, GY0, GY1, GS = -150.0, 145.0, -115.0, 115.0, 1.6
DUMPS = [(-108.0, 90.0, 30.0), (40.0, -98.0, 28.0)]   # D-2, D-5: centre, radius
RW = 7.0                                              # haul road half width


def _ramp(pts, z0, z1):
    L = [0.0]
    for a, b in zip(pts, pts[1:]):
        L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return [(p[0], p[1], z0 + (z1 - z0) * l / L[-1]) for p, l in zip(pts, L)]


RAMP1 = _ramp([(-80, 2), (-128, 3), (-135, 24), (-119, 48), (-97, 63), (-90, 72)], ZF, 0.0)
RAMP2 = _ramp([(-36, 16), (-14, 33), (1, 22), (3, -10), (9, -45), (22, -70)], ZF, 0.0)
ROADS = [RAMP1 + [(-84, 86, 0.0), (-88, 100, 8.0), (-100, 106, 12.0), (-108, 98, 16.0)],
         RAMP2 + [(34, -74, 0.0), (52, -82, 8.0), (54, -94, 12.0), (46, -98, 16.0)]]

CH = (14.0, 90.0)                     # crusher house centre
SIL = [('SILO-01', 126.0, -16.0, 0.64), ('SILO-02', 126.0, 18.0, 0.18)]   # silo, x, y, level (story: silo 2 at 18 %)
SR, SZ0, SZ1 = 11.0, 10.0, 30.0       # silo radius, bottom of the shell, top of the shell
TRX = 126.0                           # rail siding (along y)


def mats():
    material('ground', '#c4b99f', 0.0, 0.97)
    material('bench', '#b3a68e', 0.0, 0.97)
    material('face', '#8a7259', 0.0, 0.95)
    material('face_e7', '#8a7259', 0.0, 0.95)
    material('coal', '#2c2c2e', 0.05, 0.7)
    material('coalfloor', '#454240', 0.0, 0.9)
    material('haul', '#c9bfac', 0.0, 0.92)
    material('spoil', '#a4927a', 0.0, 0.98)
    material('water', '#4d6d7c', 0.1, 0.1)
    material('gravel', '#9b968c', 0.0, 1.0)
    material('concrete', '#c0bdb5', 0.0, 0.9)
    material('concrete2', '#a9a59d', 0.0, 0.9)
    material('yellow_eq', '#d9a51e', 0.25, 0.45)      # dumpers, drills
    material('eq_white', '#e7e4dc', 0.15, 0.5)        # shovel and dragline houses
    material('eq_grey', '#7d848c', 0.45, 0.5)
    material('eq_red', '#a8402f', 0.2, 0.5)
    material('eq_blue', '#2f5f99', 0.3, 0.45)
    material('rubber', '#1e2023', 0.0, 0.85)
    material('rim', '#b0b5ba', 0.6, 0.4)
    material('steel', '#8e969f', 0.55, 0.45)
    material('struct', '#5d6873', 0.35, 0.55)
    material('dark', '#34393f', 0.3, 0.6)
    material('glass', '#33475c', 0.4, 0.12)
    material('clad', '#a9b8c4', 0.35, 0.5)            # gallery and house cladding (pale blue-grey)
    material('clad2', '#d8dbd8', 0.2, 0.55)
    material('roof', '#7f8b96', 0.5, 0.45)
    material('belt', '#5c6066', 0.0, 0.8)
    material('coalpile', '#262626', 0.0, 0.85)
    material('wagon', '#7b4a35', 0.3, 0.6)
    material('loco', '#2f5f99', 0.3, 0.45)
    material('loco2', '#d8b23a', 0.25, 0.5)
    material('rail', '#6d6f72', 0.8, 0.35)
    material('sleeper', '#8b8579', 0.0, 0.9)
    material('motor', '#3b5d8c', 0.25, 0.45)
    material('green', '#4f7a5a', 0.2, 0.5)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('white', '#eceae4', 0.05, 0.5)
    material('solar', '#22324a', 0.5, 0.2)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)


# ---------------------------------------------------------------- terrain: pit benches, dumps and haul roads
def _wall(d, p):
    k = np.floor(d / p)
    fr = d - k * p
    h = np.where(fr < BAT, -BH * k - BH * fr / BAT, -BH * (k + 1))
    h = np.where(d < 0, 0.0, h)
    return np.maximum(h, ZF)


def _dump(x, y, cx, cy, R, lift=8.0, pitch=13.0, bat=7.0, n=2):
    d = R - np.hypot(x - cx, y - cy)
    k = np.floor(d / pitch)
    fr = d - k * pitch
    h = np.where(fr < bat, lift * k + lift * fr / bat, lift * (k + 1))
    h = np.where(d < 0, -1e3, h)
    return np.minimum(h, lift * n)


def _road_near(x, y, pts):
    """Distance from (x, y) arrays to the polyline (plan) and the road level at the nearest point."""
    best = np.full(x.shape, 1e9)
    zr = np.zeros(x.shape)
    for a, b in zip(pts, pts[1:]):
        ax, ay, az = a
        bx, by, bz = b
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        t = np.clip(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1)
        d = np.hypot(x - (ax + t * dx), y - (ay + t * dy))
        m = d < best
        best = np.where(m, d, best)
        zr = np.where(m, az + t * (bz - az), zr)
    return best, zr


def H(x, y, roads=True):
    x = np.asarray(x, float)
    y = np.asarray(y, float)
    h = np.maximum.reduce([_wall(PY1 - y, PITCH['N']), _wall(y - PY0, PITCH['S']), _wall(x - PX0, PITCH['W']), _wall(PX1 - x, PITCH['E'])])
    for (cx, cy, R) in DUMPS:
        h = np.maximum(h, _dump(x, y, cx, cy, R))
    if roads:
        for pts in ROADS:
            d, zr = _road_near(x, y, pts)
            dd = np.maximum(0.0, d - RW)
            h = np.clip(h, zr - 1.3 * dd, zr + 1.3 * dd)
    return h


def hz(x, y):
    return float(H(np.array([x]), np.array([y]))[0])


def terrain():
    nx, ny = int((GX1 - GX0) / GS) + 1, int((GY1 - GY0) / GS) + 1
    xs, ys = np.linspace(GX0, GX1, nx), np.linspace(GY0, GY1, ny)
    X, Y = np.meshgrid(xs, ys, indexing='ij')
    Z = H(X, Y)
    # faces: classify by slope, height, roads and the E-7 area of the east wall
    zc = (Z[:-1, :-1] + Z[1:, :-1] + Z[1:, 1:] + Z[:-1, 1:]) / 4
    xc, yc = (X[:-1, :-1] + X[1:, 1:]) / 2, (Y[:-1, :-1] + Y[1:, 1:]) / 2
    gx = (Z[1:, :-1] + Z[1:, 1:] - Z[:-1, :-1] - Z[:-1, 1:]) / (2 * GS)
    gy = (Z[:-1, 1:] + Z[1:, 1:] - Z[:-1, :-1] - Z[1:, :-1]) / (2 * GS)
    slope = np.hypot(gx, gy)
    onroad = np.zeros(zc.shape, bool)
    for pts in ROADS:
        d, _ = _road_near(xc, yc, pts)
        onroad |= d < RW - 0.4
    inpit = (xc > PX0) & (xc < PX1) & (yc > PY0) & (yc < PY1) & (zc < -0.3)
    steep = slope > 0.55
    cls = np.full(zc.shape, 'ground', dtype=object)
    cls[zc > 0.3] = 'spoil'
    cls[inpit & ~steep] = 'bench'
    cls[inpit & steep] = 'face'
    cls[inpit & steep & (zc < ZF + BH + 0.2)] = 'coal'                       # seam II / III in the lowest batter
    cls[inpit & ~steep & (zc < ZF + 0.3)] = 'coalfloor'                      # seam III floor
    cls[inpit & ~steep & (zc < ZF + BH + 0.3) & (zc > ZF + BH - 0.3) & (xc > -80) & (yc < 0)] = 'coalfloor'
    e7 = inpit & steep & (xc > -32) & (yc > 4) & (yc < 44) & (zc > ZF + BH + 0.2)
    cls[e7] = 'face_e7'
    groups = {}
    for i in range(nx - 1):
        for j in range(ny - 1):
            groups.setdefault(cls[i, j], []).append((i, j))
    for c, cells in groups.items():
        vid = {}
        verts, faces = [], []

        def vi(i, j):
            k = (i, j)
            if k not in vid:
                vid[k] = len(verts)
                verts.append(V((float(X[i, j]), float(Y[i, j]), float(Z[i, j]))))
            return vid[k]
        for (i, j) in cells:
            faces.append((vi(i, j), vi(i + 1, j), vi(i + 1, j + 1), vi(i, j + 1)))
        if c == 'face_e7':
            with ctx(asset='SSR-01', unit='wall'):
                emit((verts, faces, None), 'face_e7')
        else:
            with ctx(unit='site-ground', asset=None):
                emit((verts, faces, None), c)
    # haul road surfaces: ribbons on the graded road bed
    from lib import g_sweep
    with ctx(unit='site-ground', asset=None):
        for pts in ROADS:
            emit(g_sweep([(x, y, z + 0.05) for x, y, z in pts], RW, hw=(RW - 0.5, 0.06), bend=10.0, caps=False), 'haul')
    # skirt around the field so the ground reads as a slab
    with ctx(unit='site-ground', asset=None):
        cx, cy, wx, wy = (GX0 + GX1) / 2, (GY0 + GY1) / 2, GX1 - GX0, GY1 - GY0
        for (c, s) in (((cx, GY0, -3.0), (wx, 0.3, 3.0)), ((cx, GY1, -3.0), (wx, 0.3, 3.0)), ((GX0, cy, -3.0), (0.3, wy, 3.0)), ((GX1, cy, -3.0), (0.3, wy, 3.0))):
            emit(g_box(c, s, 0), 'concrete2')


# ---------------------------------------------------------------- small geometry helpers
def g_xprism(prof, y0, y1):
    """Polygon in the xz plane (ccw seen from -y), extruded from y0 to y1."""
    n = len(prof)
    verts = [V((x, y0, z)) for x, z in prof] + [V((x, y1, z)) for x, z in prof]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((j, i, n + i, n + j))
    return verts, faces, None


def g_ellipsoid(c, r, sub=2):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    bmesh.ops.scale(bm, vec=V(r), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(c), verts=bm.verts)
    return _bm_geom(bm)


def tyre(c, r, w, ax=(0, 1, 0), mat='rubber', hub='rim', heat=None):
    a = V(ax).normalized()
    o = V(c)
    lathe(o, [(r * 0.58, -w / 2), (r * 0.86, -w / 2), (r * 0.97, -w * 0.42), (r, -w * 0.25), (r, w * 0.25), (r * 0.97, w * 0.42), (r * 0.86, w / 2), (r * 0.58, w / 2)],
          mat, ax=a, seg=20, heat=heat)
    for s in (-1, 1):
        lathe(o + a * (s * w * 0.46), [(r * 0.58, 0), (r * 0.25, s * -0.06), (0.0, s * -0.1)], hub, ax=a, seg=16)


def crawler(x0, x1, y, w, h, mat='dark'):
    """Crawler track along x at y: rounded belt with idler and sprocket."""
    ln = x1 - x0
    r = h / 2
    box(((x0 + x1) / 2, y, 0.0), (ln - h, w, h), mat, bevel=0.05)
    for xx in (x0 + r, x1 - r):
        cyl((xx, y - w / 2, r), (xx, y + w / 2, r), r, mat, seg=14)
    for k in range(int(ln / 0.7)):
        xx = x0 + r + k * 0.7
        if xx < x1 - r:
            box((xx, y, h - 0.02), (0.25, w + 0.04, 0.08), 'steel', bevel=0)


# ---------------------------------------------------------------- mining machines
def dumper(at, rot, asset, s=1.0, load='spoil', laden=True, heat_key='tyre'):
    """Rear dump truck: 190 t at s=1 (about 15 m long), x forward."""
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z), rot, s):
        for (tx, ty, w) in ((4.6, 2.75, 1.25), (4.6, -2.75, 1.25), (-2.6, 2.0, 1.1), (-2.6, 3.2, 1.1), (-2.6, -2.0, 1.1), (-2.6, -3.2, 1.1)):
            tyre((tx, ty, 1.85), 1.85, w, heat=heat_key)
        box((0.6, 0, 1.2), (11.5, 2.4, 1.2), 'dark', bevel=0.1)                     # frame
        box((-2.6, 0, 1.55), (1.0, 4.2, 0.6), 'dark', bevel=0.08)                   # rear axle housing
        box((6.2, 0, 1.0), (1.8, 2.8, 2.8), 'dark', bevel=0.1)                      # radiator
        for k in range(6):
            box((7.12, 0, 1.3 + k * 0.4), (0.05, 2.5, 0.12), 'steel', bevel=0)
        box((5.4, 0, 3.75), (4.2, 7.0, 0.22), 'yellow_eq', bevel=0.05)              # upper deck
        box((6.0, 1.9, 3.97), (1.9, 2.4, 2.2), 'white', bevel=0.12)                 # cab
        box((7.0, 1.9, 4.8), (0.06, 2.0, 1.1), 'glass', bevel=0)
        box((6.0, 0.68, 4.8), (1.6, 0.06, 1.1), 'glass', bevel=0)
        box((5.8, -1.9, 3.97), (2.2, 2.2, 1.6), 'yellow_eq', bevel=0.1)             # cabinet (grid box)
        for k in range(5):                                                         # ladder
            box((7.35, -2.8 + k * 0.05, 0.6 + k * 0.6), (0.35, 0.9, 0.06), 'steel', bevel=0)
        cyl((7.3, 3.4, 3.97), (7.3, 3.4, 5.0), 0.03, 'yellow_eq', seg=6)
        # body with canopy over the cab
        emit(g_xprism([(-6.8, 3.0), (3.7, 2.55), (3.9, 6.5), (-6.8, 5.5)], -3.6, 3.6), 'yellow_eq')
        box((5.6, 0, 6.35), (3.6, 7.2, 0.25), 'yellow_eq', bevel=0.05)
        for k in range(5):
            xx = -5.8 + k * 2.2
            zt = 5.5 + (xx + 6.8) / 10.5 * 1.0
            for sy in (-1, 1):
                box((xx, sy * 3.62, 3.0), (0.28, 0.12, zt - 3.1), 'yellow_eq', bevel=0.02)
        cyl((-1.5, 1.2, 1.6), (1.5, 1.2, 3.0), 0.16, 'steel', seg=8)                 # hoist cylinders
        cyl((-1.5, -1.2, 1.6), (1.5, -1.2, 3.0), 0.16, 'steel', seg=8)
        if laden:
            emit(g_ellipsoid((-1.4, 0, 5.4), (4.9, 3.2, 1.4)), 'coalpile' if load == 'coal' else 'spoil')


def rope_shovel(at, rot, asset):
    """Electric rope shovel, 20 m³ dipper, x towards the face."""
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z), rot):
        for sy in (-3.6, 3.6):
            crawler(-5.8, 5.8, sy, 2.0, 2.2)
        box((0, 0, 1.6), (6.0, 5.2, 1.4), 'dark', bevel=0.1)                       # car body
        lathe((0, 0, 3.0), [(3.6, 0), (3.6, 0.35)], 'steel', seg=32)               # roller circle
        box((-0.8, 0, 3.35), (13.0, 9.0, 0.8), 'eq_grey', bevel=0.1)              # revolving frame
        box((-2.2, 0, 4.15), (9.5, 8.2, 5.6), 'eq_white', bevel=0.15)             # machinery house
        box((-2.2, 0, 9.75), (9.7, 8.4, 0.25), 'roof', bevel=0.05)
        box((-7.4, 0, 3.3), (1.4, 8.6, 4.6), 'eq_grey', bevel=0.1)                # counterweight box
        for k in range(4):
            box((-2.2 + k * 2.2 - 3.0, -4.13, 6.5), (1.4, 0.06, 1.2), 'glass', bevel=0)
        box((3.6, -3.0, 4.15), (2.2, 2.4, 5.2), 'eq_white', bevel=0.1)            # operator cab
        box((4.72, -3.0, 7.0), (0.06, 2.0, 1.8), 'glass', bevel=0)
        box((3.6, -4.22, 7.0), (1.8, 0.06, 1.8), 'glass', bevel=0)
        box((-2.4, 0, 9.95), (5.0, 3.0, 1.4), 'eq_grey', bevel=0.08)              # air filter / roof box
        # gantry (A-frame) and boom suspension
        top = V((-0.5, 0, 17.0))
        for sy in (-2.2, 2.2):
            beam((1.0, sy, 9.9), top, 0.5, 'eq_red')
            beam((-5.5, sy, 9.9), top, 0.4, 'eq_red')
        boom_foot, boom_tip = V((3.8, 0, 5.2)), V((15.8, 0, 19.2))
        for sy in (-0.9, 0.9):
            beam(boom_foot + V((0, sy, 0)), boom_tip + V((0, sy * 0.7, 0)), 0.9, 'eq_red')
        for k in range(1, 6):
            p = boom_foot.lerp(boom_tip, k / 6)
            beam(p + V((0, -0.9, 0)), p + V((0, 0.9, 0)), 0.3, 'eq_red')
        cyl(boom_tip + V((0, -1.0, 0)), boom_tip + V((0, 1.0, 0)), 1.5, 'steel', seg=20)
        for sy in (-0.5, 0.5):
            cyl(top + V((0, sy, 0)), boom_tip + V((0, sy, 0.3)), 0.07, 'dark', seg=6)
        # dipper handle from the shipper shaft and the dipper
        ship = boom_foot.lerp(boom_tip, 0.45)
        dip = V((15.4, 0, 3.6))
        for sy in (-1.15, 1.15):
            beam(ship + V((-3.0, sy, 3.0)), dip + V((-1.2, sy, 0.4)), 0.55, 'eq_red')
        cyl(ship + V((0, -1.6, 0)), ship + V((0, 1.6, 0)), 0.6, 'steel', seg=14)
        with xf(tuple(dip + V((-0.2, 0, -1.2)))):
            emit(g_xprism([(-1.6, 0.0), (1.2, -0.3), (2.0, 1.4), (1.6, 3.4), (-1.6, 3.2)], -1.8, 1.8), 'eq_grey')
            for k in range(5):
                box((2.1, -1.4 + k * 0.7, -0.35), (0.5, 0.25, 0.4), 'steel', bevel=0.03)
        cyl(boom_tip + V((0.6, 0, -1.2)), dip + V((0.2, 0, 2.4)), 0.06, 'dark', seg=6)
        cyl(boom_tip + V((0.6, 0.4, -1.2)), dip + V((0.2, 0.4, 2.4)), 0.06, 'dark', seg=6)


def hyd_shovel(at, rot, asset, s=1.0, col='yellow_eq'):
    """Hydraulic front shovel, x towards the face (15 m³ at s=1; coal shovels at s=0.9)."""
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z), rot, s):
        for sy in (-2.6, 2.6):
            crawler(-4.2, 4.2, sy, 1.4, 1.8)
        box((0, 0, 1.4), (4.0, 3.8, 1.0), 'dark', bevel=0.1)
        lathe((0, 0, 2.4), [(2.4, 0), (2.4, 0.3)], 'steel', seg=28)
        box((-1.3, 0, 2.7), (8.4, 5.8, 3.0), col, bevel=0.15)                      # superstructure
        box((-5.0, 0, 2.7), (1.6, 5.8, 2.6), 'eq_grey', bevel=0.12)                # counterweight
        for k in range(5):
            box((-3.8 + k * 1.1, 2.93, 3.6), (0.7, 0.05, 1.4), 'dark', bevel=0)      # engine louvres
        box((2.0, -2.0, 5.7), (2.0, 1.8, 2.3), 'white', bevel=0.1)                 # cab, high on the left
        box((3.02, -2.0, 6.6), (0.05, 1.6, 1.2), 'glass', bevel=0)
        box((2.0, -2.92, 6.6), (1.6, 0.05, 1.2), 'glass', bevel=0)
        box((-1.8, 0.8, 5.7), (3.8, 3.4, 0.8), 'eq_grey', bevel=0.08)
        foot, knee, wrist = V((2.6, 0, 4.6)), V((6.4, 0, 9.0)), V((9.6, 0, 3.6))
        for sy in (-0.7, 0.7):
            beam(foot + V((0, sy, 0)), knee + V((0, sy, 0)), 0.8, col)
            beam(knee + V((0, sy, 0)), wrist + V((0, sy, 0)), 0.7, col)
            cyl(V((2.8, sy * 1.6, 3.4)), knee.lerp(foot, 0.4) + V((0, sy * 1.2, -0.3)), 0.18, 'steel', seg=8)
        cyl(knee + V((0, -1.0, 0)), knee + V((0, 1.0, 0)), 0.45, 'steel', seg=12)
        with xf(tuple(wrist + V((0.4, 0, -1.6)))):
            emit(g_xprism([(-1.2, 0.0), (1.4, -0.1), (1.8, 1.2), (1.2, 2.6), (-1.2, 2.4)], -1.5, 1.5), 'eq_grey')
            for k in range(5):
                box((1.9, -1.2 + k * 0.6, -0.25), (0.45, 0.2, 0.35), 'steel', bevel=0.03)


def drill(at, rot, asset):
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z), rot):
        for sy in (-1.8, 1.8):
            crawler(-4.4, 4.0, sy, 1.0, 1.3)
        box((0, 0, 1.3), (9.0, 4.6, 1.2), 'yellow_eq', bevel=0.1)
        box((-2.4, 0, 2.5), (3.8, 4.2, 2.2), 'yellow_eq', bevel=0.12)               # power pack
        box((1.8, -1.4, 2.5), (2.0, 1.8, 2.4), 'white', bevel=0.1)                 # cab
        box((2.82, -1.4, 3.5), (0.05, 1.6, 1.2), 'glass', bevel=0)
        for sx in (-3.6, 3.6):                                                      # levelling jacks
            for sy in (-2.0, 2.0):
                cyl((sx, sy, 0.0), (sx, sy, 1.4), 0.25, 'steel', seg=8)
        # mast: four chords with bracing, 17 m
        mx = 3.9
        for (dx, dy) in ((-0.5, -0.5), (0.5, -0.5), (-0.5, 0.5), (0.5, 0.5)):
            beam((mx + dx, dy, 1.4), (mx + dx, dy, 18.5), 0.16, 'yellow_eq')
        for k in range(12):
            zz = 2.0 + k * 1.4
            beam((mx - 0.5, -0.5, zz), (mx + 0.5, -0.5, zz + 1.4), 0.07, 'yellow_eq')
            beam((mx - 0.5, 0.5, zz + 1.4), (mx + 0.5, 0.5, zz), 0.07, 'yellow_eq')
            beam((mx + 0.5, -0.5, zz), (mx + 0.5, 0.5, zz + 1.4), 0.07, 'yellow_eq')
        cyl((mx, 0, 0.2), (mx, 0, 17.8), 0.13, 'steel', seg=8)                     # drill pipe
        box((mx, 0, 14.0), (1.2, 1.2, 1.6), 'motor', bevel=0.06)                   # rotary head
        cyl((mx, 0, 0.0), (mx, 0, 0.05), 1.4, 'gravel', seg=16)                    # cuttings ring


def dragline(at, rot, asset):
    """Walking dragline 24/96 (boom shortened to fit the model), x towards the pit."""
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z), rot):
        lathe((0, 0, 0), [(0.0, 0), (7.2, 0), (7.2, 1.4), (6.8, 1.8), (0.0, 1.8)], 'dark', seg=40)     # tub
        for sy in (-8.6, 8.6):                                                      # walking shoes
            box((-1.5, sy, 0.0), (15.0, 3.2, 1.2), 'eq_grey', bevel=0.12)
            cyl((-1.5, sy * 0.78, 5.0), (-1.5, sy, 1.2), 0.5, 'steel', seg=10)
        box((-3.5, 0, 1.8), (22.0, 15.0, 1.0), 'eq_grey', bevel=0.12)              # revolving frame
        box((-5.0, 0, 2.8), (18.0, 13.6, 8.6), 'eq_white', bevel=0.2)              # house
        box((-5.0, 0, 11.4), (18.4, 14.0, 0.3), 'roof', bevel=0.05)
        for k in range(6):
            box((-12 + k * 2.8, -6.82, 7.0), (1.8, 0.06, 1.6), 'glass', bevel=0)
        box((4.6, -5.0, 2.8), (2.6, 3.4, 7.0), 'eq_white', bevel=0.1)              # cab
        box((5.92, -5.0, 7.6), (0.06, 3.0, 1.6), 'glass', bevel=0)
        # mast and boom (lattice of four chords)
        mast = V((-2.0, 0, 26.0))
        for sy in (-3.0, 3.0):
            beam((2.0, sy, 11.6), mast, 0.7, 'eq_red')
            beam((-10.0, sy, 11.6), mast, 0.6, 'eq_red')
        foot, tip = V((4.5, 0, 3.6)), V((52.0, 0, 33.0))
        d = (tip - foot)
        w0, w1 = 2.6, 1.0
        chords = []
        for (sy, sz) in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            a = foot + V((0, sy * w0, sz * w0 * 0.8 + w0 * 0.8))
            b = tip + V((0, sy * w1, sz * w1 * 0.8 + w1 * 0.8))
            chords.append((a, b))
            beam(a, b, 0.45, 'eq_red')
        n = 14
        for k in range(n):
            t0, t1 = k / n, (k + 1) / n
            for (i, j) in ((0, 1), (2, 3), (0, 2), (1, 3)):
                p0 = chords[i][0].lerp(chords[i][1], t0)
                p1 = chords[j][0].lerp(chords[j][1], t1)
                beam(p0, p1, 0.16, 'eq_red')
        cyl(tip + V((0, -1.2, 1.0)), tip + V((0, 1.2, 1.0)), 1.6, 'steel', seg=18)  # point sheaves
        cyl(mast, tip + V((0, 0, 2.0)), 0.1, 'dark', seg=6)                         # suspension
        bucket = V((42.0, 0, -11.0))
        cyl(tip + V((0.8, 0, 0)), bucket + V((0, 0, 3.4)), 0.08, 'dark', seg=6)     # hoist rope
        cyl(V((5.0, 0, 3.4)), bucket + V((-2.2, 0, 1.2)), 0.08, 'dark', seg=6)      # drag rope
        with xf(tuple(bucket)):
            emit(g_xprism([(-2.6, 0.0), (2.2, 0.0), (2.8, 2.6), (-2.6, 2.4)], -1.9, 1.9), 'eq_grey')
            beam((-2.4, -1.9, 2.4), (0, 0, 3.6), 0.12, 'dark')
            beam((-2.4, 1.9, 2.4), (0, 0, 3.6), 0.12, 'dark')


def feeder_breaker(at, asset):
    """In-pit feeder breaker: dump hopper on the south (dumpers back in from the south), breaker, discharge belt north."""
    x, y = at
    z = hz(x, y)
    with ctx(asset=asset), xf((x, y, z)):
        box((0, 0, 0), (9.0, 12.0, 0.6), 'concrete', bevel=0.05)
        for sx in (-3.6, 3.6):
            for sy in (-4.6, 0.0, 4.6):
                box((sx, sy, 0.6), (0.6, 0.6, 3.6), 'struct', bevel=0.03)
        box((0, 0, 4.2), (8.0, 11.0, 0.5), 'struct', bevel=0.05)
        emit(g_frustum_rect((0, -2.0, 4.7), (4.0, 5.0), (8.6, 7.4), 2.6), 'yellow_eq')    # hopper
        box((0, -2.0, 7.3), (8.8, 7.6, 0.25), 'yellow_eq', bevel=0.04)
        box((0, 2.6, 4.7), (3.2, 4.2, 1.2), 'yellow_eq', bevel=0.08)                     # apron feeder head
        with ctx(spin='z:3.0', origin=(x, y + 3.2, z + 5.4), name=f'{asset}.breaker'):
            cyl((-1.4, 3.2, 5.4), (1.4, 3.2, 5.4), 0.75, 'steel', seg=16)
            for k in range(6):
                t = k * math.pi / 3
                box((0, 3.2 + 0.75 * math.cos(t), 5.4 + 0.75 * math.sin(t) - 0.12), (2.6, 0.25, 0.25), 'dark', bevel=0)
        box((0, 3.2, 6.2), (3.4, 2.4, 1.6), 'yellow_eq', bevel=0.08)                     # breaker housing
        box((2.6, 3.2, 5.0), (1.6, 1.0, 1.0), 'motor', bevel=0.05)
        cyl((1.8, 3.2, 5.5), (1.4, 3.2, 5.45), 0.2, 'steel', seg=10)
        box((-3.0, -6.6, 0), (1.2, 1.6, 1.2), 'dark', bevel=0.05)                        # wheel stop


# ---------------------------------------------------------------- conveyors
def _frame(p0, p1):
    d = (p1 - p0)
    L = d.length
    d.normalize()
    u = d.cross(V((0, 0, 1)))
    if u.length < 1e-6:
        u = V((0, 1, 0))
    u.normalize()
    w = u.cross(d).normalized()
    return d, u, w, L


def conveyor(p0, p1, asset, belt=1.6, clad=True, flow='coal', heat=None, legs=True, gw=None, gh=3.0, legstep=18.0, head=True):
    """Enclosed belt conveyor gallery from p0 to p1 (centre of the gallery floor). Cladding and roof are covers."""
    p0, p1 = V(p0), V(p1)
    d, u, w, L = _frame(p0, p1)
    gw = gw or belt + 2.4
    hw = gw / 2
    with ctx(asset=asset):
        # floor and walkway
        emit(g_poly([p0 - u * hw, p1 - u * hw, p1 + u * hw, p0 + u * hw]), 'struct')
        # truss: chords, posts and diagonals on both sides
        for s in (-1, 1):
            b0, b1 = p0 + u * s * hw, p1 + u * s * hw
            beam(b0, b1, 0.22, 'struct')
            beam(b0 + w * gh, b1 + w * gh, 0.2, 'struct')
            n = max(1, int(L / 4.0))
            for k in range(n + 1):
                q = b0.lerp(b1, k / n)
                beam(q, q + w * gh, 0.14, 'struct')
                if k < n:
                    q2 = b0.lerp(b1, (k + 1) / n)
                    beam(q, q2 + w * gh, 0.09, 'struct')
        # belt on troughing idlers, return idlers below
        n = max(2, int(L / 2.4))
        for k in range(n + 1):
            q = p0.lerp(p1, k / n) + w * 0.8
            cyl(q - u * belt * 0.55, q + u * belt * 0.55, 0.07, 'steel', seg=6)
            box(tuple(q - w * 0.35), (0.12, belt + 0.4, 0.3), 'struct', bevel=0)
        bp = [p0 + w * 0.88 - d * 0.6, p1 + w * 0.88 + d * 0.6]
        from lib import g_sweep
        emit(g_sweep(bp, belt / 2, hw=(belt / 2, 0.035), uv_len=2.0), 'belt', flow=flow)
        emit(g_sweep([p0 + w * 0.45, p1 + w * 0.45], belt / 2, hw=(belt / 2, 0.03)), 'belt')
        for q in (p0 - d * 0.4, p1 + d * 0.4):
            cyl(q + w * 0.65 - u * belt * 0.55, q + w * 0.65 + u * belt * 0.55, 0.42, 'steel', seg=16)
        if head:
            q = p1 + d * 0.4
            box(tuple(q + u * (belt / 2 + 0.9) + w * 0.2), (1.4, 1.0, 1.0), 'motor', bevel=0.05, heat=heat)
        # cladding: two sides and the roof (covers that open towards the camera)
        if clad:
            for s in (-1, 1):
                with ctx(cut='cover', panel=new_panel(), n=tuple(u * s)):
                    a0, a1 = p0 + u * s * (hw + 0.03), p1 + u * s * (hw + 0.03)
                    pts = [a0 + w * 1.1, a1 + w * 1.1, a1 + w * gh, a0 + w * gh]
                    emit(g_poly(pts if s > 0 else list(reversed(pts))), 'clad')
                    m = max(1, int(L / 6.0))
                    for k in range(m + 1):
                        q = a0.lerp(a1, k / m)
                        beam(q + w * 1.1 + u * s * 0.05, q + w * gh + u * s * 0.05, 0.1, 'clad2')
            with ctx(cut='cover', panel=new_panel(), n=tuple(w)):
                r0, r1 = p0 + w * (gh + 0.05), p1 + w * (gh + 0.05)
                emit(g_poly([r0 - u * (hw + 0.25), r1 - u * (hw + 0.25), r1 + w * 0.35, r0 + w * 0.35]), 'roof')
                emit(g_poly([r0 + w * 0.35, r1 + w * 0.35, r1 + u * (hw + 0.25), r0 + u * (hw + 0.25)]), 'roof')
        # trestles down to the ground
        if legs:
            nl = int(L / legstep)
            for k in range(1, nl + 1):
                t = k / (nl + 1)
                q = p0.lerp(p1, t)
                g = hz(q.x, q.y)
                if q.z - g < 1.5:
                    continue
                for s in (-1, 1):
                    top = q + u * s * hw
                    beam((top.x, top.y, g), top, 0.4, 'struct')
                    box((top.x, top.y, g - 0.3), (1.2, 1.2, 0.5), 'concrete', bevel=0.03)
                hgt = q.z - g
                nb = max(1, int(hgt / 6.0))
                for j in range(nb):
                    za, zb = g + hgt * j / nb, g + hgt * (j + 1) / nb
                    a = q - u * hw
                    b = q + u * hw
                    beam((a.x, a.y, za), (b.x, b.y, zb), 0.16, 'struct')
                    beam((b.x, b.y, za), (a.x, a.y, zb), 0.16, 'struct')
                    beam((a.x, a.y, zb), (b.x, b.y, zb), 0.18, 'struct')


# ---------------------------------------------------------------- pit equipment and services
def pit():
    with ctx(unit='ob'):
        drill((-112, -60.5), math.pi / 2, 'DR-01')
        drill((-96, -60.5), math.pi / 2, 'DR-02')
        rope_shovel((-115, -45.5), -math.pi / 2, 'SH-01')
        dumper((-103, -45), math.pi, 'DT-101', laden=False)
        rope_shovel((-62, -30.5), -math.pi / 2, 'SH-03')
        dumper((-50.5, -29.5), 0.0, 'DT-104', laden=True)
        dumper((-34, -27.5), math.pi - 0.25, 'DT-107', laden=False)
        dumper((-22, -29), math.pi - 0.3, 'DT-110', laden=False)
        dumper((-80, -29), 0.15, 'DT-118', laden=False)
        hyd_shovel((-100, -30), -math.pi / 2, 'SH-04', col='eq_white')
        dragline((30, -28), math.pi, 'DL-01')
    with ctx(unit='haul'):
        dumper((5.6, -28), -math.pi / 2 + 0.16, 'DT-114', laden=True)
    with ctx(unit='coal'):
        hyd_shovel((-70, -13), -math.pi / 2, 'SH-02', s=0.85)
        dumper((-59, -12), 0.0, 'DC-201', s=0.8, load='coal', laden=True)
        hyd_shovel((-90, 10), math.pi, 'SH-05', s=0.85)
        dumper((-86, -1), math.pi / 2, 'DC-209', s=0.8, load='coal', laden=False)
        feeder_breaker((-60, 25), 'IPC-01')
        feeder_breaker((-46, 25), 'IPC-02')
        dumper((-60, 13.5), math.pi / 2, 'DC-205', s=0.8, load='coal', laden=True)
        # short discharge belts from both breakers to the pit conveyor tail
        conveyor((-60, 28.6, ZF + 4.6), (-53, 30.6, ZF + 3.6), 'IPC-01', belt=1.4, clad=False, legs=False, head=False)
        conveyor((-46, 28.6, ZF + 4.6), (-52, 30.6, ZF + 3.6), 'IPC-02', belt=1.4, clad=False, legs=False, head=False)
    with ctx(unit='wall'):
        # slope radars on the opposite crests
        for (asset, x, y, rot) in (('SSR-01', -146, -18, 0.0), ('SSR-02', 22, 6, math.pi)):
            z = hz(x, y)
            with ctx(asset=asset), xf((x, y, z), rot):
                box((0, 0, 0.6), (5.6, 2.4, 0.5), 'struct', bevel=0.05)
                for sx in (-2.0, 1.6):
                    for sy in (-1.2, 1.2):
                        cyl((sx, sy, 0.45), (sx, sy * 1.02, 0.45), 0.45, 'rubber', seg=12)
                box((-1.2, 0, 1.1), (2.6, 2.2, 2.0), 'white', bevel=0.08)
                cyl((1.2, 0, 1.1), (1.2, 0, 3.2), 0.18, 'steel', seg=10)
                box((1.4, 0, 3.2), (0.4, 2.6, 1.4), 'eq_red', bevel=0.05)               # radar antenna
                box((1.65, 0, 3.3), (0.05, 2.3, 1.2), 'dark', bevel=0)
                box((-1.2, 0, 3.2), (2.6, 2.2, 0.08), 'solar', bevel=0, rotz=0)
        # sump and dewatering pumps
        poly([(-99.5, 17, ZF + 0.12), (-88.5, 17, ZF + 0.12), (-88.5, 29.5, ZF + 0.12), (-99.5, 29.5, ZF + 0.12)], 'water')
        for (asset, y) in (('PMP-01', 26.0), ('PMP-02', 20.5)):
            with ctx(asset=asset):
                box((-85.5, y, ZF), (4.0, 2.2, 0.4), 'struct', bevel=0.03)
                box((-86.6, y, ZF + 0.4), (1.6, 1.4, 1.4), 'motor', bevel=0.06, heat='pump')
                lathe((-84.8, y, ZF + 0.4), [(0.0, 0), (0.6, 0), (0.7, 0.6), (0.5, 1.3), (0.0, 1.4)], 'steel', seg=16)
                cyl((-88.4, y, ZF + 0.6), (-90.5, y, ZF + 0.6), 0.2, 'steel', seg=10)
                path = [(-84.8, y, ZF + 1.8)]
                for (px, py) in ((-80, y + 2.0), (-72, 30.0 - (26 - y) * 0.2), (-70, 40), (-70, 52), (-70, 58), (-70, 64)):
                    path.append((px, py + (0 if py > 31 else 0), hz(px, py) + 0.6))
                path = [(p[0] + (0.8 if asset == 'PMP-02' else 0), p[1], p[2]) for p in path]
                pipe(path, 0.22, 'steel', seg=10, bend=1.2, flow='water')
        with ctx(asset='PMP-01'):
            box((-69.2, 68, -0.6), (8.0, 6.0, 1.4), 'concrete', bevel=0.05)                 # settling tank
            poly([(-72.6, 65.4, 0.7), (-65.8, 65.4, 0.7), (-65.8, 70.6, 0.7), (-72.6, 70.6, 0.7)], 'water')


def chp():
    cx, cy = CH
    with ctx(unit='chp'):
        # pit conveyor from the in-pit breakers up the north wall to the crusher house feed bin
        conveyor((-52.5, 31.4, ZF + 3.2), (cx - 6.5, cy, 11.4), None, belt=1.6, heat='motor')
        # crusher house: frame, cladding and roof as covers
        x0, x1, y0, y1, h = cx - 8, cx + 8, cy - 8, cy + 8, 14.0
        box((cx, cy, -0.2), (17, 17, 0.4), 'concrete', bevel=0.05)
        for x in (x0, cx, x1):
            for y in (y0, cy, y1):
                box((x, y, 0.2), (0.5, 0.5, h), 'struct', bevel=0.02)
        for zz in (5.0, 9.6):
            box((cx, cy, zz), (16, 16, 0.25), 'struct', bevel=0)                    # floors
        for (n, pts) in (((0, -1, 0), [(x0, y0 - 0.1, 0.2), (x1, y0 - 0.1, 0.2), (x1, y0 - 0.1, h), (x0, y0 - 0.1, h)]),
                         ((0, 1, 0), [(x1, y1 + 0.1, 0.2), (x0, y1 + 0.1, 0.2), (x0, y1 + 0.1, h), (x1, y1 + 0.1, h)]),
                         ((-1, 0, 0), [(x0 - 0.1, y1, 0.2), (x0 - 0.1, y0, 0.2), (x0 - 0.1, y0, h), (x0 - 0.1, y1, h)]),
                         ((1, 0, 0), [(x1 + 0.1, y0, 0.2), (x1 + 0.1, y1, 0.2), (x1 + 0.1, y1, h), (x1 + 0.1, y0, h)])):
            with ctx(asset=None, cut='cover', panel=new_panel(), n=n):
                emit(g_poly(pts), 'clad')
                for k in range(1, 4):
                    zz = h * k / 4
                    a, b = V(pts[0]), V(pts[1])
                    beam((a.x + n[0] * 0.08, a.y + n[1] * 0.08, zz), (b.x + n[0] * 0.08, b.y + n[1] * 0.08, zz), 0.12, 'clad2')
                if n[0] > 0:
                    for k in range(3):
                        box((x1 + 0.14, cy - 5 + k * 5, 10.5), (0.05, 2.6, 1.2), 'glass', bevel=0)
        with ctx(asset=None, cut='cover', panel=new_panel(), n=(0, 0, 1)):
            emit(g_frustum_rect((cx, cy, h), (17, 17), (15.5, 15.5), 0.8), 'roof')
            box((cx - 3, cy + 3, h + 0.8), (3.0, 2.0, 1.4), 'steel', bevel=0.05)           # dust extraction
        # feed bin over both crushers
        emit(g_frustum_rect((cx, cy, 10.2), (6.0, 12.0), (9.0, 14.0), 2.4), 'steel')
        for (asset, yy) in (('CR-01', cy - 4.0), ('CR-02', cy + 4.0)):
            with ctx(asset=asset):
                box((cx, yy, 0.2), (7.4, 5.4, 1.2), 'concrete', bevel=0.04)
                box((cx, yy, 1.4), (5.0, 3.6, 2.8), 'eq_blue', bevel=0.1)               # crusher frame
                emit(g_frustum_rect((cx, yy, 4.2), (4.2, 3.0), (5.4, 4.0), 1.2), 'eq_blue')
                for (k, sx) in enumerate((-0.85, 0.85)):
                    with ctx(spin='z:%.1f' % (2.5 if k else -2.5), origin=(cx + sx, yy, 4.25), name=f'{asset}.roll{k}'):
                        cyl((cx + sx, yy - 1.3, 4.25), (cx + sx, yy + 1.3, 4.25), 0.8, 'steel', seg=18)
                        for j in range(8):
                            t = j * math.pi / 4
                            box((cx + sx + 0.8 * math.cos(t), yy, 4.25 + 0.8 * math.sin(t) - 0.08), (0.18, 2.5, 0.18), 'dark', bevel=0)
                for sy in (-1, 1):                                                   # drives: motor, coupling, gearbox
                    box((cx - 4.0 + (0 if sy < 0 else 0), yy + sy * 0.9, 1.4), (1.8, 1.1, 1.2), 'motor', bevel=0.06, heat='bearing')
                    box((cx - 2.8, yy + sy * 0.9, 1.4), (0.9, 1.2, 1.4), 'dark', bevel=0.05)
                emit(g_frustum_rect((cx + 0.5, yy, 0.2), (1.6, 1.6), (4.6, 3.2), 1.2), 'steel')   # discharge chute
                pipe([(cx, yy, 9.6), (cx, yy, 5.6)], 0.6, 'steel', seg=12)            # chute from the feed bin
        # CV-01 and CV-02 to the silo top
        conveyor((cx + 6.0, cy - 4.0, 1.0), (TRX - 7.5, -2.0, SZ1 + 3.2), 'CV-01', heat='motor')
        conveyor((cx + 6.0, cy + 4.0, 1.0), (TRX - 7.5, 4.0, SZ1 + 3.2), 'CV-02', heat='motor')


def silos():
    with ctx(unit='silo'):
        for (asset, x, y, lev) in SIL:
            with ctx(asset=asset):
                # columns and ring beam (the track runs between the columns)
                for k in range(6):
                    t = k * math.pi / 3
                    cx, cy = x + (SR - 1.2) * math.cos(t), y + (SR - 1.2) * math.sin(t)
                    box((cx, cy, 0), (1.4, 1.4, SZ0), 'concrete', bevel=0.05)
                lathe((x, y, SZ0 - 1.4), [(SR - 2.2, 0), (SR + 0.3, 0), (SR + 0.3, 1.4), (SR - 2.2, 1.4)], 'concrete', seg=48, cap0=False)
                # bottom cone and outlet gate over the track
                lathe((x, y, SZ0 - 4.0), [(0.7, 0), (SR - 0.4, 4.0)], 'steel', seg=40)
                box((x, y, SZ0 - 5.2), (1.8, 1.8, 1.2), 'dark', bevel=0.05)
                # shell in four quarter covers, roof cone, stiffening bands
                for q in range(4):
                    a0 = math.pi / 4 + q * math.pi / 2
                    mid = a0 + math.pi / 4
                    with ctx(cut='cover', panel=new_panel(), n=(math.cos(mid), math.sin(mid), 0)):
                        lathe((x, y, SZ0), [(SR, 0), (SR, SZ1 - SZ0)], 'concrete', seg=48, a0=a0, a1=a0 + math.pi / 2)
                        for zz in (6.0, 13.0):
                            lathe((x, y, SZ0 + zz), [(SR + 0.02, 0), (SR + 0.15, 0.1), (SR + 0.15, 0.5), (SR + 0.02, 0.6)], 'concrete2', seg=48, a0=a0, a1=a0 + math.pi / 2)
                        lathe((x, y, SZ1), [(SR + 0.3, 0), (SR + 0.3, 0.5), (SR * 0.15, 3.0)], 'roof', seg=48, a0=a0, a1=a0 + math.pi / 2)
                # coal inside at the live level (story: silo 1 at 64 %, silo 2 at 18 %)
                zl = SZ0 + (SZ1 - SZ0) * lev
                with ctx(cut='inner'):
                    lathe((x, y, SZ0 - 4.0), [(0.0, 0), (0.7, 0), (SR - 0.45, 4.0), (SR - 0.45, zl - SZ0 + 4.0), (0.0, zl - SZ0 + 6.6)], 'coalpile', seg=40)
        # CV-03 shuttle on the silo tops with the analyser and the shuttle carriage
        conveyor((TRX, SIL[0][2] - SR + 1.0, SZ1 + 2.6), (TRX, SIL[1][2] + SR - 1.0, SZ1 + 2.6), 'CV-03', legs=False, heat='motor')
        with ctx(asset='CV-03'):
            for y in (SIL[0][2], SIL[1][2]):
                for sx in (-2.2, 2.2):
                    box((TRX + sx, y, SZ1 + 2.2), (0.4, 0.4, 0.6), 'struct', bevel=0)
            box((TRX, 0.0, SZ1 - 1.0), (3.2, 7.0, 3.6), 'struct', bevel=0.03)       # truss between the silos
        with ctx(asset='COA-01'):
            box((TRX, 6.5, SZ1 + 3.2), (2.8, 2.4, 2.4), 'green', bevel=0.08)
            box((TRX + 1.6, 6.5, SZ1 + 4.2), (0.3, 1.2, 0.8), 'white', bevel=0.03)
        # the CV-01 / CV-02 heads in a transfer tower at the silo top
        with ctx(asset='CV-03'):
            box((TRX - 6.5, 1.0, SZ1 + 2.6), (4.4, 9.0, 4.4), 'clad', bevel=0.05)
            box((TRX - 6.5, 1.0, SZ1 + 7.0), (4.8, 9.4, 0.3), 'roof', bevel=0.03)
            for k in range(4):
                beam((TRX - 8.4 + (k % 2) * 3.8, -3.0 + (k // 2) * 8.0, SZ0 - 1.4), (TRX - 8.4 + (k % 2) * 3.8, -3.0 + (k // 2) * 8.0, SZ1 + 2.6), 0.5, 'struct')
        # RLS-01: surge bin, weigh bin and telescopic chute over the track between the silos
        with ctx(asset='RLS-01'):
            for sx in (-3.6, 3.6):
                for sy in (-2.6, 2.6):
                    beam((TRX + sx, 1.0 + sy, 0), (TRX + sx, 1.0 + sy, 19.0), 0.5, 'struct')
            for zz in (7.6, 12.0, 19.0):
                box((TRX, 1.0, zz), (8.0, 6.0, 0.3), 'struct', bevel=0)
            emit(g_frustum_rect((TRX, 1.0, 13.0), (2.0, 2.0), (6.4, 5.0), 2.4), 'eq_blue')
            box((TRX, 1.0, 15.4), (6.4, 5.0, 3.4), 'eq_blue', bevel=0.08)                   # surge bin
            emit(g_frustum_rect((TRX, 1.0, 8.2), (1.6, 1.6), (4.6, 4.0), 1.6), 'steel')
            box((TRX, 1.0, 9.8), (4.6, 4.0, 2.0), 'steel', bevel=0.06)                      # weigh bin
            cyl((TRX, 1.0, 8.2), (TRX, 1.0, 5.6), 0.75, 'yellow_eq', seg=16)                 # telescopic chute
            box((TRX - 5.6, 1.0, 12.3), (3.0, 3.6, 2.6), 'white', bevel=0.08)               # loading cabin
            box((TRX - 4.08, 1.0, 13.1), (0.06, 3.0, 1.2), 'glass', bevel=0)
            for (sy, y) in ((-1, SIL[0][2]), (1, SIL[1][2])):                               # silo gates to the surge bin
                pipe([(TRX, y, SZ0 - 5.2), (TRX, y - sy * 5.0, SZ0 - 2.0 + 1.0), (TRX, 1.0 + sy * 2.0, 18.8)], 0.5, 'steel', seg=12, bend=1.0)


def wagon(y, loaded=True, ang=0.0):
    with xf((TRX, y, 0.95), math.pi / 2):
        L, W, Hh = 10.0, 3.1, 2.4
        for bx in (-3.4, 3.4):
            box((bx, 0, 0.0), (2.4, 2.0, 0.55), 'dark', bevel=0.05)
            for wx in (-0.9, 0.9):
                for sy in (-0.78, 0.78):
                    cyl((bx + wx, sy - 0.07, 0.0), (bx + wx, sy + 0.07, 0.0), 0.5, 'steel', seg=12)
        box((0, 0, 0.55), (L, W, 0.25), 'wagon', bevel=0.03)
        for (c, s) in (((0, -W / 2 + 0.06, 0.8), (L, 0.12, Hh)), ((0, W / 2 - 0.06, 0.8), (L, 0.12, Hh)),
                       ((-L / 2 + 0.06, 0, 0.8), (0.12, W, Hh)), ((L / 2 - 0.06, 0, 0.8), (0.12, W, Hh))):
            box(c, s, 'wagon', bevel=0.02)
        for k in range(7):
            for sy in (-1, 1):
                box((-4.5 + k * 1.5, sy * (W / 2 + 0.02), 0.8), (0.14, 0.1, Hh), 'wagon', bevel=0)
        if loaded:
            emit(g_ellipsoid((0, 0, 0.8 + Hh - 0.25), (4.8, 1.45, 0.75), 1), 'coalpile')
        for sx in (-L / 2 - 0.3, L / 2 + 0.3):
            box((sx, 0, 0.55), (0.6, 0.5, 0.35), 'dark', bevel=0)


def rail():
    with ctx(unit='silo'):
        with ctx(asset=None):
            emit(g_frustum_rect((TRX, 0, 0), (5.6, GY1 - GY0), (3.4, GY1 - GY0), 0.6), 'gravel')
            y = GY0 + 1
            while y < GY1 - 1:
                box((TRX, y, 0.6), (2.6, 0.26, 0.16), 'sleeper', bevel=0)
                y += 1.2
            for sx in (-0.75, 0.75):
                box((TRX + sx, 0, 0.76), (0.08, GY1 - GY0 - 2, 0.16), 'rail', bevel=0)
        # rake: empties to the south, loaded wagons past the chute, loco at the north end
        with ctx(asset=None):
            for k in range(8):
                wagon(-7.0 - k * 10.8, loaded=False)
            for k in range(5):
                wagon(9.0 + k * 10.8, loaded=True)
            with xf((TRX, 9.0 + 5 * 10.8 + 2.0, 0.95), math.pi / 2):
                for bx in (2.6, 16.0):
                    box((bx, 0, 0.0), (3.4, 2.2, 0.7), 'dark', bevel=0.05)
                box((9.4, 0, 0.7), (19.6, 3.0, 0.5), 'dark', bevel=0.04)
                box((10.4, 0, 1.2), (14.4, 2.6, 2.9), 'loco', bevel=0.1)
                box((2.0, 0, 1.2), (2.6, 3.0, 3.2), 'loco', bevel=0.1)
                box((0.72, 0, 3.0), (0.05, 2.4, 1.0), 'glass', bevel=0)
                box((10.4, 0, 2.2), (14.6, 2.62, 0.3), 'loco2', bevel=0)
        with ctx(asset='WB-01'):
            box((TRX, 72.0, 0.55), (4.6, 14.0, 0.2), 'concrete', bevel=0.03)
            for sy in (-7, 7):
                box((TRX - 2.4, 72 + sy, 0.6), (0.3, 0.3, 0.5), 'yellow_eq', bevel=0)
            box((TRX - 7.0, 72.0, 0), (3.2, 4.0, 2.8), 'white', bevel=0.08)
            box((TRX - 5.38, 72.0, 1.4), (0.05, 2.6, 0.9), 'glass', bevel=0)
            box((TRX - 7.0, 72.0, 2.8), (3.6, 4.4, 0.2), 'roof', bevel=0.03)


def services():
    # mist cannons at the ramp exits and the silos
    with ctx(unit='env', asset='MC-01'):
        for (x, y, rot) in ((-82, 74, -0.8), (28, -66, 2.4), (106, 36, -2.0)):
            z = hz(x, y)
            with xf((x, y, z), rot):
                box((0, 0, 0.5), (3.6, 2.0, 0.3), 'struct', bevel=0.03)
                for sy in (-0.9, 0.9):
                    cyl((-0.8, sy, 0.45), (-0.8, sy * 1.05, 0.45), 0.45, 'rubber', seg=10)
                box((-1.0, 0, 0.8), (1.4, 1.6, 1.2), 'motor', bevel=0.05)
                cyl((0.6, 0, 0.8), (0.6, 0, 2.2), 0.2, 'steel', seg=8)
                lathe(V((0.2, 0, 2.0)), [(0.75, 0), (0.75, 2.2), (0.55, 2.4)], 'white', ax=(math.cos(0.5), 0, math.sin(0.5)), seg=20, cap0=True)
    # ambient air quality stations
    with ctx(unit='env'):
        for (asset, x, y) in (('AQ-01', -40, -104), ('AQ-02', 100, -58)):
            with ctx(asset=asset), xf((x, y, hz(x, y))):
                box((0, 0, 0), (4.4, 3.2, 0.25), 'concrete', bevel=0.03)
                box((0, 0, 0.25), (3.4, 2.4, 2.6), 'white', bevel=0.08)
                box((0, 0, 2.85), (3.8, 2.8, 0.15), 'roof', bevel=0.02)
                cyl((1.2, 0.6, 3.0), (1.2, 0.6, 3.9), 0.12, 'steel', seg=8)           # PM inlets
                cyl((0.4, 0.6, 3.0), (0.4, 0.6, 3.7), 0.12, 'steel', seg=8)
                cyl((-1.8, -1.5, 0), (-1.8, -1.5, 10.0), 0.08, 'steel', seg=6)        # met mast
                box((-1.8, -1.5, 10.0), (1.4, 0.08, 0.08), 'steel', bevel=0)
                box((-0.4, -0.9, 3.0), (2.0, 1.2, 0.06), 'solar', bevel=0, rotz=0.0)
    # control room with the FMS dispatch and the safety system, LTE mast
    with ctx(unit='env', asset='SAF-01'):
        x, y = 74, -40
        box((x, y, 0), (18, 10, 0.3), 'concrete', bevel=0.04)
        box((x, y, 0.3), (16, 8.4, 4.0), 'white', bevel=0.1)
        box((x, y, 4.3), (16.6, 9.0, 0.3), 'roof', bevel=0.04)
        for k in range(5):
            box((x - 6 + k * 3, y - 4.22, 1.4), (2.0, 0.06, 1.6), 'glass', bevel=0)
        for k in range(3):
            box((x - 4 + k * 4, y + 2.0, 4.6), (1.6, 1.2, 0.9), 'steel', bevel=0.04)
        tx, ty = x + 11, y + 4
        for (dx, dy) in ((-1.2, -1.2), (1.2, -1.2), (-1.2, 1.2), (1.2, 1.2)):
            beam((tx + dx, ty + dy, 0), (tx + dx * 0.3, ty + dy * 0.3, 30), 0.18, 'steel')
        for k in range(8):
            zz = 2 + k * 3.5
            f = 1 - zz / 30 * 0.7
            beam((tx - 1.2 * f, ty - 1.2 * f, zz), (tx + 1.2 * f, ty + 1.2 * f, zz + 3.5), 0.06, 'steel')
            beam((tx + 1.2 * f, ty - 1.2 * f, zz), (tx - 1.2 * f, ty + 1.2 * f, zz + 3.5), 0.06, 'steel')
        for k in range(3):
            t = k * 2 * math.pi / 3
            box((tx + 0.7 * math.cos(t), ty + 0.7 * math.sin(t), 27.5), (0.3, 0.2, 1.6), 'white', bevel=0.03, rotz=t)
    # 132 kV substation
    with ctx(unit='power', asset='GRID-01'):
        x, y = 80, 98
        box((x, y, 0), (30, 20, 0.2), 'gravel', bevel=0)
        for (gx, gy) in ((x - 12, y - 6), (x - 12, y + 6)):
            for dz in (0,):
                beam((gx, gy, 0.2), (gx, gy, 14), 0.5, 'steel')
        beam((x - 12, y - 6, 14), (x - 12, y + 6, 14), 0.5, 'steel')
        for k, sx in enumerate((-4.0, 6.0)):
            with xf((x + sx, y + 2, 0.2)):
                box((0, 0, 0), (5.4, 3.4, 0.5), 'concrete', bevel=0.03)
                box((0, 0, 0.5), (4.2, 2.6, 3.6), 'xfmr', bevel=0.08, heat='xfmr')
                for j in range(6):
                    box((-2.4 + j * 0.95, -1.55, 0.8), (0.12, 0.5, 2.8), 'xfmr', bevel=0)
                for j in (-1.2, 0, 1.2):
                    cyl((j, 0.4, 4.1), (j, 0.4, 5.6), 0.12, 'porcelain', seg=8)
                cyl((-1.4, -0.9, 4.1), (1.4, -0.9, 4.1), 0.45, 'xfmr', seg=14)
            for j in (-1.2, 0, 1.2):
                pipe([(x + sx + j, y + 2.4, 5.6), (x + sx + j, y - 6, 11), (x - 12, y - 6 + 4 + j, 13.5)], 0.04, 'steel', seg=6)
        for k in range(3):
            box((x - 7 + k * 2.4, y - 6, 0.2), (0.6, 0.6, 2.2), 'steel', bevel=0)
            cyl((x - 7 + k * 2.4, y - 6, 2.4), (x - 7 + k * 2.4, y - 6, 4.2), 0.2, 'porcelain', seg=8)
        box((x + 10, y - 6, 0.2), (6, 4, 3.2), 'white', bevel=0.08)
        box((x + 10, y - 6, 3.4), (6.4, 4.4, 0.2), 'roof', bevel=0.02)
        for (a, b) in (((x - 12, y - 6, 14), (x - 40, y - 26, 22)), ((x - 12, y + 6, 14), (x - 40, y - 14, 22))):
            cyl(a, b, 0.04, 'steel', seg=4)


def trees():
    for (x, y, s) in ((-30, 92, 1.0), (-22, 100, 0.9), (60, 70, 1.1), (96, -96, 1.0), (104, -88, 0.85)):
        with ctx(unit='site', asset=None):
            cyl((x, y, 0), (x, y, 2.4 * s), 0.25 * s, 'trunk', seg=6)
            emit(g_ellipsoid((x, y, 4.2 * s), (2.4 * s, 2.4 * s, 2.6 * s), 1), 'foliage')


def build():
    mats()
    terrain()
    pit()
    chp()
    silos()
    rail()
    services()
    trees()


VIEWS = {
    'overview': ((-150, -230, 170), (-5, -5, -5), 30),
    'pit': ((-40, -120, 45), (-70, -15, -15), 30),
    'chp': ((60, 150, 80), (60, 40, 10), 30),
    'silo': ((60, -70, 50), (122, 2, 15), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'coalmine.glb'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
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
        _setup0 = render._setup

        def _small(samples):
            _setup0(samples)
            bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 640, 400
        render._setup = _small
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
