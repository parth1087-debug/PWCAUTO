"""Nirmal Float Glass, Bhachau float line 1: the 3D twin of the line, built with Blender (bpy) and exported as one GLB for
the web viewer (twin-gltf.jsx).

    python web/scripts/blender/glass.py --out web/public/models/glass.glb [--pack] [--renders DIR]

Asset ids from demos/glass.js. The line runs west to east. Batch house: sand, soda ash, dolomite and limestone silos
(SND-01, SDA-01, DOL-01, LST-01), the weighing line BWS-01, the mixer MIX-01 and cullet storage CUL-01, then the batch
gallery to the charger. Hot end: batch charger BCH-01 at the doghouse, the cross-fired melter FUR-01 with 7 port pairs,
regenerators REG-L and REG-R, electric boosting EBS-01, the refiner, waist and canal WE-01, the gas skid NG-01 and the
stack STK-01 after the ESP. Tin bath TB-01 with 9 top roller pairs, fed by the N2/H2 plant ATM-01. Cold end: annealing
lehr LEH-01 (drawn shorter than its 120 m), thickness gauge TG-01, defect scanner SCN-01, cutting, snapping and stacking
CUT-01, cullet crusher CCR-02 and the cullet return to the batch house. The 66 kV incomer GRID-01.

Cutaway: halls lose the roof and the walls facing the camera; the furnace crown and breast walls, the regenerator walls,
the bath roof and the lehr casing lift to show the glass melt with the flames, the checkers, the tin with the ribbon and the
lehr rollers; silos open by the quarter facing the camera. Top rollers, the mixer and the lehr fans turn.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plant_kit import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material, g_box, g_prism,  # noqa: E402
                       g_frustum_rect, g_icosphere, base_mats, vessel, motor, pump, valve, hvessel, platform, stair, hall,
                       conveyor, stack, transformer, bay, truck, tree, ground, road, obox, run, TAU, _fanblade)

GL = 5.2                      # glass level in the melter (m above grade)
MX0, MX1 = -100.0, -58.0      # melter
PORTS = [MX0 + 4.0 + k * 5.4 for k in range(7)]
SILOS = [('SND-01', -160.0, 'sand'), ('SDA-01', -152.0, 'sodaash'), ('DOL-01', -144.0, 'dolomite'), ('LST-01', -136.0, 'limestone')]


def mats():
    base_mats()
    material('tubes', '#a7adb2', 0.8, 0.3)
    material('brick', '#b4876a', 0.0, 0.9)
    material('brick2', '#d8cbb4', 0.0, 0.85)          # silica crown
    material('checker', '#9a6a52', 0.0, 0.9)
    material('melt', '#ff8a2a', 0.0, 0.3, emit=('#ff7a1a', 3.0))
    material('flame', '#ffb347', 0.0, 0.5, emit=('#ffa040', 3.5), alpha=0.75)
    material('batch', '#e6dccb', 0.0, 0.95)
    material('tin', '#c9ccd0', 0.95, 0.15)
    material('ribbon', '#b7d8cf', 0.1, 0.05, alpha=0.6)
    material('ribbonhot', '#ffb070', 0.0, 0.3, emit=('#ff8a3a', 1.2), alpha=0.8)
    material('sheet', '#a9d3c6', 0.1, 0.05, alpha=0.55)
    material('sand', '#d8c49a', 0.0, 0.9)
    material('sodaash', '#f4f4f0', 0.0, 0.9)
    material('dolomite', '#d9d4c8', 0.0, 0.9)
    material('limestone', '#e4e0d4', 0.0, 0.9)
    material('cullet', '#9cc7bb', 0.2, 0.2)
    material('light', '#f6f6ff', 0.0, 0.3, emit=('#ffffff', 2.0))
    material('copper', '#b8733a', 0.8, 0.35)
    material('insul', '#d9dcdf', 0.2, 0.5)


# ---------------------------------------------------------------- batch house
def batch_house():
    with ctx(unit='batch'):
        for a, x, m in SILOS:
            with ctx(asset=a):
                vessel(a, (x, 12.0, 7.0), 3.2, 9.0, d=0.8, cone=2.8, shell='white', liquid=m, fill=0.62, heat='amb', seg=28, legs=7.0)
                emit(g_frustum_rect((x, 12.0, 3.0), (0.8, 0.8), (2.4, 2.4), 2.2), 'steel')      # weigh hopper
        with ctx(asset='BWS-01'):
            for a, x, m in SILOS:
                box((x, 12.0, 2.4), (2.6, 2.6, 0.3), 'struct', bevel=0)
                box((x + 1.0, 13.4, 2.4), (0.5, 0.3, 0.8), 'yellow', bevel=0.02)                  # load cell box
            conveyor((-163.0, 12.0, 2.0), (-131.0, 12.0, 2.0), w=1.0, legs_step=4.0, flow='batch')
            conveyor((-131.0, 12.0, 2.0), (-128.0, 9.0, 4.6), w=1.0, legs_step=2.0, flow='batch')
            box((-130.0, 15.0, 0), (1.2, 0.6, 2.0), 'panel', bevel=0.03)
        with ctx(asset='MIX-01'):
            # pan mixer on a frame, discharge to the batch gallery belt
            for (px, py) in ((-127.5, 4.5), (-122.5, 4.5), (-127.5, 9.5), (-122.5, 9.5)):
                box((px, py, 0), (0.3, 0.3, 4.6), 'struct', bevel=0)
            box((-125.0, 7.0, 4.6), (6.0, 6.0, 0.3), 'grating', bevel=0)
            lathe((-125.0, 7.0, 4.9), [(0.0, 0.0), (2.0, 0.0), (2.0, 1.6), (2.1, 1.7)], 'steel', seg=28, cap0=True, heat='batch')
            lathe((-125.0, 7.0, 6.5), [(2.1, 0), (0.3, 0.5)], 'steel', seg=28)
            motor((-125.0, 7.0, 7.0), (0, 0, 1), 1.0, 0.4)
            box((-122.0, 9.6, 4.9), (0.9, 0.5, 1.8), 'panel', bevel=0.03)
            with ctx(cut='inner', spin='y:1.2', origin=(-125.0, 7.0, 5.6), name='MIX-01.star'):
                for k in range(3):
                    t = k * TAU / 3
                    obox((-125.0 + math.cos(t) * 0.9, 7.0 + math.sin(t) * 0.9, 5.4), (1.6, 0.15, 0.8), 'dark', rz=t)
                cyl((-125.0, 7.0, 4.95), (-125.0, 7.0, 6.4), 0.12, 'steel', seg=8)
            pipe([(-122.0, 5.0, 8.0), (-125.0, 7.0, 6.6)], 0.05, 'pipe_w', seg=6, bend=0, flow='water')
        with ctx(asset='CUL-01'):
            # cullet bay with the pile, the reclaim hopper and the cullet silo
            box((-142.0, -10.0, 0), (16.0, 10.0, 0.25), 'concrete', bevel=0.02)
            for (cc, ss) in (((-150.0, -10.0, 0.25), (0.6, 10.0, 3.0)), ((-142.0, -15.0, 0.25), (16.0, 0.6, 3.0))):
                box(cc, ss, 'concrete2', bevel=0.02)
            lathe((-144.0, -10.0, 0.25), [(5.0, 0), (0.5, 3.4), (0.0, 3.5)], 'cullet', seg=20)
            vessel('CUL-01', (-131.0, -8.0, 5.0), 2.4, 6.0, d=0.6, cone=2.0, shell='white', liquid='cullet', fill=0.5, heat='amb', seg=24, legs=5.0)
            conveyor((-138.0, -10.0, 1.0), (-132.5, -8.0, 13.5), w=0.8, legs_step=3.0, flow='cullet')
            conveyor((-131.0, -8.0, 4.0), (-128.0, 4.0, 4.6), w=0.8, legs_step=3.0, flow='cullet')
        # batch gallery to the charger day bin
        conveyor((-125.0, 6.0, 4.4), (-106.0, 0.0, 12.5), w=1.0, gallery=True, legs_step=5.0, flow='batch', solid=False, asset=None)
    hall(-166.0, 3.0, -118.0, 21.0, 21.0, unit='batch', bay=6.0)


# ---------------------------------------------------------------- hot end
def arch(x0, x1, yc, half, rise, zs, mat, heat=None, nseg=8, side=None):
    """Sprung arch (crown) over x0..x1: segments of a circle through (yc ± half, zs) with the given rise.
    side: 'L' (y > yc), 'R' (y < yc) or None for both halves."""
    R = (half * half + rise * rise) / (2 * rise)
    zc = zs + rise - R
    a0 = math.asin(half / R)
    for k in range(nseg):
        t0 = -a0 + 2 * a0 * k / nseg
        t1 = -a0 + 2 * a0 * (k + 1) / nseg
        tm = (t0 + t1) / 2
        y = yc + math.sin(tm) * (R + 0.3)
        if side == 'L' and y < yc or side == 'R' and y > yc:
            continue
        z = zc + math.cos(tm) * (R + 0.3)
        obox(((x0 + x1) / 2, y, z), (x1 - x0, (t1 - t0) * (R + 0.3) + 0.05, 0.6), mat, rx=tm, heat=heat)


def furnace():
    with ctx(unit='hot'):
        with ctx(asset='FUR-01'):
            # basement columns and the tank on its steel
            for k in range(8):
                for yy in (-6.5, 6.5):
                    box((MX0 + 2 + k * 5.6, yy, 0), (0.8, 0.8, 3.0), 'concrete2', bevel=0.02)
            box(((MX0 + MX1) / 2, 0.0, 3.0), (MX1 - MX0, 14.0, 0.4), 'struct', bevel=0)
            box(((MX0 + MX1) / 2, 0.0, 3.4), (MX1 - MX0, 13.0, 1.4), 'brick', bevel=0.02)            # tank bottom
            for yy in (-6.25, 6.25):
                box(((MX0 + MX1) / 2, yy, 4.8), (MX1 - MX0, 0.5, 0.8), 'brick', bevel=0.02)              # tank side blocks
            box((MX0 - 0.25, 0.0, 3.4), (0.5, 13.0, 4.8), 'brick', bevel=0.02)                          # back wall
            for x in PORTS + [MX0 + 1.0, MX1 - 1.0]:
                for yy in (-6.8, 6.8):
                    box((x, yy, 3.4), (0.35, 0.35, 5.6), 'steel', bevel=0)                              # buckstays
            # breast walls with the port openings (covers, outward normals)
            for side, yy, n in (('L', 6.25, (0, 1, 0)), ('R', -6.25, (0, -1, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(((MX0 + MX1) / 2, yy, 5.6), (MX1 - MX0, 0.5, 0.7), 'brick', bevel=0.02)
                    for k in range(len(PORTS) + 1):
                        xa = MX0 if k == 0 else PORTS[k - 1] + 1.4
                        xb = MX1 if k == len(PORTS) else PORTS[k] - 1.4
                        box(((xa + xb) / 2, yy, 6.3), (xb - xa, 0.5, 1.5), 'brick', bevel=0.02)
            # crown in port bays; the bay at port 4 on the right side is the hot spot
            for k in range(len(PORTS)):
                xa, xb = (MX0 if k == 0 else (PORTS[k - 1] + PORTS[k]) / 2), (MX1 if k == len(PORTS) - 1 else (PORTS[k] + PORTS[k + 1]) / 2)
                for side in ('L', 'R'):
                    with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                        arch(xa, xb, 0.0, 6.5, 1.6, 7.8, 'brick2', heat=('crownhot' if (k == 3 and side == 'R') else 'crown'), nseg=8, side=side)
        with ctx(asset='FUR-01', cut='inner'):
            emit(g_box(((MX0 + MX1) / 2, 0.0, 4.7), (MX1 - MX0 - 0.3, 12.2, GL - 4.7), 0), 'melt', heat='melt')
            # batch blanket floating out from the doghouse
            for k in range(14):
                x = MX0 + 1.0 + (k % 7) * 2.2 + (k // 7) * 1.1
                y = -4.5 + (k * 2.7) % 9.0
                emit(g_icosphere((x, y, GL), 0.9 + 0.2 * (k % 3), 1, 0.25), 'batch')
            # flames across the melt from the left ports (left side firing)
            for x in PORTS:
                obox((x, 1.0, GL + 0.8), (2.0, 10.0, 0.5), 'flame', heat='flame')
                obox((x, -1.5, GL + 0.7), (1.4, 5.0, 0.35), 'flame', heat='flame')
        # port necks to the regenerators
        for side, sgn, a in (('L', 1, 'REG-L'), ('R', -1, 'REG-R')):
            with ctx(asset=a):
                for x in PORTS:
                    box((x, sgn * 8.2, 5.4), (2.6, 3.4, 2.6), 'brick', bevel=0.03, heat='regtop')
                    cyl((x, sgn * 7.2, 6.0), (x, sgn * 7.2 + sgn * 1.2, 5.0), 0.12, 'pipe_p', seg=6, flow='gas')     # under-port burners
                # regenerator: brick casing (covers), checker pack inside
                x0, x1 = PORTS[0] - 2.0, PORTS[-1] + 2.0
                yc = sgn * 12.4
                box(((x0 + x1) / 2, yc, 0), (x1 - x0, 5.6, 1.0), 'concrete2', bevel=0.02)
                for (cc, ss, n) in ((((x0 + x1) / 2, yc + sgn * 2.7, 1.0), (x1 - x0, 0.5, 9.0), (0, sgn, 0)),
                                    (((x0 + x1) / 2, yc - sgn * 2.7, 1.0), (x1 - x0, 0.5, 9.0), (0, -sgn, 0)),
                                    ((x0, yc, 1.0), (0.5, 5.6, 9.0), (-1, 0, 0)), ((x1, yc, 1.0), (0.5, 5.6, 9.0), (1, 0, 0))):
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        box(cc, ss, 'brick', bevel=0.02)
                        if n[1]:
                            for x in PORTS + [x0 + 0.3, x1 - 0.3]:
                                box((x, cc[1] + n[1] * 0.35, 1.0), (0.3, 0.3, 9.6), 'steel', bevel=0)
                with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                    arch(x0, x1, yc, 2.9, 0.7, 10.0, 'brick', nseg=4)
                with ctx(cut='inner'):
                    for j in range(6):
                        for i in range(16):
                            box((x0 + 1.0 + i * (x1 - x0 - 2.0) / 15, yc, 2.0 + j * 1.25), (0.9, 4.4, 0.55), 'checker', bevel=0,
                                heat='regtop' if j >= 4 else ('regmid' if j >= 2 else 'regbot'))
                    box(((x0 + x1) / 2, yc, 1.0), (x1 - x0 - 1.0, 4.4, 0.9), 'dark', bevel=0, heat='flue')        # rider arches
            # flue from the regenerator bottom to the ESP and stack
            with ctx(asset='STK-01'):
                duct([(PORTS[0] - 2.0, sgn * 12.4, 1.6), (MX0 - 6.0, sgn * 12.4, 1.6), (MX0 - 6.0, -26.0, 1.6), (MX0 - 8.0, -28.0, 1.6)], 2.0, 2.0, 'clad', bend=1.5, heat='flue')
        with ctx(asset='BCH-01'):
            # doghouse, charger with its pusher, and the day bin above
            box((MX0 - 2.0, 0.0, 3.4), (3.6, 6.0, 1.6), 'brick', bevel=0.02)
            box((MX0 - 4.6, 0.0, 3.4), (2.6, 5.0, 2.4), 'blue', bevel=0.05)
            for k in range(3):
                box((MX0 - 3.0, -1.6 + k * 1.6, 5.0), (1.4, 0.8, 0.4), 'steel', bevel=0.02)
            emit(g_frustum_rect((MX0 - 4.6, 0.0, 5.8), (1.4, 1.4), (4.0, 4.0), 3.2), 'steel')
            box((MX0 - 4.6, 0.0, 9.0), (4.0, 4.0, 3.2), 'steel', bevel=0.04)
            legs_ = ((MX0 - 6.4, -1.8), (MX0 - 2.8, -1.8), (MX0 - 6.4, 1.8), (MX0 - 2.8, 1.8))
            for (px, py) in legs_:
                box((px, py, 0), (0.3, 0.3, 9.0), 'struct', bevel=0)
            platform(MX0 - 7.5, -3.0, MX0 - 1.7, 3.0, 9.0, rails=[((MX0 - 7.5, -3.0), (MX0 - 1.7, -3.0))])
        with ctx(asset='EBS-01'):
            for k, x in enumerate((-82.0, -74.0)):
                transformer((x, -19.0, 0.0), 0.9)
                pipe([(x, -18.0, 1.5), (x, -8.0, 1.5), (x, -2.0, 2.6), (x, -2.0, 3.0)], 0.12, 'copper', seg=8, bend=0.6, flow='power')
            with ctx(cut='inner'):
                for k in range(6):
                    cyl((-82.0 + k * 1.8, -2.0 + (k % 2) * 4.0, 3.2), (-82.0 + k * 1.8, -2.0 + (k % 2) * 4.0, 4.9), 0.18, 'copper', seg=8, heat='melt')
        with ctx(asset='WE-01'):
            # refiner (narrower crown), waist, canal and the tweel
            x0, x1 = MX1, -46.0
            box(((x0 + x1) / 2, 0.0, 3.0), (x1 - x0, 10.0, 2.0), 'brick', bevel=0.02)
            for k in range(4):
                box((x0 + 1.5 + k * 3.5, 0.0, 0), (0.8, 8.0, 3.0), 'concrete2', bevel=0.02)
            for yy, n in ((4.75, (0, 1, 0)), (-4.75, (0, -1, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(((x0 + x1) / 2, yy, 5.0), (x1 - x0, 0.5, 2.2), 'brick', bevel=0.02)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                arch(x0, x1, 0.0, 5.0, 1.2, 7.2, 'brick2', heat='refiner')
            with ctx(cut='inner'):
                emit(g_box(((x0 + x1) / 2, 0.0, 4.7), (x1 - x0, 9.0, GL - 4.7), 0), 'melt', heat='refiner')
            box((-44.0, 0.0, 3.2), (4.0, 3.0, 2.6), 'brick', bevel=0.02)          # canal
            with ctx(cut='inner'):
                emit(g_box((-44.0, 0.0, 4.6), (4.2, 1.4, 0.4), 0), 'melt', heat='canal')
            box((-42.8, 0.0, 5.8), (0.4, 3.6, 1.6), 'yellow', bevel=0.02)          # tweel
            box((-42.8, -2.2, 5.8), (0.6, 0.6, 2.4), 'steel', bevel=0.02)
    with ctx(unit='hot', asset='STK-01'):
        box((MX0 - 10.0, -30.0, 0), (8.0, 6.0, 9.0), 'clad', bevel=0.05)          # DeNOx and ESP
        for k in range(3):
            emit(g_frustum_rect((MX0 - 12.4 + k * 2.4, -30.0, -0.01), (0.4, 0.4), (2.2, 5.6), 0.01), 'dark')
        stack((MX0 - 10.0, -38.0, 0.0), 62.0, 2.0, mat='concrete2', heat='flue')
        duct([(MX0 - 6.0, -30.0, 5.0), (MX0 - 6.0, -38.0, 5.0), (MX0 - 8.0, -38.0, 5.0)], 1.8, 1.8, 'clad', bend=1.2, heat='flue')
    with ctx(unit='hot', asset='NG-01'):
        box((-116.0, -16.0, 0), (6.0, 3.0, 0.25), 'concrete', bevel=0.02)
        for k in range(2):
            vessel('NG-01', (-118.0 + k * 1.6, -16.0, 0.6), 0.45, 1.4, d=0.2, shell='yellow', seg=14, legs=0.6)
        pipe([(-120.0, -15.0, 1.0), (-113.0, -15.0, 1.0)], 0.12, 'yellow', seg=8, bend=0, flow='gas')
        cyl((-114.6, -15.0, 1.0), (-114.0, -15.0, 1.0), 0.22, 'blue', seg=12)
        box((-113.0, -17.2, 0.25), (0.8, 0.5, 1.6), 'panel', bevel=0.03)
        pipe([(-113.0, -15.0, 1.0), (-106.0, -15.0, 1.0), (-106.0, -15.0, 6.6), (PORTS[-1], -15.0, 6.6)], 0.1, 'yellow', seg=8, bend=0.4, flow='gas')
        pipe([(-106.0, -15.0, 6.6), (-106.0, 15.0, 6.6), (PORTS[-1], 15.0, 6.6)], 0.1, 'yellow', seg=8, bend=0.4, flow='gas')
    hall(-108.0, -18.0, -40.0, 18.0, 20.0, unit='hot', bay=6.8, louvre=True)


# ---------------------------------------------------------------- tin bath
BX0, BX1 = -40.0, 6.0


def tin_bath():
    with ctx(unit='bath'):
        with ctx(asset='TB-01'):
            for k in range(9):
                box((BX0 + 2.0 + k * 5.4, 0.0, 0), (1.0, 7.0, 3.0), 'concrete2', bevel=0.02)
            box(((BX0 + BX1) / 2, 0.0, 3.0), (BX1 - BX0, 8.6, 1.2), 'steel', bevel=0.03)             # bottom casing
            for yy, n in ((4.2, (0, 1, 0)), (-4.2, (0, -1, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(((BX0 + BX1) / 2, yy, 4.2), (BX1 - BX0, 0.3, 1.4), 'steel', bevel=0.02)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box(((BX0 + BX1) / 2, 0.0, 5.6), (BX1 - BX0, 8.8, 0.5), 'steel', bevel=0.03)
                for k in range(8):
                    box((BX0 + 3.0 + k * 5.6, 0.0, 6.1), (3.6, 6.4, 0.7), 'clad', bevel=0.04)          # heater boxes
                for yy in (-3.6, 3.6):
                    pipe([(BX0, yy, 6.4), (BX1, yy, 6.4)], 0.12, 'pipe_p', seg=8, bend=0, flow='n2')
        with ctx(asset='TB-01', cut='inner'):
            emit(g_box(((BX0 + BX1) / 2, 0.0, 4.2), (BX1 - BX0, 8.0, 0.5), 0), 'tin', heat='tin')
            seg = (BX1 - BX0) / 4
            for k, hk in enumerate(('bath1', 'bath2', 'bath3', 'bath4')):
                xa = BX0 + k * seg
                w = 7.0 - k * 1.2 if k < 2 else 4.6
                emit(g_box((xa + seg / 2, 0.0, 4.7), (seg, w, 0.06), 0), 'ribbonhot' if k < 2 else 'ribbon', heat=hk)
        # top roller machines: carriage outside, shaft through the side seal, knurled wheel on the ribbon edge
        for k in range(9):
            x = BX0 + 6.0 + k * 3.6
            for sgn in (-1, 1):
                with ctx(asset='TB-01'):
                    box((x, sgn * 7.4, 3.6), (1.0, 2.4, 1.0), 'blue', bevel=0.05)
                    box((x, sgn * 7.4, 0), (0.6, 1.2, 3.6), 'struct', bevel=0)
                    motor((x, sgn * 8.8, 4.1), (0, sgn, 0), 0.7, 0.22)
                with ctx(asset='TB-01', spin='z:%.2f' % (-1.5 * sgn), origin=(x, sgn * 4.8, 4.75), name=f'TB-01.roller{k}{"n" if sgn > 0 else "s"}'):
                    cyl((x, sgn * 6.3, 4.75), (x, sgn * 2.6, 4.75), 0.07, 'ss', seg=8)
                    cyl((x, sgn * 2.75, 4.75), (x, sgn * 2.55, 4.75), 0.22, 'dark', seg=10)
        with ctx(asset='ATM-01'):
            # N2 plant cold box, liquid N2 tank, H2 generator and storage bullets, lines to the bath roof
            box((-18.0, 30.0, 0), (14.0, 8.0, 0.25), 'concrete', bevel=0.02)
            box((-22.0, 30.0, 0.25), (3.0, 3.0, 16.0), 'white', bevel=0.06)
            vessel('ATM-01', (-17.0, 30.0, 1.0), 1.4, 7.0, d=0.6, shell='white', seg=20, legs=1.0)
            box((-12.5, 31.5, 0.25), (3.6, 3.0, 3.2), 'wall2', bevel=0.05)
            for k in range(3):
                hvessel((-12.5, 27.6 + k * 0.01 - 0.0, 1.0 + k * 1.2), 4.0, 0.45, 'white', saddle=(k == 0), floor=0.25)
            pipe([(-17.0, 26.0, 2.0), (-17.0, 14.0, 2.0), (-17.0, 14.0, 7.0), (-17.0, 3.6, 7.0), (-17.0, 3.6, 6.5)], 0.12, 'pipe_p', seg=8, bend=0.6, flow='n2')
    hall(-42.0, -12.0, 8.0, 12.0, 12.0, unit='bath', bay=6.25)


# ---------------------------------------------------------------- lehr and cold end
LX0, LX1 = 9.0, 74.0
ZONES = [('A', 'lehrA'), ('B', 'lehrB'), ('C', 'lehrC'), ('D', 'lehrD')]


def lehr_and_cold_end():
    with ctx(unit='cold'):
        with ctx(asset='LEH-01'):
            # lift-out roller box, then the lehr: casing in four zones on legs
            box((7.5, 0.0, 3.0), (3.0, 6.0, 2.6), 'steel', bevel=0.04)
            zl = (LX1 - LX0) / 4
            for i, (zn, hk) in enumerate(ZONES):
                xa = LX0 + i * zl
                for k in range(4):
                    box((xa + 1.0 + k * (zl - 2.0) / 3, 0.0, 0), (0.4, 5.4, 2.0), 'struct', bevel=0)
                box((xa + zl / 2, 0.0, 2.0), (zl, 5.8, 0.6), 'steel', bevel=0.02, heat=hk)
                for yy, n in ((2.9, (0, 1, 0)), (-2.9, (0, -1, 0))):
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        box((xa + zl / 2, yy, 2.6), (zl - 0.1, 0.25, 1.6), 'insul' if i < 3 else 'steel', bevel=0.02, heat=hk)
                with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                    box((xa + zl / 2, 0.0, 4.2), (zl - 0.1, 6.1, 0.35), 'insul' if i < 3 else 'steel', bevel=0.03, heat=hk)
                # zone fans and cooling air ducts with dampers on both sides
                for k in range(2):
                    fx = xa + zl * (0.3 + 0.4 * k)
                    box((fx, 0.0, 4.55), (2.2, 2.2, 0.8), 'steel', bevel=0.05)
                    motor((fx, 0.0, 5.35), (0, 0, 1), 0.7, 0.25)
                    with ctx(spin='y:3.0', origin=(fx, 0.0, 5.0), name=f'LEH-01.fan{i}{k}'):
                        for b in range(5):
                            emit(_fanblade((fx, 0.0, 5.0), b * TAU / 5, 0.12, 0.95, 0.35), 'dark')
                    for sgn in (-1, 1):
                        duct([(fx, sgn * 1.2, 4.95), (fx, sgn * 4.0, 4.95), (fx, sgn * 4.0, 3.0), (fx, sgn * 3.1, 3.0)], 0.6, 0.6, 'clad', bend=0.4)
                        stuck = (zn == 'B' and sgn > 0)
                        box((fx, sgn * 4.0, 3.6), (0.8, 0.8, 0.25), 'red' if stuck else 'yellow', bevel=0.02)     # damper (zone B north stuck)
        with ctx(asset='LEH-01', cut='inner'):
            n = int((LX1 - LX0) / 1.6)
            for k in range(n):
                x = LX0 + 0.8 + k * 1.6
                cyl((x, -2.6, 2.75), (x, 2.6, 2.75), 0.09, 'ss', seg=6)
            for i, (zn, hk) in enumerate(ZONES):
                xa = LX0 + i * (LX1 - LX0) / 4
                emit(g_box((xa + (LX1 - LX0) / 8, 0.0, 2.85), ((LX1 - LX0) / 4, 4.4, 0.05), 0), 'ribbonhot' if i == 0 else 'ribbon', heat=hk)
        # roller conveyor through the cold end with the ribbon, then cut sheets
        with ctx(asset=None):
            for k in range(int((132.0 - LX1) / 2.0)):
                x = LX1 + 1.0 + k * 2.0
                cyl((x, -2.6, 1.0), (x, 2.6, 1.0), 0.08, 'steel', seg=6)
                if k % 2 == 0:
                    box((x, 0.0, 0), (0.3, 5.6, 0.9), 'struct', bevel=0)
            emit(g_box(((LX1 + 96.0) / 2, 0.0, 1.1), (96.0 - LX1, 4.4, 0.04), 0), 'ribbon', flow='ribbon', heat='cold')
            for k in range(6):
                emit(g_box((99.5 + k * 3.2, 0.0, 1.1), (2.8, 4.4, 0.04), 0), 'sheet', heat='cold')
            for sgn in (-1, 1):
                beam((LX1, sgn * 2.9, 0.9), (132.0, sgn * 2.9, 0.9), 0.2, 'struct')
        with ctx(asset='TG-01'):
            for sgn in (-1, 1):
                box((80.0, sgn * 3.6, 0), (0.4, 0.4, 2.6), 'blue', bevel=0.02)
            box((80.0, 0.0, 2.6), (0.6, 7.6, 0.4), 'blue', bevel=0.02)
            box((80.0, 0.8, 1.8), (0.5, 0.5, 0.8), 'yellow', bevel=0.04)
        with ctx(asset='SCN-01'):
            for sgn in (-1, 1):
                box((85.0, sgn * 3.8, 0), (1.0, 0.6, 3.0), 'white', bevel=0.04)
            box((85.0, 0.0, 2.4), (1.4, 8.2, 0.9), 'white', bevel=0.05)
            box((85.0, 0.0, 0.2), (0.4, 5.0, 0.3), 'light', bevel=0)                               # light line under the ribbon
            for k in range(6):
                box((85.0, -2.5 + k * 1.0, 2.2), (0.3, 0.3, 0.25), 'dark', bevel=0.02)            # cameras
            box((85.0, 4.8, 0), (0.8, 0.6, 1.8), 'panel', bevel=0.03)
        with ctx(asset='CUT-01'):
            # longitudinal cutting bridge, cross-cut bridge (diagonal), snappers, stacker robots with A-frames
            for (cx, rz) in ((90.0, 0.0), (94.0, 0.35)):
                for sgn in (-1, 1):
                    box((cx + sgn * math.sin(rz) * 3.6, sgn * 3.6, 0), (0.4, 0.4, 2.2), 'teal', bevel=0.02)
                obox((cx, 0.0, 2.35), (0.5, 7.8, 0.3), 'teal', rz=rz)
                for k in range(3):
                    box((cx + (k - 1) * 0.6 * math.sin(rz), -1.6 + k * 1.6, 1.6), (0.25, 0.25, 0.6), 'dark', bevel=0.02)
            box((98.0, 0.0, 0.2), (1.2, 6.0, 0.7), 'teal', bevel=0.03)                             # snapping rolls
            for k, (rx, ry) in enumerate(((112.0, 5.0), (120.0, -5.0))):
                sgn = 1 if ry > 0 else -1
                cyl((rx, ry, 0), (rx, ry, 0.8), 0.6, 'orange', seg=14)
                obox((rx, ry - sgn * 0.6, 1.6), (0.5, 0.5, 1.8), 'orange', rx=0.4 * sgn)
                obox((rx, ry - sgn * 1.6, 2.3), (0.4, 2.0, 0.4), 'orange')
                box((rx, ry - sgn * 2.6, 1.3), (2.2, 1.6, 0.1), 'dark', bevel=0)                    # suction frame
                # A-frame with stacked sheets
                ax, ay = rx + 4.0, ry + sgn * 1.0
                box((ax, ay, 0), (3.6, 2.4, 0.3), 'struct', bevel=0)
                for s in (-1, 1):
                    obox((ax, ay + s * 0.6, 1.6), (3.4, 0.4, 2.8), 'sheet', rx=s * 0.12)
                box((ax, ay, 0.3), (0.3, 0.3, 2.9), 'struct', bevel=0)
            box((126.0, 0.0, 0), (6.0, 6.0, 0.4), 'struct', bevel=0)
            box((126.0, 0.0, 0.4), (3.6, 2.4, 0.3), 'struct', bevel=0)
            for s in (-1, 1):
                obox((126.0, s * 0.6, 1.9), (3.4, 0.4, 2.8), 'sheet', rx=s * 0.12)
        with ctx(asset='CCR-02'):
            # cold end cullet crusher in its pit below the snapper, cullet return belt to the batch house
            box((101.5, -5.5, 0), (3.0, 3.0, 0.3), 'concrete2', bevel=0.02)
            emit(g_frustum_rect((101.5, -5.5, 0.3), (1.2, 1.2), (2.6, 2.6), 1.8), 'steel')
            box((101.5, -5.5, 2.1), (2.0, 1.6, 0.8), 'dark', bevel=0.04)
            motor((101.5, -7.4, 1.0), (0, -1, 0), 1.0, 0.35)
            box((101.5, -8.6, 0.3), (1.0, 0.8, 0.9), 'blue', bevel=0.03)                           # gearbox
        conveyor((100.0, -4.0, 0.9), (100.0, -16.0, 0.9), w=0.8, legs_step=4.0, flow='cullet', asset='CCR-02')
    with ctx(unit='batch'):
        conveyor((100.0, -16.0, 0.9), (-110.0, -16.0, 0.9), w=0.8, legs_step=12.0, flow='cullet', solid=False, asset=None)
        conveyor((-110.0, -16.0, 0.9), (-126.0, -12.0, 2.0), w=0.8, legs_step=4.0, flow='cullet', solid=False, asset=None)
    hall(8.0, -11.0, 132.0, 11.0, 10.0, unit='cold', bay=7.75)
    with ctx(unit='cold'):
        truck((142.0, -4.0), 0.0, body='white', cab='red')


def power():
    with ctx(unit='util', asset='GRID-01'):
        bay((44.0, 24.0), 16.0, 10.0, h=9.0, bays=2)
        transformer((44.0, 33.0, 0.0), 1.4)
        transformer((52.0, 33.0, 0.0), 1.4)


def site():
    ground((-14.0, -2.0), (330.0, 92.0), 'paving2')
    road((-180.0, -28.0), (-140.0, -28.0), w=8.0)        # sand and soda ash trucks to the batch house
    road((132.0, -4.0), (152.0, -4.0), w=10.0)           # glass dispatch
    with ctx(unit='batch'):
        truck((-150.0, -28.0), 0.0, body='yellow', load='sand', cab='white')
    for (x, y, alt) in ((-176.0, 20.0, False), (-170.0, 34.0, True), (70.0, 38.0, False), (146.0, 30.0, True)):
        tree((x, y), 1.0, alt)


def build():
    mats()
    site()
    batch_house()
    furnace()
    tin_bath()
    lehr_and_cold_end()
    power()


VIEWS = {
    'overview': ((-160, -230, 150), (-14, 0, 2), 30),
    'hot': ((-120, -70, 45), (-80, 0, 5), 30),
    'bath': ((-40, -40, 25), (-17, 0, 4), 30),
    'cold': ((60, -50, 30), (95, 0, 1), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'glass.glb')
