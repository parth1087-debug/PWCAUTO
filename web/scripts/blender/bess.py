"""Bhadla BESS (100 MW / 200 MWh): the 3D twin model, built with Blender (bpy), one GLB for the web.

    python web/scripts/blender/bess.py --out web/public/models/bess.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (bess-twin.jsx, demos/bess.js): four blocks of ten 20-ft LFP
containers, each pair on a PCS skid (two inverters and a 0.69/33 kV transformer); 33 kV cables to the switch room;
two 33/220 kV power transformers and the 220 kV bay at the POI; the auxiliary transformer, the control building with
the PPC, the fire water tank, the weather mast and a strip of the solar park behind. One site road.
Cutaway opens the containers: 12 racks each, coloured by the hottest cell (rack 8 of C-24 carries the hot cell);
the switch room shows its 33 kV panels.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, beam  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, transformer, transformer_core, hv_bay, gantry,  # noqa: E402
                          line_tower, control_room, cabinet, tank_v, weather_mast, fence, hut_cover, tilted_box)

two = lambda n: f'{n:02d}'  # noqa: E731
cid = lambda n: f"{'ABCD'[(n - 1) // 10]}-{two(n)}"  # noqa: E731
BLOCKS = [('A', 1, -52, 14), ('B', 11, 4, 14), ('C', 21, -52, -14), ('D', 31, 4, -14)]
POS = {}
for _, n0, x0, y in BLOCKS:
    for p in range(5):
        x = x0 + p * 10
        POS[cid(n0 + 2 * p)] = (x, y)
        POS[f'PCS-{two((n0 + 2 * p - 1) // 2 + 1)}'] = (x + 3.5, y)
        POS[cid(n0 + 2 * p + 1)] = (x + 7, y)


def container(a, x, y, unit):
    """20-ft battery container: plinth, corrugated box (cutaway cover), HVAC units on both ends, door, fire
    suppression vent; inside 12 racks of modules with the BMS cabinet."""
    with ctx(asset=a, unit=unit):
        for dy in (-2.6, 0.0, 2.6):
            box((x, y + dy, 0), (2.7, 0.6, 0.3), 'concrete', bevel=0.02)
        with ctx(cut='cover', heat='cont'):
            box((x, y, 0.3), (2.44, 6.06, 2.6), 'white', bevel=0.04)
            for s in (-1, 1):
                for k in range(7):
                    box((x + s * 1.23, y - 2.6 + k * 0.62, 0.4), (0.04, 0.14, 2.4), 'white', bevel=0)
                box((x + s * 1.24, y + 1.9, 0.35), (0.05, 1.0, 2.2), 'white', bevel=0)          # door
            box((x, y, 2.9), (2.3, 5.9, 0.06), 'white', bevel=0)
            box((x - 0.6, y - 1.6, 2.96), (0.5, 0.5, 0.25), 'white', bevel=0)                    # deflagration vent
        for e in (-1, 1):
            box((x, y + e * 3.18, 0.6), (1.9, 0.32, 1.6), 'cabinet', bevel=0)                    # HVAC
            box((x, y + e * 3.35, 0.9), (1.4, 0.02, 1.0), 'louvre', bevel=0)
        with ctx(cut='inner'):
            for k in range(6):
                for j, s in enumerate((-1, 1)):
                    rack = k * 2 + j + 1
                    hk = 'rackhot' if (a == 'C-24' and rack == 8) else 'rack'
                    rx, ry = x + s * 0.62, y - 2.5 + k * 0.98
                    box((rx, ry, 0.35), (0.62, 0.82, 2.25), 'struct', bevel=0)
                    box((rx - s * 0.03, ry, 0.45), (0.6, 0.76, 2.0), 'black', bevel=0, heat=hk)
            box((x, y + 2.6, 0.35), (0.5, 0.5, 2.0), 'cabinet', bevel=0.02)                        # BMS / DC panel


def pcs_skid(a, x, y, unit):
    """PCS skid: two inverter cabinets and the 0.69/33 kV transformer with its RMU on one steel base."""
    with ctx(asset=a, unit=unit):
        box((x, y, 0), (2.6, 6.4, 0.3), 'concrete', bevel=0.03)
        box((x, y, 0.3), (2.4, 6.2, 0.15), 'dark', bevel=0.02)
        for dy in (-2.0, -0.6):
            cabinet((x, y + dy, 0.45), (1.6, 1.3, 2.3), face=(-1, 0), heat='pcs')
            box((x, y + dy, 2.75), (1.7, 1.4, 0.1), 'coping', bevel=0.02)
        transformer((x, y + 1.6, 0.45), s=0.34, rot=math.pi / 2, heat='pcs_tx')
        box((x + 0.7, y + 2.9, 0.45), (0.8, 0.5, 1.6), 'cabinet', bevel=0.02)                    # RMU


def build():
    mats()
    ground(-130, -46, 124, 44, 'sand')
    with ctx(unit='site', asset=None):
        pad(-60, -22, 54, 22, 'gravel', 0.05)
        fence(-60, -24, 112, 24)
    road((-60, 0), (57, 0), 6.0, 'asphalt')
    for b, n0, x0, y in BLOCKS:
        ub = 'b' + b.lower()
        for p in range(5):
            i1 = n0 + 2 * p
            pcs = f'PCS-{two((i1 - 1) // 2 + 1)}'
            container(cid(i1), *POS[cid(i1)], ub)
            pcs_skid(pcs, *POS[pcs], ub)
            container(cid(i1 + 1), *POS[cid(i1 + 1)], ub)
            px = POS[pcs][0]
            yc = y - 4.6 if y > 0 else y + 4.6
            with ctx(asset=pcs, unit=ub):
                pipe([(px + 0.7, y + (-3.2 if y > 0 else 3.2), 0.5), (px + 0.7, yc, 0.5)], 0.1, 'black', seg=8, bend=0.3, flow='power')
        yc = y - 4.6 if y > 0 else y + 4.6
        with ctx(asset='MVS-01', unit='grid'):
            pipe([(x0 + 3.5, yc, 0.5), (58.0, yc, 0.5), (58.0, 1.5 if y > 0 else -1.5, 0.5)], 0.14, 'black', seg=8, bend=0.6, flow='power')
        with ctx(asset=None, unit=ub):
            box(((x0 + 58) / 2 + 1.7, yc, 0), (58 - x0 - 3, 0.7, 0.1), 'concrete2', bevel=0)     # cable trench
    # switch room, power transformers, 220 kV bay
    with ctx(unit='grid'):
        hut_cover(58, -3, 66, 3, 3.6)
    with ctx(unit='grid', asset='MVS-01'):
        for k in range(8):
            cabinet((59.4 + k * 0.85, 1.6, 0.2), (0.8, 1.1, 2.3), face=(0, -1))
        box((62.0, -1.6, 0.2), (2.0, 0.8, 1.8), 'cabinet', bevel=0.02)
    with ctx(unit='grid'):
        pad(70, -14, 84, 14, 'gravel', 0.06)
    for k, (a, dy) in enumerate((('PTR-01', -7.0), ('PTR-02', 7.0))):
        with ctx(unit='grid', asset=a):
            transformer((76.0, dy, 0.06), s=1.35, heat='ptr', fans=True, firewall=False, cover=(k == 0))
            if k == 0:
                transformer_core((76.0, dy, 0.06), s=1.35, heat_oil='ptr', heat_wind='ptr')
            pipe([(66.0, dy * 0.3, 0.5), (69.0, dy, 0.5), (79.6, dy, 0.5), (79.6, dy, 1.6)], 0.12, 'black', seg=8, bend=0.5, flow='power')
    with ctx(unit='grid', asset='POI-01'):
        pad(86, -9, 106, 9, 'gravel', 0.08)
        fence(86, -9, 106, 9)
        for dy in (-4.0, 4.0):
            hv_bay(89.0, dy, k=3, pitch=1.6, flow='power', xlen=12.0)
            for o in (-1.6, 0.0, 1.6):
                pipe([(76.0 - 1.6 + (o / 1.6 + 1) * 1.6, dy * 1.75 - 0.8 * 1.35, 7.9), (88.0, dy + o, 4.0)], 0.04, 'dark', seg=6, bend=0.2)
        gantry(102.0, -7.0, 7.0, 12.0)
    with ctx(unit='grid', asset=None):
        for o in (-2.4, 0.0, 2.4):
            pipe([(102.0, o, 11.6), (118.0, o * 1.6, 18.0), (140.0, o * 1.6, 18.0)], 0.04, 'dark', seg=6, bend=0.4, flow='power' if o == 0 else None)
        line_tower((118.0, 0.0), 21.0)
    with ctx(unit='grid', asset='AUX-01'):
        transformer((62.0, -12.0, 0.0), s=0.45, heat='aux')
    # control building with the PPC, fire water tank, weather mast
    with ctx(unit='site', asset=None):
        control_room(56, 18, 74, 30, h=6.6)
        box((65.0, 30.4, 0.0), (8.0, 1.0, 0.06), 'paving', bevel=0)
    with ctx(unit='site', asset='PPC-01'):
        box((64.0, 24.0, 7.35), (3.0, 3.0, 1.4), 'cabinet', bevel=0.05)
        cyl((66.0, 26.0, 7.35), (66.0, 26.0, 11.0), 0.05, 'galv', seg=6)
        lathe((66.0, 26.0, 10.2), [(0.0, 0), (0.45, 0.15), (0.0, 0.2)], 'white', ax=(1, 0, 0), seg=16)    # comms dish
    with ctx(unit='site', asset='FIRE-01'):
        box((-66.0, -8.0, 0.0), (8.0, 8.0, 0.3), 'concrete', bevel=0.04)
        tank_v((-66.0, -8.0, 0.3), 3.2, 6.0, mat='redband', roof=0.5)
        box((-61.0, -8.0, 0.3), (2.4, 1.8, 1.6), 'cabinet', bevel=0.03)                           # pump house
        pipe([(-62.6, -9.4, 0.6), (-60.0, -9.4, 0.6), (-60.0, -24.0, 0.6)], 0.1, 'redband', seg=8, bend=0.4)
    with ctx(unit='site'):
        weather_mast((-64.0, 10.0), asset='MET-01')
    # strip of the solar park behind the BESS
    with ctx(unit='solar', asset=None):
        for r in range(7):
            x = -120 + r * 6.0
            for k in range(6):
                y = -30 + k * 10.0
                tilted_box((x, y, 1.6), (2.3, 9.6, 0.04), 0.3, 'Y', 'pv')
                box((x, y - 4, -0.2), (0.1, 0.1, 1.6), 'galv', bevel=0)
                box((x, y + 4, -0.2), (0.1, 0.1, 1.6), 'galv', bevel=0)


VIEWS = {
    'overview': ((-110, -150, 95), (10, 0, 0), 30),
    'c24': ((-22, -40, 14), (-38, -14, 1.5), 34),
    'grid': ((50, -48, 28), (84, 0, 3), 32),
}

if __name__ == '__main__':
    run(build, VIEWS, 'bess.glb')
