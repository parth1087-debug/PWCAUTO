"""Smart Airport: four 3D twin models built with Blender (bpy), one GLB per board area.

    python web/scripts/blender/airport.py --area terminal --out web/public/models/airport-terminal.glb --pack [--renders DIR]
    areas: terminal, chw, power, water  ->  airport-<area>.glb

Same layouts and asset ids as the old procedural twins (demos/airport.js).
Terminal: check-in hall with islands and the collector belt to the baggage hall, escalators and lifts to the departure
level, security lanes, lounge, the gates pier with travelators and four aircraft on stand, the reclaim carousels, the
AHUs and VRF units on the roof and the apron masts. Roof, glazing and the facing walls open in cutaway.
Chiller plant: four chillers, three secondary pumps, four tower cells and the terminal AHU block.
Power: 33 kV bay, two transformers, the LT PCC, three bus ducts to their loads, the DG house and the UPS rooms.
Water and fire: raw water tank, RO plant, overhead tank, fire water tank and pump house, hydrant ring main.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_kit as K  # noqa: E402
from site_kit import (V, box, cyl, lathe, pipe, ladder, ctx, xf, beam, emit, cover, ground, road, tree, handrail, stair,  # noqa: E402,F401
                      motor, pump_h, pump_v, fan_wheel, shed, block, slab, columns, glass_wall, tank_v, hvessel, chiller,
                      ct_cell, transformer, panels, cabinet, dg_set, compressor, ahu, conveyor, person, PI)

ZDEP = 5.0
ISL = [5, 10, 15]
LANES = [-14, -11, -8, -5]
CAR = [('BAG-02', 12), ('BAG-03', 28)]
LIFTS = [('LFT-01', (19.5, -9), ZDEP + 3), ('LFT-02', (19.5, -12.5), ZDEP + 3), ('LFT-03', (46, 4), ZDEP + 3),
         ('LFT-04', (74.5, -6.5), ZDEP + 3), ('LFT-05', (-6, -21), 11), ('LFT-06', (47.5, -13.5), ZDEP + 3)]
ESCS = [('ESC-01', (14, -2.6, 0), (21.6, -2.6, ZDEP)), ('ESC-02', (14, -4.6, 0), (21.6, -4.6, ZDEP)),
        ('ESC-03', (40, 6.5, 0), (40, -0.6, ZDEP)), ('ESC-04', (71, -11, 0), (71, -4.6, ZDEP))]
TRV = [('TRV-01', 54, 69), ('TRV-02', 76, 91)]
PLANES = [(61, 6, PI / 2), (83, 6, PI / 2), (61, -6, -PI / 2), (83, -6, -PI / 2)]
ROOF = [('AHU-D1', (4.5, -8, 12)), ('AHU-D2', (11.5, -8, 12)), ('AHU-D3', (18.5, -8, 12)), ('AHU-S1', (28, -8, 12)),
        ('AHU-A1', (12, 9, 12)), ('AHU-A2', (28, 9, 12)), ('AHU-G1', (62, 0, 10))]
MASTS = [(72, 22), (72, -22), (98, 0)]


def duct_(path, w, h, mat, **kw):
    from lib import duct
    duct(path, w, h, mat, **kw)


# ================================================================ terminal parts
def escalator(a, p0, p1, unit, w=1.2):
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    hz = V((d.x, d.y, 0)).normalized()
    side = V((-hz.y, hz.x, 0))
    a0, a1 = p0 - hz * 1.6, p1 + hz * 1.6
    with ctx(asset=a, unit=unit):
        path = [a0 + V((0, 0, -0.45)), p0 + V((0, 0, -0.45)), p1 + V((0, 0, -0.45)), a1 + V((0, 0, -0.45))]
        duct_(path, w + 0.4, 0.9, 'alu', bend=1.2)
        steps = [a0 + V((0, 0, 0.02)), p0 + V((0, 0, 0.02)), p1 + V((0, 0, 0.02)), a1 + V((0, 0, 0.02))]
        duct_(steps, w, 0.06, 'dark', bend=1.2)
        for s in (-1, 1):
            o = side * s * (w / 2 + 0.05)
            duct_([q + o + V((0, 0, 0.5)) for q in steps], 0.04, 0.9, 'glassc', bend=1.2)
            pipe([q + o + V((0, 0, 1.0)) for q in steps], 0.05, 'belt', seg=8, bend=1.2)
        # comb plates
        for q in (a0, a1):
            box((q.x, q.y, q.z - 0.02), (1.0, w + 0.4, 0.06), 'steel', bevel=0, rotz=math.atan2(hz.y, hz.x))


def lift(a, at, z1, unit):
    x, y = at
    with ctx(asset=a, unit=unit):
        s = 2.2
        for dx in (-1, 1):
            for dy in (-1, 1):
                box((x + dx * s / 2, y + dy * s / 2, 0), (0.14, 0.14, z1 + 1.4), 'struct', bevel=0)
        for zz in [ZDEP * k for k in range(int(z1 / ZDEP) + 1)] + [z1 + 1.3]:
            box((x, y, zz), (s + 0.14, s + 0.14, 0.12), 'struct', bevel=0)
        box((x, y, 0.05), (s, s, z1 + 1.3), 'glassc', bevel=0)
        box((x, y, z1 + 1.4), (s + 0.2, s + 0.2, 0.9), 'alu', bevel=0.04)
        # car parked part way up
        zc = 0.15 if a in ('LFT-01', 'LFT-05') else ZDEP * 0.55
        box((x, y, zc), (1.7, 1.7, 2.3), 'chrome', bevel=0.04)
        box((x, y - 0.86, zc + 0.1), (0.9, 0.02, 2.0), 'steel', bevel=0)
        cyl((x, y, zc + 2.3), (x, y, z1 + 1.4), 0.03, 'dark', seg=4)


def travelator(a, x0, x1, y, z, unit):
    with ctx(asset=a, unit=unit):
        box(((x0 + x1) / 2, y, z), (x1 - x0, 1.6, 0.25), 'alu', bevel=0.05)
        box(((x0 + x1) / 2, y, z + 0.25), (x1 - x0 - 0.6, 1.0, 0.02), 'dark', bevel=0)
        for s in (-1, 1):
            box(((x0 + x1) / 2, y + s * 0.62, z + 0.25), (x1 - x0 - 0.4, 0.05, 0.85), 'glassc', bevel=0)
            box(((x0 + x1) / 2, y + s * 0.62, z + 1.1), (x1 - x0 - 0.4, 0.1, 0.06), 'belt', bevel=0.02)


def aircraft(at, rot, tail_mat):
    with ctx(unit='stands', asset=None), xf((at[0], at[1], 0), rot):
        prof = [(0.0, -0.1), (0.5, 0.2), (1.0, 0.9), (1.35, 2.2), (1.45, 3.5), (1.45, 16.5), (1.2, 19.5), (0.75, 21.8), (0.3, 23.2), (0.0, 23.4)]
        lathe((0, 0, 3.0), [(r, h) for r, h in prof], 'aircraft', ax=(1, 0, 0), seg=24)
        box((0.9, 0, 3.6), (0.8, 2.3, 0.35), 'glass', bevel=0.12)            # cockpit windows
        for k in range(18):
            for s in (-1, 1):
                box((4.4 + k * 0.7, s * 1.43, 3.35), (0.25, 0.02, 0.3), 'glass', bevel=0)
        for s in (-1, 1):
            w = [V((8.2, s * 1.2, 2.4)), V((12.6, s * 1.2, 2.4)), V((14.6, s * 10.5, 2.95)), V((13.4, s * 10.5, 2.95))]
            emit((w + [q + V((0, 0, 0.22)) for q in w], [(0, 1, 2, 3)[::s], (4, 5, 6, 7)[::-s], (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None), 'aircraft')
            lathe((8.0, s * 4.2, 1.55), [(0.55, 0), (0.75, 0.4), (0.75, 2.6), (0.6, 3.2), (0.4, 3.4)], 'alu', ax=(1, 0, 0), seg=18)
            box((9.6, s * 4.2, 2.1), (1.2, 0.18, 0.5), 'aircraft', bevel=0)
            t = [V((19.6, s * 0.4, 3.6)), V((22.2, s * 0.4, 3.6)), V((23.2, s * 4.4, 3.85)), V((22.2, s * 4.4, 3.85))]
            emit((t + [q + V((0, 0, 0.12)) for q in t], [(0, 1, 2, 3)[::s], (4, 5, 6, 7)[::-s], (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None), 'aircraft')
        fin = [V((18.2, -0.12, 4.0)), V((22.6, -0.12, 4.0)), V((23.6, -0.12, 9.0)), V((21.8, -0.12, 9.0))]
        emit((fin + [q + V((0, 0.24, 0)) for q in fin], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None), tail_mat)
        for (x, y) in ((2.2, 0), (10.6, -2.6), (10.6, 2.6)):
            cyl((x, y, 0.5), (x, y, 2.0), 0.09, 'chrome', seg=8)
            cyl((x - 0.25 if x < 5 else x, y - 0.25, 0.4), (x - 0.25 if x < 5 else x, y + 0.25, 0.4), 0.4, 'dark', seg=12)


def jet_bridge(x, side):
    """Fixed link off the pier and a telescopic tunnel to the aircraft door, with a drive bogie."""
    y0 = side * 4.5
    with ctx(unit='stands', asset=None):
        box((x - 1.8, y0 + side * 1.2, ZDEP - 0.1), (2.4, 2.4, 2.7), 'alu', bevel=0.05)
        p0 = V((x - 1.8, y0 + side * 2.3, ZDEP + 1.2))
        p1 = V((x - 0.4, y0 + side * 6.4, 4.4))
        duct_([p0, p1], 2.2, 2.4, 'alu', bend=0.1)
        duct_([p0 + (p1 - p0) * 0.45, p1], 2.4, 2.6, 'wall2', bend=0.1)
        box((p1.x, p1.y, 0), (0.5, 0.5, 3.1), 'struct', bevel=0)
        box((p1.x, p1.y, 0.2), (1.6, 0.9, 0.5), 'dark', bevel=0.05)
        box((x - 1.8, y0 + side * 1.2, 0), (0.6, 0.6, ZDEP - 0.1), 'concrete', bevel=0)


def seats(x0, x1, y, z, asset, unit, rows=1, face=1):
    with ctx(asset=asset, unit=unit):
        for r in range(rows):
            yy = y + r * 1.4 * face
            box(((x0 + x1) / 2, yy, z), (x1 - x0, 0.1, 0.42), 'struct', bevel=0)
            n = int((x1 - x0) / 0.62)
            for i in range(n):
                xx = x0 + 0.31 + i * 0.62
                box((xx, yy, z + 0.42), (0.52, 0.5, 0.08), 'seat', bevel=0.03)
                box((xx, yy + face * 0.24, z + 0.45), (0.52, 0.08, 0.5), 'seat', bevel=0.03)


def xray(at, asset, unit):
    x, y, z = at
    with ctx(asset=asset, unit=unit):
        conveyor((x - 2.6, y, z + 0.8), (x + 2.6, y, z + 0.8), w=0.7, legs=True, leg_to=z)
        box((x, y, z), (2.0, 1.2, 1.45), 'machine', bevel=0.08)
        box((x - 1.0, y, z + 0.6), (0.06, 0.8, 0.55), 'belt', bevel=0)
        box((x + 0.3, y - 0.61, z + 1.0), (0.7, 0.02, 0.3), 'blue', bevel=0)
        # walk-through metal detector and a search post
        for (xx, yy) in ((x + 3.6, y + 0.85),):
            for s in (-0.4, 0.4):
                box((xx + s, yy, z), (0.12, 0.6, 2.2), 'machine', bevel=0.02)
            box((xx, yy, z + 2.2), (0.94, 0.6, 0.2), 'machine', bevel=0.02)
        box((x + 5.0, y, z), (0.9, 0.5, 0.9), 'wall2', bevel=0.03)


def camera_post(p, asset, unit, down=True):
    x, y, z = p
    with ctx(asset=asset, unit=unit):
        cyl((x, y, z), (x, y, z + 0.9), 0.04, 'dark', seg=6)
        lathe((x, y, z - 0.2), [(0.0, 0), (0.12, 0.02), (0.14, 0.2)], 'white', seg=12, cap1=True)


def iaq(p, asset, unit):
    x, y, z = p
    with ctx(asset=asset, unit=unit):
        box((x, y, z), (0.5, 0.18, 0.6), 'white', bevel=0.04)
        box((x, y - 0.1, z + 0.38), (0.22, 0.02, 0.12), 'screen', bevel=0)


def carousel(a, cx, cy):
    Ls, R = 6.0, 2.2
    with ctx(asset=a, unit='arr'):
        pts = []
        for k in range(48):
            f = k / 48
            P = 2 * Ls + 2 * PI * R
            s = f * P
            if s < Ls:
                q = (cx - Ls / 2 + s, cy - R)
            elif s < Ls + PI * R:
                th = -PI / 2 + (s - Ls) / R
                q = (cx + Ls / 2 + R * math.cos(th), cy + R * math.sin(th))
            elif s < 2 * Ls + PI * R:
                q = (cx + Ls / 2 - (s - Ls - PI * R), cy + R)
            else:
                th = PI / 2 + (s - 2 * Ls - PI * R) / R
                q = (cx - Ls / 2 + R * math.cos(th), cy + R * math.sin(th))
            pts.append(q)
        # island plinth and the sloped plate belt
        box((cx, cy, 0), (Ls + 1.6, 2 * R - 1.4, 0.9), 'alu', bevel=0.2, segs=2)
        loop = [V((p[0], p[1], 0.62)) for p in pts] + [V((pts[0][0], pts[0][1], 0.62))]
        duct_(loop, 1.2, 0.14, 'belt', bend=0.6)
        pipe([V((p[0], p[1], 0.82)) for p in pts] + [V((pts[0][0], pts[0][1], 0.82))], 0.06, 'steel', seg=6, bend=0.3)
        # bags on the belt
        cols = ['dark', 'red', 'navy', 'teal']
        for k in range(0, 48, 5):
            p = pts[k]
            box((p[0], p[1], 0.95), (0.6, 0.38, 0.4), cols[k % 4], bevel=0.06, rotz=k * 0.13)
        # flight display
        box((cx - Ls / 2 - 2.6, cy, 0), (0.12, 0.12, 2.6), 'struct', bevel=0)
        box((cx - Ls / 2 - 2.6, cy, 2.5), (0.12, 1.6, 0.9), 'screen', bevel=0)


def ahu_frame(at, ln, w):
    x, y, z = at
    with ctx(unit='roof', asset=None):
        box((x + ln / 2, y, z - 0.25), (ln + 1.4, w + 1.4, 0.25), 'struct', bevel=0)


def vrf(a, x, y, z):
    with ctx(asset=a, unit='roof'):
        box((x, y, z), (4.2, 1.6, 1.7), 'white', bevel=0.05)
        for k in range(10):
            box((x - 1.9 + k * 0.42, y - 0.81, z + 0.15), (0.08, 0.03, 1.2), 'steel', bevel=0)
        for dx in (-1.0, 1.0):
            lathe((x + dx, y, z + 1.7), [(0.62, 0), (0.62, 0.12), (0.55, 0.14)], 'dark', seg=20)
            fan_wheel((x + dx, y, z + 1.78), 0.55, ax='z', blades=4, rate=5)


def split_ac(x, y):
    with ctx(asset='SAC-F', unit='arr'):
        box((x, y, 0.2), (1.0, 0.45, 0.75), 'white', bevel=0.04)
        lathe((x - 0.15, y - 0.23, 0.57), [(0.25, 0), (0.25, 0.02)], 'dark', ax=(0, 1, 0), seg=16, cap1=True)
        box((x, y, 0), (1.2, 0.5, 0.2), 'struct', bevel=0)


def mast(x, y):
    with ctx(asset='LGT-AP', unit='stands'):
        lathe((x, y, 0), [(0.6, 0), (0.6, 0.5), (0.32, 0.6), (0.18, 18)], 'steel', seg=12, cap1=True)
        box((x, y, 18), (2.6, 1.3, 0.25), 'struct', bevel=0)
        for i in range(4):
            for j in range(2):
                box((x - 0.95 + i * 0.63, y - 0.3 + j * 0.6, 18.25), (0.5, 0.42, 0.35), 'dark', bevel=0.03)
                box((x - 0.95 + i * 0.63, y - 0.3 + j * 0.6 - 0.21, 18.3), (0.42, 0.02, 0.28), 'lamp', bevel=0)


def terminal():
    # ground: one apron / forecourt pad, the landside road stub to the drop-off, stand markings
    ground(-26, -34, 106, 32, 'apron')
    ground(-26, -34, 50, -18, 'paving', z=0.01, t=0.05)
    road((-26, -22), (44, -22), w=6)
    with ctx(unit='site', asset=None):
        for (x, y, r) in PLANES:
            box((x, y + math.copysign(15, y), 0.0), (0.25, 26, 0.012), 'marking_y', bevel=0)
    # car park (LFT-05) and the link bridge to the departures kerb
    with ctx(unit='LFT-05', asset=None):
        for k in range(4):
            box((-16, -28, k * 3.6), (12, 8, 0.3), 'concrete', bevel=0)
            box((-16, -24.1, k * 3.6 + 0.3), (12, 0.15, 1.0), 'concrete2', bevel=0)
        columns([-21.5, -16, -10.5], [-31.6, -24.4], 0, 11.1, 'concrete', 0.45)
    with ctx(asset='LFT-05', unit='LFT-05'):
        duct_([V((-10, -22.5, 11.6)), V((-1.0, -22.5, 11.6))], 4.4, 2.4, 'glassc', bend=0.1)
        box((-5.5, -22.5, 10.3), (9, 4.6, 0.3), 'struct', bevel=0)
    lift('LFT-05', (-6, -21), 11, 'LFT-05')

    # ---------------- main building: floor, columns, departure slab, roof, glazing
    with ctx(unit='check', asset=None):
        box((25, 0, 0), (50, 32, 0.08), 'floor2', bevel=0)
        columns([0.4, 10, 20, 30, 40, 49.6], [-15.6, 0, 15.6], 0, 12, 'struct', 0.5)
    with ctx(heat='ck', asset='IAQ-CK', unit='check'):
        box((10, -8, 0.08), (19.6, 15.4, 0.02), 'floor2', bevel=0)
    with ctx(heat='ar', asset='IAQ-AR', unit='arr'):
        box((25, 8, 0.08), (49.6, 15.4, 0.02), 'floor2', bevel=0)
    # departures level: security (22..36) and lounge (36..50) on a slab at ZDEP
    with ctx(unit='sec', asset=None):
        slab(22, -16, 50, 0, ZDEP, 'floor2')
        handrail((22, -0.2), (50, -0.2), ZDEP, mat='steel')
        handrail((22, -16), (22, -5.4), ZDEP, mat='steel')
    with ctx(heat='sh', asset='IAQ-SH', unit='sec'):
        box((29, -8, ZDEP), (13.6, 15.4, 0.02), 'floor2', bevel=0)
    with ctx(heat='dp', asset='IAQ-DP', unit='lounge'):
        box((43, -8, ZDEP), (13.6, 15.4, 0.02), 'carpet', bevel=0)
    # roof: a deep steel deck that lifts off in cutaway, with a fascia
    with ctx(unit='check', asset=None):
        with cover((0, 0, 1)):
            box((25, 0, 12), (51.2, 33.2, 0.6), 'roof', bevel=0.1)
            box((25, 0, 12.6), (51.2, 33.2, 0.05), 'wall2', bevel=0)
        with cover((0, -1, 0)):
            box((25, -16.6, 11.4), (51.2, 0.3, 1.8), 'band', bevel=0.05)
        with cover((0, 1, 0)):
            box((25, 16.6, 11.4), (51.2, 0.3, 1.8), 'band', bevel=0.05)
        glass_wall((0, -16), (50, -16), 0, 11.4, 2.5, n=(0, -1, 0))
        glass_wall((50, 16), (0, 16), 0, 11.4, 2.5, n=(0, 1, 0))
        glass_wall((0, 16), (0, 12), 0, 11.4, 2.0, n=(-1, 0, 0))
        glass_wall((50, -16), (50, -4.5), 0, 11.4, 2.5, n=(1, 0, 0))
        glass_wall((50, 4.5), (50, 16), 0, 11.4, 2.5, n=(1, 0, 0))
        # canopy over the departures kerb
        with cover((0, 0, 1)):
            box((22, -18.5, 6.4), (44, 5, 0.3), 'roof', bevel=0.05)
        for x in (2, 14, 26, 38):
            box((x, -20.6, 0), (0.3, 0.3, 6.4), 'struct', bevel=0)
    # ---------------- baggage hall (west)
    shed(-12, -16, 0, 12, 7, 'BAG-01', doors=(('w', -6, 4, 4), ('w', 6, 4, 4)), windows=False, asset=None)
    with ctx(asset='BAG-01', unit='BAG-01'):
        conveyor((-9, -12, 1.2), (-9, 8, 1.2), w=1.0)
        conveyor((-4, 8, 1.2), (-4, -12, 1.2), w=1.0)
        for x in (-9, -4):
            box((x, -2, 0), (1.6, 2.4, 2.4), 'machine', bevel=0.06)          # screening / sorter heads
            box((x, -3.21, 0.8), (1.0, 0.02, 0.6), 'dark', bevel=0)
        for k in range(4):
            box((-10.8, -8 + k * 4.5, 0), (1.4, 2.6, 1.4), 'alu', bevel=0.04)  # make-up carts
        for k in range(6):
            box((-9, -10 + k * 3.4, 1.35), (0.6, 0.4, 0.35), ['dark', 'red', 'navy'][k % 3], bevel=0.05)
    # ---------------- check-in islands and the collector belt
    for i, x in enumerate(ISL):
        with ctx(asset='BAG-01', unit='check'):
            box((x, -9, 0), (1.8, 9, 1.1), 'white', bevel=0.06)
            box((x, -9, 1.1), (1.9, 9.1, 0.05), 'struct', bevel=0)
            for k in range(4):
                box((x + 0.95, -12 + k * 2.2, 0.0), (0.1, 1.6, 1.0), 'wall2', bevel=0)  # bag drop belts
                box((x + 0.6, -12 + k * 2.2, 1.15), (0.08, 0.5, 0.35), 'screen', bevel=0)
            conveyor((x, -13.4, 0.7), (x, -14.8, 0.7), w=0.6, legs=False)
            box((x, -9, 2.4), (1.6, 8.8, 0.5), 'band', bevel=0.05)                 # airline signage
            box((x, -9, 1.15), (0.1, 0.1, 1.25), 'struct', bevel=0)
        with ctx(asset='PAX-CK', unit='check'):
            for k in range(4):
                for j in range(2):
                    person((x + 1.7 + j * 0.7, -6.3 - k * 1.9, 0), 'cloth' if (k + j) % 2 else 'cloth2')
            for k in range(5):
                cyl((x + 3.0, -4.5 - k * 2.2, 0), (x + 3.0, -4.5 - k * 2.2, 1.0), 0.04, 'chrome', seg=6)
    with ctx(asset='BAG-01', unit='check'):
        conveyor((17, -15, 0.7), (-4, -15, 1.2), w=0.8)
        for k in range(5):
            box((14 - k * 3.6, -15, 0.85 + 0.1 * k), (0.6, 0.4, 0.35), ['dark', 'red', 'navy'][k % 3], bevel=0.05)
    camera_post((6, -14, 4), 'BAG-01', 'check')
    camera_post((10, -8, 10.5), 'PAX-CK', 'check')
    # ---------------- escalators and lifts
    for (a, p0, p1) in ESCS:
        escalator(a, p0, p1, 'pier' if a == 'ESC-04' else 'vt')
    for (a, at, z1) in LIFTS:
        if a != 'LFT-05':
            lift(a, at, z1, 'pier' if a == 'LFT-04' else 'vt')
    # ---------------- security lanes and the queue
    for y in LANES:
        xray((29.5, y, ZDEP), 'PAX-SEC', 'sec')
    with ctx(asset='PAX-SEC', unit='sec'):
        for k in range(4):
            yy = -15 + k * 3.5
            for xx in (22.6, 24.3, 26.0):
                cyl((xx, yy, ZDEP), (xx, yy, ZDEP + 1.0), 0.04, 'chrome', seg=6)
            cyl((22.6, yy, ZDEP + 0.95), (26.0, yy, ZDEP + 0.95), 0.025, 'blue', seg=6)
        for k in range(22):
            row, i = k % 4, k // 4
            person((25.4 - i * 0.62, -14 + row * 3.5 + 0.9 + (0.25 if i % 2 else -0.2), ZDEP), 'cloth' if k % 3 else 'cloth2')
    camera_post((24.5, -8, 10.5), 'PAX-SEC', 'sec')
    # ---------------- lounge: seat rows, retail, gate screens
    for r in range(4):
        seats(34.8, 39.4, -13.5 + r * 3, ZDEP, 'IAQ-DP', 'lounge')
        seats(40.8, 45.4, -13.5 + r * 3, ZDEP, 'IAQ-DP', 'lounge')
    with ctx(asset='IAQ-DP', unit='lounge'):
        for (x, y) in ((47.5, -9), (47.5, -4)):
            box((x, y, ZDEP), (3, 3, 2.6), 'cream', bevel=0.05)
            box((x - 1.51, y, ZDEP + 1.9), (0.02, 2.4, 0.5), 'band', bevel=0)
            box((x - 1.2, y, ZDEP), (0.6, 2.4, 1.0), 'wood', bevel=0.03)
    # ---------------- pier, travelators, gates and stands
    with ctx(unit='pier', asset=None):
        slab(50, -4.5, 92, 4.5, ZDEP, 'floor2')
        columns([50 + 7 * k for k in range(7)], [-4.3, 4.3], 0, 10, 'struct', 0.4)
        with cover((0, 0, 1)):
            for k in range(6):
                x0 = 50 + k * 7
                # barrel-vault roof segments
                lathe((x0, 0, 9.4), [(5.3, 0), (5.3, 7.0)], 'roof', ax=(1, 0, 0), seg=24, a0=0.35, a1=PI - 0.35, phase=0)
            box((71, 0, 9.4), (42, 9.6, 0.3), 'struct', bevel=0)
        glass_wall((50, -4.5), (92, -4.5), ZDEP, 9.4, 3.5, n=(0, -1, 0))
        glass_wall((92, 4.5), (50, 4.5), ZDEP, 9.4, 3.5, n=(0, 1, 0))
        glass_wall((92, -4.5), (92, 4.5), ZDEP, 9.4, 3.0, n=(1, 0, 0))
        box((71, 0, 0), (42, 7, ZDEP - 0.35), 'concrete2', bevel=0.05)
    with ctx(heat='gt', asset='IAQ-GT', unit='pier'):
        box((71, 0, ZDEP), (41.6, 8.6, 0.02), 'carpet', bevel=0)
    for (a, x0, x1) in TRV:
        travelator(a, x0, x1, 0, ZDEP, 'pier')
    for x in (56, 64, 80, 88):
        for y in (-3.6, 3.6):
            seats(x - 2.5, x + 2.5, y, ZDEP, 'PAX-GT', 'pier', face=-1 if y > 0 else 1)
    with ctx(asset='PAX-GT', unit='pier'):
        for k in range(8):
            person((55 + k * 1.9, 1.3 if k % 2 else -1.3, ZDEP), 'cloth2' if k % 3 else 'cloth')
    camera_post((72, 0, 9.0), 'PAX-GT', 'pier')
    for i, (x, y, r) in enumerate(PLANES):
        aircraft((x, y + math.copysign(1.5, y)), r, ['blue', 'red', 'teal', 'navy'][i])
        jet_bridge(x, 1 if y > 0 else -1)
    for (x, y) in MASTS:
        mast(x, y)
    # ---------------- arrivals: reclaim carousels and their feed belts
    for (a, cx) in CAR:
        carousel(a, cx, 8)
        with ctx(asset=a, unit='arr'):
            yy = 8 + (2.6 if cx > 20 else 0)
            conveyor((-4, yy, 1.2), (cx - 4, yy, 0.9), w=0.8)
        camera_post((cx - 4, 5, 4), a, 'arr')
        with ctx(asset='IAQ-AR', unit='arr'):
            for k in range(6):
                person((cx - 4 + k * 1.6, 12.6, 0), 'cloth2' if k % 2 else 'cloth')
    # ---------------- roof plant
    for (a, at) in ROOF:
        ln = 6.0
        ahu_frame(at, ln, 2.4)
        with ctx(asset=a, unit='roof', heat='ahu'):
            ahu((at[0] - 2.4, at[1], at[2]), ln=ln, w=2.4, h=2.2, name=f'{a}.fan')
    vrf('VRF-01', 40, 9, 12)
    vrf('VRF-01', 40, 11.2, 12)
    vrf('VRF-02', 45.5, 9, 12)
    vrf('VRF-02', 45.5, 11.2, 12)
    for k in range(6):
        split_ac(4 + k * 7.5, 17.3)
    # ---------------- zone air sensors on columns
    for (a, c, u) in (('IAQ-CK', (10, -0.6, 2), 'check'), ('IAQ-SH', (28, -0.6, ZDEP + 2), 'sec'), ('IAQ-DP', (42, -0.6, ZDEP + 2), 'lounge'),
                      ('IAQ-GT', (84, 4.1, ZDEP + 2), 'pier'), ('IAQ-AR', (20, 15.4, 2), 'arr')):
        iaq(c, a, u)
    for (x, y) in ((-20, 26), (-14, 28), (100, -26), (100, 26)):
        tree((x, y), 1.0, alt=x > 0)


# ================================================================ chiller plant
CHS = [('CH-01', -10.5), ('CH-02', -3.5), ('CH-03', 3.5), ('CH-04', 10.5)]
CTS = [('CT-01', 0), ('CT-02', 5), ('CT-03', 10), ('CT-04', 15)]
CWP = [('CHWP-01', -5), ('CHWP-02', 0), ('CHWP-03', 5)]


def chw():
    ground(-10, -20, 56, 32, 'paving')
    road((-10, -18), (56, -18), w=6)
    shed(-6, -14, 26, 14, 8, 'plant', doors=(('s', 10, 4, 4.5),), windows=True)
    for (a, y) in CHS:
        with ctx(asset=a, unit='plant'):
            chiller((2.5, y, 0.06), s=1.15, heat=('chw', 'cdw'))
            # CHW out / in and condenser water risers to the headers
            pipe([(-1.4, y - 0.58, 0.92), (-2.4, y - 0.58, 0.92), (-2.4, y - 0.58, 6.0)], 0.2, 'pipe_c', seg=12, bend=0.4, flow='chw')
            pipe([(-1.4, y + 0.63, 0.98), (-3.4, y + 0.63, 0.98), (-3.4, y + 0.63, 5.0)], 0.2, 'pipe_w', seg=12, bend=0.4, flow='water')
            box((2.5, y - 1.5, 0.06), (0.8, 0.4, 1.6), 'panel', bevel=0.02)
    with ctx(unit='plant', asset=None):
        pipe([(-2.4, -11.5, 6.0), (-2.4, 11.5, 6.0)], 0.32, 'pipe_c', seg=16, flow='chw')
        pipe([(-2.4, 0, 6.0), (12, 0, 6.0)], 0.32, 'pipe_c', seg=16, flow='chw', bend=0.6)
        pipe([(12, -5.5, 6.0), (12, 5.5, 6.0)], 0.3, 'pipe_c', seg=16, flow='chw')
        pipe([(24.6, 5, 5.5), (24.6, 12.5, 5.5), (1, 12.5, 5.5), (1, 11, 5.5)], 0.3, 'pipe_c', seg=16, flow='chw', bend=0.8)
        for (yy, zz) in ((-11.5, 6.0), (11.5, 6.0)):
            lathe((-2.4, yy, zz), [(0.32, 0), (0.0, 0.05)], 'pipe_c', ax=(0, 1 if yy > 0 else -1, 0), seg=16)
        for x in (-2.4, 12):
            for y in (-12, 0, 12):
                box((x, y, 0), (0.25, 0.25, 6.2), 'struct', bevel=0)
    for (a, y) in CWP:
        with ctx(asset=a, unit='pumps'):
            pump_h((15.6, y, 0.06), rot=0, s=1.4, mat='blue')
            box((19.6, y - 0.9, 0.06), (0.7, 0.4, 1.5), 'panel', bevel=0.02)
            pipe([(12, y, 6.0), (12, y, 0.73), (14.7, y, 0.73)], 0.18, 'pipe_c', seg=12, bend=0.4, flow='chw')
            pipe([(15.4, y, 1.5), (15.4, y, 2.4), (22, y, 2.4), (22, -5, 2.4)], 0.16, 'pipe_c', seg=12, bend=0.4, flow='chw' if a != 'CHWP-03' else None)
    with ctx(asset='CHWP-01', unit='pumps'):
        cabinet((20.5, -9, 0.06), (3.2, 0.8, 2.2), 'panel')
        pipe([(22, -5, 2.4), (22, -5, 6.5), (44, -5, 6.5)], 0.3, 'pipe_c', seg=16, bend=0.6, flow='chw')
    # condenser water to the tower cells and back
    with ctx(unit='towers', asset=None):
        pipe([(-3.4, -11.5, 5.0), (-3.4, 18, 5.0), (17, 18, 5.0)], 0.32, 'pipe_w', seg=16, bend=0.8, flow='water')
        pipe([(19, 24, 0.6), (21, 24, 0.6), (21, 16.5, 0.6), (6, 16.5, 0.6), (6, 14.5, 0.6)], 0.3, 'pipe_w', seg=16, bend=0.8, flow='water')
        for x in (-3.4, 6, 17):
            box((x, 18, 0), (0.25, 0.25, 4.7), 'struct', bevel=0)
    for (a, x) in CTS:
        with ctx(asset=a, unit='towers', heat='ct'):
            ct_cell((x, 24), w=4.6, rate=2.4, name=f'{a}.fan')
        with ctx(asset=a, unit='towers'):
            pipe([(x, 18, 5.0), (x, 21.4, 5.0)], 0.2, 'pipe_w', seg=12, flow='water')
    # terminal AHUs at the end of the loop
    block(40, -9, 52, 9, 7, 'term', windows=True)
    with ctx(unit='term', asset=None):
        for k in range(3):
            box((43 + k * 3, 0, 7.0), (2.4, 5, 1.6), 'machine', bevel=0.05)
            box((43 + k * 3, 2.8, 7.0), (1.2, 0.6, 2.4), 'alu', bevel=0.03)
        pipe([(44, 5, 5.5), (24.6, 5, 5.5)], 0.3, 'pipe_c', seg=16, flow='chw')
    tree((-8, 28), 1.0)
    tree((54, 28), 1.1, alt=True)


# ================================================================ power
DGS = [('DG-01', -23), ('DG-02', -18.5), ('DG-03', -14)]
UPSS = [('UPS-01', 7), ('UPS-02', 11.5), ('UPS-03', 16), ('UPS-04', 20.5)]
BDS = [('BD-01', -5), ('BD-02', 0), ('BD-03', 5)]


def switchbay(x, y, a):
    """33 kV bay: gantry, isolator, breaker, CTs and the cable riser."""
    with ctx(asset=a, unit='grid'):
        for dy in (-2.6, 2.6):
            for dx in (-0.25, 0.25):
                box((x + dx, y + dy, 0), (0.14, 0.14, 8), 'steel', bevel=0)
        box((x, y, 7.8), (0.7, 5.8, 0.4), 'steel', bevel=0)
        for k, px in enumerate((x - 3.6, x - 1.2, x + 1.2)):
            for ph in (-1.0, 0.0, 1.0):
                box((px, y + ph, 0), (0.3, 0.3, 2.2), 'struct', bevel=0)
                lathe((px, y + ph, 2.2), [(0.09, 0)] + [(0.16 if j % 2 else 0.1, 0.12 + j * 0.12) for j in range(9)] + [(0.06, 1.2)], 'porcelain', seg=10)
                if k == 1:
                    cyl((px, y + ph, 3.4), (px, y + ph, 4.2), 0.18, 'steel', seg=12)
        for ph in (-1.0, 0.0, 1.0):
            cyl((x - 3.6, y + ph, 3.5), (x + 1.2, y + ph, 3.5), 0.03, 'copper', seg=6)
            cyl((x - 0.25, y + ph, 7.8), (x - 3.6, y + ph, 3.5), 0.03, 'copper', seg=6)


def power():
    ground(-28, -32, 66, 28, 'gravel')
    ground(0, -30, 66, 28, 'paving', z=0.01, t=0.05)
    road((-28, -30), (66, -30), w=6)
    with ctx(unit='grid', asset=None):
        box((-15, 0, 0), (16, 14, 0.06), 'gravel', bevel=0)
        for (x0, y0, x1, y1) in ((-23, -7, -7, -7), (-23, 7, -7, 7)):
            for k in range(9):
                xx = x0 + k * 2
                box((xx, y0, 0), (0.06, 0.06, 2.2), 'steel', bevel=0)
            box(((x0 + x1) / 2, y0, 2.1), (16, 0.04, 0.04), 'steel', bevel=0)
    for y in (-3, 3):
        switchbay(-15, y, 'PCC-01')
    for y in (-4, 4):
        with ctx(asset='PCC-01', unit='grid', heat='xfmr'):
            transformer((-3, y, 0), s=1.3)
        with ctx(asset='PCC-01', unit='grid'):
            cyl((-11, y * 0.75, 4.0), (-3.6, y, 4.1), 0.05, 'copper', seg=6, flow='power')
            pipe([(-1.4, y, 2.6), (2, y, 2.6), (4, y, 2.6)], 0.25, 'busbar', seg=4, flow='power')
    block(4, -8, 24, 8, 5, 'pcc', windows=False)
    with ctx(asset='PCC-01', unit='pcc'):
        panels((6, -4, 0.08), 21, w=0.75, d=0.8)
        panels((6, 3, 0.08), 21, w=0.75, d=0.8, rot=0)
        box((14, -0.5, 0.08), (3.0, 1.0, 0.9), 'wood', bevel=0.03)
    # bus ducts: out of the PCC to the three load rooms (thermal: hottest phase joint)
    for (a, y) in BDS:
        with ctx(asset=a, unit='bd', heat='bd'):
            box((24.4, y, 2.3), (0.6, 0.7, 2.0), 'busbar', bevel=0.03)
            box((37.5, y, 3.8), (26, 0.7, 0.5), 'busbar', bevel=0.04)
            for k in range(9):
                box((25 + k * 3.1, y, 3.75), (0.18, 0.8, 0.6), 'steel', bevel=0.02)   # joint covers
        with ctx(asset=a, unit='bd'):
            for k in range(5):
                xx = 27 + k * 5.5
                box((xx, y, 0), (0.18, 0.18, 3.55), 'struct', bevel=0)
                box((xx, y, 3.55), (0.2, 1.1, 0.15), 'struct', bevel=0)
        block(51, y - 2, 57, y + 2, 5, a, windows=False, asset=a)
    with ctx(asset='BD-02', unit='bd', heat='bdj'):
        box((48, 0, 3.6), (0.9, 1.0, 0.9), 'busbar', bevel=0.05)
    # DG house
    shed(4, -27, 24, -11, 6, 'dg', doors=(('w', -19, 4, 4.5),), windows=False)
    for (a, y) in DGS:
        with ctx(asset=a, unit='dg'):
            dg_set((13, y, 0.06), rot=PI, s=1.0)
            tank_v((20.8, y, 0.06), 0.65, 1.5, 'white', roof='dome', ladder_=False)
            pipe([(13.6, y + 0.6, 5.5), (13.6, y + 0.6, 7.4)], 0.18, 'steel', seg=12)
            pipe([(10, y, 2.4), (8, y, 4.2), (8, -8.5, 4.2)], 0.12, 'dark', seg=8, bend=0.6, flow='power')
    # UPS rooms with battery racks (thermal: battery room temperature)
    block(4, 11, 24, 23, 4.5, 'ups', windows=False)
    with ctx(unit='ups', asset=None):
        for xx in (9.2, 13.8, 18.3):
            box((xx, 17, 0.08), (0.2, 11.6, 4.0), 'wall2', bevel=0)
    for (a, x) in UPSS:
        with ctx(asset=a, unit='ups'):
            box((x, 13.2, 0.08), (2.8, 1.2, 2.1), 'panel', bevel=0.03)
            box((x - 0.6, 12.59, 1.3), (0.9, 0.02, 0.6), 'screen', bevel=0)
            for k in range(3):
                box((x + 0.3 + k * 0.32, 12.59, 0.3), (0.2, 0.02, 0.8), 'wall2', bevel=0)
            pipe([(x, 13.2, 2.18), (x, 11.5, 4.2), (x, 8.5, 4.2)], 0.1, 'dark', seg=8, bend=0.5, flow='power')
        for r in range(3):
            with ctx(asset=a, unit='ups', heat='batt'):
                box((x, 16 + r * 2, 0.08), (3.4, 1.0, 0.12), 'struct', bevel=0)
                for tier in range(4):
                    for j in range(6):
                        box((x - 1.4 + j * 0.56, 16 + r * 2, 0.25 + tier * 0.45), (0.5, 0.8, 0.36), 'battery', bevel=0.02)
                for dx in (-1.65, 1.65):
                    box((x + dx, 16 + r * 2, 0.08), (0.08, 0.9, 1.9), 'struct', bevel=0)
    tree((-26, 22), 1.0)
    tree((62, 22), 1.0, alt=True)


# ================================================================ water and fire
HYD = [(34, 8), (70, 8), (70, 34), (34, 34)]


def water():
    # paving pad with the raw water pit left open
    for (x0, y0, x1, y1) in ((-22, -14, -0.6, 40), (12.6, -14, 78, 40), (-0.6, -14, 12.6, -6.6), (-0.6, 6.6, 12.6, 40)):
        ground(x0, y0, x1, y1, 'paving')
    road((-22, -12), (78, -12), w=6)
    # raw water tank: underground, open to the view with its pump pit
    with ctx(asset='UGT-01', unit='ugt'):
        for (x, y, w, d) in ((6, -6.3, 12.6, 0.6), (6, 6.3, 12.6, 0.6), (-0.3, 0, 0.6, 12.6), (12.3, 0, 0.6, 12.6)):
            box((x, y, -3.4), (w, d, 3.8), 'concrete', bevel=0.02)
        box((6, 0, -3.5), (12.6, 12.6, 0.1), 'concrete2', bevel=0)
        with ctx(heat=None):
            box((6, 0, -3.4), (12.0, 12.0, 2.6), 'water', bevel=0)
        handrail((-0.5, -6.6), (12.5, -6.6), 0.4, mat='yellow')
        handrail((-0.5, 6.6), (12.5, 6.6), 0.4, mat='yellow')
        for (x, y) in ((16, -1.5), (16, 1.5)):
            pump_h((x, y, 0), 0, 1.2, 'blue')
            pipe([(11, y, -2.0), (11, y, 0.58), (15.2, y, 0.58)], 0.12, 'pipe_w', seg=10, bend=0.3, flow='water')
        box((16.6, 0, 0), (4, 5.4, 0.08), 'concrete', bevel=0)
    # treatment and RO
    shed(20, -8, 36, 8, 6, 'wtp', doors=(('s', 28, 3.5, 4),), windows=True)
    with ctx(asset='WTP-01', unit='wtp'):
        for (x, y) in ((23, -4), (23, 0)):
            tank_v((x, y, 0.06), 1.1, 2.6, 'blue', roof='dome', ladder_=False)
        for r in range(3):
            for c in range(4):
                cyl((27, -5 + c * 1.0, 0.8 + r * 0.8), (33, -5 + c * 1.0, 0.8 + r * 0.8), 0.22, 'white', seg=14)
        for x in (27.2, 32.8):
            box((x, -3.5, 0.06), (0.15, 4.2, 2.6), 'struct', bevel=0)
        box((30, -6.2, 0.06), (6, 0.8, 0.6), 'machine', bevel=0.03)
        pump_h((28, -7.0, 0.06), 0, 0.8, 'teal', casing='ss')
        for i, x in enumerate((29, 31.5, 34)):
            tank_v((x, 4.5, 0.06), 0.65, 1.4, 'yellow' if i == 1 else 'white', roof='flat', ladder_=False)
            motor((x, 4.5, 1.75), (0, 0, 1), 0.4, 0.12, 'blue')
        cabinet((24.5, 6.6, 0.06), (2.0, 0.6, 2.0), 'panel', face=(0, -1))
        pipe([(17.4, 0, 1.6), (20, 0, 1.6), (23, 1.4, 1.6), (23, 1.4, 2.9)], 0.12, 'pipe_w', seg=10, bend=0.3, flow='water')
        pipe([(34, 0, 1.0), (40, 0, 1.0), (40, 0, 15.2), (41.2, 0, 15.2)], 0.14, 'pipe_w', seg=10, bend=0.5, flow='water')
    # overhead tank on its staging
    with ctx(asset='OHT-01', unit='oht'):
        for dx in (-2.4, 2.4):
            for dy in (-2.4, 2.4):
                box((44 + dx, dy, 0), (0.6, 0.6, 14), 'concrete', bevel=0.03)
        for zz in (4.7, 9.4):
            for (a, b) in (((41.6, -2.4), (46.4, -2.4)), ((41.6, 2.4), (46.4, 2.4)), ((41.6, -2.4), (41.6, 2.4)), ((46.4, -2.4), (46.4, 2.4))):
                beam((a[0], a[1], zz), (b[0], b[1], zz), 0.4, 'concrete')
        box((44, 0, 13.6), (6.4, 6.4, 0.4), 'concrete', bevel=0.03)
        lathe((44, 0, 14), [(4, 0), (4, 4), (3.9, 4.05), (0.3, 4.7), (0.0, 4.72)], 'concrete2', seg=36, cap0=True)
        ladder(44, -4.3, 0, 18)
        pipe([(46, 1, 14), (46, 1, 1.0), (52, 6, 1.0), (52, 10, 1.0)], 0.12, 'pipe_w', seg=10, bend=0.5, flow='water')
    # fire water tank and pump house
    with ctx(asset='FP-01', unit='fp'):
        for (x, y, w, d) in ((-10, 17.1, 10, 0.3), (-10, 26.9, 10, 0.3), (-14.85, 22, 0.3, 10), (-5.15, 22, 0.3, 10)):
            with cover((0, -1 if y < 20 else 1, 0) if d < 1 else (-1 if x < -10 else 1, 0, 0)):
                box((x, y, 0), (w, d, 4), 'concrete', bevel=0.02)
        with cover((0, 0, 1)):
            box((-10, 22, 4), (10.2, 10.2, 0.25), 'concrete2', bevel=0)
        box((-10, 22, 0.05), (9.4, 9.4, 3.4), 'waterc', bevel=0)
    shed(0, 16, 18, 28, 5, 'fp', doors=(('s', 9, 3.5, 3.8),), windows=False)
    with ctx(asset='FP-01', unit='fp'):
        pump_h((4, 19, 0.06), 0, 1.7, 'fire', casing='fire')
        pump_h((4, 23, 0.06), 0, 1.7, 'fire', casing='fire')
        box((9.6, 23, 0.06), (2.6, 1.4, 1.6), 'yellow', bevel=0.06)          # diesel engine
        box((9.6, 24.2, 0.06), (1.2, 0.6, 1.8), 'panel', bevel=0.03)
        pump_h((12.5, 19, 0.06), 0, 0.9, 'fire', casing='fire')            # jockey pump
        tank_v((15.5, 25, 0.06), 0.7, 2.6, 'fire', roof='dome', ladder_=False)
        cabinet((15, 17.0, 0.06), (1.8, 0.6, 2.0), 'fire', face=(0, 1))
        pipe([(-5.2, 20, 0.8), (3.0, 19, 0.8)], 0.18, 'fire', seg=12, bend=0.5, flow='water')
        pipe([(-5.2, 24, 0.8), (3.0, 23, 0.8)], 0.18, 'fire', seg=12, bend=0.5, flow='water')
        pipe([(3.75, 19, 1.85), (3.75, 21, 2.4), (18, 21, 2.4), (34, 21, 2.4), (34, 21, 0.5)], 0.2, 'fire', seg=12, bend=0.6, flow='water')
    # hydrant ring main round the terminal
    with ctx(asset='FP-01', unit='ring'):
        ring = [V((x, y, 0.5)) for (x, y) in HYD] + [V((HYD[0][0], HYD[0][1], 0.5))]
        pipe(ring, 0.2, 'fire', seg=12, bend=1.2, flow='water')
        for k in range(4):
            (x0, y0), (x1, y1) = HYD[k], HYD[(k + 1) % 4]
            for j in range(1, 4):
                x, y = x0 + (x1 - x0) * j / 4, y0 + (y1 - y0) * j / 4
                lathe((x, y, 0), [(0.2, 0), (0.2, 0.15), (0.14, 0.2), (0.14, 0.85), (0.18, 0.9), (0.18, 1.0), (0.0, 1.12)], 'fire', seg=12)
                cyl((x - 0.25, y, 0.65), (x + 0.25, y, 0.65), 0.06, 'fire', seg=8)
    block(37, 12, 67, 30, 6, 'ring', windows=True, bands=[2.0, 4.4])
    with ctx(asset='FAP-01', unit='ring'):
        cabinet((37.5, 13.2, 0.08), (1.6, 0.6, 2.2), 'fire', face=(0, -1))
        box((37.5, 12.9, 1.6), (1.1, 0.02, 0.4), 'screen', bevel=0)
    tree((-20, 36), 1.0)
    tree((74, -6), 1.0, alt=True)


AREAS = {'terminal': terminal, 'chw': chw, 'power': power, 'water': water}
VIEWS = {
    'terminal': {'overview': ((-40, -95, 70), (40, 0, 3), 30), 'check': ((-6, -40, 22), (12, -6, 2), 30), 'pier': ((50, -40, 26), (74, 0, 4), 30)},
    'chw': {'overview': ((-30, -50, 40), (20, 6, 2), 30), 'plant': ((-12, -26, 16), (6, 0, 2), 30)},
    'power': {'overview': ((-40, -70, 48), (20, -2, 2), 30), 'ups': ((-2, 0, 16), (14, 17, 1), 30)},
    'water': {'overview': ((-30, -60, 48), (28, 12, 2), 30), 'fp': ((-8, 4, 14), (6, 22, 1), 30)},
}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = args[args.index('--area') + 1] if '--area' in args else 'terminal'
    K.run(AREAS[area], VIEWS[area], f'airport-{area}.glb')
