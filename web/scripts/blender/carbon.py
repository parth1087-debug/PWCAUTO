"""Dahej carbon black works (Shyamal Carbon): the 3D twin model, built with Blender (bpy), one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/carbon.py --out web/public/models/carbon.glb [--pack] [--renders DIR]

Same asset ids as demos/carbon.js. Furnace process from oil to pellets:
feedstock oil tanks TK-01..03 in their bund (south-west); four horizontal furnace reactors RX-01..04 on one steel
structure, each with its air preheater APH-01..04 and process air blower; four main unit bag filters MUF-01..04 with
8 compartments each; the pelletising and drying building with pin pelletisers PEL-01..04 over rotary dryers
DRY-01..04; the bucket elevator and the bulk silos SIL-330, SIL-550, SIL-220 and SIL-OG over the truck road with
the bag packer PKR-01; and the tail gas power plant in the north: boilers TGB-01 and TGB-02, the 21 MW turbine
STG-01, the boiler stack STK-01 with CEMS and the 66 kV supply GRID-01.

Cutaway: reactor shells, preheaters, filter housings, building walls and roofs, tank shells and the boiler casings
open to show the refractory and flame, the quench lances, the bags, the drums, the tube banks and the turbine.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, poly, emit, ctx, xf, new_panel, beam, duct, material,  # noqa: E402
                 g_box, g_frustum_rect, g_poly, g_icosphere, build_objects)

PI = math.pi
# reactor lines: (reactor, preheater, filter, pelletiser, dryer, y of the line)
LINES = [('RX-01', 'APH-01', 'MUF-01', 'PEL-01', 'DRY-01', -16.0), ('RX-02', 'APH-02', 'MUF-02', 'PEL-02', 'DRY-02', -8.0),
         ('RX-03', 'APH-03', 'MUF-03', 'PEL-03', 'DRY-03', 6.0), ('RX-04', 'APH-04', 'MUF-04', 'PEL-04', 'DRY-04', 14.0)]
XB, ZR, RL = -100.0, 6.0, 30.0         # reactor burner end x, axis height, length
XA = -63.0                              # air preheater x
MUF_X = [-42.0, -24.0, -6.0, 12.0]      # bag filter centres (x); housing y -16..14
MY0, MY1 = -16.0, 14.0
FIN = (40.0, -22.0, 90.0, 20.0)         # pelletising and drying building
DRY_Y = [-15.0, -5.0, 5.0, 14.0]
SX = 110.0                              # silo row x (the truck road runs under it)
SILOS = [('SIL-330', -15.0, 6.0, 30.0, 0.62), ('SIL-550', 0.0, 5.0, 26.0, 0.5), ('SIL-220', 13.0, 5.0, 26.0, 0.7), ('SIL-OG', 24.5, 3.6, 20.0, 0.35)]
TANKS = [('TK-01', -106.0, -54.0, 0.64), ('TK-02', -84.0, -54.0, 0.71), ('TK-03', -62.0, -54.0, 0.38)]
TGB = [('TGB-01', -18.0), ('TGB-02', 2.0)]
BY = 50.0                               # boiler furnace centre y
ZTG = 21.0                              # tail gas header height


def mats():
    material('ground', '#c9c4b6', 0.0, 0.95)
    material('lawn', '#a9b38f', 0.0, 1.0)
    material('asphalt', '#5b5e63', 0.0, 0.9)
    material('concrete', '#c6c3bb', 0.0, 0.88)
    material('concrete2', '#aeaaa2', 0.0, 0.9)
    material('white', '#eceae4', 0.05, 0.5)
    material('wall', '#dfe2e3', 0.2, 0.55)
    material('wall2', '#c7ccd1', 0.25, 0.5)
    material('roof', '#8f9ba7', 0.5, 0.45)
    material('glass', '#33475c', 0.4, 0.12)
    material('steel', '#8e969f', 0.55, 0.45)
    material('shell', '#7d858d', 0.6, 0.5)          # reactor and preheater shells
    material('ss', '#b8bec5', 0.85, 0.28)
    material('struct', '#56616c', 0.35, 0.55)
    material('grating', '#868e96', 0.5, 0.6)
    material('dark', '#353b43', 0.3, 0.6)
    material('black', '#1d1f22', 0.1, 0.8)          # carbon black, pellets
    material('refr', '#c9a77f', 0.0, 0.9)           # refractory hot face
    material('refr2', '#a7876a', 0.0, 0.9)
    material('motor', '#3b5d8c', 0.25, 0.45)
    material('pump_g', '#3d746d', 0.25, 0.45)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('red', '#a9473d', 0.1, 0.6)
    material('tank', '#d8d6cf', 0.3, 0.5)
    material('oil', '#2a2320', 0.2, 0.25)
    material('pipe_oil', '#6a4a32', 0.3, 0.5)
    material('pipe_air', '#b9c1c9', 0.5, 0.4)
    material('pipe_w', '#3e6f9e', 0.3, 0.45)
    material('pipe_tg', '#8b8270', 0.4, 0.5)        # tail gas
    material('pipe_st', '#c4c9cd', 0.6, 0.35)       # insulated steam / hot ducts
    material('bag', '#e6e2d6', 0.0, 0.85)
    material('bag_torn', '#3a3835', 0.0, 0.85)
    material('casing', '#9aa6ad', 0.45, 0.45)       # boiler casing
    material('tube', '#7a6a5e', 0.5, 0.5)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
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
    lathe((o[0], o[1], z + 1.0), [(r, 0), (r, 0.05)], 'yellow', seg=40, a0=a0, a1=a1)
    lathe((o[0], o[1], z + 0.5), [(r, 0), (r, 0.04)], 'yellow', seg=40, a0=a0, a1=a1)


def motor_x(at, L=1.2, r=0.4, heat='motor'):
    x, y, z = at
    lathe((x, y, z), [(0.06, -0.05), (r * 0.9, 0), (r, 0.1), (r, L), (r * 0.9, L + 0.1), (0.1, L + 0.15)], 'motor', ax=(1, 0, 0), seg=16, cap0=True, cap1=True, heat=heat)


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
            for k in (-2.2, 0, 2.2):
                lathe((-1.6 + k, 0, 3.75), [(0.25, 0), (0.25, 0.3)], 'steel', seg=10)
        else:
            box((-1.6, 0, 1.25), (7.0, 2.5, 2.6), 'white', bevel=0.06)
        for x in (4.2, -0.6, -1.9, -4.4):
            for y in (-1.1, 1.1):
                lathe((x, y, 0.55), [(0.0, -0.18), (0.55, -0.18), (0.55, 0.18), (0.0, 0.18)], 'tyre', ax=(0, 1, 0), seg=12)


# ---------------------------------------------------------------- site
def site():
    with ctx(unit='site-ground', asset=None):
        emit(g_box((5, 0, -0.4), (270, 160, 0.4), 0), 'lawn')
        emit(g_box((0, 0, 0), (250, 146, 0.06), 0), 'ground')
        # the one truck road: gate on the east, along the silo row and to the packer dock
        for (c, s) in (((SX, 2, 0), (8, 92, 0.1)), ((126, -40, 0), (40, 8, 0.1))):
            emit(g_box(c, s, 0), 'asphalt')
        for y in range(-38, 46, 6):
            box((SX, y, 0.1), (0.15, 2.6, 0.01), 'white', bevel=0)
    for (x, y, s) in ((-118, 40, 1.0), (-104, 52, 0.9), (126, 62, 1.0), (-30, -66, 0.9)):
        tree(x, y, s)


# ---------------------------------------------------------------- feedstock
def tank_farm():
    with ctx(unit='feed'):
        with ctx(asset='TK-02'):
            for (c, s) in (((-84, -71, 0), (76, 0.5, 1.4)), ((-84, -37, 0), (76, 0.5, 1.4)), ((-122, -54, 0), (0.5, 34, 1.4)), ((-46, -54, 0), (0.5, 34, 1.4))):
                box(c, s, 'concrete', bevel=0.03)        # bund wall
        for a, x, y, lvl in TANKS:
            R, H = 9.0, 15.0
            with ctx(asset=a):
                box((x, y, 0), (2 * R + 1.0, 2 * R + 1.0, 0.3), 'concrete2', bevel=0.05)
                for a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((x, y, 0.3), [(R, 0), (R, H)], 'tank', seg=48, a0=a0, a1=a1, heat='oil')
                        for k in range(1, 5):
                            lathe((x, y, 0.3 + k * 3.0), [(R + 0.05, 0), (R + 0.05, 0.12)], 'steel', seg=48, a0=a0, a1=a1)
                    with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                        lathe((x, y, H + 0.3), [(R, 0), (R * 0.6, 0.9), (0.0, 1.4)], 'tank', seg=48, a0=a0, a1=a1)
                with ctx(cut='inner'):
                    lathe((x, y, 0.3), [(0.0, 0), (R - 0.1, 0), (R - 0.1, H * lvl), (0.0, H * lvl)], 'oil', seg=40)
                    for k in range(3):        # steam heating coils
                        lathe((x, y, 1.0 + k * 0.6), [(R * 0.7, 0), (R * 0.7 + 0.15, 0.15), (R * 0.7, 0.3)], 'pipe_st', seg=32, heat='oil')
                rail_ring((x, y), R * 0.98, H + 0.6)
                for k in range(12):          # stair round the shell
                    t = -PI / 2 + k * 0.12
                    z = 0.3 + k * (H / 12)
                    box((x + (R + 0.6) * math.cos(t), y + (R + 0.6) * math.sin(t), z), (1.0, 1.0, 0.12), 'grating', bevel=0, rotz=t)
                lathe((x + R * 0.5, y, H + 1.0), [(0.3, 0), (0.3, 1.0), (0.4, 1.2), (0.0, 1.3)], 'steel', seg=10)   # vent
        # oil pump shed and the two headers to the reactors: tank 2 feeds lines 1 and 2, tank 1 feeds lines 3 and 4
        with ctx(asset='TK-02'):
            box((-92, -32, 0), (14, 6, 0.25), 'concrete', bevel=0.03)
            box((-92, -32, 4.2), (14.6, 6.6, 0.2), 'roof', bevel=0.02)
            for (cx, cy) in ((-98.8, -34.8), (-85.2, -34.8), (-98.8, -29.2), (-85.2, -29.2)):
                box((cx, cy, 0.25), (0.3, 0.3, 4.0), 'struct', bevel=0)
            for k in range(4):
                with xf((-97 + k * 3.2, -32, 0.25), PI / 2, 0.55):
                    box((0.5, 0, 0), (2.6, 0.9, 0.25), 'dark', bevel=0.03)
                    lathe((-0.3, 0, 0.6), [(0.2, -0.25), (0.38, -0.2), (0.42, 0.05), (0.33, 0.25)], 'pump_g', ax=(0, 1, 0), seg=14, cap0=True, cap1=True)
                    motor_x((0.4, 0, 0.6), 1.1, 0.36)
            pipe([(-84, -44.6, 1.2), (-84, -38, 1.2), (-90, -36, 1.2), (-90, -34, 1.2)], 0.25, 'pipe_oil', seg=10, bend=1.0, flow='oil')
            pipe([(-90, -30, 1.2), (-90, -26, 1.2), (-90, -26, 9.2), (-90, -10, 9.2)], 0.25, 'pipe_oil', seg=10, bend=1.0, flow='oil')
        with ctx(asset='TK-01'):
            pipe([(-106, -44.6, 1.6), (-106, -38, 1.6), (-96, -36, 1.6), (-96, -34, 1.6)], 0.25, 'pipe_oil', seg=10, bend=1.0, flow='oil')
            pipe([(-96, -30, 1.6), (-96, -26, 1.6), (-94, -24, 9.8), (-94, 12, 9.8)], 0.25, 'pipe_oil', seg=10, bend=1.0, flow='oil')
        with ctx(asset='TK-03'):
            pipe([(-62, -44.6, 1.0), (-62, -40, 1.0), (-84, -40, 1.0)], 0.22, 'pipe_oil', seg=10, bend=1.0)
            pipe([(-130, -62, 0.8), (-120, -62, 0.8), (-62, -64, 0.8), (-62, -63, 0.8)], 0.3, 'pipe_oil', seg=10, bend=2.0, flow='oil')   # jetty line


# ---------------------------------------------------------------- reactors
def reactor(a, aph, y, i):
    """Horizontal furnace reactor along +x: burner and combustion chamber, choke, reaction section with quench lances."""
    o = (XB, y, ZR)
    shell = [(1.55, 0.0), (1.55, 6.0), (1.05, 7.6), (1.05, 9.2), (1.2, 10.4), (1.2, RL)]
    hot = [(1.0, 0.0), (1.0, 5.8), (0.5, 7.5), (0.5, 9.0), (0.7, 10.4), (0.7, 13.0)]
    cool = [(0.7, 13.0), (0.7, RL)]
    with ctx(asset=a):
        for a0, a1, n in halves_x():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe(o, shell[:3], 'shell', ax=(1, 0, 0), seg=28, a0=a0, a1=a1, heat='shell')
                lathe(o, shell[2:4], 'shell', ax=(1, 0, 0), seg=28, a0=a0, a1=a1, heat='hot' if a == 'RX-02' else 'shell')
                lathe(o, shell[3:], 'shell', ax=(1, 0, 0), seg=28, a0=a0, a1=a1, heat='shell')
                for h in (3.0, 12.0, 18.0, 24.0):
                    r = 1.58 if h < 6 else 1.23
                    lathe((XB + h, y, ZR), [(r, 0), (r, 0.25)], 'steel', ax=(1, 0, 0), seg=28, a0=a0, a1=a1)
        lathe(o, [(0.0, -0.1), (1.6, -0.1), (1.6, 0.0)], 'steel', ax=(1, 0, 0), seg=28)        # burner end plate
        lathe((XB + RL, y, ZR), [(1.2, 0), (1.2, 0.3), (0.0, 0.3)], 'steel', ax=(1, 0, 0), seg=28)
        # burner: gas gun and air inlet scroll
        cyl((XB - 1.6, y, ZR), (XB - 0.1, y, ZR), 0.25, 'steel', seg=10)
        box((XB + 1.5, y, ZR + 1.4), (2.0, 1.6, 1.0), 'shell', bevel=0.1)
        with ctx(cut='inner'):
            lathe(o, hot, 'refr', ax=(1, 0, 0), seg=24, heat='flame')
            lathe(o, cool, 'refr2', ax=(1, 0, 0), seg=24, heat='smoke')
            lathe((XB + 0.2, y, ZR), [(0.0, 0), (0.85, 0.8), (0.55, 4.5), (0.0, 6.5)], 'refr', ax=(1, 0, 0), seg=16, heat='flame')   # flame core
            for k in range(4):            # first quench spray cones
                t = k * PI / 2 + PI / 4
                lathe((XB + 13.0, y + 0.55 * math.cos(t), ZR + 0.55 * math.sin(t)), [(0.0, 0), (0.35, 0.9)], 'white', ax=(1, 0, 0), seg=10)
        # oil injectors at the choke (radial)
        for k in range(3):
            t = PI / 2 + (k - 1) * 0.7
            p0 = (XB + 8.2, y + 1.1 * math.cos(t), ZR + 1.1 * math.sin(t))
            p1 = (XB + 8.2, y + 2.2 * math.cos(t), ZR + 2.2 * math.sin(t))
            cyl(p0, p1, 0.08, 'pipe_oil', seg=6)
        pipe([(XB + 8.2, y + 1.6, ZR + 2.4), (XB + 8.2, y + 3.0, ZR + 2.4), (XB + 8.2, y + 3.0, 9.4), (-90.0 if i < 2 else -94.0, y + 3.0, 9.4)], 0.07, 'pipe_oil', seg=6, bend=0.4)
        # quench lances: first quench (the story on RX-03) and the second quench
        for (h, rr) in ((13.0, 1.25), (24.0, 1.25)):
            for k in range(4):
                t = k * PI / 2 + PI / 4
                cyl((XB + h, y + rr * math.cos(t), ZR + rr * math.sin(t)), (XB + h, y + (rr + 0.9) * math.cos(t), ZR + (rr + 0.9) * math.sin(t)), 0.07, 'pipe_w', seg=6)
            lathe((XB + h - 0.15, y, ZR), [(2.15, 0), (2.15, 0.3)], 'pipe_w', ax=(1, 0, 0), seg=28)
        pipe([(XB + 13.0, y - 2.15, ZR), (XB + 13.0, y - 2.6, ZR), (XB + 13.0, y - 2.6, 1.2), (XB + 24.0, y - 2.6, 1.2), (XB + 24.0, y - 2.6, ZR), (XB + 24.0, y - 2.15, ZR)],
             0.08, 'pipe_w', seg=6, bend=0.3, flow='water')
        # saddles
        for h in (2.0, 11.0, 20.0, 28.0):
            box((XB + h, y, 3.6), (0.8, 2.6, 1.1 if h < 6 else 1.6), 'struct', bevel=0.02)
        # smoke to the preheater
        pipe([(XB + RL + 0.3, y, ZR), (XA - 2.2, y, ZR), (XA - 1.6, y, ZR)], 0.9, 'pipe_st', seg=16, bend=0.8, flow='smoke', heat='smoke')
    with ctx(asset=aph):
        H0, H1, R = 1.0, 19.0, 1.7
        for a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((XA, y, 0), [(R, H0 + 1.4), (R, H1), (R * 0.6, H1 + 1.0)], 'shell', seg=28, a0=a0, a1=a1, heat='aph')
                for z in (4.0, 9.0, 14.0):
                    lathe((XA, y, z), [(R + 0.04, 0), (R + 0.04, 0.2)], 'steel', seg=28, a0=a0, a1=a1)
        lathe((XA, y, 0), [(0.3, H0), (R, H0 + 1.4)], 'shell', seg=28)                         # bottom cone
        with ctx(cut='inner'):
            for k in range(7):
                t = k * 2 * PI / 7
                cyl((XA + 0.9 * math.cos(t), y + 0.9 * math.sin(t), 2.6), (XA + 0.9 * math.cos(t), y + 0.9 * math.sin(t), H1 - 0.6), 0.16, 'tube', seg=6, heat='aph')
            cyl((XA, y, 2.6), (XA, y, H1 - 0.6), 0.16, 'tube', seg=6, heat='aph')
        for (sx, sy) in ((-1.6, -1.6), (1.6, -1.6), (-1.6, 1.6), (1.6, 1.6)):
            box((XA + sx, y + sy, 0), (0.3, 0.3, 4.5), 'struct', bevel=0)
        # hot process air back over the reactor to the burner
        pipe([(XA, y, H1 + 1.0), (XA, y, H1 + 2.0), (XA - 2, y + 2.2, H1 + 2.0), (XB + 1.5, y + 2.2, 11.0), (XB + 1.5, y + 2.2, 8.4), (XB + 1.5, y, 7.9)],
             0.6, 'pipe_st', seg=14, bend=1.6, flow='air', heat='air')
        # cold air from the blower house in at the preheater shell bottom
        pipe([(-118, y + 2.4, 2.0), (XA - 2.8, y + 2.4, 2.0), (XA - 1.6, y + 1.0, 3.2)], 0.5, 'pipe_air', seg=12, bend=1.2, flow='air')


def reactors():
    with ctx(unit='reactors'):
        for (a, aph, _m, _p, _d, y), i in zip(LINES, range(4)):
            reactor(a, aph, y, i)
        # one steel structure: columns, beams and the operating floor at the quench lances
        with ctx(asset=None):
            for x in (-102.0, -94.0, -86.0, -78.0, -70.0):
                for y in (-20.0, -3.0, 2.0, 19.0):
                    box((x, y, 0), (0.45, 0.45, 10.2), 'struct', bevel=0.02)
                for (y0, y1) in ((-20.0, -3.0), (2.0, 19.0)):
                    beam((x, y0, 10.2), (x, y1, 10.2), 0.4, 'struct')
            for y in (-20.0, -3.0, 2.0, 19.0):
                beam((-102, y, 10.2), (-70, y, 10.2), 0.4, 'struct')
            for (y0, y1) in ((-20.0, -3.0), (2.0, 19.0)):
                box((-87.0, (y0 + y1) / 2, 3.0), (2.4, y1 - y0, 0.12), 'grating', bevel=0)
                for x in (-88.2, -85.8):
                    beam((x, y0, 4.1), (x, y1, 4.1), 0.06, 'yellow')
            for k in range(10):         # stair up to the floor
                box((-84.0 + k * 0.3, -21.0, 0.3 * k), (0.32, 1.2, 0.08), 'grating', bevel=0)
            beam((-84.0, -21.6, 1.0), (-81.0, -21.6, 3.8), 0.06, 'yellow')
        # process air blower house: one blower per line
        building(-126, -22, -112, 22, 8.0, 'wall2', door=((1, 0, 0), 0.5))
        for (a, _x, _m, _p, _d, y) in LINES:
            with ctx(asset=a):
                box((-121, y + 2.4, 0.2), (5.4, 3.0, 0.3), 'dark', bevel=0.03)
                lathe((-121.5, y + 2.4, 2.0), [(0.0, -0.6), (1.4, -0.6), (1.4, 0.6), (0.0, 0.6)], 'pump_g', ax=(0, 1, 0), seg=18)
                motor_x((-120.2, y + 2.4, 1.2), 2.0, 0.6)
                pipe([(-121.5, y + 2.4, 3.4), (-121.5, y + 2.4, 4.2), (-118.0, y + 2.4, 4.2), (-118.0, y + 2.4, 2.0)], 0.5, 'pipe_air', seg=12, bend=0.8)


# ---------------------------------------------------------------- bag filters
def bag_filter(a, x, y_line, torn_comp=None):
    """Main unit filter: 2 x 4 compartments (1-4 west row from the south, 5-8 east row), hoppers, bags, clean gas plenum."""
    W, ZH, ZT = 13.0, 6.0, 18.0
    x0, x1 = x - W / 2, x + W / 2
    with ctx(asset=a):
        for xx in (x0 + 0.3, x, x1 - 0.3):
            for yy in (MY0 + 0.3, MY0 + 7.5, MY0 + 15.0, MY0 + 22.5, MY1 - 0.3):
                box((xx, yy, 0), (0.4, 0.4, ZH), 'struct', bevel=0.02)
        for col in range(2):
            for row in range(4):
                cx, cy = x0 + W / 4 + col * W / 2, MY0 + 3.75 + row * 7.5
                emit(g_frustum_rect((cx, cy, 2.6), (0.8, 0.8), (W / 2 - 0.2, 7.3), ZH - 2.6), 'shell', heat='muf')     # hopper
                cyl((cx, cy, 1.4), (cx, cy, 2.6), 0.3, 'dark', seg=10)                                               # rotary valve
                comp = col * 4 + row + 1
                torn = comp == torn_comp
                with ctx(cut='inner'):
                    for i in range(3):
                        for j in range(4):
                            bx, by = cx - 1.9 + i * 1.9, cy - 2.6 + j * 1.75
                            top = ZT - 2.0 if not (torn and (i + j) % 2 == 0) else ZT - 6.5
                            cyl((bx, by, ZH + 0.8), (bx, by, top), 0.32, 'bag_torn' if torn else 'bag', seg=8)
        with ctx(cut='inner'):
            box((x, (MY0 + MY1) / 2, ZH), (0.2, MY1 - MY0 - 0.4, ZT - ZH - 1.6), 'steel', bevel=0)
            for row in range(1, 4):
                box((x, MY0 + row * 7.5, ZH), (W - 0.4, 0.15, ZT - ZH - 1.6), 'steel', bevel=0)
        cx, cy = x, (MY0 + MY1) / 2
        for n, c, s in (((0, -1, 0), (cx, MY0 + 0.1, ZH), (W, 0.2, ZT - ZH)), ((0, 1, 0), (cx, MY1 - 0.1, ZH), (W, 0.2, ZT - ZH)),
                        ((-1, 0, 0), (x0 + 0.1, cy, ZH), (0.2, MY1 - MY0 - 0.4, ZT - ZH)), ((1, 0, 0), (x1 - 0.1, cy, ZH), (0.2, MY1 - MY0 - 0.4, ZT - ZH))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.02, heat='muf')
                if n[1] == 0:
                    for k in range(1, 6):
                        box((c[0] + n[0] * 0.15, MY0 + k * 5.0, ZH), (0.12, 0.25, ZT - ZH), 'struct', bevel=0)
                else:
                    for k in range(1, 4):
                        box((x0 + k * W / 4, c[1] + n[1] * 0.15, ZH), (0.25, 0.12, ZT - ZH), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((cx, cy, ZT), (W + 0.2, MY1 - MY0, 0.3), 'casing', bevel=0.03, heat='muf')
            for row in range(4):     # reverse-air valves on the roof
                for col in range(2):
                    lathe((x0 + W / 4 + col * W / 2, MY0 + 3.75 + row * 7.5, ZT + 0.3), [(0.5, 0), (0.5, 0.8), (0.2, 1.2), (0.0, 1.2)], 'steel', seg=12)
        # walkway rails on the roof
        for yy in (MY0 + 0.2, MY1 - 0.2):
            box((cx, yy, ZT + 1.3), (W, 0.05, 0.06), 'yellow', bevel=0)
        # smoke inlet duct from the preheater: under the hoppers to the filter's west side and up into the inlet manifold
        pipe([(XA + 1.2, y_line, 2.6), (XA + 3, y_line, 1.6), (x0 - 1.6, y_line, 1.6), (x0 - 1.6, y_line, ZH + 1.0), (x0 + 0.2, y_line, ZH + 1.0)],
             0.7, 'pipe_st', seg=14, bend=1.4, flow='smoke', heat='muf')
        # tail gas out to the north header
        pipe([(cx, MY1 - 2.0, ZT + 0.3), (cx, MY1 - 2.0, ZT + 2.4), (cx, MY1 + 4.0, ZT + 2.4)], 0.7, 'pipe_tg', seg=14, bend=1.0, flow='tg')
        # loose black conveying from the hoppers to the pelletisers
        pipe([(x0 + W / 4, MY0 + 3.75, 1.4), (x0 + W / 4, MY0 - 2.0, 1.0), (x1 + 1.0, MY0 - 2.0, 1.0)], 0.18, 'steel', seg=8, bend=0.8, flow='black')


def filters():
    with ctx(unit='filters'):
        for (a, _aph, m, _p, _d, y), x in zip(LINES, MUF_X):
            bag_filter(m, x, y, torn_comp=5 if m == 'MUF-02' else None)
        with ctx(asset='MUF-01'):
            # tail gas header north to the boilers and east to the dryers
            pipe([(MUF_X[0], MY1 + 4.0, ZTG), (MUF_X[3] + 2, MY1 + 4.0, ZTG)], 1.0, 'pipe_tg', seg=16, flow='tg')
            pipe([(-8, MY1 + 4.0, ZTG), (-8, 34, ZTG), (-8, 40, ZTG), (TGB[0][1], 40, ZTG), (TGB[0][1], 42.6, ZTG), (TGB[0][1], 42.6, 7.0)], 0.9, 'pipe_tg', seg=16, bend=2.0, flow='tg')
            pipe([(-8, 40, ZTG), (TGB[1][1], 40, ZTG), (TGB[1][1], 42.6, ZTG), (TGB[1][1], 42.6, 7.0)], 0.9, 'pipe_tg', seg=16, bend=2.0, flow='tg')
            pipe([(MUF_X[3] + 2, MY1 + 4.0, ZTG), (30, MY1 + 4.0, ZTG), (44, 24, 17.0), (FIN[0] + 4, 24, 17.0), (FIN[0] + 4, 21, 6.0)], 0.5, 'pipe_tg', seg=14, bend=2.0, flow='tg')
            for x in (MUF_X[0] + 8, MUF_X[2] + 8, 26):
                box((x, MY1 + 4.0, 0), (0.4, 0.4, ZTG - 1.0), 'struct', bevel=0)
            for y in (26, 34):
                box((-8, y, 0), (0.4, 0.4, ZTG - 1.0), 'struct', bevel=0)
            # loose black main to the pelletising building
            pipe([(MUF_X[3] + 7.5, MY0 - 2.0, 1.0), (FIN[0] - 3, MY0 - 2.0, 1.0), (FIN[0] - 3, MY0 - 2.0, 12.0), (FIN[0] + 0.5, MY0 - 2.0, 12.0)], 0.25, 'steel', seg=8, bend=1.0, flow='black')



# ---------------------------------------------------------------- pelletising and drying
def finishing():
    x0, y0, x1, y1 = FIN
    with ctx(unit='finishing'):
        building(x0, y0, x1, y1, 17.0, 'wall', door=((0, -1, 0), 0.85))
        with ctx(asset='PEL-01'):
            for x in (x0 + 4.2, x0 + 14.8):
                for y in (y0 + 1, y1 - 1):
                    box((x, y, 0.2), (0.4, 0.4, 8.8), 'struct', bevel=0)
            # loose black surge header along the top
            pipe([(x0 + 0.5, MY0 - 2.0, 12.0), (x0 + 6, MY0 - 2.0, 12.0), (x0 + 6, y1 - 3, 15.4)], 0.25, 'steel', seg=8, bend=1.0, flow='black')
        for (a, _aph, _m, p, d, _yl), y in zip(LINES, DRY_Y):
            px = x0 + 8.0
            with ctx(asset=p):
                # surge bin, binder dosing and the pin pelletiser
                lathe((px - 3, y, 11.6), [(0.3, 0), (1.4, 1.6), (1.4, 4.0), (0.0, 4.2)], 'ss', seg=18)
                cyl((px - 3, y, 11.6), (px - 3, y, 10.6), 0.2, 'ss', seg=8)
                box((px + 6, y + 1.6, 9.2), (0.9, 0.9, 1.8), 'white', bevel=0.05)          # binder tank
                box((px + 6, y + 0.6, 9.2), (0.6, 0.6, 0.6), 'pump_g' if p != 'PEL-04' else 'red', bevel=0.04)   # binder pump
                pipe([(px + 6, y + 0.3, 9.6), (px + 6, y, 10.6), (px + 3, y, 10.6)], 0.05, 'yellow', seg=6, bend=0.3)
                with ctx(spin='x:2.0', origin=(px, y, 10.4), name=f'{p}.pins'):
                    lathe((px - 3.0, y, 10.4), [(0.0, 0), (0.7, 0), (0.7, 6.0), (0.0, 6.0)], 'ss', ax=(1, 0, 0), seg=16)
                    for k in range(6):
                        box((px - 2.5 + k * 1.0, y, 10.15), (0.12, 1.6, 0.5), 'steel', bevel=0)
                for sx in (-2.6, 2.6):
                    box((px + sx, y, 9.2), (0.8, 1.6, 0.6), 'struct', bevel=0.02)
                box((px + 1.5, y + 0.6, 9.0), (11.0, 4.4, 0.2), 'grating', bevel=0)              # pelletiser platform
                motor_x((px + 3.2, y, 10.4), 1.6, 0.55)
                cyl((px + 2.9, y, 10.0), (px + 2.9, y, 9.2), 0.15, 'steel', seg=8)
                cyl((px - 2.8, y, 10.0), (px - 2.8, y, 6.0), 0.3, 'ss', seg=10)                 # wet pellets drop to the dryer
            with ctx(asset=d):
                # rotary dryer: burner box with tail gas, the drum on riding rings, the discharge to the elevator
                DX0, DX1, DZ = x0 + 6.0, x0 + 38.0, 3.6
                box((DX0 - 2.2, y, 0.2), (4.0, 3.8, 5.2), 'shell', bevel=0.1, heat='dry')
                cyl((DX0 - 4.2, y, 3.0), (DX0 - 6.0, y, 3.0), 0.35, 'pipe_tg', seg=10)
                with ctx(spin='x:0.35', origin=(DX0, y, DZ), name=f'{d}.drum'):
                    lathe((DX0, y, DZ), [(1.7, 0), (1.7, DX1 - DX0)], 'shell', ax=(1, 0, 0), seg=28, heat='dry')
                    for h in (5.0, DX1 - DX0 - 6.0):
                        lathe((DX0 + h, y, DZ), [(1.85, 0), (1.95, 0.2), (1.95, 0.8), (1.85, 1.0)], 'steel', ax=(1, 0, 0), seg=28)
                    lathe((DX0 + (DX1 - DX0) / 2, y, DZ), [(1.78, 0), (1.85, 0.1), (1.85, 0.5), (1.78, 0.6)], 'dark', ax=(1, 0, 0), seg=28)   # girth gear
                for h in (5.5, DX1 - DX0 - 5.5):
                    for sy in (-1.2, 1.2):
                        lathe((DX0 + h - 0.3, y + sy, 1.2), [(0.0, 0), (0.45, 0), (0.45, 0.6), (0.0, 0.6)], 'steel', ax=(1, 0, 0), seg=12)
                    box((DX0 + h, y, 0.2), (1.6, 3.2, 0.8), 'concrete', bevel=0.03)
                motor_x((DX0 + (DX1 - DX0) / 2 - 0.5, y - 2.6, 0.9), 1.4, 0.5)
                box((DX1 + 1.2, y, 0.2), (2.4, 3.6, 5.6), 'shell', bevel=0.08)                 # discharge hood
                cyl((DX1 + 1.2, y, 5.8), (DX1 + 1.2, y, 18.5), 0.4, 'steel', seg=10)           # dryer vent to the roof
                pipe([(DX1 + 2.4, y, 0.9), (x1 - 0.6, y, 0.9), (x1 + 3.0, y, 0.9)], 0.22, 'steel', seg=8, bend=0.6, flow='black')
        with ctx(asset='DRY-01'):
            pipe([(x1 + 3.0, DRY_Y[0], 0.9), (x1 + 3.0, DRY_Y[3], 0.9)], 0.3, 'steel', seg=8, flow='black')


# ---------------------------------------------------------------- silos, packing and trucks
def dispatch():
    with ctx(unit='dispatch'):
        # bucket elevator and the conveyor gallery over the silo row
        ex, ey = 96.0, -2.0
        with ctx(asset='SIL-330'):
            box((ex, ey, 0), (2.4, 2.4, 37.0), 'wall2', bevel=0.05)
            box((ex, ey, 37.0), (3.4, 3.4, 2.4), 'steel', bevel=0.08)
            motor_x((ex - 1.0, ey + 2.2, 37.8), 1.4, 0.45)
            pipe([(FIN[2] + 3.0, ey, 0.9), (ex - 1.2, ey, 0.9)], 0.3, 'steel', seg=8, flow='black')
            box(((ex + SX) / 2, ey, 36.0), (SX - ex, 2.4, 2.0), 'wall2', bevel=0.03)
            box((SX, (SILOS[0][1] + SILOS[-1][1]) / 2, 36.0), (2.4, SILOS[-1][1] - SILOS[0][1] + 6, 2.0), 'wall2', bevel=0.03)
        for a, y, R, H, lvl in SILOS:
            ZL = 7.0
            with ctx(asset=a):
                for k in range(4):
                    t = PI / 4 + k * PI / 2
                    box((SX + R * 0.78 * math.cos(t), y + R * 0.78 * math.sin(t), 0), (0.6, 0.6, ZL + 1.5), 'concrete', bevel=0.03)
                lathe((SX, y, ZL), [(0.4, 0), (R, 3.0)], 'tank', seg=36)
                cyl((SX, y, ZL), (SX, y, ZL - 2.0), 0.35, 'steel', seg=10)
                for a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((SX, y, ZL + 3.0), [(R, 0), (R, H)], 'tank', seg=40, a0=a0, a1=a1)
                        for k in range(1, int(H / 4)):
                            lathe((SX, y, ZL + 3.0 + k * 4), [(R + 0.04, 0), (R + 0.04, 0.15)], 'steel', seg=40, a0=a0, a1=a1)
                    with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                        lathe((SX, y, ZL + 3.0 + H), [(R, 0), (0.0, 1.2)], 'tank', seg=40, a0=a0, a1=a1)
                with ctx(cut='inner'):
                    lathe((SX, y, ZL + 0.2), [(0.3, 0), (R - 0.1, 2.9), (R - 0.1, 2.9 + H * lvl), (R * 0.4, 3.4 + H * lvl), (0.0, 3.5 + H * lvl)], 'black', seg=32)
                rail_ring((SX, y), R * 0.95, ZL + 3.4 + H)
                cyl((SX, y, ZL + 4.2 + H), (SX, y, 35.0), 0.25, 'steel', seg=8)
        truck((SX, SILOS[2][1], 0), PI / 2)                                 # bulk truck under the N220 silo
        with ctx(asset='PKR-01'):
            building(118, 28, 140, 46, 9.0, 'wall', door=((-1, 0, 0), 0.3))
            box((115, 30, 0), (6, 4, 1.2), 'concrete', bevel=0.03)            # loading dock
            for k in range(2):
                box((124 + k * 7, 37, 0.2), (3.0, 3.0, 4.0), 'ss', bevel=0.06)      # packer heads
                box((124 + k * 7, 37, 4.2), (2.0, 2.0, 2.0), 'ss', bevel=0.05)
                box((124 + k * 7, 33.5, 0.2), (1.4, 4.0, 0.9), 'dark', bevel=0.02)   # belt
            for k in range(3):
                box((132 + k * 1.4, 30.5, 0.2), (1.2, 1.0, 1.0 + 0.2 * k), 'white', bevel=0.02)   # bag pallets
            pipe([(SX + 1.0, SILOS[3][1], ZL - 1.0), (SX + 1.0, 34, 6.0), (118.4, 34, 6.0)], 0.2, 'steel', seg=8, bend=1.0, flow='black')
            truck((112, 30, 0), -PI / 2, 'bags')


# ---------------------------------------------------------------- tail gas power plant
def boiler(a, x):
    y = BY
    with ctx(asset=a):
        box((x, y + 3, -0.05), (12, 20, 0.3), 'concrete', bevel=0.03)
        # furnace casing (cover) with the tail gas burners on the south face
        for n, c, s in (((0, -1, 0), (x, y - 4.0, 0.3), (8.4, 0.2, 20)), ((-1, 0, 0), (x - 4.1, y, 0.3), (0.2, 8.0, 20)), ((1, 0, 0), (x + 4.1, y, 0.3), (0.2, 8.0, 20))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.02)
                if n[1]:
                    for k in range(1, 5):
                        box((x, y - 4.15, 0.3 + k * 4), (8.4, 0.12, 0.2), 'struct', bevel=0)
                    for k in range(2):
                        lathe((x - 1.8 + k * 3.6, y - 4.1, 6.0), [(0.9, 0), (0.9, -0.8), (0.4, -1.4)], 'steel', ax=(0, 1, 0), seg=16)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((x, y + 3, 20.3), (8.6, 14.4, 0.3), 'casing', bevel=0.03)
        with ctx(cut='inner'):
            box((x, y, 0.3), (7.6, 7.6, 0.2), 'refr', bevel=0)
            for k in range(2):
                lathe((x - 1.8 + k * 3.6, y - 3.9, 6.0), [(0.0, 0), (1.0, 2.5), (0.6, 4.5), (0.0, 5.0)], 'refr', ax=(0, 1, 0), seg=12, heat='furnace')   # flames
            for k in range(9):                                # water wall tubes on the back wall
                cyl((x - 3.6 + k * 0.9, y + 3.6, 0.5), (x - 3.6 + k * 0.9, y + 3.6, 19.5), 0.18, 'tube', seg=6, heat='wall')
            for j in range(5):                                # superheater pendants
                cyl((x - 2.4 + j * 1.2, y + 2.0, 12.0), (x - 2.4 + j * 1.2, y + 2.0, 19.5), 0.25, 'tube', seg=6, heat='wall')
        # economiser behind (north), where the fouling is; casing is a cover
        ey0 = y + 4.0
        for n, c, s in (((0, 1, 0), (x, ey0 + 6.0, 0.3), (8.4, 0.2, 20)), ((-1, 0, 0), (x - 4.1, ey0 + 3.0, 0.3), (0.2, 6.0, 20)), ((1, 0, 0), (x + 4.1, ey0 + 3.0, 0.3), (0.2, 6.0, 20))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.02)
        with ctx(cut='inner'):
            for k in range(7):
                for j in range(3):
                    cyl((x - 3.8, ey0 + 1.0 + j * 2.0, 3.0 + k * 1.4), (x + 3.8, ey0 + 1.0 + j * 2.0, 3.0 + k * 1.4), 0.22, 'tube', seg=6, heat='flue')
        # soot blowers on the economiser side
        for k in range(3):
            cyl((x + 4.2, ey0 + 3.0, 4.0 + k * 3.5), (x + 6.4, ey0 + 3.0, 4.0 + k * 3.5), 0.12, 'red' if (a == 'TGB-01' and k == 2) else 'steel', seg=8)
            box((x + 6.6, ey0 + 3.0, 3.7 + k * 3.5), (0.6, 0.6, 0.6), 'steel', bevel=0.04)
        # steam drum on top
        lathe((x - 4.5, y + 1.0, 22.2), [(0.0, 0), (0.9, 0.1), (0.9, 9.0), (0.0, 9.1)], 'steel', ax=(1, 0, 0), seg=18, heat='drum')
        for sx in (-3.0, 3.0):
            box((x + sx, y + 1.0, 20.6), (0.5, 0.5, 0.8), 'struct', bevel=0)
        # flue to the ID fan and the stack
        pipe([(x, ey0 + 6.2, 2.4), (x, ey0 + 8.5, 2.4), (x + 4, ey0 + 10.5, 2.4), (21.6, ey0 + 10.5, 2.4)], 0.8, 'pipe_tg', seg=14, bend=2.0, flow='flue')
        lathe((x + 2, ey0 + 10.5, 2.4), [(1.0, -0.8), (1.6, -0.6), (1.6, 0.6), (1.0, 0.8)], 'pump_g', ax=(0, 1, 0), seg=16)    # ID fan
        # steam to the turbine
        pipe([(x + 4.5, y + 1.0, 22.2), (x + 6, y + 1.0, 22.2), (x + 6, y - 6.5, 22.2), (36.0, y - 6.5, 22.2), (40.0, y - 6.5, 6.0), (44.0, y - 6.5, 4.0)],
             0.3, 'pipe_st', seg=10, bend=1.6, flow='steam', heat='steam')


def power():
    with ctx(unit='power'):
        for a, x in TGB:
            boiler(a, x)
        # boiler stack with the CEMS platform
        with ctx(asset='STK-01'):
            sx, sy = 24.0, BY + 14.5
            box((sx, sy, 0), (7, 7, 0.6), 'concrete', bevel=0.05)
            lathe((sx, sy, 0.6), [(2.6, 0), (2.4, 10), (2.0, 40), (1.9, 55)], 'concrete', seg=28)
            lathe((sx, sy, 0.6), [(1.95, 52), (2.0, 55)], 'red', seg=28)
            lathe((sx, sy, 0.6), [(2.05, 46), (2.1, 48)], 'red', seg=28)
            lathe((sx, sy, 30.0), [(2.2, 0), (3.6, 0), (3.6, 0.2), (2.2, 0.2)], 'grating', seg=28)
            rail_ring((sx, sy), 3.5, 30.2)
            box((sx + 5.0, sy, 0), (3.0, 2.4, 2.8), 'white', bevel=0.06)      # CEMS shelter
            cyl((sx + 4.0, sy, 2.6), (sx + 2.6, sy, 30.0), 0.06, 'steel', seg=6)
        # turbine hall with the 21 MW set
        building(36, 36, 66, 54, 15.0, 'wall', asset='STG-01', door=((1, 0, 0), 0.5))
        with ctx(asset='STG-01'):
            box((51, 45, 0.2), (24, 6, 2.6), 'concrete2', bevel=0.04)                       # turbine table
            with ctx(spin='x:3.0', origin=(44, 45, 4.4), name='STG-01.rotor'):
                lathe((44, 45, 4.4), [(0.2, -0.3), (1.0, 0), (1.4, 1.0), (1.9, 4.0), (2.2, 7.5), (0.8, 8.0), (0.3, 8.6)], 'pipe_st', ax=(1, 0, 0), seg=24, heat='turbine')
            lathe((53, 45, 4.4), [(0.0, 0), (1.6, 0.2), (1.8, 1.2), (1.8, 7.0), (1.6, 8.0), (0.0, 8.2)], 'motor', ax=(1, 0, 0), seg=24, heat='gen')   # generator
            box((57, 45, 2.8), (3.0, 4.6, 3.0), 'motor', bevel=0.1)                                                        # exciter / coolers
            box((51, 51.4, 13.0), (29.0, 0.5, 0.5), 'yellow', bevel=0)
            box((51, 38.6, 13.0), (29.0, 0.5, 0.5), 'yellow', bevel=0)
            box((46, 45, 13.2), (1.0, 13.2, 0.8), 'yellow', bevel=0.03)
            # cooling tower cells
            box((51, 64, 0), (24, 8, 0.4), 'concrete', bevel=0.03)
            box((51, 64, 0.4), (23, 7.4, 8.6), 'wall2', bevel=0.1)
            for k in range(3):
                lathe((44 + k * 7.0, 64, 9.0), [(2.6, 0), (2.8, 2.4), (2.8, 2.6)], 'pipe_w', seg=24)
                with ctx(spin='y:1.6', origin=(44 + k * 7.0, 64, 10.0), name=f'STG-01.fan{k}'):
                    for j in range(4):
                        t = j * PI / 2
                        beam((44 + k * 7.0, 64, 10.0), (44 + k * 7.0 + 2.4 * math.cos(t), 64 + 2.4 * math.sin(t), 10.0), 0.3, 'dark')
            pipe([(60, 54.2, 1.4), (60, 58, 1.4), (60, 60.2, 1.4)], 0.4, 'pipe_w', seg=10, bend=1.0, flow='water')
        # 66 kV supply and the export meter
        with ctx(asset='GRID-01'):
            x, y = 84.0, 46.0
            box((x, y, 0), (22, 16, 0.2), 'concrete2', bevel=0)
            for k in range(2):
                with xf((x - 5 + k * 9, y - 2, 0.2)):
                    box((0, 0, 0), (4.4, 3.2, 0.4), 'concrete', bevel=0.03)
                    box((0, 0, 0.4), (3.6, 2.4, 3.2), 'xfmr', bevel=0.08, heat='xfmr')
                    for j in range(5):
                        box((-1.6 + j * 0.8, -1.4, 0.7), (0.1, 0.4, 2.6), 'xfmr', bevel=0)
                    for j in (-1.0, 0, 1.0):
                        cyl((j, 0.4, 3.6), (j, 0.4, 5.0), 0.1, 'porcelain', seg=8)
            for gx in (x - 9, x + 9):
                for gy in (y + 4, y + 7):
                    beam((gx, gy, 0.2), (gx, gy, 12.0), 0.4, 'steel')
            beam((x - 9, y + 4, 12.0), (x + 9, y + 4, 12.0), 0.4, 'steel')
            beam((x - 9, y + 7, 12.0), (x + 9, y + 7, 12.0), 0.4, 'steel')
            box((x + 2, y - 7, 0.2), (4, 2.4, 2.8), 'white', bevel=0.06)
            pipe([(66.2, 47, 6.0), (x - 10, 47, 6.0)], 0.2, 'dark', seg=6)


def build():
    mats()
    site()
    tank_farm()
    reactors()
    filters()
    finishing()
    dispatch()
    power()


VIEWS = {
    'overview': ((-150, -190, 140), (0, 0, 0), 30),
    'reactors': ((-60, -60, 40), (-82, 0, 5), 30),
    'filters': ((10, -55, 45), (-15, 0, 8), 30),
    'finishing': ((140, -60, 60), (80, 5, 8), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'carbon.glb'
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
