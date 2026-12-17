"""Car plant (automobile demo): the whole plant as one 3D twin model, built with Blender (bpy).

    python web/scripts/blender/automobile.py --out web/public/models/automobile.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (automobile-twin.jsx, demos/automobile.js): the tandem press line
PR-01, the body shop with robot cells BW-R12 and BW-R27, the gap and flush station BW-GF and the white body store
BUF-WBS, the paint shop (booth PT-BOOTH, oven PT-OVEN, defect tunnel PT-INSP, painted body store BUF-PBS), the trim,
chassis and final lines ASM-TRIM, ASM-CHS, ASM-FIN with nutrunner TQ-07, the end-of-line test EOL-01 and the incomer
GRID-01. Cutaway opens the shops, the paint booth and oven (paint robots, bodies on the conveyor) and the EOL booth.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, g_box  # noqa: E402
from shop_parts import (PI, pad, shed, aisle, cover, enclosure, obox, motor, stack_light, cabinet, conveyor, camera,  # noqa: E402
                        arch, fence, pallet, press, coil_line, robot6, transformer, switchboard, run)

PAINTS = ['car_red', 'car_blue', 'car_white', 'car_grey', 'car_black']
LOWER = [(-2.25, 0.32), (2.2, 0.32), (2.28, 0.55), (2.2, 0.78), (1.05, 0.9), (-1.9, 0.98), (-2.28, 0.9)]
UPPER = [(1.05, 0.9), (0.35, 1.38), (-1.25, 1.42), (-1.95, 0.98)]


def g_side(prof, w):
    """Prism from a side profile in the xz plane, extruded across y by w (centred)."""
    n = len(prof)
    verts = [V((x, -w / 2, z)) for x, z in prof] + [V((x, w / 2, z)) for x, z in prof]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((j, i, n + i, n + j))
    return verts, faces, None


def car(at, mat, finished=True, rot=0.0):
    """Car body (body in white, painted body or finished car) at at, heading along +x."""
    with xf(at, rot):
        emit(g_side(LOWER, 1.78), mat)
        emit(g_side(UPPER, 1.6), 'glass' if finished else mat)
        if finished:
            emit(g_side([(0.3, 1.36), (-1.2, 1.4), (-1.25, 1.43), (0.32, 1.39)], 1.5), mat)
            for dx in (-1.38, 1.36):
                for sy in (-1, 1):
                    lathe((dx, sy * 0.72, 0.32), [(0.0, 0), (0.31, 0), (0.33, 0.04), (0.33, 0.18), (0.31, 0.22), (0.0, 0.22)], 'tyre', ax=(0, sy, 0), seg=14)
                    lathe((dx, sy * 0.95, 0.32), [(0.18, 0), (0.0, 0.0)], 'alu', ax=(0, sy, 0), seg=10)
            for sy in (-1, 1):
                box((2.2, sy * 0.62, 0.62), (0.1, 0.32, 0.12), 'white', bevel=0.02)
        else:
            for dx in (-1.38, 1.36):
                for sy in (-1, 1):
                    lathe((dx, sy * 0.86, 0.32), [(0.0, 0), (0.36, 0), (0.0, 0.0)], 'dark', ax=(0, sy, 0), seg=10)


def skid_line(x0, x1, y, z=0.8, w=2.4, unit=None, a=None, flow='product'):
    """Floor skid conveyor: two roller rails on a frame along x."""
    with ctx(unit=unit, asset=a):
        lo, hi = min(x0, x1), max(x0, x1)
        box(((lo + hi) / 2, y, 0), (hi - lo, w, 0.3), 'struct', bevel=0.02)
        for s in (-1, 1):
            emit(g_box(((lo + hi) / 2, y + s * 0.45, 0.3), (hi - lo, 0.2, 0.12), 0), 'steel', flow=flow)
        for k in range(int((hi - lo) / 6) + 1):
            box((lo + 0.5 + k * 6, y + w / 2 + 0.25, 0), (0.3, 0.3, 0.6), 'blue', bevel=0.02)


def rack(x0, y, nx, nz, bodies, unit, a, mats=None, finished=False):
    """High-bay body store rack along x at y with bodies on its levels."""
    with ctx(unit=unit, asset=a):
        for i in range(nx + 1):
            for s in (-1, 1):
                box((x0 + i * 4.6, y + s * 1.1, 0), (0.18, 0.18, nz * 3.0 + 0.4), 'struct', bevel=0)
        for j in range(nz + 1):
            for s in (-1, 1):
                obox((x0, y + s * 1.1, 0.25 + j * 3.0), (x0 + nx * 4.6, y + s * 1.1, 0.25 + j * 3.0), 0.12, 0.2, 'orange')
        k = 0
        for i in range(nx):
            for j in range(nz):
                if bodies and (i + j) % 4 != 3:
                    car((x0 + 2.3 + i * 4.6, y, 0.35 + j * 3.0 - 0.32 + 0.1), mats[k % len(mats)] if mats else 'biw', finished)
                    k += 1


def area():
    pad(-110, -40, 94, 40)
    # ---------------- press shop: tandem line of four presses
    shed(-106, -32, -72, -12, 14, 'press', doors=(('e', -22, 5, 6),), crane=True)
    with ctx(asset='PR-01', unit='press'):
        for k in range(4):
            with xf((-100 + k * 7, -22, 0)):
                press(h=9.0 if k == 0 else 7.6, w=3.8, d=3.0, accent='blue', heat='die', spin_name=f'PR-01.fly{k}')
            if k < 3:
                robot6((-96.5 + k * 7, -22, 0), 0, 0.9, (0.0, 0.4, -0.7, 0.3), 'robot', 'gripper')
        conveyor((-76, -22, 1.2), (-64, -22, 1.2), w=1.6)
        for k in range(3):
            box((-80 + k * 3, -28, 0), (2.4, 1.8, 0.2), 'steel', bevel=0.02)
            for j in range(3 + k):
                box((-80 + k * 3, -28, 0.2 + j * 0.12), (2.0, 1.4, 0.05), 'biw', bevel=0)
        with xf((-104.6, -27.5, 0)):
            coil_line(0, 4.0, 1.2)
    # ---------------- body shop
    shed(-66, -32, 2, -12, 11, 'biw', doors=(('s', -60, 4, 4.5),))
    skid_line(-62, 8, -22, unit='biw')
    for x in (-56, -48, -8, 2):
        with ctx(unit='biw'):
            car((x, -22, 0.42), 'biw', False)
    for a, x in (('BW-R12', -40), ('BW-R27', -26)):
        with ctx(asset=a, unit=a):
            fence([(x - 4.2, -26.4), (x + 4.2, -26.4), (x + 4.2, -17.6), (x - 4.2, -17.6), (x - 4.2, -26.4)], 2.2)
            car((x, -22, 0.42), 'biw', False)
            for (dx, dy, wa) in ((-2.3, -3.0, 1.2), (2.3, -3.0, 1.9), (-2.3, 3.0, -1.2), (2.3, 3.0, -1.9)):
                box((x + dx, -22 + dy, 0), (0.9, 0.9, 0.5), 'dark', bevel=0.02)
                robot6((x + dx, -22 + dy, 0.5), wa, 1.05, (0.0, 0.45, -0.85, 0.55), 'robot', 'gun', base=False)
            cabinet((x, -29.0, 0), (3.0, 0.8, 2.0), 'machine')
            box((x + 3.4, -16.8, 0), (1.0, 1.0, 1.6), 'yellow', bevel=0.03)          # tip dresser and weld timer
            stack_light((x + 4.2, -17.6, 2.2), 0.6)
    with ctx(asset='BW-GF', unit='BW-GF'):
        for dy in (-3.6, 3.6):
            box((-14, -22 + dy, 0), (0.4, 0.4, 4.2), 'navy', bevel=0.02)
        obox((-14, -26, 4.2), (-14, -18, 4.2), 0.4, 0.4, 'navy')
        for (cy, ly) in ((-25.2, -22.9), (-18.8, -21.1)):
            camera((-14, cy, 3.8), (-14, ly, 1.2), arm=False)
            camera((-14.6, cy, 1.6), (-14.6, ly, 1.0), arm=False)
        lathe((-14, -22, 3.9), [(0.4, 0), (0.6, 0.06), (0.4, 0.12)], 'lens', seg=16)
        car((-14, -22, 0.42), 'biw', False)
        cabinet((-11.5, -28.5, 0), (1.0, 0.6, 2.0), 'machine')
    rack(-8, -30.6, 3, 3, True, 'BUF-WBS', 'BUF-WBS', ['biw'])
    # ---------------- paint shop
    shed(10, -32, 66, -12, 12, 'paint', doors=(('s', 64, 4, 5),))
    skid_line(10, 74, -22, unit='paint')
    with ctx(asset='PT-BOOTH', unit='PT-BOOTH'):
        with ctx(heat='booth'):
            enclosure((24, -22, 0), (22, 6, 5), 'white', glass=('s', 18, 2.0, 1.4), band='blue')
        box((24, -22, 5.05), (22, 6, 1.6), 'machine2', bevel=0.05)                    # plenum
        for k in range(4):
            duct([(16 + k * 5, -19.5, 6.6), (16 + k * 5, -19.5, 8.5)], 0.9, 0.9, 'alu')
        with ctx(cut='inner'):
            for k, x in enumerate((19, 27)):
                car((x, -22, 0.42), PAINTS[k] if k else 'primer', False)
            for (x, sy) in ((17, -1), (21, 1), (25, -1), (29, 1)):
                box((x, -22 + sy * 2.4, 0), (0.7, 0.7, 1.0), 'dark', bevel=0.02)
                robot6((x, -22 + sy * 2.4, 1.0), -sy * PI / 2, 0.85, (0.0, 0.5, -0.6, 0.9), 'white', 'nozzle', base=False)
    with ctx(asset='PT-OVEN', unit='PT-OVEN'):
        with ctx(heat='oven'):
            enclosure((46, -22, 0), (16, 5.4, 4.2), 'machine', band='red')
        with ctx(cut='inner', heat='oven'):
            for k in range(3):
                car((40 + k * 5.5, -22, 0.42), PAINTS[k + 1], False)
            for k in range(6):
                obox((39 + k * 2.6, -24.4, 3.6), (39 + k * 2.6, -19.6, 3.6), 0.25, 0.25, 'hot')
        for k in range(3):
            duct([(41 + k * 5, -22, 4.2), (41 + k * 5, -22, 6.0), (41 + k * 5, -26.5, 6.0)], 0.8, 0.8, 'alu')
            box((41 + k * 5, -27.5, 0), (2.0, 1.6, 6.5), 'machine2', bevel=0.04)       # burner boxes
        cyl((46, -27.5, 6.5), (46, -27.5, 13.5), 0.45, 'steel', seg=12)
    with ctx(asset='PT-INSP', unit='PT-INSP'):
        for x in (57.5, 59, 60.5):
            for dy in (-3.4, 3.4):
                box((x, -22 + dy, 0), (0.2, 0.2, 4.0), 'struct', bevel=0)
            obox((x, -25.4, 4.0), (x, -18.6, 4.0), 0.2, 0.25, 'struct')
            for dy in (-3.1, 3.1):
                box((x, -22 + dy, 0.6), (0.14, 0.1, 3.2), 'white', bevel=0)
            box((x, -22, 3.75), (0.14, 6.4, 0.1), 'white', bevel=0)
        camera((59, -25.0, 2.0), (59, -22, 1.2), arm=False)
        camera((59, -19.0, 2.0), (59, -22, 1.2), arm=False)
        camera((59, -22, 3.5), (59.01, -22, 1.2), arm=False)
        car((59, -22, 0.42), 'car_red', False)
        cabinet((62, -27.0, 0), (1.0, 0.6, 2.0), 'machine')
    rack(66, -30.6, 2, 3, True, 'BUF-PBS', 'BUF-PBS', PAINTS)
    with ctx(unit='paint'):
        for x in (13, 34, 64):
            car((x, -22, 0.42), PAINTS[x % 5] if x > 40 else 'biw', False)
    # ---------------- transfer and the assembly hall
    with ctx(unit='asm'):
        box((74, 0, 0), (2.4, 44, 0.3), 'struct', bevel=0.02)
        for s in (-1, 1):
            emit(g_box((74 + s * 0.45, 0, 0.3), (0.2, 44, 0.12), 0), 'steel', flow='product')
        for y in (-6, 6):
            car((74, y, 0.42), PAINTS[(y > 0) + 2], False, PI / 2)
    shed(-86, 12, 80, 32, 10, 'asm', doors=(('w', 22, 5, 5),))
    for a, x0, x1, k0 in (('ASM-TRIM', 40, 74, 0), ('ASM-CHS', 0, 40, 1), ('ASM-FIN', -40, 0, 2)):
        with ctx(asset=a, unit=a):
            box(((x0 + x1) / 2, 22, 0), (x1 - x0, 3.2, 0.5), 'struct', bevel=0.02)
            emit(g_box(((x0 + x1) / 2, 22, 0.5), (x1 - x0, 2.2, 0.04), 0), 'belt', flow='product')
            n = 0
            for x in range(int(x1) - 4, int(x0), -6):
                fin = a != 'ASM-TRIM'
                car((x, 22, 0.25 + (0.8 if a == 'ASM-CHS' else 0)), PAINTS[(n + k0) % 5], fin if a == 'ASM-FIN' else False, PI)
                n += 1
            for x in range(int(x0) + 4, int(x1), 8):
                for s in (-1, 1):
                    box((x, 22 + s * 2.6, 0), (1.6, 0.6, 1.2), 'yellow', bevel=0.03)        # parts racks
                    box((x, 22 + s * 2.6, 1.2), (1.5, 0.5, 0.25), 'carton', bevel=0.01)
            for x in range(int(x0) + 2, int(x1), 12):
                obox((x, 19.2, 4.4), (x, 24.8, 4.4), 0.25, 0.25, 'struct')
            box((x1 - 2, 25.4, 0), (0.2, 0.2, 3.2), 'struct', bevel=0)
            stack_light((x1 - 2, 25.4, 3.2), 0.6)
    with ctx(asset='ASM-CHS', unit='ASM-CHS'):
        for x in (16, 24):
            box((x, 27.5, 0), (4, 3, 0.9), 'dark', bevel=0.04)                       # powertrain sub-assembly
            box((x, 27.5, 0.9), (1.4, 1.0, 0.8), 'gearbox', bevel=0.05)
        for x in (8, 30):
            obox((x, 19.4, 2.2), (x, 24.6, 2.2), 0.3, 0.3, 'yellow')                  # body hangers / lifts
    with ctx(asset='TQ-07', unit='TQ-07'):
        box((-20, 19.4, 0), (0.15, 0.15, 2.6), 'struct', bevel=0)
        obox((-20, 19.4, 2.6), (-20, 21.0, 2.6), 0.12, 0.12, 'struct')
        cyl((-20, 21.0, 2.55), (-20, 21.0, 1.6), 0.07, 'blue', seg=10)
        cyl((-20, 21.0, 1.6), (-20, 21.0, 1.3), 0.03, 'chrome', seg=8)
        cabinet((-20, 18.4, 0), (1.0, 0.8, 1.6), 'blue')
    with ctx(unit='EOL-01'):
        box((-57, 22, 0), (34, 3.2, 0.5), 'struct', bevel=0.02)
        emit(g_box((-57, 22, 0.5), (34, 2.2, 0.04), 0), 'belt', flow='product')
        for x in (-46, -54, -72):
            car((x, 22, 0.55), PAINTS[int(-x) % 5], True, PI)
    with ctx(asset='EOL-01', unit='EOL-01'):
        enclosure((-64, 22, 0.5), (8, 5, 3.6), 'machine', glass=('s', 6, 1.4, 1.2), band='teal')
        with ctx(cut='inner'):
            for x in (-62.6, -65.4):
                for s in (-1, 1):
                    cyl((x - 0.25, 22 + s * 0.72, 0.62), (x + 0.25, 22 + s * 0.72, 0.62), 0.25, 'steel', seg=12)
            car((-64, 22, 0.62), 'car_blue', True, PI)
        cabinet((-64, 25.4, 0), (2.4, 0.6, 2.0), 'machine', rot=PI)
        for x in (-67.6, -60.4):
            box((x, 19.6, 0.5), (0.1, 0.1, 2.6), 'struct', bevel=0)
    # ---------------- incomer
    with ctx(asset='GRID-01', unit='grid'):
        with xf((-100, 26, 0), 0, 1.5), ctx(heat='xfmr'):
            transformer(1.0)
        with xf((-95.5, 24.6, 0)):
            switchboard(5, 0.8, 0.8, 2.2, 'machine')
        fence([(-104, 22), (-96.8, 22), (-96.8, 30), (-104, 30), (-104, 22)], 2.0, 'struct')
        pipe([(-93.5, 24.0, 0.15), (-86.5, 24.0, 0.15)], 0.15, 'dark', seg=8, flow='power')


VIEWS = {'a': ((-130, -130, 95), (-8, 0, 0), 32), 'b': ((-48, -34, 9), (-38, -22, 1.5), 32), 'c': ((18, -32, 10), (25, -22, 1.5), 32)}

if __name__ == '__main__':
    run(lambda args: area(), VIEWS, 'automobile.glb')

