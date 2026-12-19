"""Dissolving pulp and viscose staple fibre: the 3D twin model, built with Blender (bpy) and exported as one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/pulp_fibre.py --out web/public/models/pulp-fibre.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/pulp-fibre.js): the prehydrolysis kraft digester (DIG-01),
the bleach line with drum washers (BL-01) and the pulp drying machine in its hall (PM-01: wire, presses, dryer,
cutter, bale press; rolls turn, the sheet moves); viscose preparation (VP-01: steeping press house, xanthators with
turning agitators, ripening tanks); the spinning hall with spinning machines SP-01 and SP-02 (acid bath troughs,
spinnerets, godets turning, the tow moving to after-treatment); after-treatment and cutter (AT-01) and the fibre dryer
(DRY-01) with bales; CS2 recovery (CS2-01: condensers, carbon adsorbers, stack), the acid bath evaporation station
(ACID-01) and the main incomer (GRID-01).

Cutaway: the halls open, the digester and bleach towers on the pulp, the ripening tanks on the viscose, the acid bath
troughs on the bath at its live temperature, the after-treatment beds and the dryer on the fibre.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam  # noqa: E402
from equip import (mats, mats_extra, motor, chimney, belt, transformer, tree, pad, road, tank, cabinet,  # noqa: E402
                   quarters, structure, pump, run, hall, vessel, column, hx)
from pulp_parts import paper_machine, digester, bleach_line, evap_train, roll  # noqa: E402

SPIN = [('SP-01', 2.0), ('SP-02', 8.0)]
SX0, SX1 = -10.0, 22.0


def viscose():
    with ctx(unit='visc', asset='VP-01'):
        box((-44, 14, 0), (10, 8, 8), 'wall', bevel=0.1)                         # steeping press and shredders
        box((-44, 14, 8), (10.4, 8.4, 0.35), 'roof', bevel=0.04)
        for z in (2.0, 5.0):
            box((-44, 9.97, z), (8.0, 0.08, 1.2), 'glass', bevel=0)
        for k, x in enumerate((-34.0, -29.0)):                                 # xanthators (churns)
            box((x, 14, 0), (3.6, 3.6, 1.0), 'struct', bevel=0.04)
            quarters((x, 14, 1.0), [(0.3, 0), (1.5, 0.6), (1.5, 3.0), (0.4, 3.8)], 'ss_v', seg=28, dirs=[(0, -1, 0), (0, 1, 0)],
                     lining=([(1.4, 0.6), (1.4, 3.0)], 'steel', 'visc'), heat='visc')
            motor((x, 14, 4.8), (0, 0, 1), 1.0, 0.4, 'blue')
            with ctx(cut='inner', heat='visc'):
                lathe((x, 14, 1.4), [(0, 0), (1.3, 0.2), (1.35, 1.6), (0, 1.6)], 'liquor', seg=20)
                with ctx(spin='y:2.5', origin=(x, 14, 3.0), name=f'VP-01.agit{k}'):
                    cyl((x, 14, 1.4), (x, 14, 4.8), 0.07, 'steel', seg=6)
                    for b in range(3):
                        t = b * 2 * math.pi / 3
                        box((x + math.cos(t) * 0.6, 14 + math.sin(t) * 0.6, 1.6), (1.1, 0.15, 0.4), 'steel', bevel=0, rotz=t)
        for (x, y) in ((-22, 10), (-18, 10), (-22, 16), (-18, 16)):           # dissolvers and ripening tanks
            tank(x, y, 1.5, 6.0, mat='ftank', roof='cone', cut=[(0, -1, 0), (0, 1, 0)], heat='ripen', fill=('liquor', 4.8), seg=28, stair=False)
        for k in range(2):
            box((-14.5, 11 + k * 3, 0), (1.6, 1.2, 1.8), 'casing', bevel=0.06)  # candle filters
        pipe([(-16, 13, 3.0), (-12.6, 13, 3.0), (-12.6, 6.0, 3.0), (-9.6, 5.0, 2.6)], 0.15, 'steel', seg=8, bend=0.8, flow='chem')


def spinning():
    hall(-13.0, -2.0, 25.0, 12.0, 7.5, 'spin', crane=False)
    for (aid, y) in SPIN:
        u = aid.lower()
        with ctx(unit=u, asset=aid):
            L = SX1 - SX0
            cx = (SX0 + SX1) / 2
            box((cx, y, 0), (L, 2.4, 0.4), 'concrete2', bevel=0.03)
            box((cx, y, 0.4), (L, 2.2, 0.7), 'frp', bevel=0.05, heat='bath')            # acid bath trough
            with ctx(heat='bath'):
                box((cx, y, 1.06), (L - 0.2, 2.0, 0.04), 'electrolyte', bevel=0)
            box((cx, y + 1.9, 0), (L, 1.2, 2.6), 'casing', bevel=0.06)                  # metering pumps and candle filters
            box((cx, y + 1.9, 2.6), (L, 1.0, 0.25), 'struct', bevel=0.02)
            for k in range(16):                                                       # spinneret goosenecks
                xx = SX0 + 1.5 + k * (L - 3) / 15
                pipe([(xx, y + 1.3, 2.4), (xx, y + 0.3, 2.4), (xx, y + 0.3, 1.0)], 0.05, 'steel', seg=5, bend=0.15)
                cyl((xx, y + 1.35, 1.8), (xx, y + 1.35, 2.3), 0.1, 'casing', seg=8)
            # hood over the trough (cover) and exhaust
            with ctx(cut='cover', panel=new_panel()):
                emit(([V((SX0, y - 1.2, 1.1)), V((SX1, y - 1.2, 1.1)), V((SX1, y - 0.3, 2.6)), V((SX0, y - 0.3, 2.6))], [(0, 1, 2, 3)], None), 'clad')
            for k, xx in enumerate((SX0 - 0.6, SX1 + 0.6)):                          # godets (turn)
                roll(xx, y - 0.2, 1.9, 0.45, 2.0, mat='steel', spin=True, name=f'{aid}.godet{k}', rate=3.0)
            with ctx(flow='tow'):                                                     # the tow to after-treatment
                pipe([(SX0 - 0.6, y - 0.2, 2.35), (SX1 + 0.6, y - 0.2, 2.35), (SX1 + 3.5, 5.0, 2.4), (26.0, 5.0, 2.4)], 0.12, 'fibre', seg=8, bend=1.0)
            box((SX1 + 1.8, y - 0.2, 0), (1.0, 1.0, 1.5), 'blue', bevel=0.04)
    with ctx(unit='spin', asset='SP-01'):
        pipe([(6, -1.0, 7.5), (6, -1.0, 9.0), (6, -4.0, 9.0), (24, -4.0, 9.0), (24, 22.0, 9.0), (24.0, 22.6, 8.0)], 0.6, 'frp', seg=14, bend=1.5, flow='gas')
        for (x, y) in ((15, -4), (24, -4), (24, 8), (24, 16)):
            box((x, y, 0), (0.4, 0.4, 8.6), 'struct', bevel=0)


def after():
    hall(26.0, -1.0, 58.0, 11.0, 7.0, 'after', crane=False)
    with ctx(unit='after', asset='AT-01'):
        box((33, 5, 0), (13, 4.6, 0.6), 'struct', bevel=0.04)
        box((33, 5, 0.6), (13, 4.2, 1.8), 'frp', bevel=0.06, heat='at')
        with ctx(cut='cover', panel=new_panel(), heat='at'):
            for k in range(4):
                box((27.4 + k * 3.25, 5, 2.4), (3.0, 4.4, 0.8), 'casing', bevel=0.06)
        with ctx(cut='inner', heat='at'):
            box((33, 5, 2.4), (12.6, 1.6, 0.1), 'fibre', bevel=0)
        for k in range(4):
            pump((28 + k * 3.25, 8.4, 0.1), 0.0, 0.6, 'teal')
        box((41, 5, 0), (2.6, 2.6, 3.4), 'green', bevel=0.08)                          # cutter
        motor((41, 6.6, 2.6), (0, 1, 0), 1.0, 0.4, 'blue')
    with ctx(unit='dry', asset='DRY-01'):
        box((48, 5, 0), (10.5, 4.4, 0.5), 'struct', bevel=0.04)
        for (c, s, n) in (((48, 2.9, 0.5), (10, 0.2, 3.0), (0, -1, 0)), ((48, 7.1, 0.5), (10, 0.2, 3.0), (0, 1, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n, heat='fdry'):
                box(c, s, 'casing', bevel=0.04)
                for k in range(5):
                    box((44 + k * 2.0, c[1] + n[1] * 0.12, 0.8), (1.4, 0.05, 2.0), 'clad', bevel=0)
        with ctx(cut='cover', panel=new_panel(), heat='fdry'):
            box((48, 5, 3.5), (10.2, 4.4, 0.3), 'casing', bevel=0.04)
        box((43, 5, 0.5), (0.2, 4.2, 3.0), 'casing', bevel=0)
        box((53, 5, 0.5), (0.2, 4.2, 3.0), 'casing', bevel=0)
        with ctx(cut='inner', heat='fdry'):
            box((48, 5, 1.4), (9.6, 3.0, 0.25), 'fibre', bevel=0)
        for k in range(3):
            cyl((44.5 + k * 3.5, 5, 3.8), (44.5 + k * 3.5, 5, 6.0), 0.35, 'clad', seg=10)
        box((55.5, 5, 0), (2.0, 2.4, 2.6), 'blue', bevel=0.06)                         # baler
        for (x, y) in ((55.5, 2.2), (55.5, 8.0), (53.5, 8.0)):
            box((x, y, 0), (1.4, 1.4, 1.3), 'fibre', bevel=0.06)


def recovery():
    with ctx(unit='cs2', asset='CS2-01'):
        box((31, 24, 0), (20, 10, 0.4), 'concrete', bevel=0.04)
        for x in (24.0, 28.0):
            column(x, 24, 1.1, 10.0, mat='frp', platforms=2, heat='cs2')
        for (x, y) in ((33, 21.5), (33, 26.5), (37, 21.5), (37, 26.5)):              # carbon adsorbers
            vessel(x, y, 0.6, 1.3, 4.0, mat='steel')
            for k in range(4):
                t = k * math.pi / 2 + math.pi / 4
                box((x + math.cos(t) * 1.0, y + math.sin(t) * 1.0, 0.4), (0.25, 0.25, 1.2), 'struct', bevel=0)
        hx(26.0, 29.0, 1.4, 4.0, 0.6)
        pipe([(24, 24, 13.6), (24, 24, 14.4), (33, 24, 14.4), (33, 21.5, 6.2)], 0.35, 'frp', seg=10, bend=0.8, flow='gas')
        pipe([(37, 26.5, 6.2), (37, 26.5, 7.0), (42, 24, 7.0)], 0.35, 'frp', seg=10, bend=0.8, flow='gas')
    chimney((42.0, 24.0, 0), 30.0, 0.9, heat='stack', asset='CS2-01')
    evap_train((0, 24), 5, 'ACID-01', 'acid', heat='ev')
    with ctx(unit='acid', asset='ACID-01'):
        pipe([(6, 22.0, 2.0), (6, 12.6, 2.0), (6, 10.2, 1.2)], 0.2, 'frp', seg=10, bend=0.8, flow='chem')
        for k in range(2):
            tank(15 + k * 4.0, 30.5, 1.5, 5.0, mat='frp', roof='flat', stair=False)


def power():
    with ctx(unit='power', asset='GRID-01'):
        box((-11, 29, 0), (12, 8, 0.08), 'gravel', bevel=0)
        transformer((-8, 28, 0), 1.5)
        for k in range(5):
            cabinet((-15.5 + k * 1.3, 31, 0), (1.2, 1.0, 2.4), 'panel')


def site():
    pad(-72, -36, 62, 36)
    road((-72, -33), (-50, -33), 7.0)              # log trucks in (stub)
    road((60, -8), (60, 8), 6.0)                   # fibre bales out (stub)
    for at in ((-66, 30), (-50, 32), (52, 30)):
        tree(at)


def build():
    mats()
    mats_extra()
    from lib import material
    material('ss_v', '#b8bec5', 0.8, 0.3)
    site()
    digester((-60, -22), 26.0, 2.2, 'DIG-01', 'pulp')
    bleach_line((-52, -16), 3, 'BL-01', 'pulp')
    with ctx(unit='pulp', asset='DIG-01'):
        pipe([(-57.8, -22, 3.0), (-54, -20, 3.0), (-52, -18.2, 15.0)], 0.25, 'clad', seg=10, bend=1.0, flow='pulp')
    with ctx(unit='pulp', asset='BL-01'):
        pipe([(-40, -16, 16.4), (-38, -16, 16.4), (-34.0, -22, 3.0), (-31.6, -22, 2.4)], 0.25, 'clad', seg=10, bend=1.0, flow='pulp')
    paper_machine(at=(-30.0, -22.0), ln=40.0, w=5.0, pm='PM-01', dry='PM-01', wnd='PM-01', unit='pulpm', sheet='pulp', n_dry=6, tag='PM01', end='bale')
    viscose()
    spinning()
    after()
    recovery()
    power()


VIEWS = {
    'overview': ((-95, -120, 85), (-5, 0, 4), 30),
    'spin': ((-20, -20, 22), (6, 5, 1), 32),
    'pulp': ((-70, -55, 35), (-35, -20, 5), 30),
    'visc': ((-50, -10, 25), (-28, 13, 2), 32),
}


if __name__ == '__main__':
    run(build, VIEWS, 'pulp-fibre.glb')
