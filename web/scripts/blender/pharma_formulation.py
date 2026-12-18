"""Oral solid dosage block: the 3D twin model built with Blender (bpy), one GLB for the web viewer.

    python web/scripts/blender/pharma_formulation.py --out web/public/models/pharma-formulation.glb --pack [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/pharma-formulation.js): granulation train 1 (RMG and
fluid bed dryer), the bin blender, the compression suite (three rotary tablet presses), the auto coater, two blister
pack lines with vision, cartonator, serialisation and case packer, plus the AHUs, the purified water loop, two
oil-free compressors and the incomer. The suites are glass-walled cleanrooms inside the block; the block walls and
roof open in cutaway, and so do the granulator, dryer and coater (impeller, bed, pan). Turrets, blender and pan turn.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ctx, xf, beam, emit, cover, ground, road, tree, handrail,  # noqa: E402,F401
                      motor, block, tank_v, transformer, panels, cabinet, compressor, conveyor, ahu, frustum, person, PI)
from lib import duct  # noqa: E402

PRESS = [('TP-01', 2), ('TP-02', 7), ('TP-03', 12)]


def suite(x0, y0, x1, y1, unit, h=3.6):
    """Cleanroom suite: light floor, glass partitions on a kick plate, ceiling grid frame."""
    with ctx(unit=unit, asset=None):
        box(((x0 + x1) / 2, (y0 + y1) / 2, 0.085), (x1 - x0, y1 - y0, 0.02), 'floor2', bevel=0)
        for (a, b) in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            ang = math.atan2(b[1] - a[1], b[0] - a[0])
            c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            box((c[0], c[1], 0.06), (L, 0.1, 0.35), 'pharma', bevel=0, rotz=ang)
            box((c[0], c[1], 0.41), (L, 0.05, h - 0.5), 'glassc', bevel=0, rotz=ang)
            box((c[0], c[1], h - 0.1), (L, 0.12, 0.12), 'alu', bevel=0, rotz=ang)
            for k in range(int(L / 2.4) + 1):
                t = k / max(1, int(L / 2.4))
                box((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.06), (0.08, 0.08, h - 0.06), 'alu', bevel=0)


def rmg():
    x, y = -20, 0
    with ctx(asset='RMG-01', unit='gran'):
        box((x, y, 0.08), (2.8, 2.2, 0.85), 'pharma', bevel=0.06)
        with ctx(heat='rmg'):
            with cover(None):
                lathe((x, y, 0.93), [(0.2, 0), (1.2, 0.15), (1.2, 1.2), (1.05, 1.4)], 'ss', seg=32, cap0=True)
                lathe((x, y, 2.33), [(1.1, 0), (0.6, 0.25), (0.25, 0.3)], 'ss', seg=32, cap1=True)
            with ctx(cut='inner'):
                lathe((x, y, 0.98), [(0.0, 0), (1.15, 0), (1.15, 0.45), (0.0, 0.65)], 'powder', seg=28)
        with ctx(cut='inner', spin='y:5', origin=(x, y, 1.1), name='RMG.impeller'):
            cyl((x, y, 0.95), (x, y, 1.3), 0.12, 'chrome', seg=10)
            for b in range(3):
                th = b * 2 * PI / 3
                box((x + math.cos(th) * 0.55, y + math.sin(th) * 0.55, 1.0), (1.0, 0.1, 0.12), 'chrome', bevel=0, rotz=th + 0.5)
        cyl((x, y, 2.6), (x, y, 3.3), 0.3, 'blue', seg=14)
        cyl((x + 1.2, y + 0.6, 1.6), (x + 1.7, y + 0.6, 1.6), 0.2, 'ss', seg=12)       # chopper
        cabinet((x - 1.2, y - 1.3, 0.08), (0.6, 0.4, 1.5), 'pharma', face=(0, -1))
        pipe([(x + 1.15, y, 1.6), (x + 4, y, 1.6), (x + 5, y, 1.0)], 0.12, 'ss', seg=10, bend=0.4, flow='pulp')


def fbd():
    x, y = -14, 0
    with ctx(asset='FBD-01', unit='gran'):
        for k in range(4):
            th = PI / 4 + k * PI / 2
            box((x + math.cos(th) * 1.0, y + math.sin(th) * 1.0, 0.06), (0.15, 0.15, 1.2), 'ss_dull', bevel=0)
        with ctx(heat='fbd'):
            with cover(None):
                lathe((x, y, 0.6), [(0.45, 0), (0.7, 0.5), (0.95, 1.2), (1.3, 2.4), (1.3, 3.4), (0.9, 3.7), (0.5, 3.8)], 'ss', seg=32, cap0=True, cap1=True)
            with ctx(cut='inner'):
                lathe((x, y, 0.6), [(0.0, 0.55), (0.8, 0.55), (1.0, 1.4), (0.0, 1.4)], 'powder', seg=28)
                for k in (0, 3, 6):
                    lathe((x, y, 3.0), [(0.15 + 0.12 * k, 0), (0.15 + 0.12 * k, 0.7)], 'white', seg=10)
        for zz in (1.4, 2.4, 3.4):
            lathe((x, y, zz + 0.6 - 0.6), [(1.34 if zz > 2 else 1.0, 0.6), (1.34 if zz > 2 else 1.0, 0.68)], 'steel', seg=32)
        box((x, y + 3.6, 0.06), (2.2, 1.4, 3.0), 'machine', bevel=0.05)               # inlet air handler
        duct([(x, y + 2.9, 2.6), (x, y + 1.6, 2.6), (x, y + 1.0, 1.2)], 0.6, 0.6, 'alu', bend=0.4, flow='air')
        pipe([(x, y, 4.4), (x, y, 4.9), (x + 2, y, 4.9)], 0.25, 'alu', seg=12, bend=0.4, flow='air')


def blender():
    with ctx(asset='BB-01', unit='blend'):
        for s in (-1, 1):
            box((-4.5, s * 1.8, 0.08), (0.5, 0.5, 2.3), 'pharma', bevel=0.04)
            lathe((-4.5, s * 1.65, 2.0), [(0.25, -0.15), (0.25, 0.15)], 'ss_dull', ax=(0, 1, 0), seg=14, cap0=True, cap1=True)
        box((-4.5, -2.4, 0.08), (0.7, 0.6, 1.6), 'pharma', bevel=0.04)
        with ctx(spin='z:1.0', origin=(-4.5, 0, 2.0), name='BB.bin'):
            cyl((-4.5, -1.6, 2.0), (-4.5, 1.6, 2.0), 0.1, 'chrome', seg=8)
            box((-4.5, 0, 1.75), (1.6, 1.6, 1.1), 'ss', bevel=0.06)
            frustum((-4.5, 0, 1.0), (0.45, 0.45), (1.6, 1.6), 0.75, 'ss')
            frustum((-4.5, 0, 2.85), (1.6, 1.6), (0.8, 0.8), 0.45, 'ss')
            cyl((-4.5, 0, 0.75), (-4.5, 0, 1.0), 0.18, 'ss', seg=12)


def press(a, x, y=0.0):
    with ctx(asset=a, unit='comp'):
        box((x, y, 0.08), (1.6, 1.6, 1.0), 'pharma', bevel=0.06)
        box((x, y, 1.9), (1.6, 1.6, 0.7), 'pharma', bevel=0.06)
        for (dx, dy) in ((-0.7, -0.7), (0.7, -0.7), (0.7, 0.7), (-0.7, 0.7)):
            cyl((x + dx, y + dy, 1.08), (x + dx, y + dy, 1.9), 0.06, 'chrome', seg=8)
        box((x, y - 0.78, 1.08), (1.4, 0.02, 0.8), 'glassc', bevel=0)
        with ctx(spin='y:3', origin=(x, y, 1.3), name=f'{a}.turret'):
            lathe((x, y, 1.08), [(0.15, 0), (0.62, 0), (0.62, 0.12), (0.5, 0.15), (0.5, 0.42), (0.62, 0.45), (0.62, 0.55), (0.15, 0.55)], 'chrome', seg=28)
            for k in range(16):
                th = k * PI / 8
                cyl((x + math.cos(th) * 0.53, y + math.sin(th) * 0.53, 1.63), (x + math.cos(th) * 0.53, y + math.sin(th) * 0.53, 1.85), 0.03, 'steel', seg=5)
        lathe((x, y, 2.6), [(0.1, 0), (0.35, 0.3), (0.35, 0.8), (0.12, 1.0)], 'ss', seg=16, cap0=True)
        box((x + 1.2, y - 0.7, 0.08), (0.6, 0.4, 1.5), 'pharma', bevel=0.04)
        box((x + 1.2, y - 0.91, 1.15), (0.4, 0.02, 0.3), 'screen', bevel=0)
        box((x - 1.25, y, 0.4), (0.8, 0.5, 0.6), 'ss', bevel=0.04)                     # deduster and metal check
        lathe((x - 1.25, y + 0.6, 0.08), [(0.0, 0), (0.3, 0), (0.3, 0.55), (0.0, 0.55)], 'ss_dull', seg=16)


def coater():
    x, y = 21, 0
    with ctx(asset='COT-01', unit='coat'):
        box((x, y, 0.08), (3.8, 2.6, 0.5), 'pharma', bevel=0.04)
        with ctx(heat='cot'):
            with cover((0, -1, 0)):
                box((x, y - 1.2, 0.58), (3.8, 0.2, 2.1), 'pharma', bevel=0.04)
                lathe((x, y - 1.32, 1.6), [(0.6, 0), (0.6, 0.02)], 'glassc', ax=(0, -1, 0), seg=20, cap1=True)
            box((x, y + 1.2, 0.58), (3.8, 0.2, 2.1), 'pharma', bevel=0.04)
            for xx in (x - 1.8, x + 1.8):
                box((xx, y, 0.58), (0.2, 2.6, 2.1), 'pharma', bevel=0.04)
            with cover((0, 0, 1)):
                box((x, y, 2.68), (3.8, 2.6, 0.2), 'pharma', bevel=0.04)
            with ctx(cut='inner', spin='x:0.8', origin=(x, y, 1.55), name='COT.pan'):
                lathe((x - 1.5, y, 1.55), [(0.35, 0), (1.0, 0.5), (1.0, 2.5), (0.35, 3.0)], 'ss_dull', ax=(1, 0, 0), seg=24, cap0=True)
                for k in range(8):
                    th = k * PI / 4
                    box((x, y + math.cos(th) * 0.95, 1.55 + math.sin(th) * 0.95), (1.9, 0.08, 0.08), 'steel', bevel=0)
            with ctx(cut='inner'):
                lathe((x - 1.0, y, 0.75), [(0.0, 0), (0.55, 0.0), (0.55, 2.0), (0.0, 2.0)], 'food', ax=(1, 0, 0), seg=16)
        box((x, y + 3.6, 0.08), (2.6, 1.4, 3.0), 'machine', bevel=0.05)
        duct([(x, y + 2.9, 2.8), (x, y + 1.4, 2.8)], 0.5, 0.5, 'alu', bend=0.2, flow='air')
        tank_v((x + 3, y - 3.5, 0.08), 0.5, 1.0, 'ss', roof='dome', ladder_=False)
        motor((x + 3, y - 3.5, 1.5), (0, 0, 1), 0.4, 0.14, 'blue')


def pack_line(bl, vis, ct, ser, cp, y, u):
    with ctx(asset=bl, unit=u):
        box((-8, y, 0.08), (12, 1.4, 1.2), 'pharma', bevel=0.06)
        with xf((-13, y - 0.4, 1.8)):
            lathe((0, 0, 0), [(0.1, 0), (0.5, 0), (0.5, 0.25), (0.1, 0.25)], 'white', ax=(0, 1, 0), seg=20, cap0=True, cap1=True)
        lathe((-11.6, y + 0.4, 1.8), [(0.1, 0), (0.45, 0), (0.45, 0.2), (0.1, 0.2)], 'alu', ax=(0, 1, 0), seg=20, cap0=True, cap1=True)
        box((-10, y, 1.28), (1.2, 1.2, 0.8), 'ss', bevel=0.04)                          # forming
        with ctx(heat='seal'):
            box((-5, y, 1.28), (1.2, 1.2, 0.8), 'ss', bevel=0.04)                       # sealing
            box((-5, y, 2.08), (0.8, 0.8, 0.25), 'red', bevel=0.03)
        box((-7.5, y, 1.28), (1.4, 0.8, 0.5), 'glassc', bevel=0)                        # feeder
        for k in range(14):
            box((-13.4 + k * 0.8, y, 1.3), (0.5, 0.36, 0.05), 'white' if k < 9 else 'carton', bevel=0)
        box((-8, y - 0.72, 1.0), (10, 0.02, 0.15), 'band', bevel=0)
    with ctx(asset=vis, unit=u):
        for (a, b) in (((-2.6, y - 0.9), (-2.6, y - 0.9)), ((-2.6, y + 0.9), (-2.6, y + 0.9))):
            cyl((a[0], a[1], 0.08), (a[0], a[1], 2.2), 0.05, 'alu', seg=8)
        cyl((-2.6, y - 0.9, 2.2), (-2.6, y + 0.9, 2.2), 0.05, 'alu', seg=8)
        box((-2.6, y, 1.95), (0.25, 0.3, 0.3), 'dark', bevel=0.03)
        lathe((-2.6, y, 1.75), [(0.08, 0), (0.08, 0.2)], 'glass', seg=10, cap0=True)
        box((-2.6, y + 1.2, 0.08), (0.5, 0.4, 1.4), 'pharma', bevel=0.03)
        box((-2.6, y + 0.99, 1.2), (0.35, 0.02, 0.25), 'screen', bevel=0)
    with ctx(unit=u, asset=None):
        conveyor((-2, y, 1.0), (2, y, 1.0), w=0.5)
        conveyor((7.8, y, 1.0), (12, y, 1.0), w=0.5)
    with ctx(asset=ct, unit=u):
        box((4.5, y, 0.08), (4.6, 1.8, 1.7), 'pharma', bevel=0.06)
        box((4.5, y - 0.91, 0.9), (4.0, 0.02, 0.7), 'glassc', bevel=0)
        box((4.5, y + 1.6, 0.08), (2, 0.9, 1.4), 'carton', bevel=0.03)
        box((3.0, y + 1.1, 1.78), (0.8, 0.6, 0.4), 'cream', bevel=0.03)
    with ctx(asset=ser, unit=u):
        box((9, y, 0.08), (1.8, 1.2, 1.5), 'navy', bevel=0.05)
        box((9, y, 1.9), (0.3, 0.3, 0.3), 'dark', bevel=0.03)
        cyl((9, y + 0.5, 1.58), (9, y + 0.5, 2.1), 0.03, 'alu', seg=6)
        box((9, y - 0.61, 1.1), (0.5, 0.02, 0.3), 'screen', bevel=0)
    if cp:
        with ctx(asset=cp, unit=u):
            box((14, y, 0.08), (3, 2.2, 2.1), 'pharma', bevel=0.06)
            box((14, y - 1.11, 0.9), (2.4, 0.02, 1.0), 'glassc', bevel=0)
            box((17.6, y, 0.08), (1.4, 1.2, 0.15), 'wood', bevel=0.01)
            for k in range(2):
                for j in range(2):
                    box((17.3 + j * 0.62, y - 0.3 + k * 0.6, 0.23), (0.58, 0.56, 0.45), 'carton', bevel=0.02)


def scene():
    ground(-30, -16, 42, 28, 'paving')
    road((-30, 26), (42, 26), w=5)
    block(-26, -8, 27, 23, 5.2, 'block', windows=True, floor='floor', dado=0.5, bands=[2.6])
    suite(-24, -6, -10, 6, 'gran')
    suite(-8, -6, -1, 6, 'blend')
    suite(0, -6, 15, 6, 'comp')
    suite(16, -6, 26, 6, 'coat')
    suite(-15, 9, 19, 15, 'pk1', h=3.2)
    suite(-15, 16, 19, 22, 'pk2', h=3.2)
    rmg()
    fbd()
    blender()
    for (a, x) in PRESS:
        press(a, x)
    coater()
    pack_line('BL-01', 'VIS-01', 'CT-01', 'SER-01', 'CP-01', 12, 'pk1')
    pack_line('BL-02', 'VIS-02', 'CT-02', 'SER-02', None, 19, 'pk2')
    with ctx(unit='comp', asset=None):
        for k in range(3):
            person((3.5 + k * 4.6, -2.0, 0.08), 'white')
    # AHUs on their pad outside the south wall, ducts into the suites
    with ctx(unit='hvac', asset=None):
        box((7.5, -11, 0), (32, 4, 0.12), 'concrete', bevel=0)
    for (a, x) in (('AHU-03', 6), ('AHU-05', 21), ('AHU-07', -6)):
        with ctx(asset=a, unit='hvac', heat='ahu'):
            ahu((x - 3, -11, 0.12), ln=6.0, w=2.4, h=2.3, name=f'{a}.fan')
        with ctx(asset=a, unit='hvac'):
            duct([(x + 2.4, -11, 3.6), (x + 2.4, -9.0, 3.6), (x + 2.4, -8.0, 4.4), (x + 2.4, -5.0, 4.4)], 0.9, 0.6, 'alu', bend=0.6, flow='air')
    # purified water: generation skid, tank and the loop round the block
    with ctx(asset='PW-01', unit='pw'):
        tank_v((32, -10, 0), 1.2, 3.4, 'ss', roof='dome', ladder_=False)
        box((35.5, -10, 0.0), (2.6, 1.2, 1.6), 'ss_dull', bevel=0.04)
        for k in range(3):
            cyl((34.6 + k * 0.6, -10.4, 1.6), (34.6 + k * 0.6, -10.4, 2.6), 0.18, 'white', seg=12)
        loop = [(32, -8.8, 2.0), (32, -7.6, 4.6), (28, -7.6, 4.6), (28, 23.6, 4.6), (-26.6, 23.6, 4.6), (-26.6, -8.6, 4.6), (30.8, -8.6, 4.6), (30.8, -9.2, 2.0)]
        pipe(loop, 0.06, 'ss', seg=8, bend=0.5, flow='water')
    # oil-free compressors, incomer and the main board
    for (a, y) in (('ACP-01', 2), ('ACP-02', -3)):
        with ctx(asset=a, unit='air', heat='comp'):
            compressor((31, y, 0), PI / 2, 1.0, 'machine', 'blue')
    with ctx(unit='air', asset=None):
        box((31, -0.5, -0.02), (3.4, 9, 0.1), 'concrete', bevel=0)
        tank_v((34.5, 4.5, 0), 0.7, 2.4, 'white', roof='dome', ladder_=False)
    with ctx(asset='MDB-01', unit='power', heat='xfmr'):
        transformer((34, 16, 0), s=1.1)
    with ctx(asset='MDB-01', unit='power'):
        box((32, 19, 0), (9, 4.6, 0.1), 'concrete', bevel=0)
        panels((29.5, 20, 0.1), 5, w=0.8, d=0.8)
        pipe([(34, 16.6, 2.8), (34, 19.6, 2.8), (33.5, 20, 2.4)], 0.12, 'busbar', seg=4, bend=0.3)
    for (x, y) in ((-28, -14), (40, -14), (40, 22)):
        tree((x, y), 1.0, alt=x > 0)


VIEWS = {
    'overview': ((-40, -50, 40), (2, 6, 1), 30),
    'comp': ((-2, -16, 9), (8, 0, 1.2), 30),
    'pack': ((-20, 4, 10), (-4, 14, 1), 30),
}

if __name__ == '__main__':
    K.run(scene, VIEWS, 'pharma-formulation.glb')
