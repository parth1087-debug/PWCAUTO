"""Fertiliser complex: the 3D twin model, built with Blender (bpy) and exported as one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/fertilizers.py --out web/public/models/fertilizers.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/fertilizers.js). Ammonia (south row): the top-fired
primary reformer (REF-01) with its convection section and stack, the secondary reformer (SEC-01), the CO2 absorber and
regenerator (CO2R-01), the syngas compressor house (SGC-01, compressor and steam turbine) and the ammonia converter
(NH3-01) with its waste heat exchanger; the refrigerated ammonia tank (TK-01) with the flare. Urea (north row): the
CO2 compressor (CO2C-01), the HP synthesis structure (UR-01: reactor, stripper, carbamate condenser, scrubber) and the
prilling tower (PRL-01). NPK: pre-neutraliser, granulator drum (GRN-01, turns), dryer drum (DRY-01, turns), screens
and the recycle; four bagging lines (BAG-01..04) in the bagging hall; the cooling tower and the 132 kV incomer.

Cutaway: the reformer box opens on the catalyst tubes, the converter on its three beds, the urea reactor on its
trays, the prill tower and the drums on their beds, the tank on its liquid ammonia; buildings open.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, g_box, g_frustum_rect  # noqa: E402
from equip import (mats, mats_extra, hall, motor, chimney, belt, transformer, tree, pad, road, tank, cabinet,  # noqa: E402
                   quarters, column, hx, structure, pump, run, vessel, drum, rack, fan_centrifugal)

REF, SEC, CO2R, SGC, NH3, TK = (-62.0, -16.0), (-44.0, -16.0), (-34.0, -16.0), (-18.0, -16.0), (-4.0, -16.0), (-30.0, -40.0)
CO2C, UR, PRL = (-18.0, 16.0), (-2.0, 16.0), (16.0, 18.0)
BAGS = [('BAG-01', 6.0), ('BAG-02', 11.0), ('BAG-03', 16.0), ('BAG-04', 21.0)]
BX0, BX1 = 58.0, 78.0


# ---------------------------------------------------------------- ammonia plant
def reformer():
    x, y = REF
    with ctx(unit='nh3', asset='REF-01'):
        box((x, y, 0), (22, 12, 1.0), 'concrete', bevel=0.05)
        # radiant box: walls as covers (outward normals) so the tube rows show in cutaway
        for (c, s, n) in (((x, y - 5, 1.0), (20, 0.4, 12), (0, -1, 0)), ((x, y + 5, 1.0), (20, 0.4, 12), (0, 1, 0)),
                          ((x - 10, y, 1.0), (0.4, 10, 12), (-1, 0, 0)), ((x + 10, y, 1.0), (0.4, 10, 12), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n, heat='ref_box'):
                box(c, s, 'casing', bevel=0.04)
                for k in range(5):
                    if abs(n[1]) > 0.5:
                        box((x - 8 + k * 4, c[1] + n[1] * 0.25, 1.0), (0.3, 0.15, 12), 'struct', bevel=0)
                box((c[0] - n[0] * 0.25, c[1] - n[1] * 0.25, 1.0), (s[0] if s[0] > 1 else 0.1, s[1] if s[1] > 1 else 0.1, 12), 'refractory', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1), heat='ref_box'):
            box((x, y, 13.0), (20.8, 10.8, 0.8), 'casing', bevel=0.06)
            for k in range(4):                                   # top burners rows and air ducts
                xx = x - 7.5 + k * 5.0
                duct([(xx, y - 5.4, 14.4), (xx, y + 5.4, 14.4)], 0.9, 0.9, 'clad', bend=0)
                for j in range(4):
                    cyl((xx, y - 3.6 + j * 2.4, 13.8), (xx, y - 3.6 + j * 2.4, 14.0), 0.3, 'orange', seg=8)
        with ctx(cut='inner', heat='ref_tube'):
            for row in range(3):
                for k in range(10):
                    cyl((x - 8.6 + k * 1.9, y - 3 + row * 3, 1.2), (x - 8.6 + k * 1.9, y - 3 + row * 3, 15.5), 0.16, 'tube', seg=8)
            for row in range(3):
                pipe([(x - 9.4, y - 3 + row * 3, 16.0), (x + 9.4, y - 3 + row * 3, 16.0)], 0.3, 'clad', seg=10)
                box((x, y - 3 + row * 3, 1.0), (19, 0.6, 0.5), 'steel', bevel=0)
        # convection section and stack
        x2 = x + 15
        box((x2, y, 0), (8, 7, 1.0), 'concrete', bevel=0.04)
        box((x2, y, 1.0), (7, 6, 17), 'casing', bevel=0.12, heat='convec')
        for k in range(5):
            box((x2, y, 3.0 + k * 3.2), (7.3, 6.3, 0.25), 'struct', bevel=0)
        duct([(x + 10, y, 11.0), (x2 - 3.5, y, 11.0)], 4.0, 3.0, 'casing', bend=0, heat='convec')
        fan_centrifugal((x2 + 6.0, y - 1.5, 0), 0.0, 0.9)
        chimney((x2 + 6.0, y + 3.5, 0), 36.0, 1.4, heat='stack', asset='REF-01')
        duct([(x2 + 3.5, y, 15.0), (x2 + 6.0, y + 2.0, 15.0)], 2.0, 2.0, 'clad', bend=1.0, flow='gasf')
        # feed preheat and process gas outlet to the secondary reformer
        pipe([(x + 10.2, y, 7.0), (SEC[0] - 2.6, SEC[1], 7.0)], 0.45, 'refractory', seg=14, flow='hot', heat='ref_tube')


def ammonia():
    with ctx(unit='nh3', asset='SEC-01'):
        x, y = SEC
        box((x, y, 0), (6, 6, 0.6), 'concrete', bevel=0.04)
        quarters((x, y, 0.6), [(0.6, 0), (2.4, 1.2), (2.4, 13.0), (1.4, 14.6), (0.5, 15.2)], 'clad', seg=32, dirs=[(0, -1, 0), (0, 1, 0)],
                 lining=([(2.0, 1.2), (2.0, 13.0)], 'refractory', 'sec'), heat='sec_sh')
        with ctx(cut='inner', heat='sec'):
            lathe((x, y, 3.0), [(0, 0), (1.95, 0), (1.95, 5.0), (0, 5.0)], 'catalyst', seg=24)
        pipe([(x, y, 15.8), (x, y, 17.2), (CO2R[0], CO2R[1] + 4, 17.2), (CO2R[0], CO2R[1] + 2.2, 6.0)], 0.4, 'clad', seg=12, bend=1.2, flow='gas')
        hx(x - 2.0, y + 5.0, 1.6, 6.0, 0.9, ax=(1, 0, 0), heat='sec_sh')
    with ctx(unit='nh3', asset='CO2R-01'):
        x, y = CO2R
        column(x, y, 1.8, 28.0, mat='clad', platforms=4, heat='abs', cut=[(0, -1, 0), (0, 1, 0)], trays=8)
        column(x + 6, y, 1.6, 24.0, mat='clad', platforms=3, heat='regen')
        hx(x + 3.0, y + 5.0, 1.4, 5.0, 0.7)
        for k in range(2):
            pump((x + 1.0 + k * 3.0, y - 4.5, 0.2), 0.0, 0.8, 'blue')
        pipe([(x, y, 31.2), (x, y, 32.4), (SGC[0] - 4, SGC[1], 32.4), (SGC[0] - 4, SGC[1], 10.5)], 0.35, 'steel', seg=10, bend=1.2, flow='gas')
        pipe([(x + 6, y, 27.0), (x + 6, 4.0, 27.0), (CO2C[0] - 4, 4.0, 3.0), (CO2C[0] - 4, CO2C[1], 3.0)], 0.3, 'steel', seg=10, bend=1.5, flow='gas')
    with ctx(unit='nh3', asset='SGC-01'):
        x, y = SGC
        hall(x - 7, y - 5, x + 7, y + 5, 10.0, 'nh3', crane=True)
        with ctx(asset='SGC-01'):
            box((x, y, 0), (13, 4, 1.2), 'concrete', bevel=0.05)
            for k, (dx, r) in enumerate(((-4.0, 1.3), (-1.2, 1.1))):         # LP and HP casings
                lathe((x + dx - 1.1, y, 2.6), [(0.6, 0), (r, 0.3), (r, 2.0), (0.6, 2.3)], 'green', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
                box((x + dx, y, 1.2), (2.4, r * 2.2, 0.6), 'green', bevel=0.05)
            lathe((x + 2.4, y, 2.6), [(0.5, 0), (1.3, 0.4), (1.3, 3.2), (0.8, 3.6)], 'casing', ax=(1, 0, 0), seg=24, cap0=True, cap1=True, heat='turb')
            cyl((x - 5.6, y, 2.6), (x + 6.5, y, 2.6), 0.18, 'steel', seg=10)
            for s_ in (-1, 1):
                pipe([(x - 4, y + s_ * 1.3, 3.2), (x - 4, y + s_ * 3.6, 3.2), (x - 4, y + s_ * 3.6, 9.0)], 0.3, 'steel', seg=10, bend=0.6)
        pipe([(x + 1, y - 2, 3.0), (x + 1, y - 7.5, 3.0), (NH3[0], NH3[1] - 7.5, 3.0), (NH3[0], NH3[1] - 2.4, 3.0)], 0.35, 'steel', seg=10, bend=1.0, flow='gas')
    with ctx(unit='nh3', asset='NH3-01'):
        x, y = NH3
        structure(x - 3, y - 3, x + 3, y + 3, 22.0, floors=(7.0, 14.0), bay=6.0)
        quarters((x, y, 0.6), [(0.4, 0), (2.2, 1.0), (2.2, 20.0), (1.2, 21.4), (0.4, 21.8)], 'shell', seg=32, dirs=[(0, -1, 0), (0, 1, 0)],
                 lining=([(1.9, 1.0), (1.9, 20.0)], 'steel', 'bed1'), heat='nh3sh')
        with ctx(cut='inner'):
            for k, z in enumerate((5.0, 10.0, 15.0)):
                lathe((x, y, z), [(0.3, 0), (1.85, 0), (1.85, 3.2), (0.3, 3.2)], 'catalyst', seg=24, heat=f'bed{k}')
            cyl((x, y, 1.6), (x, y, 20.0), 0.3, 'steel', seg=10)
        hx(x + 4.5, y, 1.8, 8.0, 1.2, ax=(1, 0, 0), heat='nh3sh')
        pipe([(x + 2, y - 2, 1.0), (x + 2, TK[1] + 1, 1.0), (TK[0] + 10.6, TK[1] + 1, 1.0)], 0.3, 'ftank', seg=10, bend=0.8, flow='chw')
        pipe([(x + 2, y + 2, 4.0), (x + 2, UR[1] - 4, 4.0), (UR[0] - 3, UR[1] - 4, 7.0)], 0.25, 'ftank', seg=10, bend=0.8, flow='chw')
    with ctx(unit='store', asset='TK-01'):
        x, y = TK
        box((x, y, 0), (26, 26, 0.4), 'concrete2', bevel=0)
        for (c, s) in (((x, y - 13, 0.4), (26, 0.4, 1.4)), ((x, y + 13, 0.4), (26, 0.4, 1.4)), ((x - 13, y, 0.4), (0.4, 26, 1.4)), ((x + 13, y, 0.4), (0.4, 26, 1.4))):
            box(c, s, 'concrete', bevel=0.02)
        tank(x, y, 10.0, 14.0, mat='ftank', roof='dome', cut=[(0, -1, 0), (0, 1, 0)], heat='tk', fill=('water', 10.0), seg=48)
        for z in (4.0, 9.0):
            lathe((x, y, z), [(10.03, 0), (10.03, 0.15)], 'struct', seg=48)
        with ctx(asset='TK-01'):
            for k in range(2):
                pump((x + 11.5, y - 3 + k * 3, 0.4), math.pi, 0.8, 'teal')
            box((x + 15, y + 6, 0), (5, 4, 3.2), 'wall', bevel=0.06)               # refrigeration compressors
            box((x + 15, y + 6, 3.2), (5.4, 4.4, 0.25), 'roof', bevel=0.03)
        # flare
        cyl((x + 18.0, y - 8.0, 0), (x + 18.0, y - 8.0, 30.0), 0.45, 'steel', seg=12)
        for k in range(3):
            t = k * 2 * math.pi / 3
            beam((x + 18.0, y - 8.0, 22.0), (x + 18.0 + math.cos(t) * 6, y - 8.0 + math.sin(t) * 6, 0), 0.12, 'steel')
        lathe((x + 18.0, y - 8.0, 30.0), [(0.45, 0), (0.6, 0.6), (0.6, 1.4)], 'dark', seg=12)


# ---------------------------------------------------------------- urea
def urea():
    with ctx(unit='urea', asset='CO2C-01'):
        x, y = CO2C
        box((x, y, 0), (12, 4.6, 1.2), 'concrete', bevel=0.05)
        with xf((x, y, 0)):
            for k, dx in enumerate((-3.2, -0.6, 2.0)):
                lathe((dx - 0.9, 0, 2.6), [(0.5, 0), (1.1 - k * 0.15, 0.3), (1.1 - k * 0.15, 1.6), (0.5, 1.9)], 'green', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
                box((dx, 0, 1.2), (2.0, 1.8, 0.5), 'green', bevel=0.04)
            motor((4.0, 0, 2.6), (1, 0, 0), 2.4, 0.9, 'blue')
            cyl((-4.6, 0, 2.6), (4.0, 0, 2.6), 0.15, 'steel', seg=10)
            for dx in (-3.2, -0.6):
                vessel(dx, 2.8, 1.2, 0.6, 2.2, mat='clad')
        pipe([(x + 4, y - 1.5, 2.5), (UR[0] - 6, UR[1] - 1.5, 2.5), (UR[0] - 3, UR[1], 6.5)], 0.3, 'steel', seg=10, bend=1.0, flow='gas')
    with ctx(unit='urea', asset='UR-01'):
        x, y = UR
        structure(x - 6, y - 5, x + 8, y + 5, 36.0, floors=(9.0, 18.0, 27.0), bay=7.0)
        quarters((x - 3, y, 6.0), [(0.4, 0), (1.8, 0.8), (1.8, 28.0), (0.4, 29.0)], 'ftank', seg=32, dirs=[(0, -1, 0), (0, 1, 0)],
                 lining=([(1.6, 0.8), (1.6, 28.0)], 'steel', 'ur'), heat='ur')
        with ctx(cut='inner', heat='ur'):
            for k in range(1, 10):
                lathe((x - 3, y, 6.0 + k * 2.8), [(1.55, 0), (1.55, 0.1), (0, 0.1)], 'steel', seg=20)
            lathe((x - 3, y, 7.0), [(1.5, 0), (1.5, 24.0), (0, 24.0)], 'liquor', seg=20)
        vessel(x + 3, y - 2, 2.0, 1.2, 12.0, mat='clad', heat='strip')                  # stripper
        vessel(x - 1, y + 3, 24.0, 1.1, 7.0, mat='clad', ax=(1, 0, 0), heat='ur')       # carbamate condenser
        vessel(x + 5, y + 2, 30.0, 0.9, 3.6, mat='ftank')                               # HP scrubber
        pipe([(x - 3, y, 35.2), (x - 3, y, 37.0), (x + 3, y - 2, 37.0), (x + 3, y - 2, 15.6)], 0.3, 'steel', seg=10, bend=0.8, flow='chem')
        pipe([(x + 3, y - 2, 2.0), (x + 7, y - 6, 2.0), (x + 7, y - 6, 30.0), (PRL[0] - 2.6, PRL[1] - 2.4, 56.0)], 0.3, 'clad', seg=10, bend=1.5, flow='product', heat='strip')
        for k in range(2):
            pump((x + 9.5, y - 2 + k * 3, 0.2), math.pi / 2, 0.8, 'blue')
    with ctx(unit='urea', asset='PRL-01'):
        x, y = PRL
        quarters((x, y, 0), [(6.0, 4.0), (5.4, 6.0), (5.4, 52.0), (4.6, 54.0), (2.4, 55.5)], 'concrete', seg=40, dirs=[(0, -1, 0), (0, 1, 0)],
                 lining=([(5.1, 6.0), (5.1, 52.0)], 'concrete2', 'prl'), heat='prl')
        for k in range(8):                                    # legs: the tower stands on columns over the scraper
            t = k * math.pi / 4
            box((x + math.cos(t) * 5.6, y + math.sin(t) * 5.6, 0), (1.2, 1.2, 4.4), 'concrete', bevel=0.05)
        box((x, y, 55.5), (5.5, 5.5, 3.2), 'wall', bevel=0.08)
        box((x, y, 58.7), (6.0, 6.0, 0.3), 'roof', bevel=0.04)
        for z in (20.0, 40.0):
            lathe((x, y, z), [(5.42, 0), (6.6, 0), (6.6, 0.2), (5.42, 0.2)], 'grating', seg=40)
        box((x + 6.6, y, 0), (1.6, 1.6, 55.5), 'concrete2', bevel=0.04)                  # lift and stair shaft
        with ctx(cut='inner', heat='prl'):
            with ctx(spin='y:2.0', origin=(x, y, 50.0), name='PRL-01.bucket'):
                lathe((x, y, 49.0), [(0, 0), (1.0, 0.2), (1.1, 1.6), (0.3, 2.2)], 'steel', seg=20)
            for k in range(14):                                   # falling prills
                t = k * 0.9
                rr = 0.8 + (k % 5) * 0.8
                emit(g_box((x + math.cos(t) * rr, y + math.sin(t) * rr, 8 + (k * 3.1) % 40), (0.15, 0.15, 2.4), 0), 'urea')
            lathe((x, y, 4.0), [(5.2, 0), (5.2, 0.6), (0, 1.8)], 'urea', seg=24)
        belt([(x + 6, y, 1.0), (BX0 - 2, 16.0, 8.0)], 1.2, 'product', hood=True)
        belt([(BX0 - 2, 16.0, 8.0), (BX0 + 2, 9.0, 6.5)], 1.0, 'product', hood=True)


# ---------------------------------------------------------------- NPK
def npk():
    with ctx(unit='npk', asset='GRN-01'):
        box((8, -16, 0), (6, 5, 7), 'casing', bevel=0.1)                                     # pre-neutraliser house
        vessel(8, -16, 7.0, 1.4, 3.0, mat='ftank')
        for k in range(3):
            tank(2, -22 + k * 3.2, 1.2, 5.0, mat='ftank', roof='cone', stair=False)
        drum((16, -16, 3.2), (28, -16, 2.6), 2.4, mat='shell', tyres=2, heat='grn', spin=True, name='GRN-01.drum', rate=0.8,
             cut_inside=('npk', 'grn'))
        structure(48, -19.5, 56, -12.5, 14.0, floors=(7.0,), bay=4.0)                           # screens and crusher block
        for z in (7.4, 10.4):
            box((52, -16, z), (7.0, 4.6, 1.0), 'green', bevel=0.06)
        box((52, -16, 0.5), (3.0, 3.0, 3.0), 'blue', bevel=0.08)
        belt([(52, -12, 2.0), (BX0 + 2, 0, 6.5)], 1.0, 'product')
        belt([(48, -21, 6.0), (12, -21, 6.0)], 0.8, 'green')                                  # recycle
        pipe([(8, -13.5, 6.0), (8, -12.5, 6.0), (17.5, -12.5, 4.6), (17.5, -14.6, 4.6)], 0.2, 'steel', seg=8, bend=0.6, flow='chem')
    with ctx(unit='npk', asset='DRY-01'):
        drum((32, -16, 3.0), (48, -16, 2.2), 2.2, mat='shell', tyres=2, heat='dry', spin=True, name='DRY-01.drum', rate=0.4,
             cut_inside=('npk', 'dry'))
        box((29.0, -16, 0), (3.0, 4.0, 5.0), 'refractory', bevel=0.08, heat='hgg')            # hot gas generator
        cyl((27.5, -16, 2.5), (26.0, -16, 2.5), 0.5, 'orange', seg=12)
        belt([(48.5, -16, 2.2), (52, -16, 13.0)], 1.0, 'product')
        lathe((51, -24, 0), [(0.3, 0), (1.6, 3.0), (1.6, 10.0), (0.8, 12.0)], 'clad', seg=24, cap1=True)   # cyclone / scrubber
        duct([(48.6, -17.5, 3.2), (51, -21.5, 6.0), (51, -22.4, 8.0)], 1.0, 1.0, 'clad', bend=1.0, flow='gasf')
        cyl((54.5, -24, 0), (54.5, -24, 22.0), 0.7, 'clad', seg=16)
    with ctx(unit='bag'):
        hall(BX0 - 2, 2, BX1 + 2, 26, 9.0, 'bag', crane=False)
    for k, (aid, y) in enumerate(BAGS):
        with ctx(unit='bag', asset=aid):
            mat = 'urea' if k < 2 else 'npk'
            lathe((BX0 + 2, y, 3.6), [(0.25, 0), (1.1, 1.3), (1.1, 3.4), (0.0, 3.6)], 'ftank', seg=20)          # surge hopper
            box((BX0 + 2, y, 0), (2.6, 2.2, 3.6), 'panel', bevel=0.06)                                         # valve packer
            belt([(BX0 + 3.4, y, 0.4), (BX1 - 1, y, 0.4)], 1.1, 'bags')
            box((BX0 + 9, y, 0), (1.6, 1.8, 0.95), 'blue', bevel=0.04)                                         # checkweigher
            box((BX0 + 13, y + 1.3, 0), (0.5, 0.4, 1.9), 'dark', bevel=0.02)                                   # bag camera and kicker
            box((BX0 + 13, y + 0.9, 1.6), (0.3, 0.8, 0.25), 'camera', bevel=0)
            for j in range(4):
                box((BX0 + 5 + j * 3.6, y, 1.12), (1.0, 0.6, 0.35), mat, bevel=0.08)
            # truck at the end of each line
    with ctx(unit='bag', asset=None):
        for k, y in enumerate((8.5, 18.5)):
            with xf((BX1 + 9.0, y, 0)):
                box((0, 0, 0.55), (11, 2.3, 0.35), 'dark', bevel=0.04)
                box((4.4, 0, 0.9), (2.2, 2.4, 2.4), 'white', bevel=0.16)
                box((-1.4, 0, 0.9), (7.0, 2.4, 0.2), 'dark', bevel=0)
                for i in range(4):
                    for j in range(2):
                        box((-4.0 + i * 1.75, -0.6 + j * 1.2, 1.1), (1.6, 1.1, 0.9), 'sack', bevel=0.08)
                for dx in (-4.0, -2.8, 4.0):
                    cyl((dx, -1.15, 0.5), (dx, 1.15, 0.5), 0.5, 'rubber', seg=12)


# ---------------------------------------------------------------- utilities
def utilities():
    with ctx(unit='util', asset='NH3-01'):
        x0, y = -56.0, 18.0
        for k in range(3):
            x = x0 + k * 8.0
            box((x, y, 0), (8, 8, 1.2), 'concrete', bevel=0.04)
            box((x, y, 1.2), (7.6, 7.6, 7.0), 'frp', bevel=0.06)
            for j in range(5):
                box((x, y - 3.85, 1.8 + j * 0.9), (7.2, 0.1, 0.5), 'dark', bevel=0)
            box((x, y, 8.2), (7.8, 7.8, 0.3), 'frp', bevel=0.03)
            lathe((x, y, 8.5), [(2.9, 0), (3.1, 0.2), (3.1, 2.6), (3.3, 2.8)], 'frp', seg=32)
            with ctx(spin='y:3.0', origin=(x, y, 9.6), name=f'CT.fan{k}'):
                for b in range(6):
                    t = b * math.pi / 3
                    box((x + math.cos(t) * 1.4, y + math.sin(t) * 1.4, 9.5), (2.6, 0.5, 0.06), 'steel', bevel=0, rotz=t)
                cyl((x, y, 9.3), (x, y, 9.9), 0.35, 'dark', seg=12)
        for k in range(3):
            pump((x0 - 2 + k * 8, y - 6.5, 0.2), 0.0, 0.9, 'blue')
        pipe([(x0 + 8, y - 6.5, 1.0), (x0 + 8, -4.0, 1.0), (NH3[0] + 4.5, -4.0, 1.0), (NH3[0] + 4.5, NH3[1] + 1.6, 1.8)], 0.4, 'teal', seg=12, bend=1.5, flow='cw')
    with ctx(unit='util', asset='GRID-01'):
        box((-64, 22, 0), (14, 8, 0.08), 'gravel', bevel=0)
        transformer((-68, 22, 0), 1.6)
        for k in range(5):
            cabinet((-62 + k * 1.3, 22, 0), (1.2, 1.0, 2.4), 'panel')
        box((-64, 12, 0), (6, 4, 3.2), 'wall', bevel=0.06)
        box((-64, 12, 3.2), (6.4, 4.4, 0.25), 'roof', bevel=0.03)
    # interconnecting pipe rack between the ammonia and urea rows
    with ctx(unit='nh3', asset=None):
        rack((-50, -4.0, 0), (10, -4.0, 0), w=5.0, h=7.0, tiers=2, step=7.5,
             lines=((-1.6, 0.3, 'clad', 'steam'), (-0.6, 0.25, 'ftank', None), (0.4, 0.35, 'teal', 'cw'), (1.5, 0.2, 'steel', None), ((-1.0, 1), 0.3, 'clad', None), ((1.0, 1), 0.4, 'steel', 'gas')))


def site():
    pad(-80, -58, 92, 34)
    road((-76, -52), (88, -52), 7.0)              # product and tanker road
    road((88, -52), (88, 30), 7.0)                # to the bagging hall truck bay
    for at in ((-74, 28), (-72, 4), (40, 30)):
        tree(at)


def build():
    mats()
    mats_extra()
    site()
    reformer()
    ammonia()
    urea()
    npk()
    utilities()


VIEWS = {
    'overview': ((-110, -140, 110), (0, -6, 6), 30),
    'ref': ((-90, -50, 35), (-55, -16, 6), 30),
    'urea': ((40, -30, 45), (0, 16, 18), 32),
    'npk': ((40, -60, 30), (36, -16, 3), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'fertilizers.glb')
