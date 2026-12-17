"""Navya Tyres, Chennai plant: the five 3D twin models (one GLB per area), built with Blender (bpy).

    python web/scripts/blender/tyre.py --outdir web/public/models [--only cure,mix] [--pack] [--renders DIR]

Areas and files (same layout, coordinates and asset ids as the old procedural twins in tyre-twin.jsx):
  cure    tyre-cure.glb     press row 6: five dual-cavity curing presses CP-112..CP-116 with the steam, nitrogen and
                            water headers, the green tyre supply belt and the cured tyre belt
  mix     tyre-mix.glb      mixing hall: Banbury mixers MX-01 and MX-02 on their three-floor structures, sheeters,
                            batch-off festoon coolers and the carbon black silos
  build   tyre-build.glb    components and building: triplex extruder EX-01 and tread line, steel cord calender CAL-01,
                            building machine TBM-07 and the green tyre camera VIS-GT-01
  finish  tyre-finish.glb   final finish line 1: uniformity machine UF-03 and the sidewall camera VIS-SW-01
  util    tyre-util.glb     utilities: boiler, PSA nitrogen, compressor, chiller and tower, transformer, switchgear, DG, solar

Cutaway: hall cladding and roofs open; the press moulds open to the tyre and bladder at the platen temperature, the
mixer chambers to the rotors, the extruder barrels to the screws, the uniformity machine and camera booths to the tyre.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, ctx, xf, beam  # noqa: E402
from factory_kit import (PI, cover, inner, handrail, motor, pump_h, cabinet, stack_light, camera, conveyor, shed,  # noqa: E402
                         ground, boiler, vtank, chiller, ct_cells, compressor, transformer, switchgear, dg_set, psa,
                         solar_roof, room, forklift, run, emit_box_along)


def tyre(at, ax=(0, 0, 1), r0=0.26, w=0.11, mat='rubber', seg=28, **kw):
    """Tyre at its centre: bead radius r0, section half-width w, axis ax."""
    a = V(ax).normalized()
    o = V(at)
    prof = [(r0, -w), (r0 + 0.07, -w - 0.015), (r0 + 0.19, -w * 0.95), (r0 + 0.23, -w * 0.55), (r0 + 0.235, 0.0),
            (r0 + 0.23, w * 0.55), (r0 + 0.19, w * 0.95), (r0 + 0.07, w + 0.015), (r0, w)]
    lathe(o, prof, mat, ax=a, seg=seg, **kw)
    lathe(o, [(r0 + 0.002, w), (r0 + 0.002, -w)], mat, ax=a, seg=seg, **kw)


def pipe_rack_posts(xs, y, z, w=0.6):
    for x in xs:
        box((x, y, 0), (0.25, 0.25, z), 'struct', bevel=0.01)
        box((x, y, z), (0.25, w + 1.0, 0.2), 'struct', bevel=0.01)


# ================================================================ press row 6
PRESSES = [('CP-112', -10.0), ('CP-113', -5.0), ('CP-114', 0.0), ('CP-115', 5.0), ('CP-116', 10.0)]
REAL = ('CP-114', 'CP-115')


def press(name, x, k):
    a = name if name in REAL else None
    u = name if name in REAL else 'row'
    with ctx(asset=a, unit=u):
        # base, side frames, crosshead and the hydraulic cylinders
        box((x, 0, 0), (4.4, 2.9, 0.25), 'concrete', bevel=0.03)
        box((x, 0, 0.25), (4.2, 2.6, 0.55), 'press', bevel=0.06)
        for dx in (-1.95, 1.95):
            box((x + dx, 0.85, 0.8), (0.4, 0.7, 3.4), 'press', bevel=0.05)
            box((x + dx, 0.85, 1.6), (0.46, 0.76, 0.12), 'dark', bevel=0.01)
        box((x, 0.85, 4.2), (4.4, 0.8, 0.55), 'press', bevel=0.06)
        for dx in (-1.0, 1.0):
            cyl((x + dx, 0.85, 4.75), (x + dx, 0.85, 5.45), 0.22, 'chrome', seg=16)
            lathe((x + dx, 0.85, 4.75), [(0.3, 0), (0.3, 0.5), (0.26, 0.56), (0.0, 0.58)], 'blue', seg=18)
        # bottom platens and moulds (the press is closed and curing)
        for dx in (-1.0, 1.0):
            cx = x + dx
            with ctx(heat='platen'):
                lathe((cx, 0, 0.8), [(0.0, 0), (0.86, 0), (0.86, 0.32), (0.0, 0.32)], 'steel', seg=32)
                # lower mould half (always visible) and upper mould dome (cover, opens in cutaway)
                lathe((cx, 0, 1.12), [(0.0, 0), (0.8, 0), (0.8, 0.28), (0.66, 0.3)], 'steel', seg=32)
                with cover((0, -1, 0)):
                    lathe((cx, 0, 1.12), [(0.8, 0.3), (0.82, 0.62), (0.7, 0.8), (0.3, 0.86), (0.0, 0.88)], 'steel', seg=32, cap1=False)
                    for th in range(4):
                        t = th * PI / 2 + PI / 4
                        box((cx + 0.78 * math.cos(t), 0.78 * math.sin(t), 1.5), (0.12, 0.12, 0.36), 'dark', bevel=0.01)
            # upper platen, beam and links to the crosshead (closed position)
            with ctx(heat='platen'):
                lathe((cx, 0, 2.0), [(0.0, 0), (0.86, 0), (0.86, 0.3), (0.3, 0.42), (0.0, 0.42)], 'steel', seg=32)
            beam((cx, 0.0, 2.42), (cx, 0.85, 4.2), 0.18, 'steel')
            # in the mould: tyre on the bladder at the platen temperature
            with inner():
                tyre((cx, 0, 1.55), mat='rubber', heat='tyre')
                lathe((cx, 0, 1.3), [(0.0, 0), (0.26, 0.02), (0.36, 0.2), (0.36, 0.3), (0.26, 0.48), (0.0, 0.5)], 'orange', seg=20, heat='bladder')
        box((x, -0.05, 2.38), (4.0, 0.7, 0.32), 'press', bevel=0.05)
        # loader stand with a green tyre waiting on each chuck
        box((x, -2.0, 0), (3.8, 0.9, 0.2), 'dark', bevel=0.02)
        for dx in (-1.6, 1.6):
            box((x + dx, -2.0, 0.2), (0.25, 0.25, 2.6), 'machine', bevel=0.02)
        box((x, -2.0, 2.6), (3.6, 0.35, 0.3), 'machine', bevel=0.03)
        for dx in (-1.0, 1.0):
            cyl((x + dx, -2.0, 2.6), (x + dx, -2.0, 2.2), 0.05, 'chrome', seg=8)
            tyre((x + dx, -2.0, 1.95), mat='green_t')
        # PLC and valve panel with the stack light
        cabinet((x + 2.45, 0.6, 0), (0.55, 0.6, 1.8), face=(1, 0))
        stack_light((x + 2.45, 0.6, 1.8), 'led_g' if name != 'CP-114' else 'led_a')
        # steam and nitrogen drops from the headers
        pipe([(x - 0.4, 2.2, 5.2), (x - 0.4, 1.5, 4.9), (x - 0.4, 1.5, 1.0), (x - 0.4, 0.9, 1.0)], 0.07, 'pipe_s', seg=10, bend=0.25)
        pipe([(x + 0.4, 2.6, 5.2), (x + 0.4, 1.6, 4.8), (x + 0.4, 1.6, 1.25), (x + 0.4, 0.9, 1.25)], 0.05, 'pipe_n', seg=8, bend=0.2)
        cyl((x - 0.4, 1.5, 3.0), (x - 0.4, 1.75, 3.0), 0.1, 'red', seg=10)


def area_cure():
    ground(-18, -9, 18, 9)
    shed(-14.5, -6.5, 14.5, 6.5, 9, 'row', doors=(('w', 0, 4, 4.5), ('e', 0, 4, 4.5)))
    for name, x in PRESSES:
        press(name, x, 0)
    with ctx(unit='row', asset=None):
        # headers along the back of the row on brackets
        pipe_rack_posts([-12.5, -7.5, -2.5, 2.5, 7.5, 12.5], 2.6, 5.0, 1.0)
        pipe([(-13.6, 2.2, 5.2), (13.6, 2.2, 5.2)], 0.14, 'pipe_s', seg=14, flow='steam')
        pipe([(-13.6, 2.6, 5.2), (13.6, 2.6, 5.2)], 0.1, 'pipe_n', seg=12, flow='gas')
        pipe([(-13.6, 3.0, 5.2), (13.6, 3.0, 5.2)], 0.1, 'pipe_w', seg=12, flow='water')
        # cured tyre take-away (behind) and green tyre supply (in front)
        conveyor((-13.4, 3.9, 0.9), (13.4, 3.9, 0.9), 0.9)
        conveyor((-13.4, -3.8, 0.9), (13.4, -3.8, 0.9), 0.9)
        for k in range(9):
            tyre((-12 + k * 3.0, 3.9, 1.05), mat='rubber')
        for k in range(7):
            tyre((-11 + k * 3.6, -3.8, 1.05), mat='green_t')
        # condensate return and the operator walkway markings
        pipe([(-13.6, 3.0, 0.3), (13.6, 3.0, 0.3)], 0.07, 'pipe_w', seg=8)
        box((0, -5.3, 0.06), (28, 1.6, 0.01), 'floor2', bevel=0)


VIEWS_CURE = {
    'overview': ((-22, -30, 20), (0, 0, 1.5), 30, (False, True)),
    'press': ((-3, -9, 5), (0.5, 0, 1.8), 32, (True,)),
}


# ================================================================ mixing hall
MX = [('MX-01', -6.0), ('MX-02', 6.0)]


def banbury(a, x):
    with ctx(asset=a, unit=a):
        # three-floor structure with grating floors and handrails
        for dx in (-2.2, 2.2):
            for dy in (-2.2, 2.2):
                box((x + dx, dy, 0), (0.3, 0.3, 9.2), 'struct', bevel=0.02)
        for z in (3.0, 6.0, 9.0):
            box((x, 0, z - 0.15), (4.8, 4.8, 0.15), 'steel', bevel=0)
            for dy in (-2.2, 2.2):
                box((x, dy, z - 0.45), (4.7, 0.2, 0.3), 'struct', bevel=0)
            handrail((x - 2.3, -2.3), (x + 2.3, -2.3), z)
            handrail((x - 2.3, 2.3), (x + 2.3, 2.3), z)
        beam((x + 2.6, -2.3, 0), (x + 2.6, 0.5, 3.0), 0.12, 'yellow')
        # mixer body: chamber with jacket, drop door, hopper and ram
        with ctx(heat='chamber'):
            box((x, 0, 3.0), (2.8, 2.4, 0.3), 'press', bevel=0.04)
            with cover((0, -1, 0)):
                box((x, -0.6, 3.3), (2.6, 1.2, 1.9), 'blue', bevel=0.08)
            box((x, 0.6, 3.3), (2.6, 1.2, 1.9), 'blue', bevel=0.08)
            box((x, 0, 2.1), (1.6, 1.4, 0.9), 'steel', bevel=0.05)
        with inner():
            for dx in (-0.55, 0.55):
                with ctx(spin='y:1.2' if dx < 0 else 'y:-1.2', origin=(x + dx, 0, 4.25), name=f'{a}.rotor{dx > 0}', heat='rotor'):
                    cyl((x + dx, -1.15, 4.25), (x + dx, 1.15, 4.25), 0.18, 'chrome', seg=14)
                    for k in range(2):
                        th = k * PI
                        for s in range(5):
                            t = s / 4
                            y0 = -0.9 + t * 1.8
                            ang = th + t * 1.2
                            box((x + dx + 0.3 * math.cos(ang), y0, 4.25 + 0.3 * math.sin(ang) - 0.1), (0.2, 0.36, 0.2), 'chrome', bevel=0.04)
            box((x, 0, 3.55), (1.9, 1.6, 0.06), 'compound', bevel=0)
        box((x, 0, 5.2), (1.7, 1.7, 1.6), 'blue', bevel=0.06)
        box((x, 0, 6.8), (1.2, 1.2, 0.9), 'machine2', bevel=0.05)
        cyl((x, 0, 7.7), (x, 0, 10.6), 0.32, 'machine2', seg=18)
        lathe((x, 0, 10.6), [(0.36, 0), (0.36, 0.2), (0.0, 0.25)], 'blue', seg=18)
        box((x - 1.1, 0, 6.0), (0.6, 1.2, 1.0), 'steel', bevel=0.03)
        # drive: gearbox and main motor on the first floor plinth
        box((x + 2.9, 0, 0), (2.0, 2.6, 0.4), 'concrete', bevel=0.03)
        box((x + 2.9, 0, 0.4), (1.8, 2.2, 1.6), 'gearbox', bevel=0.08)
        motor((x + 2.9, 0.2, 2.6), (0, 1, 0), 2.0, 0.65, 'blue')
        cyl((x + 1.4, 0, 4.25), (x + 2.6, 0, 4.25), 0.16, 'steel', seg=12)
        # twin-screw sheeter below the drop door, then the batch-off line
        box((x, 0, 0), (3.6, 2.6, 0.3), 'concrete', bevel=0.03)
        box((x, 0, 0.3), (3.2, 2.2, 1.2), 'machine', bevel=0.06)
        for dy in (-0.35, 0.35):
            cyl((x - 1.5, dy, 1.1), (x + 1.5, dy, 1.1), 0.3, 'steel', seg=14)
        motor((x + 1.6, 1.5, 0.8), (1, 0, 0), 1.0, 0.35, 'blue')
        cyl((x - 0.8, -1.2, 1.35), (x + 0.8, -1.2, 1.35), 0.25, 'roll', seg=16)
        conveyor((x, -1.6, 1.5), (x, -8.3, 1.5), 1.2)
        for k in range(4):
            box((x, -2.2 - k * 1.6, 1.5), (0.9, 1.0, 0.05), 'compound', bevel=0)
        # festoon cooler
        with cover((-1, 0, 0) if x < 0 else (1, 0, 0)):
            box((x, -12.2, 0), (3.2, 7.4, 3.8), 'machine', bevel=0.06)
            for k in range(6):
                box((x + (1.61 if x > 0 else -1.61), -15 + k * 1.1, 1.2), (0.02, 0.7, 1.8), 'glass', bevel=0)
        with inner():
            for k in range(9):
                box((x, -15.4 + k * 0.8, 1.0), (2.3, 0.05, 2.6), 'compound', bevel=0)
                cyl((x - 1.3, -15.4 + k * 0.8, 3.6), (x + 1.3, -15.4 + k * 0.8, 3.6), 0.05, 'steel', seg=6)
        box((x, -16.4, 0), (1.6, 1.2, 0.9), 'wood', bevel=0.02)
        for k in range(4):
            box((x, -16.4, 0.9 + k * 0.08), (1.2, 0.9, 0.07), 'compound', bevel=0)
        # carbon black and chemicals feed conveyor (inclined, from the silos)
        conveyor((x - 1.6, 2.6, 9.4), (x - 1.6, 9.6, 11.4), 0.8, flow='pellet', legs=99)
        cabinet((x - 2.0, -3.2, 0), (1.4, 0.6, 2.1), face=(0, -1))
        stack_light((x - 2.4, -3.2, 2.1), 'led_g')


def area_mix():
    ground(-16, -20, 16, 19)
    shed(-12.5, -18, 12.5, 10.5, 12.5, 'hall', doors=(('s', 0, 5, 5),), crane=True)
    for a, x in MX:
        banbury(a, x)
    with ctx(unit='hall', asset=None):
        for x in (-4.0, 0.0, 4.0):
            vtank(x, 14.0, 1.4, 7.0, 'alu', legs=2.4, cone=1.6)
        box((0, 14.0, 12.0), (12.0, 2.2, 0.25), 'steel', bevel=0)
        handrail((-6, 12.9), (6, 12.9), 12.25)
        forklift((-1.5, -14.5), 0.3)


VIEWS_MIX = {
    'overview': ((-30, -40, 30), (0, -3, 3), 30, (False, True)),
    'mixer': ((-14, -12, 10), (-6, 0, 4), 32, (True,)),
}


# ================================================================ components and building
def triplex():
    with ctx(asset='EX-01', unit='EX-01'):
        for (x, y, r) in ((-25.0, -6.0, 0.6), (-25.0, -3.5, 0.9), (-25.0, -1.0, 1.2)):
            rr = r * 0.42
            box((x - 1.4, y, 0), (2.4, 1.4, 0.9), 'concrete', bevel=0.03)
            box((x - 1.4, y, 0.9), (1.6, 1.2, 1.1), 'gearbox', bevel=0.05)
            motor((x - 2.5, y, 1.45), (-1, 0, 0), 1.2, 0.35, 'blue')
            # barrel from the gearbox to the triplex head, with feed throat and heater bands
            p0, p1 = V((x - 0.6, y, 1.6)), V((-19.8, -3.5 + (y + 3.5) * 0.25, 1.6))
            with ctx(heat='barrel'):
                with cover((0, -1, 0) if y < -3 else (0, 1, 0)):
                    cyl(p0, p1, rr + 0.06, 'steel', seg=20)
                    d = p1 - p0
                    for k in range(1, 5):
                        c = p0 + d * (k / 5)
                        lathe(c, [(rr + 0.09, -0.12), (rr + 0.09, 0.12)], 'dark', ax=d, seg=20)
                with inner():
                    cyl(p0, p1, rr * 0.55, 'chrome', seg=12, spin=None)
            box((x + 0.2, y, 2.1), (0.5, 0.5, 0.6), 'steel', bevel=0.03)
            lathe((x + 0.2, y, 2.7), [(0.25, 0), (0.6, 0.7), (0.6, 0.9)], 'steel', seg=16)
        with ctx(heat='head'):
            box((-19.0, -3.5, 0), (2.4, 2.4, 0.9), 'concrete', bevel=0.03)
            box((-19.0, -3.5, 0.9), (2.0, 2.0, 1.6), 'machine2', bevel=0.08)
            box((-18.0, -3.5, 1.0), (0.3, 1.4, 0.6), 'steel', bevel=0.02)
        conveyor((-17.8, -3.5, 1.1), (4.0, -3.5, 1.1), 1.0)
        for k in range(6):
            box((-16.5 + k * 3.4, -3.5, 1.1), (2.4, 0.4, 0.06), 'compound', bevel=0)
        # cooling tank over the line
        with cover((0, -1, 0)):
            box((-8.0, -3.5, 0), (7.0, 1.8, 2.0), 'stainless', bevel=0.05)
        with inner():
            box((-8.0, -3.5, 1.15), (6.8, 1.6, 0.3), 'water', bevel=0)
        pump_h((-8.0, -5.4, 0), 0, 0.6)
        # skiver, cutter and booking conveyor
        box((5.0, -3.5, 0), (1.8, 1.8, 1.9), 'orange', bevel=0.06)
        cyl((5.0, -4.2, 1.6), (5.0, -2.8, 1.6), 0.18, 'chrome', seg=12)
        conveyor((5.9, -3.5, 1.1), (8.0, -3.5, 1.1), 1.0)
        cabinet((-19.0, -0.6, 0), (1.8, 0.6, 2.2), face=(0, -1))
        stack_light((-18.2, -0.6, 2.2), 'led_g')


def calender():
    with ctx(asset='CAL-01', unit='CAL-01'):
        # creel room with bobbins
        box((-20.0, 7.0, 0), (8.0, 4.0, 0.2), 'concrete', bevel=0.02)
        for k in range(5):
            xx = -23.4 + k * 1.7
            box((xx, 7.0, 0.2), (0.15, 3.6, 2.4), 'struct', bevel=0)
            for j in range(5):
                for z in (0.7, 1.4, 2.1):
                    cyl((xx + 0.1, 5.6 + j * 0.7, z), (xx + 0.45, 5.6 + j * 0.7, z), 0.16, 'brick' if (j + k) % 2 else 'steel', seg=10)
        # 4-roll calender stack in its frames
        for y in (5.3, 8.7):
            box((-12.0, y, 0), (1.4, 0.45, 4.6), 'green', bevel=0.05)
        for k in range(4):
            z = 1.2 + k * 0.72
            with ctx(spin='y:0.8' if k % 2 else 'y:-0.8', origin=(-12.0 + (0.12 if k % 2 else -0.12), 7.0, z), name=f'CAL.roll{k}'):
                cyl((-12.0 + (0.12 if k % 2 else -0.12), 5.5, z), (-12.0 + (0.12 if k % 2 else -0.12), 8.5, z), 0.34, 'roll', seg=24)
        box((-12.0, 7.0, 4.6), (1.6, 3.9, 0.4), 'green', bevel=0.05)
        motor((-12.0, 9.0, 2.0), (0, 1, 0), 1.2, 0.4, 'blue')
        box((-12.0, 9.7, 0), (1.6, 1.6, 1.2), 'gearbox', bevel=0.05)
        conveyor((-11.0, 7.0, 1.0), (-2.0, 7.0, 1.0), 2.4)
        box((-6.5, 7.0, 1.0), (9.0, 2.2, 0.03), 'compound', bevel=0)
        # wind-up with liner
        for y in (5.6, 8.4):
            box((0.0, y, 0), (0.4, 0.3, 2.2), 'green', bevel=0.03)
        with ctx(spin='y:0.6', origin=(0.0, 7.0, 1.6), name='CAL.windup'):
            lathe((0.0, 5.8, 1.6), [(0.15, 0), (1.0, 0), (1.0, 2.4), (0.15, 2.4)], 'compound', ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
        cabinet((-15.5, 9.8, 0), (1.6, 0.6, 2.1), face=(0, -1))
        stack_light((-15.0, 9.8, 2.1), 'led_g')


def builder():
    with ctx(asset='TBM-07', unit='TBM-07'):
        box((16.0, 4.0, 0), (3.6, 2.8, 0.3), 'concrete', bevel=0.03)
        box((16.6, 4.0, 0.3), (2.6, 2.4, 2.2), 'machine', bevel=0.08)
        box((16.6, 2.79, 1.6), (0.9, 0.02, 0.5), 'screen', bevel=0)
        cyl((15.3, 4.0, 1.8), (13.3, 4.0, 1.8), 0.14, 'chrome', seg=12)
        with ctx(spin='x:2.0', origin=(12.5, 4.0, 1.8), name='TBM.drum'):
            lathe((12.0, 4.0, 1.8), [(0.15, 0), (0.62, 0), (0.62, 0.9), (0.15, 0.9)], 'green_t', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        # servicer with the ply and tread festoons
        box((16.0, 0.4, 0), (4.4, 1.8, 0.2), 'dark', bevel=0.02)
        for k in range(4):
            box((14.6 + k * 0.95, 0.4, 0.2), (0.8, 1.5, 1.6 - k * 0.15), 'machine2', bevel=0.04)
            box((14.6 + k * 0.95, 1.2, 1.0), (0.7, 0.05, 0.6), 'compound', bevel=0)
        box((13.0, 2.6, 0), (0.25, 0.25, 2.6), 'machine', bevel=0.02)
        box((13.0, 3.3, 2.6), (0.3, 1.6, 0.25), 'machine', bevel=0.02)
        conveyor((10.0, 4.0, 0.9), (10.0, -4.4, 0.9), 1.0)
        tyre((10.0, 1.0, 1.05), mat='green_t')
        tyre((10.0, -2.2, 1.05), mat='green_t')
        cabinet((20.0, 4.0, 0), (1.2, 0.6, 2.0), face=(-1, 0))
        stack_light((19.6, 5.2, 2.0), 'led_g')
    with ctx(asset='VIS-GT-01', unit='TBM-07'):
        box((10.0, -6.0, 0), (2.8, 2.8, 0.15), 'dark', bevel=0.02)
        conveyor((10.0, -4.6, 0.9), (10.0, -7.4, 0.9), 1.0)
        tyre((10.0, -6.0, 1.05), mat='green_t')
        with cover((-1, 0, 0)):
            box((8.75, -6.0, 0.15), (0.06, 2.6, 2.6), 'glass', bevel=0)
        with cover((0, -1, 0)):
            box((10.0, -7.25, 0.15), (2.6, 0.06, 2.6), 'glass', bevel=0)
        box((11.25, -6.0, 0.15), (0.06, 2.6, 2.6), 'machine', bevel=0)
        box((10.0, -4.75, 1.4), (2.6, 0.06, 1.35), 'machine', bevel=0)
        for (xx, yy) in ((8.75, -4.75), (11.25, -4.75), (8.75, -7.25), (11.25, -7.25)):
            box((xx, yy, 0.15), (0.12, 0.12, 2.6), 'struct', bevel=0)
        box((10.0, -6.0, 2.75), (2.7, 2.7, 0.2), 'machine', bevel=0.03)
        for dy in (-0.7, 0.7):
            box((10.0, -6.0 + dy, 2.55), (1.6, 0.12, 0.05), 'lightbar', bevel=0)
        camera((10.0, -6.0, 2.55), (10.0, -6.0, 1.1), 0.9, cone=True, size=0.7, mount=False)
        stack_light((11.2, -4.7, 2.95), 'led_g')


def area_build():
    ground(-31, -13, 31, 15)
    shed(-28.5, -10.5, 28.5, 12.5, 10, 'hall', doors=(('e', 0, 4.5, 4.5),), crane=True)
    triplex()
    calender()
    builder()
    with ctx(unit='hall', asset=None):
        box((-3, 1.6, 0.06), (50, 1.8, 0.01), 'floor2', bevel=0)
        forklift((2.0, 1.6), 0.0)


VIEWS_BUILD = {
    'overview': ((-30, -48, 34), (-3, 1, 1), 30, (False, True)),
    'line': ((-24, -16, 8), (-14, -2, 1.5), 32, (True,)),
}


# ================================================================ final finish
def area_finish():
    ground(-18, -9, 18, 9)
    shed(-14.5, -6.5, 14.5, 6.5, 8, 'fin', doors=(('w', 0, 3.5, 4),))
    with ctx(unit='fin', asset=None):
        conveyor((-14.0, 0, 0.9), (-3.7, 0, 0.9), 1.0)
        for k in range(3):
            tyre((-12.5 + k * 3.2, 0, 1.05))
        conveyor((1.8, 0, 0.9), (14.0, 0, 0.9), 1.0)
        for xx in (3.5, 12.5):
            tyre((xx, 0, 1.05))
        conveyor((10.6, -0.6, 0.9), (12.6, -5.0, 0.6), 0.9)
        tyre((12.0, -3.8, 0.85))
        box((0, -4.8, 0.06), (26, 1.4, 0.01), 'floor2', bevel=0)
        box((13.0, -5.4, 0), (2.4, 1.4, 0.15), 'wood', bevel=0.02)
        for k in range(3):
            tyre((12.4 + k * 0.6, -5.4, 0.3 + k * 0.0), ax=(1, 0, 0))
    with ctx(asset='UF-03', unit='UF-03'):
        box((-1.0, 0, 0), (5.4, 3.6, 0.2), 'concrete', bevel=0.03)
        box((-1.0, 0, 0.2), (4.8, 3.0, 0.9), 'machine', bevel=0.06)
        box((-1.0, 1.35, 1.1), (4.8, 0.3, 2.3), 'machine', bevel=0.05)
        with cover((0, -1, 0)):
            box((-1.0, -1.35, 1.1), (4.8, 0.3, 2.3), 'machine', bevel=0.05)
            box((-1.0, -1.0, 1.1), (4.6, 0.06, 2.0), 'glass', bevel=0)
        box((-1.0, 0, 3.4), (5.0, 3.2, 0.4), 'machine', bevel=0.06)
        box((-1.0, 0, 3.8), (2.0, 1.4, 0.9), 'dark', bevel=0.05)
        # load wheel (blue drums at the side) and the tyre spinning on the spindle at test speed
        for dy in (-1, 1):
            box((-1.0, dy * 2.1, 0), (1.4, 0.8, 2.2), 'blue', bevel=0.06)
        with ctx(spin='y:6', origin=(-1.0, 0, 1.9), name='UF.tyre'):
            tyre((-1.0, 0, 1.9), ax=(0, 1, 0))
            cyl((-1.0, -0.25, 1.9), (-1.0, 0.25, 1.9), 0.26, 'chrome', seg=20)
        cyl((-1.0, 0.25, 1.9), (-1.0, 1.2, 1.9), 0.1, 'steel', seg=12)
        cyl((0.2, 0, 1.9), (1.0, 0, 1.9), 0.4, 'steel', seg=20)
        cabinet((2.2, 2.0, 0), (1.0, 0.6, 2.0), face=(0, -1))
        stack_light((1.2, 1.4, 3.8), 'led_a')
    with ctx(asset='VIS-SW-01', unit='VIS-SW-01'):
        box((8.0, 0, 0), (3.2, 3.2, 0.15), 'dark', bevel=0.02)
        for (xx, yy) in ((6.5, -1.5), (9.5, -1.5), (6.5, 1.5), (9.5, 1.5)):
            box((xx, yy, 0.15), (0.12, 0.12, 2.9), 'struct', bevel=0)
        with cover((0, -1, 0)):
            box((8.0, -1.5, 0.15), (2.9, 0.06, 2.9), 'glass', bevel=0)
        box((8.0, 1.5, 0.15), (2.9, 0.06, 2.9), 'machine', bevel=0)
        box((8.0, 0, 3.05), (3.1, 3.1, 0.2), 'machine', bevel=0.03)
        for dy in (-1.2, 1.2):
            box((8.0, dy, 2.2), (0.12, 0.12, 0.9), 'lightbar', bevel=0)
        camera((8.0, -1.25, 2.3), (8.0, 0, 1.1), 0.7, size=0.55, mount=False)
        camera((8.0, 1.25, 2.3), (8.0, 0, 1.1), 0.7, size=0.55, mount=False)
        tyre((8.0, 0, 1.05))
        cabinet((10.4, 2.2, 0), (0.8, 0.6, 1.8), face=(0, -1))
        stack_light((9.4, 1.4, 3.25), 'led_g')


VIEWS_FINISH = {
    'overview': ((-16, -24, 16), (0, 0, 1.2), 30, (False, True)),
}


# ================================================================ utilities
def area_util():
    ground(-32, -16, 32, 18, roads=((-32, -14.5, 32, -11.5),))
    # boiler house: boiler 1 with burner, chimney, feed pumps and the steam header
    boiler((-20.0, 0.0), 'BLR-01', 'BLR-01', length=9.0, r=1.9, stack_h=18.0)
    with ctx(asset='BLR-01', unit='BLR-01'):
        vtank(-26.0, 4.5, 1.0, 2.6, 'alu', legs=0.6, ladder=False)
        pipe([(-19.0, 0, 4.9), (-19.0, 0, 5.56), (-19.0, 6.0, 5.56), (30.0, 6.0, 5.56)], 0.16, 'pipe_s', seg=14, bend=0.6, flow='steam')
    with ctx(asset='N2-02', unit='N2-02'):
        psa((-4.0, -8.0), 'N2-02', 'N2-02')
        pipe([(-1.6, -8.0, 4.5), (-1.6, -4.0, 5.49), (30.0, -4.0, 5.49)], 0.09, 'pipe_n', seg=10, bend=0.6, flow='gas')
    compressor((8.0, -8.0), 'AC-01', 'AC-01', s=1.3)
    with ctx(asset='AC-01', unit='AC-01'):
        pipe([(11.0, -8.0, 3.4), (11.0, -3.3, 5.49), (30.0, -3.3, 5.49)], 0.09, 'pipe_a', seg=10, bend=0.6, flow='air')
    chiller((5.0, 4.0, 0), 'CH-01', 'CH-01', s=1.2)
    ct_cells((14.0, 11.0), 2, a='CT-01', unit='CH-01')
    with ctx(asset='CH-01', unit='CH-01'):
        pipe([(4.2, 4.6, 1.0), (4.2, 2.0, 5.52), (30.0, 2.0, 5.52)], 0.12, 'pipe_w', seg=12, bend=0.6, flow='chw')
        pipe([(4.2, 3.4, 0.9), (2.6, 3.4, 0.9), (2.6, 11.0, 0.9), (11.6, 11.0, 0.9)], 0.12, 'pipe_w', seg=12, bend=0.6)
        pump_h((8.0, 8.0, 0), 0, 0.8)
    with ctx(unit='BLR-01', asset=None):
        for x in (-12.0, -4.0, 4.0, 12.0, 20.0, 28.0):
            for y in (-5.0, 6.6):
                box((x, y, 0), (0.3, 0.3, 5.4), 'struct', bevel=0.01)
            box((x, 0.8, 5.2), (0.3, 12.0, 0.2), 'struct', bevel=0.01)
            beam((x, -5.0, 3.6), (x, -3.0, 5.2), 0.1, 'struct')
            beam((x, 6.6, 3.6), (x, 4.6, 5.2), 0.1, 'struct')
        for y in (-5.0, 6.6):
            box((8.0, y, 5.2), (40.3, 0.25, 0.2), 'struct', bevel=0)
    # power: transformer, incomer switchgear, DG set
    transformer((22.0, -8.0), 'TR-01', 'power', s=1.3)
    switchgear((27.5, -8.0), 'INC-01', 'power', n=5)
    dg_set((22.0, 13.5), 'DG-01', 'power')
    # rooftop solar on the stores block
    room(-17.0, 7.0, 1.0, 15.0, 6.0, 'PV-01')
    solar_roof(-16.5, 7.5, 0.5, 14.5, 6.65, 'PV-01', 'PV-01', rows=5)


VIEWS_UTIL = {
    'overview': ((-36, -46, 34), (2, 0, 2), 30, (False,)),
}


AREAS = {
    'cure': (area_cure, 'tyre-cure.glb', VIEWS_CURE),
    'mix': (area_mix, 'tyre-mix.glb', VIEWS_MIX),
    'build': (area_build, 'tyre-build.glb', VIEWS_BUILD),
    'finish': (area_finish, 'tyre-finish.glb', VIEWS_FINISH),
    'util': (area_util, 'tyre-util.glb', VIEWS_UTIL),
}

if __name__ == '__main__':
    run(AREAS, 'tyre')
