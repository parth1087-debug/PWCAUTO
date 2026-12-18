"""Smart Reliability (process plant with captive boiler): three 3D twin models built with Blender (bpy), one GLB per area.

    python web/scripts/blender/pdm.py --area boiler --out web/public/models/pdm-boiler.glb --pack [--renders DIR]
    areas: boiler, util, proc  ->  pdm-<area>.glb

Same layouts and asset ids as the old procedural twins (demos/pdm.js), 50 monitored machines.
Boiler house and coal: coal yard, crusher house (crusher, hammer mill), five belts through the junction tower to the
bunkers, limestone screw feeder and bucket elevator, the boiler (furnace, back pass, drum), FD, PA and two ID fans,
the ESP, stack and three feed pumps under the deaerator. Cutaway opens the boiler (flame, tubes) and the houses.
Utilities: four tower cells and CW pumps, three compressors and receiver, two chillers and CHW pumps, raw water and
fire pumps. Process: four blowers, two jacketed reactors (agitators turn in cutaway) with vacuum pumps, the slurry
mixer, two extruders with gearboxes and the ETP (aeration basin, blowers, clarifier with its turning bridge, pumps).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ctx, xf, beam, emit, cover, ground, road, tree, handrail, ladder,  # noqa: E402,F401
                      motor, pump_h, pump_v, fan_wheel, shed, block, slab, columns, tank_v, hvessel, chiller, ct_cell,
                      cabinet, compressor, conveyor, chimney, reactor, platform, cfan, frustum, PI)
from lib import duct, g_icosphere  # noqa: E402


def drive(at, a, axis='y'):
    """Conveyor head drive: gearbox and motor."""
    x, y, z = at
    with ctx(asset=a):
        box((x, y, z), (1.0, 0.9, 0.8), 'green', bevel=0.05)
        if axis == 'y':
            motor((x, y + 0.5, z + 0.4), (0, 1, 0), 0.9, 0.32, 'blue')
        else:
            motor((x + 0.5, y, z + 0.4), (1, 0, 0), 0.9, 0.32, 'blue')


def tower(x0, y0, x1, y1, h, floors, unit, clad_from=None, opening=None):
    """Steel structure: columns, floor beams and gratings (round an opening (ox0, oy0, ox1, oy1) for the boiler),
    bracing, cladding above clad_from (covers)."""
    with ctx(unit=unit, asset=None):
        for x in (x0, x1):
            for y in (y0, y1):
                box((x, y, 0), (0.4, 0.4, h), 'struct', bevel=0.02)
        for z in floors:
            if opening:
                ox0, oy0, ox1, oy1 = opening
                for (a0, b0, a1, b1) in ((x0, y0, x1, oy0), (x0, oy1, x1, y1), (x0, oy0, ox0, oy1), (ox1, oy0, x1, oy1)):
                    if a1 - a0 > 0.1 and b1 - b0 > 0.1:
                        box(((a0 + a1) / 2, (b0 + b1) / 2, z - 0.08), (a1 - a0, b1 - b0, 0.08), 'steel', bevel=0)
            else:
                box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.08), (x1 - x0, y1 - y0, 0.08), 'steel', bevel=0)
            for (a, b) in (((x0, y0), (x1, y0)), ((x0, y1), (x1, y1)), ((x0, y0), (x0, y1)), ((x1, y0), (x1, y1))):
                beam((a[0], a[1], z - 0.2), (b[0], b[1], z - 0.2), 0.3, 'struct')
        zz = [0] + list(floors) + [h]
        for i in range(len(zz) - 1):
            beam((x0, y0, zz[i]), (x1, y0, zz[i + 1]), 0.14, 'struct')
            beam((x1, y1, zz[i]), (x0, y1, zz[i + 1]), 0.14, 'struct')
        if clad_from is not None:
            for (c, s, n) in ((((x0 + x1) / 2, y0), (x1 - x0, 0.15), (0, -1, 0)), (((x0 + x1) / 2, y1), (x1 - x0, 0.15), (0, 1, 0)),
                              ((x0, (y0 + y1) / 2), (0.15, y1 - y0), (-1, 0, 0)), ((x1, (y0 + y1) / 2), (0.15, y1 - y0), (1, 0, 0))):
                with cover(n):
                    box((c[0], c[1], clad_from), (s[0] + 0.2, s[1] + 0.2, h - clad_from), 'wall', bevel=0.03)
            with cover((0, 0, 1)):
                box(((x0 + x1) / 2, (y0 + y1) / 2, h), (x1 - x0 + 0.6, y1 - y0 + 0.6, 0.25), 'roof', bevel=0.03)


def gallery(a, p0, p1, unit):
    """Inclined belt conveyor in a gallery: belt and idlers, walkway, truss sides, hood roof (cover), trestles."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    hz = V((d.x, d.y, 0)).normalized()
    side = V((-hz.y, hz.x, 0))
    with ctx(asset=a, unit=unit):
        conveyor(p0 + V((0, 0, 0.6)), p1 + V((0, 0, 0.6)), w=1.0, legs=False)
        duct([p0, p1], 2.6, 0.12, 'steel', bend=0.01)
        for s in (-1, 1):
            o = side * s * 1.3
            beam(p0 + o, p1 + o, 0.16, 'struct')
            beam(p0 + o + V((0, 0, 2.2)), p1 + o + V((0, 0, 2.2)), 0.16, 'struct')
            n = max(2, int(d.length / 2.5))
            for i in range(n + 1):
                q = p0 + d * (i / n) + o
                beam(q, q + V((0, 0, 2.2)), 0.1, 'struct')
                if i < n:
                    beam(q, p0 + d * ((i + 1) / n) + o + V((0, 0, 2.2)), 0.07, 'struct')
        with cover((0, 0, 1)):
            duct([p0 + V((0, 0, 2.35)), p1 + V((0, 0, 2.35))], 3.0, 0.08, 'roof', bend=0.01)
        n = max(1, int(d.length / 7))
        for i in range(1, n + 1):
            q = p0 + d * (i / (n + 0.4))
            if q.z > 1.5:
                for s in (-1, 1):
                    beam((q.x + side.x * s * 1.2, q.y + side.y * s * 1.2, 0), (q.x + side.x * s * 1.2, q.y + side.y * s * 1.2, q.z), 0.22, 'struct')


# ================================================================ boiler house and coal handling
BELTS = [('BC-01', (-22, 0, 0.6), (-14, 0, 6)), ('BC-02', (-6, 0, 3), (6, 0, 14)), ('BC-03', (10, 0, 14), (21, 0, 25)),
         ('BC-04', (22.5, -7, 25.5), (22.5, 7, 25.5)), ('BC-05', (25.5, 7, 25.5), (25.5, -7, 25.5))]
IDF = [('ID-01', -4.5), ('ID-02', 4.5)]
BFPS = [('BFP-01', 26), ('BFP-02', 31), ('BFP-03', 36)]


def boiler():
    ground(-46, -22, 82, 24, 'gravel')
    ground(-12, -22, 82, 24, 'paving', z=0.01, t=0.05)
    road((-46, -17), (-20, -17), w=6)
    with ctx(unit='coal', asset=None):
        frustum((-32, 0, 0), (19, 10), (7, 1.6), 4.5, 'insul')
        emit(g_icosphere((-29, 0.5, 3.6), 2.4, 1, 0.5), 'insul')
        box((-32, 0, 0), (21, 12, 0.08), 'concrete2', bevel=0)
        for k in range(3):
            box((-41.5 + k * 1.0, -6.2, 0), (0.3, 0.3, 3), 'concrete', bevel=0)
    with ctx(asset='BC-01', unit='coal'):
        frustum((-22.5, 0, 0.0), (2.4, 2.4), (3.4, 3.4), 1.6, 'steel')      # ground hopper at the belt tail
    # crusher house
    tower(-14, -5, -6, 5, 9, [4.5], 'crush', clad_from=4.7)
    with ctx(asset='CR-01', unit='crush'):
        box((-10, -2, 0.06), (3, 2.6, 1.0), 'concrete', bevel=0.03)
        box((-10, -2, 1.06), (2.6, 2.4, 1.6), 'gearbox', bevel=0.08)
        lathe((-11.3, -2, 1.9), [(0.95, 0), (0.95, 2.6)], 'steel', ax=(1, 0, 0), seg=20, cap0=True, cap1=True)
        frustum((-10, -2, 2.66), (1.6, 1.4), (2.6, 2.2), 1.2, 'steel')
        motor((-7.8, -3.6, 1.3), (1, 0, 0), 1.4, 0.55, 'blue')
        cyl((-8.2, -3.6, 1.3), (-8.7, -2.4, 1.9), 0.08, 'dark', seg=6)
    with ctx(asset='HM-01', unit='crush'):
        box((-10, 2.4, 0.06), (2.6, 2.2, 0.8), 'concrete', bevel=0.03)
        lathe((-11.1, 2.4, 1.7), [(0.85, 0), (0.85, 2.2)], 'orange', ax=(1, 0, 0), seg=20, cap0=True, cap1=True)
        frustum((-10, 2.4, 2.5), (1.2, 1.2), (2.0, 1.8), 1.0, 'steel')
        motor((-8.4, 3.6, 1.0), (1, 0, 0), 1.2, 0.45, 'blue')
    # junction tower, bunker bay with three bunkers
    tower(5, -3, 11, 3, 16, [5.3, 10.6], 'BC-02', clad_from=10.8)
    tower(20, -9, 28, 9, 28, [7, 13, 24.5], 'bunker', clad_from=24.7)
    with ctx(unit='bunker', asset=None):
        for y in (-5, 0, 5):
            frustum((24, y, 13), (1.0, 1.0), (4.2, 4.2), 4, 'steel')
            box((24, y, 17), (4.2, 4.2, 7), 'steel', bevel=0.05)
            for k in range(3):
                box((24, y, 18 + k * 2), (4.3, 4.3, 0.12), 'struct', bevel=0)
    for i, (a, p0, p1) in enumerate(BELTS):
        if i < 3:
            gallery(a, p0, p1, a)
            drive((p1[0] + 0.6, p1[1] - 1.8, p1[2] + 0.4), a)
        else:
            with ctx(asset=a, unit=a):
                conveyor(V(p0) + V((0, 0, 0.6)), V(p1) + V((0, 0, 0.6)), w=1.0, legs=False)
                handrail((p0[0] - 1.0, p0[1]), (p1[0] - 1.0, p1[1]), p0[2])
            drive((p1[0], p1[1] - 1.0 if p1[1] < 0 else p1[1] + 1.0, p1[2] + 0.3), a, axis='x')
            with ctx(asset=a, unit=a):
                for k in range(3):
                    y = -5 + 5 * k
                    box((p0[0], y, p0[2] + 0.1), (0.7, 0.6, 0.4), 'steel', bevel=0.02)    # plough / tripper
    # limestone: screw feeder and bucket elevator
    with ctx(asset='SC-01', unit='lime'):
        frustum((-3, 10, 1.2), (1.2, 1.2), (3, 3), 1.6, 'cream')
        box((-3, 10, 0), (2.4, 2.4, 1.2), 'struct', bevel=0.02)
        lathe((-1.4, 10, 1.0), [(0.4, 0), (0.4, 4.0)], 'steel', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
        motor((-2.0, 11.7, 1.0), (1, 0, 0), 0.8, 0.3, 'blue')
    with ctx(asset='BE-01', unit='lime'):
        box((3.6, 10, 0), (1.6, 1.1, 16.4), 'yellow', bevel=0.04)
        box((3.6, 10, 16.4), (1.9, 1.4, 1.2), 'yellow', bevel=0.06)
        ladder(3.6, 10.8, 0, 16, face=(0, 1))
        pipe([(3.6, 9.2, 16.6), (6.6, 3.2, 14.6)], 0.25, 'steel', seg=10, flow='coal')
    drive((3.6, 10.9, 17.0), 'BE-01')
    # boiler: casing (cover) on a steel structure, furnace, back pass, drum on top
    tower(30, -9, 48, 9, 30, [7.5, 16, 24], 'boiler', opening=(30.2, -6.4, 47.8, 6.4))
    with ctx(unit='boiler', asset=None):
        with ctx(heat='casing'):
            for (c, s, n) in (((36, -6, 0), (11, 0.3, 26), (0, -1, 0)), ((36, 6, 0), (11, 0.3, 26), (0, 1, 0)), ((30.5, 0, 0), (0.3, 12, 26), (-1, 0, 0))):
                with cover(n):
                    box(c, s, 'alu', bevel=0.05)
                    for k in range(6):
                        zz = 3 + k * 4
                        box((c[0], c[1], zz), (s[0] + 0.12, s[1] + 0.12, 0.25), 'steel', bevel=0)
            with cover((0, 0, 1)):
                box((36, 0, 26), (11.4, 12.4, 0.4), 'alu', bevel=0.05)
        box((41.5, 0, 0), (0.3, 12, 26), 'alu', bevel=0.05)
        with ctx(cut='inner', heat='fur'):
            for k in range(16):
                y = -5.6 + k * 0.75
                cyl((31.0, y, 1.5), (31.0, y, 25), 0.12, 'steel', seg=8)
                cyl((41.1, y, 1.5), (41.1, y, 25), 0.12, 'steel', seg=8)
            box((36, 0, 1.0), (10.2, 11.2, 0.4), 'dark', bevel=0)
        with ctx(cut='inner', heat='flame'):
            box((36, 0, 1.4), (8, 9, 0.2), 'flame', bevel=0)
        with ctx(heat='bp'):
            with cover((1, 0, 0)):
                box((44.5, 0, 10), (6, 10, 16), 'alu', bevel=0.05)
            with cover((0, -1, 0)):
                box((44.5, -5, 10), (6.2, 0.2, 16), 'alu', bevel=0.02)
        with ctx(cut='inner', heat='bp'):
            for k in range(8):
                hvessel((44.5, 0, 12 + k * 1.5), 5.2, 0.25, 'steel', axis='y', saddle=False)
        hvessel((36, 0, 28), 10, 1.1, 'white', axis='x', floor=26.4)
        for x in (32, 36, 40):
            pipe([(x, 0.6, 28.8), (x, 0.6, 30.6), (x, 4, 30.6)], 0.15, 'steel', seg=8, bend=0.4, flow='steam')
        pipe([(36, 4, 30.6), (36, 8.5, 30.6), (36, 8.5, 20), (14, 8.5, 20)], 0.25, 'pipe_s', seg=12, bend=1.0, flow='steam')
        for y in (-4, 0, 4):
            pipe([(24, y, 13), (24, y, 8), (30.5, y, 8)], 0.25, 'steel', seg=10, bend=0.6, flow='coal')
    # air: FD to the air heater and windbox, PA carries the coal
    with ctx(asset='FD-01', unit='fans', heat='fan'):
        cfan((34, -15, 0), rot=0, s=1.3, mat='blue')
    with ctx(asset='FD-01', unit='fans'):
        duct([(35, -14.3, 3.4), (35, -10, 3.4), (44, -10, 3.4), (44, -5.4, 3.4)], 1.0, 1.0, 'alu', bend=0.8, flow='air')
    with ctx(asset='PA-01', unit='fans', heat='fan'):
        cfan((27, -15, 0), rot=0, s=1.0, mat='teal')
    with ctx(asset='PA-01', unit='fans'):
        pipe([(27.8, -14.6, 2.0), (27.8, -10.5, 2.0), (30.2, -4, 7.6)], 0.35, 'alu', seg=12, bend=0.8, flow='air')
    # flue gas: ESP, two ID fans, stack
    with ctx(unit='esp', asset=None, heat='gas'):
        box((54, 0, 5), (8, 10, 9), 'alu', bevel=0.08)
        for k in range(4):
            box((50.2 + k * 2.6, 0, 5), (0.15, 10.2, 9.1), 'steel', bevel=0)
        for (x, y) in ((52, -2.5), (52, 2.5), (56, -2.5), (56, 2.5)):
            frustum((x, y, 2.2), (0.6, 0.6), (3.6, 4.6), 2.8, 'alu')
        for (x, y) in ((50.5, -4.5), (57.5, -4.5), (50.5, 4.5), (57.5, 4.5)):
            box((x, y, 0), (0.4, 0.4, 5), 'struct', bevel=0)
        box((54, 0, 14), (8.2, 10.2, 1.2), 'steel', bevel=0.05)
        for k in range(6):
            box((51 + k * 1.2, 0, 15.2), (0.4, 9, 0.6), 'gearbox', bevel=0.02)     # rappers
        duct([(47.5, 0, 12), (50, 0, 12)], 3.0, 3.0, 'alu', bend=0.1, flow='gasf')
    for (a, y) in IDF:
        with ctx(asset=a, unit='fans', heat='fan'):
            cfan((62, y, 0), rot=PI / 2 if y > 0 else -PI / 2, s=1.5, mat='navy')
        with ctx(asset=a, unit='fans'):
            duct([(58, y * 0.5, 5), (60, y, 2.6), (60.6, y, 2.6)], 1.2, 1.2, 'alu', bend=0.6, flow='gasf')
            duct([(63.6, y, 3.2), (65, y, 3.2), (66.8, 0, 3.2)], 1.1, 1.3, 'alu', bend=0.6, flow='gasf')
    with ctx(unit='stack', asset=None, heat='stack'):
        chimney((70, 0), 40, 1.6)
    # feed pumps under the deaerator
    with ctx(unit='bfp', asset=None):
        platform(24, 11, 38, 17, 8)
        hvessel((31, 14, 9.7), 10, 1.3, 'white', axis='x', floor=8)
        lathe((34, 14, 11), [(0.8, 0), (0.8, 2.5), (0.0, 2.9)], 'white', seg=20)
        pipe([(37, 14, 0.9), (40, 14, 0.9), (40, 8.5, 18), (40, 6, 20)], 0.2, 'pipe_w', seg=10, bend=0.8, flow='water')
    for (a, x) in BFPS:
        with ctx(asset=a, unit='bfp'):
            pump_h((x - 1.6, 14, 0.06), 0, 1.6, 'fire')
            pipe([(x - 1.8, 14, 0.8), (x - 2.8, 14, 0.8), (x - 2.8, 14, 8.6)], 0.14, 'steel', seg=10, bend=0.4, flow='water')
    for (x, y) in ((-44, 20), (-38, 21), (78, 20)):
        tree((x, y), 1.0, alt=x > 0)


# ================================================================ utilities
CTF = [('CTF-01', 0), ('CTF-02', 4.4), ('CTF-03', 8.8), ('CTF-04', 13.2)]
CWPS = [('CWP-01', 0), ('CWP-02', 4), ('CWP-03', 8), ('CWP-04', 12)]
ACS = [('AC-01', 26), ('AC-02', 31), ('AC-03', 36)]


def util():
    ground(-10, -18, 58, 26, 'paving')
    with ctx(unit='ct', asset=None):
        box((6.6, 16, 0), (18.4, 5.6, 0.6), 'concrete', bevel=0.03)        # cold water basin
    for (a, x) in CTF:
        with ctx(asset=a, unit='ct', heat='ct'):
            ct_cell((x, 16), w=4.2, rate=2.6, name=f'{a}.fan')
    shed(-3, 4, 16, 10, 6, 'cwp', doors=(('w', 7, 3, 3.5),), windows=True)
    for (a, x) in CWPS:
        with ctx(asset=a, unit='cwp'):
            pump_h((x - 0.6, 7, 0.06), PI / 2, 1.4, 'blue')
            pipe([(x - 0.6, 6.2, 1.25), (x - 0.6, 6.2, 3.6)], 0.18, 'pipe_w', seg=10, flow='water')
            pipe([(x - 0.6, 7.9, 0.7), (x - 0.6, 13.4, 0.7)], 0.2, 'pipe_w', seg=10, flow='water')
    with ctx(unit='cwp', asset=None):
        pipe([(14, 6.2, 3.6), (-6, 6.2, 3.6), (-6, -10, 3.6)], 0.3, 'pipe_w', seg=14, bend=1.0, flow='water')
        pipe([(-7, -10, 4.4), (-7, 19, 4.4), (15, 19, 4.4)], 0.3, 'pipe_s', seg=14, bend=1.0, flow='hot')
        for (x, y) in ((-6.5, -4), (-6.5, 2), (-6.5, 12)):
            box((x, y, 0), (1.6, 0.3, 0.3), 'struct', bevel=0)
            for dx in (-0.6, 0.6):
                box((x + dx, y, 0), (0.25, 0.25, 4.6), 'struct', bevel=0)
    # compressors and receiver
    shed(23, 3, 40, 11, 6, 'air', doors=(('s', 31, 3, 3.5),), windows=True)
    for (a, x) in ACS:
        with ctx(asset=a, unit='air', heat='comp'):
            compressor((x, 6.2, 0.06), 0, 1.15)
    with ctx(unit='air', asset=None):
        tank_v((43.5, 7, 0), 1.1, 4.2, 'white', roof='dome', ladder_=False)
        pipe([(26, 7.6, 3.4), (43.5, 7.6, 3.4), (43.5, 7.6, 4.8)], 0.1, 'pipe_a', seg=8, bend=0.4, flow='air')
        for (a, x) in ACS:
            pipe([(x + 1.2, 6.5, 1.8), (x + 1.2, 7.6, 3.4)], 0.07, 'pipe_a', seg=8, bend=0.2)
    # chillers and CHW pumps
    shed(3, -14, 30, -2, 7, 'chw', doors=(('e', -8, 3.5, 4),), windows=True)
    for (a, y) in (('CH-01', -11), ('CH-02', -5)):
        with ctx(asset=a, unit='chw', heat='chw'):
            chiller((10, y, 0.06), s=1.25)
        with ctx(asset=a, unit='chw'):
            pipe([(6.3, y - 0.6, 1.0), (5.2, y - 0.6, 1.0), (5.2, y - 0.6, 5.6), (18, y - 0.6, 5.6), (18, y, 0.8), (19.4, y, 0.8)], 0.18, 'pipe_c', seg=10, bend=0.5, flow='chw')
            box((14, y - 1.5, 0.06), (0.7, 0.4, 1.8), 'panel', bevel=0.02)
    for (a, y) in (('CHWP-01', -11), ('CHWP-02', -5)):
        with ctx(asset=a, unit='chw'):
            pump_h((20.5, y, 0.06), 0, 1.3, 'blue')
            pipe([(20.3, y, 1.4), (20.3, y, 2.2), (26, y, 2.2), (26, -8, 5), (34, -8, 5)], 0.18, 'pipe_c', seg=10, bend=0.5, flow='chw' if a == 'CHWP-01' else None)
    # raw water reservoir and pumps
    with ctx(unit='water', asset=None):
        for (x, y, w, d) in ((40, -12.8, 10, 0.4), (40, -5.2, 10, 0.4), (35.2, -9, 0.4, 8), (44.8, -9, 0.4, 8)):
            box((x, y, 0), (w, d, 1.4), 'concrete', bevel=0.02)
        box((40, -9, 0), (9.4, 7.4, 1.1), 'water', bevel=0)
    with ctx(asset='RWP-01', unit='water'):
        pump_h((47.2, -11, 0.06), 0, 1.2, 'blue')
        pipe([(43.5, -11, 0.58), (46.4, -11, 0.58)], 0.12, 'pipe_w', seg=10, flow='water')
        pipe([(47.0, -11, 1.25), (47.0, -11, 2.2), (52, -11, 2.2)], 0.12, 'pipe_w', seg=10, bend=0.3, flow='water')
    with ctx(asset='FHP-01', unit='water'):
        pump_h((47.2, -6, 0.06), 0, 1.3, 'fire', casing='fire')
        pipe([(43.5, -6, 0.6), (46.3, -6, 0.6)], 0.14, 'fire', seg=10)
        pipe([(47.0, -6, 1.35), (47.0, -6, 2.0), (52, -6, 2.0), (52, 4, 0.7)], 0.15, 'fire', seg=10, bend=0.4)
    tree((-8, 24), 1.0)
    tree((55, 23), 1.1, alt=True)


# ================================================================ process
BLS = [('BL-01', 0), ('BL-02', 4), ('BL-03', 8), ('BL-04', 12)]
MXS = [('MX-01', 22, 'VP-01'), ('MX-02', 30, 'VP-02')]
EXS = [('EX-01', 'GB-EX1', -6), ('EX-02', 'GB-EX2', -11)]


def blower(x, y):
    """Twin-lobe blower: casing, discharge silencer, belt guard and motor along +y."""
    box((x, y, 0.06), (2.6, 2.2, 0.25), 'dark', bevel=0.02)
    box((x, y - 0.3, 0.31), (1.6, 1.2, 1.2), 'navy', bevel=0.1)
    lathe((x, y - 0.3, 1.5), [(0.4, 0), (0.45, 0.15), (0.45, 1.4), (0.3, 1.6), (0.25, 1.9)], 'steel', seg=16)
    box((x + 0.9, y + 0.3, 0.31), (0.25, 1.4, 1.0), 'yellow', bevel=0.04)
    motor((x - 0.1, y + 0.5, 0.75), (0, 1, 0), 1.1, 0.4, 'blue')
    lathe((x - 0.9, y - 0.3, 0.75), [(0.3, 0), (0.3, 1.0)], 'steel', ax=(0, 0, 1), seg=12, cap1=True)


def proc():
    ground(-8, -18, 64, 20, 'paving')
    shed(-3, 4, 15, 11, 5, 'bl', doors=(('s', 6, 3, 3.5),), windows=True)
    for (a, x) in BLS:
        with ctx(asset=a, unit='bl', heat='blower'):
            blower(x, 7.2)
    with ctx(unit='bl', asset=None):
        pipe([(0, 6.9, 3.4), (12, 6.9, 3.4), (18, 6.9, 3.4), (18, 0.4, 6), (32, 0.4, 6)], 0.22, 'alu', seg=12, bend=0.8, flow='air')
    # reactor bay
    with ctx(unit='rx', asset=None):
        platform(18, -4, 34, 4, 3.5, holes=((22, 0, 2.4), (30, 0, 2.4)))
        K.stair((17.0, -3.0, 0), (17.0, 2.6, 3.5))
    for (a, x, vp) in MXS:
        with ctx(asset=a, unit='rx'):
            reactor((x, 0, 3.5), 2.0, 3.6, f'{a}.agit', mat='ss', jacket='steel', liquid='liquor', heat='rx', rate=2.4)
        with ctx(asset=vp, unit='rx'):
            pump_h((x - 1.2, 6, 0.06), 0, 1.2, 'teal', casing='ss')
            pipe([(x + 0.8, 0.6, 9.6), (x + 0.8, 6, 9.6), (x - 1.5, 6, 9.6), (x - 1.5, 6, 1.35)], 0.1, 'ss', seg=8, bend=0.4, flow='gas')
    with ctx(asset='MX-03', unit='rx'):
        lathe((40, 0, 0), [(2.65, 0), (2.65, 0.25)], 'concrete', seg=32, cap1=True)
        lathe((40, 0, 0.25), [(0.0, 0.0), (2.0, 0.1), (2.4, 0.4), (2.4, 4.2), (2.5, 4.25)], 'ss_dull', seg=32)
        box((40, 0, 4.3), (5.4, 0.6, 0.3), 'struct', bevel=0.02)
        box((40, 0, 4.6), (0.8, 0.8, 0.5), 'gearbox', bevel=0.04)
        motor((40, 0, 5.1), (0, 0, 1), 1.0, 0.35, 'blue')
        lathe((40, 0, 0.25), [(0.0, 3.0), (2.36, 3.0)], 'dough', seg=28)
        with ctx(spin='y:1.6', origin=(40, 0, 2), name='MX-03.agit'):
            cyl((40, 0, 0.8), (40, 0, 4.6), 0.07, 'chrome', seg=8)
            for b in range(4):
                th = b * PI / 2
                box((40 + math.cos(th) * 0.8, math.sin(th) * 0.8, 0.8), (1.4, 0.08, 0.3), 'chrome', bevel=0, rotz=th + 0.3)
        pipe([(34, 0, 4.5), (36, 0, 4.5), (37.7, 0, 3.8)], 0.1, 'ss', seg=8, bend=0.4, flow='chem')
        ladder(40, -2.8, 0, 4.2)
    # extrusion: motor, gearbox, barrel with heater bands, hopper, die and pelletiser
    with ctx(unit='ext', asset=None):
        box((9, -8.5, 0), (24, 9, 0.06), 'floor', bevel=0)
    for (ex, gb, y) in EXS:
        with ctx(asset=ex, unit='ext'):
            box((0.5, y, 0.06), (3.2, 1.8, 0.45), 'dark', bevel=0.03)
            motor((-0.8, y, 1.3), (1, 0, 0), 2.4, 0.75, 'blue')
            box((11, y, 0.06), (12.5, 1.3, 0.95), 'machine', bevel=0.05)
            for k in range(8):
                with ctx(heat='barrel'):
                    lathe((5.6 + k * 1.45, y, 1.4), [(0.6, 0), (0.6, 0.9)], 'gearbox', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
            with ctx(heat='barrel'):
                cyl((5.0, y, 1.4), (17.4, y, 1.4), 0.45, 'steel', seg=16)
            lathe((6.2, y, 1.9), [(0.2, 0), (0.8, 0.9), (0.8, 2.0)], 'white', seg=16, cap1=True)
            lathe((17.4, y, 1.4), [(0.55, 0), (0.55, 0.6), (0.3, 0.9)], 'steel', ax=(1, 0, 0), seg=16, cap1=True)
            box((19.4, y, 0.06), (2.8, 1.4, 1.2), 'green', bevel=0.05)
            box((19.4, y - 0.71, 0.6), (0.5, 0.02, 0.35), 'screen', bevel=0)
            cabinet((9, y + 1.3, 0.06), (1.6, 0.5, 1.9), 'panel', face=(0, 1))
        with ctx(asset=gb, unit='ext', heat='gb'):
            box((3.8, y, 0.06), (2.4, 2.0, 2.0), 'gearbox', bevel=0.1)
            for k in range(4):
                box((3.8, y, 0.4 + k * 0.4), (2.5, 2.1, 0.06), 'gearbox', bevel=0)
            cyl((2.4, y, 1.3), (2.6, y, 1.3), 0.3, 'yellow', seg=12)
    # ETP: aeration basin, blowers, clarifier with turning bridge, sludge and treated water pumps
    with ctx(unit='etp', asset=None):
        for (x, y, w, d) in ((36, -14, 14, 0.4), (36, -6, 14, 0.4), (29, -10, 0.4, 8), (43, -10, 0.4, 8)):
            box((x, y, 0), (w, d, 1.7), 'concrete', bevel=0.02)
        box((36, -10, 0), (13.6, 7.6, 1.35), 'water', bevel=0)
        for k in range(12):
            emit(g_icosphere((30.5 + (k * 37 % 12), -13 + (k * 13 % 6), 1.38), 0.35, 1, 0.25), 'white')
        lathe((50, -10, 0), [(4.2, 0), (4.2, 2.4), (4.0, 2.4), (4.0, 0.3)], 'concrete', seg=40)
        lathe((50, -10, 0), [(0.0, 2.0), (4.0, 2.0)], 'water', seg=40)
        lathe((50, -10, 0), [(0.6, 0), (0.6, 2.8)], 'concrete', seg=16, cap1=True)
        with ctx(spin='y:0.25', origin=(50, -10, 2.6), name='clarifier.bridge'):
            box((52, -10, 2.6), (4.4, 0.6, 0.3), 'struct', bevel=0.02)
            handrail((50, -9.75), (54.1, -9.75), 2.9, mat='yellow')
            box((53.9, -10, 2.2), (0.3, 0.5, 0.6), 'gearbox', bevel=0.02)
            beam((52, -10, 2.4), (52, -10, 0.6), 0.08, 'struct')
    for (a, x) in (('AB-01', 26), ('AB-02', 28.5)):
        with ctx(asset=a, unit='etp', heat='blower'):
            box((x, -15, 0.06), (2, 1.4, 1.2), 'navy', bevel=0.08)
            motor((x, -13.9, 0.7), (0, 1, 0), 0.8, 0.33, 'blue')
        with ctx(asset=a, unit='etp'):
            pipe([(x, -15, 1.26), (x, -15, 2.4), (30.5, -15, 2.4), (30.5, -11, 1.8)], 0.1, 'alu', seg=8, bend=0.4, flow='air')
    with ctx(asset='SP-01', unit='etp'):
        pump_h((44.5, -15.5, 0.06), 0, 1.1, 'teal')
        pipe([(48, -13.4, 0.55), (45.6, -15.5, 0.55)], 0.1, 'dark', seg=8, bend=0.4)
    with ctx(asset='TP-01', unit='etp'):
        pump_h((54.5, -15.5, 0.06), 0, 1.2, 'blue')
        pipe([(53.8, -13.7, 2.0), (53.8, -15.5, 2.0), (54.2, -15.5, 1.25)], 0.1, 'pipe_w', seg=8, bend=0.4, flow='water')
    with ctx(unit='etp', asset=None):
        pipe([(43.2, -10, 1.3), (45.8, -10, 1.3)], 0.14, 'pipe_w', seg=10, flow='water')
    tree((-6, 18), 1.0)
    tree((60, 16), 1.1, alt=True)


AREAS = {'boiler': boiler, 'util': util, 'proc': proc}
VIEWS = {
    'boiler': {'overview': ((-40, -95, 75), (20, 0, 8), 30), 'boiler': ((14, -40, 30), (40, 0, 12), 30)},
    'util': {'overview': ((-30, -55, 45), (18, 3, 2), 30), 'chw': ((0, -30, 16), (14, -8, 2), 30)},
    'proc': {'overview': ((-30, -55, 45), (24, -2, 2), 30), 'rx': ((14, -20, 16), (28, 0, 4), 30)},
}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = args[args.index('--area') + 1] if '--area' in args else 'boiler'
    K.run(AREAS[area], VIEWS[area], f'pdm-{area}.glb')
