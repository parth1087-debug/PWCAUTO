"""API plant block B: the 3D twin model built with Blender (bpy), one GLB for the web viewer.

    python web/scripts/blender/pharma_api.py --out web/public/models/pharma-api.glb --pack [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/pharma-api.js): reactor bay R-101..R-104 hanging through
the first floor with the Raman probe on R-101, isolation (two top-discharge centrifuges, the ANFD), drying (tray dryer,
rotary cone dryer that turns, multi-mill), the Grade D powder room with its AHUs and cameras, the solvent recovery
plant (column, condenser, scrubber, gas detectors, tank farm in its bund) and the utility block (chiller, brine
chiller, boiler and stack, nitrogen, cooling tower, transformer) with the ZLD effluent plant.
Cutaway opens the block, the reactors (liquid at mass temperature, turning agitators), the centrifuge baskets, the
ANFD and the dryers.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ctx, xf, beam, emit, cover, ground, road, tree, handrail, ladder,  # noqa: E402,F401
                      motor, pump_h, fan_wheel, shed, block, tank_v, hvessel, chiller, ct_cell, transformer, cabinet,
                      chimney, reactor, platform, ahu, dish, PI)

Z1 = 5.0
RX = [('R-101', -30, 1.5, True), ('R-102', -23, 1.3, True), ('R-103', -16, 1.5, False), ('R-104', -9.5, 1.1, False)]
RCV = (20, 0, 2.2)


def centrifuge(a, x, y, r=1.1):
    """Top-discharge basket centrifuge: casing on a base frame, lid (cover), turning basket, motor and belt guard."""
    with ctx(asset=a, unit='iso'):
        box((x, y, 0.06), (2 * r + 0.8, 2 * r + 0.8, 0.35), 'dark', bevel=0.03)
        for k in range(3):
            th = PI / 6 + k * 2 * PI / 3
            box((x + math.cos(th) * r * 0.9, y + math.sin(th) * r * 0.9, 0.41), (0.4, 0.4, 0.5), 'struct', bevel=0.03)
        lathe((x, y, 0.9), [(0.3, 0), (r, 0.1), (r, 1.0), (r * 0.95, 1.05)], 'ss', seg=32, cap0=True)
        with cover(None):
            lathe((x, y, 1.95), [(r * 0.97, 0), (r * 0.85, 0.3), (0.35, 0.5), (0.35, 0.7)], 'ss', seg=32, cap1=True)
            cyl((x + 0.5, y, 2.3), (x + 0.5, y, 2.9), 0.12, 'ss', seg=10)
        with ctx(cut='inner', spin='y:6', origin=(x, y, 1.4), name=f'{a}.basket'):
            lathe((x, y, 1.0), [(0.12, 0), (r * 0.82, 0.05), (r * 0.82, 0.85), (r * 0.7, 0.9)], 'ss_dull', seg=24, cap0=True)
            lathe((x, y, 1.05), [(r * 0.8, 0), (r * 0.8, 0.4), (r * 0.55, 0.4)], 'powder', seg=24)
        motor((x + r + 0.5, y - 0.4, 0.45), (0, 0, 1), 0.8, 0.28, 'blue')
        box((x + r * 0.6, y - 0.4, 0.42), (1.2, 0.5, 0.35), 'yellow', bevel=0.03)


def anfd(x, y):
    with ctx(asset='ANFD-201', unit='iso'):
        for k in range(4):
            th = k * PI / 2 + 0.6
            box((x + 1.5 * math.cos(th), y + 1.5 * math.sin(th), 0), (0.25, 0.25, 1.9), 'dark', bevel=0.02)
        with ctx(heat='anfd'):
            with cover(None):
                lathe((x, y, 1.6), [(0.2, 0), (1.6, 0.25), (1.65, 0.4), (1.65, 1.8)] + [(rr, 1.8 + dd) for rr, dd in dish(1.65, 0.6)][1:], 'ss', seg=32)
            lathe((x, y, 1.6), [(1.7, 0.4), (1.7, 1.6)], 'jacket', seg=32)
        with ctx(cut='inner'):
            lathe((x, y, 1.6), [(0.0, 0.3), (1.6, 0.3), (1.6, 0.75), (0.0, 0.75)], 'powder', seg=28, heat='anfd')
            with ctx(spin='y:0.8', origin=(x, y, 2.4), name='ANFD.agit'):
                cyl((x, y, 2.0), (x, y, 4.2), 0.1, 'chrome', seg=8)
                for b in range(2):
                    th = b * PI
                    box((x + math.cos(th) * 0.75, y + math.sin(th) * 0.75, 2.0), (1.4, 0.12, 0.25), 'chrome', bevel=0, rotz=th + 0.5)
        box((x, y, 4.0), (0.8, 0.8, 0.6), 'gearbox', bevel=0.04)
        motor((x, y, 4.6), (0, 0, 1), 0.9, 0.3, 'blue')
        lathe((x - 1.0, y, 0.6), [(0.2, 0), (0.2, 1.0)], 'ss', seg=12)


def tray_dryer(x, y):
    with ctx(asset='VTD-301', unit='dry'):
        box((x, y, 0.06), (3.2, 2.0, 0.15), 'dark', bevel=0.02)
        with ctx(heat='vtd'):
            with cover((0, -1, 0)):
                box((x, y - 0.95, 0.21), (3.2, 0.1, 2.3), 'ss', bevel=0.03)
                for k in range(4):
                    box((x - 1.2 + k * 0.8, y - 1.02, 1.3), (0.1, 0.06, 0.12), 'dark', bevel=0)
            box((x, y + 0.95, 0.21), (3.2, 0.1, 2.3), 'ss', bevel=0.03)
            for xx in (x - 1.55, x + 1.55):
                box((xx, y, 0.21), (0.1, 2.0, 2.3), 'ss', bevel=0.03)
            box((x, y, 2.51), (3.2, 2.0, 0.1), 'ss', bevel=0.03)
            with ctx(cut='inner'):
                for k in range(6):
                    box((x, y, 0.45 + k * 0.33), (2.9, 1.7, 0.05), 'steel', bevel=0)
                    box((x, y, 0.5 + k * 0.33), (2.7, 1.5, 0.04), 'powder', bevel=0)
        box((x - 2.3, y, 0.06), (1.0, 0.8, 1.2), 'machine', bevel=0.04)


def cone_dryer():
    x, y, z = RCV
    with ctx(asset='RCVD-301', unit='dry'):
        for s in (-1, 1):
            box((x + s * 2.1, y, 0.06), (0.5, 1.2, z - 0.06 + 0.2), 'dark', bevel=0.03)
            lathe((x + s * 2.0, y, z), [(0.32, -0.15), (0.32, 0.15)], 'gearbox', ax=(1, 0, 0), seg=14, cap0=True, cap1=True)
        box((x + 2.9, y, 0.06), (0.9, 0.9, 1.3), 'navy', bevel=0.04)
        motor((x + 2.9, y, 1.36), (0, 0, 1), 0.6, 0.25, 'blue')
        with ctx(spin='x:0.6', origin=(x, y, z), name='RCVD.cone', heat='rcvd'):
            cyl((x - 1.9, y, z), (x + 1.9, y, z), 0.12, 'chrome', seg=10)
            lathe((x, y, z - 1.6), [(0.2, -0.02), (0.35, 0.0), (1.4, 1.3), (1.4, 1.9), (0.35, 3.2), (0.2, 3.22)], 'ss', seg=28, cap0=True, cap1=True)
            lathe((x, y, z - 1.6), [(1.46, 1.35), (1.46, 1.85)], 'jacket', seg=28)
            cyl((x, y, z + 1.6), (x, y, z + 1.85), 0.25, 'ss', seg=12)


def multimill(x, y):
    with ctx(asset='MM-301', unit='dry'):
        box((x, y, 0.06), (1.4, 1.2, 1.3), 'ss', bevel=0.06)
        lathe((x, y, 1.36), [(0.15, 0), (0.6, 0.6), (0.6, 1.0)], 'ss', seg=16, cap0=True)
        motor((x + 0.95, y, 0.7), (1, 0, 0), 0.6, 0.22, 'blue')
        lathe((x, y - 0.9, 0.06), [(0.0, 0), (0.35, 0), (0.35, 0.8), (0.32, 0.85)], 'blue', seg=16)


def column(a, x, y, r, h, unit, mat='ss_dull', trays=6, heat=None, platforms=True):
    with ctx(asset=a, unit=unit):
        lathe((x, y, 0), [(r + 0.35, 0), (r + 0.35, 0.5), (r, 0.6)], 'concrete', seg=24)
        prof = [(r, 0.6), (r, h)] + [(rr, h + dd) for rr, dd in dish(r, r * 0.5)][1:]
        lathe((x, y, 0), prof, mat, seg=28, heat=heat)
        for k in range(trays):
            zz = 1.5 + k * (h - 2.5) / max(1, trays - 1)
            lathe((x, y, zz), [(r + 0.04, 0), (r + 0.04, 0.12)], 'steel', seg=28)
            cyl((x + r, y, zz + 0.4), (x + r + 0.35, y, zz + 0.4), 0.08, 'steel', seg=8)
        if platforms:
            for zz in (h * 0.5, h - 0.4):
                lathe((x, y, zz), [(r + 0.1, 0), (r + 1.0, 0), (r + 1.0, 0.06), (r + 0.1, 0.06)], 'steel', seg=24, a0=-PI / 2, a1=PI / 2)
            ladder(x - r - 0.3, y, 0.6, h - 0.4, face=(-1, 0))


def scene():
    ground(-40, -32, 54, 26, 'paving')
    road((26, 23.5), (54, 23.5), w=6)
    # process block: shed, first floor through which the reactors hang
    shed(-36, -7, 28, 7, 14, 'block', doors=(('s', 12, 4, 4.5),), windows=True)
    with ctx(unit='block', asset=None):
        platform(-34, -5, -4, 5, Z1, holes=[(x, 0, r + 0.25) for (_, x, r, _) in RX])
        K.stair((-5.0, -4.2, 0), (-5.0, 1.8, Z1))
        pipe([(-36, -6, 9), (28, -6, 9)], 0.18, 'pipe_s', seg=10, flow='steam')
        pipe([(-36, -5.6, 9), (28, -5.6, 9)], 0.16, 'pipe_c', seg=10, flow='chw')
        for k in range(9):
            box((-34 + k * 7.5, -5.8, 8.6), (0.12, 0.8, 0.12), 'struct', bevel=0)
    for (a, x, r, gl) in RX:
        with ctx(asset=a, unit='rx'):
            reactor((x, 0, Z1 - 1.3), r, r * 1.8, f'{a}.agit', mat='glr' if gl else 'ss', jacket='jacket' if gl else 'ss_dull',
                    heat='jacket', liquid_heat='mass', rate=2.6, legs=False)
            for k in range(4):
                th = PI / 4 + k * PI / 2
                box((x + math.cos(th) * (r + 0.3), math.sin(th) * (r + 0.3), Z1 - 0.3), (0.45, 0.45, 0.3), 'struct', bevel=0.02)
            pipe([(x, 0, Z1 - 1.3 - 0.1), (x, 0, 0.9), (x + r + 0.5, 0, 0.9)], 0.08, 'ss', seg=8, bend=0.3, flow='chem')
            cabinet((x, -4.0, Z1), (1.0, 0.5, 1.6), 'panel', face=(0, -1))
    with ctx(asset='PAT-101', unit='rx'):
        cyl((-29.2, 0.9, Z1 + 3.4), (-29.2, 0.9, Z1 + 0.6), 0.06, 'chrome', seg=8)
        box((-29.2, 0.9, Z1 + 3.4), (0.25, 0.25, 0.3), 'dark', bevel=0.02)
        cabinet((-31.5, -3.6, Z1), (1.0, 0.6, 1.6), 'white', face=(0, -1))
        pipe([(-29.2, 0.9, Z1 + 3.6), (-30.5, -1.5, Z1 + 3.0), (-31.5, -3.4, Z1 + 1.7)], 0.03, 'orange', seg=5, bend=0.6)
    with ctx(asset='R-101', unit='rx'):
        pipe([(-30, 0, 0.9), (-30, -4, 0.9), (2, -4, 0.9), (2, -2, 2.4)], 0.1, 'ss', seg=8, bend=0.4, flow='chem')
    # isolation and drying
    centrifuge('CF-201', 2, -2)
    centrifuge('CF-202', 2, 2.5)
    anfd(9, 0)
    with ctx(asset='CF-201', unit='iso'):
        pipe([(3.1, -2, 1.4), (6, -2, 1.4), (6, 0, 2.2), (7.4, 0, 2.2)], 0.08, 'ss', seg=8, bend=0.3, flow='chem')
    tray_dryer(15, -3.2)
    cone_dryer()
    multimill(24.5, 3)
    # Grade D powder room: panel walls and ceiling (covers), AHUs on the roof, drum filling and gowning cameras
    block(-2, 11, 18, 19, 4, 'gd', mat='pharma', parapet=0.3, windows=True, floor='floor2', dado=0.3, bands=[1.6])
    with ctx(unit='gd', asset=None):
        box((8, 15, 0.08), (0.12, 7.6, 3.6), 'pharma', bevel=0)
    for (a, x) in (('AHU-501', 0.5), ('AHU-502', 10.5)):
        with ctx(asset=a, unit='gd', heat='ahu'):
            ahu((x, 15, 4.0), ln=5.0, w=2.2, h=1.6, name=f'{a}.fan')
    with ctx(asset='DRM-501', unit='gd'):
        for k in range(3):
            lathe((11 + k * 1.1, 14, 0.08), [(0.0, 0), (0.42, 0), (0.42, 0.95), (0.38, 1.0), (0.0, 1.0)], 'navy', seg=20)
        box((12, 16.4, 0.08), (2.0, 0.8, 1.0), 'ss', bevel=0.04)
        cyl((12, 12.2, 3.2), (12, 12.2, 3.9), 0.03, 'dark', seg=6)
        box((12, 12.2, 3.1), (0.25, 0.4, 0.2), 'white', bevel=0.03)
    with ctx(asset='GWN-501', unit='gd'):
        box((-1.2, 11.6, 3.2), (0.25, 0.4, 0.2), 'white', bevel=0.03)
        for k in range(3):
            box((0.5 + k * 0.7, 18.6, 0.08), (0.5, 0.3, 1.8), 'ss', bevel=0.03)       # gowning lockers
    # solvent recovery: column, condenser on its structure, scrubber, gas detectors, tank farm in the bund
    column('DC-401', 36, -2, 0.8, 14, 'srp', heat='dc', trays=7)
    with ctx(asset='CN-401', unit='srp'):
        for (xx, yy) in ((38.5, -3), (41.5, -3), (38.5, -1), (41.5, -1)):
            box((xx, yy, 0), (0.25, 0.25, 11), 'struct', bevel=0)
        box((40, -2, 10.6), (3.4, 2.4, 0.15), 'steel', bevel=0)
        hvessel((40, -2, 11.5), 3.6, 0.55, 'ss_dull', axis='x', floor=10.75, heat='cond')
        pipe([(36, -2, 14.9), (36, -2, 15.6), (38, -2, 15.6), (38, -2, 12.0)], 0.15, 'ss', seg=10, bend=0.4, flow='steam')
        for dy in (-0.3, 0.3):
            pipe([(42.3, -2 + dy, 11.5), (43.2, -2 + dy, 11.5), (43.2, -2 + dy, 9.5)], 0.07, 'pipe_c', seg=8, bend=0.3)
    column('SCR-401', 44, 4, 0.5, 7, 'srp', mat='cream', trays=3, platforms=False)
    with ctx(unit='srp', asset=None):
        for (x, y, w, d) in ((39, 8, 18, 0.3), (39, 20, 18, 0.3), (30, 14, 0.3, 12), (48, 14, 0.3, 12)):
            box((x, y, 0), (w, d, 0.8), 'concrete', bevel=0.02)
        box((39, 14, 0), (18, 12, 0.05), 'concrete2', bevel=0)
        for (x, y) in ((33, 11), (37, 11), (41, 11), (45, 11), (33, 16.5), (37, 16.5), (41, 16.5)):
            tank_v((x, y, 0.05), 1.4, 4.0, 'white', roof='cone', ladder_=(x == 33))
            if y < 12:
                pipe([(x, y - 1.4, 0.5), (x, 8.6, 0.5), (x, 8.6, 1.0)], 0.06, 'ss', seg=6, bend=0.2)
        pipe([(26, 0, 5), (32, -2, 5), (35.2, -2, 5)], 0.1, 'ss', seg=8, bend=0.5, flow='chem')
        pipe([(33, 8.6, 1.0), (45, 8.6, 1.0)], 0.08, 'ss', seg=8)
    with ctx(asset='GD-401', unit='srp'):
        for (x, y) in ((31, 9), (47, 19), (34, -5)):
            cyl((x, y, 0), (x, y, 2), 0.04, 'dark', seg=6)
            box((x, y, 2), (0.3, 0.3, 0.4), 'yellow', bevel=0.04)
    # utility block
    with ctx(unit='util', asset=None):
        box((-2, -21, 0), (56, 10, 0.08), 'concrete', bevel=0)
    with ctx(asset='CH-601', unit='util', heat='chw'):
        chiller((-28, -20, 0.08), s=1.1)
    with ctx(asset='BR-601', unit='util', heat='brine'):
        chiller((-20, -20, 0.08), s=1.1)
    with ctx(asset='BL-601', unit='util', heat='boiler'):
        hvessel((-8, -21, 2.0), 6, 1.4, 'red', axis='x', floor=0.08)
        lathe((-11.2, -21, 2.0), [(1.42, 0), (1.42, 0.4), (0.0, 0.45)], 'steel', ax=(-1, 0, 0), seg=24)
        motor((-11.9, -21, 1.0), (-1, 0, 0), 0.9, 0.35, 'blue')
        pipe([(-6, -21, 3.4), (-6, -21, 4.4), (-12, -25, 4.4), (-12, -25, 5.0)], 0.25, 'steel', seg=10, bend=0.8)
    with ctx(asset='BL-601', unit='util'):
        chimney((-12, -25), 15, 0.7, mat='steel')
        pipe([(-8, -19.6, 3.4), (-8, -9, 8), (-34, -9, 8), (-34, -6, 9)], 0.18, 'pipe_s', seg=10, bend=1.0, flow='steam')
    with ctx(asset='CH-601', unit='util'):
        pipe([(-28, -18.6, 1.5), (-28, -9.5, 7), (-16, -9.5, 7), (-16, -5.6, 9)], 0.16, 'pipe_c', seg=10, bend=1.0, flow='chw')
    with ctx(asset='NG-601', unit='util'):
        for x in (2, 4):
            tank_v((x, -20, 0.08), 0.6, 3.0, 'white', roof='dome', ladder_=False)
        tank_v((6.5, -20, 0.08), 0.9, 3.4, 'pipe_c', roof='dome', ladder_=False)
        box((3, -22.2, 0.08), (2.4, 1.0, 1.6), 'panel', bevel=0.03)
    with ctx(asset='CT-601', unit='util', heat='ct'):
        ct_cell((14, -21), w=4.2, name='CT-601.fan1')
        ct_cell((18.4, -21), w=4.2, name='CT-601.fan2')
    with ctx(asset='TR-601', unit='util', heat='xfmr'):
        transformer((25, -20, 0.08), s=1.0)
    with ctx(asset='ETP-701', unit='etp'):
        for (x, y, r, h) in ((32, -22, 2.2, 3), (37, -22, 2.2, 3), (42, -22, 1.6, 4)):
            tank_v((x, y, 0), r, h, 'concrete2', roof='flat', ladder_=False)
        column('ETP-701', 46, -22, 0.9, 9, 'etp', trays=3, platforms=False)
        for k in range(3):
            hvessel((38 + k * 3.2, -27, 1.6), 2.4, 0.9, 'ss_dull', axis='y', floor=0)    # MEE effects
    for (x, y) in ((-38, 22), (-32, 23), (52, -30)):
        tree((x, y), 1.0, alt=x > 0)


VIEWS = {
    'overview': ((-55, -70, 50), (5, -2, 3), 30),
    'rx': ((-38, -16, 10), (-20, 0, 4), 30),
    'iso': ((0, -16, 9), (12, 0, 1.5), 30),
}

if __name__ == '__main__':
    K.run(scene, VIEWS, 'pharma-api.glb')
