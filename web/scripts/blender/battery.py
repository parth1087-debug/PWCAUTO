"""LFP cell gigafactory twin (Urjavan Cell Technologies, Hosur; fictional), built with Blender (bpy): one GLB for the site.

    python web/scripts/blender/battery.py --out web/public/models/battery.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (battery-twin.jsx, demos/battery.js):
  electrode hall   slurry mixers MIX-C1/MIX-A1, coaters COAT-01..03 (unwinder, slot die, dryer oven, beta gauge,
                   rewinder; the AOI-C2 camera on line 2), calenders CAL-01/02, slitters SLT-01/02
  NMP recovery     NMP-01 outside: condenser, distillation column and tank, exhaust duct from the ovens
  dry rooms        DR-1 (stackers STK-01..03, tab welder UTW-01) and DR-2 (sealer LSW-01, filler FIL-01) as clean
                   rooms inside one shed; desiccant dehumidifiers DH-01/02 outside with supply ducts
  formation        six banks of cycler racks FORM-B1..B6, ageing room AGE-01 (cutaway: shelves of cells), grader GRD-01
  module line      LWM-01 laser welding cell on the module conveyor, EOL-01 test stations
  utilities        chillers CH-01/02, oil-free compressor AC-01 with dryer and receiver, 110 kV incomer GRID-01
Buildings open in cutaway (roof off, near walls hide). `heat` keys are resolved by the board's heat table.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import box, cyl, lathe, pipe, duct, ctx  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, tree, transformer, bushing, lattice_post, cabinet, chiller,  # noqa: E402
                          tank_v, shed, motor)

BANKS = ['FORM-B1', 'FORM-B2', 'FORM-B3', 'FORM-B4', 'FORM-B5', 'FORM-B6']
COATERS = [('COAT-01', -19.0), ('COAT-02', -12.0), ('COAT-03', -5.0)]
STK = [('STK-01', 3.0), ('STK-02', 8.0), ('STK-03', 13.0)]


def roll_y(x, y, z, r, w, mat='steel', seg=20):
    """Roll or shaft along y."""
    cyl((x, y - w / 2, z), (x, y + w / 2, z), r, mat, seg=seg)


def frame_legs(x0, x1, y, w, h, mat='struct'):
    for x in (x0, x1):
        for s in (-1, 1):
            box((x, y + s * w / 2, 0), (0.15, 0.15, h), mat, bevel=0)


# ================================================================ electrode hall
def mixer(asset, x, y):
    """Planetary vacuum mixer: vessel on a stand, lid with the gearbox and motor, lift column, powder hopper above."""
    with ctx(asset=asset, unit='elec'):
        box((x, y, 0), (3.6, 3.6, 0.2), 'concrete', bevel=0.03)
        tank_v((x, y, 0.2), 1.3, 2.4, mat='white', roof=0.2, legs=1.2, cone=0.6, seg=28)
        box((x, y, 4.0), (2.2, 2.2, 0.6), 'blue', bevel=0.05)                     # gearbox on the lid
        motor((x, y, 4.6), (0, 0, 1), 0.9, 0.32, mat='blue')
        box((x + 1.7, y, 0.2), (0.4, 0.4, 4.8), 'cabinet', bevel=0.03)          # lift column
        lathe((x - 0.6, y, 5.6), [(0.15, 0), (0.7, 0.9), (0.7, 1.8), (0.0, 1.9)], 'steel', seg=16)   # powder hopper
        pipe([(x - 0.6, y, 5.6), (x - 0.6, y, 4.6)], 0.1, 'steel', seg=8)
        cabinet((x, y + 2.3, 0.2), (1.2, 0.5, 1.8), face=(0, 1), vents=False)


def coater(asset, y, x0=-56.0, ln=30.0, aoi=None):
    """Roll-to-roll coater along +x: unwinder, slot die on a backing roll, dryer oven (heat 'oven'), beta gauge
    O-frame, rewinder; exhaust duct from the oven roof to the NMP header."""
    with ctx(asset=asset, unit='elec'):
        box((x0 + ln / 2 + 3, y, 0), (ln + 9, 3.4, 0.12), 'floor', bevel=0)
        # unwinder
        box((x0, y, 0), (1.4, 2.8, 0.4), 'dark', bevel=0.02)
        for s in (-1, 1):
            box((x0, y + s * 1.3, 0.4), (0.5, 0.2, 1.4), 'white', bevel=0.02)
        roll_y(x0, y, 1.6, 0.75, 2.4, 'copper' if asset != 'COAT-03' else 'steel')
        # slot die station
        box((x0 + 2.4, y, 0), (1.8, 2.8, 1.2), 'white', bevel=0.03)
        roll_y(x0 + 2.4, y, 1.6, 0.4, 2.4)
        box((x0 + 2.0, y, 1.5), (0.4, 2.2, 0.5), 'dark', bevel=0.02)          # slot die head
        box((x0 + 2.4, y - 1.6, 0), (0.6, 0.4, 1.8), 'cabinet', bevel=0.02)     # slurry pump and filter
        # dryer oven (zones)
        xo = x0 + 4.0 + ln / 2
        box((xo, y, 0), (ln, 2.6, 0.5), 'struct', bevel=0)
        box((xo, y, 0.5), (ln, 2.8, 2.0), 'wall2', bevel=0.04, heat='oven')
        nz = 5
        for k in range(nz + 1):
            box((x0 + 4.0 + k * ln / nz, y, 0.45), (0.12, 2.9, 2.15), 'dark', bevel=0)
        for k in range(nz):
            xz = x0 + 4.0 + (k + 0.5) * ln / nz
            box((xz, y, 2.5), (1.2, 1.2, 0.45), 'steel', bevel=0.02)                 # zone fan
            box((xz + 1.6, y - 1.42, 1.0), (1.0, 0.04, 0.6), 'louvre', bevel=0)
        pipe([(x0 + 4.0 + 0.5 * ln / nz, y, 2.95), (x0 + 4.0 + 0.5 * ln / nz, y, 3.6), (-40.0, y, 3.6)], 0.22, 'steel', seg=10, bend=0.4, flow='gas')
        # beta gauge O-frame and rewinder
        xb = x0 + 4.6 + ln
        box((xb, y, 0), (0.6, 3.2, 0.3), 'dark', bevel=0)
        for s in (-1, 1):
            box((xb, y + s * 1.5, 0.3), (0.4, 0.2, 1.8), 'yellow', bevel=0.02)
        box((xb, y, 2.1), (0.5, 3.2, 0.3), 'yellow', bevel=0.02)
        box((xb, y, 0.9), (0.5, 3.0, 0.2), 'yellow', bevel=0.02)
        box((x0 + 6.6 + ln, y, 0), (1.4, 2.8, 0.4), 'dark', bevel=0.02)
        for s in (-1, 1):
            box((x0 + 6.6 + ln, y + s * 1.3, 0.4), (0.5, 0.2, 1.4), 'white', bevel=0.02)
        roll_y(x0 + 6.6 + ln, y, 1.6, 0.9, 2.4, 'black')
        cabinet((x0 + 5.6 + ln, y + 2.2, 0), (2.4, 0.6, 2.0), face=(0, 1))
    if aoi:
        with ctx(asset=aoi, unit='elec'):
            xa = x0 + 5.5 + ln
            for s in (-1, 1):
                box((xa, y + s * 1.45, 0.3), (0.12, 0.12, 2.3), 'galv', bevel=0)
            box((xa, y, 2.55), (0.3, 3.1, 0.2), 'galv', bevel=0)
            for k in (-0.8, 0.0, 0.8):
                box((xa, y + k, 2.25), (0.3, 0.25, 0.3), 'black', bevel=0.02)


def calender(asset, x, y):
    """Two-high calender: housings, the two 800 mm rolls along y, hydraulic cylinders on top, drive motors."""
    with ctx(asset=asset, unit='elec'):
        box((x, y, 0), (3.2, 4.4, 0.4), 'dark', bevel=0.02)
        for s in (-1, 1):
            box((x, y + s * 1.6, 0.4), (1.6, 0.6, 3.6), 'blue', bevel=0.04)
            cyl((x, y + s * 1.6, 4.0), (x, y + s * 1.6, 4.6), 0.3, 'steel', seg=12)
        roll_y(x, y, 1.6, 0.42, 2.8, 'steel', seg=24)
        roll_y(x, y, 2.5, 0.42, 2.8, 'steel', seg=24)
        motor((x, y + 1.95, 1.6), (0, 1, 0), 1.0, 0.3)
        motor((x, y + 1.95, 2.5), (0, 1, 0), 1.0, 0.3)
        roll_y(x - 2.0, y, 1.5, 0.6, 2.2, 'copper' if asset == 'CAL-01' else 'black')


def slitter(asset, x, y):
    """Rotary knife slitter with unwind and two rewind shafts."""
    with ctx(asset=asset, unit='elec'):
        box((x, y, 0), (2.6, 3.2, 1.2), 'green', bevel=0.04)
        box((x, y, 1.2), (1.2, 2.8, 0.9), 'white', bevel=0.03)
        roll_y(x, y, 1.75, 0.18, 2.6, 'steel', seg=12)                         # knife shaft
        for k in range(6):
            cyl((x, y - 1.0 + k * 0.4, 1.75), (x, y - 0.98 + k * 0.4, 1.75), 0.3, 'galv', seg=14)
        for dx, z in ((0.9, 1.6), (0.9, 2.3)):
            roll_y(x + dx, y, z, 0.3, 2.6, 'black', seg=14)
        cabinet((x - 0.9, y + 1.9, 0), (0.9, 0.5, 1.8), face=(0, 1), vents=False)


def nmp_recovery():
    """NMP-01: condenser coil box, distillation column with platforms, product tank, exhaust header from the ovens."""
    with ctx(asset='NMP-01', unit='nmp'):
        box((-54.0, 11.0, 0), (16.0, 6.0, 0.25), 'concrete', bevel=0.04)
        box((-61.0, 10.0, 0.25), (3.0, 4.0, 4.0), 'cabinet', bevel=0.05, heat='nmp')   # condenser
        for k in range(4):
            box((-59.47, 8.6 + k * 0.9, 1.0), (0.05, 0.5, 2.6), 'louvre', bevel=0)
        lathe((-56.0, 10.0, 0.25), [(0.0, 0), (1.0, 0), (1.0, 12.0), (0.6, 12.6), (0.0, 12.8)], 'white', seg=24)   # column
        for z in (4.0, 8.0, 11.6):
            lathe((-56.0, 10.0, z), [(1.0, 0), (1.9, 0), (1.9, 0.12), (1.0, 0.12)], 'galv', seg=24)
        box((-54.85, 10.0, 0.25), (0.06, 0.5, 12.0), 'yellow', bevel=0)
        tank_v((-50.0, 10.0, 0.25), 1.6, 4.0, mat='white')
        pipe([(-56.0, 9.0, 1.0), (-50.0, 9.0, 1.0)], 0.1, 'steel', seg=8)
        pipe([(-40.0, -19.0, 3.6), (-40.0, 3.0, 3.6), (-40.0, 3.0, 9.6), (-40.0, 5.0, 9.6), (-40.0, 8.0, 7.0), (-59.5, 8.0, 7.0), (-61.0, 9.0, 4.25)],
             0.45, 'steel', seg=12, bend=0.8, flow='gas')
        pipe([(-56.0, 11.5, 12.6), (-56.0, 12.5, 14.5)], 0.25, 'steel', seg=10)         # vent stack


# ================================================================ dry rooms
def clean_room(asset, x0, y0, x1, y1, h=3.6):
    """Dry room enclosure inside the shed: tinted floor, sandwich panel walls (kept in cutaway), airlock on -y."""
    with ctx(asset=asset, unit='dry'):
        box(((x0 + x1) / 2, (y0 + y1) / 2, 0.0), (x1 - x0, y1 - y0, 0.06), 'floor', bevel=0)
        for (c, s) in ((((x0 + x1) / 2, y1), (x1 - x0, 0.12)), ((x0, (y0 + y1) / 2), (0.12, y1 - y0)), ((x1, (y0 + y1) / 2), (0.12, y1 - y0))):
            box((c[0], c[1], 0.06), (s[0], s[1], h), 'white', bevel=0.02)
        xm = (x0 + x1) / 2
        box((x0 + (xm - 1.5 - x0) / 2, y0, 0.06), (xm - 1.5 - x0, 0.12, h), 'white', bevel=0.02)
        box((x1 - (x1 - xm - 1.5) / 2, y0, 0.06), (x1 - xm - 1.5, 0.12, h), 'white', bevel=0.02)
        box((xm, y0 - 1.5, 0.06), (3.0, 3.0, 2.8), 'glass', bevel=0.03)              # airlock
        for s in (-1, 1):
            box((xm + s * 0.6, y0 - 3.02, 0.06), (0.9, 0.06, 2.3), 'cabdark', bevel=0)


def stacker(asset, x, y):
    """Z-fold stacking machine: base, guarded glass enclosure, electrode magazines and separator reel on top."""
    with ctx(asset=asset, unit='dry'):
        box((x, y, 0), (3.2, 4.2, 1.0), 'white', bevel=0.04)
        box((x, y, 1.0), (3.0, 4.0, 1.4), 'glass', bevel=0.02)
        box((x, y, 2.4), (3.2, 4.2, 0.15), 'white', bevel=0.02)
        for dy in (-1.2, 1.2):
            box((x - 0.6, y + dy, 1.0), (0.8, 0.9, 1.0), 'blue', bevel=0.02)
        roll_y(x + 0.8, y, 2.85, 0.35, 0.6, 'white', seg=16)
        box((x + 1.9, y, 0), (0.6, 0.8, 1.7), 'cabinet', bevel=0.02)


def conveyor(p0, p1, z, w=0.8, flow='product'):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    along = abs(x1 - x0) >= abs(y1 - y0)
    s = (L + w, w, 0.12) if along else (w, L + w, 0.12)
    box(((x0 + x1) / 2, (y0 + y1) / 2, z), s, 'dark', bevel=0.01, flow=flow)
    n = max(1, int(L / 2.5))
    for k in range(n + 1):
        t = k / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for o in (-1, 1):
            box((x + (0 if along else o * w * 0.4), y + (o * w * 0.4 if along else 0), 0), (0.08, 0.08, z), 'struct', bevel=0)


def dehumidifier(asset, x):
    """Desiccant wheel dehumidifier outside the dry block: casing, wheel housing, reactivation heater, supply duct."""
    with ctx(asset=asset, unit='dry'):
        box((x, 6.2, 0), (7.0, 3.4, 0.25), 'concrete', bevel=0.03)
        box((x, 6.2, 0.25), (6.0, 3.0, 2.8), 'wall2', bevel=0.05)
        lathe((x - 1.2, 6.2, 1.7), [(0.0, -1.7), (1.25, -1.7), (1.25, 1.7), (0.0, 1.7)], 'steel', ax=(0, 1, 0), seg=24)   # wheel
        box((x + 1.6, 6.2, 0.25), (1.4, 3.1, 2.4), 'orange', bevel=0.03, heat='dh')    # reactivation heater
        box((x - 2.6, 4.66, 0.6), (0.9, 0.05, 1.6), 'louvre', bevel=0)
        motor((x + 2.6, 7.2, 3.05), (0, 0, 1), 0.6, 0.25)
        duct([(x, 4.9, 2.4), (x, 3.0, 2.4), (x, 3.0, 4.6), (x, -6.0, 4.6)], 0.8, 0.6, 'galv', bend=0.5, flow='air')


# ================================================================ formation and modules
def cycler_bank(asset, y):
    """Row of ten formation cycler racks: rack cabinet with tray rows and a status light, cable tray above."""
    with ctx(asset=asset, unit='form'):
        for r in range(10):
            x = 40.0 + r * 2.2
            box((x, y, 0), (1.9, 1.1, 2.4), 'cabinet', bevel=0.03, heat='cyc')
            for k in range(5):
                box((x, y - 0.56, 0.3 + k * 0.42), (1.7, 0.03, 0.25), 'cabdark', bevel=0)
            box((x + 0.7, y - 0.57, 2.25), (0.15, 0.03, 0.08), 'led', bevel=0)
        box((50.0, y, 2.9), (22.0, 0.5, 0.12), 'galv', bevel=0)


def ageing_room():
    """AGE-01: insulated panel room (cover) with shelves of cell trays inside (heat 'age')."""
    with ctx(asset='AGE-01', unit='form'):
        box((66.0, -16.0, 0), (8.0, 10.0, 0.08), 'floor', bevel=0)
        with ctx(cut='cover'):
            box((66.0, -16.0, 0.08), (8.0, 10.0, 3.2), 'yellow', bevel=0.05, heat='age')
        with ctx(cut='inner'):
            for k in range(3):
                for z in (0.3, 1.0, 1.7, 2.4):
                    box((63.6 + k * 2.4, -16.0, z), (1.4, 8.6, 0.5), 'cabdark', bevel=0, heat='age')
        box((66.0, -10.95, 0.08), (1.6, 0.1, 2.4), 'cabdark', bevel=0)


def grader():
    with ctx(asset='GRD-01', unit='form'):
        box((66.0, -4.0, 0), (8.0, 4.0, 1.0), 'white', bevel=0.04)
        box((66.0, -4.0, 1.0), (7.6, 3.6, 1.2), 'glass', bevel=0.02)
        box((66.0, -4.0, 2.2), (8.0, 4.0, 0.15), 'white', bevel=0.02)
        for k in range(4):
            box((63.4 + k * 1.7, -4.0, 1.0), (0.8, 2.4, 0.6), 'blue', bevel=0.02)
        conveyor((61.0, -7.2), (71.0, -7.2), 0.9, w=0.6)


def module_line():
    with ctx(unit='pack'):
        with ctx(asset='LWM-01'):
            conveyor((40.0, 17.0), (68.0, 17.0), 0.9, w=1.4)
            for k in range(8):
                box((41.5 + k * 3.4, 17.0, 1.02), (1.1, 0.8, 0.5), 'blue', bevel=0.02)      # modules on the line
            box((48.0, 17.0, 0), (4.4, 4.4, 0.2), 'dark', bevel=0.02)
            box((48.0, 17.0, 0.2), (4.0, 4.0, 2.8), 'glass', bevel=0.03)               # laser safety cell
            box((48.0, 17.0, 3.0), (4.4, 4.4, 0.2), 'cabinet', bevel=0.02)
            box((48.0, 17.0, 3.2), (1.0, 1.0, 1.2), 'dark', bevel=0.03)                # laser head and scanner
            cabinet((51.0, 20.0, 0), (1.4, 0.8, 2.0), face=(0, 1))                     # laser source
        with ctx(asset='EOL-01'):
            box((62.0, 17.0, 0), (5.0, 4.0, 2.4), 'cabinet', bevel=0.04)
            box((62.0, 14.98, 0.9), (3.0, 0.05, 1.0), 'glass', bevel=0)
            for k in range(3):
                cabinet((64.0 + k * 2.0, 22.0, 0), (1.6, 1.2, 1.4), face=(0, -1), vents=False)
                box((64.0 + k * 2.0, 22.0, 1.4), (1.2, 0.8, 0.4), 'blue', bevel=0.02)


# ================================================================ utilities
def compressor():
    with ctx(asset='AC-01', unit='util'):
        box((-16.0, 14.0, 0), (9.0, 4.2, 0.2), 'concrete', bevel=0.03)
        box((-18.0, 14.0, 0.2), (4.0, 2.2, 2.3), 'cabinet', bevel=0.05, heat='ac')
        box((-18.0, 12.88, 0.6), (2.6, 0.04, 1.2), 'louvre', bevel=0)
        box((-15.2, 14.0, 0.2), (1.4, 1.6, 1.8), 'blue', bevel=0.04)                   # desiccant dryer
        tank_v((-12.8, 14.0, 0.2), 0.8, 3.0, mat='galv', roof=0.4, legs=0.4)
        pipe([(-16.0, 14.0, 2.0), (-13.6, 14.0, 2.6)], 0.08, 'steel', seg=8)


def incomer():
    with ctx(asset='GRID-01', unit='util'):
        pad(-10.0, 18.0, 14.0, 28.0, 'gravel')
        transformer((-4.0, 22.0, 0.0), s=0.9, rot=math.pi / 2, heat='tx')
        for k in range(3):
            lattice_post((-9.0, 20.0 + k * 2.0), 6.0, w=0.5)
            bushing((-9.0, 20.0 + k * 2.0, 6.0), 1.4)
        for k in range(6):
            cabinet((4.0 + k * 1.0, 22.0, 0), (0.95, 1.4, 2.2), face=(0, -1))
        box((6.5, 22.0, 2.2), (6.6, 1.6, 0.15), 'coping', bevel=0)


def build():
    mats()
    ground(-80, -40, 84, 44, 'lawn')
    pad(-72, -32, 76, 32, 'paving', h=0.04)
    road((-30, 6), (-30, 40), 6.0)                  # electrode hall goods door, coil and powder deliveries
    road((54, 28), (54, 40), 6.0)                   # module dispatch
    for p in ((-76, 36), (-70, 38), (76, 36), (80, -30)):
        tree(p, 1.1)
    # electrode hall
    shed(-66, -24, -4, 2, 9.0, door=(-30, 5, 4.5), unit='elec')
    mixer('MIX-C1', -62.0, -21.0)
    mixer('MIX-A1', -62.0, -8.0)
    for a, y in COATERS:
        coater(a, y, aoi='AOI-C2' if a == 'COAT-02' else None)
    calender('CAL-01', -15.0, -17.0)
    calender('CAL-02', -15.0, -7.0)
    slitter('SLT-01', -9.0, -17.0)
    slitter('SLT-02', -9.0, -7.0)
    nmp_recovery()
    # dry room block
    shed(0, -24, 32, 2, 7.0, door=(9, 3, 3), unit='dry')
    clean_room('DR-1', 0.6, -23.4, 19.6, -2.0)
    clean_room('DR-2', 20.4, -23.4, 31.4, -2.0)
    for a, x in STK:
        stacker(a, x, -16.0)
    with ctx(asset='UTW-01', unit='dry'):
        box((8.0, -6.0, 0), (8.0, 2.2, 1.0), 'white', bevel=0.04)
        box((8.0, -6.0, 1.0), (7.6, 2.0, 0.9), 'glass', bevel=0.02)
        for k in range(3):
            box((5.6 + k * 2.4, -6.0, 1.9), (0.6, 0.6, 0.8), 'blue', bevel=0.02)       # ultrasonic horns
        conveyor((8.0, -10.0), (24.0, -10.0), 1.0)
    with ctx(asset='LSW-01', unit='dry'):
        box((26.0, -16.0, 0), (4.0, 3.0, 1.0), 'white', bevel=0.04)
        box((26.0, -16.0, 1.0), (3.8, 2.8, 1.2), 'glass', bevel=0.02)
        box((26.0, -16.0, 2.2), (4.0, 3.0, 0.15), 'white', bevel=0.02)
        box((26.0, -16.0, 2.35), (0.8, 0.8, 0.8), 'dark', bevel=0.02)
        tank_v((28.6, -18.6, 0), 0.25, 1.4, mat='galv', roof=0.15)                      # helium bottle
    with ctx(asset='FIL-01', unit='dry'):
        box((26.0, -6.0, 0), (4.0, 3.0, 1.2), 'teal', bevel=0.04)
        box((26.0, -6.0, 1.2), (3.8, 2.8, 1.0), 'glass', bevel=0.02)
        tank_v((29.0, -4.0, 0), 0.4, 1.6, mat='steel', roof=0.2)                        # electrolyte day tank
        pipe([(29.0, -4.0, 1.9), (27.0, -5.0, 2.0)], 0.05, 'steel', seg=6)
    dehumidifier('DH-01', 8.0)
    dehumidifier('DH-02', 26.0)
    # formation hall and module line
    shed(36, -24, 72, 2, 8.0, door=(54, 4, 4), unit='form')
    for k, a in enumerate(BANKS):
        cycler_bank(a, -21.0 + k * 3.6)
    ageing_room()
    grader()
    shed(36, 8, 72, 26, 7.0, door=(54, 4, 4), unit='pack')
    module_line()
    # utilities yard
    with ctx(unit='util'):
        box((-35.0, 14.0, 0), (22.0, 6.0, 0.06), 'gravel', bevel=0)
    chiller('CH-01', -40.0, 14.5, s=0.9, heat_e='chw1', heat_c='chw1')
    chiller('CH-02', -30.0, 14.5, s=0.9, heat_e='chw2', heat_c='chw2')
    with ctx(asset='CH-01', unit='util'):
        pipe([(-40.0, 12.0, 1.0), (-40.0, 3.4, 1.0), (-40.0, 3.4, 5.0), (0.0, 3.4, 5.0)], 0.2, 'blue', seg=10, bend=0.6, flow='chw')
    with ctx(asset='CH-02', unit='util'):
        pipe([(-30.0, 12.0, 1.0), (-30.0, 9.0, 1.0), (-48.0, 9.0, 1.0), (-48.0, 7.0, 1.0), (-59.5, 7.0, 1.0), (-59.5, 9.0, 1.0)], 0.2, 'blue', seg=10, bend=0.6, flow='chw')
    compressor()
    incomer()


VIEWS = {
    'overview': ((-90, -120, 90), (2, -4, 0), 32),
    'elec': ((-70, -52, 34), (-32, -10, 1.5), 32),
    'form': ((36, -50, 34), (56, -12, 1.5), 32),
}

if __name__ == '__main__':
    run(build, VIEWS, 'battery.glb')
