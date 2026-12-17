"""Smart CMMS plant (polymer compounding and moulding): three 3D twin models, one GLB per area, built with Blender.

    python web/scripts/blender/cmms.py --area plant --out web/public/models/cmms-plant.glb [--pack] [--renders DIR]

Areas (same layouts and asset ids as the old procedural twins in cmms-twin.jsx, demos/cmms.js):
  plant  two twin-screw compounding lines EXT-01/02 (motor, gearbox, barrel with twin screws, feeder, strand die, water
         bath, pelletiser), the granule belt CNV-01 to the silos with its camera VIS-02, the auto-lube unit LUB-01 and
         its lines, the moulding bay with IMM-01/02 under the EOT crane CRN-01, the tool room VMC CNC-01, camera VIS-04
  util   compressor house AC-01/02 and receiver, cooling tower CTF-01 with its gearbox fan, CW pumps CWP-01/02 and the
         gauge camera VIS-03, process chiller CH-01, thermic fluid heater TFH-01 with FD fan FDF-01, ID fan IDF-01, stack
  elec   11 kV HT board HT-01, transformers TR-01/02, LT PCC-01 with MCC-01/02 and APFC-01 under the thermal camera
         VIS-01 (busbars behind the doors in cutaway), DG set DG-01, UPS-01 and its battery racks
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, g_box, g_lathe  # noqa: E402
from shop_parts import (PI, pad, shed, aisle, cover, enclosure, obox, motor, pump, stack_light, cabinet, conveyor, camera,  # noqa: E402
                        arch, fence, pallet, vmc, imm, compressor_pkg, receiver, transformer, switchboard, vtank, handrail,
                        ct_cell, fan_c, chimney, dg_set, run)


# ---------------------------------------------------------------- production
EXT = [('EXT-01', -9.5, 1.0), ('EXT-02', -4.0, 0.8)]


def compounder(a, x0, y, s):
    X = lambda k: x0 + k * s  # noqa: E731
    z = 1.35 * s
    with ctx(asset=a, unit='comp'):
        box((X(1.1), y, 0), (2.6 * s, 1.3 * s, 0.4), 'dark', bevel=0.02)
        motor((X(0.0), y, 0.95 * s), (1, 0, 0), 2.2 * s, 0.6 * s, 'blue', feet=False)
        with ctx(heat='gbx'):
            box((X(3.6), y, 0), (2.2 * s, 1.8 * s, 1.9 * s), 'gearbox', bevel=0.06)
            box((X(3.6), y, 1.9 * s), (1.2 * s, 1.0 * s, 0.25), 'gearbox', bevel=0.03)
        box((X(10.6), y, 0), (12 * s, 1.2 * s, 0.95 * s), 'machine', bevel=0.05)
        for k in range(5):
            box((X(5.4 + k * 2.4), y - 0.62 * s, 0.25), (0.8 * s, 0.03, 0.4 * s), 'machine2', bevel=0)
        # barrel: lower half always shown, upper half and heater bands open in cutaway to the twin screws
        with ctx(heat='melt'):
            lathe((X(4.7), y, z), [(0.42 * s, 0), (0.42 * s, 11.9 * s)], 'steel', ax=(1, 0, 0), seg=20, a0=0, a1=PI)
            for k in range(9):
                lathe((X(5.4 + k * 1.25), y, z), [(0.55 * s, 0), (0.55 * s, 0.8 * s)], 'heater', ax=(1, 0, 0), seg=20, a0=0, a1=PI)
            with ctx(cut='cover'):
                lathe((X(4.7), y, z), [(0.42 * s, 0), (0.42 * s, 11.9 * s)], 'steel', ax=(1, 0, 0), seg=20, a0=PI, a1=2 * PI)
                for k in range(9):
                    lathe((X(5.4 + k * 1.25), y, z), [(0.55 * s, 0), (0.55 * s, 0.8 * s)], 'heater', ax=(1, 0, 0), seg=20, a0=PI, a1=2 * PI)
                    lathe((X(5.8 + k * 1.25), y - 0.56 * s, z + 0.1), [(0.08, 0), (0.08, 0.12)], 'dark', ax=(0, -1, 0), seg=8, cap1=True)
            for dy in (-0.17, 0.17):
                with ctx(cut='inner', spin='x:5', origin=(X(10.65), y + dy * s, z), name=f'{a}.screw{dy > 0}', heat='melt'):
                    lathe((X(4.75), y + dy * s, z), [(0.1 * s, 0), (0.1 * s, 11.8 * s)], 'chrome', ax=(1, 0, 0), seg=10, cap0=True, cap1=True)
                    n = 60
                    for k in range(n):
                        t = k / n
                        th = t * 40 * PI
                        xx = X(4.8 + t * 11.7)
                        box((xx, y + dy * s + math.cos(th) * 0.12 * s, z + math.sin(th) * 0.12 * s), (0.06 * s, 0.1 * s, 0.1 * s), 'chrome', bevel=0, rotz=0)
        # gravimetric feeder on its stand
        for sx in (-1, 1):
            for sy in (-1, 1):
                box((X(5.6) + sx * 0.6 * s, y + sy * 0.6 * s, 0), (0.1, 0.1, 3.4 * s), 'struct', bevel=0)
        box((X(5.6), y, 3.3 * s), (1.5 * s, 1.5 * s, 0.1), 'struct', bevel=0)
        with xf((X(5.6), y, 3.4 * s)):
            vtank(0.75 * s, 1.0 * s, 'white', cone=0.8 * s, roof=0.25)
        cyl((X(5.6), y, 3.4 * s), (X(5.6), y, z + 0.4 * s), 0.12, 'steel', seg=10)
        # strand die, water bath with strands, pelletiser
        with ctx(heat='melt'):
            box((X(17.1), y, 0.95 * s), (1.0 * s, 1.1 * s, 0.85 * s), 'heater', bevel=0.04)
        box((X(21), y, 0), (6 * s, 1.0 * s, 0.85 * s), 'stainless', bevel=0.03)
        emit(g_box((X(21), y, 0.78 * s), (5.8 * s, 0.85 * s, 0.05), 0), 'water')
        for k in (-1, 0, 1):
            pipe([(X(17.6), y + k * 0.22 * s, 1.1 * s), (X(18.4), y + k * 0.22 * s, 0.8 * s), (X(24.0), y + k * 0.22 * s, 0.85 * s), (X(24.4), y + k * 0.22 * s, 1.05 * s)],
                 0.025, 'granule', seg=6, flow='strand', bend=0.4)
        box((X(25.2), y, 0), (1.8 * s, 1.4 * s, 1.5 * s), 'green', bevel=0.05)
        motor((X(25.2), y - 0.7 * s - 0.05, 1.0 * s), (0, -1, 0), 0.6, 0.22, 'blue', feet=False)
        cabinet((X(9), y + 1.3 * s, 0), (2.2, 0.6, 2.0), 'machine', rot=PI) if y < -6 else cabinet((X(9), y - 1.3 * s, 0), (2.2, 0.6, 2.0), 'machine')
        stack_light((X(3.6) + 0.6 * s, y - 0.7 * s, 2.15 * s), 0.6)


def crane(x, y0, y1, h, a):
    """EOT crane: runway beams on brackets, double-girder bridge, trolley with hoist and hook."""
    with ctx(asset=a, unit='mould'):
        for y in (y0, y1):
            obox((-2, y, h), (40, y, h), 0.3, 0.5, 'struct')
            obox((-2, y, h + 0.3), (40, y, h + 0.3), 0.1, 0.1, 'steel')
        for dx in (-0.6, 0.6):
            obox((x + dx, y0, h + 0.75), (x + dx, y1, h + 0.75), 0.35, 0.8, 'yellow')
        for y in (y0, y1):
            box((x, y, h + 0.35), (2.0, 0.7, 0.5), 'yellow', bevel=0.04)
        ty = (y0 + y1) / 2 - 2.0
        box((x, ty, h + 1.15), (1.8, 1.6, 0.6), 'dark', bevel=0.04)
        motor((x - 0.5, ty + 0.5, h + 1.45), (1, 0, 0), 0.6, 0.18, 'blue', feet=False)
        for dx in (-0.08, 0.08):
            cyl((x + dx, ty, h + 1.15), (x + dx, ty, 4.4), 0.015, 'dark', seg=4)
        box((x, ty, 4.0), (0.45, 0.3, 0.4), 'yellow', bevel=0.03)
        lathe((x, ty, 3.75), [(0.0, 0), (0.08, 0.05), (0.08, 0.25)], 'steel', seg=8)


def area_plant():
    pad(-6, -19, 50, 20)
    shed(-2, -14, 40, 17, 11, 'plant', doors=(('w', -7, 4, 4.5), ('w', 8, 4, 4.5)))
    for a, y, s in EXT:
        compounder(a, 1.0, y, s)
    with ctx(asset='CNV-01', unit='cnv'):
        conveyor((27.5, -12, 0.9), (27.5, -2.5, 0.9), w=0.8)
        conveyor((28.4, -2.5, 1.0), (41.5, -2.5, 9.0), w=0.9)
        for k in range(6):
            t = (k + 0.5) / 6
            emit(g_lathe((27.5, -11.5 + t * 8.5, 0.93), [(0.25, 0), (0.0, 0.12)], seg=8), 'granule')
        for k in range(8):
            t = (k + 0.5) / 8
            emit(g_lathe((28.6 + t * 12.6, -2.5, 1.05 + t * 7.7), [(0.25, 0), (0.0, 0.12)], seg=8), 'granule')
        for (x, y) in ((44, -6.5), (44, -10.5)):
            with xf((x, y, 0)):
                vtank(1.6, 6.0, 'alu', cone=1.6, legs=2.6, roof=0.6)
        for (x, y) in ((41.2, -3.2), (41.2, -1.8), (42.4, -3.2), (42.4, -1.8)):
            box((x, y, 0), (0.15, 0.15, 9.0), 'struct', bevel=0)
        box((41.8, -2.5, 8.8), (1.6, 1.8, 0.15), 'struct', bevel=0)
        pipe([(41.8, -2.5, 9.2), (44, -6.5, 10.6), (44, -6.5, 10.9)], 0.18, 'steel', seg=10)
        pipe([(41.8, -2.5, 9.2), (44, -10.5, 10.6), (44, -10.5, 10.9)], 0.18, 'steel', seg=10)
    with ctx(asset='VIS-02', unit='cnv'):
        box((34, 0.6, 0), (0.12, 0.12, 6.8), 'dark', bevel=0)
        obox((34, 0.6, 6.7), (34, 0.0, 6.7), 0.08, 0.08, 'dark')
        camera((34, 0.0, 6.5), (34, -2.5, 5.0), arm=False)
    with ctx(asset='LUB-01', unit='comp'):
        box((12, -12.8, 0), (1.4, 0.8, 1.4), 'red', bevel=0.04)
        lathe((12, -12.8, 1.4), [(0.38, 0), (0.38, 0.8), (0.3, 0.85), (0.0, 0.85)], 'yellow', seg=16)
        for p in ([(12, -12.8, 2.0), (12, -12.4, 3.2), (4.6, -12.4, 3.2), (4.6, -9.5, 1.95)], [(12, -12.4, 3.2), (12, -6.2, 3.2), (4.5, -6.2, 3.2), (4.5, -4.0, 1.65)],
                  [(12, -12.4, 3.2), (27.5, -12.4, 3.2), (27.5, -12.0, 1.2)]):
            pipe(p, 0.03, 'brass', seg=6, bend=0.15)
        stack_light((12.6, -12.4, 1.4), 0.5)
    for a, x, s in (('IMM-01', 8.0, 1.2), ('IMM-02', 21.0, 1.0)):
        with ctx(asset=a, unit='mould'), xf((x, 6, 0)):
            imm(s, 'blue', heat_b='imm_b', heat_m='imm_oil')
    crane(14.0, 0.6, 16.4, 8.6, 'CRN-01')
    with ctx(asset='CRN-01', unit='mould'):
        for x in (3, 7, 11, 15):
            box((x, 14, 0), (2.4, 1.6, 1.4), 'steel', bevel=0.04)                   # mould storage
            box((x, 14, 1.4), (2.0, 1.2, 0.2), 'yellow', bevel=0.02)
    with ctx(unit='tool'):
        for (p0, p1) in (((29, 9), (29, 17)), ((29, 9), (40, 9))):
            for z in (1.0, 2.9):
                obox((p0[0], p0[1], z), (p1[0], p1[1], z), 0.06, 0.06, 'struct')
            n = int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2)
            for k in range(n + 1):
                t = k / n
                box((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, 0), (0.08, 0.08, 3.0), 'struct', bevel=0)
        box((37.5, 10.5, 0), (2.4, 0.8, 0.9), 'wood', bevel=0.02)
    with ctx(asset='CNC-01', unit='tool'), xf((34, 13, 0), PI):
        vmc(3.2, 2.6, 2.8, 'blue', kind='vmc', heat='spindle')
    with ctx(asset='VIS-04', unit='mould'):
        camera((-1.5, 8, 7), (12, 8, 0), arm=False)
        obox((-1.8, 8, 7.0), (-1.9, 8, 7.0), 0.1, 0.1, 'dark')
    aisle(0, -1.4, 26, -0.6, 0.08)


# ---------------------------------------------------------------- utilities
def area_util():
    pad(-6, -12, 58, 18)
    shed(-2, -9, 14, 1, 6, 'air', doors=(('n', 6, 3, 3.5),), windows=False)
    for a, x in (('AC-01', 2.0), ('AC-02', 8.5)):
        with ctx(asset=a, unit='air'), xf((x, -5, 0), 0, 1.2):
            compressor_pkg(1.0, 'teal')
        with ctx(asset=a, unit='air'):
            stack_light((x - 1.5, -5.9, 2.4), 0.5)
    with ctx(asset='AC-01', unit='air'):
        pipe([(2, -4.4, 2.5), (2, -1.0, 3.8), (12, -1.0, 3.8), (12, -1.5, 4.1)], 0.09, 'pipe_a', seg=10, flow='air')
    with ctx(asset='AC-02', unit='air'):
        with xf((12, -1.5, 0)):
            receiver(0.85, 3.4)
        pipe([(12.85, -1.5, 1.4), (13.5, -1.5, 1.4), (13.5, 4.0, 3.8), (-3, 4.0, 3.8)], 0.1, 'pipe_a', seg=10, flow='air')
    # cooling tower with its gearbox fan and the CW pumps
    with ctx(asset='CTF-01', unit='cw'):
        ct_cell(20, 12, 'CTF-01.fan')
        ct_cell(24.6, 12, 'CTF-01.fan2')
    for a, x in (('CWP-01', 19.0), ('CWP-02', 24.0)):
        with ctx(asset=a, unit='cw'), xf((x, 3, 0)):
            pump(0, 1.2)
        with ctx(asset=a, unit='cw'):
            pipe([(x + 0.6, 9.6, 0.5), (x + 0.6, 6, 0.5), (x - 0.7, 3, 0.58)], 0.16, 'pipe_w', seg=12, flow='water')
            stack_light((x + 1.6, 2.4, 0.2), 0.5)
    with ctx(asset='CWP-01', unit='cw'):
        pipe([(19.6, 3, 1.25), (19.6, 1.4, 3.6), (-3, 1.4, 3.6)], 0.18, 'pipe_w', seg=12, flow='water')
    with ctx(unit='cw'):
        pipe([(-3, 6.4, 3.2), (16, 6.4, 3.2), (16, 12, 3.2), (17.6, 12, 3.2)], 0.18, 'red', seg=12, flow='hot')
    with ctx(asset='VIS-03', unit='cw'):
        box((22, -0.5, 0), (0.12, 0.12, 4.6), 'dark', bevel=0)
        camera((22, -0.3, 4.5), (21.5, 3, 0.6), arm=False)
    # process chiller
    with ctx(asset='CH-01', unit='ch'), xf((26.5, -6, 0), 0, 1.0):
        box((2.5, 0, 0), (5.4, 2.0, 0.2), 'dark', bevel=0.02)
        with ctx(heat='evap'):
            cyl((0, -0.5, 0.75), (5, -0.5, 0.75), 0.5, 'insul', seg=24)
        with ctx(heat='cond'):
            cyl((0, 0.55, 0.8), (5, 0.55, 0.8), 0.52, 'machine2', seg=24)
        with ctx(heat='chc'):
            for x in (1.3, 3.3):
                lathe((x - 0.8, 0.05, 1.85), [(0.0, 0), (0.32, 0.02), (0.34, 0.3), (0.34, 1.0), (0.28, 1.4), (0.0, 1.45)], 'blue', ax=(1, 0, 0), seg=18)
        box((5.3, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((5.3, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
    with ctx(asset='CH-01', unit='ch'):
        pipe([(26.3, -6.5, 0.75), (25.6, -6.5, 0.75), (25.6, -6.6, 4.4), (-3, -6.6, 4.4)], 0.13, 'pipe_w', seg=12, flow='chw')
        box((32.5, -6, 0), (0.12, 0.12, 0.1), 'dark', bevel=0)
        stack_light((31.8, -6.6, 2.1), 0.5)
    # thermic fluid heater with burner, FD and ID fans, stack, expansion tank
    with ctx(asset='TFH-01', unit='tfh'):
        box((40.5, 4, 0), (7.4, 2.8, 0.6), 'dark', bevel=0.03)
        with ctx(heat='tfh'):
            lathe((37, 4, 1.9), [(0.0, -0.05), (1.6, 0), (1.7, 0.1), (1.7, 6.9), (1.6, 7.0), (0.0, 7.05)], 'pipe_o', ax=(1, 0, 0), seg=28)
            for k in range(5):
                lathe((37.6 + k * 1.4, 4, 1.9), [(1.74, 0), (1.74, 0.12)], 'struct', ax=(1, 0, 0), seg=28)
        with ctx(cut='inner', heat='flame'):
            lathe((37.3, 4, 1.9), [(0.0, 0), (0.6, 0.6), (0.7, 3.5), (0.0, 5.0)], 'glow', ax=(1, 0, 0), seg=16)
        box((35.6, 4, 0.6), (1.2, 1.6, 2.4), 'machine', bevel=0.04)          # burner
        cabinet((38, 6.2, 0), (1.6, 0.6, 2.0), 'machine', rot=PI)
        with xf((40, 9, 5)):
            vtank(0.8, 1.6, 'white', roof=0.2)
        for (x, y) in ((39.4, 8.4), (40.6, 8.4), (39.4, 9.6), (40.6, 9.6)):
            box((x, y, 0), (0.12, 0.12, 5.0), 'struct', bevel=0)
        box((40, 9, 4.9), (1.6, 1.6, 0.12), 'struct', bevel=0)
        pipe([(40, 8.2, 5.4), (40, 5.6, 3.6)], 0.06, 'pipe_o', seg=8)
        pipe([(44.2, 3.0, 2.8), (44.2, -2, 5.2), (-3, -2, 5.2)], 0.14, 'pipe_o', seg=10, flow='oil')
        pipe([(-3, -3, 5.6), (34, -3, 5.6), (34, 4, 3.5), (35, 4, 3.5)], 0.14, 'pipe_o', seg=10, flow='oil')
        with xf((42, 0.6, 0), PI / 2):
            pump(0, 0.8, 'red')
        stack_light((36, 3.0, 3.0), 0.5)
    with ctx(asset='FDF-01', unit='tfh'), xf((33, 0, 0), PI / 2, 0.8):
        fan_c(0, 1.0, 'FDF-01.fan')
    with ctx(asset='FDF-01', unit='tfh'):
        duct([(33, 0.8, 1.0), (33, 4, 1.4), (35, 4, 1.4)], 0.6, 0.6, 'alu', flow='air')
    with ctx(asset='IDF-01', unit='tfh'), xf((47, 4, 0), 0, 1.0):
        fan_c(0, 1.0, 'IDF-01.fan', 'gearbox')
    with ctx(asset='IDF-01', unit='tfh'):
        duct([(44.1, 4, 1.9), (46.6, 4, 1.9)], 0.8, 0.8, 'steel', flow='gas')
        duct([(48.0, 4, 1.7), (51.2, 4, 1.7)], 0.8, 0.8, 'steel', flow='gas')
    with ctx(asset='IDF-01', unit='stack'), xf((52, 4, 0)):
        chimney(14, 0.8)


# ---------------------------------------------------------------- electrical
def pcc_row(a, x0, y, n, inner=True):
    with ctx(asset=a, unit='lt'), xf((x0, y, 0)):
        switchboard(n, 0.9, 1.4, 2.3, 'machine', inner=('bb_r', 'bb_y', 'bb_b') if inner else None)


def area_elec():
    pad(-8, -15, 58, 14)
    shed(-3, -11, 8, -2, 5, 'ht', doors=(('n', 2.5, 2, 3),), windows=False)
    with ctx(asset='HT-01', unit='ht'), xf((0, -6.5, 0)):
        switchboard(6, 0.8, 1.6, 2.4, 'navy', inner=('ht', 'ht', 'ht'))
    with ctx(asset='HT-01', unit='ht'):
        pipe([(-7, -6.5, 0.3), (-0.8, -6.5, 0.3)], 0.12, 'dark', seg=8, flow='power')
        stack_light((5.0, -7.4, 2.4), 0.5)
    for a, y, s in (('TR-01', -7.0, 1.5), ('TR-02', 1.0, 1.3)):
        with ctx(asset=a, unit='tr', heat='xfmr'), xf((14, y, 0), 0, s):
            transformer(1.0)
        with ctx(asset=a, unit='tr'):
            pipe([(4.5, -6.5, 0.3), (10, y, 0.3), (12.0, y, 0.3)], 0.1, 'dark', seg=8, flow='power')
            duct([(15.9, y, 3.2), (18, y, 3.6), (21.4, y, 3.6), (21.4, -4, 2.5)], 0.5, 0.3, 'alu', flow='power')
        fence([(11.0, y - 2.4), (17.2, y - 2.4), (17.2, y + 2.4), (11.0, y + 2.4), (11.0, y - 2.4)], 1.8, 'struct')
    shed(20, -10, 42, 8, 5, 'lt', doors=(('s', 38, 2.5, 3),), windows=False)
    pcc_row('PCC-01', 22, -4, 16)
    pcc_row('MCC-01', 22, 2, 7)
    pcc_row('MCC-02', 29, 2, 5)
    pcc_row('APFC-01', 35, 2, 4, inner=False)
    with ctx(asset='VIS-01', unit='lt'):
        box((29, -9.2, 0), (0.12, 0.12, 4.3), 'dark', bevel=0)
        obox((29, -9.2, 4.2), (29, -8.8, 4.2), 0.08, 0.08, 'dark')
        camera((29, -8.8, 4.1), (29, -4, 1.6), arm=False)
    with ctx(asset='DG-01', unit='dg', heat='dg'), xf((50, -5, 0)):
        dg_set('DG-01')
    with ctx(asset='DG-01', unit='dg'):
        pipe([(46.8, -5, 1.4), (42.2, -5, 1.4)], 0.14, 'dark', seg=8, flow='power')
        stack_light((52.8, -6.2, 2.7), 0.5)
    with ctx(asset='UPS-01', unit='ups'):
        cabinet((48, 4, 0), (2.4, 1.0, 2.0), 'machine')
        with ctx(heat='batt'):
            for r in range(2):
                yy = 2.6 + r * 2.4
                box((51.5, yy, 0), (2.6, 0.9, 0.08), 'dark', bevel=0)
                for lvl in range(4):
                    box((51.5, yy, 0.1 + lvl * 0.44), (2.5, 0.85, 0.04), 'struct', bevel=0)
                    for k in range(8):
                        box((50.4 + k * 0.31, yy, 0.14 + lvl * 0.44), (0.26, 0.7, 0.28), 'navy', bevel=0.01)
                for sx in (-1, 1):
                    box((51.5 + sx * 1.28, yy, 0), (0.05, 0.85, 1.85), 'struct', bevel=0)
        pipe([(46.8, 4, 1.2), (42.2, 4, 1.2)], 0.08, 'dark', seg=8, flow='power')
        stack_light((49.0, 3.5, 2.0), 0.5)


AREAS = {'plant': area_plant, 'util': area_util, 'elec': area_elec}
VIEWS = {
    'plant': {'a': ((-14, -40, 32), (20, 0, 1), 32), 'b': ((2, -16, 6), (8, -8, 1.5), 32)},
    'util': {'a': ((-6, -34, 30), (26, 3, 1), 32)},
    'elec': {'a': ((-6, -34, 28), (26, -2, 1), 32)},
}

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = argv[argv.index('--area') + 1] if '--area' in argv else 'plant'
    run(lambda args: AREAS[area](), VIEWS[area], f'cmms-{area}.glb')
