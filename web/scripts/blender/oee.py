"""Factory OEE demo: six 3D twin models, one GLB per area, built with Blender (bpy).

    python web/scripts/blender/oee.py --area bottle --out web/public/models/oee-bottle.glb [--pack] [--renders DIR]

Areas (same layouts and asset ids as the old procedural twins in oee-twin.jsx, demos/oee.js):
  bottle  bottle line 1: air conveyor, rinser RIN-01, 40-valve filler FIL-01, capper CAP-01, fill camera VIS-01,
          labeller LAB-01, label camera VIS-02, case packer CPK-01
  cnc     CNC cell: VMCs CNC-01/02, HMC CNC-03, turning centres CNC-04/05, inspection with the CMM
  imm     moulding bay: IMM-01..04 with dryers and mould temperature controllers, part camera VIS-03
  pack    packaging line 1: flow-wrapper PK-01, seal camera VIS-04, checkweigher CWG-01, cartoner CTN-01, robot
          palletiser PAL-01
  ext     pipe extrusion: line 1 (HDPE 110) EXL-01 and line 2 (PVC 75) EXL-02
  util    utilities: compressor AC-01 and receiver, process chiller CH-01, main LT incomer MDB-01
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, g_box, g_lathe  # noqa: E402
from shop_parts import (PI, pad, shed, aisle, cover, enclosure, obox, motor, pump, stack_light, cabinet, conveyor, camera,  # noqa: E402
                        arch, fence, pallet, vmc, imm, robot6, compressor_pkg, receiver, transformer, switchboard, vtank,
                        handrail, run)

ZB = 1.0


# ---------------------------------------------------------------- bottle line
BL = {'rin': (-20.0, 2.2, 'RIN-01'), 'fil': (-12.0, 2.9, 'FIL-01'), 'cap': (-5.0, 1.5, 'CAP-01'), 'lab': (3.0, 2.0, 'LAB-01')}
CY = -3.2


def bottle(x, y, z, mat='pet', capped=False, label=False):
    lathe((x, y, z), [(0.0, 0), (0.042, 0.0), (0.045, 0.02), (0.045, 0.19), (0.03, 0.25), (0.016, 0.29), (0.016, 0.3)], mat, seg=8, cap1=not capped)
    if capped:
        cyl((x, y, z + 0.29), (x, y, z + 0.32), 0.019, 'cap', seg=8)
    if label:
        lathe((x, y, z + 0.06), [(0.047, 0), (0.047, 0.09)], 'label', seg=8)


def carousel(key, top, h, valves=0, guard=True):
    x, r, a = BL[key]
    with ctx(asset=a, unit=key):
        lathe((x, 0, 0), [(r + 0.35, 0), (r + 0.35, 0.8), (r + 0.5, 0.82), (r + 0.5, 0.9), (0.0, 0.9)], 'machine', seg=32)
        lathe((x, 0, 0.9), [(0.32, 0), (0.32, h - 0.9)], 'stainless', seg=16)
        mat = {'rin': 'pet', 'fil': 'pet_full', 'cap': 'pet_full', 'lab': 'pet_full'}[key]
        n = max(8, int(2 * PI * (r - 0.25) / 0.16))
        with ctx(spin=f'y:{(-1 if key in ("fil", "lab") else 1) * 0.5:.2f}', origin=(x, 0, 1.0), name=f'{a}.turret'):
            lathe((x, 0, 0.92), [(0.3, 0), (r, 0), (r, 0.05), (0.3, 0.05)], 'stainless', seg=32, cap1=True)
            for k in range(n):
                th = k * 2 * PI / n
                bottle(x + (r - 0.22) * math.cos(th), (r - 0.22) * math.sin(th), 0.97, mat, capped=key == 'lab' or (key == 'cap' and k % 2 == 0), label=key == 'lab' and k % 2 == 0)
            for k in range(valves):
                th = k * 2 * PI / valves
                cx, cy = x + (r - 0.22) * math.cos(th), (r - 0.22) * math.sin(th)
                cyl((cx, cy, 1.45), (cx, cy, h - 0.1), 0.045, 'stainless', seg=8)
                box((cx, cy, 1.4), (0.12, 0.12, 0.18), 'stainless', bevel=0.02)
            if top:
                lathe((x, 0, h), [(0.3, 0), (top, 0.1), (top, 0.75), (top * 0.9, 0.85), (0.25, 0.95)], 'stainless', seg=28, cap1=True)
        # infeed and discharge star wheels towards the line conveyor
        for s in (-1, 1):
            sx = x + s * r * 0.72
            with ctx(spin=f'y:{s * 1.2:.1f}', origin=(sx, CY + 1.05, ZB), name=f'{a}.star{s}'):
                lathe((sx, CY + 1.05, ZB - 0.08), [(0.1, 0), (0.62, 0), (0.62, 0.04), (0.1, 0.04)], 'white', seg=20, cap1=True)
                for k in range(10):
                    th = k * PI / 5
                    box((sx + 0.6 * math.cos(th), CY + 1.05 + 0.6 * math.sin(th), ZB - 0.08), (0.12, 0.06, 0.04), 'white', bevel=0, rotz=th)
            lathe((sx, CY + 1.05, 0), [(0.18, 0), (0.18, ZB - 0.08)], 'machine', seg=12)
        if guard:
            gr = r + 0.75
            n = 10
            for k in range(n):
                t0, t1 = k * 2 * PI / n, (k + 1) * 2 * PI / n
                p0 = (x + gr * math.cos(t0), gr * math.sin(t0))
                p1 = (x + gr * math.cos(t1), gr * math.sin(t1))
                tm = (t0 + t1) / 2
                with cover((math.cos(tm), math.sin(tm), 0)):
                    box((p0[0], p0[1], 0.9), (0.06, 0.06, h + 0.3 - 0.9), 'steel', bevel=0)
                    emit(([V((p0[0], p0[1], 1.0)), V((p1[0], p1[1], 1.0)), V((p1[0], p1[1], h + 0.2)), V((p0[0], p0[1], h + 0.2))],
                          [(0, 1, 2, 3), (3, 2, 1, 0)], None), 'glass')
            with cover():
                lathe((x, 0, h + 0.2), [(gr + 0.05, 0), (gr + 0.05, 0.1), (0.0, 0.14)], 'machine', seg=32)
        stack_light((x + r * 0.7, r + 0.6, h + 0.3), 0.6)


def area_bottle():
    pad(-34, -14, 30, 14)
    shed(-30, -10, 26, 10, 8, 'hall', doors=(('w', CY, 3, 4), ('e', 0, 4, 4)))
    # infeed air conveyor from the blow moulder
    with ctx(unit='infeed'):
        duct([(-30.5, CY, 3.4), (-24.5, CY, 3.4), (-23.0, CY, ZB + 0.55)], 0.32, 0.4, 'stainless', flow='product')
        for x in (-29, -26.5):
            box((x, CY, 0), (0.1, 0.1, 3.2), 'struct', bevel=0)
    with ctx(unit='conv'):
        conveyor((-23, CY, ZB), (10, CY, ZB), w=0.3, guide=True)
        conveyor((10, CY, ZB), (11.6, -1.0, ZB), w=0.3, guide=True, legs=False)
        conveyor((11.6, -1.0, ZB), (11.6, 0, ZB), w=0.3, guide=True)
        # bottles on the line: empty, filled, capped, labelled
        x = -22.7
        while x < 10.2:
            if not any(abs(x - cx) < r * 0.95 for (cx, r, a) in BL.values()):
                bottle(x, CY, ZB, 'pet' if x < BL['fil'][0] else 'pet_full', capped=x > BL['cap'][0], label=x > BL['lab'][0])
            x += 0.24
    carousel('rin', 1.2, 2.4)
    with ctx(asset='RIN-01', unit='rin'), xf((BL['rin'][0], 3.6, 0)):
        vtank(0.55, 1.4, 'stainless', roof=0.2)
    carousel('fil', 1.4, 3.2, valves=40)
    with ctx(asset='FIL-01', unit='fil'):
        with xf((BL['fil'][0] - 1, 6.2, 0)):
            vtank(1.05, 2.6, 'stainless', legs=0.4, roof=0.4)
        pipe([(BL['fil'][0] - 1, 6.2, 3.6), (BL['fil'][0] - 1, 6.2, 4.8), (BL['fil'][0], 0.2, 4.8), (BL['fil'][0], 0.2, 4.25)], 0.06, 'stainless', seg=10, flow='water')
        cabinet((BL['fil'][0] + 2.4, 4.5, 0), (1.2, 0.6, 2.0), 'machine', rot=PI)
    carousel('cap', 0.9, 2.6)
    with ctx(asset='CAP-01', unit='cap'):
        x = BL['cap'][0] + 0.4
        box((x, 3.0, 0), (1.2, 1.2, 3.4), 'machine', bevel=0.04)
        lathe((x, 3.0, 3.4), [(0.2, 0), (0.9, 0.5), (0.9, 0.85), (0.86, 0.85)], 'stainless', seg=24, cap0=True)
        emit(g_lathe((x, 3.0, 3.55), [(0.0, 0.2), (0.82, 0.0)], seg=24), 'cap')
        obox((x, 2.4, 3.4), (BL['cap'][0], 0.4, 2.9), 0.1, 0.06, 'stainless')
    carousel('lab', 1.0, 2.2)
    with ctx(asset='LAB-01', unit='lab'):
        for dx in (-0.6, 0.8):
            box((BL['lab'][0] + dx, 3.0, 0), (0.9, 0.9, 1.2), 'blue', bevel=0.04)
            lathe((BL['lab'][0] + dx, 3.0, 1.2), [(0.12, 0), (0.55, 0), (0.55, 0.22), (0.12, 0.22)], 'white', seg=24, cap0=True, cap1=True)
            lathe((BL['lab'][0] + dx, 3.0, 1.2), [(0.12, -0.01), (0.3, -0.01), (0.3, 0.23), (0.12, 0.23)], 'label', seg=16)
    # camera tunnels after the capper and the labeller
    for a, x, u in (('VIS-01', -1.5, 'vis1'), ('VIS-02', 7.0, 'vis2')):
        with ctx(asset=a, unit=u):
            for dx in (-0.6, 0.6):
                arch(x + dx, CY, 1.8, 2.4)
            obox((x - 0.6, CY + 0.9, 2.4), (x + 0.6, CY + 0.9, 2.4), 0.08, 0.08, 'struct')
            obox((x - 0.6, CY - 0.9, 2.4), (x + 0.6, CY - 0.9, 2.4), 0.08, 0.08, 'struct')
            camera((x, CY - 0.75, ZB + 0.25), (x, CY, ZB + 0.2), arm=False)
            camera((x, CY, 2.2), (x + 0.01, CY, ZB + 0.3))
            lathe((x, CY, 1.75), [(0.18, 0), (0.25, 0.04), (0.18, 0.08)], 'lens', seg=16)
            box((x + 1.2, CY - 0.4, ZB - 0.3), (0.3, 0.25, 0.35), 'dark', bevel=0.02)       # reject pusher
            box((x + 1.2, CY + 1.0, 0), (1.0, 1.0, 0.65), 'red', bevel=0.03)                # reject bin
            cabinet((x, CY - 2.0, 0), (0.9, 0.5, 1.8), 'machine')
    # case packer, blank magazine, case out-feed and the pallet
    with ctx(asset='CPK-01', unit='cpk'):
        enclosure((14, 0, 0), (5.0, 3.2, 2.8), 'machine', glass=('s', 4.0, 1.3, 1.0), band='blue')
        with ctx(cut='inner'):
            box((14, 0, 0.12), (4.6, 2.8, 0.9), 'machine2', bevel=0.03)
            conveyor((11.8, 0, ZB), (16.2, 0, ZB), w=0.5, legs=False)
            for k in range(4):
                box((12.6 + k * 1.0, 0, ZB), (0.62, 0.44, 0.34), 'carton', bevel=0.01)
            box((14, 0, 2.2), (0.6, 0.6, 0.5), 'steel', bevel=0.02)
        box((14, 2.6, 0), (3.0, 1.6, 2.0), 'machine2', bevel=0.04)
        for k in range(5):
            box((14, 2.6, 2.0 + k * 0.04), (1.4, 1.0, 0.03), 'carton', bevel=0)
        conveyor((16.6, 0, ZB), (24, 0, ZB), w=0.8)
        for k in range(3):
            box((18 + k * 2.0, 0, ZB), (0.62, 0.44, 0.34), 'carton', bevel=0.01)
        pallet((24, -3.5, 0), 0, 3)
        stack_light((16.2, -1.4, 2.8), 0.6)


# ---------------------------------------------------------------- CNC cell
CN = [('CNC-01', -9.0, 3.0, 0.0, 'vmc', (2.8, 2.2, 2.6)), ('CNC-02', -3.0, 3.0, 0.0, 'vmc', (2.8, 2.2, 2.6)), ('CNC-03', 3.5, 3.0, 0.0, 'hmc', (3.6, 3.0, 2.9)),
      ('CNC-04', -6.0, -4.0, PI, 'lathe', (3.4, 1.9, 2.1)), ('CNC-05', 1.0, -4.0, PI, 'lathe', (3.4, 1.9, 2.1))]


def area_cnc():
    pad(-20, -14, 16, 14)
    shed(-16, -10, 12, 10, 8, 'hall', doors=(('e', -4, 4, 4),), crane=True)
    for a, x, y, rot, kind, (w, d, h) in CN:
        with ctx(asset=a, unit=a.lower()), xf((x, y, 0), rot):
            vmc(w, d, h, 'teal' if a == 'CNC-03' else 'blue', kind=kind, heat='spindle')
            box((-w / 2 + 0.6, -d / 2 - (2.0 if kind == 'hmc' else 0.9), 0), (1.2, 0.8, 0.8), 'blue', bevel=0.03)
            for k in range(3):
                box((-w / 2 + 0.6, -d / 2 - (2.0 if kind == 'hmc' else 0.9), 0.8 + k * 0.01), (0.3, 0.3, 0.2), 'alu', bevel=0.02)
    with ctx(unit='qc'):
        box((9, 0, 0), (2.6, 1.8, 0.75), 'dark', bevel=0.03)                     # CMM granite table and bridge
        box((9, 0, 0.75), (2.4, 1.6, 0.15), 'gearbox', bevel=0.02)
        for sx in (-1, 1):
            box((9 + sx * 1.0, -0.4, 0.9), (0.12, 0.25, 1.2), 'machine', bevel=0.02)
        obox((7.9, -0.4, 2.15), (10.1, -0.4, 2.15), 0.25, 0.18, 'machine')
        box((9, -0.4, 1.2), (0.12, 0.12, 0.95), 'machine2', bevel=0.01)
        box((9, 0.1, 0.9), (0.5, 0.4, 0.25), 'alu', bevel=0.02)
        box((9, 5, 0), (1.2, 1.0, 1.4), 'machine', bevel=0.03)                   # tool presetter
        box((9, 4.6, 1.0), (0.5, 0.02, 0.35), 'screen', bevel=0)
        box((7.6, 1.6, 0), (1.4, 0.7, 0.9), 'wood', bevel=0.02)
    aisle(-15, -1.2, 11, 0.0, 0.08)


# ---------------------------------------------------------------- moulding bay
IM = [('IMM-01', -14.0, 1.0, 'blue'), ('IMM-02', -2.0, 1.0, 'teal'), ('IMM-03', 11.0, 1.3, 'blue'), ('IMM-04', 24.0, 0.8, 'blue')]


def area_imm():
    pad(-26, -13, 36, 13)
    shed(-22, -9, 32, 9, 9, 'hall', doors=(('w', 0, 4, 4.5),), crane=True)
    for a, x, s, acc in IM:
        with ctx(asset=a, unit=a.lower()):
            with xf((x, 0, 0)):
                imm(s, acc)
            with xf((x - 3.6 * s, 3.2, 0)):
                vtank(0.55 * s, 1.0 * s, 'white', cone=0.5, legs=0.6, roof=0.25)       # dryer hopper
            box((x - 3.6 * s + 0.9, 3.2, 0), (0.7, 0.7, 1.4), 'machine', bevel=0.03)
            box((x - 1.2 * s, 3.2, 0), (1.0, 0.8, 1.2), 'blue', bevel=0.04)            # mould temperature controller
            pipe([(x - 1.2 * s, 2.8, 0.9), (x + 1.0 * s, 1.4, 0.9), (x + 1.0 * s, 0.6, 1.6)], 0.04, 'pipe_w', seg=8)
            pipe([(x - 3.6 * s, 4.6, 6.0), (x - 3.6 * s, 3.2, 6.0), (x - 3.6 * s, 3.2, 2.6 * s + 0.6)], 0.05, 'steel', seg=8)
    with ctx(unit='hall'):
        pipe([(-20, 4.6, 6.0), (28, 4.6, 6.0)], 0.08, 'steel', seg=10)
        for x in (-16, -4, 8, 20):
            box((x, 4.6, 6.1), (0.08, 0.08, 2.8), 'struct', bevel=0)
    with ctx(asset='VIS-03', unit='vis'):
        conveyor((-0.9, -1.6, 0.8), (6.2, -1.6, 0.8), w=0.5)
        for k in range(6):
            lathe((0.2 + k * 1.1, -1.6, 0.8), [(0.0, 0), (0.05, 0), (0.05, 0.035), (0.0, 0.035)], 'cap', seg=10, cap1=True)
        arch(4.4, -1.6, 1.1, 2.3)
        camera((4.4, -1.6, 2.1), (4.41, -1.6, 0.85))
        lathe((4.4, -1.6, 1.4), [(0.16, 0), (0.22, 0.04), (0.16, 0.08)], 'lens', seg=16)
        cabinet((4.4, -3.1, 0), (0.8, 0.5, 1.6), 'machine')
        box((6.8, -1.6, 0), (0.9, 0.9, 0.7), 'blue', bevel=0.03)


# ---------------------------------------------------------------- packaging line
def area_pack():
    pad(-26, -14, 30, 14)
    shed(-22, -10, 26, 10, 8, 'hall', doors=(('e', 0, 4, 4),))
    with ctx(unit='infeed'):
        conveyor((-21, 0, ZB), (-14, 0, ZB), w=0.6)
        for k in range(12):
            box((-20.6 + k * 0.55, 0, ZB), (0.24, 0.16, 0.1), 'carton', bevel=0.01)
    with ctx(asset='PK-01', unit='pk'):
        box((-9, 0, 0), (9.0, 1.4, 0.95), 'machine', bevel=0.05)
        emit(g_box((-9, 0, 0.95), (9.0, 0.22, 0.03), 0), 'steel', flow='product')
        for k in range(14):
            box((-13 + k * 0.5, 0.0, 0.98), (0.04, 0.3, 0.08), 'stainless', bevel=0)
        box((-6, 0, 0.95), (2.6, 1.4, 1.5), 'machine', bevel=0.04)
        lathe((-6, -0.9, 2.95), [(0.12, 0), (0.7, 0), (0.7, 0.75), (0.12, 0.75)], 'film', ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
        cyl((-6, -0.95, 2.95), (-6, 0.3, 2.95), 0.06, 'steel', seg=10)
        obox((-6, -0.5, 2.3), (-7.6, -0.5, 1.15), 0.7, 0.02, 'film')
        with ctx(heat='seal'):
            for s in (-1, 1):
                with ctx(spin=f'z:{s * 6}', origin=(-4.6, 0, ZB + 0.1 + s * 0.3), name=f'PK-01.jaw{s}'):
                    lathe((-4.6, -0.6, ZB + 0.1 + s * 0.3), [(0.25, 0), (0.25, 1.2)], 'steel', ax=(0, 1, 0), seg=10, cap0=True, cap1=True)
                    box((-4.6, -0.6, ZB + 0.1 + s * 0.55 - 0.05), (0.06, 1.2, 0.1), 'dark', bevel=0)
        box((-9, -1.3, 0), (1.0, 0.5, 1.8), 'navy', bevel=0.03)
        box((-9, -1.56, 1.35), (0.6, 0.02, 0.4), 'screen', bevel=0)
        stack_light((-9.3, -1.2, 1.8), 0.6)
        with cover((0, -1, 0)):
            box((-9, -0.75, 0.95), (6.0, 0.04, 0.5), 'glass', bevel=0)
    with ctx(asset='VIS-04', unit='vis'):
        arch(-3, 0, 1.8, 2.2)
        camera((-3, 0, 2.0), (-2.99, 0, ZB + 0.1))
        lathe((-3, 0, 1.5), [(0.16, 0), (0.22, 0.04), (0.16, 0.08)], 'lens', seg=16)
        box((-2, -1.5, 0), (0.9, 0.9, 0.5), 'red', bevel=0.03)
        box((-2, -0.55, ZB - 0.2), (0.3, 0.2, 0.3), 'dark', bevel=0.02)
    with ctx(unit='conv'):
        conveyor((-4.4, 0, ZB), (0, 0, ZB), w=0.6)
        conveyor((2.4, 0, ZB), (5, 0, ZB), w=0.6)
        conveyor((11.6, 0, ZB), (17, 0, ZB), w=0.8)
        for k in range(7):
            box((-4.0 + k * 0.6, 0, ZB), (0.38, 0.3, 0.16), 'film', bevel=0.02)
        for k in range(4):
            box((12.2 + k * 1.3, 0, ZB), (0.8, 0.6, 0.5), 'carton', bevel=0.01)
    with ctx(asset='CWG-01', unit='cwg'):
        box((1.2, 0, 0), (2.2, 1.2, ZB - 0.15), 'machine', bevel=0.04)
        emit(g_box((1.2, 0, ZB - 0.15), (2.2, 0.62, 0.1), 0), 'belt', flow='product')
        box((1.2, -1.0, 0), (0.5, 0.4, 1.7), 'machine', bevel=0.03)
        box((1.2, -1.22, 1.3), (0.4, 0.02, 0.3), 'screen', bevel=0)
        box((2.6, 1.2, 0), (0.9, 0.9, 0.6), 'red', bevel=0.03)
        obox((2.1, 0.4, ZB + 0.05), (2.5, 0.9, ZB + 0.05), 0.05, 0.12, 'dark')
    with ctx(asset='CTN-01', unit='ctn'):
        enclosure((8.5, 0, 0), (6.0, 2.4, 2.2), 'machine', glass=('s', 5.0, 1.0, 0.9), band='teal')
        with ctx(cut='inner'):
            box((8.5, 0, 0.12), (5.6, 2.0, 0.85), 'machine2', bevel=0.03)
            for k in range(5):
                box((6.3 + k * 1.1, 0, 0.97), (0.8, 0.6, 0.5), 'carton', bevel=0.01)
        box((8, 2.0, 0), (2.4, 1.2, 1.8), 'machine2', bevel=0.04)
        for k in range(6):
            box((8, 2.0, 1.8 + k * 0.03), (1.4, 0.9, 0.025), 'carton', bevel=0)
        stack_light((11.2, -1.0, 2.2), 0.6)
    with ctx(asset='PAL-01', unit='pal'):
        cx = 20.5
        box((cx - 0.4, 0, 0), (1.4, 1.2, 0.6), 'machine2', bevel=0.03)               # pick station
        robot6((cx, 1.6, 0), -PI / 2, 1.3, (0.6, 0.35, -0.55, 0.2), 'robot', 'gripper')
        pallet((cx + 1.8, 1.8, 0), 0, 4)
        pallet((cx + 1.8, -1.4, 0), 0, 1)
        fence([(cx - 3.0, -3.2), (cx + 3.6, -3.2), (cx + 3.6, 3.6), (cx - 3.0, 3.6), (cx - 3.0, 1.0)], 2.2)
        stack_light((cx + 3.6, -3.2, 2.2), 0.6)
        cabinet((cx - 2.0, 4.4, 0), (1.2, 0.6, 2.0), 'machine', rot=PI)


# ---------------------------------------------------------------- pipe extrusion
EX = [('EXL-01', -3.2, 'hdpe', 0.055), ('EXL-02', 3.2, 'pvc', 0.0375)]


def ext_line(a, y, pmat, pr):
    z = 1.1
    with ctx(asset=a, unit=a.lower()):
        # gravimetric doser on the hopper, drive, gearbox, barrel and die
        box((1.5, y, 0), (2.4, 1.1, 0.6), 'struct', bevel=0.02)
        motor((0.6, y, 1.05), (1, 0, 0), 1.2, 0.4, 'blue', feet=False)
        box((2.4, y, 0.6), (1.0, 1.0, 1.0), 'gearbox', bevel=0.04)
        box((5.5, y, 0), (6.0, 1.0, 0.85), 'machine', bevel=0.04)
        with ctx(heat='barrel'):
            cyl((2.9, y, z + 0.4), (8.4, y, z + 0.4), 0.14, 'steel', seg=16)
            for k in range(6):
                cyl((3.2 + k * 0.85, y, z + 0.4), (3.8 + k * 0.85, y, z + 0.4), 0.21, 'heater', seg=16)
        for k in range(6):
            lathe((3.5 + k * 0.85, y - 0.32, z + 0.1), [(0.12, 0), (0.12, 0.1)], 'dark', ax=(0, -1, 0), seg=10, cap1=True)
        with xf((3.0, y, 1.85)):
            vtank(0.35, 0.5, 'white', cone=0.4, roof=0.15)
        box((3.0, y, 3.0), (0.7, 0.7, 0.5), 'machine', bevel=0.03)
        with ctx(heat='die'):
            lathe((8.4, y, z + 0.4), [(0.18, 0), (0.32, 0.2), (0.32, 0.9), (0.18, 1.05)], 'heater', ax=(1, 0, 0), seg=20, cap0=True, cap1=True)
        box((9.0, y, 0), (0.9, 0.8, z + 0.05), 'struct', bevel=0.02)
        # vacuum sizing tank and spray cooling tanks
        for (x0, x1, nm) in ((10.2, 16.4, 'vac'), (17.0, 26.0, 'spray')):
            box(((x0 + x1) / 2, y, 0), (x1 - x0, 0.8, 0.75), 'struct', bevel=0.02)
            box(((x0 + x1) / 2, y, 0.75), (x1 - x0, 1.0, 0.6), 'stainless', bevel=0.03)
            with ctx(cut='cover'):
                emit(g_box(((x0 + x1) / 2, y, 1.35), (x1 - x0, 1.0, 0.35), 0.0), 'stainless')
                for k in range(int((x1 - x0) / 1.2)):
                    box((x0 + 0.6 + k * 1.2, y - 0.52, 1.4), (0.5, 0.04, 0.22), 'glass', bevel=0)
            with ctx(cut='inner', heat='vac'):
                box(((x0 + x1) / 2, y, 0.78), (x1 - x0 - 0.1, 0.9, 0.5), 'water', bevel=0)
            if nm == 'vac':
                with xf((x0 - 0.2, y - 1.0, 0)):
                    pump(0, 0.5)
                cyl((x0 + 0.2, y, z + 0.4), (x0 + 0.9, y, z + 0.4), pr + 0.05, 'brass', seg=16)
        # the pipe through the line (moves)
        emit(g_lathe((9.45, y, z + 0.4), [(pr, 0), (pr, 36.0)], (1, 0, 0), 16), pmat, flow='pipe')
        # haul-off caterpillar, saw, tilting table
        box((29.5, y, 0), (3.0, 1.4, 1.0), 'machine', bevel=0.04)
        for s in (-1, 1):
            box((29.5, y, z + 0.4 + s * (pr + 0.18)), (2.6, 0.4, 0.3), 'rubber', bevel=0.05)
        box((29.5, y, z + 0.75), (2.4, 1.2, 0.5), 'blue', bevel=0.04)
        enclosure((33.8, y, 0), (1.8, 1.4, 1.9), 'machine', glass=('s', 1.2, 0.6, 1.0), band='blue')
        box((40.0, y, 0), (9.0, 1.0, 0.9), 'struct', bevel=0.02)
        for k in range(8):
            cyl((36.2 + k * 1.1, y - 0.3, z + 0.35 - pr), (36.2 + k * 1.1, y + 0.3, z + 0.35 - pr), 0.05, 'steel', seg=8)
        box((45.4, y, 0), (1.4, 1.2, 1.4), 'heater', bevel=0.04, heat='bell')    # belling unit
        for k in range(5):
            cyl((40.0, y + (1 if y > 0 else -1) * (0.9 + k * 0.13), 0.12), (46.0, y + (1 if y > 0 else -1) * (0.9 + k * 0.13), 0.12), pr, pmat, seg=10)
        cabinet((5.5, y + (1 if y > 0 else -1) * 1.2, 0), (1.6, 0.6, 2.0), 'machine', rot=(0 if y < 0 else PI))
        stack_light((8.0, y - 0.6, 2.4), 0.6)


def area_ext():
    pad(-6, -13, 52, 13)
    shed(-2, -9, 48, 9, 9, 'hall', doors=(('e', 0, 4, 4.5),), crane=True)
    for a, y, m, r in EX:
        ext_line(a, y, m, r)
    aisle(0, -0.9, 46, 0.9, 0.08)


# ---------------------------------------------------------------- utilities
def chiller_wc(s=1.0):
    """Water-cooled screw chiller: evaporator and condenser shells, two compressors, panel."""
    with xf((0, 0, 0), 0, s):
        box((2.5, 0, 0), (5.4, 2.0, 0.2), 'dark', bevel=0.02)
        with ctx(heat='evap'):
            cyl((0, -0.5, 0.75), (5, -0.5, 0.75), 0.5, 'insul', seg=24)
            lathe((0, -0.5, 0.75), [(0.5, 0), (0.42, -0.18), (0.0, -0.24)], 'insul', ax=(1, 0, 0), seg=24)
            lathe((5, -0.5, 0.75), [(0.5, 0), (0.42, 0.18), (0.0, 0.24)], 'insul', ax=(1, 0, 0), seg=24)
        with ctx(heat='cond'):
            cyl((0, 0.55, 0.8), (5, 0.55, 0.8), 0.52, 'machine2', seg=24)
            lathe((0, 0.55, 0.8), [(0.55, -0.02), (0.55, -0.2), (0.0, -0.22)], 'machine2', ax=(1, 0, 0), seg=24)
            lathe((5, 0.55, 0.8), [(0.55, 0.02), (0.55, 0.2), (0.0, 0.22)], 'machine2', ax=(1, 0, 0), seg=24)
        with ctx(heat='comp'):
            for x in (1.3, 3.3):
                lathe((x - 0.8, 0.05, 1.85), [(0.0, 0), (0.32, 0.02), (0.34, 0.3), (0.34, 1.0), (0.28, 1.4), (0.0, 1.45)], 'blue', ax=(1, 0, 0), seg=18)
                box((x, 0.05, 1.3), (1.3, 0.5, 0.25), 'dark', bevel=0.02)
        box((5.3, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((5.3, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
        for (yy, zz) in ((-0.5, 0.75), (0.55, 0.8)):
            cyl((-0.25, yy, zz), (-0.8, yy, zz), 0.18, 'pipe_w', seg=12)


def area_util():
    pad(-14, -11, 22, 11)
    shed(-10, -7, 18, 7, 7, 'hall', doors=(('w', 0, 3.5, 4),))
    with ctx(asset='AC-01', unit='ac'):
        with xf((-5, 2, 0), 0, 1.2):
            compressor_pkg(1.0, 'teal')
        with xf((-5, -3.5, 0)):
            receiver(0.9, 2.8)
        box((-1.8, -3.5, 0), (1.4, 1.1, 1.5), 'machine', bevel=0.04)                 # dryer
        pipe([(-4.0, 2.4, 2.4), (-4.0, -1.0, 3.6), (-5, -3.5, 3.6)], 0.09, 'pipe_a', seg=10, flow='air')
        pipe([(-5, -3.5, 3.6), (-5, -6.0, 5.0), (18.4, -6.0, 5.0)], 0.1, 'pipe_a', seg=10, flow='air')
        stack_light((-6.6, 1.1, 2.4), 0.5)
    with ctx(asset='CH-01', unit='ch'), xf((1.5, 2.6, 0)):
        chiller_wc(1.0)
    with ctx(asset='CH-01', unit='ch'):
        with xf((2.0, -2.6, 0)):
            pump(0, 0.8)
        with xf((4.5, -2.6, 0)):
            pump(0, 0.8)
        pipe([(0.7, 2.1, 0.75), (0.2, 2.1, 0.75), (0.2, 6.4, 5.0), (18.4, 6.4, 5.0)], 0.12, 'pipe_w', seg=12, flow='chw')
        pipe([(1.5, -2.6, 0.48), (1.0, -2.6, 0.48), (1.0, 2.1, 0.8)], 0.1, 'pipe_w', seg=12)
    with ctx(asset='MDB-01', unit='mdb'):
        with xf((10.8, 4.6, 0)):
            switchboard(7, 0.8, 0.8, 2.2, 'machine', inner=('bus', 'bus', 'bus'))
        with xf((14, -3.6, 0), PI / 2, 1.1), ctx(heat='xfmr'):
            transformer(1.0)
        pipe([(14, -1.7, 0.15), (14, 2.6, 0.15), (12, 3.8, 0.15)], 0.14, 'dark', seg=8, flow='power')


AREAS = {'bottle': area_bottle, 'cnc': area_cnc, 'imm': area_imm, 'pack': area_pack, 'ext': area_ext, 'util': area_util}
VIEWS = {
    'bottle': {'a': ((-30, -34, 22), (-4, 0, 1), 30), 'b': ((-17, -12, 6), (-12, 0, 1.6), 30)},
    'cnc': {'a': ((-20, -24, 18), (-2, 0, 1), 30)},
    'imm': {'a': ((-20, -30, 22), (5, 0, 1), 30), 'b': ((-8, -9, 5), (-2, 0, 1.6), 32)},
    'pack': {'a': ((-20, -28, 18), (2, 0, 1), 30), 'b': ((14, -8, 6), (20, 0, 1), 32)},
    'ext': {'a': ((-8, -26, 18), (18, 0, 1), 30), 'b': ((2, -7, 4), (8, -3, 1.2), 32)},
    'util': {'a': ((-14, -18, 14), (4, 0, 1), 30)},
}

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = argv[argv.index('--area') + 1] if '--area' in argv else 'bottle'
    run(lambda args: AREAS[area](), VIEWS[area], f'oee-{area}.glb')
