"""Shared parts for the energy and utility twins (solar, wind, BESS, EMS, battery plant, forge shop), built on lib.py.

Materials, the run() entry point (export, gltfpack, preview renders) and the parts that several of these plants use:
ground pad and road stubs, transformers, switchyard bays, overhead lines, control rooms, weather and met masts,
cabinets, pumps, chillers and cooling towers. Coordinates are the twin's: metres, x along the site, y across, z up.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, emit, ctx, xf, beam, material, new_panel,  # noqa: E402
                 g_box, g_icosphere, g_prism, build_objects)


def mats():
    material('wall', '#dfe2e5', 0.15, 0.55)          # insulated metal panel cladding
    material('wall2', '#c4c9ce', 0.2, 0.55)
    material('roof', '#b8bdc2', 0.1, 0.8)
    material('coping', '#9aa1a8', 0.5, 0.4)
    material('floor', '#d8dbde', 0.0, 0.7)
    material('louvre', '#5b636c', 0.4, 0.5)
    material('glass', '#4a5f74', 0.4, 0.12)
    material('steel', '#8e969f', 0.55, 0.45)
    material('galv', '#a9b0b6', 0.7, 0.38)           # galvanised steel
    material('struct', '#56616c', 0.35, 0.55)
    material('dark', '#353b43', 0.3, 0.6)
    material('black', '#202328', 0.2, 0.55)
    material('cabinet', '#e4e6e8', 0.15, 0.45)       # RAL 7035 enclosures
    material('cabdark', '#3a4048', 0.3, 0.5)
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors, brand blue
    material('teal', '#3d746d', 0.25, 0.45)
    material('green', '#4d7a69', 0.25, 0.45)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('copper', '#b87333', 1.0, 0.35)
    material('white', '#ebebe7', 0.05, 0.55)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('orange', '#d0743a', 0.2, 0.5)
    material('redband', '#a9473d', 0.1, 0.6)
    material('pv', '#1c2a44', 0.6, 0.18)             # module glass over cells
    material('pvframe', '#c9ced3', 0.8, 0.3)         # anodised aluminium
    material('blade', '#eef0ef', 0.05, 0.35)         # wind turbine GRP
    material('tower', '#e8eae9', 0.1, 0.4)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('sand', '#cdbb9a', 0.0, 1.0)            # desert ground
    material('soil', '#a99a7c', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('water', '#4d7f98', 0.1, 0.08)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('led', '#5fd0ff', 0.0, 0.4, emit=('#4cc3ff', 2.0))
    material('hot', '#f08a3c', 0.0, 0.5, emit=('#ff7a2a', 3.0))


# ---------------------------------------------------------------- helpers
def emit_m(geom, M, mat, **kw):
    """Emit a geometry after applying a local matrix (for tilted parts: lib's xf only turns about z)."""
    v, f, uv = geom
    emit(([M @ V(p) for p in v], f, uv), mat, **kw)


def tilted_box(c, s, ang, axis, mat, **kw):
    """Box of size s centred on c (centre, not base), turned by ang about the x or y axis through c."""
    M = Matrix.Translation(V(c)) @ Matrix.Rotation(ang, 4, axis) @ Matrix.Translation(V((0, 0, -s[2] / 2)))
    emit_m(g_box((0, 0, 0), s, 0), M, mat, **kw)


def ground(x0, y0, x1, y1, mat='sand', z=-0.3, h=0.3):
    with ctx(unit='site', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0, y1 - y0, h), 0), mat)


def pad(x0, y0, x1, y1, mat='gravel', h=0.06, **kw):
    emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, h), 0), mat, **kw)


_road_n = [0]


def road(p0, p1, w, mat='asphalt', z=0.04):
    """Straight road or track stub (axis aligned). Each one sits a few mm higher than the last, so crossings
    do not flicker."""
    _road_n[0] += 1
    with ctx(unit='site', asset=None):
        (x0, y0), (x1, y1) = p0, p1
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (max(w, abs(x1 - x0) + w), max(w, abs(y1 - y0) + w), z + 0.008 * _road_n[0]), 0), mat)


def tree(at, s=1.0):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.22 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.6 * s), 1.9 * s, 1, 1.15), 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.8 * s), 1.2 * s, 1, 1.1), 'foliage')


def fence(x0, y0, x1, y1, h=2.2, gate=None):
    """Chain link fence: posts every 3 m and a thin mesh band (one box per side)."""
    for (p0, p1) in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n = max(1, int(L / 3))
        for i in range(n + 1):
            t = i / n
            box((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, 0), (0.08, 0.08, h), 'galv', bevel=0)
        for z in (0.15, h * 0.55, h - 0.06):
            box(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z), (max(0.04, abs(p1[0] - p0[0])), max(0.04, abs(p1[1] - p0[1])), 0.05), 'galv', bevel=0)


# ---------------------------------------------------------------- electrical
def bushing(at, h, r=0.16, seg=10, mat='porcelain'):
    x, y, z = at
    n = max(3, int(h / 0.12))
    lathe((x, y, z), [(r * 0.9, 0)] + [(r * 1.6 if j % 2 else r, 0.08 + j * (h - 0.16) / n) for j in range(n)] + [(r * 0.5, h)], mat, seg=seg)


def transformer(at, s=1.0, rot=0.0, heat=None, fans=False, firewall=False, cover=False):
    """Oil-filled power transformer (ONAN / ONAF): tank, radiator banks, conservator, HV and LV bushings, cable box.
    Built at 1:1 for about 10 MVA; s scales it. cover=True makes the tank a cutaway cover (core shows as inner)."""
    with xf(at, rot, s):
        box((0, 0, 0), (6.4, 4.4, 0.5), 'concrete', bevel=0.04)
        kw = dict(heat=heat)
        if cover:
            kw['cut'] = 'cover'
        box((0, 0, 0.5), (4.6, 2.6, 3.2), 'xfmr', bevel=0.08, **kw)
        box((0, 0, 3.7), (4.8, 2.8, 0.18), 'xfmr', bevel=0.04, **kw)
        with ctx(heat=heat):
            for sy in (-1, 1):
                for k in range(9):
                    box((-1.9 + k * 0.475, sy * 1.85, 0.8), (0.07, 1.0, 2.6), 'xfmr', bevel=0)
                for z in (0.7, 3.35):
                    box((0, sy * 1.85, z), (4.3, 1.0, 0.1), 'xfmr', bevel=0)
                if fans:
                    for k in (-1.1, 1.1):
                        lathe((k, sy * 1.85, 0.25), [(0.0, 0.0), (0.42, 0.0), (0.42, 0.22), (0.0, 0.22)], 'dark', seg=16)
        cyl((-1.9, 0.95, 4.9), (1.0, 0.95, 4.9), 0.4, 'xfmr', seg=18)                   # conservator
        for dx in (-1.6, 0.6):
            box((dx, 0.95, 3.88), (0.12, 0.12, 0.7), 'struct', bevel=0)
        pipe([(-0.2, 0.95, 4.6), (-0.2, 0.6, 3.9)], 0.05, 'xfmr', seg=6)
        for k in range(3):
            bushing((-1.2 + k * 1.2, -0.6, 3.88), 2.0, 0.15)
            bushing((1.9, -0.8 + k * 0.8, 3.88), 0.7, 0.1, seg=8)
        box((2.6, 0, 1.1), (0.6, 2.2, 2.2), 'xfmr', bevel=0.04)                         # LV cable box
        box((-2.55, -1.2, 0.8), (0.4, 0.45, 0.9), 'cabinet', bevel=0.02)                  # marshalling box
        cyl((-2.35, 0.4, 2.5), (-2.6, 0.4, 2.5), 0.18, 'white', seg=12)                   # OTI / WTI dials
        if firewall:
            box((0, 3.6, 0), (7.6, 0.4, 6.0), 'concrete2', bevel=0.04)


def transformer_core(at, s=1.0, rot=0.0, heat_oil=None, heat_wind=None):
    """Core and windings for the cutaway of transformer(cover=True): three limbs, yokes, LV and HV coils."""
    with xf(at, rot, s):
        with ctx(cut='inner'):
            for x in (-1.4, 0.0, 1.4):
                box((x, 0, 0.75), (0.5, 0.5, 2.7), 'steel', bevel=0.02)
                lathe((x, 0, 1.0), [(0.36, 0), (0.48, 0), (0.48, 2.2), (0.36, 2.2)], 'copper', seg=24, cap0=True, cap1=True, heat=heat_wind)
                lathe((x, 0, 0.95), [(0.52, 0), (0.62, 0), (0.62, 2.3), (0.52, 2.3)], 'copper', seg=24, cap0=True, cap1=True, heat=heat_wind)
            for z in (0.6, 3.25):
                box((0, 0, z), (3.4, 0.5, 0.45), 'steel', bevel=0.02)
            box((0, 0, 0.5), (4.4, 2.4, 0.08), 'dark', bevel=0, heat=heat_oil)


def lattice_post(at, h, w=0.8, mat='galv'):
    x, y = at
    a = w / 2
    for dx in (-a, a):
        for dy in (-a, a):
            beam((x + dx, y + dy, 0), (x + dx * 0.6, y + dy * 0.6, h), 0.1, mat)
    z = 0.0
    while z < h - 1:
        beam((x - a, y - a, z), (x + a * 0.9, y - a * 0.9, z + 1.2), 0.05, mat)
        beam((x - a, y + a, z), (x + a * 0.9, y + a * 0.9, z + 1.2), 0.05, mat)
        z += 1.2


def gantry(x, y0, y1, h):
    lattice_post((x, y0), h)
    lattice_post((x, y1), h)
    beam((x, y0, h), (x, y1, h), 0.5, 'galv')


def hv_bay(x, y, k=3, pitch=2.4, flow=None, xlen=10.0):
    """Outdoor HV bay along +x from x: lightning arresters, CT, SF6 breaker, isolator; 3 phases across y."""
    for i in range(k):
        yy = y + (i - (k - 1) / 2) * pitch
        for (dx, hh, top, r) in ((0.0, 2.6, 1.4, 0.15), (2.4, 2.4, 1.6, 0.17), (4.8, 2.6, 2.0, 0.18), (7.2, 3.0, 1.1, 0.13)):
            box((x + dx, yy, 0.1), (0.4, 0.4, hh), 'galv', bevel=0.02)
            bushing((x + dx, yy, hh + 0.1), top, r)
        box((x + 4.8, yy, 2.7 + 2.0), (0.7, 0.55, 0.55), 'galv', bevel=0.04)             # breaker head
        box((x + 4.8, yy - 0.7, 0.9), (0.6, 0.4, 1.0), 'cabinet', bevel=0.02)             # mechanism box
        f = flow if i == (k - 1) // 2 else None
        pipe([(x - 1.0, yy, 4.0), (x, yy, 4.0), (x + 2.4, yy, 4.0), (x + 4.8, yy, 4.7), (x + 7.2, yy, 4.1), (x + xlen, yy, 4.6)], 0.045, 'dark', seg=6, bend=0.3, flow=f)


def line_tower(at, h=26.0, arm=4.5, rot=0.0):
    """Transmission line lattice tower with three cross-arms (double circuit outline)."""
    with xf((at[0], at[1], 0), rot):
        b = 2.2
        for dx in (-b, b):
            for dy in (-b, b):
                beam((dx, dy, 0), (dx * 0.25, dy * 0.25, h), 0.16, 'galv')
        z = 0.0
        while z < h - 2:
            t0, t1 = 1 - 0.75 * z / h, 1 - 0.75 * (z + 2.6) / h
            for s in (-1, 1):
                beam((-b * t0, s * b * t0, z), (b * t1, s * b * t1, z + 2.6), 0.07, 'galv')
                beam((s * b * t0, -b * t0, z), (s * b * t1, b * t1, z + 2.6), 0.07, 'galv')
            z += 2.6
        for k, zz in enumerate((h * 0.62, h * 0.78, h * 0.94)):
            a = arm * (1.0 - 0.15 * k)
            beam((0, -a, zz), (0, a, zz), 0.22, 'galv')
            for s in (-1, 1):
                lathe((0, s * (a - 0.2), zz - 1.4), [(0.08, 0)] + [(0.16 if j % 2 else 0.09, 0.1 + j * 0.1) for j in range(12)] + [(0.05, 1.4)], 'glass', seg=8)
        cyl((0, 0, h), (0, 0, h + 2.0), 0.1, 'galv', seg=6)


def pole_line(pts, h=10.0, flow='power', span=None, mat='concrete'):
    """33 kV overhead line: concrete poles with a cross-arm, three conductors between them (the middle one carries
    the flow stripes). pts are the pole positions (x, y)."""
    P = [V((x, y, 0)) for x, y in pts]
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)])
        d = V((d.x, d.y, 0)).normalized() if d.length > 1e-6 else V((1, 0, 0))
        nrm = V((-d.y, d.x, 0))
        lathe((p.x, p.y, 0), [(0.2, 0), (0.12, h)], mat, seg=8, cap1=True)
        beam(p + nrm * -1.2 + V((0, 0, h - 0.4)), p + nrm * 1.2 + V((0, 0, h - 0.4)), 0.12, 'galv')
        for o in (-1.0, 0.0, 1.0):
            q = p + nrm * o + V((0, 0, h - 0.3 + (0.5 if o == 0 else 0)))
            lathe(tuple(q), [(0.07, 0), (0.12, 0.08), (0.07, 0.16), (0.12, 0.24), (0.05, 0.36)], 'porcelain', seg=8)
    for o in (-1.0, 0.0, 1.0):
        path = []
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)])
            d = V((d.x, d.y, 0)).normalized() if d.length > 1e-6 else V((1, 0, 0))
            nrm = V((-d.y, d.x, 0))
            z = h + 0.05 + (0.5 if o == 0 else 0)
            if i:
                a = path[-1]
                b = p + nrm * o + V((0, 0, z))
                mid = (a + b) / 2 - V((0, 0, min(1.2, (b - a).length * 0.02)))
                path.append(mid)
            path.append(p + nrm * o + V((0, 0, z)))
        pipe([tuple(q) for q in path], 0.035 if o else 0.06, 'dark', seg=6, bend=0, flow=flow if o == 0 else None)


def control_room(x0, y0, x1, y1, h=4.2, mat='wall', door=True, cover=False):
    """Single storey brick-and-plaster control room / switch room with a flat roof, windows and a door."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box((cx, cy, 0), (x1 - x0 + 0.6, y1 - y0 + 0.6, 0.4), 'concrete', bevel=0.04)
    if cover:
        box((cx, cy, 0.4), (x1 - x0, y1 - y0, 0.8), mat, bevel=0.05)
        with ctx(cut='cover'):
            box((cx, cy, 1.2), (x1 - x0, y1 - y0, h - 1.2), mat, bevel=0.05)
            box((cx, cy, h + 0.4), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.35), 'coping', bevel=0.04)
            _windows(x0, y0, x1, y1, h)
    else:
        box((cx, cy, 0.4), (x1 - x0, y1 - y0, h), mat, bevel=0.05)
        box((cx, cy, h + 0.4), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.35), 'coping', bevel=0.04)
        _windows(x0, y0, x1, y1, h)
    if door:
        box((x0 + 1.6, y0 - 0.03, 0.4), (1.4, 0.1, 2.3), 'cabdark', bevel=0)
        box((x0 + 1.6, y0 - 0.9, 2.9), (2.0, 1.8, 0.15), 'coping', bevel=0.02)
    box((x1 - 1.6, cy, h + 0.75), (1.4, 1.0, 0.7), 'cabinet', bevel=0.04)               # roof AC condenser


def _windows(x0, y0, x1, y1, h):
    n = max(1, int((x1 - x0) / 3.2))
    for k in range(n):
        x = x0 + (k + 0.5) * (x1 - x0) / n
        if k == 0:
            continue
        for y, s in ((y0, -1), (y1, 1)):
            box((x, y + s * 0.02, 1.4), (1.4, 0.1, 1.3), 'glass', bevel=0)


def cabinet(c, s, mat='cabinet', face=(0, -1), vents=True, **kw):
    """Floor standing enclosure with a door seam, handle and vent grilles on the face side."""
    box(c, s, mat, bevel=0.025, **kw)
    x, y, z = c
    fx, fy = face
    if fy:
        yy = y + fy * (s[1] / 2 + 0.005)
        box((x, yy, z + 0.1), (0.02, 0.02, s[2] - 0.2), 'dark', bevel=0, **kw)
        box((x + s[0] * 0.18, yy + fy * 0.02, z + s[2] * 0.5), (0.04, 0.04, 0.22), 'dark', bevel=0, **kw)
        if vents:
            for zz in (z + 0.25, z + s[2] - 0.55):
                box((x - s[0] * 0.25, yy, zz), (s[0] * 0.3, 0.03, 0.3), 'louvre', bevel=0, **kw)
    else:
        xx = x + fx * (s[0] / 2 + 0.005)
        box((xx, y, z + 0.1), (0.02, 0.02, s[2] - 0.2), 'dark', bevel=0, **kw)
        box((xx + fx * 0.02, y + s[1] * 0.18, z + s[2] * 0.5), (0.04, 0.04, 0.22), 'dark', bevel=0, **kw)
        if vents:
            for zz in (z + 0.25, z + s[2] - 0.55):
                box((xx, y - s[1] * 0.25, zz), (0.03, s[1] * 0.3, 0.3), 'louvre', bevel=0, **kw)


def weather_mast(at, h=10.0, asset=None):
    """Weather station: galvanised mast with pyranometers (GHI and plane of array), anemometer and vane, temperature
    shield, PV-powered logger box; module back-sheet sensor on a sample panel."""
    x, y = at
    with ctx(asset=asset):
        box((x, y, 0), (1.2, 1.2, 0.3), 'concrete', bevel=0.03)
        lathe((x, y, 0.3), [(0.09, 0), (0.07, h)], 'galv', seg=10, cap1=True)
        beam((x - 1.0, y, h - 0.6), (x + 1.0, y, h - 0.6), 0.06, 'galv')
        for dx in (-1.0, 1.0):
            lathe((x + dx, y, h - 0.55), [(0.1, 0), (0.1, 0.06), (0.06, 0.08), (0.0, 0.16)], 'white', seg=12, cap0=True)
        cyl((x, y, h), (x, y, h + 0.5), 0.02, 'galv', seg=6)
        for k in range(3):
            t = k * 2 * math.pi / 3
            p = V((x + 0.18 * math.cos(t), y + 0.18 * math.sin(t), h + 0.5))
            beam((x, y, h + 0.5), tuple(p), 0.015, 'dark')
            emit(g_icosphere(tuple(p), 0.05, 1), 'dark')
        box((x, y + 0.25, h + 0.2), (0.02, 0.4, 0.15), 'dark', bevel=0)
        for k in range(5):
            lathe((x + 0.25, y, h - 2.2 + k * 0.07), [(0.11, 0), (0.08, 0.05)], 'white', seg=10)
        box((x, y - 0.25, 1.4), (0.5, 0.25, 0.6), 'cabinet', bevel=0.02)
        tilted_box((x, y - 0.6, 2.6), (0.7, 0.5, 0.04), -0.5, 'X', 'pv')
        # sample module with the back-sheet sensor
        tilted_box((x + 1.6, y, 1.2), (1.1, 1.9, 0.05), 0.4, 'Y', 'pv')
        for dy in (-0.6, 0.6):
            box((x + 1.6, y + dy, 0), (0.06, 0.06, 1.1), 'galv', bevel=0)


def soiling_station(at, asset=None):
    """Soiling station: two reference modules (one cleaned daily, one left dirty) and two reference cells on a frame,
    with the logger."""
    x, y = at
    with ctx(asset=asset):
        box((x, y, 0), (3.2, 1.6, 0.2), 'concrete', bevel=0.03)
        for dx in (-1.4, 1.4):
            for dy in (-0.5, 0.5):
                box((x + dx, y + dy, 0.2), (0.07, 0.07, 1.0 + (0.4 if dy > 0 else 0)), 'galv', bevel=0)
        for dx, m in ((-0.75, 'pv'), (0.75, 'soil')):
            tilted_box((x + dx, y, 1.5), (1.3, 1.1, 0.05), -0.35, 'X', m)
        for dx in (-0.3, 0.3):
            tilted_box((x + dx, y - 0.75, 1.0), (0.18, 0.18, 0.04), -0.35, 'X', 'pv')
        box((x + 1.9, y, 0.2), (0.5, 0.3, 0.7), 'cabinet', bevel=0.02)


# ---------------------------------------------------------------- mechanical
def motor(p0, ax, ln, r, mat='blue'):
    """TEFC motor: finned body, end bells, fan cowl, terminal box."""
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=20, cap0=True, cap1=True)
    for k in range(7):
        t = 0.16 + k * 0.1
        lathe(p0, [(r * 1.08, ln * t), (r * 1.08, ln * t + ln * 0.03)], mat, ax=a, seg=20)
    cyl(p0 - a * 0.2 * ln, p0, r * 0.2, 'steel', seg=12)
    box(tuple(p0 + a * ln * 0.5 + V((0, 0, r * 0.85))), (r * 0.7, r * 0.6, r * 0.45), mat, bevel=0.03)


def pump_h(at, rot=0.0, s=1.0, mat='blue'):
    """End suction pump on a base frame with its motor along +x (local)."""
    with xf(at, rot, s):
        box((0.6, 0, 0), (2.6, 0.9, 0.2), 'dark', bevel=0.03)
        lathe((-0.3, 0, 0.55), [(0.2, -0.22), (0.36, -0.18), (0.38, 0.05), (0.3, 0.22)], 'steel', ax=(0, 1, 0), seg=18, cap0=True, cap1=True)
        cyl((-0.75, 0, 0.55), (-0.3, 0, 0.55), 0.14, 'steel', seg=12)
        cyl((-0.3, 0, 0.88), (-0.3, 0, 1.25), 0.11, 'steel', seg=12)
        lathe((-0.75, 0, 0.55), [(0.24, -0.03), (0.24, 0.03)], 'steel', ax=(1, 0, 0), seg=12, cap0=True, cap1=True)
        box((0.15, 0, 0.2), (0.4, 0.5, 0.35), 'steel', bevel=0.02)
        cyl((0.05, 0, 0.55), (0.45, 0, 0.55), 0.12, 'yellow', seg=10)                    # coupling guard
        motor((0.5, 0, 0.55), (1, 0, 0), 1.1, 0.32, mat)


def fanblade(c, t, r0, r1, w):
    verts = []
    for i, r in enumerate((r0, r1)):
        tw = 0.45 - 0.2 * i
        d = V((math.cos(t), math.sin(t), 0))
        tn = V((-math.sin(t), math.cos(t), 0))
        a = tn * math.cos(tw) * (w / 2) + V((0, 0, 1)) * math.sin(tw) * (w / 2)
        p = V(c) + d * r
        verts += [p - a, p + a]
    return verts, [(0, 1, 3, 2), (2, 3, 1, 0)], None


def tower_cell(asset, x, y, w=7.0, d=7.0, h=5.5, heat='ct', spin=2.0, unit=None, cover=False):
    """Induced draft FRP cooling tower cell: casing with louvres on two sides, fan deck, fan stack, motor and fan."""
    with ctx(asset=asset, **({'unit': unit} if unit else {})):
        box((x, y, 0), (w + 0.8, d + 0.8, 0.9), 'concrete', bevel=0.05)                  # basin
        emit(g_box((x, y, 0.88), (w + 0.2, d + 0.2, 0.04), 0), 'water')
        kw = dict(heat=heat)
        if cover:
            kw['cut'] = 'cover'
        box((x, y, 0.9), (w, d, h), 'white', bevel=0.05, **kw)
        for sx in (-1, 1):
            for k in range(6):
                box((x + sx * (w / 2 + 0.02), y, 1.2 + k * 0.42), (0.1, d - 0.8, 0.2), 'louvre', bevel=0, **({'cut': 'cover'} if cover else {}))
        if cover:
            # fill pack and spray header inside
            with ctx(cut='inner'):
                for k in range(8):
                    box((x, y, 1.6 + k * 0.35), (w - 0.6, d - 0.6, 0.12), 'teal', bevel=0, heat=heat)
                for k in range(5):
                    cyl((x - w / 2 + 0.8, y - d / 2 + 0.8 + k * (d - 1.6) / 4, h - 0.4), (x + w / 2 - 0.8, y - d / 2 + 0.8 + k * (d - 1.6) / 4, h - 0.4), 0.07, 'pvframe', seg=8)
        box((x, y, 0.9 + h), (w + 0.2, d + 0.2, 0.25), 'white', bevel=0.04)             # fan deck
        r = min(w, d) * 0.42
        lathe((x, y, 1.15 + h), [(r, 0.0), (r, 0.3), (r * 0.93, 0.7), (r * 0.95, 1.8), (r * 1.03, 2.3)], 'white', seg=36)
        box((x + r * 0.75, y + r * 0.85, 1.15 + h), (0.9, 0.7, 0.7), 'blue', bevel=0.04)
        with ctx(spin=f'y:{spin}', origin=(x, y, h + 2.4), name=f'{asset}.fan.{x:g}.{y:g}'):
            cyl((x, y, h + 2.2), (x, y, h + 2.6), 0.4, 'dark', seg=14)
            for b in range(6):
                emit(fanblade((x, y, h + 2.4), b * 2 * math.pi / 6, 0.4, r * 0.9, 0.5), 'steel')
        for dy in (-1, 1):
            box((x, y + dy * (d / 2 + 0.1), 1.15 + h), (w + 0.2, 0.05, 1.0), 'yellow', bevel=0)
        for dx in (-1, 1):
            box((x + dx * (w / 2 + 0.1), y, 1.15 + h), (0.05, d + 0.2, 1.0), 'yellow', bevel=0)


def chiller(asset, xc, yc, s=1.0, rot=0.0, heat_e='chw', heat_c='cond'):
    """Water-cooled centrifugal chiller (about 600 TR at s=1): evaporator and condenser shells, compressor and
    motor, VFD and control panel. Evaporator nozzles at local +x, condenser at local -x."""
    with xf((xc, yc, 0), rot, s), ctx(asset=asset):
        box((0, 0, 0), (6.6, 3.2, 0.2), 'concrete', bevel=0.04)
        box((0, 0, 0.2), (6.0, 2.7, 0.18), 'dark', bevel=0.02)
        for sx in (-2.2, 2.2):
            for sy in (-0.7, 0.7):
                box((sx, sy, 0.38), (0.4, 1.0, 0.5), 'dark', bevel=0.02)
        prof = lambda r, L: [(0.0, -0.32), (r * 0.7, -0.3), (r * 0.98, -0.12), (r, 0.0), (r, L), (r * 0.98, L + 0.12), (r * 0.7, L + 0.3), (0.0, L + 0.32)]  # noqa: E731
        lathe((-2.7, -0.7, 1.05), prof(0.62, 5.4), 'blue', ax=(1, 0, 0), seg=28, heat=heat_e)
        lathe((-2.7, 0.72, 1.12), prof(0.56, 5.4), 'blue', ax=(1, 0, 0), seg=28, heat=heat_c)
        for x in (-2.72, 2.72):
            for (y, r, z) in ((-0.7, 0.66, 1.05), (0.72, 0.6, 1.12)):
                lathe((x, y, z), [(r + 0.05, -0.05), (r + 0.05, 0.05)], 'dark', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        lathe((-1.9, 0, 2.25), [(0.2, -0.1), (0.42, 0.0), (0.44, 0.1), (0.44, 1.5), (0.4, 1.6), (0.15, 1.7)], 'teal', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
        for k in range(6):
            lathe((-1.9, 0, 2.25), [(0.47, 0.2 + k * 0.22), (0.47, 0.26 + k * 0.22)], 'teal', ax=(1, 0, 0), seg=24)
        lathe((-0.2, 0, 2.25), [(0.3, 0.0), (0.72, 0.1), (0.78, 0.35), (0.72, 0.62), (0.3, 0.72)], 'blue', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        pipe([(0.5, 0, 2.25), (1.3, 0, 2.25), (1.3, -0.7, 1.6)], 0.28, 'blue', seg=16, bend=0.5)
        pipe([(-0.1, 0.6, 2.4), (-0.1, 0.72, 1.6)], 0.22, 'blue', seg=16, bend=0.3)
        box((-1.2, 0, 1.75), (2.6, 0.5, 0.2), 'dark', bevel=0.02)
        box((2.0, 1.55, 0.2), (1.6, 0.5, 1.9), 'cabdark', bevel=0.03)                    # VFD
        box((-2.0, 1.5, 0.2), (0.8, 0.4, 1.5), 'cabinet', bevel=0.03)
        box((-2.0, 1.71, 1.0), (0.4, 0.02, 0.25), 'glass', bevel=0)


def tank_v(at, r, h, mat='white', roof=0.4, legs=0.0, cone=0.0, heat=None, seg=32):
    """Vertical tank: optional cone bottom on legs, shell with weld bands, domed roof, ladder."""
    x, y, z0 = at
    z = z0 + legs
    if legs:
        for k in range(4):
            t = math.pi / 4 + k * math.pi / 2
            box((x + r * 0.8 * math.cos(t), y + r * 0.8 * math.sin(t), z0), (0.16, 0.16, legs + cone * 0.5), 'struct', bevel=0)
    prof = []
    if cone:
        prof += [(0.15, z - cone + 0.0 - z0), (r, z - z0)]
    else:
        prof += [(0.0, z - z0), (r, z - z0)]
    prof += [(r, z + h - z0), (r * 0.7, z + h + roof * 0.7 - z0), (0.0, z + h + roof - z0)]
    lathe((x, y, z0), prof, mat, seg=seg, cap0=bool(cone), heat=heat)
    for k in range(1, int(h / 1.6) + 1):
        lathe((x, y, z + k * h / (int(h / 1.6) + 1)), [(r + 0.02, 0), (r + 0.02, 0.05)], 'steel', seg=seg)
    if h > 3:
        for dy in (-0.22, 0.22):
            box((x + r + 0.15, y + dy, z), (0.04, 0.04, h), 'yellow', bevel=0)


# ---------------------------------------------------------------- export and preview renders
def run(build, views, default_out, collection='Plant'):
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else default_out
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new(collection)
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
        subprocess.run(['npx', '--yes', 'gltfpack@0.25.0', '-i', raw, '-o', os.path.abspath(out), '-cc', '-kn', '-ke', '-km', '-vp', '16'], check=True)
        os.remove(raw)
    print('wrote', out, os.path.getsize(out) // 1024, 'KB')
    if renders:
        import render
        render.VIEWS = views
        setup = render._setup

        def small(samples):
            # previews stay small: several builders share the CPUs
            setup(samples)
            sc = bpy.context.scene
            sc.render.resolution_x, sc.render.resolution_y = 640, 400
        render._setup = small
        render.previews(objs, renders, args)


# ---------------------------------------------------------------- buildings
def shed(x0, y0, x1, y1, h, ridge=1.2, bay=6.0, door=None, unit=None, dado=1.2, windows=True, roof_cover=True):
    """Steel portal frame shed: slab, columns, block dado wall, cladding above it and a pitched roof.
    In cutaway the roof goes and each cladding wall hides when it faces the camera (cover with outward n), so the far
    walls stay as the inside of the building. door: (x centre, width, height) of a roller shutter on the -y side."""
    kw = {'unit': unit} if unit else {}
    with ctx(asset=None, **kw):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        box((cx, cy, -0.05), (W + 0.6, D + 0.6, 0.2), 'floor', bevel=0.03)
        for (c, s, n) in (((cx, y0, 0), (W, 0.25, h), (0, -1, 0)), ((cx, y1, 0), (W, 0.25, h), (0, 1, 0)),
                          ((x0, cy, 0), (0.25, D, h), (-1, 0, 0)), ((x1, cy, 0), (0.25, D, h), (1, 0, 0))):
            box((c[0], c[1], 0.15), (s[0], s[1], dado - 0.15), 'concrete2', bevel=0.02)
            with ctx(cut='cover', panel=new_panel(), n=n):
                box((c[0], c[1], dado), (s[0], s[1], h - dado), 'wall', bevel=0.04)
                along = abs(n[1]) > 0.5
                L = W if along else D
                k = max(1, int(L / bay))
                for i in range(k + 1):
                    t = (x0 if along else y0) + i * L / k
                    p = (t, c[1] + n[1] * 0.17, 0) if along else (c[0] + n[0] * 0.17, t, 0)
                    box(p, (0.3, 0.12, h) if along else (0.12, 0.3, h), 'struct', bevel=0)
                if windows:
                    if along:
                        box((cx, c[1] + n[1] * 0.14, h - 1.6), (W - 2, 0.06, 0.9), 'glass', bevel=0)
                    else:
                        box((c[0] + n[0] * 0.14, cy, h - 1.6), (0.06, D - 2, 0.9), 'glass', bevel=0)
                if door and n[1] < 0:
                    box((door[0], y0 - 0.16, 0.0), (door[1], 0.08, door[2]), 'louvre', bevel=0)
                    box((door[0], y0 - 0.35, door[2]), (door[1] + 0.4, 0.5, 0.3), 'coping', bevel=0.02)
        rk = dict(cut='cover', panel=new_panel()) if roof_cover else {}
        with ctx(**rk):
            ov = 0.4
            emit(([V((x0 - ov, y0 - ov, h)), V((x1 + ov, y0 - ov, h)), V((x1 + ov, cy, h + ridge)), V((x0 - ov, cy, h + ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x1 + ov, y1 + ov, h)), V((x0 - ov, y1 + ov, h)), V((x0 - ov, cy, h + ridge)), V((x1 + ov, cy, h + ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x0 - ov, y0 - ov, h - 0.02)), V((x0 - ov, y1 + ov, h - 0.02)), V((x1 + ov, y1 + ov, h - 0.02)), V((x1 + ov, y0 - ov, h - 0.02))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x0, y0, h)), V((x0, cy, h + ridge)), V((x0, y1, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x1, y1, h)), V((x1, cy, h + ridge)), V((x1, y0, h))], [(0, 1, 2)], None), 'wall')
            k = max(1, int(W / 8))
            for i in range(k):
                box((x0 + (i + 0.5) * W / k, cy, h + ridge - 0.1), (1.2, 1.2, 0.7), 'coping', bevel=0.05)


def dg_set(asset, x, y, rot=0.0, s=1.0, heat='dg', unit=None):
    """Containerised DG set: plinth, acoustic enclosure with louvres, radiator end, roof silencer and stack."""
    kw = {'unit': unit} if unit else {}
    with xf((x, y, 0), rot, s), ctx(asset=asset, **kw):
        box((0, 0, 0), (3.6, 9.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.9, 8.2, 2.8), 'cabinet', bevel=0.05, heat=heat)
        box((0, 0, 3.08), (3.0, 8.3, 0.1), 'cabinet', bevel=0.02)
        box((0, 0, 0.3), (2.94, 8.24, 0.3), 'blue', bevel=0)
        for sx in (-1, 1):
            for k in range(6):
                box((sx * 1.47, -3.6 + k * 1.44, 0.6), (0.04, 0.1, 2.4), 'cabinet', bevel=0)
            box((sx * 1.48, -2.0, 1.0), (0.05, 1.8, 1.4), 'louvre', bevel=0)
        box((0, 4.12, 0.6), (2.5, 0.06, 2.2), 'louvre', bevel=0)
        box((0, -4.12, 0.8), (1.4, 0.06, 1.4), 'louvre', bevel=0)
        lathe((0, -2.4, 3.6), [(0.0, -0.1), (0.42, 0.0), (0.44, 0.1), (0.44, 3.4), (0.42, 3.5), (0.0, 3.6)], 'steel', ax=(0, 1, 0), seg=16)
        pipe([(0, 1.0, 3.6), (0, 1.4, 3.6), (0, 1.4, 6.2)], 0.18, 'steel', seg=12, bend=0.3)
        for dy in (-1.8, 0.6):
            box((0, dy, 3.18), (0.8, 0.22, 0.3), 'struct', bevel=0)


def hut_cover(x0, y0, x1, y1, h, mat='wall', unit=None):
    """Small plant room whose walls and roof all hide in cutaway (n per wall), with a door on -y."""
    kw = {'unit': unit} if unit else {}
    with ctx(asset=None, **kw):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.2), 'concrete', bevel=0.03)
        for (c, s, n) in (((cx, y0, 0.2), (x1 - x0, 0.2, h), (0, -1, 0)), ((cx, y1, 0.2), (x1 - x0, 0.2, h), (0, 1, 0)),
                          ((x0, cy, 0.2), (0.2, y1 - y0, h), (-1, 0, 0)), ((x1, cy, 0.2), (0.2, y1 - y0, h), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, mat, bevel=0.03)
                if n[1] < 0:
                    box((x0 + 1.2, y0 - 0.12, 0.2), (1.0, 0.06, 2.2), 'cabdark', bevel=0)
        with ctx(cut='cover', panel=new_panel()):
            box((cx, cy, h + 0.2), (x1 - x0 + 0.3, y1 - y0 + 0.3, 0.25), 'coping', bevel=0.03)
