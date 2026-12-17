"""Forge shop twins (digital logbook demo), built with Blender (bpy): one GLB per board.

    python web/scripts/blender/logbook.py --board forge|util --out web/public/models/logbook-<board>.glb [--pack] [--renders DIR]

Same layouts and asset ids as the old procedural twins (logbook-twin.jsx, demos/logbook.js):
  forge   the forge shop: billet yard and shear BS-01, two press lines (induction heater IH, forging press FP, trimming
          press TP, flywheels turn while the press strokes), the harden HF-01, quench QT-01 and temper TF-01 line on one
          mesh belt (cutaway opens the furnaces and shows the forgings glowing), shot blast SB-01, magnetic particle
          crack detection MPI-01 and the machining cell CNC-01, CNC-02, VMC-01
  util    utilities and lab: 11 kV incomer EM-01, air compressor AC-01 in its house, two-cell cooling tower CT-01 with
          its pump, and the metallurgy lab with the spectrometer SPM-01, hardness tester HBT-01 and CMM-01
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import box, cyl, lathe, pipe, ctx, xf  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, tree, transformer, bushing, lattice_post, cabinet, tank_v,  # noqa: E402
                          shed, motor, pump_h, tower_cell, pole_line)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
BOARD = args[args.index('--board') + 1] if '--board' in args else 'forge'

LINES = [dict(y=-6.0, fp='FP-01', tp='TP-01', ih='IH-01', h=7.0, col='green'),
         dict(y=6.0, fp='FP-02', tp='TP-02', ih='IH-02', h=8.5, col='teal')]
XH, XF, XT = -12.0, 3.0, 10.0
HF, QT, TF = (18.0, 30.0), (31.0, 35.0), (37.0, 49.0)
CELL = [('CNC-01', 'lathe', -7.0), ('CNC-02', 'lathe', -2.0), ('VMC-01', 'vmc', 3.0)]


def conveyor(p0, p1, z, w=0.7, flow=None):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    ang = math.atan2(y1 - y0, x1 - x0)
    with xf(((x0 + x1) / 2, (y0 + y1) / 2, 0), ang):
        box((0, 0, z), (L, w, 0.14), 'dark', bevel=0.01, **({'flow': flow} if flow else {}))
        for s in (-1, 1):
            box((0, s * w / 2, z - 0.05), (L, 0.06, 0.24), 'yellow', bevel=0)
        n = max(1, int(L / 2.5))
        for k in range(n + 1):
            for s in (-1, 1):
                box((-L / 2 + k * L / n, s * w * 0.4, 0), (0.08, 0.08, z), 'struct', bevel=0)


# ================================================================ forge shop
def billet_yard():
    with ctx(unit='yard', asset=None):
        for r in range(3):
            for k in range(6):
                y = -9 + r * 3 + k * 0.4
                z = 0.25 + (k % 2) * 0.3
                cyl((-32.0, y, z), (-24.0, y, z), 0.2, 'steel', seg=8)
            for x in (-31.0, -25.0):
                box((x, -9 + r * 3 + 1.0, 0), (0.3, 2.8, 0.1), 'struct', bevel=0)
    with ctx(unit='BS-01', asset='BS-01'):
        box((-20.0, 0, 0), (3.0, 2.4, 2.6), 'green', bevel=0.05)
        box((-20.0, 0, 2.6), (1.2, 1.6, 1.4), 'dark', bevel=0.04)                     # shear cylinder
        box((-20.0, 1.9, 0), (1.6, 1.2, 1.2), 'blue', bevel=0.03)                     # hydraulic power pack
        motor((-20.6, 1.9, 1.5), (1, 0, 0), 0.8, 0.25)
        conveyor((-25.0, 0.0), (-21.6, 0.0), 0.9, 0.8)
    for ln in LINES:
        with ctx(unit='BS-01', asset=ln['ih']):
            conveyor((-18.4, 0.0), (XH - 3.4, ln['y']), 0.9, 0.6)


def induction_heater(a, y):
    """Billet induction heater: feed table, coil line in a cabinet (cutaway: copper coils and the glowing billets),
    power cabinet and water skid; exit chute towards the press."""
    with ctx(unit=a, asset=a):
        box((XH, y, 0), (7.0, 1.8, 0.8), 'dark', bevel=0.03)
        with ctx(cut='cover'):
            box((XH, y, 0.8), (6.0, 1.6, 1.2), 'cabinet', bevel=0.04, heat='ih')
        with ctx(cut='inner'):
            for k in range(8):
                lathe((XH - 2.6 + k * 0.7, y, 1.4), [(0.3, 0), (0.42, 0), (0.42, 0.5), (0.3, 0.5)], 'copper', ax=(1, 0, 0), seg=16, heat='coil')
            cyl((XH - 3.0, y, 1.4), (XH + 3.0, y, 1.4), 0.09, 'hot', seg=8, heat='ih')
        cabinet((XH - 1.0, y + 1.9 * (1 if y > 0 else -1), 0), (3.2, 1.0, 2.2), face=(0, 1 if y < 0 else -1))   # power
        box((XH + 2.0, y + 1.9 * (1 if y > 0 else -1), 0), (1.4, 1.0, 1.4), 'blue', bevel=0.03)                  # water skid
        pipe([(XH + 3.2, y, 1.4), (XH + 4.4, y, 0.95)], 0.12, 'steel', seg=8)                                # exit chute


def press(a, x, y, h, col, w=3.6, d=3.0, flywheel=True):
    """Straight-side mechanical press: bed in a pit, two uprights, crown with the flywheel and motor, slide and die
    set (heat 'die'), lubrication and hydraulic overload unit (heat 'oil')."""
    with ctx(unit=a, asset=a):
        box((x, y, -0.2), (w + 1.4, d + 0.8, 0.4), 'concrete2', bevel=0.03)
        box((x, y, 0.2), (w, d, 1.2), col, bevel=0.05)                                    # bed
        for s in (-1, 1):
            box((x + s * (w / 2 - 0.45), y, 1.4), (0.9, d * 0.85, h - 2.6), col, bevel=0.05)   # uprights
        box((x, y, h - 1.2), (w + 0.2, d + 0.1, 1.4), col, bevel=0.06)                    # crown
        box((x, y, h * 0.5), (w - 1.9, d * 0.7, 1.2), 'steel', bevel=0.04)                # slide
        box((x, y, 1.4), (w - 1.9, d * 0.6, 0.5), 'dark', bevel=0.02, heat='die')         # lower die
        box((x, y, h * 0.5 - 0.4), (w - 2.1, d * 0.55, 0.4), 'dark', bevel=0.02, heat='die')
        for s in (-1, 1):
            cyl((x + s * 0.5, y, h - 1.2), (x + s * 0.5, y, h * 0.5 + 1.2), 0.18, 'galv', seg=10)  # connecting rods
        fy = y + (d / 2 + 0.35) * (1 if y > 0 else -1)
        motor((x - w / 2 + 0.2, y, h + 0.2), (1, 0, 0), 1.2, 0.35)
        if flywheel:
            with ctx(spin='z:2.4', origin=(x + w / 2 - 0.6, fy, h - 0.3), name=f'{a}.flywheel'):
                cyl((x + w / 2 - 0.6, fy - 0.25, h - 0.3), (x + w / 2 - 0.6, fy + 0.25, h - 0.3), 1.1, 'dark', seg=24)
                for k in range(4):
                    t = k * math.pi / 2
                    box((x + w / 2 - 0.6 + 0.55 * math.cos(t), fy + 0.27 * (1 if y > 0 else -1), h - 0.3 + 0.55 * math.sin(t) - 0.08), (0.9 * abs(math.cos(t)) + 0.16, 0.04, 0.9 * abs(math.sin(t)) + 0.16), 'yellow', bevel=0)
        box((x + 1.8, y + 3.2 * (1 if y > 0 else -1), 0), (2.4, 1.6, 1.8), 'steel', bevel=0.04, heat='oil')   # hydraulic and lube unit
        cabinet((x - 1.6, y + 3.0 * (1 if y > 0 else -1), 0), (1.4, 0.7, 2.0), face=(0, -1 if y > 0 else 1), vents=False)
        box((x + w / 2 + 0.2, y - 1.6 * (1 if y > 0 else -1), h - 0.6), (0.25, 0.25, 0.9), 'dark', bevel=0)   # stack light post
        box((x + w / 2 + 0.2, y - 1.6 * (1 if y > 0 else -1), h + 0.3), (0.3, 0.3, 0.5), 'led', bevel=0)


def press_lines():
    for ln in LINES:
        y = ln['y']
        induction_heater(ln['ih'], y)
        press(ln['fp'], XF, y, ln['h'], ln['col'], w=4.2, d=3.4)
        press(ln['tp'], XT, y, 5.0, 'blue', w=3.0, d=2.4)
        with ctx(unit=ln['tp'], asset=ln['tp']):
            conveyor((XT + 2.0, y), (HF[0] - 0.5, y * 0.2), 0.9, 0.7)
            s = 1 if y > 0 else -1
            pipe([((XF + XT) / 2, y - 1.8 * s, 0), ((XF + XT) / 2, y - 1.8 * s, 3.4), (XF + 0.6, y - 0.4 * s, 3.4)], 0.14, 'orange', seg=8, bend=0.3)   # transfer manipulator


def ht_line():
    with ctx(unit='ht', asset=None):
        box(((HF[0] + TF[1]) / 2, 0, 0), (TF[1] - HF[0] + 2, 1.6, 0.8), 'dark', bevel=0.02)          # mesh belt
        box(((HF[0] + TF[1]) / 2, 0, 0.8), (TF[1] - HF[0] + 2, 1.2, 0.04), 'galv', bevel=0)
    with ctx(unit='ht', asset='HF-01'):
        x0, x1 = HF
        with ctx(cut='cover'):
            box(((x0 + x1) / 2, 0, 0.8), (x1 - x0, 3.0, 3.2), 'orange', bevel=0.06, heat='hf')
            for k in range(5):
                box((x0 + 1.4 + k * 2.3, 0, 4.0), (0.3, 3.1, 0.2), 'dark', bevel=0)
        with ctx(cut='inner'):
            box(((x0 + x1) / 2, 0, 0.84), (x1 - x0 - 0.4, 2.4, 0.1), 'concrete', bevel=0)
            for k in range(6):
                box((x0 + 1.5 + k * 1.8, 0, 3.0), (0.25, 2.4, 0.25), 'hot', bevel=0, heat='hf')     # radiant tubes
        for k in range(5):
            cyl((x0 + 1.4 + k * 2.3, -1.5, 3.2), (x0 + 1.4 + k * 2.3, -2.2, 3.2), 0.18, 'orange', seg=8)  # burners
        lathe((x0 + 2.0, 1.0, 4.0), [(0.4, 0), (0.35, 4.0), (0.4, 4.1)], 'steel', seg=14)              # flue
        cabinet((x0 + 4.0, -3.2, 0), (2.4, 0.8, 2.2))
        for k in range(5):
            box((x0 + 1.6 + k * 2.2, (k % 2 - 0.5) * 0.7, 0.86), (0.7, 0.5, 0.35), 'hot', bevel=0.02, heat='fgh', cut='inner')
    with ctx(unit='ht', asset='QT-01'):
        x0, x1 = QT
        box(((x0 + x1) / 2, 0, 0), (x1 - x0, 3.4, 2.0), 'struct', bevel=0.04, heat='qt')
        box(((x0 + x1) / 2, 0, 1.9), (x1 - x0 - 0.3, 3.1, 0.06), 'black', bevel=0, heat='qt')          # oil surface
        motor((x0 + 1.0, 1.9, 1.6), (0, 0, 1), 0.9, 0.3)
        tilted_conv = [((x1 - 0.6, 0, 2.0), (x1 + 1.2, 0, 0.9))]
        for p0, p1 in tilted_conv:
            pipe([p0, p1], 0.3, 'galv', seg=6)
        box((x1 + 0.5, -2.6, 0), (1.6, 1.4, 1.4), 'blue', bevel=0.03)                                 # oil cooler
    with ctx(unit='ht', asset='TF-01'):
        x0, x1 = TF
        with ctx(cut='cover'):
            box(((x0 + x1) / 2, 0, 0.8), (x1 - x0, 3.0, 2.8), 'redband', bevel=0.06, heat='tf')
        with ctx(cut='inner'):
            for k in range(5):
                box((x0 + 1.4 + k * 2.3, (k % 2 - 0.5) * 0.7, 0.86), (0.7, 0.5, 0.35), 'steel', bevel=0.02, heat='fgt')
        for k in range(3):
            box((x0 + 2.0 + k * 4.0, 0, 3.6), (1.2, 1.2, 0.6), 'steel', bevel=0.03)                       # recirculation fans
        cabinet((x0 + 3.0, -2.4, 0), (2.0, 0.8, 2.0))


def finishing():
    with ctx(unit='fin', asset='SB-01'):
        box((55.0, -7.0, 0), (4.0, 3.4, 4.0), 'galv', bevel=0.05)
        box((55.0, -5.28, 0.9), (2.0, 0.06, 1.6), 'dark', bevel=0)
        tank_v((55.0, -10.6, 0), 0.8, 4.4, mat='white', roof=0.3, legs=1.2, cone=0.8)                   # dust collector
        pipe([(55.0, -8.7, 4.0), (55.0, -9.8, 5.2), (55.0, -10.6, 5.9)], 0.22, 'steel', seg=8, bend=0.4)
        conveyor((TF[1] + 1.0, 0.0), (53.0, -5.0), 0.9, 0.7)
    with ctx(unit='fin', asset='MPI-01'):
        with ctx(cut='cover'):
            box((55.0, 6.0, 0), (4.4, 3.6, 3.0), 'cabdark', bevel=0.05)
        with ctx(cut='inner'):
            box((55.0, 6.0, 0.8), (2.4, 0.8, 0.8), 'blue', bevel=0.03)                                   # head and tail stock
            box((55.0, 6.0, 2.6), (1.2, 0.3, 0.1), 'led', bevel=0)                                       # UV lamp
        conveyor((55.0, -4.8), (55.0, 3.8), 0.9, 0.7)
    for a, kind, y in CELL:
        with ctx(unit='cell', asset=a):
            cnc(65.0, y, kind)
    with ctx(unit='cell', asset='CNC-01'):
        conveyor((57.6, 6.0), (62.0, 6.0), 0.9, 0.6)


def cnc(x, y, kind):
    """CNC lathe or VMC enclosure: base, sheet metal guard with a sliding window, control pendant, chip conveyor."""
    box((x, y, 0), (2.4, 3.0, 0.5), 'dark', bevel=0.03)
    box((x, y, 0.5), (2.3, 2.9, 2.1 if kind == 'lathe' else 2.4), 'cabinet', bevel=0.06)
    box((x - 1.17, y - 0.3, 1.0), (0.04, 1.4, 1.0), 'glass', bevel=0)
    box((x - 1.25, y + 1.1, 1.2), (0.12, 0.5, 0.6), 'dark', bevel=0.02)
    box((x + 0.4, y - 1.7, 0), (0.6, 0.5, 1.0), 'blue', bevel=0.02)
    if kind == 'vmc':
        box((x + 0.5, y, 2.9), (0.8, 0.9, 1.0), 'cabinet', bevel=0.04)


def build_forge():
    mats()
    ground(-40, -18, 78, 20, 'lawn')
    pad(-38, -16, 76, 16, 'paving', h=0.04)
    road((-34, 14), (-34, 20), 6.0)                     # billet delivery to the yard
    shed(-34, -12, 72, 12, 11.0, ridge=1.0, bay=10.6, door=(-30, 5, 5), unit='shop')
    billet_yard()
    press_lines()
    ht_line()
    finishing()


# ================================================================ utilities and lab
def build_util():
    mats()
    ground(-16, -16, 44, 18, 'lawn')
    pad(-12, -13, 41, 15, 'paving', h=0.04)
    for p in ((-14, 15), (42, -14)):
        tree(p, 1.0)
    with ctx(unit='em', asset='EM-01'):
        pad(-11, -10, -1, 4, 'gravel')
        transformer((-5.0, -6.0, 0.0), s=0.8, rot=math.pi / 2, heat='tx')
        for k in range(3):
            lattice_post((-9.5, -7.2 + k * 1.2), 5.4, w=0.4)
            bushing((-9.5, -7.2 + k * 1.2, 5.4), 0.9, 0.12, seg=8)
        for k in range(5):
            cabinet((-8.0 + k * 1.0, 1.4, 0), (0.95, 1.2, 2.2), face=(0, -1))
        box((-6.0, 1.4, 2.2), (5.4, 1.4, 0.12), 'coping', bevel=0)
        pipe([(-3.4, -6.0, 2.6), (-3.0, -6.0, 2.6), (-3.0, 0.6, 2.6), (-3.0, 0.6, 2.3)], 0.2, 'yellow', seg=8, bend=0.4, flow='power')
    with ctx(unit='em', asset=None):
        pole_line([(-14.0, -7.2), (-9.5, -7.2)], h=7.0, flow='power')
    shed(2, -10, 12, -2, 5.0, ridge=0.4, bay=5, door=(5, 2.4, 3), unit='ac')
    with ctx(unit='ac', asset='AC-01'):
        box((6.0, -6.0, 0), (3.6, 1.8, 2.0), 'blue', bevel=0.06, heat='ac')                             # screw compressor package
        box((6.0, -6.92, 0.5), (2.0, 0.04, 1.0), 'louvre', bevel=0)
        box((9.0, -4.0, 0), (1.0, 1.2, 1.6), 'cabinet', bevel=0.03)                                     # dryer
        tank_v((9.4, -8.0, 0), 0.6, 2.2, mat='galv', roof=0.3, legs=0.3)                                # receiver
        pipe([(7.8, -6.0, 1.6), (9.4, -6.0, 3.4), (14.0, -6.0, 3.4), (14.0, 8.0, 3.4)], 0.1, 'blue', seg=8, bend=0.4, flow='air')
    with ctx(unit='ct'):
        tower_cell('CT-01', 16.0, -6.0, w=4.4, d=4.4, h=3.6, heat='ct', spin=2.4, unit='ct')
        tower_cell('CT-01', 21.0, -6.0, w=4.4, d=4.4, h=3.6, heat='ct', spin=2.4, unit='ct')
    with ctx(unit='ct', asset='CT-01'):
        pump_h((17.0, -1.0, 0.0), s=1.0)
        pipe([(19.6, -1.0, 0.7), (26.0, -1.0, 0.7), (26.0, 10.0, 0.7)], 0.16, 'blue', seg=10, bend=0.4, flow='water')
        pipe([(27.0, 10.0, 1.2), (27.0, -6.0, 1.2), (27.0, -6.0, 4.8), (23.4, -6.0, 4.8)], 0.16, 'orange', seg=10, bend=0.4, flow='hot')
    shed(0, 3, 24, 12, 4.5, ridge=0.3, bay=6, door=(8, 2, 2.6), unit='lab')
    with ctx(unit='lab', asset='SPM-01'):
        box((4.0, 7.5, 0), (2.6, 1.4, 1.2), 'cabinet', bevel=0.04)
        box((4.0, 7.5, 1.2), (1.2, 1.0, 0.6), 'blue', bevel=0.03)
        tank_v((5.8, 8.8, 0), 0.22, 1.4, mat='galv', roof=0.1, seg=12)                                 # argon cylinder
    with ctx(unit='lab', asset='HBT-01'):
        box((10.0, 7.5, 0), (1.6, 1.4, 0.9), 'cabinet', bevel=0.03)                                     # bench
        box((10.0, 7.5, 0.9), (0.8, 0.9, 0.4), 'blue', bevel=0.03)
        box((10.0, 7.85, 1.3), (0.6, 0.3, 1.2), 'blue', bevel=0.03)
        box((10.0, 7.5, 2.5), (0.7, 0.9, 0.35), 'blue', bevel=0.03)
        cyl((10.0, 7.4, 2.5), (10.0, 7.4, 1.6), 0.06, 'steel', seg=8)
    with ctx(unit='lab', asset='CMM-01'):
        box((18.0, 7.5, 0), (4.4, 3.0, 0.9), 'dark', bevel=0.03)                                        # granite table
        for y in (6.2, 8.8):
            box((16.2, y, 0.9), (0.3, 0.3, 2.0), 'white', bevel=0.02)
        box((16.2, 7.5, 2.9), (0.4, 3.0, 0.3), 'white', bevel=0.02)
        cyl((16.2, 7.5, 2.9), (16.2, 7.5, 1.4), 0.08, 'steel', seg=8)
        box((20.5, 7.5, 0.9), (1.0, 1.0, 0.5), 'orange', bevel=0.02)                                    # part on the table
        cabinet((21.5, 10.6, 0), (1.2, 0.6, 1.4), face=(0, -1), vents=False)


VIEWS = {
    'forge': {
        'overview': ((-40, -70, 50), (18, 0, 0), 32),
        'lines': ((-22, -30, 16), (2, 0, 2), 30),
        'ht': ((22, -28, 18), (34, 0, 1), 30),
    },
    'util': {
        'overview': ((-20, -45, 30), (12, 0, 0), 30),
        'lab': ((4, -14, 16), (12, 7, 0.5), 30),
    },
}

if __name__ == '__main__':
    run(build_forge if BOARD == 'forge' else build_util, VIEWS[BOARD], f'logbook-{BOARD}.glb')
