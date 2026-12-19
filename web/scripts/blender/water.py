"""Talegaon water complex (Indrayani Jal Seva): the 3D twin model, built with Blender (bpy), one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/water.py --out web/public/models/water.glb [--pack] [--renders DIR]

Same asset ids as demos/water.js. Three plants on one site:
WTP (north): river intake with raw water pumps RWP-01..03 and the quality station, the chemical house DOS-01 and flash
mixer, clariflocculators CLF-01 and CLF-02, the filter house with rapid sand filters RSF-01..08, the clear water
reservoir CWR-01 with its chlorinator, the distribution pump house DP-01..04 and the service reservoir for the city
network NET-01.
STP (south-west): inlet screens and grit SCR-01, four SBR basins, the blower house BL-01..03, the tertiary UF for reuse,
the sludge thickener and centrifuge SLD-01 and the outlet OCEMS.
CETP (south-east): equalisation EQ-01, DAF-01, the biological reactor with MBR BIO-01, the outlet OCEMS, the RO shed
with RO-01 and RO-02 and the five-effect evaporator MEE-01. The 22 kV incomer GRID-01 is at the gate.

Cutaway: building walls and roofs, the clear water reservoir roof, the tank walls facing the camera and the water
surfaces open to show filter beds, diffuser grids, sludge blankets, pumps, blowers and membranes.
"""
import math
import os
import sys

import bpy  # noqa: F401
import bmesh  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_frustum_rect, g_poly, g_icosphere, build_objects)

RIVER_X = -128.0
CLF = [('CLF-01', -62.0, 48.0), ('CLF-02', -18.0, 48.0)]
CR, CH, CW = 17.0, 4.6, 4.0          # clariflocculator radius, wall height, water level
FH = (8.0, 30.0, 58.0, 70.0)          # filter house x0, y0, x1, y1
CWR = (66.0, 34.0, 104.0, 64.0)       # clear water reservoir
PH = (66.0, 80.0, 104.0, 96.0)        # distribution pump house
SBR_X = [-96.0, -72.0, -48.0, -24.0]  # SBR basin centres (x); y -100..-72
SBR_Y0, SBR_Y1 = -100.0, -72.0


def mats():
    material('lawn', '#a9b38f', 0.0, 1.0)
    material('ground', '#c9c2b0', 0.0, 0.95)
    material('asphalt', '#5b5e63', 0.0, 0.9)
    material('concrete', '#c6c3bb', 0.0, 0.88)
    material('concrete2', '#aeaaa2', 0.0, 0.9)
    material('river', '#5f7f86', 0.15, 0.12)
    material('bank', '#9b9277', 0.0, 1.0)
    material('water_raw', '#8a7c5f', 0.1, 0.12)
    material('water_c', '#5f97a8', 0.15, 0.08)
    material('water_t', '#3f7fae', 0.15, 0.06)
    material('murky', '#7d6f55', 0.1, 0.2)
    material('sewage', '#7b6c52', 0.1, 0.2)
    material('aer', '#b6c3bd', 0.05, 0.35)
    material('effl', '#8b6f52', 0.1, 0.2)
    material('sludge', '#5e4d3a', 0.0, 0.7)
    material('foam', '#e3e8e4', 0.0, 0.6)
    material('sand', '#d6c49a', 0.0, 0.95)
    material('white', '#eceae4', 0.05, 0.5)
    material('wall', '#dfe2e3', 0.2, 0.55)
    material('wall2', '#c7ccd1', 0.25, 0.5)
    material('roof', '#8f9ba7', 0.5, 0.45)
    material('glass', '#33475c', 0.4, 0.12)
    material('steel', '#8e969f', 0.55, 0.45)
    material('ss', '#b8bec5', 0.85, 0.28)
    material('struct', '#56616c', 0.35, 0.55)
    material('grating', '#868e96', 0.5, 0.6)
    material('dark', '#353b43', 0.3, 0.6)
    material('motor', '#3b5d8c', 0.25, 0.45)
    material('pump_g', '#3d746d', 0.25, 0.45)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('red', '#a9473d', 0.1, 0.6)
    material('pipe_b', '#3e6f9e', 0.3, 0.45)         # treated water (blue)
    material('pipe_g', '#5f8b73', 0.3, 0.5)          # clarified / reuse
    material('pipe_br', '#7a5f45', 0.25, 0.55)       # raw water, sewage, sludge
    material('pipe_air', '#b9c1c9', 0.5, 0.4)
    material('frp', '#c8cfb8', 0.1, 0.5)
    material('chlor', '#d9b52b', 0.3, 0.45)          # chlorine tonners
    material('membrane', '#e4e7e9', 0.1, 0.5)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)


# ---------------------------------------------------------------- helpers
def quarters(phase=math.pi / 4):
    for q in range(4):
        a0 = phase + q * math.pi / 2
        mid = a0 + math.pi / 4
        yield a0, a0 + math.pi / 2, (math.cos(mid), math.sin(mid), 0)


def building(x0, y0, x1, y1, h, mat='wall', asset=None, windows=True, roof='roof', door=None):
    """Steel-framed shed: four wall covers (open towards the camera) and a roof cover."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    with ctx(asset=asset):
        box((cx, cy, -0.05), (x1 - x0 + 1.0, y1 - y0 + 1.0, 0.25), 'concrete', bevel=0.03)
        for (x, y) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
            box((x, y, 0.2), (0.4, 0.4, h - 0.2), 'struct', bevel=0.02)
        walls = (((0, -1, 0), (x0, y0, x1, y0)), ((0, 1, 0), (x1, y1, x0, y1)), ((-1, 0, 0), (x0, y1, x0, y0)), ((1, 0, 0), (x1, y0, x1, y1)))
        for n, (ax, ay, bx, by) in walls:
            with ctx(cut='cover', panel=new_panel(), n=n):
                emit(g_poly([(ax, ay, 0.2), (bx, by, 0.2), (bx, by, h), (ax, ay, h)]), mat)
                L = math.hypot(bx - ax, by - ay)
                ux, uy = (bx - ax) / L, (by - ay) / L
                ox, oy = n[0] * 0.06, n[1] * 0.06
                box(((ax + bx) / 2 + ox, (ay + by) / 2 + oy, 0.2), (abs(bx - ax) + 0.1 if ax != bx else 0.12, abs(by - ay) + 0.1 if ay != by else 0.12, 0.5), 'concrete2', bevel=0)
                if windows and L > 8:
                    k = int(L / 5)
                    for i in range(k):
                        t = (i + 0.5) / k
                        px, py = ax + ux * L * t + ox, ay + uy * L * t + oy
                        box((px, py, h * 0.55), (2.4 if ax != bx else 0.05, 2.4 if ay != by else 0.05, 1.4), 'glass', bevel=0)
                if door and door[0] == n:
                    t = door[1]
                    box((ax + ux * L * t + ox, ay + uy * L * t + oy, 0.2), (4.0 if ax != bx else 0.05, 4.0 if ay != by else 0.05, 4.2), 'wall2', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            emit(g_frustum_rect((cx, cy, h), (x1 - x0 + 0.6, y1 - y0 + 0.6), (x1 - x0 - 1.0, y1 - y0 - 1.0), 0.6), roof)


def rail_ring(o, r, z, a0=0.0, a1=2 * math.pi):
    lathe((o[0], o[1], z + 1.0), [(r, 0), (r, 0.05)], 'yellow', seg=48, a0=a0, a1=a1)
    lathe((o[0], o[1], z + 0.5), [(r, 0), (r, 0.04)], 'yellow', seg=48, a0=a0, a1=a1)


def rect_tank(asset, x0, y0, x1, y1, h, zw, water, wall=0.4, cover_water=True, floor='concrete2', rails=True):
    """Open rectangular concrete tank; walls are covers, the water surface too (so the floor shows in cutaway)."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    with ctx(asset=asset):
        box((cx, cy, -0.3), (x1 - x0, y1 - y0, 0.3), floor, bevel=0)
        for n, c, s in (((0, -1, 0), (cx, y0 + wall / 2, 0), (x1 - x0, wall, h)), ((0, 1, 0), (cx, y1 - wall / 2, 0), (x1 - x0, wall, h)),
                        ((-1, 0, 0), (x0 + wall / 2, cy, 0), (wall, y1 - y0 - 2 * wall, h)), ((1, 0, 0), (x1 - wall / 2, cy, 0), (wall, y1 - y0 - 2 * wall, h))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'concrete', bevel=0.04)
                if rails:
                    cx2, cy2 = c[0] + n[0] * (wall / 2 - 0.1), c[1] + n[1] * (wall / 2 - 0.1)
                    sx, sy = (s[0], 0.05) if n[1] else (0.05, s[1])
                    box((cx2, cy2, h + 1.0), (sx, sy, 0.06), 'yellow', bevel=0)
                    box((cx2, cy2, h + 0.5), (sx, sy, 0.05), 'yellow', bevel=0)
        kw = dict(cut='cover', panel=new_panel(), n=(0, 0, 1)) if cover_water else {}
        with ctx(**kw):
            poly([(x0 + wall, y0 + wall, zw), (x1 - wall, y0 + wall, zw), (x1 - wall, y1 - wall, zw), (x0 + wall, y1 - wall, zw)], water)


def foam(x0, y0, x1, y1, z, n=10, seed=1):
    """Aeration boils on a basin surface (part of the water cover)."""
    k = seed
    for i in range(n):
        k = (k * 1103515245 + 12345) % 2147483648
        fx = (k % 1000) / 1000
        k = (k * 1103515245 + 12345) % 2147483648
        fy = (k % 1000) / 1000
        r = 0.8 + (k % 7) * 0.15
        lathe((x0 + 1.5 + fx * (x1 - x0 - 3), y0 + 1.5 + fy * (y1 - y0 - 3), z + 0.03), [(0.0, 0.02), (r, 0.0)], 'foam', seg=10)


def round_tank(asset, at, r, h, zw, water, floor_drop=1.2, wall=0.35, rails=True):
    """Open circular tank: wall quarters and water quarters are covers; the sloped floor is solid."""
    x, y = at
    with ctx(asset=asset):
        lathe((x, y, 0), [(0.0, -floor_drop), (r, 0.0)], 'concrete2', seg=48)
        for a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((x, y, -0.3), [(r - wall, h), (r - wall, 0), (r, 0), (r, h), (r - wall, h)], 'concrete', seg=56, a0=a0, a1=a1)
                lathe((x, y, 0), [(0.0, zw), (r - wall, zw)], water, seg=56, a0=a0, a1=a1)
                if rails:
                    rail_ring((x, y), r - 0.15, h - 0.3, a0, a1)


def pump(at, rot=0.0, s=1.0, mat='pump_g', heat=None):
    """Horizontal centrifugal pump set on a base frame, discharge up."""
    with xf(at, rot, s):
        box((0.5, 0, 0), (2.6, 0.9, 0.25), 'dark', bevel=0.03)
        lathe((-0.3, 0, 0.6), [(0.2, -0.25), (0.38, -0.2), (0.42, 0.05), (0.33, 0.25)], mat, ax=(0, 1, 0), seg=18, cap0=True, cap1=True)
        cyl((-0.3, 0, 0.95), (-0.3, 0, 1.4), 0.14, 'steel', seg=10)
        cyl((-0.8, 0, 0.6), (-0.3, 0, 0.6), 0.16, 'steel', seg=10)
        cyl((0.1, 0, 0.6), (0.45, 0, 0.6), 0.1, 'steel', seg=8)
        lathe((0.5, 0, 0.6), [(0.08, -0.05), (0.32, 0), (0.36, 0.1), (0.36, 1.0), (0.32, 1.12), (0.1, 1.16)], 'motor', ax=(1, 0, 0), seg=18, cap0=True, cap1=True, heat=heat)
        for k in range(6):
            lathe((0.5, 0, 0.6), [(0.39, 0.2 + k * 0.13), (0.39, 0.25 + k * 0.13)], 'motor', ax=(1, 0, 0), seg=18)


def vpump(at, s=1.0, heat=None):
    """Vertical turbine pump: motor on a discharge head."""
    x, y, z = at
    with xf(at, 0, s):
        box((0, 0, 0), (1.4, 1.4, 0.3), 'dark', bevel=0.03)
        lathe((0, 0, 0.3), [(0.45, 0), (0.45, 0.9), (0.35, 1.1)], 'pump_g', seg=18)
        cyl((0, 0, 0.6), (1.2, 0, 0.6), 0.25, 'pump_g', seg=12)
        lathe((0, 0, 1.1), [(0.55, 0), (0.6, 0.1), (0.6, 1.5), (0.5, 1.7), (0.2, 1.8)], 'motor', seg=20, heat=heat)


def kiosk(at, asset, rot=0.0):
    """Analyser / OCEMS shelter with a sample line and a small mast."""
    with ctx(asset=asset), xf(at, rot):
        box((0, 0, 0), (3.6, 2.8, 0.2), 'concrete', bevel=0.02)
        box((0, 0, 0.2), (3.0, 2.2, 2.6), 'white', bevel=0.08)
        box((0, 0, 2.8), (3.4, 2.6, 0.15), 'roof', bevel=0.02)
        box((1.52, 0, 1.0), (0.05, 0.9, 1.6), 'wall2', bevel=0)
        cyl((-1.2, 0.8, 2.95), (-1.2, 0.8, 6.0), 0.06, 'steel', seg=6)
        box((-1.2, 0.8, 6.0), (0.5, 0.08, 0.3), 'white', bevel=0)
        box((0.4, -1.12, 1.6), (1.0, 0.06, 0.7), 'glass', bevel=0)


def tree(x, y, s=1.0):
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.22 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.8 * s), 2.0 * s, 1, 1.15), 'foliage')


# ---------------------------------------------------------------- site
def site():
    with ctx(unit='site-ground', asset=None):
        emit(g_box((8, 0, -0.4), (276, 230, 0.4), 0), 'lawn')
        emit(g_box((-139, 0, -3.2), (22, 230, 0.4), 0), 'bank')
        poly([(-150, -115, -1.3), (RIVER_X - 4, -115, -1.3), (RIVER_X - 4, 115, -1.3), (-150, 115, -1.3)], 'river')
        poly([(RIVER_X - 4, -115, -2.8), (RIVER_X + 2, -115, 0.0), (RIVER_X + 2, 115, 0.0), (RIVER_X - 4, 115, -2.8)], 'bank')
        # plant pads
        emit(g_box((-15, 60, 0), (200, 80, 0.06), 0), 'ground')
        emit(g_box((-60, -68, 0), (135, 82, 0.06), 0), 'ground')
        emit(g_box((80, -62, 0), (110, 92, 0.06), 0), 'ground')
        # one road: the gate on the east, with spurs to the chlorine shed and the sludge cake bay
        for (c, s) in (((70, 6, 0), (150, 8, 0.1)), ((116, 26, 0), (7, 36, 0.1)), ((-4, -20, 0), (7, 46, 0.1))):
            emit(g_box(c, s, 0), 'asphalt')
        for x in range(0, 140, 6):
            box((x, 6, 0.1), (2.6, 0.15, 0.01), 'white', bevel=0)
    for (x, y, s) in ((-112, 100, 1.0), (-100, 104, 0.9), (30, 100, 1.1), (60, 102, 0.95), (138, -100, 1.0), (-112, 8, 0.9)):
        tree(x, y, s)


# ---------------------------------------------------------------- WTP
def intake():
    with ctx(unit='wtp'):
        jx, jy = RIVER_X - 4.0, 60.0
        with ctx(asset='RWP-01'):
            lathe((jx, jy, -6), [(0.0, 0), (6.0, 0), (6.0, 14.5), (0.0, 14.5)], 'concrete', seg=40)        # jackwell
            box((jx + 6, jy, 7.6), (12.0, 3.2, 0.5), 'concrete', bevel=0.03)                               # approach bridge
            for sx in (3.0, 7.0, 11.0):
                box((jx + sx, jy, -1.3), (0.8, 0.8, 8.9), 'concrete', bevel=0.02)
            box((jx + 6, jy - 1.5, 8.1), (12, 0.06, 1.0), 'yellow', bevel=0)
            box((jx + 6, jy + 1.5, 8.1), (12, 0.06, 1.0), 'yellow', bevel=0)
        with xf((0, 0, 8.5)):
            building(jx - 5.5, jy - 5.5, jx + 5.5, jy + 5.5, 6.5, 'wall', asset='RWP-01', windows=True)
        for i, (a, dy) in enumerate((('RWP-01', -3.0), ('RWP-02', 0.0), ('RWP-03', 3.0))):
            with ctx(asset=a):
                vpump((jx - 1.0, jy + dy, 8.7), 1.0, heat='motor')
                pipe([(jx + 0.2, jy + dy, 9.3), (jx + 2.4, jy + dy, 9.3), (jx + 2.4, jy, 9.3)], 0.22, 'pipe_br', seg=10, bend=0.5)
        with ctx(asset='RWP-01'):
            pipe([(jx + 2.4, jy, 9.3), (jx + 5.0, jy, 9.3), (jx + 7.0, jy, 8.4), (jx + 12.0, jy, 8.4), (RIVER_X + 6, jy, 1.0),
                  (-108, jy, 1.0), (-108, 74, 1.0), (-100, 74, 1.0)], 0.6, 'pipe_br', seg=16, bend=2.0, flow='raw')
        kiosk((-116, 70, 0), 'RWQ-01', math.pi / 2)
        with ctx(asset='RWQ-01'):
            pipe([(RIVER_X + 0.5, 66, -1.0), (RIVER_X + 3, 66, 0.4), (-117.6, 68, 0.4)], 0.06, 'steel', seg=6, bend=0.4)


def chemicals():
    with ctx(unit='wtp'):
        building(-112, 86, -88, 100, 8.0, 'wall', asset='DOS-01', door=((0, -1, 0), 0.3))
        with ctx(asset='DOS-01'):
            for k, (x, mat) in enumerate(((-108, 'frp'), (-103, 'frp'), (-98, 'white'), (-93, 'white'))):
                lathe((x, 93, 0.2), [(0.0, 0), (1.7, 0), (1.7, 3.6), (1.4, 4.0), (0.0, 4.1)], mat, seg=24)
                lathe((x, 93, 4.1), [(0.1, 0), (0.1, 0.8)], 'steel', seg=8)
                box((x, 93, 4.9), (0.5, 0.5, 0.5), 'motor', bevel=0.04)
                pump((x - 0.5, 89.6, 0.2), 0, 0.5)
            # dosing lines to the flash mixer
            for k, x in enumerate((-107, -101, -95)):
                pipe([(x, 89.6, 0.9), (x, 86.4, 0.9), (x, 86.4, 2.6), (-100 + k * 0.6, 80.4, 2.6), (-100 + k * 0.6, 77.6, 2.6)], 0.06, 'yellow', seg=6, bend=0.3, flow='chem')
            # flash mixer with its mixer drive
            rect_tank('DOS-01', -104, 70, -96, 78, 3.6, 3.0, 'water_raw', cover_water=False)
            box((-100, 74, 3.6), (8.4, 0.8, 0.2), 'grating', bevel=0)
            box((-100, 74, 3.8), (0.8, 0.8, 0.9), 'motor', bevel=0.04)
            cyl((-100, 74, 3.8), (-100, 74, 0.6), 0.06, 'steel', seg=6)
        # raw water to both clariflocculators
        with ctx(asset='DOS-01'):
            pipe([(-96, 74, 1.4), (-84, 74, 1.4), (-84, 48, 1.4), (-82, 48, -0.6), (CLF[0][1], CLF[0][2], -0.6)], 0.45, 'pipe_br', seg=14, bend=1.5, flow='raw')
            pipe([(-84, 74, 1.4), (-40, 74, 1.4), (-40, 48, 1.4), (-38, 48, -0.6), (CLF[1][1], CLF[1][2], -0.6)], 0.45, 'pipe_br', seg=14, bend=1.5, flow='raw')


def clariflocculators():
    with ctx(unit='wtp'):
        for (a, x, y) in CLF:
            round_tank(a, (x, y), CR, CH, CW, 'water_c', floor_drop=2.0)
            with ctx(asset=a):
                # peripheral launder and outlet
                lathe((x, y, CW - 0.6), [(CR - 1.6, 0.9), (CR - 1.6, 0), (CR - 0.4, 0), (CR - 0.4, 0.9)], 'concrete', seg=56)
                # flocculator: inner ring wall, paddles inside (inner)
                for a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((x, y, 0), [(6.6, CH - 0.2), (6.6, 0.4), (6.9, 0.4), (6.9, CH - 0.2)], 'concrete', seg=40, a0=a0, a1=a1)
                        lathe((x, y, 0), [(0.0, CW + 0.02), (6.6, CW + 0.02)], 'water_raw', seg=40, a0=a0, a1=a1)
                with ctx(cut='inner'):
                    lathe((x, y, -2.0), [(0.0, 0), (9.0, 0.9), (CR - 0.6, 1.6), (CR - 0.6, 1.9), (8.0, 1.8), (0.0, 2.4)], 'sludge', seg=40)   # sludge blanket
                    for k in range(4):
                        t = k * math.pi / 2 + 0.4
                        px, py = x + 3.6 * math.cos(t), y + 3.6 * math.sin(t)
                        cyl((px, py, 0.8), (px, py, CH), 0.1, 'steel', seg=8)
                        box((px, py, 1.2), (1.6, 0.2, 2.2), 'steel', bevel=0, rotz=t)
                # central column and the rotating half bridge with the scraper drive at the wall
                lathe((x, y, -0.8), [(1.0, 0), (1.0, CH + 1.4), (1.3, CH + 1.6), (1.3, CH + 2.0), (0.0, CH + 2.0)], 'concrete', seg=24)
                with ctx(spin='y:0.06', origin=(x, y, CH), name=f'{a}.bridge'):
                    for sy in (-0.9, 0.9):
                        beam((x + 1.0, y + sy, CH + 1.6), (x + CR + 0.4, y + sy, CH + 0.4), 0.22, 'struct')
                        beam((x + 1.0, y + sy, CH + 2.6), (x + CR + 0.4, y + sy, CH + 1.4), 0.12, 'yellow')
                    box((x + CR / 2 + 0.7, y, CH + 1.5), (CR - 1.2, 1.8, 0.1), 'grating', bevel=0)
                    box((x + CR + 0.2, y, CH + 0.4), (1.6, 2.4, 1.2), 'motor', bevel=0.05)
                    for k in range(5):
                        xx = x + 3 + k * 3
                        beam((xx, y, CH + 1.4), (xx + 0.6, y, -0.5 + (xx - x) / CR * 2.0), 0.1, 'struct')
                        box((xx + 0.6, y, -0.6 + (xx - x) / CR * 2.0), (0.1, 2.2, 0.4), 'struct', bevel=0, rotz=0.6)
            # clarified water to the filter house
        with ctx(asset='CLF-01'):
            pipe([(CLF[0][1] + CR - 0.2, CLF[0][2] - 4, CW - 0.6), (CLF[0][1] + CR + 2, CLF[0][2] - 4, CW - 0.6), (CLF[0][1] + CR + 2, 24, 1.0), (FH[0] + 25, 24, 1.0), (FH[0] + 25, FH[1] + 1, 1.0)],
                 0.45, 'pipe_g', seg=14, bend=1.5, flow='clar')
        with ctx(asset='CLF-02'):
            pipe([(CLF[1][1] + CR - 0.2, CLF[1][2] + 4, CW - 0.6), (FH[0] - 2, CLF[1][2] + 4, CW - 0.6), (FH[0] - 2, 50, 1.4), (FH[0] + 0.4, 50, 1.4)], 0.45, 'pipe_g', seg=14, bend=1.5, flow='clar')


def filters():
    x0, y0, x1, y1 = FH
    with ctx(unit='filters'):
        building(x0, y0, x1, y1, 9.0, 'wall', door=((1, 0, 0), 0.5))
        # central pipe gallery with the filtered water header
        box(((x0 + x1) / 2, 50, 0.2), (x1 - x0 - 1, 6.0, 0.15), 'grating', bevel=0)
        pipe([(x0 + 0.6, 50, 1.4), (x1 + 4, 50, 1.4)], 0.5, 'pipe_g', seg=14, flow='clar')
        pipe([(x0 + 2, 48.4, 0.8), (x1 - 0.5, 48.4, 0.8), (x1 + 2, 48.4, 0.8), (x1 + 2, 44, 0.8), (CWR[0] - 0.5, 44, 0.8)], 0.5, 'pipe_b', seg=14, bend=1.4, flow='treated')
        pipe([(x0 + 2, 51.8, 2.4), (x1 - 2, 51.8, 2.4)], 0.35, 'pipe_air', seg=12)            # air scour header
        for i in range(8):
            a = f'RSF-0{i + 1}'
            north = i < 4
            bx = x0 + 7.5 + (i % 4) * 11.6
            by0, by1 = (53.4, 68.6) if north else (31.4, 46.6)
            murky = a == 'RSF-06'
            with ctx(asset=a):
                cx, cy = bx, (by0 + by1) / 2
                for n, c, s in (((0, -1, 0), (cx, by0 + 0.2, 0.2), (10.4, 0.4, 4.6)), ((0, 1, 0), (cx, by1 - 0.2, 0.2), (10.4, 0.4, 4.6)),
                                ((-1, 0, 0), (cx - 5.0, cy, 0.2), (0.4, by1 - by0 - 0.8, 4.6)), ((1, 0, 0), (cx + 5.0, cy, 0.2), (0.4, by1 - by0 - 0.8, 4.6))):
                    box(c, s, 'concrete', bevel=0.03)
                box((cx, cy, 0.2), (9.6, by1 - by0 - 0.8, 2.3), 'sand', bevel=0)                 # media
                with ctx(cut='inner'):
                    for k in range(3):                                                            # wash water troughs
                        box((cx - 3.2 + k * 3.2, cy, 3.4), (0.7, by1 - by0 - 0.8, 0.6), 'concrete2', bevel=0)
                poly([(cx - 4.8, by0 + 0.4, 4.2), (cx + 4.8, by0 + 0.4, 4.2), (cx + 4.8, by1 - 0.4, 4.2), (cx - 4.8, by1 - 0.4, 4.2)], 'murky' if murky else 'water_c')
                # valves on the gallery
                vy = 49.0 + (2.0 if north else -2.0)
                for k in range(3):
                    box((cx - 2.5 + k * 2.5, vy, 0.4), (0.5, 0.5, 0.6), 'steel', bevel=0.03)
                    cyl((cx - 2.5 + k * 2.5, vy, 1.0), (cx - 2.5 + k * 2.5, vy, 1.8), 0.05, 'steel', seg=6)
                    lathe((cx - 2.5 + k * 2.5, vy, 1.8), [(0.25, 0), (0.28, 0.04), (0.25, 0.08)], 'yellow', seg=12)
                box((cx, vy + (1.2 if north else -1.2), 0.4), (0.9, 0.6, 1.4), 'white', bevel=0.05)  # filter control panel
        # backwash pumps and the air blower at the east end
        with ctx(asset='RSF-01'):
            for k in range(2):
                pump((x1 - 6, 44.0 - k * 1.6, 0.35), math.pi, 0.6)


def clear_water():
    x0, y0, x1, y1 = CWR
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    with ctx(unit='dist'):
        with ctx(asset='CWR-01'):
            box((cx, cy, -0.3), (x1 - x0, y1 - y0, 0.3), 'concrete2', bevel=0)
            for n, c, s in (((0, -1, 0), (cx, y0 + 0.25, 0), (x1 - x0, 0.5, 5.0)), ((0, 1, 0), (cx, y1 - 0.25, 0), (x1 - x0, 0.5, 5.0)),
                            ((-1, 0, 0), (x0 + 0.25, cy, 0), (0.5, y1 - y0 - 1, 5.0)), ((1, 0, 0), (x1 - 0.25, cy, 0), (0.5, y1 - y0 - 1, 5.0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(c, s, 'concrete', bevel=0.04)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box((cx, cy, 5.0), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.4), 'concrete', bevel=0.05)
                for i in range(4):
                    for j in range(3):
                        px, py = x0 + 5 + i * 9.5, y0 + 5 + j * 10
                        cyl((px, py, 5.4), (px, py, 6.4), 0.3, 'steel', seg=10)
                        lathe((px, py, 6.4), [(0.5, 0), (0.45, 0.25), (0.0, 0.3)], 'steel', seg=10)
                box((x0 + 3, y1 - 3, 5.4), (1.2, 1.2, 0.2), 'steel', bevel=0)
            with ctx(cut='inner'):
                poly([(x0 + 0.5, y0 + 0.5, 3.1), (x1 - 0.5, y0 + 0.5, 3.1), (x1 - 0.5, y1 - 0.5, 3.1), (x0 + 0.5, y1 - 0.5, 3.1)], 'water_t')
                for k in range(3):
                    box((x0 + 9 + k * 10, cy - 6 + (k % 2) * 12, 0), (0.4, y1 - y0 - 14, 4.6), 'concrete2', bevel=0)   # baffle walls
                for i in range(4):
                    for j in range(3):
                        box((x0 + 5 + i * 9.5, y0 + 5 + j * 10, 0), (0.5, 0.5, 5.0), 'concrete2', bevel=0)
            # chlorinator building with chlorine tonners on the rack
        with ctx(asset='CWR-01'):
            building(108, 38, 124, 50, 5.5, 'wall2', door=((-1, 0, 0), 0.5))
            for k in range(4):
                y = 40.5 + k * 2.4
                lathe((110, y, 0.9), [(0.0, -0.12), (0.45, -0.05), (0.45, 0.0), (0.45, 2.0), (0.45, 2.05), (0.0, 2.12)], 'chlor', ax=(1, 0, 0), seg=16)
                for sx in (110.4, 111.8):
                    box((sx, y, 0.2), (0.3, 0.9, 0.3), 'struct', bevel=0)
            box((119, 44, 0.2), (3.0, 1.0, 1.8), 'white', bevel=0.05)                         # chlorinators
            box((116, 49.8, 4.8), (6, 0.4, 0.4), 'yellow', bevel=0)                          # tonner hoist beam
            pipe([(119, 44.5, 1.6), (119, 52, 1.6), (106, 52, 1.6), (106, 44, 1.6), (x1 + 0.2, 44, 1.6)], 0.05, 'yellow', seg=6, bend=0.3, flow='chem')
            pipe([(x1, cy, 1.2), (x1 + 2, cy, 1.2), (x1 + 2, 74, 1.2), (PH[0] + 2, 74, 1.2), (PH[0] + 2, PH[1] + 0.4, 1.2)], 0.55, 'pipe_b', seg=14, bend=1.6, flow='treated')


def distribution():
    x0, y0, x1, y1 = PH
    with ctx(unit='dist'):
        building(x0, y0, x1, y1, 8.0, 'wall', asset='DP-01', door=((0, 1, 0), 0.8))
        with ctx(asset='DP-01'):
            box(((x0 + x1) / 2, y1 - 1.2, 6.6), (x1 - x0 - 1, 0.4, 0.4), 'yellow', bevel=0)   # EOT crane rails
            box(((x0 + x1) / 2, y0 + 1.2, 6.6), (x1 - x0 - 1, 0.4, 0.4), 'yellow', bevel=0)
            box((x0 + 10, (y0 + y1) / 2, 6.8), (0.8, y1 - y0 - 2.4, 0.6), 'yellow', bevel=0.03)
            pipe([(x0 + 2, y0 + 0.4, 1.2), (x0 + 2, y0 + 3.0, 0.7), (x1 - 3, y0 + 3.0, 0.7)], 0.55, 'pipe_b', seg=14, bend=1.2, flow='treated')    # suction header
            pipe([(x0 + 4, y1 - 3.0, 1.6), (x1 + 6, y1 - 3.0, 1.6), (120, y1 - 3.0, 1.6), (120, 100, 1.6), (126, 100, 1.6)], 0.6, 'pipe_b', seg=14, bend=1.6, flow='treated')
        for i in range(4):
            a = f'DP-0{i + 1}'
            px = x0 + 7 + i * 8.0
            with ctx(asset=a):
                pump((px, (y0 + y1) / 2 - 1.0, 0.3), math.pi / 2, 1.5, heat='motor')
                pipe([(px, y0 + 3.0, 0.7), (px, (y0 + y1) / 2 - 2.4, 0.7), (px, (y0 + y1) / 2 - 1.5, 1.2)], 0.3, 'pipe_b', seg=10, bend=0.5)
                pipe([(px, (y0 + y1) / 2 - 1.45, 2.4), (px, (y0 + y1) / 2 - 1.45, 3.2), (px, y1 - 3.0, 3.2), (px, y1 - 3.0, 1.6)], 0.3, 'pipe_b', seg=10, bend=0.5)
                box((px, y1 - 5.0, 3.2), (0.7, 0.7, 0.7), 'steel', bevel=0.04)                 # delivery valve
        # service reservoir (Intze) for the city network
        with ctx(asset='NET-01'):
            x, y = 130.0, 100.0
            lathe((x, y, 0), [(0.0, 0), (4.2, 0), (4.2, 0.6), (3.0, 0.6), (3.0, 18.0), (0.0, 18.0)], 'concrete', seg=32)
            for k in range(6):
                t = k * math.pi / 3
                box((x + 6.2 * math.cos(t), y + 6.2 * math.sin(t), 0), (0.9, 0.9, 18.0), 'concrete', bevel=0.03)
            lathe((x, y, 15.0), [(6.6, 0), (6.6, 0.5), (0.0, 0.5)], 'concrete2', seg=40)
            lathe((x, y, 15.5), [(4.0, 0), (6.0, 1.6), (8.2, 2.6), (8.2, 8.6), (8.4, 8.8), (7.4, 9.8), (0.0, 10.4)], 'white', seg=48)
            rail_ring((x, y), 8.3, 23.8)
            pipe([(126, 100, 1.6), (x - 1.5, y, 1.6), (x - 1.5, y, 17.0)], 0.5, 'pipe_b', seg=12, bend=1.0, flow='treated')
            pipe([(x + 1.5, y, 17.0), (x + 1.5, y, 1.0), (x + 4, y - 2, -0.2), (145, y - 2, -0.2)], 0.5, 'pipe_b', seg=12, bend=1.0, flow='treated')


# ---------------------------------------------------------------- STP
def stp():
    with ctx(unit='stp'):
        # SCR-01: inlet chamber, two screen channels with mechanical rakes, two square grit chambers
        with ctx(asset='SCR-01'):
            pipe([(-150, -34, 0.6), (-122, -34, 0.6)], 0.7, 'pipe_br', seg=16, flow='sewage')
            rect_tank('SCR-01', -122, -38, -116, -30, 3.0, 2.4, 'sewage', cover_water=False)
            for k, y in enumerate((-37.0, -31.0)):
                rect_tank('SCR-01', -116, y - 1.6, -100, y + 1.6, 2.6, 2.0, 'sewage', wall=0.3, cover_water=False, rails=False)
                with xf((-110, y, 0)):
                    beam((0, -1.4, 0.6), (1.6, -1.4, 4.2), 0.18, 'steel')
                    beam((0, 1.4, 0.6), (1.6, 1.4, 4.2), 0.18, 'steel')
                    box((1.6, 0, 4.0), (1.0, 3.2, 1.2), 'motor', bevel=0.05)
                    for j in range(8):
                        beam((0.2 * j, -1.3, 0.8 + 0.45 * j), (0.2 * j, 1.3, 0.8 + 0.45 * j), 0.05, 'steel')
                    box((2.4, 0, 0), (1.6, 2.4, 1.2), 'dark', bevel=0.04)          # screenings skip
            for k, y in enumerate((-40.0, -28.0)):
                rect_tank('SCR-01', -100, y - 4.5, -91, y + 4.5, 3.0, 2.4, 'sewage', cover_water=False)
                box((-95.5, y, 3.0), (9.0, 0.8, 0.2), 'grating', bevel=0)
                box((-95.5, y, 3.2), (1.0, 1.0, 0.9), 'motor', bevel=0.04)
            pipe([(-91, -34, 1.6), (-86, -34, 1.6), (-86, -62, 1.6), (SBR_X[0] - 8, -62, 1.6), (SBR_X[0] - 8, SBR_Y1 + 1, 1.6)], 0.6, 'pipe_br', seg=14, bend=1.6, flow='sewage')
            pipe([(-86, -62, 1.6), (SBR_X[3] - 8, -62, 1.6), (SBR_X[3] - 8, SBR_Y1 + 1, 1.6)], 0.5, 'pipe_br', seg=14, bend=1.6, flow='sewage')
        # SBR basins with diffuser grids, decanters and air drop pipes
        for i, xc in enumerate(SBR_X):
            a = f'SBR-0{i + 1}'
            x0, x1 = xc - 11.5, xc + 11.5
            rect_tank(a, x0, SBR_Y0, x1, SBR_Y1, 6.0, 5.2, 'aer')
            with ctx(asset=a, cut='cover', panel=new_panel(), n=(0, 0, 1)):
                foam(x0, SBR_Y0 + 4, x1, SBR_Y1, 5.2, 14 if i == 1 else 9, seed=i + 3)
            with ctx(asset=a):
                with ctx(cut='inner'):
                    for k in range(7):                                           # diffuser grid on the floor
                        yy = SBR_Y0 + 3 + k * 3.7
                        cyl((x0 + 1.5, yy, 0.35), (x1 - 1.5, yy, 0.35), 0.08, 'pipe_air', seg=6)
                        for j in range(9):
                            lathe((x0 + 2.5 + j * 2.2, yy, 0.42), [(0.0, 0), (0.22, 0), (0.22, 0.05), (0.0, 0.07)], 'white', seg=10)
                    cyl((x0 + 1.5, SBR_Y0 + 2.5, 0.35), (x0 + 1.5, SBR_Y1 - 3.0, 0.35), 0.12, 'pipe_air', seg=8)
                    box((xc, SBR_Y0 + 2.0, 0), (20, 1.0, 1.2), 'sludge', bevel=0)        # sludge sump
                # air drop pipe from the header on the wall top
                pipe([(x0 + 1.5, SBR_Y1 + 0.6, 6.6), (x0 + 1.5, SBR_Y1 - 1.0, 6.6), (x0 + 1.5, SBR_Y1 - 1.0, 0.4), (x0 + 1.5, SBR_Y1 - 3.0, 0.35)], 0.18, 'pipe_air', seg=10, bend=0.5)
                # decanter: weir trough on two arms at the south end, with the actuator on the wall
                box((xc, SBR_Y0 + 3.0, 4.9), (18.0, 1.0, 0.5), 'ss', bevel=0.04)
                for sx in (-7, 7):
                    beam((xc + sx, SBR_Y0 + 0.6, 1.0), (xc + sx, SBR_Y0 + 3.0, 4.9), 0.25, 'ss')
                box((xc, SBR_Y0 + 0.2, 6.0), (2.0, 1.2, 1.2), 'motor', bevel=0.05)
                # mixer
                box((xc + 6, SBR_Y1 - 6, 6.0), (0.6, 0.6, 1.0), 'motor', bevel=0.04)
                box((xc + 6, SBR_Y1 - 3.0, 6.0), (0.8, 6.0, 0.15), 'grating', bevel=0)
        # air header from the blower house along the basin walls
        with ctx(asset='BL-01'):
            pipe([(-64, -58.6, 3.0), (-64, -66, 3.0), (-64, -66, 6.6), (SBR_X[0] - 10, -66, 6.6), (SBR_X[0] - 10, SBR_Y1 + 0.6, 6.6)], 0.4, 'pipe_air', seg=12, bend=1.2, flow='air')
            pipe([(-64, -66, 6.6), (SBR_X[3] - 10, -66, 6.6), (SBR_X[3] - 10, SBR_Y1 + 0.6, 6.6)], 0.4, 'pipe_air', seg=12, bend=1.2, flow='air')
            for xc in SBR_X:
                pipe([(xc - 10, -66, 6.6), (xc - 10, SBR_Y1 + 0.6, 6.6)], 0.22, 'pipe_air', seg=10)
        # blower house
        building(-78, -60, -50, -48, 7.0, 'wall', door=((0, 1, 0), 0.5))
        for i in range(3):
            a = f'BL-0{i + 1}'
            bx = -73 + i * 9
            with ctx(asset=a):
                box((bx, -54, 0.2), (5.6, 3.2, 0.3), 'dark', bevel=0.03)
                box((bx - 0.8, -54, 0.5), (3.2, 2.6, 2.2), 'white', bevel=0.12, heat='blower')     # acoustic hood
                lathe((bx + 1.8, -54, 1.6), [(0.0, -0.8), (0.75, -0.7), (0.75, 0.7), (0.0, 0.8)], 'motor', ax=(1, 0, 0), seg=18, heat='motor')
                cyl((bx - 0.8, -54, 2.7), (bx - 0.8, -54, 4.4), 0.3, 'pipe_air', seg=10)
                pipe([(bx - 0.8, -54, 4.4), (bx - 0.8, -57, 4.4), (-64, -57, 4.4), (-64, -58.6, 3.0)], 0.3, 'pipe_air', seg=10, bend=0.6, heat='blower')
                box((bx + 2.6, -51.2, 0.2), (1.4, 0.8, 2.0), 'white', bevel=0.04)                 # VFD panel
        # tertiary UF for reuse
        building(-112, -64, -92, -48, 7.5, 'wall2', asset='UF-01', door=((-1, 0, 0), 0.5))
        with ctx(asset='UF-01'):
            for r in range(3):
                for k in range(8):
                    cyl((-109 + k * 2.2, -61 + r * 4.4, 0.6), (-109 + k * 2.2, -61 + r * 4.4, 5.0), 0.25, 'membrane', seg=12)
                box((-101.3, -61 + r * 4.4, 0.2), (17.6, 1.0, 0.4), 'struct', bevel=0)
                cyl((-110.5, -61 + r * 4.4, 5.2), (-91.8, -61 + r * 4.4, 5.2), 0.18, 'pipe_g', seg=8)
            pump((-96, -50.2, 0.3), 0, 0.8)
            pipe([(SBR_X[0] - 6, SBR_Y1 + 0.8, 5.6), (SBR_X[0] - 6, -66.8, 5.6), (-100, -66.8, 3.0), (-100, -64.4, 3.0)], 0.4, 'pipe_g', seg=12, bend=1.2, flow='treated')
            pipe([(-112.4, -56, 2.0), (-118, -56, 2.0), (-118, -20, 2.0), (-24, -20, 2.0), (-24, 2, 2.0)], 0.35, 'pipe_g', seg=12, bend=1.4, flow='reuse')
        # outlet channel to the river with the OCEMS kiosk
        with ctx(asset='STP-OUT'):
            pipe([(-112.4, -60, 1.0), (-120, -60, 1.0), (RIVER_X + 1, -60, 0.4), (RIVER_X - 5, -60, -1.0)], 0.45, 'pipe_g', seg=12, bend=1.4, flow='treated')
        kiosk((-120, -66, 0), 'STP-OUT', 0)
        # sludge: thickener and centrifuge building with the cake hopper over the truck bay
        with ctx(asset='SLD-01'):
            round_tank('SLD-01', (-24, -42), 7.0, 4.0, 3.4, 'sludge', floor_drop=1.6)
            with ctx(spin='y:0.12', origin=(-24, -42, 4.0), name='SLD-01.bridge'):
                beam((-31.4, -42, 4.6), (-16.6, -42, 4.6), 0.4, 'struct')
                box((-24, -42, 4.0), (14.6, 1.2, 0.12), 'grating', bevel=0)
            lathe((-24, -42, 4.6), [(0.8, 0), (0.8, 1.0), (0.0, 1.0)], 'motor', seg=16)
            pipe([(SBR_X[3] + 4, SBR_Y1 - 0.3, 4.0), (SBR_X[3] + 4, -60, 4.0), (-24, -60, 4.0), (-24, -49.4, 4.0)], 0.2, 'pipe_br', seg=10, bend=1.0, flow='sludge')
            building(-14, -50, -2, -36, 9.0, 'wall', door=((1, 0, 0), 0.4))
            for k in range(2):
                box((-9, -46 + k * 6, 5.0), (5.0, 1.6, 1.6), 'ss', bevel=0.1)                       # centrifuges on the upper floor
                box((-5.6, -46 + k * 6, 5.0), (1.4, 1.2, 1.2), 'motor', bevel=0.05)
            box((-8, -43, 4.8), (11, 12, 0.2), 'grating', bevel=0)
            emit(g_frustum_rect((-4.0, -26.0, 3.6), (2.0, 2.0), (5.0, 5.0), 2.4), 'steel')          # cake hopper over the bay
            for (sx, sy) in ((-2.3, -2.3), (2.3, -2.3), (-2.3, 2.3), (2.3, 2.3)):
                box((-4.0 + sx, -26.0 + sy, 0), (0.4, 0.4, 6.0), 'struct', bevel=0)
            with xf((-4.0, -27.5, 0), math.pi / 2):                                                # cake truck
                box((0, 0, 0.5), (8.0, 2.4, 0.4), 'dark', bevel=0.04)
                box((-0.8, 0, 0.9), (5.4, 2.4, 1.8), 'red', bevel=0.06)
                box((3.4, 0, 0.9), (1.8, 2.4, 2.2), 'white', bevel=0.12)
                for dx in (-2.5, -1.3, 3.2):
                    cyl((dx, -1.25, 0.5), (dx, 1.25, 0.5), 0.5, 'dark', seg=12)


# ---------------------------------------------------------------- CETP
def cetp():
    with ctx(unit='cetp'):
        # EQ-01 equalisation and neutralisation with two floating mixers and the emergency tank
        rect_tank('EQ-01', 30, -54, 56, -32, 5.0, 4.2, 'effl')
        with ctx(asset='EQ-01'):
            for (x, y) in ((37, -43), (49, -43)):
                lathe((x, y, 4.2), [(0.0, 0.1), (1.4, 0.1), (1.4, 0.5), (0.0, 0.6)], 'white', seg=20)
                box((x, y, 4.8), (0.8, 0.8, 0.8), 'motor', bevel=0.04)
            rect_tank('EQ-01', 30, -30, 44, -22, 4.0, 2.4, 'effl', cover_water=False)              # emergency tank (M-27 hold)
            pipe([(10, -40, 0.8), (29.6, -40, 0.8)], 0.3, 'pipe_br', seg=10, flow='effluent')
            for k in range(2):
                lathe((60 + k * 3.4, -36, 0), [(0.0, 0), (1.2, 0), (1.2, 2.6), (0.0, 2.9)], 'frp', seg=18)     # acid / alkali dosing
            pump((40, -56.5, 0.2), 0, 0.7)
            pipe([(42, -56.5, 0.8), (42, -60, 0.8), (40, -60, 0.8), (40, -61.6, 0.8)], 0.22, 'pipe_br', seg=10, bend=0.4, flow='effluent')
        # DAF-01: flotation tank with the skimmer, saturator vessel and recycle pump
        rect_tank('DAF-01', 30, -80, 50, -62, 3.6, 3.0, 'effl')
        with ctx(asset='DAF-01'):
            poly([(30.5, -79.5, 3.04), (49.5, -79.5, 3.04), (49.5, -72, 3.04), (30.5, -72, 3.04)], 'white')   # float layer
            box((40, -74, 3.6), (20.4, 0.6, 0.4), 'struct', bevel=0)
            for k in range(6):
                box((32 + k * 3.2, -74, 3.0), (0.2, 1.4, 0.5), 'steel', bevel=0)
            lathe((54, -70, 0), [(0.0, 0), (0.8, 0), (0.8, 4.0), (0.5, 4.4), (0.0, 4.5)], 'steel', seg=18)       # saturator
            pump((54, -75, 0.2), math.pi / 2, 0.7)
            pipe([(50.4, -66, 2.0), (58, -66, 2.0), (58, -52, 2.0), (64, -52, 2.0)], 0.25, 'pipe_br', seg=10, bend=0.6, flow='effluent')
        # BIO-01 biological reactor and MBR tank
        rect_tank('BIO-01', 62, -60, 96, -32, 6.0, 5.2, 'aer')
        with ctx(asset='BIO-01', cut='cover', panel=new_panel(), n=(0, 0, 1)):
            foam(62, -60, 96, -32, 5.2, 14, seed=11)
        with ctx(asset='BIO-01'):
            with ctx(cut='inner'):
                for k in range(6):
                    yy = -57 + k * 4.6
                    cyl((64, yy, 0.35), (94, yy, 0.35), 0.08, 'pipe_air', seg=6)
                    for j in range(12):
                        lathe((65 + j * 2.5, yy, 0.42), [(0.0, 0), (0.22, 0), (0.22, 0.05), (0.0, 0.07)], 'white', seg=10)
            rect_tank('BIO-01', 62, -74, 96, -61, 5.0, 4.2, 'aer', cover_water=True)
            with ctx(cut='inner'):
                for k in range(6):                                                                      # MBR cassettes
                    box((66 + k * 5, -67.5, 0.8), (3.2, 5.0, 3.0), 'membrane', bevel=0.05)
            for k in range(6):
                box((66 + k * 5, -67.5, 5.0), (3.4, 0.4, 0.3), 'yellow', bevel=0)
            for k in range(2):                                                                          # aeration blowers
                box((100, -48 + k * 4, 0.2), (3.6, 2.4, 2.2), 'white', bevel=0.1, heat='blower')
            pipe([(98.2, -48, 1.6), (98.2, -44, 3.0), (96.6, -44, 6.4), (64, -44, 6.4), (64, -44, 0.6)], 0.25, 'pipe_air', seg=10, bend=0.6, flow='air')
            pump((99, -68, 0.2), 0, 0.7)                                                               # permeate pump
            pipe([(101, -68, 0.8), (104, -68, 0.8), (104, -58, 0.8), (106, -58, 0.8)], 0.22, 'pipe_g', seg=10, bend=0.5, flow='treated')
        kiosk((100, -26, 0), 'ETP-OUT', math.pi)
        with ctx(asset='ETP-OUT'):
            pipe([(96.2, -36, 1.0), (100, -36, 1.0), (100, -27.6, 1.0)], 0.06, 'steel', seg=6, bend=0.3)
        # RO shed with two trains
        building(106, -64, 132, -42, 7.0, 'wall2', door=((0, 1, 0), 0.3))
        for i, a in enumerate(('RO-01', 'RO-02')):
            yy = -58.5 + i * 9.0
            with ctx(asset=a):
                box((119, yy, 0.2), (18, 3.4, 0.3), 'dark', bevel=0.03)
                for r in range(3):
                    for k in range(2):
                        cyl((111.5, yy - 1.0 + k * 2.0, 1.0 + r * 1.0), (126.5, yy - 1.0 + k * 2.0, 1.0 + r * 1.0), 0.32, 'frp', seg=14)
                for x in (111.5, 126.5):
                    box((x, yy, 0.5), (0.3, 3.2, 3.2), 'struct', bevel=0)
                lathe((109, yy + 2.4, 0.3), [(0.0, 0), (0.45, 0), (0.45, 1.8), (0.0, 2.0)], 'ss', seg=14)   # cartridge filter
                pump((128.6, yy + 2.0, 0.3), math.pi, 0.8, mat='ss', heat='motor')                    # HP pump
        # MEE-01: five effects with vapour bodies, condenser and the steam line
        with ctx(asset='MEE-01'):
            box((116, -86, 0), (34, 14, 0.3), 'concrete', bevel=0.03)
            for k in range(5):
                x = 103 + k * 6.0
                lathe((x, -86, 1.0), [(0.0, 0), (0.6, 0.6), (1.2, 1.6), (1.2, 6.0), (1.6, 6.6), (1.6, 10.6), (1.2, 11.4), (0.0, 11.8)], 'ss', seg=24, heat='mee')
                for (sx, sy) in ((-1.1, -1.1), (1.1, -1.1), (-1.1, 1.1), (1.1, 1.1)):
                    box((x + sx, -86 + sy, 0.3), (0.3, 0.3, 2.0), 'struct', bevel=0)
                lathe((x + 1.4, -82.6, 0.3), [(0.0, 0), (0.6, 0), (0.6, 7.0), (0.0, 7.2)], 'ss', seg=16, heat='mee')   # calandria
                if k < 4:
                    pipe([(x, -86, 12.4), (x, -86, 13.2), (x + 3.0, -86, 13.2), (x + 3.0, -84, 10.0), (x + 7.4, -82.6, 7.2)], 0.3, 'ss', seg=10, bend=0.6, flow='vapour', heat='mee')
            lathe((132.5, -86, 0.3), [(0.0, 0), (1.0, 0), (1.0, 6.0), (0.0, 6.4)], 'steel', seg=18)       # surface condenser
            box((116, -86, 13.6), (34, 1.0, 0.3), 'grating', bevel=0)
            pipe([(118, -58, 0.8), (118, -66, 0.8), (100, -76, 0.8), (100, -82.6, 0.8), (104.4, -82.6, 0.8)], 0.2, 'pipe_br', seg=10, bend=0.8, flow='effluent')
            pipe([(140, -96, 3.0), (100, -96, 3.0), (100, -84, 3.0), (101.6, -82.6, 4.0)], 0.3, 'pipe_air', seg=10, bend=1.0, flow='steam', heat='mee')
        # 22 kV incomer at the gate
        with ctx(unit='power', asset='GRID-01'):
            x, y = 128, 20
            box((x, y, 0), (16, 12, 0.2), 'concrete2', bevel=0)
            with xf((x - 2, y, 0.2)):
                box((0, 0, 0), (4.4, 3.0, 0.4), 'concrete', bevel=0.03)
                box((0, 0, 0.4), (3.4, 2.2, 3.0), 'xfmr', bevel=0.08, heat='xfmr')
                for j in range(5):
                    box((-1.6 + j * 0.8, -1.3, 0.7), (0.1, 0.4, 2.4), 'xfmr', bevel=0)
                for j in (-0.9, 0, 0.9):
                    cyl((j, 0.4, 3.4), (j, 0.4, 4.6), 0.1, 'porcelain', seg=8)
            box((x + 5, y, 0.2), (4, 8, 3.0), 'white', bevel=0.08)
            box((x + 5, y, 3.2), (4.4, 8.4, 0.2), 'roof', bevel=0.02)
            for (gx, gy) in ((x - 6, y - 4), (x - 6, y + 4)):
                beam((gx, gy, 0.2), (gx, gy, 9.0), 0.35, 'steel')
            beam((x - 6, y - 4, 9.0), (x - 6, y + 4, 9.0), 0.35, 'steel')


def build():
    mats()
    site()
    intake()
    chemicals()
    clariflocculators()
    filters()
    clear_water()
    distribution()
    stp()
    cetp()


VIEWS = {
    'overview': ((-150, -210, 150), (0, 0, 0), 30),
    'wtp': ((-60, -40, 70), (0, 55, 2), 30),
    'stp': ((-20, -20, 50), (-60, -70, 2), 30),
    'cetp': ((40, 10, 50), (90, -65, 2), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'water.glb'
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
