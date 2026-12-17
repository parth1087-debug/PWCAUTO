"""Polyester and cotton yarn complex: the seven 3D twin models (one GLB per area), built with Blender (bpy).

    python web/scripts/blender/textiles.py --outdir web/public/models [--only cp,spin] [--pack] [--renders DIR]

Areas and files (same layout, coordinates and asset ids as the old procedural twins in textiles-twin.jsx):
  cp        textiles-cp.glb        CP line: PTA silo, MEG tank, paste mixer, esterifier ES-101 with its column,
                                   prepolymeriser PP-102, disc ring finisher FN-103 and vacuum system VJ-104, HTM heaters
                                   HTM-105, melt pumps and filters MP-106 to the spinning manifold, chip line CH-107
  spin      textiles-spin.glb      spinning tower: POY 1, POY 2 and FDY 1 (spin beams, quench, godets, winders), cameras
  dty       textiles-dty.glb       DTY hall: five draw-texturising machines and the package inspection conveyor
  cotton    textiles-cotton.glb    cotton mill: blow room, cards, draw frames, combers, simplex, ring frames, autoconers,
                                   humidification plants
  iy        textiles-iy.glb        industrial yarn line, twisting, ATY and the textile lab
  util      textiles-util.glb      compressors and dryers, chiller plant and towers, 66 kV incomer, ETP and ZLD
  dispatch  textiles-dispatch.glb  packing and palletising, godown racks with cameras, loading bays

Cutaway: hall cladding, roofs and tower floors open; the reactors open to the agitators and the melt, the finisher to its
turning discs, the HTM heater to the coil and flame, the spin beams to the packs, the DTY heaters to the threadlines.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, ctx, xf, beam, emit, g_icosphere  # noqa: E402
from factory_kit import (PI, cover, inner, handrail, motor, pump_h, cabinet, stack_light, camera, conveyor, shed,  # noqa: E402
                         ground, vtank, chiller, ct_cells, transformer, switchgear, room, forklift, truck, run, person)


# ---------------------------------------------------------------- process kit
def structure(x0, y0, x1, y1, h, floors, unit, bay=7.0, cut_floors=True, asset=None):
    """Open steel structure: columns on a grid, beams and grating floors (floors open in cutaway)."""
    with ctx(unit=unit, asset=asset):
        nx = max(1, round((x1 - x0) / bay))
        ny = max(1, round((y1 - y0) / bay))
        xs = [x0 + i * (x1 - x0) / nx for i in range(nx + 1)]
        ys = [y0 + j * (y1 - y0) / ny for j in range(ny + 1)]
        for x in xs:
            for y in ys:
                box((x, y, 0), (0.45, 0.45, 0.4), 'concrete', bevel=0.02)
                box((x, y, 0.4), (0.32, 0.32, h - 0.4), 'struct', bevel=0.02)
        for z in list(floors) + [h]:
            for x in xs:
                box((x, (y0 + y1) / 2, z - 0.5), (0.25, y1 - y0, 0.5), 'struct', bevel=0)
            for y in ys:
                box(((x0 + x1) / 2, y, z - 0.5), (x1 - x0, 0.25, 0.5), 'struct', bevel=0)
        for z in floors:
            with (cover() if cut_floors else ctx()):
                box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.08), (x1 - x0, y1 - y0, 0.08), 'steel', bevel=0)
            handrail((x0, y0), (x1, y0), z)
        # bracing in the end bays
        for x in (x0, x1):
            beam((x, ys[0], 0.4), (x, ys[1], floors[0] if floors else h), 0.12, 'struct')


def reactor(o, r, h, a, unit, heat, mat='white', rpm=1.0, motor_top=True, cut_n=(0, -1, 0), liquid='melt', fill=0.6):
    """Vertical reactor on its floor: dished heads, jacket band, agitator inside (cutaway), drive on top."""
    x, y, z = o
    d = r * 0.35
    prof = [(0.0, 0.0)] + [(r * math.sin(t), d * (1 - math.cos(t))) for t in (i / 6 * PI / 2 for i in range(1, 7))]
    prof += [(r * math.cos(t), d + h + d * math.sin(t)) for t in (i / 6 * PI / 2 for i in range(7))]
    prof[-1] = (0.0, prof[-1][1])
    fn = math.atan2(cut_n[1], cut_n[0])   # lathe angle t points at direction t + pi/2 (z axis frame)
    with ctx(asset=a, unit=unit):
        with ctx(heat=heat):
            # far half always, near half is the cover
            lathe((x, y, z), prof, mat, seg=36, a0=fn, a1=fn + PI)
            with cover(cut_n):
                lathe((x, y, z), prof, mat, seg=36, a0=fn - PI, a1=fn)
                for k in range(3):
                    lathe((x, y, z + d + h * (0.2 + 0.3 * k)), [(r + 0.04, 0), (r + 0.04, 0.12)], 'steel', seg=36, a0=fn - PI, a1=fn)
            for k in range(3):
                lathe((x, y, z + d + h * (0.2 + 0.3 * k)), [(r + 0.04, 0), (r + 0.04, 0.12)], 'steel', seg=36, a0=fn, a1=fn + PI)
        with inner(), ctx(heat=heat):
            lathe((x, y, z), [(0.0, d * 0.3), (r * 0.96, d * 0.9), (r * 0.96, d + h * fill), (0.0, d + h * fill)], liquid, seg=28, cap1=True)
        with inner(), ctx(spin=f'z:{rpm}', origin=(x, y, z), name=f'{a or unit}.agit'):
            cyl((x, y, z + d * 0.6), (x, y, z + d * 2 + h + 0.4), 0.08, 'chrome', seg=10)
            for zz in (z + d + 0.3, z + d + h * 0.5):
                for k in range(3):
                    th = k * 2 * PI / 3
                    box((x + math.cos(th) * r * 0.35, y + math.sin(th) * r * 0.35, zz), (r * 0.6, 0.12, 0.35), 'chrome', bevel=0.02, rotz=th)
        # lugs, nozzles, drive
        for k in range(4):
            th = k * PI / 2 + PI / 4
            box((x + (r + 0.2) * math.cos(th), y + (r + 0.2) * math.sin(th), z + d + h * 0.15), (0.4, 0.4, 0.3), 'struct', bevel=0.02)
        top = z + 2 * d + h
        if motor_top:
            lathe((x, y, top - 0.05), [(0.5, 0), (0.5, 0.25), (0.35, 0.3)], 'steel', seg=20)
            box((x, y, top + 0.25), (0.6, 0.6, 0.7), 'gearbox', bevel=0.04)
            motor((x, y, top + 0.95), (0, 0, 1), 1.0, 0.32, 'blue')
        for k in range(3):
            th = PI * 0.3 + k * 0.7
            cyl((x + r * 0.55 * math.cos(th), y + r * 0.55 * math.sin(th), top - d * 0.4), (x + r * 0.55 * math.cos(th), y + r * 0.55 * math.sin(th), top + 0.35), 0.12, 'steel', seg=10)


def column(x, y, z0, r, h, a, unit, trays=6, mat='alu', heat=None):
    with ctx(asset=a, unit=unit, heat=heat):
        lathe((x, y, z0), [(0.0, 0.0), (r * 0.8, 0.1), (r, 0.4), (r, h - 0.4), (r * 0.8, h - 0.1), (0.0, h)], mat, seg=24)
        for k in range(1, trays):
            lathe((x, y, z0 + k * h / trays), [(r + 0.03, 0), (r + 0.03, 0.08)], 'steel', seg=24)
        cyl((x, y, z0 + h), (x, y, z0 + h + 0.8), 0.18, 'steel', seg=10)
        handrail((x - r - 0.6, y - r - 0.6), (x + r + 0.6, y - r - 0.6), z0 + h * 0.6)
        box((x, y - r - 0.6, z0 + h * 0.6 - 0.1), (2 * r + 1.2, 0.9, 0.1), 'steel', bevel=0)


def chimney(x, y, h, r, a, unit):
    with ctx(asset=a, unit=unit):
        lathe((x, y, 0), [(r + 0.4, 0), (r + 0.4, 0.5), (r * 1.08, 0.6), (r, h), (r * 1.05, h + 0.3)], 'alu', seg=24)
        for k in range(1, int(h / 5)):
            lathe((x, y, 0), [(r * 1.04 + 0.02, k * 5), (r * 1.04 + 0.02, k * 5 + 0.15)], 'steel', seg=24)
        lathe((x, y, h + 0.3), [(r * 1.06, 0), (r * 1.06, 0.6)], 'dark', seg=24)


# ================================================================ CP line
def area_cp():
    ground(-30, -18, 54, 18)
    # PTA silo on legs and the MEG tank
    with ctx(unit='ES-101', asset=None):
        lathe((-22, -8, 0), [(0.4, 3.0), (3.0, 7.0), (3.0, 18.0), (2.8, 18.6), (0.5, 19.0), (0.0, 19.05)], 'white', seg=32)
        for (x, y) in ((-24.1, -10.1), (-19.9, -10.1), (-24.1, -5.9), (-19.9, -5.9)):
            box((x, y, 0), (0.35, 0.35, 7.0), 'struct', bevel=0.02)
        for k in range(4):
            lathe((-22, -8, 0), [(3.03, 9 + k * 2.5), (3.03, 9.12 + k * 2.5)], 'steel', seg=32)
        vtank(-22, 6, 3.0, 9.0, 'machine', roof=0.8)
        pipe([(-22, -8, 3.0), (-22, -3.5, 3.0), (-14, -1.0, 4.4), (-12.6, -0.5, 4.4)], 0.18, 'stainless', seg=12, bend=0.8, flow='pellet')
        pipe([(-19.2, 6, 1.2), (-15, 3, 1.2), (-13, 1.2, 3.6)], 0.1, 'stainless', seg=10, bend=0.6, flow='chem')
        pump_h((-17, 4.4, 0), -0.6, 0.7)
    reactor((-12, 0, 1.5), 1.4, 2.4, None, 'ES-101', heat='paste', mat='white', rpm=1.5, liquid='chips')
    with ctx(unit='ES-101'):
        for (x, y) in ((-13.3, -1.3), (-10.7, -1.3), (-13.3, 1.3), (-10.7, 1.3)):
            box((x, y, 0), (0.25, 0.25, 1.7), 'struct', bevel=0.01)
    # reactor structure with the esterifier, its column, and the prepolymeriser
    structure(-6, -7, 22, 7, 24, (8.0, 16.0), 'cp')
    reactor((-1, 0, 8.2), 3.0, 6.0, 'ES-101', 'ES-101', heat='est', mat='white', rpm=0.6)
    column(4, -4, 16.2, 0.9, 7.0, 'ES-101', 'ES-101', trays=6)
    with ctx(asset='ES-101', unit='ES-101'):
        pipe([(-1, -1.5, 15.6), (-1, -4, 16.6), (3.0, -4, 16.6)], 0.16, 'stainless', seg=10, bend=0.6)
        pipe([(-1, -0.6, 8.2), (-1, -2.2, 7.4), (9, -2.2, 7.4), (9, -0.4, 8.0)], 0.12, 'stainless', seg=10, bend=0.5, flow='chem')
    reactor((9, 0, 8.2), 2.2, 3.4, 'PP-102', 'PP-102', heat='pp', mat='white', rpm=0.8)
    with ctx(asset='PP-102', unit='PP-102'):
        pipe([(9, 0, 8.2), (9, -1.2, 5.6), (11, -1.2, 4.8), (11.2, -0.6, 4.6)], 0.12, 'stainless', seg=10, bend=0.5, flow='melt')
    # disc ring finisher with the drive, under the structure
    with ctx(asset='FN-103', unit='FN-103'):
        for xx in (12.5, 19.5):
            box((xx, 0, 0), (1.2, 3.2, 1.2), 'concrete', bevel=0.03)
        with ctx(heat='fin'):
            # x-axis lathe: t in (-pi/2, pi/2) is the near (y < 0) half
            lathe((11, 0, 3.0), [(1.8, 0), (1.8, 10)], 'white', ax=(1, 0, 0), seg=36, a0=PI / 2, a1=PI * 1.5)
            with cover((0, -1, 0)):
                lathe((11, 0, 3.0), [(1.8, 0), (1.8, 10)], 'white', ax=(1, 0, 0), seg=36, a0=-PI / 2, a1=PI / 2)
                for k in range(1, 5):
                    lathe((11 + k * 2, 0, 3.0), [(1.84, 0), (1.84, 0.12)], 'steel', ax=(1, 0, 0), seg=36, a0=-PI / 2, a1=PI / 2)
            lathe((11, 0, 3.0), [(1.8, 0), (1.5, -0.5), (0.0, -0.7)], 'white', ax=(1, 0, 0), seg=36)
            lathe((21, 0, 3.0), [(1.8, 0), (1.5, 0.5), (0.0, 0.7)], 'white', ax=(1, 0, 0), seg=36)
        with inner(), ctx(heat='fin_melt'):
            lathe((11.1, 0, 3.0), [(1.7, 0), (1.7, 9.8)], 'melt', ax=(1, 0, 0), seg=28, a0=PI * 0.15, a1=PI * 0.85)
        with inner(), ctx(spin='x:0.6', origin=(16, 0, 3.0), name='FN-103.discs', heat='fin_melt'):
            cyl((11.2, 0, 3.0), (20.8, 0, 3.0), 0.22, 'chrome', seg=12)
            for k in range(8):
                xx = 11.8 + k * 1.2
                lathe((xx, 0, 3.0), [(0.3, 0), (1.55, 0), (1.55, 0.08), (0.3, 0.08)], 'chrome', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        box((22.4, 0, 1.2), (1.6, 1.4, 1.4), 'gearbox', bevel=0.05)
        motor((23.2, 0, 3.0), (1, 0, 0), 1.6, 0.6, 'blue')
        cyl((21.0, 0, 3.0), (22.4, 0, 3.0), 0.2, 'steel', seg=12)
        pipe([(16, 0, 4.8), (16, 2, 15.6), (2, 9.5, 15.6)], 0.2, 'stainless', seg=12, bend=0.8, flow='gas')
    # vacuum: steam ejector columns, condensers and the hot well
    with ctx(asset='VJ-104', unit='VJ-104'):
        for x in (2.0, 6.0):
            lathe((x, 9.5, 0), [(0.0, 0.0), (0.6, 0.05), (0.6, 13.8), (0.3, 14.5), (0.15, 14.8), (0.0, 14.8)], 'steel', seg=24)
            for k in range(3):
                lathe((x, 9.5, 0), [(0.64, 3 + k * 4), (0.64, 3.12 + k * 4)], 'dark', seg=24)
        pipe([(6, 9.5, 12), (9, 6, 12), (9, 0.6, 12.4)], 0.16, 'stainless', seg=10, bend=0.6, flow='gas')
        box((4, 12, 0), (5, 2.4, 1.6), 'concrete', bevel=0.04)
        box((4, 12, 1.6), (4.6, 2.0, 0.08), 'water', bevel=0)
        pump_h((7.6, 12.2, 0), 0, 0.6)
    # HTM heater house with its stack: radiant coil and burner open in cutaway
    with ctx(asset='HTM-105', unit='HTM-105'):
        box((-12, 11, 0), (6.4, 4.4, 0.3), 'concrete', bevel=0.03)
        with ctx(heat='htm_box'):
            with cover((0, -1, 0)):
                box((-12, 9.05, 0.3), (6, 0.3, 6), 'red', bevel=0.05)
                box((-14.85, 11, 0.3), (0.3, 4, 6), 'red', bevel=0.05)
                box((-12, 11, 6.3), (6, 4, 0.3), 'red', bevel=0.05)
            box((-12, 12.95, 0.3), (6, 0.3, 6), 'red', bevel=0.05)
            box((-9.15, 11, 0.3), (0.3, 4, 6), 'red', bevel=0.05)
        with inner(), ctx(heat='htm_coil'):
            for k in range(9):
                lathe((-12, 11, 0.8 + k * 0.6), [(1.3, 0), (1.3, 0.22)], 'steel', seg=24)
            emit(g_icosphere((-12, 11, 1.4), 0.6, 1, 1.4), 'orange', heat='flame')
        chimney(-16, 13, 22, 0.8, 'HTM-105', 'HTM-105')
        pipe([(-15.2, 12, 5.0), (-16, 13, 5.0)], 0.4, 'alu', seg=12)
        pipe([(-9, 11, 5), (-6, 7, 8.6), (18, 7, 8.6), (18, 2, 5)], 0.16, 'pipe_s', seg=12, bend=0.8, flow='oil')
        pump_h((-8.4, 13.4, 0), 0, 0.7, 'teal')
    # melt booster pumps and filters, manifold riser and the chip line
    with ctx(asset='MP-106', unit='MP-106'):
        for y in (-1.5, 1.5):
            box((27, y, 0), (2.6, 1.4, 0.3), 'concrete', bevel=0.02)
            box((26.6, y, 0.3), (1.2, 1.0, 1.0), 'machine2', bevel=0.05)
            box((27.6, y, 0.3), (0.5, 0.5, 0.7), 'gearbox', bevel=0.03)
            motor((28.0, y, 0.85), (1, 0, 0), 1.2, 0.4, 'blue')
        for y in (-1.2, 1.2):
            with ctx(heat='filter'):
                lathe((31, y, 0), [(0.0, 0.0), (0.55, 0.1), (0.55, 3.0), (0.35, 3.3), (0.0, 3.4)], 'stainless', seg=24)
            box((31, y, 0), (1.2, 1.2, 0.2), 'concrete', bevel=0.02)
        pipe([(21, 0, 1.4), (26, 0, 1.4), (26.2, -1.5, 0.8)], 0.14, 'pipe_s', seg=10, bend=0.4, flow='melt')
        pipe([(31, 0, 3.6), (31, 0, 6), (47, 0, 6), (47, 0, 13)], 0.16, 'pipe_s', seg=12, bend=0.8, flow='melt')
        for xx in (35, 39, 43):
            box((xx, 0, 0), (0.3, 0.3, 5.8), 'struct', bevel=0.01)
            box((xx, 0, 5.8), (0.3, 1.2, 0.2), 'struct', bevel=0.01)
        box((47, 0, 13), (5, 6, 2), 'machine', bevel=0.08)
        for (x, y) in ((44.8, -2.7), (49.2, -2.7), (44.8, 2.7), (49.2, 2.7)):
            box((x, y, 0), (0.35, 0.35, 13), 'struct', bevel=0.02)
        stack_light((27, -2.4, 1.3), 'led_g')
    with ctx(asset='CH-107', unit='CH-107'):
        pipe([(31, 1.2, 1.4), (35, 5, 1.4), (36, 9, 1.4)], 0.1, 'pipe_s', seg=10, bend=0.6, flow='melt')
        box((37.5, 9, 0), (3, 1.6, 1.2), 'water', bevel=0.04)
        box((37.5, 9, 0), (3.2, 1.8, 0.4), 'stainless', bevel=0.03)
        box((40.5, 9, 0), (1.6, 1.6, 1.8), 'green', bevel=0.05)
        vtank(44, 9, 1.8, 7.0, 'white', legs=2.0, cone=2.0)
        pipe([(40.5, 9, 1.8), (41.5, 9, 11.8), (44, 9, 11.8)], 0.12, 'steel', seg=8, bend=0.4, flow='chips')


VIEWS_CP = {'overview': ((-34, -62, 46), (10, 0, 6), 32, (False, True))}


# ================================================================ melt spinning tower
SL = [('SB-201', 'QA-201', 'WB-201A', -8.0), ('SB-202', None, 'WB-202A', 0.0), ('SB-211', None, 'WB-211A', 8.0)]
ZB, ZQ = 15.0, 10.5


def package(x, y, z, r, ln, ax=(0, 1, 0), mat='yarn'):
    a = V(ax).normalized()
    o = V((x, y, z)) - a * (ln / 2)
    lathe(o, [(0.06, -0.05), (0.07, 0), (r, 0.03), (r, ln - 0.03), (0.07, ln), (0.06, ln + 0.05)], mat, ax=a, seg=16, cap0=True, cap1=True)


def area_spin():
    ground(-8, -16, 32, 16)
    structure(-4, -12, 28, 12, 18, (6.0, 13.6), 'spn', bay=8)
    with ctx(unit='spn', asset=None):
        pipe([(-4, -12, 16.8), (-4, 10, 16.8), (24, 10, 16.8)], 0.2, 'pipe_s', seg=12, bend=0.8, flow='melt')
        # cladding on the back and the roof (cut open)
        with cover((0, 1, 0)):
            box((12, 12, 0), (32.3, 0.2, 18), 'wall', bevel=0)
        with cover():
            box((12, 0, 18), (32.6, 24.6, 0.3), 'roof', bevel=0.03)
    for i, (sb, qa, wb, y) in enumerate(SL):
        with ctx(asset=sb, unit=sb):
            with ctx(heat='beam'):
                with cover((0, -1, 0)):
                    box((12, y - 0.5, ZB - 1.2), (22, 1.0, 1.6), 'pipe_s', bevel=0.06)
                box((12, y + 0.5, ZB - 1.2), (22, 1.0, 1.6), 'pipe_s', bevel=0.06)
            with inner(), ctx(heat='melt_b'):
                cyl((1.2, y, ZB - 0.3), (22.8, y, ZB - 0.3), 0.2, 'melt', seg=10)
                for k in range(8):
                    cyl((1.8 + k * 2.9, y, ZB - 1.1), (1.8 + k * 2.9, y, ZB - 0.4), 0.22, 'chrome', seg=12)
            for k in range(4):
                box((3 + k * 6, y + 1.3, ZB + 0.4), (1.0, 0.8, 0.8), 'machine', bevel=0.04)
                motor((3 + k * 6, y + 1.3, ZB + 1.2), (0, 0, 1), 0.6, 0.2, 'blue')
            pipe([(12, 10, 16.8), (12, y + 1.0, 16.8), (12, y + 0.2, ZB + 0.4)], 0.12, 'pipe_s', seg=10, bend=0.4, flow='melt')
            # threadlines: spinneret to quench, interfloor tube, winder (or godets for FDY)
            for k in range(8):
                x = 1.8 + k * 2.9
                cyl((x, y, ZB - 1.2), (x, y, ZQ - 2.2), 0.025, 'yarn', seg=4, caps=False)
                box((x, y - 0.2, 6.0), (0.5, 0.5, ZQ - 2.4 - 6.0), 'alu', bevel=0.02)
                if i < 2:
                    cyl((x, y - 0.2, 6.0), (x, y - 0.6, 2.4), 0.025, 'yarn', seg=4, caps=False)
                else:
                    cyl((x, y - 0.2, 6.0), (x, y - 0.6, 6.65), 0.025, 'yarn', seg=4, caps=False)
                    cyl((x + 0.3, y - 0.6, 6.0), (x, y - 0.6, 2.4), 0.025, 'yarn', seg=4, caps=False)
        with ctx(asset=qa or sb, unit=qa or sb):
            box((12, y + 0.3, ZQ - 2.4), (22, 1.2, 2.8), 'machine', bevel=0.06)
            box((12, y - 0.55, ZQ - 2.2), (22, 0.5, 2.4), 'glass', bevel=0.02)
            box((-2.4, y, ZQ - 2.8 - 1.7), (2.2, 3.0, 5.1), 'blue', bevel=0.06)
            pipe([(-1.3, y, ZQ - 1.0), (1.0, y + 0.4, ZQ - 1.0)], 0.45, 'alu', seg=14, bend=0.6)
        if i == 2:
            with ctx(asset='GD-211', unit='GD-211'):
                box((12, y + 0.4, 6.0), (22, 1.4, 1.2), 'machine2', bevel=0.06)
                for k in range(8):
                    for dz, mat in ((0.45, 'pipe_s'), (0.95, 'roll')):
                        with ctx(heat='godet' if mat == 'pipe_s' else None):
                            cyl((1.8 + k * 2.9, y - 0.3, 6.0 + dz), (1.8 + k * 2.9, y - 0.9, 6.0 + dz), 0.26, mat, seg=18)
        with ctx(asset=wb, unit=wb):
            for k in range(8):
                x = 1.8 + k * 2.9
                box((x, y + 0.2, 0), (2.4, 1.4, 2.2), 'machine', bevel=0.06)
                box((x, y - 0.55, 2.2), (2.0, 0.5, 0.5), 'blue', bevel=0.04)
                for dx in (-0.6, 0.6):
                    cyl((x + dx, y - 0.5, 1.6), (x + dx, y - 1.5, 1.6), 0.04, 'chrome', seg=8)
                    package(x + dx, y - 1.0, 1.6, 0.42, 0.42)
            stack_light((24, y - 1.1, 2.2), 'led_g')
    with ctx(asset='SPV-01', unit='SPV-01'):
        for y in (-8.0, 0.0):
            beam((0, y - 2.4, 13.6), (0, y - 2.4, 12.6), 0.08, 'struct')
            beam((0, y - 2.4, 12.6), (3, y - 2.4, 12.6), 0.08, 'struct')
            camera((3, y - 2.2, 12.5), (4, y, 13.5), 0.5, size=0.7, mount=False)


VIEWS_SPIN = {'overview': ((-24, -44, 26), (12, 0, 7), 32, (False, True))}


# ================================================================ DTY hall
DTY = [(f'DTY-0{k + 1}', k * 7.0) for k in range(5)]
DL = 18.0


def dty_machine(a, x, black):
    with ctx(asset=a, unit=a):
        box((x, DL / 2, 0), (2.2, DL, 1.4), 'machine', bevel=0.06)
        box((x, -0.25, 0), (2.4, 0.5, 2.6), 'blue', bevel=0.06)
        box((x, DL + 0.25, 0), (2.4, 0.5, 2.6), 'machine2', bevel=0.06)
        for s in (-1, 1):
            with ctx(heat='heater'):
                with cover((s, 0, 0)):
                    box((x + s * 1.6, DL / 2, 3.0), (0.5, DL, 0.7), 'pipe_s', bevel=0.05)
            with inner(), ctx(heat='heater'):
                box((x + s * 1.6, DL / 2, 3.2), (0.14, DL - 0.4, 0.3), 'orange', bevel=0)
            box((x + s * 1.3, DL / 2, 1.4), (0.5, DL, 1.0), 'machine2', bevel=0.04)
            for yy in [0.5 + k * 4.25 for k in range(5)]:
                box((x + s * 1.6, yy, 0), (0.12, 0.12, 3.6), 'struct', bevel=0)
                box((x + s * 3.4, yy, 0), (0.12, 0.12, 2.2), 'struct', bevel=0)
            box((x + s * 3.4, DL / 2, 2.2), (0.15, DL, 0.1), 'struct', bevel=0)
            for k in range(6):
                for z in (0.7, 1.6):
                    package(x + s * 3.4, 1.8 + k * 3, z, 0.3, 0.6, mat='compound' if black else 'poly')
                package(x + s * 1.3, 1.8 + k * 3, 2.3, 0.42, 0.55)
                cyl((x + s * 3.4, 1.8 + k * 3, 1.0), (x + s * 1.6, 1.8 + k * 3, 3.0), 0.02, 'yarn', seg=4, caps=False)
        cabinet((x, -0.8, 0), (1.6, 0.8, 2.0), face=(0, -1))
        stack_light((x + 0.7, -0.8, 2.0), 'led_g' if a != 'DTY-04' else 'led_a')


def area_dty():
    ground(-9, -13, 39, 23)
    shed(-6.5, -10.5, 36.5, 20.5, 8, 'dty', doors=(('e', -5, 3.5, 3.5),))
    for k, (a, x) in enumerate(DTY):
        dty_machine(a, x, k == 4)
    with ctx(asset='PIS-01', unit='PIS-01'):
        conveyor((-4, -5, 1.0), (32, -5, 1.0), 1.0, flow='product')
        for k in range(10):
            package(-2.5 + k * 3.4, -5, 1.4, 0.38, 0.5)
        box((24, -5, 0), (3, 2.2, 0.15), 'dark', bevel=0.02)
        for (xx, yy) in ((22.6, -6.0), (25.4, -6.0), (22.6, -4.0), (25.4, -4.0)):
            box((xx, yy, 0.15), (0.1, 0.1, 2.5), 'struct', bevel=0)
        box((24, -5, 2.65), (3.0, 2.2, 0.2), 'machine', bevel=0.03)
        box((24, -3.95, 0.15), (2.8, 0.06, 2.5), 'machine', bevel=0)
        with cover((0, -1, 0)):
            box((24, -6.05, 1.2), (2.8, 0.06, 1.4), 'glass', bevel=0)
        box((24, -5, 2.5), (1.8, 0.1, 0.05), 'lightbar', bevel=0)
        camera((24, -5, 2.5), (24, -5, 1.1), 0.7, size=0.6, mount=False)
        box((29.5, -6.6, 0), (1.2, 1.0, 0.8), 'red', bevel=0.04)
        cabinet((27, -3.6, 0), (1.0, 0.6, 1.8), face=(0, -1))


VIEWS_DTY = {'overview': ((-20, -34, 30), (14, 5, 1), 32, (False, True))}


# ================================================================ cotton mill
RFX = [44.0 + k * 4 for k in range(6)]


def area_cotton():
    ground(-7, -17, 91, 17)
    shed(-4.5, -14.5, 88.5, 14.5, 8, 'cot', doors=(('w', -8, 4, 4),))
    # blow room: bale lay-down, plucker, cleaners, contamination sorter
    with ctx(unit='BR-01', asset=None):
        for k in range(8):
            box((1 + k * 1.3, -8, 0), (1.1, 2.2, 1.3), 'cotton', bevel=0.08)
    with ctx(asset='BR-01', unit='BR-01'):
        for y in (-9.6, -6.4):
            box((6, y, 0), (12.4, 0.3, 0.25), 'steel', bevel=0)
        box((5, -8, 1.2), (1.4, 3.6, 0.7), 'machine', bevel=0.05)
        for y in (-9.7, -6.3):
            box((5, y, 0), (1.2, 0.4, 1.6), 'machine', bevel=0.04)
        box((5, -8, 1.9), (0.8, 0.8, 1.2), 'machine2', bevel=0.04)
        for k, x in enumerate((4, 8, 12)):
            box((x, -2, 0), (2.4, 2.0, 2.4 + k * 0.3), 'machine', bevel=0.06)
            box((x, -3.01, 0.6), (1.4, 0.02, 0.8), 'glass', bevel=0)
            motor((x + 1.2, -2, 0.5), (1, 0, 0), 0.6, 0.22, 'blue')
        pipe([(5, -8, 3.1), (4, -3.5, 3.4), (4, -2, 3.4), (12, -2, 3.5), (8, 3.4, 3.4), (16, 3, 3.6), (16, 8, 3.6)], 0.3, 'alu', seg=14, bend=1.0, flow='air')
    with ctx(asset='BRV-01', unit='BRV-01'):
        box((8, 3.4, 0), (2.2, 2.2, 2.6), 'machine', bevel=0.06)
        box((8, 2.29, 1.0), (1.4, 0.02, 0.8), 'screen', bevel=0)
        camera((8, 3.4, 3.4), (8, 3.4, 2.4), 0.6, size=0.6, cone=False)
    # cards
    with ctx(asset='CD-01', unit='CD-01'):
        for k in range(6):
            y = -10 + k * 3.4
            box((19, y, 0), (4.2, 1.8, 1.8), 'machine', bevel=0.08)
            lathe((17.8, y - 0.9, 1.4), [(0.7, 0), (0.7, 1.8)], 'green', ax=(0, 1, 0), seg=24, cap0=True, cap1=True)
            box((20.6, y, 1.8), (1.0, 1.4, 0.3), 'blue', bevel=0.03)
            lathe((22.4, y, 0), [(0.0, 0), (0.4, 0), (0.4, 1.1), (0.0, 1.1)], 'red', seg=16)
            pipe([(19, y, 1.8), (19, y, 3.4), (16, 3, 3.6)] if k == 5 else [(19, y, 1.8), (19, y, 3.0)], 0.12, 'alu', seg=8, bend=0.3)
    # draw frames, combers, simplex
    with ctx(asset='DF-01', unit='DF-01'):
        for y in (-8, -4):
            box((28, y, 0), (3.4, 1.4, 1.6), 'machine', bevel=0.06)
            box((28, y, 1.6), (1.2, 1.0, 0.4), 'blue', bevel=0.04)
            for x in (26.4, 29.6):
                lathe((x, y + 1.4, 0), [(0.0, 0), (0.4, 0), (0.4, 1.1), (0.0, 1.1)], 'blue', seg=16)
    with ctx(asset='CB-01', unit='CB-01'):
        for k in range(4):
            x, y = 28 + (k % 2) * 4.2, 2 + (k // 2) * 3.6
            box((x, y, 0), (3.6, 1.6, 1.6), 'machine', bevel=0.06)
            for j in range(4):
                lathe((x - 1.2 + j * 0.8, y + 0.4, 1.6), [(0.3, 0), (0.3, 0.25)], 'cotton', ax=(0, 1, 0), seg=14, cap0=True, cap1=True)
    with ctx(asset='SX-01', unit='SX-01'):
        for y in (-8, -3):
            box((37, y, 0), (4.4, 1.6, 1.4), 'machine', bevel=0.06)
            box((37, y + 0.5, 1.4), (4.4, 0.4, 1.4), 'machine2', bevel=0.04)
            for k in range(6):
                lathe((35.4 + k * 0.64, y - 0.2, 1.4), [(0.05, 0), (0.22, 0.1), (0.22, 0.7), (0.05, 0.8)], 'cotton', seg=12, cap0=True, cap1=True)
    # ring frames: 6 drawn of 24, with cops along both sides
    for k, x in enumerate(RFX):
        a = 'RF-01' if k < 3 else 'RF-02'
        with ctx(asset=a, unit=a):
            box((x, 0, 0), (1.4, 22, 1.5), 'machine', bevel=0.05)
            box((x, 0, 1.5), (0.4, 22, 0.6), 'machine2', bevel=0.03)
            box((x, -11.6, 0), (1.6, 1.2, 1.9), 'blue' if k < 3 else 'teal', bevel=0.06)
            box((x, 11.6, 0), (1.6, 1.2, 1.9), 'machine2', bevel=0.06)
            box((x, 0, 2.3), (0.15, 22, 0.1), 'struct', bevel=0)
            for s in (-1, 1):
                for j in range(14):
                    yy = -10.2 + j * 1.57
                    lathe((x + s * 0.78, yy, 1.05), [(0.03, 0), (0.12, 0.08), (0.12, 0.45), (0.03, 0.6)], 'cotton', seg=8, cap0=True, cap1=True)
                    cyl((x + s * 0.7, yy, 1.65), (x + s * 0.2, yy, 2.1), 0.012, 'yarn', seg=3, caps=False)
        stack_light((x, -12.4, 1.9), 'led_g' if k < 3 else 'led_a')
    # autoconers
    with ctx(asset='AW-01', unit='AW-01'):
        for y in (-4, 4):
            box((77, y, 0), (10, 1.8, 1.8), 'machine', bevel=0.06)
            box((77, y + 0.6, 1.8), (10, 0.5, 0.8), 'machine2', bevel=0.04)
            for k in range(8):
                lathe((72.8 + k * 1.2, y - 0.4, 1.8), [(0.3, 0), (0.15, 0.6)], 'cotton', seg=14, cap0=True)
                lathe((72.8 + k * 1.2, y - 0.6, 0.6), [(0.05, 0), (0.1, 0.1), (0.1, 0.5)], 'cotton', seg=8, cap0=True)
            box((82.6, y, 0), (0.9, 1.6, 2.3), 'blue', bevel=0.05)
    # humidification plants on the north wall with ducts under the roof
    for (a, x) in (('HP-02', 10), ('HP-03', 32), ('HP-01', 54)):
        with ctx(asset=a, unit=a):
            box((x, 12.8, 0), (6, 2.6, 3.6), 'chiller', bevel=0.06)
            for k in range(3):
                box((x - 2 + k * 2, 11.49, 0.8), (1.4, 0.02, 1.8), 'dark', bevel=0)
            pump_h((x + 3.8, 12.6, 0), PI, 0.6)
            duct_x = x
            pipe([(duct_x, 12.0, 3.4), (duct_x, 12.0, 6.6), (duct_x, -12, 6.6)], 0.45, 'alu', seg=14, bend=0.9, flow='air')
            for k in range(5):
                box((duct_x, 8 - k * 4.5, 6.05), (0.7, 0.7, 0.12), 'steel', bevel=0)


VIEWS_COTTON = {'overview': ((-20, -70, 56), (42, 0, 1), 32, (False, True))}


# ================================================================ industrial yarn, twisting, ATY and lab
def area_iy():
    ground(-7, -13, 41, 13)
    shed(-4.5, -10.5, 38.5, 10.5, 12, 'iy', doors=(('e', 4, 4, 4),))
    structure(0, -8, 14, -2, 10, (5.0,), 'IY-01', bay=7, asset='IY-01')
    with ctx(asset='IY-01', unit='IY-01'):
        vtank(-2, -5, 1.4, 5.4, 'white', legs=2.0, cone=1.6)
        pipe([(-2, -5, 10.0), (-2, -5, 10.6), (7, -5, 10.6), (7, -5, 10.0)], 0.12, 'steel', seg=8, bend=0.4, flow='chips')
        with ctx(heat='iy_beam'):
            box((7, -5, 8.6), (12, 2, 1.4), 'pipe_s', bevel=0.06)
        box((7, -4.6, 5.5), (12, 1.0, 2.4), 'machine', bevel=0.06)
        box((7, -5.4, 5.6), (12, 0.2, 2.2), 'glass', bevel=0)
        for k in range(6):
            x = 2 + k * 2
            with ctx(heat='hot_roll'):
                cyl((x, -6.2, 3.2), (x, -6.9, 3.2), 0.45, 'pipe_s', seg=20)
            cyl((x, -5, 7.9), (x, -6.2, 3.65), 0.025, 'yarn', seg=4, caps=False)
            cyl((x, -6.2, 2.75), (x + 0.5, -5.8, 1.8), 0.025, 'yarn', seg=4, caps=False)
            box((x, -5, 0), (1.6, 1.4, 1.8), 'machine', bevel=0.06)
            package(x, -5.9, 1.4, 0.4, 0.4, ax=(1, 0, 0))
        stack_light((13.4, -3.8, 1.8), 'led_g')
    with ctx(asset='TW-01', unit='TW-01'):
        for y in (-6, -2):
            box((24, y, 0), (9, 1.6, 1.4), 'machine', bevel=0.06)
            box((24, y, 1.4), (9, 0.4, 0.6), 'machine2', bevel=0.03)
            for k in range(7):
                lathe((20.8 + k * 1.2, y + 0.4, 1.4), [(0.05, 0), (0.24, 0.05), (0.24, 0.6), (0.05, 0.65)], 'poly', seg=14, cap0=True, cap1=True)
                lathe((20.8 + k * 1.2, y - 0.4, 1.4), [(0.05, 0), (0.24, 0.05), (0.24, 0.6), (0.05, 0.65)], 'poly', seg=14, cap0=True, cap1=True)
            box((29.2, y, 0), (1.0, 1.4, 1.9), 'blue', bevel=0.05)
    with ctx(asset='ATY-01', unit='ATY-01'):
        box((24, 5, 0), (10, 2.2, 2.4), 'machine', bevel=0.08)
        box((24, 6.3, 0), (10, 0.4, 3.4), 'machine2', bevel=0.04)
        for k in range(8):
            cyl((19.8 + k * 1.2, 5.6, 2.4), (19.8 + k * 1.2, 5.6, 3.1), 0.12, 'chrome', seg=10)
            package(19.8 + k * 1.2, 3.7, 1.6, 0.3, 0.4, ax=(0, 1, 0))
        pipe([(24, 7, 2.6), (24, 9, 4), (34, 9, 4)], 0.14, 'pipe_a', seg=10, bend=0.6, flow='air')
        stack_light((28.6, 3.8, 2.4), 'led_g')
    room(1, 3, 11, 9, 3.4, 'LAB-01')
    with ctx(asset='LAB-01', unit='LAB-01'):
        for k in range(3):
            box((3 + k * 3, 6, 0.08), (2.2, 1.0, 0.9), 'white', bevel=0.03)
            box((3 + k * 3, 6, 0.98), (0.8, 0.6, 0.5), 'machine2', bevel=0.03)
        person(5, 4.5, 'white')


VIEWS_IY = {'overview': ((-16, -38, 30), (15, 0, 2), 32, (False, True))}


# ================================================================ utilities
def area_util():
    ground(-12, -14, 62, 16)
    with ctx(unit='air', asset=None):
        box((2, -4, 0), (16, 8, 0.2), 'concrete', bevel=0.02)
    for (a, x) in (('CMP-01', -2.0), ('CMP-02', 5.0)):
        with ctx(asset=a, unit=a, heat='comp'):
            box((x, -4, 0.2), (5, 3, 0.3), 'dark', bevel=0.02)
            box((x - 0.4, -4, 0.5), (3.2, 2.4, 1.9), 'blue', bevel=0.08)
            lathe((x - 1.2, -4, 2.4), [(0.9, 0), (0.9, 0.7), (0.4, 1.0), (0.0, 1.05)], 'steel', seg=24)
            for k in range(3):
                cyl((x - 1.6 + k * 0.8, -5.3, 1.4), (x - 1.6 + k * 0.8, -5.3, 2.6), 0.22, 'steel', seg=14)
            motor((x + 1.4, -4, 1.2), (1, 0, 0), 1.6, 0.7, 'teal')
            cabinet((x, -6.2, 0.2), (1.0, 0.5, 1.8), face=(0, -1))
    with ctx(asset='DRY-01', unit='DRY-01'):
        for x in (11.0, 12.6):
            vtank(x, -6, 0.6, 3.4, 'white', z0=0.2, legs=0.4, ladder=False)
        vtank(11.8, -2, 1.0, 3.6, 'white', z0=0.2, legs=0.4, ladder=False)
        pipe([(0, -2.4, 2.4), (11.8, -2.4, 4.6), (16, -2.4, 4.6), (16, 10, 4.6)], 0.16, 'pipe_a', seg=12, bend=0.8, flow='air')
        for y in (-2.4, 4.0, 10):
            box((16, y, 0), (0.25, 0.25, 4.4), 'struct', bevel=0.01)
    for k, y in enumerate((-8.0, -4.0, 0.0)):
        chiller((18.5, y, 0), 'CHL-01', 'CHL-01', s=1.3, heat_e='chw', heat_c='cwr')
    ct_cells((26.0, 6.0), 3, a='CHL-01', unit='CHL-01', heat='ct')
    with ctx(asset='CHL-01', unit='CHL-01'):
        pipe([(25.6, -4, 1.0), (27.5, -4, 1.0), (27.5, 3.4, 1.0)], 0.2, 'pipe_w', seg=12, bend=0.6, flow='water')
        for k in range(3):
            pump_h((30 + k * 2.2, -2.5, 0), PI / 2, 0.7)
    for x in (42.0, 47.0):
        transformer((x, -8.0), 'TR-01', 'TR-01', s=1.6)
    switchgear((44.5, -1.5), 'TR-01', 'TR-01', n=10)
    with ctx(asset='TR-01', unit='TR-01'):
        for k in range(3):
            x = 40 + k * 4
            box((x, -12, 0), (0.4, 0.4, 8.0), 'struct', bevel=0.02)
            beam((x, -12, 8), (x, -9, 8), 0.16, 'struct')
        box((44, -12, 8), (8.4, 0.3, 0.3), 'struct', bevel=0)
        for k in range(3):
            lathe((40 + k * 4, -9.2, 7.0), [(0.12, 0), (0.18, 0.2), (0.12, 0.4), (0.18, 0.6), (0.1, 0.9)], 'porcelain', seg=10)
    with ctx(asset='ZLD-01', unit='ZLD-01'):
        box((-4, 8, 0), (8, 3, 2.2), 'chiller', bevel=0.06)
        for k in range(5):
            cyl((-7.4 + k * 1.7, 9.6, 0.4), (-7.4 + k * 1.7, 9.6, 1.8), 0.18, 'white', seg=12)
        for x in (3.0, 5.0, 7.0):
            with ctx(heat='mee'):
                lathe((x, 6, 0), [(0.0, 0.0), (0.8, 0.1), (0.8, 9.0), (0.3, 9.6), (0.0, 9.65)], 'stainless', seg=24)
        pipe([(3, 6, 9.0), (3, 6, 10.2), (7, 6, 10.2), (7, 6, 9.6)], 0.14, 'stainless', seg=10, bend=0.4)
        for x in (-8.0, -4.0):
            vtank(x, 2, 1.4, 3.0, 'white', ladder=False)


VIEWS_UTIL = {'overview': ((-20, -54, 40), (22, 0, 1), 32, (False,))}


# ================================================================ packing, godown and loading
def area_dispatch():
    ground(-7, -13, 53, 17, roads=((44.0, -11.0, 53.0, 15.0),))
    shed(-4.5, -10.5, 34.5, 14.5, 9, 'dsp', doors=tuple(('e', -8 + k * 3.6, 2.8, 3.6) for k in range(0, 6, 2)))
    with ctx(asset='PK-01', unit='PK-01'):
        conveyor((-2, -6, 1.0), (14.6, -6, 1.0), 1.2, flow='product')
        for k in range(8):
            box((-1 + k * 1.9, -6, 1.0), (0.9, 0.9, 0.7), 'carton', bevel=0.03)
        box((16, -6, 0), (2.4, 2.4, 2.2), 'machine', bevel=0.08)
        box((16, -7.21, 1.0), (1.6, 0.02, 0.8), 'glass', bevel=0)
        box((20, -6, 0), (1.2, 1.2, 1.0), 'machine2', bevel=0.05)
        cyl((20, -6, 1.0), (20, -6, 3.0), 0.12, 'steel', seg=10)
        beam((20, -6, 3.0), (22, -6, 2.6), 0.14, 'orange')
        for y in (-7.6, -4.4):
            box((22.5, y, 0), (1.6, 1.6, 0.15), 'wood', bevel=0.02)
            for z in range(3):
                for (dx, dy) in ((-0.4, -0.4), (0.4, -0.4), (-0.4, 0.4), (0.4, 0.4)):
                    box((22.5 + dx, y + dy, 0.15 + z * 0.62), (0.76, 0.76, 0.6), 'carton', bevel=0.02)
        stack_light((16, -7.4, 2.2), 'led_g')
    with ctx(unit='WHC-01', asset=None):
        for r in range(3):
            for k in range(6):
                x, y = 2 + k * 4.2, 2 + r * 3.6
                for (dx, dy) in ((-1.75, -0.75), (1.75, -0.75), (-1.75, 0.75), (1.75, 0.75)):
                    box((x + dx, y + dy, 0), (0.1, 0.1, 4.4), 'blue', bevel=0)
                for z in (0.15, 1.55, 2.95):
                    box((x, y, z), (3.6, 1.6, 0.08), 'orange', bevel=0)
                    for dx in (-1.0, 0.0, 1.0):
                        box((x + dx, y, z + 0.1), (0.9, 1.2, 1.0), 'carton', bevel=0.02)
        forklift((12, -1.4), 0.2)
    with ctx(asset='WHC-01', unit='WHC-01'):
        for (x, y) in ((-2, -9), (32, -9), (32, 13)):
            box((x, y, 0), (0.25, 0.25, 7.0), 'dark', bevel=0.01)
            camera((x, y, 7.2), (14, 4, 0), 0.6, reach=9, size=1.0)
    with ctx(asset='DSP-01', unit='DSP-01'):
        for k in range(6):
            y = -8 + k * 3.6
            box((35.2, y, 0), (1.4, 3.0, 1.2), 'concrete', bevel=0.03)
            box((35.9, y, 1.1), (0.2, 2.2, 0.1), 'dark', bevel=0)
            if k % 2 == 0:
                truck((41.0, y), PI, body='blue', load='white')
        box((35.2, 2.8, 1.2), (1.4, 21.0, 0.1), 'steel', bevel=0)


VIEWS_DISPATCH = {'overview': ((-14, -40, 32), (20, 2, 1), 32, (False, True))}


AREAS = {
    'cp': (area_cp, 'textiles-cp.glb', VIEWS_CP),
    'spin': (area_spin, 'textiles-spin.glb', VIEWS_SPIN),
    'dty': (area_dty, 'textiles-dty.glb', VIEWS_DTY),
    'cotton': (area_cotton, 'textiles-cotton.glb', VIEWS_COTTON),
    'iy': (area_iy, 'textiles-iy.glb', VIEWS_IY),
    'util': (area_util, 'textiles-util.glb', VIEWS_UTIL),
    'dispatch': (area_dispatch, 'textiles-dispatch.glb', VIEWS_DISPATCH),
}

if __name__ == '__main__':
    run(AREAS, 'textiles')
