"""Copper smelter and refinery: the 3D twin model of the whole complex, built with Blender (bpy), exported as one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/copper.py --out web/public/models/copper.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/copper.js): the flash smelting furnace (FSF-01) with its
reaction shaft, settler and uptake into the waste heat boiler (WHB-01) and ESP, oxygen from the VPSA plant (OXY-01);
the converter aisle with three Peirce-Smith converters (PSC-01..03), two rotary anode furnaces (AF-01/02) and the twin
anode casting wheel (CW-01, turns); the DCDA acid plant (ACP-01); the rectifiers (RECT-01/02) and electrolyte
circulation (ELC-01) feeding the six-section cell house (SEC-A..F, 40 cells each) with the three cranes and their
thermal cameras (THC-01..03); the cathode stripping machine (CSM-01), the CCR rod line (ROD-01) and the 220 kV
incomer (GRID-01).

Cutaway: the converter aisle and cell house open; the furnace, converter and anode furnace shells open on the bath at
its live temperature; the acid converter shows its four catalyst beds; the cells show their electrode packs.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, g_box  # noqa: E402
from equip import (mats, mats_extra, hall, motor, chimney, belt, transformer, tree, pad, road, tank, cabinet,  # noqa: E402
                   quarters, g_bed, column, hx, structure, pump, camera, run, vessel, fan_centrifugal)

SECS = ['SEC-A', 'SEC-B', 'SEC-C', 'SEC-D', 'SEC-E', 'SEC-F']
SY = [-13.0, -8.0, -3.0, 3.0, 8.0, 13.0]
HX0, HX1 = -16.0, 36.0
PSC = [('PSC-01', -86.0), ('PSC-02', -78.0), ('PSC-03', -70.0)]
AF = [('AF-01', -58.0), ('AF-02', -51.0)]
CWX, CWY = -40.0, 22.0
CRANES = [('THC-01', -6.0, 0), ('THC-02', 10.0, 2), ('THC-03', 26.0, 4)]
HDIRS = [(0, -1, 0), (0, 0, 1), (0, 1, 0)]


# ---------------------------------------------------------------- smelter
def smelter():
    x, y = -92.0, 0.0
    with ctx(unit='smelt', asset='FSF-01'):
        box((x, y, 0), (28, 11, 1.2), 'concrete', bevel=0.06)
        # settler: brick box in steel binding, roof as a cover; bath inside
        box((x, y, 1.2), (26, 9, 4.0), 'refractory', bevel=0.12, heat='slag_sh')
        for k in range(10):
            xx = x - 12 + k * 2.65
            for s_ in (-1, 1):
                box((xx, y + s_ * 4.6, 1.2), (0.3, 0.3, 4.6), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), heat='slag_sh'):
            box((x, y, 5.2), (26.2, 9.2, 0.6), 'casing', bevel=0.08)
        with ctx(cut='inner', heat='slag'):
            box((x, y, 2.2), (25, 8, 1.2), 'slag', bevel=0)
            box((x, y, 1.6), (25, 8, 0.6), 'matte', bevel=0)
        # reaction shaft: water-jacketed cylinder with the concentrate burner on top
        quarters((x - 8, y, 5.8), [(3.6, 0), (3.6, 10), (2.0, 11.4), (0.8, 11.8)], 'clad', seg=32, dirs=[(0, -1, 0), (0, 1, 0)],
                 lining=([(3.3, 0), (3.3, 10)], 'refractory', 'shaft'), heat='shaft')
        for z in (7.5, 10.5, 13.5):
            lathe((x - 8, y, z), [(3.62, 0), (3.85, 0), (3.85, 0.25), (3.62, 0.25)], 'struct', seg=32)
        with ctx(cut='inner', heat='shaft'):
            lathe((x - 8, y, 6.0), [(0.0, 0), (2.8, 0.5), (1.0, 9.5), (0.0, 10)], 'melt', seg=20)
        box((x - 8, y, 17.6), (2.6, 2.6, 2.0), 'steel', bevel=0.08)
        cyl((x - 8, y, 19.6), (x - 8, y, 21.0), 0.7, 'steel', seg=14)
        structure(x - 13, y - 6, x - 3, y + 6, 18.0, floors=(8.0, 13.0), bay=5.0)
        # uptake to the boiler
        box((x + 10, y, 5.2), (5, 6, 8.5), 'refractory', bevel=0.1, heat='uptake')
        duct([(x + 10, y, 13.0), (x + 10, y, 14.8), (x + 16, y, 14.8)], 4.0, 3.4, 'refractory', bend=1.0, heat='uptake')
        # tap holes and launders on the south side
        for dx in (-6, 0, 6):
            box((x + dx, y - 5.3, 1.2), (1.0, 1.4, 0.9), 'orange', bevel=0.04)
            pipe([(x + dx, y - 6.0, 1.6), (x + dx, y - 9.5, 0.8)], 0.25, 'refractory', seg=8, flow='melt', heat='slag')
        # concentrate dryer bin and the feed conveyor up to the burner
        tank(x - 22, y + 7, 2.6, 7.0, mat='casing', roof='cone', legs=4.5, cone=2.0, stair=False)
        belt([(x - 24, y, 1.0), (x - 10.5, y, 19.5)], 1.2, 'ore', hood=True)
    with ctx(unit='smelt', asset='WHB-01'):
        x0 = x + 21
        box((x0, y, 0), (11, 9, 1.0), 'concrete', bevel=0.05)
        box((x0, y, 1.0), (9, 8, 19), 'casing', bevel=0.12, heat='whb')
        for k in range(6):
            box((x0, y, 3.0 + k * 3.0), (9.3, 8.3, 0.25), 'struct', bevel=0)
        lathe((x0, y + 1, 21.0), [(0.3, -2.8), (1.2, -2.4), (1.2, 2.4), (0.3, 2.8)], 'clad', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)   # drum
        for dx in (-2.5, 2.5):
            box((x0 + dx, y + 1, 20.0), (0.4, 0.4, 1.2), 'struct', bevel=0)
        cyl((x0 + 1.5, y + 1, 22.2), (x0 + 1.5, y + 1, 24.0), 0.2, 'steel', seg=8)
        duct([(x0 + 4.5, y, 6.0), (x0 + 8.5, y, 6.0)], 3.2, 3.2, 'clad', bend=0, flow='gasf')
        # hot ESP after the boiler
        box((x0 + 13, y, 0), (8, 9, 2.4), 'struct', bevel=0.04)
        box((x0 + 13, y, 2.4), (8, 9, 8.0), 'casing', bevel=0.1, heat='esp')
        box((x0 + 13, y, 10.4), (8.4, 9.4, 0.4), 'roof', bevel=0.04)
        for k in range(3):
            box((x0 + 10.4 + k * 2.6, y, 10.8), (1.6, 7.0, 0.8), 'clad', bevel=0.04)
        pipe([(x0 + 17, y, 6.0), (x0 + 21, y, 6.0), (x0 + 21, -14, 6.0), (-56, -21, 10.0)], 1.2, 'clad', seg=16, bend=3.0, flow='gasf')
    with ctx(unit='smelt', asset='OXY-01'):
        for xx in (-104.0, -98.0):
            vessel(xx, -22, 0.8, 2.2, 10.0, mat='ftank')
            box((xx, -22, 0), (3.6, 3.6, 0.8), 'concrete', bevel=0.04)
        box((-90.5, -22, 0), (6.5, 4.5, 3.6), 'wall', bevel=0.08)
        box((-90.5, -22, 3.6), (6.9, 4.9, 0.3), 'roof', bevel=0.03)
        motor((-88.5, -25.0, 1.2), (1, 0, 0), 2.0, 0.6, 'blue')
        tank(-84, -22, 1.8, 8.0, mat='ftank', roof='dome', stair=False)
        pipe([(-84, -20.2, 6.0), (-84, -8.0, 6.0), (-100.0, -8.0, 18.5), (-100.0, -1.4, 18.5)], 0.25, 'steel', seg=10, bend=1.2, flow='air')


# ---------------------------------------------------------------- converter aisle and anode furnaces
def converter(aid, x, y):
    with ctx(unit='conv', asset=aid):
        z = 3.4
        quarters((x, y - 5.0, z), [(1.4, -0.5), (2.7, 0), (2.7, 10), (1.4, 10.5)], 'shell', ax=(0, 1, 0), seg=32,
                 dirs=[(-1, 0, 0), (0, 0, 1), (1, 0, 0)], lining=([(2.4, 0), (2.4, 10)], 'refractory', 'psc'), heat='psc_sh')
        lathe((x, y - 5.0, z), [(0, -0.5), (1.4, -0.5)], 'shell', ax=(0, 1, 0), seg=32)
        lathe((x, y + 5.0, z), [(0, 0.5), (1.4, 0.5)], 'shell', ax=(0, 1, 0), seg=32)
        with ctx(cut='inner', heat='psc'):
            with xf((x, y, z), math.pi / 2):
                emit(g_bed(-4.7, 4.7, 0, 0, 2.3, -0.2), 'melt')
        for dy in (-3.4, 3.4):
            lathe((x, y + dy - 0.35, z), [(2.75, 0), (3.05, 0), (3.05, 0.7), (2.75, 0.7)], 'tyre', ax=(0, 1, 0), seg=36)
            box((x, y + dy, 0), (4.4, 1.4, 0.6), 'concrete', bevel=0.04)
            for s_ in (-1, 1):
                cyl((x + s_ * 1.6, y + dy - 0.4, 0.9), (x + s_ * 1.6, y + dy + 0.4, 0.9), 0.45, 'steel', seg=14)
        box((x, y - 0.2, z + 2.5), (1.8, 2.4, 0.7), 'shell', bevel=0.05)               # mouth
        cyl((x - 2.6, y - 5.0, z - 0.6), (x - 2.6, y + 5.0, z - 0.6), 0.18, 'steel', seg=8)   # tuyere header
        # hood and off-gas duct
        emit(g_frustum((x, y - 0.2, 6.6), (4.6, 4.6), (2.2, 2.2), 2.4), 'clad')
        pipe([(x, y - 0.2, 9.0), (x, y - 0.2, 12.0), (x + 3.0, y - 7.0, 12.0)], 0.9, 'clad', seg=16, bend=1.6, flow='gasf', heat='offgas')
        # tilt drive
        box((x, y + 6.3, 0), (2.6, 1.6, 1.6), 'concrete', bevel=0.04)
        box((x, y + 6.3, 1.6), (1.6, 1.2, 1.4), 'green', bevel=0.06)
        motor((x - 0.6, y + 6.3, 2.0), (-1, 0, 0), 1.4, 0.45, 'blue')


def g_frustum(c, s0, s1, h):
    from lib import g_frustum_rect
    return g_frustum_rect(c, s0, s1, h)


def anode_furnace(aid, x, y):
    with ctx(unit='anode', asset=aid):
        z = 3.0
        quarters((x, y - 5.0, z), [(1.2, -0.4), (2.3, 0), (2.3, 10), (1.2, 10.4)], 'shell', ax=(0, 1, 0), seg=32,
                 dirs=[(-1, 0, 0), (0, 0, 1), (1, 0, 0)], lining=([(2.0, 0), (2.0, 10)], 'refractory', 'af'), heat='af_sh')
        lathe((x, y - 5.0, z), [(0, -0.4), (1.2, -0.4)], 'shell', ax=(0, 1, 0), seg=32)
        lathe((x, y + 5.0, z), [(0, 0.4), (1.2, 0.4)], 'shell', ax=(0, 1, 0), seg=32)
        with ctx(cut='inner', heat='af'):
            with xf((x, y, z), math.pi / 2):
                emit(g_bed(-4.7, 4.7, 0, 0, 1.95, -0.3), 'melt')
        for dy in (-3.0, 3.0):
            lathe((x, y + dy - 0.3, z), [(2.35, 0), (2.6, 0), (2.6, 0.6), (2.35, 0.6)], 'tyre', ax=(0, 1, 0), seg=36)
            box((x, y + dy, 0), (3.8, 1.3, 0.6), 'concrete', bevel=0.04)
        cyl((x, y + 5.5, z), (x, y + 7.2, z), 0.45, 'orange', seg=14)                  # burner
        box((x, y + 7.8, 0), (1.6, 1.4, 2.6), 'blue', bevel=0.05)
        box((x + 2.4, y - 0.5, z - 0.6), (0.8, 1.0, 0.6), 'refractory', bevel=0.03)    # tap hole and launder
        pipe([(x + 2.6, y - 0.5, z - 0.4), (x + 6.0, y - 0.5, 1.8), (CWX - 7.0, CWY, 1.8)] if aid == 'AF-02' else [(x + 2.6, y - 0.5, z - 0.4), (x + 4.5, y - 1.5, 2.4)],
             0.22, 'refractory', seg=8, flow='melt', heat='af')


def casting_wheel():
    with ctx(unit='anode', asset='CW-01'):
        box((CWX, CWY, 0), (15, 15, 0.4), 'concrete', bevel=0.05)
        lathe((CWX, CWY, 0.4), [(5.8, 0), (5.8, 0.6), (2.0, 0.6), (2.0, 0.0)], 'concrete2', seg=40)
        with ctx(spin='y:0.12', origin=(CWX, CWY, 1.0), name='CW-01.wheel'):
            lathe((CWX, CWY, 0.6), [(1.0, 0), (6.4, 0), (6.4, 0.7), (1.0, 0.7)], 'steel', seg=48, cap1=True)
            for k in range(18):
                t = k * 2 * math.pi / 18
                c, s_ = math.cos(t), math.sin(t)
                box((CWX + c * 4.9, CWY + s_ * 4.9, 1.3), (1.5, 1.2, 0.18), 'copper' if k % 3 else 'melt', bevel=0.02, rotz=t)
            for k in range(6):
                t = k * math.pi / 3
                beam((CWX, CWY, 0.9), (CWX + math.cos(t) * 6.2, CWY + math.sin(t) * 6.2, 0.9), 0.3, 'struct')
        # ladle and tundish on the weigh frame, take-off and anode stacks
        box((CWX - 8.0, CWY, 0), (2.2, 2.4, 2.2), 'struct', bevel=0.04)
        lathe((CWX - 8.0, CWY, 2.2), [(0, 0), (0.9, 0), (1.1, 1.2), (1.0, 1.3)], 'refractory', seg=18, heat='af')
        box((CWX + 8.0, CWY, 0), (3, 3, 2.4), 'blue', bevel=0.08)
        for (xx, yy) in ((CWX + 8.0, CWY - 4.0), (CWX + 8.0, CWY + 4.0), (CWX + 11.0, CWY - 4.0)):
            for j in range(6):
                box((xx, yy, j * 0.2), (1.2, 1.4, 0.18), 'copper', bevel=0.01)


def converter_aisle():
    hall(-94, 12, -32, 32, 16.0, 'conv', crane=True)
    for (aid, x) in PSC:
        converter(aid, x, CWY)
    for (aid, x) in AF:
        anode_furnace(aid, x, CWY)
    casting_wheel()
    with ctx(unit='conv', asset='PSC-01', flow='gasf', heat='offgas'):
        pipe([(-91, 15, 12.0), (-62, 15, 12.0), (-60, 8, 12.0), (-60, -10, 12.0), (-56, -19, 12.0)], 1.25, 'clad', seg=16, bend=3.0)
        for (xx, yy) in ((-60, 4), (-60, -4), (-75, 10)):
            box((xx, yy, 0), (0.6, 0.6, 11.0), 'struct', bevel=0)


# ---------------------------------------------------------------- acid plant
def acid_plant():
    x, y = -56.0, -26.0
    with ctx(unit='acid', asset='ACP-01'):
        box((x, y, 0), (10, 10, 0.5), 'concrete', bevel=0.04)
        quarters((x, y, 0.5), [(4.4, 0), (4.4, 15.5), (2.4, 17.6), (0.6, 18.2)], 'ss_like', seg=36, dirs=[(0, -1, 0), (-1, 0, 0)],
                 lining=([(4.2, 0.2), (4.2, 15.5)], 'refractory', 'bed'), heat='bed_sh')
        for z in (4.0, 8.0, 12.0):
            lathe((x, y, z), [(4.42, 0), (4.6, 0), (4.6, 0.3), (4.42, 0.3)], 'struct', seg=36)
        with ctx(cut='inner'):
            for k, z in enumerate((13.0, 9.2, 5.4, 1.6)):
                lathe((x, y, z), [(0, 0), (4.15, 0), (4.15, 1.4), (0, 1.4)], 'catalyst', seg=28, heat=f'bed{k}')
        for (dx, dy) in ((9.5, -3.0), (9.5, 4.0)):
            column(x + dx, y + dy, 1.9, 13.0, mat='acidtank', platforms=2, heat='abs')
        chimney((x + 17, y, 0), 46.0, 1.5, heat='stack', asset='ACP-01')
        for k in range(3):
            tank(x - 9.5, y - 7 + k * 6.5, 2.6, 6.5, mat='acidtank', roof='cone', stair=k == 0)
        for s_ in (-1, 1):
            hx(x + 1.0, y + s_ * 7.5, 1.6, 6.0, 0.9, heat='bed_sh')
        pipe([(x, y, 18.2), (x, y, 19.4), (x + 9.5, y - 3.0, 19.4), (x + 9.5, y - 3.0, 17.0)], 0.6, 'clad', seg=14, bend=1.2, flow='gasf')
        pipe([(x + 9.5, y + 4.0, 17.0), (x + 9.5, y + 4.0, 18.6), (x + 17, y, 18.6), (x + 17, y, 14.0)], 0.6, 'clad', seg=14, bend=1.2, flow='gasf')
        for k in range(3):
            pump((x - 5.6, y - 7 + k * 6.5, 0.2), 0.0, 0.7, 'teal')


# ---------------------------------------------------------------- refinery
def cell_row(aid, y):
    with ctx(unit='cells', asset=aid):
        L = HX1 - HX0
        cx = (HX0 + HX1) / 2
        box((cx, y, 0), (L, 3.4, 1.0), 'concrete2', bevel=0.04)
        box((cx, y, 1.0), (L, 3.2, 0.9), 'teal', bevel=0.04, heat='cell')
        for k in range(41):
            xx = HX0 + k * L / 40
            box((xx, y, 1.0), (0.12, 3.3, 0.95), 'teal', bevel=0)
        with ctx(heat='cell'):
            box((cx, y, 1.78), (L - 0.3, 2.9, 0.04), 'electrolyte', bevel=0)
        for k in range(40):                                     # electrode packs (lead anodes, copper cathodes)
            xx = HX0 + (k + 0.5) * L / 40
            box((xx, y, 1.0), (0.9, 2.6, 1.15), 'copper', bevel=0)
            box((xx, y, 2.12), (1.0, 3.0, 0.07), 'copper', bevel=0)
        with ctx(flow='power'):
            box((cx, y - 1.8, 1.9), (L, 0.24, 0.24), 'copper', bevel=0)
        box((cx, y + 1.95, 0), (L, 0.8, 0.12), 'grating', bevel=0)


def refinery():
    with ctx(unit='dc'):
        for (aid, y) in (('RECT-01', -12.0), ('RECT-02', 12.0)):
            with ctx(asset=aid):
                transformer((-36, y, 0), 1.6, math.pi / 2)
                for k in range(3):
                    cabinet((-28.5, y - 2.4 + k * 2.0, 0), (1.8, 1.6, 2.6), 'panel', math.pi / 2)
                with ctx(flow='power'):
                    duct([(-27.4, y, 2.8), (HX0 - 1.5, y, 2.8), (HX0 - 1.5, y + (-1 if y < 0 else 1), 1.9)], 0.9, 0.35, 'copper', bend=0.6)
        with ctx(asset='ELC-01'):
            for k in range(4):
                tank(-31.0 + (k % 2) * 5.0, -4.0 + (k // 2) * 5.0, 1.9, 4.5, mat='frp', roof='flat', stair=False)
            hx(-24.0, 6.5, 1.2, 4.5, 0.6)
            for k in range(2):
                pump((-24.0 + k * 2.0, -6.0, 0.2), math.pi / 2, 0.6, 'teal')
            pipe([(-24, -4, 2.2), (HX0 - 0.5, -4, 2.2), (HX0 - 0.5, 0, 2.2), (HX1, 0, 2.2)], 0.2, 'frp', seg=8, bend=0.6, flow='chw')
    hall(HX0 - 2, -17, HX1 + 2, 17, 14.0, 'cells', crane=False)
    for aid, y in zip(SECS, SY):
        cell_row(aid, y)
    with ctx(unit='cells', asset=None):
        for yy in (-16.0, 16.0):
            box(((HX0 + HX1) / 2, yy, 10.8), (HX1 - HX0 + 3, 0.6, 0.7), 'struct', bevel=0.02)
    for (aid, x, si) in CRANES:
        with ctx(unit='cells', asset=aid):
            box((x, 0, 11.5), (1.6, 33.0, 1.1), 'yellow', bevel=0.06)
            box((x, SY[si] + 2.5, 10.0), (2.2, 2.4, 1.5), 'yellow', bevel=0.05)
            box((x, SY[si] + 2.5, 3.2), (1.8, 3.2, 0.4), 'yellow', bevel=0.03)          # bale (cathode lifting frame)
            for s_ in (-1, 1):
                cyl((x + s_ * 0.6, SY[si] + 2.5, 3.6), (x + s_ * 0.6, SY[si] + 2.5, 10.0), 0.04, 'steel', seg=4)
            camera((x + 1.2, SY[si] + 2.5, 9.6), (x + 1.2, SY[si] + 2.5, 1.6), 1.1)
            camera((x + 1.2, SY[si + 1] - 2.5, 10.6), (x + 1.2, SY[si + 1], 1.6), 1.1)
    with ctx(unit='strip', asset='CSM-01'):
        belt([(HX1 + 2.5, -6, 0.6), (42, -6, 0.8)], 1.4, 'product')
        box((46, -6, 0), (8, 5, 1.2), 'struct', bevel=0.05)
        box((46, -6, 1.2), (7, 4, 3.0), 'blue', bevel=0.1)
        box((46, -6, 4.2), (7.4, 4.4, 0.3), 'struct', bevel=0.03)
        for k in range(3):
            for j in range(5):
                box((52 + k * 2.4, -10, j * 0.25), (1.6, 1.4, 0.22), 'copper', bevel=0.01)
        belt([(50, -6, 0.8), (56, -6, 0.8), (59, 14, 0.6)], 1.2, 'product')


def ccr():
    x, y = 68.0, 18.0
    with ctx(unit='rod', asset='ROD-01'):
        box((x + 16, y, 0), (48, 10, 0.3), 'concrete', bevel=0.04)
        quarters((x, y, 0.3), [(2.3, 0), (2.3, 13.0), (1.6, 14.2), (0.6, 14.6)], 'casing', seg=32, dirs=[(0, -1, 0), (-1, 0, 0)],
                 lining=([(2.0, 0), (2.0, 13.0)], 'refractory', 'shaft_ccr'), heat='shaft_ccr')
        with ctx(cut='inner', heat='shaft_ccr'):
            for k in range(8):
                box((x, y, 1.0 + k * 1.4), (2.6, 0.9, 0.25), 'copper', bevel=0, rotz=k * 0.8)
        structure(x - 3, y - 3, x + 3, y + 3, 15.0, floors=(7.0, 12.0), bay=6.0, brace=False)
        belt([(x - 12, y, 0.6), (x - 1.8, y, 13.6)], 1.4, 'product')
        box((x + 5.0, y, 0.3), (5, 4, 3.0), 'refractory', bevel=0.12, heat='hold')        # holding furnace
        pipe([(x + 7.5, y, 2.8), (x + 9.6, y - 0.4, 3.6)], 0.22, 'refractory', seg=8, flow='melt', heat='hold')
        with ctx(spin='z:0.4', origin=(x + 10.5, y - 0.6, 2.9), name='ROD-01.wheel'):
            lathe((x + 10.5, y - 1.2, 2.9), [(0.4, 0), (2.4, 0), (2.4, 1.2), (0.4, 1.2)], 'copper', ax=(0, 1, 0), seg=36, cap0=True, cap1=True)
            for k in range(6):
                t = k * math.pi / 3
                beam((x + 10.5, y - 1.25, 2.9), (x + 10.5 + math.cos(t) * 2.3, y - 1.25, 2.9 + math.sin(t) * 2.3), 0.16, 'steel')
        box((x + 10.5, y - 0.6, 0.3), (3.4, 2.4, 0.8), 'struct', bevel=0.04)
        for k in range(8):                                       # rolling mill stands
            xx = x + 16 + k * 2.3
            box((xx, y, 0.3), (1.5, 2.8, 2.3 - k * 0.07), 'blue' if k % 2 else 'green', bevel=0.06)
            motor((xx, y + 1.5, 1.4), (0, 1, 0), 1.4, 0.4, 'blue')
        pipe([(x + 12.5, y, 1.4), (x + 34, y, 1.4)], 0.12, 'copper', seg=8, flow='melt')
        box((x + 36, y, 0.3), (3.4, 3.4, 2.6), 'casing', bevel=0.08)                     # pickling and coiler
        lathe((x + 36, y + 4.2, 0.3), [(0.6, 0), (1.5, 0), (1.5, 1.6), (0.6, 1.6)], 'copper', seg=28)


def power():
    with ctx(unit='grid', asset='GRID-01'):
        box((-104, 30, 0), (18, 9, 0.08), 'gravel', bevel=0)
        transformer((-109, 30, 0), 1.8)
        for k in range(6):
            cabinet((-102 + k * 1.3, 30, 0), (1.2, 1.0, 2.4), 'panel')
        for y in (26.5, 33.5):
            box((-112, y, 0), (0.4, 0.4, 12), 'steel', bevel=0)
        beam((-112, 26.5, 11.6), (-112, 33.5, 11.6), 0.3, 'steel')


def site():
    pad(-124, -40, 92, 40)
    road((-110, -36), (60, -36), 7.0)           # concentrate and acid trucks
    road((-40, 36), (90, 36), 6.0)              # cathode and rod dispatch
    road((90, 36), (90, 8), 6.0)
    for at in ((-118, 18), (-60, 36.5), (84, -24)):
        tree(at)


def build():
    mats()
    mats_extra()
    from lib import material
    material('ss_like', '#c3c7c2', 0.3, 0.45)
    site()
    smelter()
    converter_aisle()
    acid_plant()
    refinery()
    ccr()
    power()


VIEWS = {
    'overview': ((-150, -160, 115), (-20, 0, 4), 30),
    'smelt': ((-60, -60, 40), (-88, 0, 8), 30),
    'conv': ((-60, -15, 30), (-68, 22, 3), 32),
    'cells': ((50, -45, 32), (12, 0, 1), 32),
}


if __name__ == '__main__':
    run(build, VIEWS, 'copper.glb')
