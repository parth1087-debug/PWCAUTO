"""Sheet surface vision: the three 3D twin models (one GLB per line), built with Blender (bpy).

    python web/scripts/blender/sheet_vision.py --outdir web/public/models [--only al,crm,ccl] [--pack] [--renders DIR]

Lines and files (same layout, coordinates and asset ids as the old procedural twins in sheet-vision-twin.jsx; line
lengths shortened as before):
  al    sheet-vision-al.glb    Bharuch: aluminium cold mill 1 (payoff, 6-high stand, side trimmer, tension reel) and
                               tension levelling line 1 (payoff, entry bridle 2, degreaser, leveller, exit bridle,
                               surface inspection station, recoiler), vision server room and incomer
  crm   sheet-vision-crm.glb   Khopoli: pickling line, 5-stand tandem cold mill, emulsion system, inspection station,
                               tension reel, vision server room and incomer
  ccl   sheet-vision-ccl.glb   Ranjangaon: colour coating line 1 (entry accumulator, cleaning, primer coat and oven,
                               finish coater, four-zone finish oven with RTO, quench, colour gauge, inspection station,
                               exit accumulator, recoiler), vision server room and incomer

The strip is one swept band along the pass line, carrying the moving flow stripes. Each inspection station is a
portal with top and bottom camera banks under LED light bars; the see-through cones are the camera fields of view.
Cutaway opens the hall, the process tanks and oven zones (strip and heat inside) and the server room.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, ctx, beam, emit, g_sweep  # noqa: E402
from factory_kit import (PI, cover, inner, handrail, motor, pump_h, cabinet, stack_light, camera, shed,  # noqa: E402
                         ground, vtank, transformer, run, person)

W = 1.8   # strip width in the model


def strip(path, y0, mat, a=None, unit='line'):
    """Strip along a pass line [(x, z)] in the x-z plane at y = y0."""
    pts = [V((x, y0, z)) for (x, z) in path]
    with ctx(asset=a, unit=unit):
        emit(g_sweep(pts, 0.9, bend=0.35, hw=(W / 2, 0.02), uv_len=3.0), mat, flow='strip')


def roll(x, y0, z, r, mat='roll', ln=W + 0.4, spin=None, name=None, heat=None):
    if spin:
        with ctx(spin=spin, origin=(x, y0, z), name=name):
            lathe((x, y0 - ln / 2, z), [(0.0, 0), (r, 0.0), (r, ln), (0.0, ln)], mat, ax=(0, 1, 0), seg=24, heat=heat)
            cyl((x, y0 - ln / 2 - 0.4, z), (x, y0 + ln / 2 + 0.4, z), r * 0.45, 'steel', seg=12)
    else:
        lathe((x, y0 - ln / 2, z), [(0.0, 0), (r, 0.0), (r, ln), (0.0, ln)], mat, ax=(0, 1, 0), seg=24, heat=heat)
        cyl((x, y0 - ln / 2 - 0.4, z), (x, y0 + ln / 2 + 0.4, z), r * 0.45, 'steel', seg=12)


def reel(x, y0, z, r, coil='strip', side=1, name='reel'):
    """Coil on a mandrel, with the reel housing on one side and the drive on the other."""
    with ctx(spin='z:-0.6', origin=(x, y0, z), name=name):
        lathe((x, y0 - W / 2, z), [(0.0, 0), (0.32, 0.0), (r, 0.02), (r, W - 0.02), (0.32, W), (0.0, W)], coil, ax=(0, 1, 0), seg=40)
        for k in range(3):
            lathe((x, y0 - W / 2 + 0.3 + k * 0.6, z), [(r + 0.01, 0), (r + 0.01, 0.06)], 'steel', ax=(0, 1, 0), seg=40)
    box((x, y0 - side * (W / 2 + 0.5), 0), (1.8, 0.7, z + 0.6), 'machine2', bevel=0.06)
    box((x, y0 + side * (W / 2 + 0.6), 0), (2.4, 0.9, z + 0.5), 'blue', bevel=0.06)
    motor((x, y0 + side * (W / 2 + 1.1), z), (0, side, 0), 1.4, 0.55, 'blue')
    box((x, y0, 0), (3.2, W + 3.2, 0.3), 'concrete', bevel=0.03)
    # coil car below
    box((x, y0, 0.3), (1.6, 1.4, 0.5), 'yellow', bevel=0.05)


def stand(x, y0, z, h=6.0, six=False, rate=3.0, name='stand'):
    """4-high or 6-high mill stand: housing posts with the roll window, crossheads, HGC, main drive and spindle."""
    for s in (-1, 1):
        for dx in (-0.8, 0.8):
            box((x + dx, y0 + s * (W / 2 + 0.7), 0), (0.6, 0.9, z + h * 0.62), 'blue', bevel=0.05)
    box((x, y0, z + h * 0.62 - 0.9), (2.2, W + 2.3, 0.9), 'blue', bevel=0.06)
    box((x, y0, 0), (2.4, W + 2.5, 0.6), 'blue', bevel=0.06)
    box((x, y0, -0.1), (3.0, W + 3.4, 0.12), 'concrete', bevel=0.02)
    lathe((x, y0, z + h * 0.62), [(0.0, 0), (0.55, 0), (0.55, 0.9), (0.4, 1.0), (0.0, 1.0)], 'dark', seg=20)
    motor((x, y0 + W / 2 + 3.6, z), (0, 1, 0), 2.2, 0.75, 'blue')
    box((x, y0 + W / 2 + 4.7, 0), (2.2, 2.6, z - 0.7), 'concrete', bevel=0.03)
    cyl((x, y0 + W / 2 + 1.1, z), (x, y0 + W / 2 + 3.6, z), 0.2, 'dark', seg=12)
    box((x, y0 + W / 2 + 2.3, z - 0.4), (0.8, 0.6, 0.8), 'gearbox', bevel=0.04)
    wr, ir, br = 0.32, 0.42, 0.75
    roll(x, y0, z + wr + 0.02, wr, 'roll', spin=f'z:{-rate}', name=f'{name}.wt')
    roll(x, y0, z - wr - 0.02, wr, 'roll', spin=f'z:{rate}', name=f'{name}.wb')
    o = 2 * wr + 0.02
    if six:
        roll(x, y0, z + o + ir, ir, 'steel')
        roll(x, y0, z - o - ir, ir, 'steel')
        o += 2 * ir
    roll(x, y0, z + o + br, br, 'dark')
    roll(x, y0, z - o - br, br, 'dark')


def sis(x, y0, z, sisA, top, bot, unit='vision', n=4):
    """Surface inspection station: portal, light bars, top and bottom camera banks, cabinet."""
    yy = W / 2 + 1.0
    with ctx(asset=sisA, unit=unit):
        for s in (-yy, yy):
            for dx in (-1.2, 1.2):
                box((x + dx, y0 + s, 0), (0.25, 0.25, z + 3.2), 'struct', bevel=0.02)
            box((x, y0 + s, z + 3.2), (2.65, 0.25, 0.25), 'struct', bevel=0.01)
        for dx in (-1.2, 1.2):
            box((x + dx, y0, z + 3.2), (0.25, 2 * yy + 0.25, 0.25), 'struct', bevel=0.01)
        box((x - 1.2, y0, z - 1.75), (0.3, 2 * yy + 0.25, 0.3), 'struct', bevel=0.01)
        box((x + 0.8, y0, z + 1.5), (0.25, W + 0.6, 0.22), 'lightbar', bevel=0.02)
        box((x + 0.8, y0, z - 1.3), (0.25, W + 0.6, 0.22), 'lightbar', bevel=0.02)
        for dy in (-yy, yy):
            beam((x + 0.8, y0 + dy, z + 1.6), (x + 1.2, y0 + dy, z + 3.2), 0.08, 'struct')
        cabinet((x, y0 - yy - 1.4, 0), (1.4, 0.7, 2.0), face=(0, -1))
        stack_light((x + 0.5, y0 - yy - 1.4, 2.0), 'led_g')
        roll(x - 2.0, y0, z - 0.25, 0.22, 'roll')
        roll(x + 2.0, y0, z - 0.25, 0.22, 'roll')
    for k in range(n):
        yk = y0 - W / 2 + W * (k + 0.5) / n
        with ctx(asset=top, unit=unit):
            camera((x - 0.8, yk, z + 2.6), (x - 0.2, yk, z), 0.42, size=0.7, mount=False)
            box((x - 0.8, yk, z + 2.75), (0.12, 0.12, 0.45), 'dark', bevel=0)
        with ctx(asset=bot, unit=unit):
            camera((x - 0.8, yk, z - 1.5), (x - 0.2, yk, z - 0.02), 0.42, size=0.7, mount=False, cone=k % 2 == 0)
            box((x - 0.8, yk, z - 1.75), (0.12, 0.12, 0.2), 'dark', bevel=0)


def services(at, gpu, inc, unit='svc'):
    """Vision server room (opens in cutaway) with racks and precision cooling, and the incomer transformer."""
    x, y = at
    with ctx(unit=unit, asset=gpu):
        box((x, y, 0), (9, 7, 0.1), 'floor', bevel=0)
        for (c, s, n) in (((x, y - 3.5), (9, 0.25), (0, -1, 0)), ((x, y + 3.5), (9, 0.25), (0, 1, 0)),
                          ((x - 4.5, y), (0.25, 7), (-1, 0, 0)), ((x + 4.5, y), (0.25, 7), (1, 0, 0))):
            with cover(n):
                box((c[0], c[1], 0), s + (3.6,), 'wall', bevel=0.03)
        with cover():
            box((x, y, 3.6), (9.4, 7.4, 0.3), 'roof', bevel=0.03)
        for k in range(4):
            box((x - 3 + k * 1.6, y + 1.4, 0.1), (0.8, 1.1, 2.2), 'dark', bevel=0.03)
            for j in range(6):
                box((x - 3 + k * 1.6, y + 0.84, 0.4 + j * 0.3), (0.6, 0.02, 0.05), 'led_g' if (j + k) % 3 else 'steel', bevel=0)
        box((x + 2.6, y - 1.8, 0.1), (2.4, 1.2, 1.8), 'chiller', bevel=0.05)
        box((x - 1.5, y - 1.8, 0.1), (2.0, 0.8, 0.75), 'white', bevel=0.03)
        box((x - 1.5, y - 1.9, 0.85), (0.9, 0.05, 0.55), 'screen', bevel=0)
    transformer((x + 10, y), inc, unit + 'i', s=1.2)


def fibre(path, unit='vision'):
    with ctx(unit=unit, asset=None):
        pipe(path, 0.05, 'blue', seg=6, bend=0.6)


def tank_line(x, y0, ln, h, mat, a, unit, heat=None, cut=True):
    """Process tank the strip runs through (cleaning, rinse, quench): cover opens to the strip inside."""
    with ctx(asset=a, unit=unit, heat=heat):
        box((x, y0, 0), (ln, W + 2.4, 0.9), mat, bevel=0.05)
        box((x, y0 + W / 2 + 1.1, 0.9), (ln, 0.2, h - 0.9), mat, bevel=0.03)
        with (cover((0, -1, 0)) if cut else ctx()):
            box((x, y0 - W / 2 - 1.1, 0.9), (ln, 0.2, h - 0.9), mat, bevel=0.03)
        with (cover() if cut else ctx()):
            box((x, y0, h), (ln + 0.1, W + 2.6, 0.25), mat, bevel=0.04)
            cyl((x - ln * 0.3, y0, h + 0.25), (x - ln * 0.3, y0, h + 1.4), 0.2, 'steel', seg=10)
        box((x + ln / 2, y0, 0.9), (0.2, W + 2.2, h - 0.9), mat, bevel=0.02)
        box((x - ln / 2, y0, 0.9), (0.2, W + 2.2, h - 0.9), mat, bevel=0.02)


# ================================================================ Aluminium (Bharuch)
AL_MY, AL_TY, AL_Z = 12.0, -10.0, 2.0
AL_MILL = [(-44, 2.4), (-34, 2.0), (-12, 2.0), (-2, 2.4)]
AL_TLL = [(-46, 2.4), (-36, 2.0), (-32, 0.65), (-30, 3.15), (-28, 0.65), (-26, 2.0), (-18, 2.0), (-14, 2.0), (-8, 2.0), (4, 2.0), (26, 2.0), (34, 2.4)]


def area_al():
    ground(-58, -26, 60, 28)
    shed(-54.5, -22.5, 56.5, 24.5, 14, 'hall', doors=(('w', 0, 6, 6), ('e', 0, 6, 6)), crane=True)
    # cold mill 1
    with ctx(asset='ALCM-01', unit='mill'):
        reel(-44, AL_MY, 2.4, 1.6, name='ALCM.payoff')
        stand(-24, AL_MY, 2.0, h=8, six=True, name='ALCM.stand')
        box((-24, AL_MY, 4.6), (4, W + 1.4, 1.2), 'machine2', bevel=0.06)
        cyl((-24, AL_MY, 5.8), (-24, AL_MY, 13.0), 0.5, 'alu', seg=18)
        vtank(-24, AL_MY - 8, 1.4, 3.0, 'white', ladder=False)
        pump_h((-21.4, AL_MY - 8, 0), 0, 0.7)
        reel(-2, AL_MY, 2.4, 1.2, side=-1, name='ALCM.tension')
        cabinet((-30, AL_MY - 4, 0), (2.4, 0.7, 2.2), face=(0, -1))
    strip(AL_MILL, AL_MY, 'strip', 'ALCM-01', 'mill')
    with ctx(asset='ALTR-01', unit='trim'):
        for s in (-1, 1):
            box((-12, AL_MY + s * (W / 2 + 0.5), 0), (1.6, 0.7, 2.6), 'green', bevel=0.05)
            with ctx(spin='z:4', origin=(-12, AL_MY + s * (W / 2 + 0.1), 1.5), name=f'ALTR.knife{s}'):
                lathe((-12, AL_MY + s * (W / 2 - 0.1), 1.5), [(0.0, 0), (0.55, 0), (0.55, 0.12), (0.0, 0.12)], 'chrome', ax=(0, 1, 0), seg=28)
        pipe([(-12, AL_MY + W / 2, 2.0), (-10.5, AL_MY + W / 2 + 2, 1.2), (-9, AL_MY + W / 2 + 3, 0.8)], 0.1, 'strip', seg=6, bend=0.5)
        box((-9, AL_MY + W / 2 + 3.6, 0), (1.6, 1.4, 1.2), 'green', bevel=0.05)
    # tension levelling line
    with ctx(asset='ALTL-01', unit='tll'):
        reel(-46, AL_TY, 2.4, 1.4, name='ALTL.payoff')
    with ctx(asset='ALBR-02', unit='bridle'):
        box((-30, AL_TY, 0), (8, W + 2, 0.8), 'blue', bevel=0.05)
        for s in (-1, 1):
            box((-30, AL_TY + s * (W / 2 + 0.6), 0.8), (7, 0.6, 2.8), 'blue', bevel=0.05)
        for i, (x, z) in enumerate(((-32, 1.2), (-30, 2.6), (-28, 1.2))):
            roll(x, AL_TY, z + (0.55 if i % 2 else -0.55), 0.55, 'rubber', spin=f'z:{1.5 if i % 2 else -1.5}', name=f'ALBR.r{i}')
            motor((x, AL_TY - W / 2 - 1.0, 1.2 if i % 2 == 0 else 2.6), (0, -1, 0), 1.2, 0.42, 'blue')
    with ctx(asset='ALTL-01', unit='level'):
        tank_line(-20, AL_TY, 8, 3.2, 'chiller', 'ALTL-01', 'level')
        vtank(-20, AL_TY + 6, 1.2, 2.6, 'white', ladder=False)
        box((-8, AL_TY, 0), (6, W + 2.2, 1.0), 'green', bevel=0.05)
        for s in (-1, 1):
            box((-8, AL_TY + s * (W / 2 + 0.7), 1.0), (6, 0.7, 3.4), 'green', bevel=0.05)
        box((-8, AL_TY, 3.6), (6, W + 2.2, 0.8), 'green', bevel=0.06)
        for k in range(7):
            roll(-10.4 + k * 0.8, AL_TY, 2 + (0.25 if k % 2 else -0.25), 0.22, 'roll', ln=W + 0.2)
        box((4, AL_TY, 0), (4, W + 2, 1.2), 'blue', bevel=0.05)
        for dx in (-1.0, 1.0):
            roll(4 + dx, AL_TY, 1.75, 0.5, 'rubber')
        stack_light((-5, AL_TY - W / 2 - 1.2, 4.4), 'led_g')
    sis(16, AL_TY, 2.0, 'ALSIS-01', 'ALCAM-T', 'ALCAM-B')
    with ctx(asset='ALTL-01', unit='exit'):
        reel(34, AL_TY, 2.4, 1.3, side=-1, name='ALTL.recoil')
    strip(AL_TLL, AL_TY, 'strip', 'ALTL-01', 'tll')
    services((30, 14), 'AL-GPU', 'AL-INC')
    fibre([(30, 10.4, 3.4), (24, 10.4, 5.0), (24, -4, 5.0), (16, -4, 5.0), (16, AL_TY - W / 2 - 1.4, 5.0), (16, AL_TY - W / 2 - 1.4, 2.0)])
    with ctx(unit='hall', asset=None):
        person(-26, AL_MY - 4.6, 'orange', 0.3)
        person(14, AL_TY - 4.0, 'orange', -0.4)


VIEWS_AL = {'overview': ((-40, -90, 70), (6, 1, 2), 32, (False, True)), 'sis': ((6, -20, 7), (16, -10, 2), 34, (True,))}


# ================================================================ Tandem cold mill (Khopoli)
CR_Y, CR_Z = 0.0, 2.2
STX = [-18, -10, -2, 6, 14]
CR_PATH = [(-74, 2.6), (-66, 2.2), (-34, 2.2), (-28, 2.2), (32, 2.2), (40, 2.6)]


def area_crm():
    ground(-84, -20, 56, 22)
    shed(-80.5, -16.5, 52.5, 18.5, 15, 'hall', doors=(('w', 0, 6, 6),), crane=True)
    with ctx(unit='pickle', asset=None):
        reel(-74, CR_Y, 2.6, 1.7, coil='scrap', name='CR.payoff')
        box((-68, CR_Y, 0), (2, W + 2, 2.2), 'dark', bevel=0.05)
        for k in range(4):
            tank_line(-60 + k * 7, CR_Y, 6.4, 2.6, 'brick' if k < 3 else 'chiller', None, 'pickle', heat='acid' if k < 3 else None)
        for x in (-56, -46):
            vtank(x, CR_Y + 7, 1.4, 4.0, 'brick', ladder=False)
        box((-31, CR_Y, 0), (4, W + 2, 3), 'machine2', bevel=0.06)
    strip(CR_PATH[:3], CR_Y, 'scrap', None, 'pickle')
    strip(CR_PATH[2:], CR_Y, 'strip', None, 'line')
    for i, x in enumerate(STX):
        with ctx(asset=f'CRM-S{i + 1}', unit=f's{i + 1}'):
            stand(x, CR_Y, CR_Z, h=7.5, rate=2 + i * 0.8, name=f'CRM.s{i + 1}')
    with ctx(asset='CREM-01', unit='emul'):
        for x in (-12, -4, 4):
            vtank(x, CR_Y - 10, 1.8, 3.2, 'paving', ladder=False, heat='emul')
        for x in (-14, -8, -2):
            pump_h((x, CR_Y - 6.5, 0), 0, 0.7)
        pipe([(-16, CR_Y - 5.6, 1.2), (-16, CR_Y - 3.4, 6.6), (16, CR_Y - 3.4, 6.6)], 0.16, 'paving', seg=12, bend=0.6, flow='emul')
        for x in STX:
            pipe([(x, CR_Y - 3.4, 6.6), (x, CR_Y - 1.0, 5.2), (x - 0.6, CR_Y - 1.0, 3.2)], 0.08, 'paving', seg=8, bend=0.4)
        for x in (-16, -6, 4, 16):
            box((x, CR_Y - 3.4, 0), (0.25, 0.25, 6.45), 'struct', bevel=0.01)
    sis(22, CR_Y, CR_Z, 'CRSIS-01', 'CRCAM-T', 'CRCAM-B')
    with ctx(asset='CRM-EX', unit='exit'):
        box((29, CR_Y, 0), (1.6, W + 2, 2.6), 'dark', bevel=0.05)
        reel(40, CR_Y, 2.6, 1.5, side=-1, name='CR.tension')
    services((26, 12), 'CR-GPU', 'CR-INC')
    fibre([(26, 8.4, 3.4), (22, 8.4, 5.4), (22, CR_Y - W / 2 - 2.4, 5.4), (22, CR_Y - W / 2 - 2.4, 2.0)])
    with ctx(unit='hall', asset=None):
        person(-8, CR_Y - 4.0, 'orange')


VIEWS_CRM = {'overview': ((-60, -100, 80), (-12, 0, 2), 32, (False, True)), 'stands': ((-26, -22, 12), (-2, 0, 3), 32, (True,))}


# ================================================================ Colour coating line 1 (Ranjangaon)
CC_Y = 0.0
CC_PATH = [(-66, 2.6), (-58, 2.0), (-54, 2.0), (-54, 8.0), (-50, 8.0), (-50, 2.0), (-24, 2.0), (-20, 2.4), (-16, 2.4), (-2, 2.4), (2, 2.4),
           (36, 2.4), (42, 2.0), (64, 2.0), (64, 8.0), (68, 8.0), (68, 2.0), (74, 2.6)]


def accumulator(x0, x1, y0, h, a, unit):
    with ctx(asset=a, unit=unit):
        for x in (x0, x1):
            for s in (-1, 1):
                box((x, y0 + s * (W / 2 + 0.6), 0), (0.4, 0.4, h), 'struct', bevel=0.02)
        for s in (-1, 1):
            box(((x0 + x1) / 2, y0 + s * (W / 2 + 0.6), h), (x1 - x0 + 0.4, 0.4, 0.4), 'struct', bevel=0.02)
        roll(x0 + 0.0, y0, h - 0.6, 0.35, 'roll')
        roll(x1 - 0.0, y0, h - 0.6, 0.35, 'roll')
        handrail((x0, y0 - W / 2 - 0.8), (x1, y0 - W / 2 - 0.8), h + 0.2)


def area_ccl():
    ground(-76, -18, 84, 22)
    shed(-72.5, -14.5, 80.5, 18.5, 13, 'hall', doors=(('w', 0, 6, 6),))
    with ctx(unit='entry', asset=None):
        reel(-66, CC_Y, 2.6, 1.5, name='CC.payoff')
        accumulator(-55, -49, CC_Y, 9.0, None, 'entry')
    strip(CC_PATH[:7], CC_Y, 'strip', None, 'line')
    for i, k in enumerate(('alk', 'alk', 'rin', 'rin', 'chem')):
        tank_line(-44 + i * 4.4, CC_Y, 4.0, 3.0, {'alk': 'green', 'rin': 'chiller', 'chem': 'orange'}[k], 'CCCL-01', 'clean')
    with ctx(asset='CCCL-01', unit='clean'):
        vtank(-40, CC_Y + 6.5, 1.3, 3.0, 'green', ladder=False)
        vtank(-34, CC_Y + 6.5, 1.3, 3.0, 'white', ladder=False)
    with ctx(unit='prime', asset=None):
        box((-20, CC_Y, 0), (3, W + 2, 1.6), 'dark', bevel=0.05)
        roll(-20, CC_Y, 2.0, 0.35, 'rubber')
        with ctx(heat='primer'):
            with cover((0, -1, 0)):
                box((-9, CC_Y, 0.8), (14, W + 2.6, 3.6), 'paving', bevel=0.06)
        with inner():
            box((-9, CC_Y, 0.8), (14, W + 2.0, 0.1), 'brick', bevel=0)
        for dx in (-6.5, 6.5):
            box((-9 + dx, CC_Y, 0), (0.6, W + 2.0, 0.8), 'struct', bevel=0.02)
    strip([(-16, 2.4), (-2, 2.4)], CC_Y, 'machine2', None, 'line')
    with ctx(asset='CCFC-01', unit='coat'):
        box((0, CC_Y, 0), (3.4, W + 2.4, 1.3), 'green', bevel=0.05)
        for s in (-1, 1):
            box((0, CC_Y + s * (W / 2 + 0.7), 1.3), (3.4, 0.6, 2.7), 'green', bevel=0.05)
        roll(-0.8, CC_Y, 2.4 + 0.44, 0.42, 'rubber', spin='z:-2', name='CC.pickup')
        roll(0.4, CC_Y, 2.4 + 0.44, 0.42, 'paint', spin='z:2', name='CC.applicator')
        roll(0.4, CC_Y, 1.3 + 0.4, 0.38, 'steel')
        box((0, CC_Y + W / 2 + 2.2, 0), (1.6, 1.6, 0.2), 'dark', bevel=0.02)
        lathe((0, CC_Y + W / 2 + 2.2, 0.2), [(0.0, 0), (0.45, 0), (0.45, 0.9), (0.0, 0.9)], 'paint', seg=20)
        pump_h((1.4, CC_Y + W / 2 + 2.2, 0), 0, 0.5)
    strip(CC_PATH[10:13], CC_Y, 'paint', None, 'line')
    with ctx(asset='CCOV-02', unit='oven'):
        for k in range(4):
            xc = 6 + k * 7.6 + 3.8
            with ctx(heat=f'z{k + 1}'):
                with cover((0, -1, 0)):
                    box((xc, CC_Y - W / 2 - 1.4, 0.8), (7.4, 0.3, 3.6), 'paving', bevel=0.04)
                with cover():
                    box((xc, CC_Y, 4.4), (7.6, W + 3.2, 0.3), 'paving', bevel=0.04)
                box((xc, CC_Y + W / 2 + 1.4, 0.8), (7.4, 0.3, 3.6), 'paving', bevel=0.04)
                box((xc, CC_Y, 0.8), (7.4, W + 3.0, 0.3), 'paving', bevel=0.04)
                with inner():
                    box((xc, CC_Y, 1.1), (7.0, W + 2.4, 0.05), 'brick', bevel=0)
                    for j in range(3):
                        cyl((xc - 2.6 + j * 2.6, CC_Y - W / 2 - 0.8, 3.9), (xc - 2.6 + j * 2.6, CC_Y + W / 2 + 0.8, 3.9), 0.18, 'orange', seg=10)
            for dx in (-3.2, 3.2):
                box((xc + dx, CC_Y, 0), (0.4, W + 3.0, 0.8), 'struct', bevel=0.02)
            box((xc, CC_Y - W / 2 - 1.8, 2.4), (0.6, 0.4, 0.6), 'red', bevel=0.03)
        for x in (10, 26):
            cyl((x, CC_Y + 1.4, 4.7), (x, CC_Y + 1.4, 12.0), 0.5, 'alu', seg=18)
        box((20, CC_Y + 7, 0), (6, 3, 3.4), 'machine2', bevel=0.08)
        cyl((22, CC_Y + 7, 3.4), (22, CC_Y + 7, 12.0), 0.45, 'alu', seg=18)
        pipe([(26, CC_Y + 1.4, 9.0), (26, CC_Y + 5.5, 9.0), (21, CC_Y + 5.5, 9.0), (20, CC_Y + 7, 3.4)], 0.35, 'alu', seg=14, bend=0.8)
    with ctx(unit='cool', asset=None):
        tank_line(39, CC_Y, 3.0, 2.4, 'chiller', None, 'cool')
    with ctx(asset='CCSP-01', unit='colour'):
        for s in (-1, 1):
            box((44.6, CC_Y + s * (W / 2 + 1.0), 0), (0.3, 0.3, 4.4), 'orange', bevel=0.02)
        box((44.6, CC_Y, 4.4), (0.4, W + 2.3, 0.3), 'orange', bevel=0.02)
        box((44.6, CC_Y, 3.2), (0.8, 0.8, 0.9), 'dark', bevel=0.05)
        cyl((44.6, CC_Y, 3.2), (44.6, CC_Y, 2.8), 0.15, 'glass', seg=12)
    sis(52, CC_Y, 2.0, 'CCSIS-01', 'CCCAM-T', 'CCCAM-B', n=3)
    strip(CC_PATH[12:], CC_Y, 'paint', None, 'line')
    accumulator(63, 69, CC_Y, 9.0, 'CCEX-01', 'exit')
    with ctx(asset='CCEX-01', unit='exit'):
        reel(74, CC_Y, 2.6, 1.4, coil='paint', side=-1, name='CC.recoil')
    services((52, 11), 'CC-GPU', 'CC-INC')
    fibre([(52, 7.4, 3.4), (49, 7.4, 5.2), (49, CC_Y - W / 2 - 2.4, 5.2), (52, CC_Y - W / 2 - 2.4, 2.0)])
    with ctx(unit='hall', asset=None):
        person(-2, CC_Y - 3.6, 'orange')


VIEWS_CCL = {'overview': ((-60, -110, 80), (6, 2, 2), 32, (False, True)), 'oven': ((4, -18, 9), (20, 0, 2), 34, (True,))}


AREAS = {
    'al': (area_al, 'sheet-vision-al.glb', VIEWS_AL),
    'crm': (area_crm, 'sheet-vision-crm.glb', VIEWS_CRM),
    'ccl': (area_ccl, 'sheet-vision-ccl.glb', VIEWS_CCL),
}

if __name__ == '__main__':
    run(AREAS, 'sheet')
