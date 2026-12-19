"""Biscuit bakery: two 3D twin models built with Blender (bpy), one GLB per area.

    python web/scripts/blender/biscuits.py --area plant --out web/public/models/biscuits-plant.glb --pack [--renders DIR]
    areas: plant, util  ->  biscuits-<area>.glb

Same layout and asset ids as the old procedural twin. Plant: two flour silos and the sifter with its sieve camera,
three horizontal mixers (agitators turn in cutaway), the rotary moulder of line 1 and the sheeters and cutters of
lines 2 and 3, three gas tunnel ovens by zone (zones colour by temperature in thermal; cutaway opens the ovens to show
the band, burners and baking biscuits), the oven-exit cameras, coolers, the cream sandwicher and cream room on line 2,
the packing islands (flow-wrap, checkweigher, X-ray, case packer) and the code reader. Utilities: chiller with its
buffer tank, two compressors and the 22 kV incomer.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ctx, beam, cover, ground, road, tree, handrail, motor, shed, tank_v,  # noqa: E402,F401
                      chiller, transformer, panels, cabinet, compressor, conveyor, person, PI)

ZB = 1.0
LINES = [dict(n=1, y=-11, ov=46, form='MLD-L1', zones=5), dict(n=2, y=0, ov=40, form='SHT-L2', zones=5, sw=True, xr=True),
         dict(n=3, y=11, ov=34, form='SHT-L3', zones=4)]
X0, PX, CWX, CPX, OX = 4, 80, 86, 94, 104
PACK = ['red', 'blue', 'yellow']


def VX(l):
    return X0 + 2 + l['ov'] + 1.5


def CX(l):
    return VX(l) + 3


def camera(p, look_down=True):
    """Small machine-vision camera on a bracket."""
    x, y, z = p
    box((x, y, z), (0.3, 0.22, 0.22), 'dark', bevel=0.03)
    cyl((x, y, z), (x, y, z - 0.12), 0.07, 'glass', seg=10)
    box((x - 0.18, y, z + 0.05), (0.06, 0.06, 0.3), 'steel', bevel=0)


def biscuits(x0, x1, y, z, mat, step=0.7):
    """Rows of biscuits (three across) on a band from x0 to x1."""
    n = int((x1 - x0) / step)
    for i in range(n):
        x = x0 + (i + 0.5) * step
        for dy in (-0.45, 0, 0.45):
            cyl((x, y + dy, z), (x, y + dy, z + 0.05), 0.17, mat, seg=10)


# ----------------------------------------------------------------------------------------------- plant
def dough_room():
    # flour silos outside the west wall on skirts, blow lines to the sifter
    for (a, y) in (('SIL-01', -6), ('SIL-02', 5)):
        with ctx(asset=a, unit='dough'):
            lathe((-30, y, 0), [(0.0, 3.0), (0.4, 3.0), (2.4, 5.4), (2.4, 16), (1.6, 16.8), (0.4, 17.1), (0.0, 17.1)], 'white', seg=32)
            lathe((-30, y, 0), [(2.42, 5.6), (2.42, 5.9)], 'steel', seg=32)
            for (dx, dy) in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
                beam((-30 + dx * 0.9, y + dy * 0.9, 0), (-30 + dx * 0.9, y + dy * 0.9, 5.5), 0.22, 'struct')
            box((-30, y, 0), (5.0, 5.0, 0.2), 'concrete', bevel=0.02)
            cyl((-30, y, 3.0), (-30, y, 1.8), 0.25, 'ss', seg=12)
            box((-30, y, 1.2), (0.8, 0.8, 0.6), 'gearbox', bevel=0.04)  # rotary valve
            K.ladder(-27.6, y, 0.2, 16.8, face=(1, 0))
            handrail((-31.6, y - 1.6), (-28.4, y - 1.6), 17.1)
            pipe([(-30, y, 1.2), (-26, y, 1.2), (-23, y * 0.2, 6.4), (-21, 0, 6.4), (-21, 0, 5.6)], 0.11, 'alu', seg=10, bend=0.8, flow='pellet')
    with ctx(asset='SIV-01', unit='dough'):
        for (dx, dy) in ((-1.2, -1.2), (1.2, -1.2), (-1.2, 1.2), (1.2, 1.2)):
            beam((-21 + dx, dy, 0), (-21 + dx, dy, 3.2), 0.14, 'struct')
        box((-21, 0, 3.2), (2.8, 2.8, 0.15), 'struct', bevel=0)
        lathe((-21, 0, 3.35), [(0.0, 0.0), (0.5, 0.0), (1.1, 0.6), (1.1, 1.6), (0.3, 2.1), (0.0, 2.1)], 'ss', seg=24)
        box((-22.2, 0, 4.0), (0.6, 0.5, 0.6), 'blue', bevel=0.04)  # vibrator motor
        camera((-21, -1.8, 6.0))
        beam((-21.2, -1.8, 6.1), (-21.2, -1.2, 5.4), 0.05, 'steel')
    for l in LINES:
        m, y = f'MIX-0{l["n"]}', l['y']
        with ctx(asset=m, unit='dough'):
            for (dx, dy) in ((-1.6, -1), (1.6, -1), (-1.6, 1), (1.6, 1)):
                beam((-14 + dx, y + dy, 0), (-14 + dx, y + dy, 2.2), 0.16, 'struct')
            box((-14, y, 2.0), (3.8, 2.6, 0.2), 'struct', bevel=0)
            with ctx(heat='dough'):
                with cover(None):
                    cyl((-15.9, y, 3.35), (-12.1, y, 3.35), 1.15, 'ss', seg=28)
                    box((-14, y, 4.35), (3.6, 1.6, 0.25), 'ss_dull', bevel=0.04)  # lid
                lathe((-14, y, 3.35), [(1.17, -1.7), (1.25, -1.7), (1.25, 1.7), (1.17, 1.7)], 'jacket', ax=(1, 0, 0), seg=28)
            with ctx(cut='inner'):
                with ctx(heat='dough'):
                    box((-14, y, 2.3), (3.6, 1.5, 0.7), 'dough', bevel=0.3)
                with ctx(spin='x:1.2', origin=(-14, y, 3.35), name=f'{m}.agitator'):
                    cyl((-15.9, y, 3.35), (-12.1, y, 3.35), 0.08, 'chrome', seg=8)
                    for k in range(4):
                        xx = -15.4 + k * 0.95
                        box((xx, y, 3.35 - 0.9), (0.12, 0.12, 1.8), 'chrome', bevel=0)
                    beam((-15.5, y, 2.45), (-12.5, y, 2.45), 0.1, 'chrome')
                    beam((-15.5, y, 4.25), (-12.5, y, 4.25), 0.1, 'chrome')
            motor((-11.5, y, 3.35), (1, 0, 0), 1.2, 0.38, 'blue', feet=False)
            box((-11.0, y, 2.2), (1.2, 0.9, 0.85), 'gearbox', bevel=0.04)
            pipe([(-21, 0, 6.4), (-17, y, 6.0), (-14, y, 6.0), (-14, y, 4.6)], 0.08, 'alu', seg=8, bend=0.6, flow='pellet')
            cabinet((-14, y + 1.9, 0), (0.8, 0.4, 1.6), face=(0, 1) if y >= 0 else (0, -1))
            conveyor((-12, y, 1.4), (X0 - 2.6, y, ZB + 0.55), w=1.2)


def line(l):
    n, y, f = l['n'], l['y'], l['form']
    o, v, cool = f'OVN-L{n}', f'VIS-L{n}', f'COOL-L{n}'
    u = f'l{n}'
    zone_len = l['ov'] / l['zones']
    # former: rotary moulder (line 1) or sheeter with gauge rolls and rotary cutter (lines 2, 3)
    with ctx(asset=f, unit=u):
        if n == 1:
            box((X0 - 1, y, 0), (3.0, 2.4, 1.5), 'machine', bevel=0.05)
            lathe((X0 - 1, y, 2.2), [(0.4, 0), (1.1, 0.9), (1.1, 1.3)], 'ss', seg=20)  # hopper
            with ctx(spin='z:1.5', origin=(X0 - 1, y, 1.9), name=f'{f}.die'):
                cyl((X0 - 1, y - 1.15, 1.9), (X0 - 1, y + 1.15, 1.9), 0.45, 'chrome', seg=20)
            with ctx(spin='z:-1.5', origin=(X0 - 0.2, y, 1.6), name=f'{f}.rubber'):
                cyl((X0 - 0.2, y - 1.15, 1.6), (X0 - 0.2, y + 1.15, 1.6), 0.3, 'belt', seg=16)
        else:
            box((X0 - 1.2, y, 0), (3.8, 2.4, 1.1), 'machine', bevel=0.05)
            for k, dx in enumerate((-2.4, -1.2, 0.0)):
                with ctx(spin='z:2', origin=(X0 + dx, y, 1.55), name=f'{f}.roll{k}'):
                    cyl((X0 + dx, y - 1.15, 1.55), (X0 + dx, y + 1.15, 1.55), 0.33, 'chrome', seg=16)
                box((X0 + dx, y - 1.25, 1.1), (0.25, 0.12, 0.9), 'machine', bevel=0.02)
                box((X0 + dx, y + 1.25, 1.1), (0.25, 0.12, 0.9), 'machine', bevel=0.02)
            with ctx(spin='z:2', origin=(X0 + 0.9, y, 1.35), name=f'{f}.cutter'):
                cyl((X0 + 0.9, y - 1.15, 1.35), (X0 + 0.9, y + 1.15, 1.35), 0.3, 'orange', seg=16)
        cabinet((X0 - 1, y - 2.0, 0), (1.0, 0.45, 1.7))
    # tunnel oven by zone: housing is a cover (heat by zone); inside, band, burners and baking biscuits
    x_in = X0 + 2
    with ctx(asset=o, unit=u):
        box((x_in - 3.6, y, 0), (3.2, 1.6, ZB), 'struct', bevel=0.02)   # infeed table
        for k in range(l['zones']):
            xa = x_in + k * zone_len
            xc = xa + zone_len / 2
            with ctx(heat=f'z{n}{k}'):
                with cover(None):
                    box((xc, y, 0.35), (zone_len - 0.12, 2.8, 1.75), 'ss_dull', bevel=0.06)
                    box((xc, y - 1.42, 0.7), (zone_len * 0.6, 0.04, 0.8), 'ss', bevel=0)   # inspection door
                with ctx(cut='inner'):
                    for zz in (ZB - 0.4, ZB + 0.6):
                        for j in range(max(2, int(zone_len / 2.4))):
                            xx = xa + 1.0 + j * 2.4
                            cyl((xx, y - 1.25, zz), (xx, y + 1.25, zz), 0.03, 'flame', seg=6)
            for (dx, dy) in ((-zone_len / 2 + 0.3, -1.2), (zone_len / 2 - 0.3, -1.2), (-zone_len / 2 + 0.3, 1.2), (zone_len / 2 - 0.3, 1.2)):
                box((xc + dx, y + dy, 0), (0.2, 0.2, 0.35), 'struct', bevel=0)
            box((xc, y - 1.75, 0.35), (1.0, 0.6, 1.3), 'blue', bevel=0.04)          # burner box and blower
            motor((xc + 0.3, y - 2.05, 1.0), (1, 0, 0), 0.5, 0.18, 'blue', feet=False)
            cyl((xc, y + 0.6, 2.1), (xc, y + 0.6, 8.6), 0.22, 'steel', seg=10)       # zone flue
            lathe((xc, y + 0.6, 8.6), [(0.4, 0), (0.4, 0.15)], 'steel', seg=10, cap1=True)
        pipe([(x_in, y - 2.3, 0.4), (x_in + l['ov'], y - 2.3, 0.4)], 0.07, 'pipe_g', seg=8, flow='gasf')
        # band through the oven (always shown, the housing hides in cutaway)
        box((x_in + l['ov'] / 2, y, ZB - 0.04), (l['ov'] + 3.4, 1.7, 0.04), 'dark', bevel=0)
        with ctx(cut='inner'):
            biscuits(x_in + 0.2, x_in + l['ov'] * 0.35, y, ZB, 'dough')
            biscuits(x_in + l['ov'] * 0.35, x_in + l['ov'] - 0.2, y, ZB, 'food')
    biscuits(x_in - 4.6, x_in - 0.4, y, ZB + 0.01, 'dough')
    # oven exit camera and NIR
    with ctx(asset=v, unit=u):
        box((VX(l) - 0.9, y - 1.3, 0), (0.15, 0.15, 2.5), 'struct', bevel=0)
        box((VX(l) - 0.9, y + 1.3, 0), (0.15, 0.15, 2.5), 'struct', bevel=0)
        box((VX(l) - 0.9, y, 2.4), (0.3, 2.75, 0.4), 'machine', bevel=0.03)
        camera((VX(l) - 0.9, y - 0.4, 2.25))
        box((VX(l) - 0.9, y + 0.5, 2.05), (0.3, 0.3, 0.3), 'teal', bevel=0.03)   # NIR head
        cabinet((VX(l) - 0.9, y - 2.0, 0), (0.8, 0.4, 1.4))
    # cooler: open conveyor with fans over it
    with ctx(asset=cool, unit=u):
        conveyor((x_in + l['ov'] + 0.2, y, ZB), (CX(l) + 13, y, ZB), w=1.7)
        biscuits(x_in + l['ov'] + 0.4, CX(l) + 12.6, y, ZB + 0.01, 'food')
        for k in range(3):
            xc = CX(l) + 2.5 + k * 4
            box((xc, y, 2.6), (1.6, 2.0, 0.35), 'alu', bevel=0.03)
            for s in (-1, 1):
                beam((xc - 0.7, y + s * 0.95, ZB), (xc - 0.7, y + s * 0.95, 2.6), 0.06, 'steel')
            K.fan_wheel((xc, y, 2.55), 0.6, ax='z', blades=6, mat='dark', name=f'{cool}.fan{k}', rate=4.0)
    # cream sandwicher on line 2
    if l.get('sw'):
        with ctx(asset='SW-L2', unit=u):
            xs = CX(l) + 17
            box((xs, y, 0), (5.0, 2.6, 1.9), 'machine', bevel=0.05)
            lathe((xs - 1, y + 1.8, 1.9), [(0.0, 0), (0.5, 0), (0.5, 1.2), (0.2, 1.45), (0.0, 1.45)], 'white', seg=20)   # cream hopper
            box((xs + 1.0, y, 1.9), (2.4, 2.0, 0.6), 'glassc', bevel=0.02)
            pipe([(xs - 1, y + 1.8, 3.3), (xs - 1, y + 4.0, 3.3), (xs - 1, y + 4.4, 2.0)], 0.06, 'ss', seg=8, bend=0.3)
    # conveyor to the packing island
    with ctx(asset=None, unit='pack'):
        conveyor((CX(l) + 13 + (5.5 if l.get('sw') else 0), y, ZB), (PX - 2.2, y, ZB), w=1.2)
    # packing island: flow-wrap with film reel, checkweigher, X-ray (line 2), case packer
    pk, cw, cp = f'PK-L{n}', f'CW-L{n}', f'CP-L{n}'
    with ctx(asset=pk, unit='pack'):
        box((PX, y, 0), (4.4, 1.8, 1.4), 'machine', bevel=0.05)
        box((PX + 0.6, y, 1.4), (2.2, 1.4, 0.5), 'glassc', bevel=0.02)
        with ctx(spin='z:1.0', origin=(PX - 1.3, y, 2.1), name=f'{pk}.reel'):
            cyl((PX - 1.3, y - 0.45, 2.1), (PX - 1.3, y + 0.45, 2.1), 0.5, PACK[n - 1], seg=20)
        cabinet((PX + 1.6, y - 1.3, 0), (0.7, 0.4, 1.6))
        conveyor((PX + 2.3, y, ZB), (CPX - 1.8, y, ZB), w=0.7)
        for k in range(6):
            box((PX + 3.0 + k * 1.1, y, ZB + 0.01), (0.55, 0.32, 0.12), PACK[n - 1], bevel=0.02)
    with ctx(asset=cw, unit='pack'):
        box((CWX, y, 0), (1.6, 1.4, 0.95), 'white', bevel=0.04)
        box((CWX + 0.9, y - 0.8, 0.95), (0.5, 0.1, 0.5), 'screen', bevel=0)
        box((CWX + 1.5, y + 0.4, 0.6), (0.7, 0.6, 0.4), 'blue', bevel=0.02)   # reject bin
    if l.get('xr'):
        with ctx(asset='XR-L2', unit='pack'):
            box((CWX - 3, y, 0.2), (1.8, 1.9, 1.6), 'yellow', bevel=0.06)
            box((CWX - 3, y - 0.96, 0.8), (1.1, 0.02, 0.5), 'dark', bevel=0)
    with ctx(asset=cp, unit='pack'):
        box((CPX, y, 0), (3.4, 2.6, 0.8), 'machine', bevel=0.04)
        box((CPX, y, 0.8), (3.4, 2.6, 1.6), 'glassc', bevel=0.02)
        box((CPX, y, 2.4), (3.5, 2.7, 0.15), 'machine', bevel=0.02)
        box((CPX - 0.4, y, 0.8), (1.0, 0.8, 0.6), 'carton', bevel=0.02)
        conveyor((CPX + 1.9, y, 0.8), (OX - 1.2, y * 0.25, 0.8), w=0.9)
        for k in range(2):
            t = (k + 1) / 3
            box((CPX + 1.9 + (OX - 3.1 - CPX) * t, y + (y * 0.25 - y) * t, 0.81), (0.7, 0.55, 0.5), 'carton', bevel=0.02)


def plant():
    ground(-36, -20, 114, 20, 'paving')
    road((114, 0), (124, 0), w=7)
    shed(-22, -16, 110, 16, 8, 'bake', doors=(('e', 0, 4, 4.5), ('w', 0, 3, 3.5)), windows=True)
    dough_room()
    for l in LINES:
        line(l)
    # code reader before dispatch
    with ctx(asset='OCR-01', unit='pack'):
        conveyor((OX - 1.2, 0, 0.8), (OX + 5, 0, 0.8), w=1.2)
        for s in (-1, 1):
            beam((OX, s * 1.5, 0), (OX, s * 1.5, 3.0), 0.12, 'struct')
        box((OX, 0, 2.9), (0.3, 3.2, 0.25), 'struct', bevel=0)
        camera((OX, 0, 2.6))
        box((OX + 2.5, 0, 0.81), (0.7, 0.55, 0.5), 'carton', bevel=0.02)
        cabinet((OX + 1.5, -2.0, 0), (0.8, 0.4, 1.6))
    # cream room on line 2 (glass-walled, own chiller coil)
    with ctx(asset='CRM-01', unit='l2'):
        xs = CX(LINES[1]) + 17
        box((xs, 6, 0), (6.2, 3.6, 0.1), 'floor2', bevel=0)
        with cover((0, -1, 0)):
            box((xs, 6 - 1.75, 0.1), (6.2, 0.08, 2.9), 'glassc', bevel=0)
        for (a, b, s) in (((xs - 3.1, 6), (0.08, 3.6), 0), ((xs + 3.1, 6), (0.08, 3.6), 0), ((xs, 7.75), (6.2, 0.08), 0)):
            box((a[0], a[1], 0.1), (b[0], b[1], 2.9), 'pharma', bevel=0)
        box((xs, 6, 3.0), (6.4, 3.8, 0.15), 'pharma', bevel=0)
        tank_v((xs - 1.5, 6.6, 0.1), 0.6, 1.4, 'ss', roof='dome', ladder_=False)
        box((xs + 1.2, 6.6, 0.1), (1.6, 0.9, 1.1), 'ss', bevel=0.04)
        person((xs + 0.2, 5.4, 0.1), 'white')
    # hygiene cameras on columns
    with ctx(asset='HYG-01', unit='pack'):
        for (x, y) in ((0, -15.3), (40, 15.3), (76, -15.3), (100, 15.3)):
            camera((x, y * 0.97, 6.6))
    # people at the lines
    for (x, y) in ((-17, -8), (X0 - 1, -13.6), (PX, 2.4), (CPX, 13.6)):
        person((x, y, 0.06), 'white')
    tree((-36, 14), 1.0)
    tree((-34, -16), 0.9, alt=True)


# ----------------------------------------------------------------------------------------------- utilities
def util():
    ground(-10, -10, 28, 12, 'paving')
    shed(-6, -6, 24, 8, 6, 'room', doors=(('s', 9, 3, 3.5),), windows=True)
    with ctx(asset='CH-01', unit='CH-01'):
        box((0, 0, 0), (10, 8, 0.15), 'concrete', bevel=0.02)
        chiller((-1.5, -2.0, 0.15), s=1.1)
        tank_v((3.0, 2.5, 0.15), 0.8, 2.4, 'white', roof='dome', ladder_=False)
        K.pump_h((-2.0, 2.0, 0.15), 0, 1.0, 'blue')
        K.pump_h((-2.0, 3.6, 0.15), 0, 1.0, 'blue')
        pipe([(1.5, -2.0, 1.2), (3.0, -2.0, 1.2), (3.0, 1.7, 1.2)], 0.12, 'pipe_c', seg=10, bend=0.4, flow='chw')
        pipe([(-0.9, 2.0, 0.7), (1.6, 2.0, 0.7), (2.4, 2.5, 0.9)], 0.1, 'pipe_c', seg=10, bend=0.4, flow='chw')
        pipe([(3.6, 2.5, 2.4), (5.0, 2.5, 4.2), (5.0, 8.5, 4.2)], 0.12, 'pipe_c', seg=10, bend=0.5, flow='chw')
    for (a, y) in (('AC-01', -2.5), ('AC-02', 1.5)):
        with ctx(asset=a, unit='air', heat='comp'):
            compressor((9, y, 0), 0, 1.1, 'machine', 'teal')
    with ctx(asset='AC-01', unit='air'):
        tank_v((12.5, 4.5, 0), 0.6, 2.4, 'white', roof='dome', ladder_=False)
        pipe([(10.5, -2.5, 2.2), (12, -2.5, 2.6), (12, 1.5, 2.6)], 0.07, 'pipe_a', seg=8, bend=0.4, flow='air')
        pipe([(10.5, 1.5, 2.2), (12, 1.5, 2.6), (12.5, 4.0, 2.6), (12.5, 4.0, 2.4)], 0.07, 'pipe_a', seg=8, bend=0.4, flow='air')
        pipe([(12.5, 5.0, 1.6), (14, 5.0, 4.0), (14, 8.5, 4.0)], 0.07, 'pipe_a', seg=8, bend=0.4, flow='air')
    with ctx(asset='MDB-01', unit='MDB-01', heat='xfmr'):
        transformer((20, -3, 0), s=1.2)
    with ctx(asset='MDB-01', unit='MDB-01'):
        panels((17.2, 3.2, 0), 6, w=0.8, d=0.8)
        pipe([(20, -2.2, 2.9), (20, 2.0, 2.9), (19.5, 3.2, 2.3)], 0.12, 'busbar', seg=4, bend=0.3)
    person((7, -4.6, 0.06))
    tree((-9, 10), 0.9)


AREAS = {'plant': plant, 'util': util}
VIEWS = {
    'plant': {'overview': ((-40, -95, 70), (40, 0, 2), 30), 'oven': ((-6, -26, 12), (14, -4, 1), 30),
              'pack': ((72, -24, 14), (90, 0, 1), 30)},
    'util': {'overview': ((-16, -34, 26), (9, 1, 1), 30)},
}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = args[args.index('--area') + 1] if '--area' in args else 'plant'
    K.run(AREAS[area], VIEWS[area], f'biscuits-{area}.glb')
