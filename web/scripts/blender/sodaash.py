"""Jafrabad soda ash works (Sagarkhar Alkalis): the 3D twin model, built with Blender (bpy), one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/sodaash.py --out web/public/models/sodaash.glb [--pack] [--renders DIR]

Same asset ids as demos/sodaash.js. The Solvay (ammonia-soda) process on the coast:
brine purification BP-01 (north-west); the limestone stockpile, four shaft lime kilns LK-01..04 with skip hoists and
the lime slaker SL-01; the CO2 compressor house CC-01..03; ammonia absorbers ABS-01 and ABS-02 and the eight
carbonation towers CAR-01..08; the vacuum filter house VF-01..04; steam calciners CAL-01..03; the densification
building DN-01 and DN-02; the light and dense ash silos SIL-L and SIL-D over the truck road; the ammonia recovery
distillers DS-01..03 with their prelimers; the distiller waste settling ponds and marine outfall DW-01; and the
utilities: coal-fired boilers BLR-01 and BLR-02, the back-pressure turbine STG-01, cooling towers CTW-01..03 and the
132 kV incomer GRID-01.

Cutaway: kiln shells, tower and column shells, tank walls, the boiler casings and the building walls and roofs open
to show the burning zone and the lime, trays and cooling tubes (scale on tower 4), the filter drums, the steam tube
bundles, the hydrators and the furnaces.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_frustum_rect, g_poly, g_icosphere, build_objects)

PI = math.pi
KILNS = [('LK-01', -104.0), ('LK-02', -90.0), ('LK-03', -76.0), ('LK-04', -62.0)]
KY = 8.0
CAR_X = [i * 6.5 for i in range(8)]       # carbonation towers, y = 50
CY = 50.0
ABS = [('ABS-01', -18.0), ('ABS-02', -10.0)]
VFB = (-2.0, 18.0, 50.0, 34.0)            # vacuum filter house
CAL_Y = [8.0, 16.0, 24.0]                 # calciners, x 56..84
DNB = (90.0, 0.0, 108.0, 30.0)            # densification building
SX = 118.0                                # silo row (the truck road runs under it)
DS_X = [60.0, 70.0, 80.0]                 # distillers, y = 56
DSY = 56.0
BLR = [('BLR-01', 96.0), ('BLR-02', 112.0)]
BY = 58.0
CTW = [('CTW-01', -70.0), ('CTW-02', -24.0), ('CTW-03', 22.0)]   # cell rows x0, y 66..76


def mats():
    material('ground', '#cdc6b4', 0.0, 0.95)
    material('lawn', '#b3b48f', 0.0, 1.0)
    material('sea', '#4f7c8c', 0.2, 0.1)
    material('beach', '#d7c9a6', 0.0, 1.0)
    material('asphalt', '#5b5e63', 0.0, 0.9)
    material('concrete', '#c6c3bb', 0.0, 0.88)
    material('concrete2', '#aeaaa2', 0.0, 0.9)
    material('white', '#eceae4', 0.05, 0.5)
    material('wall', '#dfe2e3', 0.2, 0.55)
    material('wall2', '#c7ccd1', 0.25, 0.5)
    material('roof', '#8f9ba7', 0.5, 0.45)
    material('glass', '#33475c', 0.4, 0.12)
    material('steel', '#8e969f', 0.55, 0.45)
    material('shell', '#7f8a93', 0.6, 0.45)
    material('iron', '#5b6066', 0.6, 0.55)            # cast iron tower rings
    material('ss', '#b8bec5', 0.85, 0.28)
    material('struct', '#56616c', 0.35, 0.55)
    material('grating', '#868e96', 0.5, 0.6)
    material('dark', '#353b43', 0.3, 0.6)
    material('refr', '#c9a77f', 0.0, 0.9)
    material('stone', '#b9b2a2', 0.0, 0.95)           # limestone
    material('lime', '#efece4', 0.0, 0.9)             # burnt lime, soda ash
    material('coke', '#3a3a3a', 0.0, 0.9)
    material('motor', '#3b5d8c', 0.25, 0.45)
    material('pump_g', '#3d746d', 0.25, 0.45)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('red', '#a9473d', 0.1, 0.6)
    material('brine', '#7fb4c2', 0.15, 0.1)
    material('slurry', '#dcdad2', 0.1, 0.3)
    material('waste', '#cfcabb', 0.0, 0.7)            # distiller waste solids
    material('liquor', '#9fb7b0', 0.15, 0.1)
    material('tube', '#8a8f94', 0.6, 0.4)
    material('scale', '#f3eee0', 0.0, 0.95)           # bicarbonate scale crust (off-white)
    material('liner', '#c9ced2', 0.1, 0.6)            # inside face of tower and column shells (cutaway)
    material('tray', '#d3d8dc', 0.35, 0.35)           # light steel trays
    material('copper', '#c27a4e', 0.55, 0.35)         # copper-tone cooling tubes
    material('pipe_b', '#5f9fb3', 0.3, 0.45)          # brine
    material('pipe_n', '#7d6aa3', 0.3, 0.45)          # ammonia, ammoniated brine
    material('pipe_g', '#9aa3ab', 0.45, 0.45)         # CO2 gas
    material('pipe_s', '#c4c9cd', 0.6, 0.35)          # insulated steam
    material('pipe_w', '#3e6f9e', 0.3, 0.45)          # cooling water
    material('pipe_l', '#cfc8b5', 0.3, 0.5)           # milk of lime, slurry
    material('casing', '#9aa6ad', 0.45, 0.45)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('fill', '#8c9a8e', 0.0, 0.9)             # cooling tower fill
    material('truck', '#c9ced4', 0.4, 0.45)
    material('cab', '#2f5d8f', 0.3, 0.45)
    material('tyre', '#222222', 0.0, 0.9)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)


# ---------------------------------------------------------------- helpers
def quarters(phase=PI / 4):
    for q in range(4):
        a0 = phase + q * PI / 2
        mid = a0 + PI / 4
        yield a0, a0 + PI / 2, (math.cos(mid), math.sin(mid), 0)


def halves_x():
    """Two halves of a cylinder along +x: (a0, a1, outward normal). For ax=(1,0,0) angle 0 points to -y."""
    yield -PI / 2, PI / 2, (0, -1, 0)
    yield PI / 2, 3 * PI / 2, (0, 1, 0)


def building(x0, y0, x1, y1, h, mat='wall', asset=None, windows=True, roof='roof', door=None):
    """Steel-framed shed: four wall covers and a roof cover."""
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
                    k = int(L / 6)
                    for i in range(k):
                        t = (i + 0.5) / k
                        px, py = ax + ux * L * t + ox, ay + uy * L * t + oy
                        box((px, py, h * 0.6), (3.0 if ax != bx else 0.05, 3.0 if ay != by else 0.05, 1.4), 'glass', bevel=0)
                if door and door[0] == n:
                    t = door[1]
                    box((ax + ux * L * t + ox, ay + uy * L * t + oy, 0.2), (4.5 if ax != bx else 0.05, 4.5 if ay != by else 0.05, 5.0), 'wall2', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            emit(g_frustum_rect((cx, cy, h), (x1 - x0 + 0.6, y1 - y0 + 0.6), (x1 - x0 - 1.0, y1 - y0 - 1.0), 0.6), roof)


def rail_ring(o, r, z, a0=0.0, a1=2 * PI):
    lathe((o[0], o[1], z + 1.0), [(r, 0), (r, 0.05)], 'yellow', seg=36, a0=a0, a1=a1)
    lathe((o[0], o[1], z + 0.5), [(r, 0), (r, 0.04)], 'yellow', seg=36, a0=a0, a1=a1)


def column(x, y, z0, r, h, mat='shell', heat=None, seg=32, rings=4.0, liner=None):
    """Vertical column shell as four covers with stiffening rings, a dished top and a platform ring.
    liner: a light inside face, so the far quarters read as a bright backdrop to the internals in cutaway."""
    for a0, a1, n in quarters():
        with ctx(cut='cover', panel=new_panel(), n=n):
            lathe((x, y, z0), [(r, 0), (r, h), (r * 0.55, h + r * 0.45), (0.0, h + r * 0.55)], mat, seg=seg, a0=a0, a1=a1, heat=heat)
            if liner:
                lathe((x, y, z0 + 0.05), [(r - 0.06, h - 0.05), (r - 0.06, 0)], liner, seg=seg, a0=a0, a1=a1)
            k = 1
            while k * rings < h - 0.5:
                lathe((x, y, z0 + k * rings), [(r + 0.05, 0), (r + 0.05, 0.25)], 'steel', seg=seg, a0=a0, a1=a1)
                k += 1
    lathe((x, y, z0), [(0.0, -0.1), (r, -0.1), (r, 0.0)], mat, seg=seg)


def motor_x(at, L=1.2, r=0.4, heat='motor'):
    x, y, z = at
    lathe((x, y, z), [(0.06, -0.05), (r * 0.9, 0), (r, 0.1), (r, L), (r * 0.9, L + 0.1), (0.1, L + 0.15)], 'motor', ax=(1, 0, 0), seg=16, cap0=True, cap1=True, heat=heat)


def agit_tank(x, y, r, h, liquid, lvl=0.8, mat='concrete'):
    """Open-top agitated tank: wall quarters and the liquid as covers, agitator bridge and drive."""
    lathe((x, y, 0), [(0.0, 0.0), (r, 0.0)], 'concrete2', seg=32)
    for a0, a1, n in quarters():
        with ctx(cut='cover', panel=new_panel(), n=n):
            lathe((x, y, 0), [(r - 0.3, h), (r - 0.3, 0), (r, 0), (r, h), (r - 0.3, h)], mat, seg=32, a0=a0, a1=a1)
            lathe((x, y, 0), [(0.0, h * lvl), (r - 0.3, h * lvl)], liquid, seg=32, a0=a0, a1=a1)
    box((x, y, h), (2 * r + 0.4, 1.0, 0.25), 'grating', bevel=0)
    box((x, y, h + 0.25), (1.0, 1.0, 1.1), 'motor', bevel=0.05, heat='motor')
    with ctx(cut='inner'):
        cyl((x, y, h), (x, y, 1.0), 0.08, 'steel', seg=6)
        box((x, y, 1.0), (r * 1.2, 0.2, 0.6), 'steel', bevel=0)


def tree(x, y, s=1.0):
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.22 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.8 * s), 2.0 * s, 1, 1.15), 'foliage')


def truck(at, rot=0.0, kind='bulk'):
    with xf(at, rot):
        box((0, 0, 0.9), (10.5, 2.5, 0.35), 'dark', bevel=0.03)
        box((4.4, 0, 1.25), (2.2, 2.5, 2.4), 'cab', bevel=0.15)
        box((4.9, 0, 2.4), (0.06, 2.2, 0.9), 'glass', bevel=0)
        if kind == 'bulk':
            lathe((-1.6, 0, 2.6), [(0.3, -3.6), (1.25, -3.2), (1.3, 0), (1.25, 3.0), (0.3, 3.4)], 'truck', ax=(1, 0, 0), seg=18, cap0=True, cap1=True)
        else:
            emit(g_frustum_rect((-1.6, 0, 1.25), (6.8, 2.4), (7.2, 2.5), 1.4), 'steel')
            emit(g_icosphere((-1.6, 0, 2.6), 2.4, 1, 0.35), 'stone')
        for x in (4.2, -0.6, -1.9, -4.4):
            for y in (-1.1, 1.1):
                lathe((x, y, 0.55), [(0.0, -0.18), (0.55, -0.18), (0.55, 0.18), (0.0, 0.18)], 'tyre', ax=(0, 1, 0), seg=12)


# ---------------------------------------------------------------- site
def site():
    with ctx(unit='site-ground', asset=None):
        emit(g_box((0, -4, -0.4), (264, 176, 0.4), 0), 'lawn')
        emit(g_box((0, 0, 0), (250, 164, 0.06), 0), 'ground')
        poly([(-132, -112, -1.4), (132, -112, -1.4), (132, -92, -1.4), (-132, -92, -1.4)], 'sea')
        poly([(-132, -96, -1.6), (132, -96, -1.6), (132, -88, 0.0), (-132, -88, 0.0)], 'beach')
        # the truck road: east gate, along the south of the plant to the limestone yard, and north under the silo row
        for (c, s) in (((22, -46, 0), (226, 8, 0.1)), ((SX, -6, 0), (8, 72, 0.1)), ((-66, -38, 0), (7, 10, 0.1))):
            emit(g_box(c, s, 0), 'asphalt')
        for x in range(-88, 130, 6):
            box((x, -46, 0.1), (2.6, 0.15, 0.01), 'white', bevel=0)
    for (x, y, s) in ((-118, -70, 1.0), (-104, -76, 0.9), (126, 72, 1.0), (-122, 74, 0.9), (0, -70, 1.0)):
        tree(x, y, s)


# ---------------------------------------------------------------- brine
def brine():
    with ctx(unit='brine', asset='BP-01'):
        x, y, r = -108.0, 50.0, 11.0
        lathe((x, y, 0), [(0.0, -1.6), (r, 0.0)], 'concrete2', seg=48)
        for a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((x, y, -0.3), [(r - 0.35, 4.6), (r - 0.35, 0), (r, 0), (r, 4.6), (r - 0.35, 4.6)], 'concrete', seg=48, a0=a0, a1=a1)
                lathe((x, y, 0), [(0.0, 4.0), (r - 0.35, 4.0)], 'brine', seg=48, a0=a0, a1=a1)
                rail_ring((x, y), r - 0.15, 4.3, a0, a1)
        with ctx(cut='inner'):
            lathe((x, y, -1.6), [(0.0, 0), (r - 0.6, 1.4), (r - 0.6, 1.7), (0.0, 2.2)], 'waste', seg=40)     # Ca/Mg mud
        lathe((x, y, -0.8), [(1.0, 0), (1.0, 6.4), (0.0, 6.4)], 'concrete', seg=20)
        with ctx(spin='y:0.06', origin=(x, y, 4.6), name='BP-01.bridge'):
            beam((x + 1.0, y, 6.2), (x + r + 0.3, y, 5.2), 0.3, 'struct')
            box((x + r / 2 + 0.6, y, 5.6), (r - 1.0, 1.4, 0.1), 'grating', bevel=0)
            box((x + r, y, 4.8), (1.4, 2.0, 1.0), 'motor', bevel=0.05)
        # two reaction tanks (lime-soda softening) and the purified brine tank
        for yy in (56.0, 44.0):
            agit_tank(-88.0, yy, 3.4, 6.0, 'brine', mat='ss')
        for a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((-74.0, 50.0, 0), [(6.5, 0), (6.5, 10), (5.0, 11.0), (0.0, 11.6)], 'white', seg=40, a0=a0, a1=a1)
        with ctx(cut='inner'):
            lathe((-74.0, 50.0, 0.1), [(0.0, 0), (6.4, 0), (6.4, 7.8), (0.0, 7.8)], 'brine', seg=32)
        pipe([(-132, 60, 0.8), (-122, 60, 0.8), (-112, 60, 0.8), (x, y, 0.8)], 0.4, 'pipe_b', seg=12, bend=2.0, flow='brine')   # from the salt works
        pipe([(x + r, y - 6, 3.6), (-92, 44, 3.6), (-91.6, 44, 3.6)], 0.3, 'pipe_b', seg=10, bend=1.0, flow='brine')
        pipe([(-84.6, 56, 4.0), (-80.5, 56, 4.0), (-80.5, 50, 4.0), (-80.4, 50, 4.0)], 0.3, 'pipe_b', seg=10, bend=0.8, flow='brine')
        pipe([(-67.5, 50, 1.2), (-40, 50, 1.2), (-28, 50, 1.2), (-20.4, 50, 1.2)], 0.35, 'pipe_b', seg=12, bend=1.4, flow='brine')


# ---------------------------------------------------------------- lime
def kiln(a, x):
    y = KY
    R, Z0, H = 3.6, 5.0, 27.0
    with ctx(asset=a):
        # base with the lime draw-off and discharge table
        box((x, y, 0), (9.0, 9.0, Z0), 'concrete', bevel=0.06)
        for sx in (-1, 1):
            box((x + sx * 4.52, y, 0.4), (0.05, 2.6, 2.4), 'dark', bevel=0)
        for a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((x, y, Z0), [(R, 0), (R, H), (2.2, H + 2.4), (1.4, H + 3.2)], 'shell', seg=36, a0=a0, a1=a1, heat='kshell')
                for k in range(1, 7):
                    lathe((x, y, Z0 + k * 4.0), [(R + 0.05, 0), (R + 0.05, 0.3)], 'steel', seg=36, a0=a0, a1=a1)
        with ctx(cut='inner'):
            lathe((x, y, Z0), [(R - 0.15, 0), (R - 0.15, H)], 'refr', seg=32)
            # charge: lime cooling zone at the bottom, burning zone, then the preheating stone and coke at the top
            lathe((x, y, Z0), [(0.0, 0.0), (R - 0.4, 0.0), (R - 0.4, 7.0), (0.0, 7.0)], 'lime', seg=24)
            lathe((x, y, Z0 + 7.0), [(R - 0.4, 0.0), (R - 0.4, 8.0), (0.0, 8.0)], 'refr', seg=24, heat='burn')
            lathe((x, y, Z0 + 15.0), [(R - 0.4, 0.0), (R - 0.4, H - 17.0), (0.0, H - 16.4)], 'stone', seg=24)
        # charging top: hopper, rotary distributor and the gas offtake
        lathe((x, y, Z0 + H + 3.2), [(1.4, 0), (1.4, 1.2), (2.4, 3.2), (2.4, 3.6)], 'steel', seg=20)
        box((x, y, Z0 + H + 3.2), (6.0, 6.0, 0.15), 'grating', bevel=0)
        rail_ring((x, y), 3.0, Z0 + H + 3.4)
        for (sx, sy) in ((-2.9, -2.9), (2.9, -2.9), (-2.9, 2.9), (2.9, 2.9)):
            box((x + sx, y + sy, Z0), (0.3, 0.3, H + 3.2), 'struct', bevel=0)
        pipe([(x + 1.6, y + 0.8, Z0 + H + 2.4), (x + 3.4, y + 2.4, Z0 + H + 2.4), (x + 4.4, y + 4.8, Z0 + H + 2.4), (x + 4.4, y + 7.0, Z0 + H + 2.4), (x + 4.4, y + 7.0, 26.0), (x + 4.4, 18.0, 26.0)],
             0.5, 'pipe_g', seg=12, bend=1.2, flow='co2', heat='kgas')
        # inclined skip hoist from the stone bins in the south up to the top
        beam((x - 1.0, y - 16.0, 0.5), (x - 1.0, y - 2.4, Z0 + H + 6.0), 0.35, 'struct')
        beam((x + 1.0, y - 16.0, 0.5), (x + 1.0, y - 2.4, Z0 + H + 6.0), 0.35, 'struct')
        for k in range(1, 4):
            t = k / 4
            beam((x - 1.0, y - 16.0 + 13.6 * t, 0.5 + (Z0 + H + 5.5) * t), (x - 1.0, y - 16.0 + 13.6 * t, 0.0), 0.3, 'struct')
            beam((x + 1.0, y - 16.0 + 13.6 * t, 0.5 + (Z0 + H + 5.5) * t), (x + 1.0, y - 16.0 + 13.6 * t, 0.0), 0.3, 'struct')
        t = 0.62
        box((x, y - 16.0 + 13.6 * t, 0.5 + (Z0 + H + 5.5) * t), (1.8, 2.0, 1.6), 'yellow', bevel=0.06)          # the skip
        box((x, y - 2.0, Z0 + H + 5.6), (3.0, 2.4, 2.2), 'wall2', bevel=0.06)                                    # hoist house
        box((x, y - 17.0, 0), (4.0, 3.0, 2.6), 'concrete', bevel=0.04)                                          # weigh hopper pit


def lime():
    with ctx(unit='lime'):
        for a, x in KILNS:
            kiln(a, x)
        # limestone and coke stockpile with the reclaim belt to the skip pits
        with ctx(asset='LK-02'):
            emit(g_icosphere((-86.0, -28.0, 0.0), 12.0, 2, 0.32), 'stone')
            emit(g_icosphere((-104.0, -26.0, 0.0), 6.0, 2, 0.35), 'coke')
            box((-80.0, -11.0, 0), (54.0, 1.6, 1.4), 'struct', bevel=0.02)
            box((-80.0, -11.0, 1.4), (54.0, 1.2, 0.25), 'dark', bevel=0)
            box((-80.0, -11.0, 1.65), (54.0, 0.9, 0.18), 'stone', bevel=0)
            box((-86.0, -18.0, 0), (3.0, 3.0, 4.0), 'wall2', bevel=0.05)                                          # screen house
            box((-86.0, -18.0, 4.0), (3.4, 3.4, 0.3), 'roof', bevel=0.02)
            truck((-66.0, -34.0, 0), PI / 2, 'tipper')
        # lime to the slaker; milk of lime tank
        with ctx(asset='SL-01'):
            box((-62.0, 1.0, 0), (46.0, 1.4, 1.2), 'struct', bevel=0.02)
            box((-62.0, 1.0, 1.2), (46.0, 1.0, 0.2), 'lime', bevel=0)
            for h in (0.0, 6.0):
                box((-40.0 + h, -6.0, 0), (1.4, 2.8, 1.6), 'concrete', bevel=0.03)
            with ctx(spin='x:0.5', origin=(-41.0, -6.0, 2.6), name='SL-01.drum'):
                lathe((-41.0, -6.0, 2.6), [(1.2, 0), (1.3, 0.3), (1.3, 8.4), (1.2, 8.7)], 'steel', ax=(1, 0, 0), seg=24)
                for h in (1.0, 7.0):
                    lathe((-41.0 + h, -6.0, 2.6), [(1.45, 0), (1.45, 0.6)], 'dark', ax=(1, 0, 0), seg=24)
            motor_x((-34.0, -8.0, 1.2), 1.4, 0.5)
            agit_tank(-30.0, -14.0, 4.0, 5.4, 'pipe_l', mat='concrete')
            pipe([(-30.0, -9.6, 1.0), (-30.0, -2.0, 1.0), (-30.0, -2.0, 7.0), (54.0, -2.0, 7.0), (54.0, 42.0, 7.0), (DS_X[0], 42.0, 7.0), (DS_X[2], 42.0, 7.0), (DS_X[2], 52.6, 3.0)],
                 0.22, 'pipe_l', seg=8, bend=1.4, flow='lime')
            for x in DS_X[:2]:
                pipe([(x, 42.0, 7.0), (x, 52.6, 3.0)], 0.18, 'pipe_l', seg=8, bend=1.0)
            pipe([(-30.0, -18.0, 4.4), (-30.0, -22.0, 4.4), (-30.0, -22.0, 1.0)], 0.18, 'pipe_l', seg=8, bend=0.8)
            for x in (-50.0, 8.0, 54.0):
                box((x, -2.0, 0), (0.4, 0.4, 7.0), 'struct', bevel=0)


# ---------------------------------------------------------------- CO2, absorbers and carbonation
def carbonation():
    with ctx(unit='carb'):
        # CO2 compressor house: kiln gas and calciner gas compressors
        building(-46, 20, -24, 36, 9.0, 'wall2', door=((1, 0, 0), 0.5))
        for i, a in enumerate(('CC-01', 'CC-02', 'CC-03')):
            y = 24.0 + i * 4.8
            with ctx(asset=a):
                box((-36.0, y, 0.2), (12.0, 3.0, 0.8), 'concrete2', bevel=0.03)
                lathe((-40.5, y, 2.4), [(0.6, 0), (1.3, 0.4), (1.3, 4.0), (0.6, 4.4)], 'shell', ax=(1, 0, 0), seg=20, cap0=True, cap1=True, heat='comp')
                motor_x((-35.0, y, 2.4), 3.6, 1.1)
                pipe([(-38.5, y, 3.8), (-38.5, y, 7.8), (-24.5, y, 7.8)], 0.3, 'pipe_g', seg=10, bend=0.8, heat='comp')
        with ctx(asset='CC-01'):
            # kiln gas main from the kilns, and the compressed CO2 main to the tower bank
            pipe([(-104 + 4.4, 18.0, 26.0), (-50.0, 18.0, 26.0), (-50.0, 28.0, 26.0), (-46.0, 28.0, 8.0)], 0.6, 'pipe_g', seg=12, bend=2.0, flow='co2')
            pipe([(-24.0, 28.0, 7.8), (-4.0, 28.0, 7.8), (-4.0, 44.0, 3.0), (CAR_X[-1] + 2.5, 44.0, 3.0)], 0.45, 'pipe_g', seg=12, bend=1.6, flow='co2')
            for x in (-14.0, 20.0, 40.0):
                box((x, 44.0, 0), (0.4, 0.4, 2.6), 'struct', bevel=0)
        # ammonia absorbers
        for a, x in ABS:
            with ctx(asset=a):
                column(x, CY, 0.4, 2.4, 26.0, 'ss', heat='abs', liner='liner')
                with ctx(cut='inner'):
                    for k in range(8):
                        lathe((x, CY, 2.0 + k * 3.0), [(0.0, 0), (2.25, 0), (2.25, 0.12), (0.0, 0.12)], 'tray', seg=20)
                    lathe((x, CY, 0.5), [(0.0, 0), (2.25, 0), (2.25, 10.0), (0.0, 10.0)], 'brine', seg=20)
                    for k in range(5):
                        cyl((x - 1.6 + k * 0.8, CY - 1.4, 3.0), (x - 1.6 + k * 0.8, CY - 1.4, 9.0), 0.1, 'copper', seg=6)
                rail_ring((x, CY), 2.4, 27.6)
                pipe([(x, CY, 28.4), (x, CY, 30.0), (x + 4.0, CY, 30.0)], 0.2, 'pipe_n', seg=8, bend=0.6)
        with ctx(asset='ABS-01'):
            # ammonia gas from the distillers in at the absorber base; ammoniated brine out to the towers
            pipe([(DS_X[0], DSY, 38.0), (DS_X[0], 62.0, 38.0), (-14.0, 62.0, 30.0), (-14.0, 54.0, 4.0), (-14.0, 52.4, 4.0)], 0.35, 'pipe_n', seg=10, bend=3.0, flow='nh3')
            pipe([(-10.0, CY - 2.4, 1.2), (-10.0, 45.6, 1.2), (CAR_X[-1], 45.6, 1.2)], 0.3, 'pipe_n', seg=10, bend=1.0, flow='nh3')
        # the eight carbonation towers: cast-iron rings, gas inlet at the base, cooling boxes in the lower section
        for i, x in enumerate(CAR_X):
            a = f'CAR-0{i + 1}'
            scale = a == 'CAR-04'
            with ctx(asset=a):
                box((x, CY, 0), (4.4, 4.4, 1.0), 'concrete', bevel=0.04)
                column(x, CY, 1.0, 1.8, 30.0, 'iron', heat='tower', rings=1.8, liner='liner')
                with ctx(cut='inner'):
                    lathe((x, CY, 1.2), [(0.0, 0), (1.7, 0), (1.7, 1.0), (0.0, 1.0)], 'slurry', seg=20)
                    lathe((x, CY, 28.0), [(0.0, 0), (1.7, 0)], 'slurry', seg=20)
                    for k in range(9):
                        lathe((x, CY, 15.0 + k * 1.6), [(1.7, 0), (1.7, 0.1), (0.3, 0.5), (0.0, 0.5)], 'tray', seg=16)   # bubble trays
                    for j in range(5):                    # cooling tubes in the lower section
                        for k in range(3):
                            p0, p1 = (x - 1.4, CY - 1.0 + k * 1.0, 2.5 + j * 2.4), (x + 1.4, CY - 1.0 + k * 1.0, 2.5 + j * 2.4)
                            cyl(p0, p1, 0.12, 'copper', seg=8)
                            if scale:                     # bicarbonate crust on the middle of each tube, copper ends showing
                                cyl((x - 1.0, p0[1], p0[2]), (x + 1.0, p0[1], p0[2]), 0.24, 'scale', seg=8)
                for j in range(5):                        # cooling water boxes on the shell
                    box((x + 2.0, CY, 2.2 + j * 2.4), (0.5, 1.4, 0.7), 'pipe_w', bevel=0.04)
                rail_ring((x, CY), 1.8, 31.5)
                pipe([(x, CY + 1.8, 2.4), (x, CY + 4.2, 2.4), (x, CY + 4.2, 4.0)], 0.12, 'pipe_w', seg=6, bend=0.4)
                pipe([(x, 44.0, 3.0), (x, CY - 1.9, 1.8)], 0.2, 'pipe_g', seg=8)
                pipe([(x - 1.0, CY - 1.6, 30.0), (x - 1.0, CY - 3.6, 30.0), (x - 1.0, CY - 3.6, 33.0)], 0.15, 'pipe_n', seg=6, bend=0.4)
        with ctx(asset='CAR-01'):
            # cooling water header along the bank, and the bicarbonate slurry to the filter house
            pipe([(-2.0, CY + 4.2, 4.0), (CAR_X[-1] + 2.0, CY + 4.2, 4.0)], 0.35, 'pipe_w', seg=10, flow='cw')
            pipe([(-2.0, CY + 4.2, 4.0), (-2.0, 64.0, 4.0), (-2.0, 66.0, 1.0)], 0.35, 'pipe_w', seg=10, bend=1.0, flow='cw')
            pipe([(CAR_X[-1] + 1.4, CY - 1.0, 1.4), (CAR_X[-1] + 4.0, CY - 1.0, 1.4), (CAR_X[-1] + 4.0, 34.4, 1.4)], 0.3, 'pipe_l', seg=10, bend=1.0, flow='slurry')


# ---------------------------------------------------------------- filters, calciners, densification and silos
def finishing():
    with ctx(unit='fin'):
        x0, y0, x1, y1 = VFB
        building(x0, y0, x1, y1, 12.0, 'wall', door=((0, -1, 0), 0.5))
        for i in range(4):
            a = f'VF-0{i + 1}'
            fx = x0 + 7.0 + i * 12.5
            with ctx(asset=a):
                emit(g_frustum_rect((fx, 26.0, 0.2), (5.4, 3.4), (6.0, 4.4), 2.4), 'ss')          # trough
                with ctx(spin='x:0.25', origin=(fx, 26.0, 3.2), name=f'{a}.drum'):
                    lathe((fx - 2.4, 26.0, 3.2), [(0.0, 0), (1.7, 0.05), (1.7, 4.75), (0.0, 4.8)], 'shell' if a != 'VF-02' else 'dark', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
                    for k in range(8):
                        lathe((fx - 2.4 + 0.3 + k * 0.6, 26.0, 3.2), [(1.74, 0), (1.74, 0.08)], 'steel', ax=(1, 0, 0), seg=28)
                for sx in (-2.9, 2.9):
                    box((fx + sx, 26.0, 0.2), (0.5, 1.2, 3.4), 'struct', bevel=0.02)
                motor_x((fx + 3.1, 26.0, 3.2), 1.0, 0.35)
                box((fx, 23.2, 3.4), (5.0, 0.8, 0.2), 'dark', bevel=0)                               # cake belt
                cyl((fx + 2.0, 30.0, 0.2), (fx + 2.0, 30.0, 4.6), 0.9, 'ss', seg=16)                 # filtrate receiver
                pipe([(fx + 2.0, 29.1, 3.6), (fx + 2.0, 27.6, 3.6)], 0.15, 'steel', seg=6)
        with ctx(asset='VF-01'):
            box(((x0 + x1) / 2, 22.0, 3.0), (x1 - x0 - 1.0, 1.2, 0.3), 'dark', bevel=0)                # cake collecting belt
            box((x1 + 3.0, 22.0, 3.0), (6.0, 1.2, 0.3), 'dark', bevel=0)
            pipe([(x0 + 1.0, 31.0, 1.0), (x0 - 1.0, 31.0, 1.0), (x0 - 1.0, 40.0, 1.0), (DS_X[0] - 6, 40.0, 1.0), (DS_X[0] - 6, DSY - 3.6, 1.0)], 0.3, 'pipe_n', seg=10, bend=1.2, flow='liquor')
        # steam calciners: drums along x, steam in at the east end, cyclone and gas cooler at the west
        for i, y in enumerate(CAL_Y):
            a = f'CAL-0{i + 1}'
            with ctx(asset=a):
                X0, X1, Z = 56.0, 84.0, 4.6
                for h in (4.0, 14.0, 24.0):
                    box((X0 + h, y, 0), (1.6, 3.6, 2.4), 'concrete', bevel=0.03)
                for a0, a1, n in halves_x():
                    with ctx(cut='cover', panel=new_panel(), n=n, spin='x:0.3', origin=(X0, y, Z), name=f'{a}.drum'):
                        lathe((X0, y, Z), [(1.8, 0), (1.8, X1 - X0)], 'shell', ax=(1, 0, 0), seg=28, a0=a0, a1=a1, heat='calc')
                        for h in (4.0, 14.0, 24.0):
                            lathe((X0 + h - 0.4, y, Z), [(1.95, 0), (1.95, 0.8)], 'steel', ax=(1, 0, 0), seg=28, a0=a0, a1=a1)
                with ctx(cut='inner', spin='x:0.3', origin=(X0, y, Z), name=f'{a}.tubes'):
                    for k in range(8):
                        t = k * PI / 4
                        cyl((X0 + 0.5, y + 1.1 * math.cos(t), Z + 1.1 * math.sin(t)), (X1 - 0.5, y + 1.1 * math.cos(t), Z + 1.1 * math.sin(t)), 0.16, 'tube', seg=6, heat='steam')
                lathe((X1, y, Z), [(1.8, 0), (1.8, 1.0), (0.4, 1.6), (0.3, 3.0)], 'steel', ax=(1, 0, 0), seg=24)      # steam head and rotary joint
                lathe((X0 - 2.0, y, 0.2), [(1.4, 0), (1.4, 6.6), (0.6, 7.4)], 'steel', seg=20)                      # feed and gas hood
                lathe((X0 - 2.0, y - 3.0, 5.0), [(0.2, 0), (1.0, 2.6), (1.0, 6.0), (0.0, 6.4)], 'ss', seg=16)       # cyclone
                pipe([(X1 + 3.0, y, Z), (X1 + 4.0, y, Z), (X1 + 4.0, y, 10.0), (X1 + 4.0, 34.0, 10.0)], 0.28, 'pipe_s', seg=10, bend=1.0, flow='steam', heat='steam')
                pipe([(X0 - 2.0, y, 7.6), (X0 - 2.0, y, 12.0), (-24.4, 32.0, 12.0)] if i == 0 else [(X0 - 2.0, y, 7.6), (X0 - 2.0, y, 12.0), (X0 - 2.0, CAL_Y[0], 12.0)], 0.3, 'pipe_g', seg=10, bend=1.2, flow='co2')
                box((X1 + 0.5, y, 0), (2.4, 3.0, 2.6), 'concrete', bevel=0.03)
                pipe([(X1 + 1.0, y, 3.0), (DNB[0] - 0.5, y, 3.0)], 0.25, 'steel', seg=8, flow='ash')
        with ctx(asset='CAL-01'):
            box((52.0, 16.0, 3.2), (1.2, 22.0, 0.3), 'dark', bevel=0)                                           # cake feed belt
            pipe([(X1 + 4.0, 34.0, 10.0), (X1 + 4.0, 44.0, 10.0), (BLR[0][1] - 6, 44.0, 10.0)], 0.34, 'pipe_s', seg=10, bend=1.6, flow='steam', heat='steam')
        # densification building: hydrator, fluid bed dryer and cooler per unit
        x0, y0, x1, y1 = DNB
        building(x0, y0, x1, y1, 22.0, 'wall', door=((1, 0, 0), 0.2))
        for a, y in (('DN-01', 8.0), ('DN-02', 22.0)):
            with ctx(asset=a):
                box((99.0, y, 11.0), (17.0, 8.0, 0.2), 'grating', bevel=0)
                lathe((93.0, y, 13.2), [(0.0, 0), (1.6, 0.05), (1.6, 9.0), (0.0, 9.05)], 'ss', ax=(1, 0, 0), seg=24, cap0=True, cap1=True, heat='hyd')   # hydrator
                motor_x((102.2, y, 13.2), 1.2, 0.45)
                emit(g_frustum_rect((98.0, y, 1.0), (8.0, 3.0), (8.0, 4.2), 5.0), 'shell', heat='fbd')           # fluid bed dryer
                box((98.0, y, 6.0), (8.4, 4.4, 0.4), 'steel', bevel=0.03)
                lathe((104.6, y + 2.5, 0.2), [(1.0, 0), (1.0, 8.0), (0.4, 9.0)], 'steel', seg=16)                     # dust cyclone
                pipe([(96.0, y, 13.2), (96.0, y, 7.4)], 0.3, 'ss', seg=8, bend=0.5)
                pipe([(102.0, y, 1.6), (106.5, y, 1.6), (106.5, y, 23.0)], 0.3, 'steel', seg=8, bend=0.8, flow='ash')
        # light and dense ash silos over the truck road, with the conveyor from the densification roof
        for a, y, kind in (('SIL-D', 4.0, 'D'), ('SIL-L', 24.0, 'L')):
            R, H, ZL = 5.5, 24.0, 7.5
            with ctx(asset=a):
                for k in range(4):
                    t = PI / 4 + k * PI / 2
                    box((SX + R * 0.78 * math.cos(t), y + R * 0.78 * math.sin(t), 0), (0.7, 0.7, ZL + 1.5), 'concrete', bevel=0.03)
                lathe((SX, y, ZL), [(0.4, 0), (R, 3.0)], 'concrete', seg=36)
                for a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((SX, y, ZL + 3.0), [(R, 0), (R, H)], 'concrete', seg=36, a0=a0, a1=a1)
                    with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                        lathe((SX, y, ZL + 3.0 + H), [(R, 0), (0.0, 1.2)], 'concrete2', seg=36, a0=a0, a1=a1)
                with ctx(cut='inner'):
                    lv = 0.61
                    lathe((SX, y, ZL + 0.2), [(0.3, 0), (R - 0.15, 2.9), (R - 0.15, 2.9 + H * lv), (R * 0.4, 3.4 + H * lv), (0.0, 3.5 + H * lv)], 'lime', seg=28)
                rail_ring((SX, y), R * 0.95, ZL + 3.4 + H)
                box(((DNB[2] + SX) / 2 - 1.0, y, 34.0), (SX - DNB[2] + 2.0, 2.0, 1.8), 'wall2', bevel=0.03)
                box((DNB[2] + 1.0, y, 22.0), (2.0, 2.0, 12.0), 'wall2', bevel=0.03)
        truck((SX, 4.0, 0), PI / 2)                                    # bulk truck under the dense ash silo
        with ctx(asset='SIL-L'):
            box((SX + 9.0, 24.0, 0), (6.0, 10.0, 6.0), 'wall', bevel=0.05)    # light ash bagging
            box((SX + 9.0, 24.0, 6.0), (6.6, 10.6, 0.3), 'roof', bevel=0.02)
            pipe([(SX + 2.0, 24.0, ZL - 0.5), (SX + 6.0, 24.0, 5.0)], 0.25, 'steel', seg=8, flow='ash')


# ---------------------------------------------------------------- ammonia recovery and distiller waste
def recovery():
    with ctx(unit='rec'):
        for i, x in enumerate(DS_X):
            a = f'DS-0{i + 1}'
            with ctx(asset=a):
                box((x, DSY, 0), (8.0, 8.0, 0.6), 'concrete', bevel=0.04)
                # prelimer (agitated, milk of lime in) at the base, the distiller column above, condenser on top
                for a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((x, DSY, 0.6), [(3.2, 0), (3.2, 7.0), (2.0, 8.4)], 'shell', seg=32, a0=a0, a1=a1, heat='pre')
                column(x, DSY, 8.4, 2.0, 26.0, 'shell', heat='dist')
                with ctx(cut='inner'):
                    lathe((x, DSY, 0.7), [(0.0, 0), (3.1, 0), (3.1, 5.4), (0.0, 5.4)], 'pipe_l' if a != 'DS-03' else 'liquor', seg=24)
                    cyl((x, DSY, 0.8), (x, DSY, 8.4), 0.1, 'steel', seg=6)
                    box((x, DSY, 1.2), (3.6, 0.3, 0.8), 'steel', bevel=0)
                    for k in range(10):
                        lathe((x, DSY, 10.0 + k * 2.4), [(0.0, 0), (1.9, 0), (1.9, 0.12), (0.0, 0.12)], 'steel', seg=18)
                lathe((x, DSY, 35.6), [(0.6, 0), (0.6, 1.0), (1.0, 1.2), (1.0, 4.6), (0.0, 4.9)], 'ss', seg=18)   # condenser
                rail_ring((x, DSY), 2.1, 20.0)
                rail_ring((x, DSY), 2.1, 33.6)
                pipe([(x + 2.2, DSY - 2.0, 1.2), (x + 2.2, DSY - 6.0, 1.2), (x + 2.2, DSY - 6.0, 0.3)], 0.25, 'pipe_l', seg=8, bend=0.6)
                pipe([(x + 4.0, DSY + 1.0, 18.0), (x + 2.0, DSY + 1.0, 18.0)], 0.2, 'pipe_s', seg=8, heat='steam')
        with ctx(asset='DS-01'):
            pipe([(DS_X[0] - 4, DSY + 1.0, 18.0), (DS_X[2] + 4, DSY + 1.0, 18.0), (DS_X[2] + 6, DSY + 1.0, 18.0), (BLR[0][1] - 6, 50.0, 18.0), (BLR[0][1] - 6, 44.0, 10.0)],
                 0.3, 'pipe_s', seg=10, bend=2.0, flow='steam', heat='steam')
        # distiller waste to the settling ponds, clear liquor to the sea
        with ctx(asset='DW-01'):
            pipe([(DS_X[0] + 2.2, DSY - 6.0, 0.3), (DS_X[2] + 2.2, DSY - 6.0, 0.3), (88.0, 48.0, 0.3), (88.0, -40.0, 0.3), (88.0, -55.0, 0.3), (70.0, -60.0, 1.0)],
                 0.35, 'pipe_l', seg=10, bend=3.0, flow='waste')
            for (x0, x1) in ((12.0, 58.0), (62.0, 108.0)):
                y0, y1 = -82.0, -56.0
                cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
                box((cx, y0, 0), (x1 - x0, 1.2, 2.4), 'concrete', bevel=0.05)
                box((cx, y1, 0), (x1 - x0, 1.2, 2.4), 'concrete', bevel=0.05)
                box((x0, cy, 0), (1.2, y1 - y0, 2.4), 'concrete', bevel=0.05)
                box((x1, cy, 0), (1.2, y1 - y0, 2.4), 'concrete', bevel=0.05)
                poly([(x0 + 0.6, y0 + 0.6, 1.2), (x1 - 0.6, y0 + 0.6, 1.2), (x1 - 0.6, y1 - 0.6, 1.2), (x0 + 0.6, y1 - 0.6, 1.2)], 'liquor')
                emit(g_icosphere((x0 + (x1 - x0) * 0.7, cy + 3, 0.8), 9.0, 2, 0.12), 'waste')
                emit(g_icosphere((x0 + (x1 - x0) * 0.35, cy - 4, 0.6), 7.0, 2, 0.12), 'waste')
            pipe([(12.0, -70.0, 1.0), (4.0, -70.0, 1.0), (4.0, -88.0, 0.2), (4.0, -100.0, -1.6)], 0.4, 'pipe_l', seg=10, bend=2.0, flow='liquor')
            box((-2.0, -66.0, 0), (3.6, 2.8, 2.8), 'white', bevel=0.08)                                          # outfall analyser
            box((-2.0, -66.0, 2.8), (4.0, 3.2, 0.2), 'roof', bevel=0.02)


# ---------------------------------------------------------------- utilities
def boiler(a, x):
    y = BY
    W = 11.0
    with ctx(asset=a):
        box((x, y, -0.05), (W + 2, W + 2, 0.3), 'concrete', bevel=0.03)
        for n, c, s in (((0, -1, 0), (x, y - W / 2, 0.3), (W, 0.2, 34)), ((0, 1, 0), (x, y + W / 2, 0.3), (W, 0.2, 34)),
                        ((-1, 0, 0), (x - W / 2, y, 0.3), (0.2, W - 0.4, 34)), ((1, 0, 0), (x + W / 2, y, 0.3), (0.2, W - 0.4, 34))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.02)
                for k in range(1, 8):
                    if n[1]:
                        box((x, c[1] + n[1] * 0.15, 0.3 + k * 4.4), (W, 0.12, 0.25), 'struct', bevel=0)
                    else:
                        box((c[0] + n[0] * 0.15, y, 0.3 + k * 4.4), (0.12, W - 0.4, 0.25), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((x, y, 34.3), (W + 0.4, W + 0.4, 0.4), 'casing', bevel=0.03)
        with ctx(cut='inner'):
            box((x, y, 0.3), (W - 1.0, W - 1.0, 0.3), 'refr', bevel=0)
            emit(g_icosphere((x, y - 1.0, 9.0), 3.6, 2, 1.8), 'refr', heat='furnace')                            # fireball
            for k in range(11):
                cyl((x - 4.8 + k * 0.96, y + 4.8, 0.8), (x - 4.8 + k * 0.96, y + 4.8, 33.0), 0.22, 'tube', seg=6, heat='wall')
            for j in range(6):
                cyl((x - 3.6 + j * 1.44, y + 1.5, 22.0), (x - 3.6 + j * 1.44, y + 1.5, 33.0), 0.3, 'tube', seg=6, heat='wall')
        lathe((x - 5.0, y + 1.0, 36.0), [(0.0, 0), (1.1, 0.1), (1.1, 10.0), (0.0, 10.1)], 'steel', ax=(1, 0, 0), seg=18, heat='drum')
        for sx in (-3.5, 3.5):
            box((x + sx, y + 1.0, 34.7), (0.5, 0.5, 0.6), 'struct', bevel=0)
        # coal bunker bay on the north side, the ESP and the flue to the common stack
        box((x, y + W / 2 + 3.0, 0), (W, 5.0, 30.0), 'wall2', bevel=0.05)
        emit(g_frustum_rect((x, y + W / 2 + 3.0, 14.0), (3.0, 2.0), (W - 1, 4.6), 6.0), 'steel')
        box((x, y + W / 2 + 3.0, 30.0), (W + 0.4, 5.4, 0.3), 'roof', bevel=0.02)


def utilities():
    with ctx(unit='util'):
        for a, x in BLR:
            boiler(a, x)
        with ctx(asset='BLR-01'):
            sx, sy = 104.0, 76.0
            box((sx, sy, 0), (8, 8, 0.6), 'concrete', bevel=0.05)
            lathe((sx, sy, 0.6), [(3.0, 0), (2.8, 10), (2.3, 50), (2.2, 66)], 'concrete', seg=28)
            lathe((sx, sy, 0.6), [(2.25, 62), (2.3, 66)], 'red', seg=28)
            lathe((sx, sy, 34.0), [(2.6, 0), (4.0, 0), (4.0, 0.2), (2.6, 0.2)], 'grating', seg=28)
            for a2, x in BLR:
                box((x, 70.0, 0), (9.0, 6.0, 12.0), 'casing', bevel=0.05)                                        # ESP
                for k in range(3):
                    emit(g_frustum_rect((x - 3.0 + k * 3.0, 70.0, 2.0), (0.8, 0.8), (2.8, 5.6), 2.0), 'casing')
                pipe([(x + 4.6, 70.0, 6.0), (sx - 3.4 if x < sx else sx + 3.4, sy - 2.0, 6.0), (sx, sy, 6.0)], 1.0, 'casing', seg=14, bend=2.0, flow='flue')
            # coal conveyor from the yard into the bunker bays
            box((104.0, 63.0, 28.0), (36.0, 2.4, 2.0), 'wall2', bevel=0.03)
            beam((122.0, 63.0, 28.0), (128.0, 63.0, 0.0), 1.8, 'wall2')
        # back-pressure turbine hall
        building(86, 36, 112, 48, 14.0, 'wall', asset='STG-01', door=((1, 0, 0), 0.5))
        with ctx(asset='STG-01'):
            box((98.0, 42.0, 0.2), (20.0, 5.0, 2.6), 'concrete2', bevel=0.04)
            with ctx(spin='x:3.0', origin=(91.0, 42.0, 4.4), name='STG-01.rotor'):
                lathe((91.0, 42.0, 4.4), [(0.2, -0.3), (1.0, 0), (1.4, 1.0), (1.7, 4.0), (1.9, 7.0), (0.8, 7.6), (0.3, 8.2)], 'pipe_s', ax=(1, 0, 0), seg=24, heat='turbine')
            lathe((100.0, 42.0, 4.4), [(0.0, 0), (1.6, 0.2), (1.8, 1.2), (1.8, 6.6), (1.6, 7.6), (0.0, 7.8)], 'motor', ax=(1, 0, 0), seg=24, heat='gen')
            box((104.0, 42.0, 2.8), (2.6, 4.2, 2.8), 'motor', bevel=0.1)
            box((99.0, 47.2, 12.4), (25.0, 0.5, 0.5), 'yellow', bevel=0)
            box((99.0, 36.8, 12.4), (25.0, 0.5, 0.5), 'yellow', bevel=0)
            pipe([(BLR[0][1] - 5.0, BY + 1.0, 36.0), (BLR[0][1] - 7.0, BY + 1.0, 36.0), (BLR[0][1] - 7.0, 46.0, 16.0), (BLR[0][1] - 7.0, 44.0, 6.0), (90.4, 44.0, 6.0), (90.4, 42.0, 5.6)],
                 0.4, 'pipe_s', seg=12, bend=2.0, flow='steam', heat='hp')
        # cooling towers: 8 induced draft cells each; fan 4 of CTW-02 is stopped
        for a, x0 in CTW:
            with ctx(asset=a):
                box((x0 + 20.0, 71.0, 0), (41.0, 11.0, 1.2), 'concrete', bevel=0.04)                              # basin
                box((x0 + 20.0, 71.0, 1.2), (40.0, 10.0, 8.4), 'wall2', bevel=0.08)
                with ctx(cut='inner'):
                    box((x0 + 20.0, 71.0, 3.0), (39.0, 9.0, 3.0), 'fill', bevel=0)
                for k in range(8):
                    fx = x0 + 2.5 + k * 5.0
                    lathe((fx, 71.0, 9.6), [(2.2, 0), (2.3, 2.6), (2.4, 2.8)], 'pipe_w', seg=24)
                    stopped = a == 'CTW-02' and k == 3
                    with ctx(**({} if stopped else dict(spin='y:2.2', origin=(fx, 71.0, 10.6), name=f'{a}.fan{k}'))):
                        for j in range(4):
                            t = j * PI / 2 + 0.3
                            beam((fx, 71.0, 10.6), (fx + 2.0 * math.cos(t), 71.0 + 2.0 * math.sin(t), 10.6), 0.35, 'dark')
                    lathe((fx, 71.0, 10.4), [(0.3, 0), (0.3, 0.5), (0.0, 0.6)], 'motor', seg=10)
                pipe([(x0 + 20.0, 65.4, 0.8), (x0 + 20.0, 62.0, 0.8), (-2.0, 62.0, 0.8) if a != 'CTW-02' else (x0 + 20.0, 62.0, 0.8)], 0.5, 'pipe_w', seg=12, bend=1.6, flow='cw')
        # 132 kV incomer
        with ctx(asset='GRID-01'):
            x, y = 72.0, 74.0
            box((x, y, 0), (20, 12, 0.2), 'concrete2', bevel=0)
            for k in range(2):
                with xf((x - 5 + k * 9, y - 1, 0.2)):
                    box((0, 0, 0), (4.4, 3.2, 0.4), 'concrete', bevel=0.03)
                    box((0, 0, 0.4), (3.6, 2.4, 3.2), 'xfmr', bevel=0.08, heat='xfmr')
                    for j in range(5):
                        box((-1.6 + j * 0.8, -1.4, 0.7), (0.1, 0.4, 2.6), 'xfmr', bevel=0)
                    for j in (-1.0, 0, 1.0):
                        cyl((j, 0.4, 3.6), (j, 0.4, 5.0), 0.1, 'porcelain', seg=8)
            for gx in (x - 9, x + 9):
                beam((gx, y + 4.5, 0.2), (gx, y + 4.5, 12.0), 0.4, 'steel')
            beam((x - 9, y + 4.5, 12.0), (x + 9, y + 4.5, 12.0), 0.4, 'steel')


def build():
    mats()
    site()
    brine()
    lime()
    carbonation()
    finishing()
    recovery()
    utilities()


VIEWS = {
    'overview': ((-150, -200, 150), (0, 0, 0), 30),
    'kilns': ((-50, -50, 50), (-82, 8, 14), 30),
    'towers': ((40, 5, 45), (20, 50, 14), 30),
    'finishing': ((120, -40, 50), (80, 15, 6), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'sodaash.glb'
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
