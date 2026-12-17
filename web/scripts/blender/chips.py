"""Potato chips plant: the 3D twin model built with Blender (bpy).

    python web/scripts/blender/chips.py --out web/public/models/chips.glb --pack [--renders DIR]

Same layout and asset ids as the old procedural twin. Two cold stores feed the intake (hopper, destoner, drum washer,
optical sorter); each line has the abrasive peeler (rollers turn), centrifugal slicer (impeller turns), slice wash,
the continuous fryer (oil pan coloured by oil temperature in thermal; cutaway lifts the hood to show oil, paddles,
submerger and chips), its thermic fluid heater and stack outside, inline NIR, colour camera with air-jet sorter, the
tumble seasoner (drum turns), three VFFS packers and the checkweigher. Nitrogen generator and the incomer stand east.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ctx, beam, cover, ground, road, tree, handrail, motor, shed, tank_v,  # noqa: E402,F401
                      transformer, panels, cabinet, conveyor, person, chimney, PI)

LN = [(1, -7), (2, 7)]
XP, XS, XF, XFL, XN, XV, XSE, XPK = 6, 11, 15, 14, 32, 35, 40, 48


def camera(p):
    x, y, z = p
    box((x, y, z), (0.3, 0.22, 0.22), 'dark', bevel=0.03)
    cyl((x, y, z), (x, y, z - 0.12), 0.07, 'glass', seg=10)


def slices(x0, x1, y, z, mat, step=0.55, w=1.6):
    n = int((x1 - x0) / step)
    for i in range(n):
        for j, dy in enumerate((-w / 3, 0, w / 3)):
            x = x0 + (i + 0.5 + 0.3 * j) * step
            if x < x1:
                cyl((x, y + dy, z), (x, y + dy, z + 0.03), 0.13, mat, seg=8)


def intake():
    for (a, y) in (('STR-01', -9), ('STR-02', 9)):
        with ctx(asset=a, unit='intake'):
            box((-34, y, 0), (16.6, 14.6, 0.25), 'concrete', bevel=0.02)
            with ctx(heat='store'):
                with cover(None):
                    box((-34, y, 0.25), (16, 14, 7.6), 'pharma', bevel=0.08)
                    for k in range(1, 8):
                        box((-42.03, y - 7 + k * 1.75, 0.25), (0.06, 0.06, 7.6), 'wall2', bevel=0)
                with ctx(cut='inner'):
                    for i in range(3):
                        for j in range(3):
                            box((-39 + i * 5, y - 4.5 + j * 4.5, 0.25), (3.6, 3.2, 4.5), 'wood', bevel=0.05)
                            box((-39 + i * 5, y - 4.5 + j * 4.5, 4.75), (3.4, 3.0, 0.15), 'food', bevel=0.05)
            box((-34, y, 7.85), (16.4, 14.4, 0.3), 'roof', bevel=0.02)
            for k in range(3):
                box((-38 + k * 4, y - 7.3 * (1 if y < 0 else -1), 5.6), (2.0, 0.8, 1.2), 'machine', bevel=0.04)   # evaporators
                K.fan_wheel((-38 + k * 4, y - 7.75 * (1 if y < 0 else -1), 6.2), 0.4, ax='y', blades=5, name=f'{a}.fan{k}', rate=4.0)
            box((-25.9, y, 0.25), (0.15, 3.2, 4.0), 'roof', bevel=0)   # door
    with ctx(asset='PIN-01', unit='intake'):
        lathe((-21, 0, 1.2), [(0.0, 0.0), (0.5, 0.0), (2.0, 1.4), (2.0, 2.2)], 'steel', seg=4, phase=PI / 4)   # intake hopper
        for (dx, dy) in ((-1.2, -1.2), (1.2, -1.2), (-1.2, 1.2), (1.2, 1.2)):
            beam((-21 + dx, dy, 0), (-21 + dx, dy, 1.3), 0.15, 'struct')
        conveyor((-26.2, -9, 1.0), (-21.5, -1.2, 3.2), w=1.2)
        conveyor((-26.2, 9, 1.0), (-21.5, 1.2, 3.2), w=1.2)
        box((-18.4, 0, 0), (2.0, 1.6, 1.5), 'green', bevel=0.04)   # destoner
        with ctx(spin='x:0.8', origin=(-14, 0, 1.6), name='PIN-01.washer'):
            cyl((-16.8, 0, 1.6), (-11.2, 0, 1.6), 1.1, 'ss', seg=20)
            for k in range(6):
                th = k * PI / 3
                beam((-16.8, 1.1 * math.cos(th), 1.6 + 1.1 * math.sin(th)), (-11.2, 1.1 * math.cos(th + 0.4), 1.6 + 1.1 * math.sin(th + 0.4)), 0.06, 'steel')
        for x in (-16, -12):
            box((x, 0, 0), (0.8, 2.0, 0.5), 'struct', bevel=0.02)
        box((-8, 0, 0), (2.4, 2.4, 2.8), 'machine', bevel=0.05)   # optical sorter
        box((-8, -1.22, 1.2), (1.6, 0.02, 1.0), 'glassc', bevel=0)
        camera((-8, 0, 3.0))
        cabinet((-8, -2.1, 0), (0.8, 0.4, 1.6))


def line(n, y):
    sg = 1 if y > 0 else -1
    u = f'l{n}'
    with ctx(asset=f'PL-{n}', unit=u):
        conveyor((-6.6, 0, 1.4), (XP - 1.9, y, 2.0), w=0.9)
        box((XP, y, 0), (3.4, 1.8, 1.3), 'machine', bevel=0.05)
        for k in range(5):
            with ctx(spin='x:3', origin=(XP, y - 0.6 + k * 0.3, 1.5), name=f'PL-{n}.roll{k}'):
                cyl((XP - 1.6, y - 0.6 + k * 0.3, 1.5), (XP + 1.6, y - 0.6 + k * 0.3, 1.5), 0.13, 'gravel', seg=10)
        with cover((0, 0, 1)):
            box((XP, y, 1.75), (3.4, 1.8, 0.35), 'ss', bevel=0.12)
        motor((XP + 2.1, y, 1.0), (1, 0, 0), 0.7, 0.25, 'blue')
    with ctx(asset=f'SL-{n}', unit=u):
        box((XS, y, 0), (2.0, 2.0, 1.0), 'blue', bevel=0.04)
        with cover(None):
            lathe((XS, y, 1.0), [(0.9, 0), (0.9, 0.9), (0.3, 1.4), (0.3, 1.9)], 'ss', seg=24, cap0=True)
        with ctx(cut='inner', spin='y:4', origin=(XS, y, 1.3), name=f'SL-{n}.impeller'):
            for k in range(4):
                box((XS, y, 1.1), (1.5, 0.08, 0.5), 'chrome', bevel=0, rotz=k * PI / 4)
        box((XS + 2, y, 0.2), (2.0, 1.4, 1.0), 'ss_dull', bevel=0.04)   # slice wash
        box((XS + 2, y, 1.2), (1.9, 1.3, 0.06), 'waterc', bevel=0)
        conveyor((XS + 3.0, y, 1.4), (XF - 0.1, y, 1.6), w=1.0)
    # continuous fryer
    fr = f'FR-{n}'
    with ctx(asset=fr, unit=u):
        for k in range(5):
            xx = XF + 0.8 + k * (XFL - 1.6) / 4
            for s in (-1, 1):
                beam((xx, y + s * 1.1, 0), (xx, y + s * 1.1, 0.4), 0.18, 'struct')
        with ctx(heat='fry'):
            box((XF + XFL / 2, y, 0.4), (XFL, 2.6, 1.2), 'ss', bevel=0.06)
            with ctx(cut='inner'):
                box((XF + XFL / 2, y, 1.6), (XFL - 0.3, 2.3, 0.02), 'oil', bevel=0)
        with ctx(cut='inner'):
            slices(XF + 0.4, XF + XFL * 0.45, y, 1.63, 'dough')
            slices(XF + XFL * 0.45, XF + XFL - 0.4, y, 1.63, 'food')
            with ctx(spin='z:1.2', origin=(XF + 2.0, y, 1.8), name=f'{fr}.paddles'):
                cyl((XF + 2.0, y - 1.1, 1.8), (XF + 2.0, y + 1.1, 1.8), 0.06, 'chrome', seg=8)
                for k in range(3):
                    th = k * PI / 3
                    beam((XF + 2.0 - 0.45 * math.cos(th), y, 1.8 - 0.45 * math.sin(th)), (XF + 2.0 + 0.45 * math.cos(th), y, 1.8 + 0.45 * math.sin(th)), 0.05, 'chrome')
            for k in range(9):   # submerger conveyor flights
                xx = XF + XFL * 0.32 + k * XFL * 0.075
                beam((xx, y - 1.1, 1.78), (xx, y + 1.1, 1.78), 0.05, 'steel')
            for s_ in (-1, 1):
                beam((XF + XFL * 0.3, y + s_ * 1.1, 1.78), (XF + XFL * 0.95, y + s_ * 1.1, 1.78), 0.07, 'steel')
        with cover((0, 0, 1)):
            box((XF + XFL / 2, y, 1.6), (XFL - 0.6, 2.4, 1.2), 'ss_dull', bevel=0.15)
        for x in (XF + 3, XF + XFL - 3):
            cyl((x, y, 2.8), (x, y, 9.8), 0.35, 'ss', seg=14)
        box((XF + XFL + 0.6, y, 0.4), (1.2, 2.0, 1.4), 'machine', bevel=0.04)   # de-oiler
        # oil heat exchanger beside the pan
        with ctx(heat='tf'):
            cyl((XF + 2, y + sg * 2.4, 1.0), (XF + 7, y + sg * 2.4, 1.0), 0.5, 'steel', seg=16)
        for xx in (XF + 2.5, XF + 6.5):
            box((xx, y + sg * 2.4, 0), (0.3, 0.9, 0.55), 'struct', bevel=0)
        K.pump_h((XF + 8.5, y + sg * 2.6, 0), 0, 0.9, 'orange')
        pipe([(XF + 7, y + sg * 2.4, 1.0), (XF + 8, y + sg * 1.4, 1.2), (XF + 9, y + sg * 1.4, 1.2)], 0.1, 'pipe_s', seg=8, bend=0.4, flow='fryoil')
    # NIR, colour camera with air-jet sorter
    with ctx(asset=f'NIR-{n}', unit=u):
        conveyor((XF + XFL + 1.2, y, 1.4), (XSE - 1.8, y, 1.4), w=1.2)
        slices(XF + XFL + 1.4, XSE - 2.0, y, 1.42, 'food', step=0.7, w=1.0)
        for s in (-1, 1):
            beam((XN, y + s * 0.9, 0), (XN, y + s * 0.9, 2.4), 0.1, 'struct')
        box((XN, y, 2.0), (0.9, 1.9, 0.45), 'machine', bevel=0.03)
        box((XN, y, 1.94), (0.4, 0.4, 0.06), 'teal', bevel=0)
    with ctx(asset=f'VIS-{n}', unit=u):
        box((XV, y, 1.5), (2.2, 2.0, 1.6), 'machine', bevel=0.05)
        box((XV, y - 1.01, 1.8), (1.2, 0.02, 0.8), 'glassc', bevel=0)
        camera((XV, y, 3.3))
        box((XV + 1.4, y + sg * 1.4, 0), (0.9, 0.9, 0.9), 'red', bevel=0.04)   # reject bin
        for s in (-1, 1):
            beam((XV + s * 1.0, y - 0.9, 0), (XV + s * 1.0, y - 0.9, 1.5), 0.1, 'struct')
            beam((XV + s * 1.0, y + 0.9, 0), (XV + s * 1.0, y + 0.9, 1.5), 0.1, 'struct')
    # tumble seasoner and the incline to the packers
    with ctx(asset=f'SEA-{n}', unit=u):
        box((XSE, y, 0), (3.2, 1.6, 1.0), 'dark', bevel=0.04)
        with ctx(spin='x:1.2', origin=(XSE, y, 1.75), name=f'SEA-{n}.drum'):
            lathe((XSE - 1.5, y, 1.75), [(0.6, 0), (0.75, 0.3), (0.75, 2.7), (0.6, 3.0)], 'ss', ax=(1, 0, 0), seg=20)
        lathe((XSE + 0.6, y + sg * 1.2, 2.4), [(0.0, 0), (0.2, 0), (0.6, 0.8), (0.6, 1.8), (0.0, 1.8)], 'white', seg=16)
        conveyor((XSE + 1.8, y, 1.6), (XPK + 7.0, y, 3.8), w=1.0)
    # three VFFS packers on a platform, checkweigher line
    for i, k in enumerate((1, 2, 3)):
        a = f'PK-{n}{k}'
        x = XPK + i * 3.2
        yy = y + sg * 2.2
        with ctx(asset=a, unit='pack'):
            box((x, yy, 0), (1.8, 1.6, 2.6), 'machine', bevel=0.05)
            box((x, yy - 0.81, 0.8), (1.0, 0.02, 1.2), 'glassc', bevel=0)
            lathe((x, yy, 2.6), [(0.15, 0), (0.7, 1.0), (0.7, 1.4)], 'ss', seg=14)   # multihead weigher bowl
            with ctx(spin='z:1.0', origin=(x - 1.1, yy, 1.6), name=f'{a}.reel'):
                cyl((x - 1.1, yy - 0.4, 1.6), (x - 1.1, yy + 0.4, 1.6), 0.45, 'red' if n == 1 else 'green', seg=18)
            pipe([(x, y, 3.7), (x, y + sg * 1.2, 4.2), (x, yy, 4.0)], 0.12, 'ss', seg=8, bend=0.3)
    cw = f'CW-{n}'
    with ctx(asset=cw, unit='pack'):
        conveyor((XPK - 1, y + sg * 4.2, 0.9), (XPK + 10, y + sg * 4.2, 0.9), w=0.8)
        box((XPK + 8.6, y + sg * 4.2, 0), (1.4, 1.2, 1.05), 'white', bevel=0.04)
        for k in range(5):
            box((XPK - 0.2 + k * 2.0, y + sg * 4.2, 0.91), (0.45, 0.25, 0.6), 'red' if n == 1 else 'green', bevel=0.05)
    # thermic fluid heater outside the shed, with its stack
    tf = f'TFH-{n}'
    yt = y + sg * 11
    with ctx(asset=tf, unit='util'):
        box((XF + 6, yt, 0), (7, 4, 0.2), 'concrete', bevel=0.02)
        with ctx(heat='tfh'):
            with cover(None):
                cyl((XF + 3.6, yt, 1.6), (XF + 8.4, yt, 1.6), 1.3, 'red', seg=24)
            with ctx(cut='inner'):
                cyl((XF + 3.8, yt, 1.6), (XF + 7.6, yt, 1.6), 0.7, 'flame', seg=16)
        box((XF + 3.0, yt, 0.2), (1.0, 1.4, 2.2), 'blue', bevel=0.04)   # burner
        for xx in (XF + 4.2, XF + 7.8):
            box((xx, yt, 0.2), (0.4, 2.0, 0.4), 'struct', bevel=0)
        chimney((XF + 9.6, yt), 14, 0.45, 'steel')
        pipe([(XF + 8.8, yt, 2.4), (XF + 9.6, yt, 2.8)], 0.3, 'steel', seg=10)
        pipe([(XF + 6, yt - sg * 1.3, 2.4), (XF + 6, y + sg * 3.6, 3.4), (XF + 4.5, y + sg * 2.4, 3.4), (XF + 4.5, y + sg * 2.4, 1.5)], 0.11, 'pipe_s', seg=8, bend=0.6, flow='oil')


def scene():
    ground(-44, -22, 66, 22, 'paving')
    road((66, 0), (74, 0), w=7)
    intake()
    shed(-4, -14, 58, 14, 9, 'chips', doors=(('w', 0, 3, 3.5), ('e', 0, 4, 4.5)), windows=True)
    for (n, y) in LN:
        line(n, y)
    # nitrogen generator, power
    with ctx(asset='N2-01', unit='util'):
        box((60.5, -2, 0), (4, 7, 0.2), 'concrete', bevel=0.02)
        tank_v((60, -4, 0.2), 0.7, 3.0, 'blue', roof='dome', ladder_=False)
        tank_v((60, -1.6, 0.2), 0.7, 3.0, 'blue', roof='dome', ladder_=False)
        box((60, 1.0, 0.2), (2, 1.4, 1.6), 'machine', bevel=0.04)
        pipe([(60, -2.8, 3.0), (58.6, -2.8, 6.2), (48, 0, 6.2), (48, -7, 6.2), (48, -9.2, 4.4)], 0.06, 'pipe_a', seg=8, bend=0.6, flow='gas')
        pipe([(48, 0, 6.2), (48, 7, 6.2), (48, 9.2, 4.4)], 0.06, 'pipe_a', seg=8, bend=0.6, flow='gas')
    with ctx(asset='PCC-01', unit='util', heat='xfmr'):
        transformer((61, 8, 0), s=1.2)
    with ctx(asset='PCC-01', unit='util'):
        box((61, 12.2, 0), (5, 3, 0.2), 'concrete', bevel=0.02)
        panels((59.6, 12.2, 0.2), 4, w=0.8, d=0.8)
    for (x, y) in ((-24, -6), (8, -3.4), (XPK + 3, 0), (XSE, 3.4)):
        person((x, y, 0.06), 'white')
    tree((-44, 18), 1.0)
    tree((64, -18), 0.9, alt=True)


VIEWS = {'overview': ((-50, -70, 60), (8, 0, 2), 30), 'fryer': ((6, -22, 12), (22, -4, 1), 30)}

if __name__ == '__main__':
    K.run(scene, VIEWS, 'chips.glb')
