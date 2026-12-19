"""Aluminium smelter: the 3D twin model of the whole site, built with Blender (bpy) and exported as one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/aluminium.py --out web/public/models/aluminium.glb [--pack] [--renders DIR]

Same site and asset ids as the old procedural twin (demos/aluminium.js): the 400 kV switchyard (GRID-01) and the
rectifier station (RECT-01) feed the DC busbars through potrooms A and B (30 drawn pots each, one per four real pots;
the eight watched pots carry their ids, ACD-A / ACD-B are the gateway cabinets). Fume from every pot goes by the roof
ducts to the dry scrubber (FTP-01) and its stack. Carbon plant: green anode plant (GAP-01) with coke and pitch silos,
the open ring baking furnace (ABF-01) and the rodding shop (RSH-01). Hot metal goes by crucible carrier to the cast
house: holding furnaces HF-01 / HF-02, the DC billet caster (BC-01) and the ingot line (ING-01).

Cutaway: the potroom walls and roofs, the pot hoods (bath and anodes inside at the bath temperature), the holding
furnace roofs (metal bath), the baking furnace section lids (packed anodes) and the shop buildings open.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, g_box  # noqa: E402
from equip import (mats, mats_extra, hall, motor, chimney, silo, bag_filter, belt, transformer, tree, pad, road,  # noqa: E402
                   tank, cabinet, switchyard, fan_centrifugal, run, structure)

ROOMS = [('A', -16.0, ['POT-112', 'POT-127', 'POT-134', 'POT-148'], 101, 'ACD-A', 'rooma'),
         ('B', 16.0, ['POT-263', 'POT-279', 'POT-291', 'POT-305'], 221, 'ACD-B', 'roomb')]
RX0, RX1, N = -60.0, 60.0, 30


def slot_x(i):
    return RX0 + 3 + (i + 0.5) * (RX1 - RX0 - 6) / N


def pot_slot(pid, first):
    return min(N - 1, (int(pid[4:]) - first) // 4)


# ---------------------------------------------------------------- pots and potrooms
def pot(x, y, asset, unit):
    """Prebake cell, long axis across the room (y): steel shell with cradles, superstructure with the anode beam and
    feeders, hood panels (covers). Inside: bath, metal pad and two rows of carbon anodes on their rods."""
    heat = 'bath' if asset else 'bath0'
    with ctx(asset=asset, unit=unit):
        box((x, y, 0), (3.1, 8.2, 0.35), 'concrete2', bevel=0.03)
        box((x, y, 0.35), (2.9, 7.8, 1.15), 'shell', bevel=0.06, heat='potsh')
        for k in range(4):                                   # cradles on the long sides
            yy = y - 3.3 + k * 2.2
            for s_ in (-1, 1):
                box((x + s_ * 1.5, yy, 0.35), (0.14, 0.3, 1.25), 'shell', bevel=0)
        for s_ in (-1, 1):                                   # collector bar ends and flexibles to the busbar
            box((x + s_ * 1.62, y - 3.9, 0.5), (0.22, 0.5, 0.35), 'alu', bevel=0)
        # superstructure: end posts, anode beam, feeder hoppers, gas collection duct
        for s_ in (-1, 1):
            box((x, y + s_ * 3.7, 1.5), (0.5, 0.35, 2.2), 'struct', bevel=0)
        box((x, y, 3.35), (0.7, 7.8, 0.45), 'alu', bevel=0.04)
        for k in range(4):
            yy = y - 2.7 + k * 1.8
            lathe((x, yy, 3.8), [(0.0, 0), (0.16, 0), (0.32, 0.45), (0.32, 1.05), (0.0, 1.1)], 'casing', seg=8)
        cyl((x, y - 3.9, 3.0), (x, y - 4.4, 3.3), 0.22, 'casing', seg=10)
        # hood panels: sloped lids on both sides of the beam (covers, open in cutaway)
        with ctx(cut='cover', panel=new_panel()):
            for s_ in (-1, 1):
                emit(([V((x + s_ * 1.45, y - 3.6, 1.5)), V((x + s_ * 0.35, y - 3.6, 3.2)), V((x + s_ * 0.35, y + 3.6, 3.2)), V((x + s_ * 1.45, y + 3.6, 1.5))],
                      [(0, 1, 2, 3) if s_ < 0 else (3, 2, 1, 0)], None), 'clad')
                for k in range(3):
                    yy = y - 2.4 + k * 2.4
                    beam((x + s_ * 1.45, yy, 1.52), (x + s_ * 0.4, yy, 3.18), 0.07, 'steel')
        with ctx(cut='inner', heat=heat):
            box((x, y, 1.05), (2.6, 7.4, 0.28), 'bath', bevel=0)
            box((x, y, 0.85), (2.6, 7.4, 0.2), 'melt', bevel=0)
            for s_ in (-1, 1):
                for k in range(9):
                    yy = y - 3.2 + k * 0.8
                    box((x + s_ * 0.68, yy, 1.1), (1.05, 0.66, 0.6), 'carbon', bevel=0)
                    cyl((x + s_ * 0.68, yy, 1.7), (x + s_ * 0.3, yy, 3.35), 0.06, 'alu', seg=4)
            # crust over the bath
            box((x, y, 1.33), (2.7, 7.5, 0.06), 'gypsum', bevel=0)


def potroom(name, y, pots, first, acd, unit):
    hall(RX0, y - 7, RX1, y + 7, 12.0, unit, crane=False)
    named = {pot_slot(p, first): p for p in pots}
    for i in range(N):
        pot(slot_x(i), y, named.get(i), unit)
    with ctx(unit=unit, asset='RECT-01', flow='power'):
        for dy in (-4.6, 4.6):                              # DC busbars along the row
            box(((RX0 + RX1) / 2, y + dy, 0.6), (RX1 - RX0 - 2, 0.7, 0.45), 'alu', bevel=0.03)
            duct([(RX0 + 1, y + dy, 1.12), (RX1 - 1, y + dy, 1.12)], 0.6, 0.06, 'alu', bend=0)
    # pot tending machine on its crane runway (parked mid-room)
    with ctx(unit=unit, asset=None):
        px = 12.0 if name == 'A' else -18.0
        for s_ in (-1, 1):
            box(((RX0 + RX1) / 2, y + s_ * 6.2, 9.4), (RX1 - RX0 - 1, 0.5, 0.6), 'struct', bevel=0.02)
        box((px, y, 9.9), (2.4, 12.6, 1.0), 'yellow', bevel=0.06)
        box((px, y - 2.0, 7.2), (2.0, 2.4, 2.7), 'yellow', bevel=0.06)
        box((px, y - 2.0, 5.2), (0.5, 0.5, 2.0), 'steel', bevel=0.02)
        box((px + 0.6, y + 2.0, 6.6), (1.4, 1.6, 3.3), 'yellow', bevel=0.05)
        box((px + 0.6, y + 2.0, 8.0), (1.0, 0.04, 0.6), 'glass', bevel=0)
    # fume duct on the roof line, growing towards the west end
    with ctx(unit='ftp', asset='FTP-01', flow='gasf'):
        dy = 6.0 if name == 'B' else 6.0
        lathe((RX1 - 2, y + dy, 13.5), [(0.7, 0), (1.25, RX1 - RX0 - 2)], 'clad', ax=(-1, 0, 0), seg=18)
        pipe([(RX0 + 0.1, y + dy, 13.5), (RX0 - 2, y + dy, 13.5)], 1.25, 'clad', seg=18)
        for k in range(8):
            xx = RX0 + 6 + k * 14.5
            box((xx, y + dy, 12.0), (0.3, 0.3, 1.6), 'struct', bevel=0)
    # ACD gateway cabinets at the east gable
    with ctx(unit=unit, asset=acd):
        cabinet((RX1 + 2.0, y - 4, 0), (1.4, 0.9, 2.3), 'blue')
        cabinet((RX1 + 2.0, y - 2.4, 0), (1.4, 0.9, 2.3), 'panel')
        cyl((RX1 + 2.0, y - 4, 2.3), (RX1 + 2.0, y - 4, 4.6), 0.05, 'dark', seg=6)


# ---------------------------------------------------------------- power
def power():
    with ctx(unit='dc', asset='GRID-01'):
        switchyard(-102, -12, -84, 12, bays=3)
        for y in (-8, 8):
            box((-105, y, 0), (0.6, 0.6, 18), 'steel', bevel=0)
            beam((-105, y, 17.6), (-101, y, 9.8), 0.25, 'steel')
    with ctx(unit='dc', asset='RECT-01'):
        for y in (-9, 0, 9):
            transformer((-77, y, 0), 1.7, math.pi / 2)
            pipe([(-77, y + 1.6, 3.6), (-77, y + 1.6, 5.5), (-70, y + 1.6, 5.5)], 0.12, 'alu', seg=8, bend=0.5)
        box((-66, 0, 0), (7, 28, 7.5), 'wall', bevel=0.1)
        box((-66, 0, 7.5), (7.6, 28.6, 0.5), 'roof', bevel=0.05)
        for k in range(8):
            box((-69.56, -12 + k * 3.4, 1.0), (0.08, 1.8, 5.0), 'clad', bevel=0)   # louvres
        for s_ in (-1, 1):
            with ctx(flow='power'):
                duct([(-62.5, s_ * 10.0, 2.2), (-61.0, s_ * 10.0, 2.2), (-61.0, s_ * 11.4, 1.4), (RX0 + 0.5, s_ * 11.4, 1.0)], 1.6, 0.5, 'alu', bend=0.8)
            for k in range(3):
                box((-61.0, s_ * (4 + k * 2.5), 0), (0.4, 0.4, 2.0), 'struct', bevel=0)


# ---------------------------------------------------------------- fume treatment
def ftp():
    with ctx(unit='ftp', asset='FTP-01'):
        bag_filter(-36, 29, -12, 39, 7.0, 7.5, heat='fume', n_mod=4, bags_cut=True)
        # reactor injection risers in front of each module
        for k in range(4):
            x = -33 + k * 6
            cyl((x, 27.6, 3.0), (x, 27.6, 14.0), 0.9, 'clad', seg=18)
        duct([(-36, 27.6, 14.0), (-12, 27.6, 14.0)], 2.0, 2.0, 'clad', bend=0, flow='gasf')
        # alumina silos: fresh and fluorinated
        for (x, y, r, h) in ((-48, 33, 3.6, 18), (-56, 33, 3.0, 15)):
            silo(x, y, r, h, mat='white', roof_house=False)
        belt([(-48, 29.0, 6.0), (-36, 27.0, 13.0)], 0.8, 'meal', legs=True, hood=True)
        # exhaust fans and stack
        for k, y in enumerate((30.5, 37.5)):
            fan_centrifugal((-6.5, y, 0), -math.pi / 2, 0.9)
        duct([(-12, 34, 10.0), (-9.0, 34, 10.0), (-9.0, 34, 2.6)], 2.4, 2.4, 'clad', bend=1.5, flow='gasf')
        duct([(-4.0, 34.0, 1.8), (-1.2, 34.0, 1.8)], 1.6, 1.6, 'clad', bend=0, flow='gasf')
    chimney((2.0, 34.0, 0), 50.0, 2.3, heat='stack', asset='FTP-01')
    # roof ducts from both rooms to the scrubber
    with ctx(unit='ftp', asset='FTP-01', flow='gasf'):
        pipe([(RX0 - 2, 22.0, 13.5), (RX0 - 3, 25.0, 13.5), (-40, 25.0, 13.5), (-36.5, 27.6, 14.0)], 1.3, 'clad', seg=18, bend=2.5)
        pipe([(RX0 - 2, -10.0, 13.5), (RX0 - 5, -10.0, 13.5), (RX0 - 5, 24.0, 15.5), (-41, 24.5, 15.5), (-36.5, 27.6, 14.6)], 1.3, 'clad', seg=18, bend=2.5)
        for (x, y) in ((RX0 - 5, -4), (RX0 - 5, 4), (RX0 - 5, 26), (-50, 25), (-44, 25)):
            box((x, y, 0), (0.5, 0.5, 13.0), 'struct', bevel=0)


# ---------------------------------------------------------------- carbon plant
def carbon():
    with ctx(unit='carbon', asset='GAP-01'):
        hall(-40, 44, -20, 60, 14.0, 'carbon', crane=False)
        with ctx(asset='GAP-01'):
            box((-33, 52, 0), (5, 5, 3.5), 'green', bevel=0.1)                 # kneader / mixer
            cyl((-33, 52, 3.5), (-33, 52, 7.5), 1.4, 'steel', seg=20)
            box((-26, 52, 0), (5, 4, 6), 'blue', bevel=0.1)                    # vibrocompactor
            box((-26, 52, 6), (2.4, 2.4, 3.5), 'steel', bevel=0.06)
            belt([(-23.5, 52, 0.5), (-14, 52, 0.5)], 1.2, 'coke')
            for k, y in enumerate((46.0, 51.5, 57.0)):
                tank(-46, y, 2.0, 13.0, mat='dark' if k < 2 else 'casing', roof='cone', legs=3.0, cone=1.6, stair=k == 0)
            pipe([(-46, 51.5, 17.6), (-41, 51.5, 17.6), (-41, 51.5, 14.4)], 0.3, 'steel', seg=8)
    with ctx(unit='carbon', asset='ABF-01'):
        x0, x1, y0, y1 = -14.0, 30.0, 46.0, 58.0
        box(((x0 + x1) / 2, 52, 0), (x1 - x0, y1 - y0, 1.4), 'concrete', bevel=0.08)
        box(((x0 + x1) / 2, y0 - 0.3, 0), (x1 - x0, 0.6, 1.8), 'refractory', bevel=0.05)
        box(((x0 + x1) / 2, y1 + 0.3, 0), (x1 - x0, 0.6, 1.8), 'refractory', bevel=0.05)
        for k in range(16):                                   # sections: lids (covers) over the pits
            x = x0 + 1.4 + k * 2.75
            box((x - 1.375, 52, 1.4), (0.35, 12, 0.35), 'refractory', bevel=0.02)
            with ctx(cut='cover', panel=new_panel(), heat='fire_lid'):
                box((x, 52, 1.42), (2.5, 11.6, 0.22), 'casing', bevel=0.03)
                for yy in (48.5, 52.0, 55.5):
                    cyl((x, yy, 1.64), (x, yy, 1.8), 0.25, 'steel', seg=8)
            with ctx(cut='inner', heat='fire'):
                for j in range(4):
                    box((x, 47.8 + j * 2.8, 0.2), (2.0, 1.6, 1.1), 'carbon', bevel=0.02)
                box((x, 52, 1.25), (2.4, 11.4, 0.1), 'coal', bevel=0)
        # fire ramps (burner, blower and exhaust ramps) on three sections and the exhaust manifold
        for (xx, m) in ((-1.2, 'orange'), (4.3, 'orange'), (9.8, 'yellow'), (15.3, 'blue')):
            box((xx, 52, 1.9), (0.8, 13.4, 0.6), m, bevel=0.04)
            for yy in (47.5, 52.0, 56.5):
                cyl((xx, yy, 2.5), (xx, yy, 3.4), 0.16, 'steel', seg=8)
        pipe([(x0, 59.6, 2.5), (x1 + 3, 59.6, 2.5)], 0.7, 'clad', seg=16, flow='gasf')
        with ctx(heat='stack'):
            box((36.0, 59.0, 0), (6, 5, 7), 'casing', bevel=0.08)       # fume treatment for the furnace
            pipe([(x1 + 3, 59.6, 2.5), (33.0, 59.6, 4.0)], 0.7, 'clad', seg=16, flow='gasf')
        chimney((36.0, 52.0, 0), 30.0, 1.3, heat='stack', asset='ABF-01')
        pipe([(36.0, 56.5, 5.0), (36.0, 53.6, 5.0)], 0.6, 'clad', seg=14)
        # furnace tending crane over the pits
        for yy in (y0 - 1.4, y1 + 1.4):
            beam((x0, yy, 7.0), (x1, yy, 7.0), 0.5, 'struct')
            for xx in (x0, x0 + 11, x0 + 22, x0 + 33, x1):
                box((xx, yy, 0), (0.5, 0.5, 7.0), 'struct', bevel=0)
        box((20.0, 52, 7.2), (2.2, 15.0, 1.0), 'yellow', bevel=0.06)
        box((20.0, 49.0, 5.0), (1.8, 1.8, 2.2), 'yellow', bevel=0.05)
    with ctx(unit='carbon', asset='RSH-01'):
        hall(48, 42, 76, 62, 10.0, 'carbon', crane=False)
        with ctx(asset='RSH-01'):
            # cast iron induction furnaces with the iron ladle
            for (x, y) in ((56, 50), (56, 54)):
                box((x, y, 0), (2.6, 2.6, 2.0), 'concrete2', bevel=0.05)
                lathe((x, y, 2.0), [(0.0, 0), (1.1, 0), (1.1, 1.6), (0.9, 1.7)], 'refractory', seg=20, heat='iron')
                with ctx(cut='inner', heat='iron'):
                    lathe((x, y, 3.4), [(0.85, 0), (0, 0)], 'melt', seg=16)
            # overhead chain conveyor loop with hanging rods and anodes
            path = [(51, 45, 6.0), (73, 45, 6.0), (73, 59, 6.0), (51, 59, 6.0), (51, 45, 6.0)]
            pipe(path, 0.15, 'steel', seg=6, bend=1.2)
            for k in range(10):
                xx = 53 + k * 2.0
                for yy in (45.0, 59.0):
                    cyl((xx, yy, 6.0), (xx, yy, 2.4), 0.05, 'alu', seg=5)
                    box((xx, yy, 1.5), (1.1, 0.6, 0.8), 'carbon', bevel=0.02)
            for (x, y) in ((66, 50), (66, 54), (70, 52)):                  # butt cleaning, stub press, rod straightener
                box((x, y, 0), (2.8, 2.4, 3.0), 'blue' if x < 70 else 'green', bevel=0.08)
        belt([(30.0, 49.0, 1.0), (48.0, 49.0, 1.0)], 1.2, 'coke', asset='ABF-01')


# ---------------------------------------------------------------- cast house
def casthouse():
    hall(70, -26, 112, 26, 13.0, 'cast', crane=True)
    for (aid, y) in (('HF-01', -15.0), ('HF-02', -4.0)):
        with ctx(unit='cast', asset=aid):
            box((80, y, 0), (9, 8, 1.2), 'concrete', bevel=0.05)
            box((80, y, 1.2), (8, 7, 3.4), 'casing', bevel=0.1, heat='hf_shell')
            for k in range(5):
                box((76.2 + k * 1.9, y - 3.55, 1.2), (0.25, 0.2, 3.6), 'struct', bevel=0)
            box((80, y - 3.6, 2.0), (3.0, 0.25, 1.8), 'refractory', bevel=0.04)          # charging door
            cyl((76, y + 3.2, 3.4), (76, y + 4.4, 3.4), 0.3, 'orange', seg=10)             # burner
            with ctx(cut='cover', panel=new_panel()):
                lathe((80, y - 3.5, 4.6), [(3.8, 0), (3.8, 7.0)], 'casing', ax=(0, 1, 0), seg=24, a0=math.pi * 0.25, a1=math.pi * 0.75, cap0=False)
                box((80, y, 4.6), (8.0, 7.0, 0.12), 'struct', bevel=0)
            with ctx(cut='inner', heat='hf'):
                box((80, y, 2.0), (6.8, 5.8, 1.6), 'melt', bevel=0)
            pipe([(84.6, y, 2.8), (88.5, y, 2.6), (91.0, -9.0, 2.5)], 0.25, 'refractory', seg=8, bend=1.0, flow='melt', heat='hf')
    with ctx(unit='cast', asset='BC-01'):
        box((95, -9, 0), (9, 7, 0.5), 'concrete2', bevel=0.04)                 # casting pit cover and table
        box((95, -9, 0.5), (6, 4, 1.4), 'steel', bevel=0.08)
        for i in range(6):
            for j in range(3):
                cyl((92.6 + i * 0.95, -10.2 + j * 1.2, 1.9), (92.6 + i * 0.95, -10.2 + j * 1.2, 2.3), 0.32, 'alu', seg=12)
        box((95, -9, 2.4), (6.4, 0.6, 0.4), 'refractory', bevel=0.04, heat='hf')
        for s_ in (-1, 1):
            box((95 + s_ * 4.2, -9, 0), (0.6, 0.6, 5.0), 'yellow', bevel=0.03)
        beam((90.8, -9, 5.0), (99.2, -9, 5.0), 0.5, 'yellow')
        for k in range(3):                                   # billet stacks and the saw
            for j in range(3):
                cyl((102 + k * 3.2, -21.5 + j * 0.62, 0.3), (102 + k * 3.2, -16.5 + j * 0.62, 0.3), 0.3, 'alu', seg=12)
                cyl((102 + k * 3.2, -21.2 + j * 0.62, 0.82), (102 + k * 3.2, -16.8 + j * 0.62, 0.82), 0.3, 'alu', seg=12)
        box((101, -12, 0), (3, 2, 1.6), 'blue', bevel=0.06)
    with ctx(unit='cast', asset='ING-01'):
        box((80, 12, 0), (4, 4, 3.0), 'casing', bevel=0.08, heat='hf_shell')
        with ctx(flow='melt'):
            pipe([(82.0, 12, 2.6), (84.5, 12, 2.0)], 0.2, 'refractory', seg=8)
        box((95, 12, 0), (22, 2.8, 0.9), 'struct', bevel=0.04)
        for k in range(28):
            box((84.6 + k * 0.78, 12, 0.9), (0.6, 2.2, 0.32), 'steel' if k % 7 else 'melt', bevel=0.02)
        box((107, 12, 0), (2.4, 3.6, 2.4), 'blue', bevel=0.08)
        for k in range(3):
            for j in range(4):
                box((104 + k * 2.6, 18 + j * 0.0, j * 0.3), (2.0, 1.4, 0.28), 'alu', bevel=0.02)


# ---------------------------------------------------------------- site
def site():
    pad(-112, -34, 118, 68)
    road((-56, 0), (70, 0), 7.0)                               # crucible route between the potrooms
    road((70, 0), (70, 0), 7.0)
    with ctx(unit='cast', asset=None):                       # crucible carrier on its way to the cast house
        with xf((28, 0, 0)):
            box((0, 0, 0.5), (7.5, 3.4, 1.0), 'yellow', bevel=0.12)
            box((3.0, 0, 1.5), (1.6, 3.2, 1.8), 'yellow', bevel=0.12)
            box((3.6, 0, 2.6), (0.06, 2.8, 0.7), 'glass', bevel=0)
            for dx in (-2.6, 2.6):
                cyl((dx, -1.9, 0.6), (dx, 1.9, 0.6), 0.6, 'rubber', seg=14)
            lathe((-1.2, 0, 1.5), [(0.0, 0), (1.3, 0.1), (1.5, 1.6), (1.6, 2.5), (1.2, 2.7)], 'refractory', seg=24, heat='metal')
            cyl((-1.2, 0, 4.2), (0.6, 0, 3.6), 0.12, 'steel', seg=8)
    for at in ((-104, 40), (-96, 52), (-80, 60), (90, 50)):
        tree(at)


def build():
    mats()
    mats_extra()
    site()
    power()
    for (name, y, pots, first, acd, unit) in ROOMS:
        potroom(name, y, pots, first, acd, unit)
    ftp()
    carbon()
    casthouse()


VIEWS = {
    'overview': ((-150, -170, 120), (0, 14, 4), 30),
    'room': ((-20, -40, 14), (5, -16, 2), 32),
    'carbon': ((40, 10, 40), (10, 52, 2), 30),
    'cast': ((120, -50, 40), (90, 0, 2), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'aluminium.glb')
