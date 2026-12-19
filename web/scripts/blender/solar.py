"""Solar portfolio (Suryodaya Renewables): one 3D twin model per plant, built with Blender (bpy), one GLB each.

    python web/scripts/blender/solar.py --plant bhadla --out web/public/models/solar-bhadla.glb [--pack] [--renders DIR]

Same layout as the old procedural twins (solar-twin.jsx): two module blocks side by side (single-axis trackers at
Bhadla and Kurnool, fixed tilt at Pavagada), one inverter station per block with its inverters and the
inverter-duty transformer, the tracker row controller, the weather and soiling stations at the west end, the 33 kV
line to the 33/220 kV pooling substation and the 220 kV line out. Asset ids are those of demos/solar.js.
Cutaway opens the central inverters (IGBT stacks, DC bus, AC chokes) and the pooling transformer (core and windings).
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, beam, g_box  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, tilted_box, transformer, transformer_core, hv_bay,  # noqa: E402
                          gantry, line_tower, pole_line, control_room, cabinet, weather_mast, soiling_station, fence)

BW, GAP, Y0, Y1 = 44.0, 10.0, -18.0, 18.0
TRK_ANG = 0.35            # tracker rows shown turned towards the morning sun (about 20 degrees)


def bx(i):
    return -40 + i * (BW + GAP)


PLANTS = {
    'bhadla': dict(ptr='BH-PTR-01', wms='BH-WMS-01', sms='BH-SMS-01', mva=1.5, blocks=[
        dict(key='a', invs=['BH-INV-01', 'BH-INV-02', 'BH-INV-03'], idt='BH-IDT-03', trk=None, tracker=True),
        dict(key='b', invs=['BH-INV-04'], idt=None, trk='BH-TRK-07', tracker=True)]),
    'pavagada': dict(ptr='PV-PTR-01', wms='PV-WMS-01', sms='PV-SMS-01', mva=1.3, tilt=0.3, blocks=[
        dict(key='a', invs=['PV-INV-01', 'PV-INV-02'], idt=None, trk=None, tracker=False, string=True),
        dict(key='b', invs=['PV-INV-05', 'PV-INV-06'], idt='PV-IDT-02', trk=None, tracker=False, string=True)]),
    'kurnool': dict(ptr='KN-PTR-01', wms='KN-WMS-01', sms='KN-SMS-01', mva=1.2, blocks=[
        dict(key='a', invs=['KN-INV-01', 'KN-INV-02'], idt=None, trk='KN-TRK-12', tracker=True),
        dict(key='b', invs=['KN-INV-03'], idt='KN-IDT-02', trk=None, tracker=True)]),
}


# ---------------------------------------------------------------- module rows
def tracker_row(x, y0, y1, asset, unit):
    """Single-axis tracker row along y (north-south): driven piles, torque tube with bearings, slew drive in the
    middle, purlins and one line of portrait modules turned by TRK_ANG about the tube."""
    zt = 1.75
    with ctx(asset=asset, unit=unit):
        n = int((y1 - y0) / 6.0)
        for k in range(n + 1):
            y = y0 + k * (y1 - y0) / n
            box((x, y, -0.2), (0.16, 0.12, zt + 0.1), 'galv', bevel=0)
            box((x, y, zt - 0.12), (0.24, 0.2, 0.18), 'dark', bevel=0.02)
        cyl((x, y0 - 0.2, zt), (x, y1 + 0.2, zt), 0.065, 'galv', seg=8)
        ym = (y0 + y1) / 2
        box((x, ym, zt - 0.32), (0.4, 0.4, 0.36), 'dark', bevel=0.03)                      # slew drive and motor
        cyl((x + 0.24, ym, zt - 0.15), (x + 0.5, ym, zt - 0.15), 0.08, 'blue', seg=8)
        ca, sa = math.cos(TRK_ANG), math.sin(TRK_ANG)
        for o in (-0.7, 0.7):                                                              # purlins under the modules
            tilted_box((x + o * ca, (y0 + y1) / 2, zt + 0.08 - o * sa), (0.05, y1 - y0 + 0.2, 0.06), TRK_ANG, 'Y', 'pvframe')
        m = int((y1 - y0) / 1.15)
        with ctx(heat='pv'):
            for k in range(m):
                y = y0 + (k + 0.5) * (y1 - y0) / m
                tilted_box((x, y, zt + 0.15), (2.28, (y1 - y0) / m - 0.03, 0.04), TRK_ANG, 'Y', 'pv')


def fixed_row(x0, x1, y, asset, unit, tilt):
    """Fixed-tilt table along x (east-west) facing south: front and rear posts, rafters, two landscape modules
    deep, tilted by tilt about x."""
    depth = 2.3
    zc = 1.45
    ca, sa = math.cos(tilt), math.sin(tilt)
    with ctx(asset=asset, unit=unit):
        n = max(1, int((x1 - x0) / 4.5))
        for k in range(n + 1):
            x = x0 + k * (x1 - x0) / n
            for s in (-1, 1):
                h = zc + s * depth / 2 * 0.8 * sa
                box((x, y + s * depth / 2 * 0.8 * ca, -0.2), (0.1, 0.1, h + 0.1), 'galv', bevel=0)
            tilted_box((x, y, zc - 0.08), (0.06, depth * 1.02, 0.08), tilt, 'X', 'galv')
        for s in (-0.5, 0.5):
            tilted_box(((x0 + x1) / 2, y + s * depth * 0.6 * ca, zc - 0.02 + s * depth * 0.6 * sa), (x1 - x0 + 0.1, 0.05, 0.05), tilt, 'X', 'pvframe')
        m = int((x1 - x0) / 2.3)
        with ctx(heat='pv'):
            for k in range(m):
                x = x0 + (k + 0.5) * (x1 - x0) / m
                for s in (-0.5, 0.5):
                    tilted_box((x, y + s * 1.14 * ca, zc + s * 1.14 * sa + 0.02), ((x1 - x0) / m - 0.03, 1.1, 0.04), tilt, 'X', 'pv')


# ---------------------------------------------------------------- inverter station
def central_inverter(x, y, asset, unit):
    """Outdoor central inverter (2.5 to 3.3 MW): enclosure with louvres and roof hood; cutaway shows the IGBT stacks,
    DC bus and AC chokes."""
    with ctx(asset=asset, unit=unit):
        box((x, y, 0.5), (3.0, 2.2, 0.15), 'dark', bevel=0.02)
        with ctx(cut='cover'):
            box((x, y, 0.65), (3.0, 2.2, 2.35), 'cabinet', bevel=0.03)
            box((x, y, 3.0), (3.3, 2.5, 0.12), 'coping', bevel=0.03)
            for k in range(3):
                box((x - 1.0 + k * 1.0, y - 1.11, 0.75), (0.9, 0.04, 2.1), 'cabinet', bevel=0.01)
                box((x - 1.0 + k * 1.0, y - 1.14, 2.3), (0.6, 0.04, 0.5), 'louvre', bevel=0)
                box((x - 0.7 + k * 1.0, y - 1.15, 1.5), (0.04, 0.04, 0.25), 'dark', bevel=0)
            for s in (-1, 1):
                box((x + s * 1.51, y, 1.0), (0.04, 1.6, 0.9), 'louvre', bevel=0)
            box((x, y + 1.11, 1.0), (2.4, 0.04, 1.4), 'louvre', bevel=0)
        with ctx(cut='inner'):
            for k in range(3):
                box((x - 1.0 + k * 1.0, y + 0.2, 0.65), (0.75, 0.9, 1.7), 'cabdark', bevel=0.02)
                for z in range(4):
                    box((x - 1.0 + k * 1.0, y - 0.27, 0.85 + z * 0.38), (0.6, 0.06, 0.25), 'teal', bevel=0, heat='igbt')
                box((x - 1.0 + k * 1.0, y + 0.2, 2.35), (0.7, 0.85, 0.25), 'louvre', bevel=0)
            for z in (2.55, 2.7):
                box((x, y + 0.6, z), (2.8, 0.08, 0.05), 'copper', bevel=0)
            for k in range(3):
                lathe((x - 1.0 + k * 1.0, y - 0.6, 0.7), [(0.0, 0), (0.22, 0), (0.22, 0.5), (0.0, 0.5)], 'copper', seg=14, heat='igbt')


def string_rack(x, y, asset, unit):
    """String inverter group: galvanised rack with six 225 kW string inverters and the AC combiner box."""
    with ctx(asset=asset, unit=unit):
        for dx in (-1.6, 1.6):
            box((x + dx, y, 0.5), (0.1, 0.1, 2.2), 'galv', bevel=0)
        beam((x - 1.7, y, 2.65), (x + 1.7, y, 2.65), 0.08, 'galv')
        beam((x - 1.7, y, 1.0), (x + 1.7, y, 1.0), 0.08, 'galv')
        tilted_box((x, y + 0.2, 2.95), (3.8, 1.5, 0.05), 0.15, 'X', 'galv')                 # sun shade
        for k in range(6):
            xx = x - 1.35 + (k % 3) * 1.35
            zz = 1.15 if k < 3 else 1.85
            box((xx, y - 0.12, zz), (1.0, 0.22, 0.62), 'cabinet', bevel=0.03, heat='igbt')
            for f in range(5):
                box((xx - 0.36 + f * 0.18, y + 0.0, zz + 0.05), (0.03, 0.2, 0.52), 'galv', bevel=0)
        box((x + 2.4, y, 0.5), (0.9, 0.4, 1.3), 'cabinet', bevel=0.02)


def rmu(x, y, unit):
    with ctx(asset=None, unit=unit):
        box((x, y, 0.5), (1.6, 1.0, 1.8), 'cabinet', bevel=0.02)
        for k in range(3):
            box((x - 0.5 + k * 0.5, y - 0.51, 1.3), (0.3, 0.03, 0.3), 'dark', bevel=0)
        box((x, y, 2.3), (1.8, 1.2, 0.1), 'coping', bevel=0.02)


def inverter_station(b, cx, y):
    """Inverter station on a raised concrete skid: inverters, the inverter-duty transformer in its oil pit, RMU,
    auxiliary transformer and the SCADA box."""
    unit = b['key']
    n = len(b['invs'])
    step = 3.6 if not b.get('string') else 5.0
    L = n * step + 9.0
    x0 = cx - L / 2
    with ctx(asset=None, unit=unit):
        box((cx, y, 0), (L, 4.4, 0.5), 'concrete', bevel=0.04)
        for k in range(int(L / 2)):
            box((x0 + 0.5 + k * 2.0, y - 2.25, 0.05), (1.0, 0.1, 0.35), 'concrete2', bevel=0)
    for i, inv in enumerate(b['invs']):
        x = x0 + 2.0 + i * step
        if b.get('string'):
            string_rack(x, y, inv, unit)
        else:
            central_inverter(x, y, inv, unit)
    xt = x0 + n * step + 3.2
    with ctx(asset=b['idt'], unit=unit):
        box((xt, y, 0.5), (3.4, 3.6, 0.3), 'concrete2', bevel=0.02)                         # oil pit kerb
        transformer((xt, y, 0.55), s=0.55, rot=math.pi / 2, heat='idt' if b['idt'] else None)
        # LV bus duct from the inverters
        pipe([(x0 + 1.0, y + 1.4, 3.0), (xt - 1.4, y + 1.4, 3.0), (xt - 1.4, y + 0.6, 2.3)], 0.14, 'steel', seg=4, bend=0.3)
    rmu(xt + 2.8, y - 0.4, unit)
    with ctx(asset=None, unit=unit):
        box((xt + 2.8, y + 1.2, 0.5), (0.9, 0.6, 1.4), 'cabinet', bevel=0.02)               # SCADA and comms
        cyl((xt + 2.8, y + 1.2, 1.9), (xt + 2.8, y + 1.2, 4.0), 0.03, 'galv', seg=6)


def tracker_controller(at, asset, unit):
    x, y = at
    with ctx(asset=asset, unit=unit):
        box((x, y, -0.2), (0.12, 0.12, 1.8), 'galv', bevel=0)
        box((x, y - 0.15, 0.7), (0.6, 0.25, 0.7), 'cabinet', bevel=0.02)
        tilted_box((x, y, 1.75), (0.7, 0.55, 0.04), -0.45, 'X', 'pv')
        cyl((x + 0.25, y, 1.6), (x + 0.25, y, 2.4), 0.015, 'dark', seg=6)


# ---------------------------------------------------------------- pooling substation
def substation(P, sx):
    ptr = P['ptr']
    with ctx(unit='pss', asset=None):
        pad(sx - 1, -10, sx + 23, 10, 'gravel', 0.1)
        fence(sx - 1, -10, sx + 23, 10)
        control_room(sx + 1, 3.5, sx + 8, 8.5, h=4.0)                                       # 33 kV switch room and SCADA
        for k in range(4):
            box((sx + 2.5 + k * 1.4, 2.2, 0.0), (0.4, 0.6, 0.12), 'concrete2', bevel=0)
    with ctx(unit='pss', asset=ptr):
        transformer((sx + 10, -1.5, 0.1), s=P['mva'], heat='ptr', fans=True, firewall=False, cover=True)
        transformer_core((sx + 10, -1.5, 0.1), s=P['mva'], heat_oil='ptr', heat_wind='ptr_w')
        # 33 kV cables from the switch room to the LV side, 220 kV bay to the gantry
        pipe([(sx + 4.5, 3.4, 0.4), (sx + 4.5, -1.5, 0.4), (sx + 10 + 2.9 * P['mva'] - 0.6, -1.5, 0.4), (sx + 10 + 2.9 * P['mva'] - 0.6, -1.5, 1.3)], 0.12, 'black', seg=8, bend=0.4, flow='power')
        hv_bay(sx + 15.5, -1.5, flow='power', xlen=6.5)
        gantry(sx + 22, -5.5, 2.5, 10.0)
        for k, o in enumerate((-2.4, 0.0, 2.4)):
            pipe([(sx + 10 - 1.2 * P['mva'] + k * 1.2 * P['mva'], -1.5 - 0.6 * P['mva'], 3.9 * P['mva'] + 2.0 * P['mva']),
                  (sx + 14.5, -1.5 + o, 4.6), (sx + 15.5, -1.5 + o, 4.0)], 0.04, 'dark', seg=6, bend=0.2)
            pipe([(sx + 22, -1.5 + o, 6.0), (sx + 22, -1.5 + o, 9.6), (sx + 34, -1.5 + o * 1.8, 17.0), (sx + 47, -1.5 + o * 1.8, 17.0)], 0.04, 'dark', seg=6, bend=0.5,
                 flow='power' if o == 0 else None, asset=None)
    with ctx(unit='pss', asset=None):
        line_tower((sx + 34, -1.5), 20.0, rot=0.0)
        line_tower((sx + 47, -1.5), 20.0)


# ---------------------------------------------------------------- plant
def build_plant(name):
    P = PLANTS[name]
    mats()
    blocks = P['blocks']
    nb = len(blocks)
    sx = bx(nb) + 6
    ground(-62, -42, sx + 60, 32, 'sand')
    road((-52, -31), (sx + 10, -31), 4.0, 'gravel')                                          # service track
    road((sx + 10, -31), (sx + 10, -11), 4.0, 'gravel')
    for i, b in enumerate(blocks):
        x0b = bx(i)
        n = max(1, len(b['invs']))
        for k, inv in enumerate(b['invs']):
            g0, g1 = x0b + k * BW / n, x0b + (k + 1) * BW / n
            asset = b['trk'] or inv
            if b['tracker']:
                rows = max(2, round((g1 - g0) / 4.4))
                for r in range(rows):
                    tracker_row(g0 + (r + 0.5) * (g1 - g0) / rows, Y0, Y1, asset, b['key'])
            else:
                rows = 9
                for r in range(rows):
                    fixed_row(g0 + 0.8, g1 - 0.8, Y0 + 1.2 + r * (Y1 - Y0 - 2.4) / (rows - 1), asset, b['key'], P['tilt'])
        inverter_station(b, x0b + BW / 2, Y0 - 5.5)
        if b['trk']:
            tracker_controller((x0b + BW - 3, Y1 + 1.6), b['trk'], b['key'])
        # DC cable trench from the rows to the station
        with ctx(asset=None, unit=b['key']):
            box((x0b + BW / 2, Y0 - 1.9, 0), (BW - 4, 0.6, 0.12), 'concrete2', bevel=0)
            box((x0b + BW / 2 - 4, Y0 - 2.9, 0), (0.6, 2.2, 0.12), 'concrete2', bevel=0)
        # 33 kV line from the station to the pooling substation
        pts = [(x0b + BW / 2 + 9, Y0 - 9.5), (x0b + BW + 2, Y0 - 9.5)]
        if i == nb - 1:
            pts += [(sx + 4.5, Y0 - 9.5), (sx + 4.5, -9.0)]
        with ctx(asset=None, unit=b['key'] if i < nb - 1 else 'pss'):
            pole_line(pts, h=9.0)
    with ctx(unit='wms'):
        weather_mast((bx(0) - 8, 6), asset=P['wms'])
        soiling_station((bx(0) - 8, -4), asset=P['sms'])
        with ctx(asset=None):
            box((bx(0) - 8, -10, 0), (2.0, 1.4, 2.2), 'cabinet', bevel=0.03)
    substation(P, sx)


VIEWS = {
    'overview': ((-60, -110, 70), (30, -4, 0), 30),
    'station': ((-12, -42, 9), (-18, -22, 1.5), 34),
    'pss': ((60, -30, 18), (84, -1, 3), 32),
}

if __name__ == '__main__':
    args = sys.argv[1:]
    plant = args[args.index('--plant') + 1] if '--plant' in args else 'bhadla'
    run(lambda: build_plant(plant), VIEWS, f'solar-{plant}.glb')
