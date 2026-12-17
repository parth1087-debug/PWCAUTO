"""Integrated pulp and paper mill: the 3D twin model, built with Blender (bpy) and exported as one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/pulp_paper.py --out web/public/models/pulp-paper.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (demos/pulp-paper.js): the woodyard chip pile and chipper
(CHIP-01) with the chip conveyor to the continuous digester (DIG-01); the four-stage ECF bleach line with drum washers
(BL-01); stock preparation (SP-01); paper machine PM-3 in its machine hall: headbox, wire, press section, the hooded
dryer section (PM3-DRY) with its cylinders, size press, calender, reel and winder (WND-01), all rolls turning and the
sheet moving. Recovery island: evaporator train (EV-01), recovery boiler with ESP and stack (RB-01), causticising
clarifiers (CA-01) and the lime kiln (LK-01, turns); the cogeneration turbine (TG-01) and the effluent plant (ETP-01).

Cutaway: the machine hall and the dryer hood open (cylinders and felt), the digester and bleach towers open on the
pulp, the recovery boiler on its furnace and the lime kiln on its bed.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam  # noqa: E402
from equip import (mats, mats_extra, motor, chimney, belt, gallery, transformer, tree, pad, road, tank, cabinet,  # noqa: E402
                   quarters, structure, pump, run, drum, rack, hall, bag_filter)
from pulp_parts import paper_machine, digester, bleach_line, evap_train, clarifier, chip_pile  # noqa: E402

PM = dict(at=(-6.0, 0.0), ln=60.0, w=4.6, pm='PM-3', dry='PM3-DRY', wnd='WND-01', unit='pm', tag='PM3')


def woodyard():
    chip_pile((-88, -8), 24, 13, 7.5, 'CHIP-01', 'wood')
    with ctx(unit='wood', asset='CHIP-01'):
        box((-72, -12, 0), (8, 6, 7), 'wall', bevel=0.08)
        box((-72, -12, 7), (8.4, 6.4, 0.3), 'roof', bevel=0.04)
        box((-72, -16.0, 0), (3.0, 2.2, 3.0), 'green', bevel=0.06)           # chipper and infeed
        belt([(-80, -16.0, 0.6), (-73.5, -16.0, 1.4)], 1.4, 'chips')
        # chip screen and the conveyor gallery up to the chip bin
        gallery((-68, -10, 7.0), (-51, -0.5, 26.0), w=2.6, h=2.4, flow='chips')
        box((-66, -10, 0), (4, 4, 7.0), 'struct', bevel=0.04)


def recovery():
    evap_train((-74, 30), 6, 'EV-01', 'rec')
    with ctx(unit='rec', asset='RB-01'):
        x, y = -44.0, 32.0
        box((x, y, 0), (15, 13, 0.6), 'concrete', bevel=0.04)
        for (c, sz, n) in (((x, y - 6, 0.6), (14, 0.3, 29.4), (0, -1, 0)), ((x, y + 6, 0.6), (14, 0.3, 29.4), (0, 1, 0)),
                           ((x - 7, y, 0.6), (0.3, 12, 29.4), (-1, 0, 0)), ((x + 7, y, 0.6), (0.3, 12, 29.4), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n, heat='rb_house'):
                box(c, sz, 'wall', bevel=0.05)
                if abs(n[1]) > 0.5:
                    for z in (6, 12, 18, 24):
                        box((x, c[1] + n[1] * 0.18, z), (12, 0.06, 1.4), 'glass', bevel=0)
        with ctx(cut='cover', panel=new_panel(), heat='rb_house'):
            box((x, y, 30.0), (15, 13, 0.6), 'roof', bevel=0.05)
        with ctx(heat='rb'):
            box((x - 1.5, y, 1.0), (7, 7, 22), 'refractory', bevel=0.08)        # furnace water walls
            box((x + 3.5, y, 12.0), (3, 7, 15), 'clad', bevel=0.08)             # generating bank / economiser
            lathe((x, y, 25.5), [(0.4, -2.0), (1.1, -1.7), (1.1, 1.7), (0.4, 2.0)], 'clad', ax=(0, 1, 0), seg=20, cap0=True, cap1=True)  # drum
            with ctx(cut='inner'):
                lathe((x - 1.5, y, 1.2), [(0, 0), (2.4, 0), (1.6, 1.6), (0, 2.2)], 'melt', seg=18)   # char bed
                for k in range(6):
                    box((x - 4.0 + k * 1.0, y, 14.0), (0.12, 6.0, 7.0), 'steel', bevel=0)           # superheater pendants
            for k in range(4):                                             # smelt spouts and dissolving tank
                box((x - 5.2, y - 2.4 + k * 1.6, 1.4), (0.8, 0.4, 0.4), 'orange', bevel=0.02)
            lathe((x - 9.0, y + 4.0, 0.6), [(2.2, 0), (2.2, 4.0), (0, 4.4)], 'shell', seg=24)
        # ESP and stack
        box((x + 13, y, 0), (8, 9, 2.4), 'struct', bevel=0.04)
        box((x + 13, y, 2.4), (8, 9, 10), 'casing', bevel=0.1, heat='esp')
        box((x + 13, y, 12.4), (8.4, 9.4, 0.4), 'roof', bevel=0.04)
        duct([(x + 7, y, 20.0), (x + 9.5, y, 20.0), (x + 9.5, y, 11.0)], 3.0, 3.0, 'clad', bend=1.2, flow='gasf', heat='esp')
        duct([(x + 17.2, y, 6.0), (x + 19.5, y, 6.0)], 2.0, 2.0, 'clad', bend=0, flow='gasf')
    chimney((-22.0, 32.0, 0), 56.0, 1.8, heat='stack', asset='RB-01')
    with ctx(unit='rec', asset='RB-01'):
        pipe([(-74, 30, 16.0), (-74, 26, 16.0), (-48, 26, 16.0), (-48, 26.5, 22.0)], 0.3, 'clad', seg=10, bend=1.0, flow='liquor')
    with ctx(unit='lime', asset='CA-01'):
        clarifier((-14, 26), 5.0, 'CA-01', 'lime', water='liquor', name='CA-01.rake1')
        clarifier((-2, 26), 4.0, 'CA-01', 'lime', water='liquor', name='CA-01.rake2')
        tank(-8, 35, 2.4, 6.0, mat='ftank', roof='cone')
        box((-8, 39.5, 0), (5, 3, 4), 'casing', bevel=0.08)            # slaker
    with ctx(unit='lime', asset='LK-01'):
        drum((8, 32, 4.0), (32, 32, 3.0), 1.6, mat='shell', tyres=3, heat='lk', spin=True, name='LK-01.shell', rate=0.25,
             cut_inside=('limestone', 'lk_bed'))
        box((35.0, 32, 0), (5, 5, 6), 'refractory', bevel=0.1, heat='lk_hood')       # firing hood
        cyl((38.0, 32, 3.2), (40.0, 32, 3.2), 0.4, 'orange', seg=10)
        box((5.5, 32, 0), (3, 4, 7), 'casing', bevel=0.08)                               # feed end
        bag_filter(1.0, 36.0, 9.0, 41.0, 5.0, 5.0, heat='lk_gas', n_mod=2, bags_cut=False)
        duct([(5.5, 33.5, 7.0), (5.5, 36.0, 9.5)], 1.2, 1.2, 'clad', bend=0.6, flow='gasf')
    chimney((12.0, 40.0, 0), 28.0, 1.0, heat='stack', asset='LK-01')


def power_etp():
    with ctx(unit='tg', asset='TG-01'):
        hall(44, 24, 64, 36, 11.0, 'tg', crane=True)
        with ctx(asset='TG-01'):
            box((54, 30, 0), (14, 4.2, 4.0), 'concrete', bevel=0.06)
            lathe((48.5, 30, 5.6), [(0.6, -0.2), (1.4, 0), (1.8, 2.4), (2.0, 4.6), (0.9, 5.2)], 'green', ax=(1, 0, 0), seg=28, cap0=True, cap1=True, heat='turb')
            lathe((55.0, 30, 5.6), [(0.6, -0.2), (1.6, 0), (1.6, 5.0), (0.6, 5.2)], 'green', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
            box((61.0, 30, 4.0), (2.0, 2.2, 2.6), 'blue', bevel=0.08)
            cyl((47.6, 30, 5.6), (62.0, 30, 5.6), 0.25, 'steel', seg=10)
            transformer((66.5, 30, 0), 1.4, math.pi / 2)
    # steam from the recovery boiler to the turbine on a short rack
    with ctx(unit='rec', asset='RB-01'):
        rack((-36.0, 19.0, 0), (46.0, 19.0, 0), w=3.0, h=8.0, tiers=1, step=9.0,
             lines=((-0.6, 0.35, 'clad', 'steam'), (0.6, 0.25, 'teal', None)))
        pipe([(-39.0, 26.0, 25.0), (-39.0, 18.4, 25.0), (-36.0, 18.4, 8.5)], 0.35, 'clad', seg=12, bend=1.2, flow='steam')
        pipe([(46.0, 18.4, 8.5), (48.5, 22.0, 8.5), (48.5, 30.0, 8.0)], 0.35, 'clad', seg=12, bend=1.0, flow='steam')
    with ctx(unit='etp', asset='ETP-01'):
        clarifier((74, -4), 7.0, 'ETP-01', 'etp', name='ETP-01.rake1')
        clarifier((74, 14), 5.0, 'ETP-01', 'etp', water='water', name='ETP-01.rake2')
        box((84, 5, 0), (6, 10, 3.0), 'concrete', bevel=0.05)                # aeration basin and blower house
        box((84, 5, 3.0), (6, 10, 0.08), 'water', bevel=0)
        box((84, 12.5, 0), (4, 3, 3.2), 'wall', bevel=0.06)
        for k in range(2):
            pump((66, -9 + k * 2.5, 0.1), 0.0, 0.8, 'blue')
        pipe([(62, 6, 1.0), (67.5, 0, 1.0), (67.5, -4, 1.0)], 0.35, 'concrete2', seg=10, bend=0.8, flow='water')


def stock_prep():
    with ctx(unit='sp', asset='SP-01'):
        box((-10, 12, 0), (14, 8, 0.4), 'concrete', bevel=0.04)
        for x in (-14, -10, -6):
            tank(x, 10, 1.6, 7.0, mat='ftank', roof='cone', fill=('pulp', 5.0), stair=x == -14)
        for x in (-12, -8):
            box((x, 14.8, 0.4), (1.8, 1.4, 1.4), 'green', bevel=0.06)          # refiners
            motor((x, 14.8 + 0.8, 1.1), (0, 1, 0), 1.2, 0.45, 'blue')
        pipe([(-6, 8.4, 2.0), (-6, 4.0, 2.0), (-8.0, 0.0, 2.2)], 0.25, 'clad', seg=10, bend=0.8, flow='pulp')
    with ctx(unit='fibre', asset='BL-01'):
        pipe([(-24, -4, 16.4), (-20, -4, 16.4), (-16, 8.0, 8.0), (-14, 8.4, 7.4)], 0.25, 'clad', seg=10, bend=1.2, flow='pulp')
    with ctx(unit='fibre', asset='DIG-01'):
        pipe([(-53.6, 0, 3.0), (-46, -4, 3.0), (-44, -4, 15.0)], 0.3, 'clad', seg=10, bend=1.0, flow='pulp')


def site():
    pad(-104, -26, 94, 46)
    road((-104, -22), (60, -22), 7.0)              # log and chip trucks to the woodyard, reel dispatch
    for at in ((-100, 40), (-60, 44), (88, 40)):
        tree(at)


def build():
    mats()
    mats_extra()
    site()
    woodyard()
    digester((-56, 0), 32.0, 2.4, 'DIG-01', 'fibre')
    bleach_line((-42, -4), 4, 'BL-01', 'fibre')
    stock_prep()
    paper_machine(**PM)
    recovery()
    power_etp()


VIEWS = {
    'overview': ((-120, -150, 110), (-5, 10, 6), 30),
    'pm': ((-20, -45, 30), (24, 0, 2), 32),
    'fibre': ((-80, -45, 40), (-48, -2, 10), 30),
    'rec': ((-10, -10, 50), (-30, 32, 10), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'pulp-paper.glb')
