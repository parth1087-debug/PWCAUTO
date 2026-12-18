"""Conductors and cables works: the 3D twin models, built with Blender (bpy), one GLB per shop for the web viewer.

    python web/scripts/blender/cables.py --area ccr --out web/public/models/cables-ccr.glb [--pack] [--renders DIR]

Areas (same layout and asset ids as the old procedural twin, cables-twin.jsx; ids from demos/cables.js):
  ccr       aluminium rod mill: shaft furnace MF-01, holding furnace HF-01, casting wheel CW-01, 15-stand mill RM-01,
            quench and coiler CL-01, rod camera RDV-01, safety camera SFV-01
  strand    aluminium drawing RBD-01/02, ageing furnace AF-01, stranders ST-01..03, take-ups DW-01, camera STV-01,
            lab CTL-01
  draw      copper rod breakdown CRB-01, drawing MWD-01/02, buncher BN-01, compacting strander CS-01
  insul     LV insulation lines EX-01..03
  ccv       CCV line: head CCV-EXT, curing tube CCV-TUBE, cooling and take-up CCV-COOL
  finish    laying-up LU-01, sheath lines SH-01/02, armouring AR-01, surface camera CSV-01
  dispatch  HV test HV-01, lab LAB-01, packing PK-01, drum yard YD-01, yard cameras DWV-01
  util      compressors CMP-01, chillers CHL-01, nitrogen N2-01, 33 kV incomer TR-01
Cutaway opens the halls, the furnaces (molten bath, lining), the casting wheel cover, the extruder barrels, the
curing tube (glowing core), the buncher guard and the ageing furnace.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, xf, beam, g_box, g_lathe, g_sweep  # noqa: E402
from shop_parts import (PI, cover, furnace_box, machine_guard, handrail, motor, pump_h, ground, shed, cabinet,  # noqa: E402
                        stack_light, camera, mast, tank_v, pallet, compressor, chiller, ct_cells, transformer,
                        switchgear, run, walkway)

ZC = 1.2   # cable axis height on the lines


# ---------------------------------------------------------------- shared cable-machine parts
def line(pts, r, mat, flow='cable', **kw):
    """Wire, conductor or cable running along a line (flow stripes move along it)."""
    emit(g_sweep([V(p) for p in pts], r, 10, bend=r * 4, uv_len=1.5), mat, flow=flow, **kw)


def drum(at, r=1.1, w=0.9, flange='wood', core='black', stand=True, spin=None, name=None, z0=0.0):
    """Cable drum (axis along y) with flanges, battens and the wound cable, on an A-frame pay-off or take-up stand."""
    x, y = at
    z = z0 + r + 0.15
    kw = dict(spin=spin, origin=(x, y, z), name=name) if spin else {}
    with ctx(**kw):
        for s in (-1, 1):
            lathe((x, y + s * w / 2, z), [(0.12, -0.05 * s), (r, -0.05 * s), (r, 0.05 * s), (0.12, 0.05 * s)], flange, ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
            yy = y + s * (w / 2 + 0.05)
            lathe((x, yy, z), [(0.1, 0), (r * 0.3, 0), (r * 0.3, 0.03 * s), (0.1, 0.03 * s)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
            for k in range(8):
                th = k * PI / 4
                cyl((x + math.cos(th) * r * 0.22, yy, z + math.sin(th) * r * 0.22), (x + math.cos(th) * r * 0.22, yy + 0.05 * s, z + math.sin(th) * r * 0.22), 0.03, 'dark', seg=6)
        lathe((x, y, z), [(r * 0.74, -w / 2), (r * 0.74, w / 2)], core, ax=(0, 1, 0), seg=24)
        cyl((x, y - w / 2 - 0.25, z), (x, y + w / 2 + 0.25, z), 0.08, 'steel', seg=10)
    if stand:
        for s in (-1, 1):
            yy = y + s * (w / 2 + 0.3)
            beam((x - r * 0.8, yy, 0), (x, yy, z), 0.14, 'struct')
            beam((x + r * 0.8, yy, 0), (x, yy, z), 0.14, 'struct')
            box((x, yy, 0), (r * 1.9, 0.3, 0.1), 'dark', bevel=0.01)
            box((x, yy, z - 0.15), (0.3, 0.2, 0.3), 'gearbox', bevel=0.02)


def capstan(at, r=0.8, mat='green', spin=None, name=None):
    """Capstan or bull wheel: base cabinet with the grooved wheel on the operator side, axis along y."""
    x, y = at
    box((x, y + 0.55, 0), (r * 2 + 0.4, 1.2, ZC - 0.1), mat, bevel=0.05)
    box((x, y + 0.55, ZC - 0.1), (r * 2 + 0.5, 1.3, 0.06), 'dark', bevel=0.01)
    zc = ZC + r * 0.3
    kw = dict(spin=spin, origin=(x, y, zc), name=name) if spin else {}
    with ctx(**kw):
        lathe((x, y - 0.05, zc), [(0.15, 0), (r, 0), (r, 0.06), (r * 0.94, 0.1), (r * 0.94, 0.3), (r, 0.34), (r, 0.4), (0.15, 0.4)], 'steel', ax=(0, -1, 0), seg=32, cap0=True, cap1=True)
        for k in range(5):
            th = k * 2 * PI / 5
            beam((x + math.cos(th) * 0.2, y - 0.46, zc + math.sin(th) * 0.2), (x + math.cos(th) * r * 0.85, y - 0.46, zc + math.sin(th) * r * 0.85), 0.08, 'dark')
    motor((x + r + 0.25, y + 0.9, zc), (1, 0, 0), 0.7, 0.24, 'blue', feet=False)


def bobbin(c, ax, ln, r, wire):
    a = V(ax).normalized()
    p0 = V(c) - a * ln / 2
    lathe(p0, [(r * 0.35, 0), (r, 0), (r, 0.04), (r * 0.7, 0.04), (r * 0.7, ln - 0.04), (r, ln - 0.04), (r, ln), (r * 0.35, ln)], 'steel', ax=a, seg=16, cap0=True, cap1=True)
    lathe(p0, [(r * 0.8, 0.04), (r * 0.8, ln - 0.04)], wire, ax=a, seg=16)


def cage(x0, x1, y, r=1.25, mat='blue', wire='alum', n=6, spin='x:0.7', name='cage'):
    """Rigid strander cage: end rings, longitudinal bars and the bobbins inside; it turns about the cable axis."""
    zc = ZC + 0.4
    for x in (x0, x1):
        box((x, y, 0), (0.6, 1.8, zc - r - 0.05), 'dark', bevel=0.03)
        box((x, y, zc - r - 0.05), (0.5, 0.5, r * 0.5), 'gearbox', bevel=0.02)
    with ctx(spin=spin, origin=((x0 + x1) / 2, y, zc), name=name):
        for x in (x0 + 0.12, x1 - 0.12):
            lathe((x - 0.12, y, zc), [(r * 0.2, 0), (r, 0), (r, 0.24), (r * 0.2, 0.24)], mat, ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
        for k in range(n):
            th = k * 2 * PI / n
            cyl((x0 + 0.12, y + r * 0.92 * math.cos(th), zc + r * 0.92 * math.sin(th)), (x1 - 0.12, y + r * 0.92 * math.cos(th), zc + r * 0.92 * math.sin(th)), 0.05, mat, seg=8)
            ln = (x1 - x0) / max(1, int((x1 - x0) / 1.3))
            for j in range(int((x1 - x0) / 1.3)):
                bx = x0 + 0.2 + ln * (j + 0.5)
                if bx > x1 - 0.3:
                    continue
                bobbin((bx, y + r * 0.6 * math.cos(th + PI / n), zc + r * 0.6 * math.sin(th + PI / n)), (1, 0, 0), min(0.7, ln * 0.7), 0.22, wire)
        cyl((x0, y, zc), (x1, y, zc), 0.1, 'steel', seg=12)


def extruder(at, ln=3.4, r=0.26, mat='blue', heat=None, dryer=False, crosshead=True):
    """Single-screw extruder at right angles to the line: crosshead on the cable axis, barrel with heater bands
    (cutaway shows the screw), gearbox, motor, hopper and the optional dryer."""
    x, y = at
    if crosshead:
        lathe((x - 0.6, y, ZC), [(0.18, 0), (0.48, 0.25), (0.48, 0.95), (0.16, 1.2)], 'stainless', ax=(1, 0, 0), seg=24, cap0=True, cap1=True, heat=heat)
    with cover((0, 0, 1)):
        lathe((x, y - 0.45, ZC), [(r, 0), (r, ln)], 'stainless', ax=(0, -1, 0), seg=20, heat=heat)
        for k in range(4):
            lathe((x, y - 0.75 - k * (ln - 0.7) / 4, ZC), [(r + 0.02, 0), (r + 0.12, 0.02), (r + 0.12, 0.5), (r + 0.02, 0.52)], 'copper', ax=(0, -1, 0), seg=20, cap0=True, cap1=True, heat=heat)
    with ctx(cut='inner', heat=heat):
        lathe((x, y - 0.45, ZC), [(r * 0.9, 0), (r * 0.9, ln)], 'firebrick', ax=(0, -1, 0), seg=20, a0=PI, a1=2 * PI)
        pts = []
        for i in range(int(ln * 24) + 1):
            t = i / (ln * 24)
            th = t * ln / 0.35 * 2 * PI
            pts.append((x + math.cos(th) * r * 0.62, y - 0.5 - t * (ln - 0.1), ZC + math.sin(th) * r * 0.62))
        emit(g_sweep(pts, 0.035, 6, bend=0.0), 'chrome')
        cyl((x, y - 0.45, ZC), (x, y - 0.45 - ln, ZC), r * 0.42, 'chrome', seg=12)
    box((x, y - 0.45 - ln / 2, 0), (0.9, ln, ZC - r - 0.05), 'machine', bevel=0.04)
    box((x, y - ln - 0.95, 0), (1.2, 1.0, ZC + 0.55), mat, bevel=0.05)
    motor((x, y - ln - 1.45, ZC), (0, -1, 0), 1.2, 0.4, mat)
    lathe((x, y - ln + 0.25, ZC + r), [(0.1, 0), (0.12, 0.25), (0.5, 0.75), (0.5, 1.35), (0.45, 1.4), (0.0, 1.42)], 'white', seg=20, cap0=True)
    cabinet((x + 1.3, y - ln / 2 - 0.4, 0), (0.7, 0.5, 1.8), face=-1)
    if dryer:
        tank_v((x + 1.5, y - ln + 0.6, 0), 0.5, 2.0, mat='machine2', roof=0.3, cone=0.5, legs=0.4)
        pipe([(x + 1.5, y - ln + 0.6, 3.25), (x + 1.5, y - ln + 0.6, 3.5), (x, y - ln + 0.25, 3.5), (x, y - ln + 0.25, ZC + r + 1.42)], 0.06, 'steel', seg=8, bend=0.2)


def trough(x0, x1, y, heat=None, w=0.7):
    """Water cooling trough on legs: steel trough, water inside, a lid along the operator side."""
    z = ZC - 0.35
    box(((x0 + x1) / 2, y, z), (x1 - x0, w, 0.05), 'stainless', bevel=0, heat=heat)
    for s in (-1, 1):
        box(((x0 + x1) / 2, y + s * w / 2, z), (x1 - x0, 0.04, 0.5), 'stainless', bevel=0, heat=heat)
    for xx in (x0, x1):
        box((xx, y, z), (0.04, w, 0.5), 'stainless', bevel=0, heat=heat)
    box(((x0 + x1) / 2, y, z + 0.05), (x1 - x0 - 0.1, w - 0.1, 0.38), 'water', bevel=0, heat=heat)
    for x in [x0 + 0.4 + k * 3 for k in range(int((x1 - x0) / 3) + 1)]:
        for dy in (-0.28, 0.28):
            box((x, y + dy, 0), (0.08, 0.08, z), 'struct', bevel=0)
    pipe([(x0 + 0.5, y + w / 2 + 0.15, z + 0.6), (x1 - 0.5, y + w / 2 + 0.15, z + 0.6)], 0.04, 'pipe_w', seg=8)


def ring_station(x, y, r0=0.3, r1=0.55, w=0.5, mat='orange', label_box=True):
    """Diameter gauge, spark tester or print head: a ring on a pedestal round the cable."""
    box((x, y, 0), (0.5, 0.5, ZC - r1 - 0.02), 'dark', bevel=0.02)
    lathe((x - w / 2, y, ZC), [(r0, 0), (r1, 0), (r1, w), (r0, w)], mat, ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
    lathe((x - w / 2, y, ZC), [(r0, w), (r0, 0)], mat, ax=(1, 0, 0), seg=28)
    if label_box:
        box((x, y - r1 - 0.25, ZC - 0.2), (0.3, 0.3, 0.4), 'machine', bevel=0.02)


def hut(at, s, door=True):
    """Small control room or lab: walls, flat roof with parapet, door, window band, AC units."""
    x, y, _ = at
    box((x, y, 0), s, 'wall', bevel=0.05)
    box((x, y, s[2]), (s[0] + 0.2, s[1] + 0.2, 0.2), 'band', bevel=0.02)
    box((x, y - s[1] / 2 - 0.02, s[2] * 0.45), (s[0] * 0.7, 0.04, s[2] * 0.3), 'glass', bevel=0)
    if door:
        box((x + s[0] * 0.38, y - s[1] / 2 - 0.03, 0), (0.9, 0.05, 2.1), 'roof', bevel=0)
    for k in range(2):
        box((x - s[0] * 0.3 + k * 1.2, y, s[2] + 0.2), (0.9, 0.6, 0.5), 'machine2', bevel=0.03)


def draw_machine(x, y, ln=6.0, wire='copper', anneal=True, spool=True, unit_mat='machine'):
    """Multi-wire drawing machine: housing with stepped cone capstans (cutaway behind the hood), annealer, spooler."""
    box((x + ln / 2, y, 0), (ln, 2.2, 1.5), unit_mat, bevel=0.06)
    box((x + ln / 2, y, 1.5), (ln + 0.05, 2.25, 0.06), 'dark', bevel=0.01)
    with cover((0, 0, 1)):
        box((x + ln / 2, y - 0.4, 1.56), (ln - 0.4, 1.4, 1.2), 'glass', bevel=0.05)
    with ctx(cut='inner'):
        for k in range(2):
            cx = x + 1.4 + k * (ln - 2.8)
            lathe((cx, y - 0.95, 1.9), [(0.35, 0), (0.35, 0.3), (0.5, 0.3), (0.5, 0.6), (0.65, 0.6), (0.65, 0.9), (0.8, 0.9), (0.8, 1.15), (0.0, 1.15)], 'stainless', ax=(0, 1, 0), seg=24, cap0=True)
    box((x + ln / 2, y + 1.6, 0), (ln * 0.7, 0.8, 1.2), 'machine2', bevel=0.04)
    cabinet((x - 0.8, y - 1.6, 0), (0.8, 0.5, 1.8))
    if anneal:
        box((x + ln + 1.4, y, 0), (2.2, 1.5, 2.2), 'orange', bevel=0.06, heat='anneal')
        for k in range(3):
            cyl((x + ln + 0.6 + k * 0.8, y - 0.2, 2.2), (x + ln + 0.6 + k * 0.8, y - 0.2, 2.5), 0.12, 'copper', seg=10)
        cabinet((x + ln + 1.4, y + 1.4, 0), (1.2, 0.6, 2.0), face=1)
    if spool:
        sx = x + ln + (4.0 if anneal else 1.6)
        box((sx, y, 0), (2.0, 2.0, 1.0), 'green', bevel=0.05)
        machine_guard(sx - 0.95, sx + 0.95, y - 0.95, y + 0.95, 1.4, z=1.0)
        with ctx(spin='z:-3', origin=(sx, y, 1.6), name=f'spool.{x}.{y}'):
            lathe((sx, y - 0.55, 1.6), [(0.1, 0), (0.6, 0), (0.6, 0.06), (0.4, 0.06), (0.4, 1.04), (0.6, 1.04), (0.6, 1.1), (0.1, 1.1)], 'steel', ax=(0, 1, 0), seg=24, cap0=True, cap1=True)
            lathe((sx, y - 0.49, 1.6), [(0.5, 0), (0.5, 0.98)], wire, ax=(0, 1, 0), seg=24)


def rod_coil(at, r=1.1, h=1.3, mat='copper'):
    x, y = at
    lathe((x, y, 0), [(r * 0.45, 0.02), (r, 0.02), (r, h), (r * 0.45, h), (r * 0.45, 0.02)], mat, seg=28)
    box((x, y, 0), (r * 2.2, r * 2.2, 0.12), 'wood', bevel=0.01)


def forklift(at, rot=0.0, load=None):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (2.0, 1.1, 0.7), 'yellow', bevel=0.1, segs=2)
        box((-0.6, 0, 0.95), (0.9, 1.0, 0.5), 'dark', bevel=0.05)
        for dy in (-0.45, 0.45):
            beam((-0.25, dy, 0.95), (-0.25, dy, 2.1), 0.06, 'dark')
            beam((0.4, dy, 0.95), (0.4, dy, 2.1), 0.06, 'dark')
        box((0.08, 0, 2.08), (0.8, 1.0, 0.05), 'dark', bevel=0)
        box((1.2, 0, 0.1), (0.15, 1.0, 2.0), 'dark', bevel=0)
        for dy in (-0.3, 0.3):
            box((1.8, dy, 0.1), (1.2, 0.12, 0.05), 'steel', bevel=0)
        for dx in (-0.65, 0.65):
            cyl((dx, -0.6, 0.28), (dx, 0.6, 0.28), 0.28, 'black', seg=12)


# ---------------------------------------------------------------- aluminium rod mill (CCR)
STANDS = [25 + k * 1.6 for k in range(15)]


def area_ccr():
    ground(-14, -13, 86, 14)
    shed(-8, -7, 80, 8, 12, 'ccr', doors=(('w', 3, 4, 5), ('e', -3, 4, 5)), crane=True)
    walkway(-7.5, -5.2, 79.5, -3.6)
    # shaft melting furnace with its skip hoist and burners
    with ctx(asset='MF-01', unit='MF-01'):
        shell = [(2.4, 0), (2.4, 2.4), (2.0, 2.5), (2.0, 10), (1.5, 11.2)]
        with cover((0, -1, 0)):
            lathe((0, 0, 0), shell, 'firebrick', seg=32, a0=PI / 2, a1=3 * PI / 2, heat='mfshell')
        lathe((0, 0, 0), shell, 'firebrick', seg=32, a0=-PI / 2, a1=PI / 2, heat='mfshell')
        for z in (0.6, 2.2, 4.5, 7.0, 9.5):
            rr = 2.45 if z < 2.4 else 2.05
            lathe((0, 0, z), [(rr, 0), (rr + 0.05, 0.02), (rr + 0.05, 0.18), (rr, 0.2)], 'struct', seg=32)
        lathe((0, 0, 11.2), [(1.5, 0), (0.8, 0.4), (0.8, 4.0), (0.9, 4.1)], 'steel', seg=20, heat='flue')
        with ctx(cut='inner', heat='bath'):
            lathe((0, 0, 0.3), [(0.0, 0), (2.2, 0), (2.2, 1.0), (0.0, 1.0)], 'hot', seg=28)
            for k in range(14):
                th = k * 0.9
                box((math.cos(th) * 0.9, math.sin(th) * 0.9, 1.4 + k * 0.55), (1.2, 0.5, 0.45), 'alum', bevel=0.03, rotz=th)
        for k in range(3):
            yy = -1.2 + k * 1.2
            cyl((-2.4, yy, 1.4), (-3.4, yy, 1.4), 0.22, 'orange', seg=12, heat='burner')
            cyl((-3.4, yy, 1.4), (-3.6, yy, 1.4), 0.12, 'steel', seg=10)
        pipe([(-3.6, -1.2, 1.4), (-3.9, -1.2, 1.4), (-3.9, 1.2, 1.4), (-3.6, 1.2, 1.4)], 0.06, 'pipe_g', seg=8, bend=0.2, flow='gas')
        beam((-7, 0.0, 0), (-1.6, 0.0, 10.8), 0.3, 'yellow')
        beam((-7.6, 0.0, 0), (-7.6, 0.0, 1.0), 0.3, 'yellow')
        with xf((-4.4, 0, 5.2)):
            box((0, 0, 0), (1.2, 1.2, 0.9), 'machine', bevel=0.05)
            for k in range(3):
                box((0, -0.25 + k * 0.25, 0.9), (0.9, 0.2, 0.18), 'alum', bevel=0.02)
        handrail((-2.2, -2.2), (2.2, -2.2), 10.0)
        box((0, 0, 10.0), (4.8, 4.8, 0.1), 'struct', bevel=0, cut='cover')
    # launder to the holding furnace and on to the tundish
    with ctx(asset='HF-01', unit='HF-01'):
        for (p0, p1) in (((2.4, 1.6), (6.4, 1.5)), ((11.6, 2.4), (15.4, 2.6))):
            box(((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2 - 0.25), (p1[0] - p0[0], 0.6, 0.3), 'firebrick', bevel=0.02, heat='launder')
            box(((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2 + 0.02), (p1[0] - p0[0], 0.3, 0.04), 'hot', bevel=0, flow='melt', heat='launder')
            for xx in (p0[0] + 0.6, p1[0] - 0.6):
                box((xx, 0, 0), (0.15, 0.4, (p0[1] + p1[1]) / 2 - 0.25), 'struct', bevel=0)
        box((9, 0, 0), (5.6, 4.0, 0.3), 'dark', bevel=0.02)
        furnace_box((9, 0, 0.3), (5.0, 3.6, 2.8), casing='furnace', lining='firebrick', heat_shell='hfshell', heat_in='hf')
        with ctx(cut='inner', heat='hf'):
            box((9, 0, 0.6), (4.3, 2.9, 0.9), 'hot', bevel=0)
        for k in range(2):
            cyl((7.5 + k * 3, -1.8, 2.3), (7.5 + k * 3, -2.3, 2.3), 0.18, 'orange', seg=12, heat='burner')
        lathe((9, 1.4, 3.1), [(0.22, 0), (0.22, 2.9), (0.28, 3.0)], 'steel', seg=12, heat='flue')
        box((9, -2.4, 3.1), (5.2, 0.3, 0.1), 'struct', bevel=0)
        cabinet((5.5, -2.8, 0), (1.2, 0.5, 2.0))
    # casting wheel with steel belt, sprays and the tundish
    with ctx(asset='CW-01', unit='CW-01'):
        box((15.8, 0, 1.6), (0.9, 0.9, 0.8), 'firebrick', bevel=0.04, heat='launder')
        box((15.8, 0, 0), (0.6, 0.6, 1.6), 'struct', bevel=0)
        box((18.4, 0.4, 0), (6, 3.2, 1.0), 'dark', bevel=0.04)
        with ctx(spin='z:-0.35', origin=(18.4, 0, 3.4), name='CW-01.wheel'):
            lathe((18.4, -0.32, 3.4), [(0.3, 0), (2.4, 0), (2.4, 0.64), (0.3, 0.64)], 'copper', ax=(0, 1, 0), seg=48, cap0=True, cap1=True, heat='wheel')
            lathe((18.4, -0.33, 3.4), [(0.3, 0), (0.6, 0), (0.6, -0.06), (0.3, -0.06)], 'steel', ax=(0, 1, 0), seg=24, cap0=True, cap1=True)
            for k in range(6):
                th = k * PI / 3
                beam((18.4 + math.cos(th) * 0.6, -0.36, 3.4 + math.sin(th) * 0.6), (18.4 + math.cos(th) * 2.2, -0.36, 3.4 + math.sin(th) * 2.2), 0.12, 'steel')
        pts = [(16.0, -0.36, 3.4), (16.2, -0.36, 1.5), (18.4, -0.36, 0.9), (21.0, -0.36, 1.4), (22.6, -0.36, 3.6), (21.6, -0.36, 5.6), (18.4, -0.36, 5.9)]
        pipe([(x, y - 0.0, z) for (x, y, z) in pts], 0.05, 'steel', seg=6, bend=0.6)
        with cover((0, -1, 0)):
            box((18.4, -0.8, 1.0), (5.2, 0.08, 4.4), 'machine2', bevel=0.03)
        box((18.4, 1.6, 1.0), (5.2, 0.8, 4.4), 'machine2', bevel=0.04)
        pipe([(18.4, 2.0, 5.4), (18.4, 2.0, 6.4), (12.0, 2.0, 6.4)], 0.12, 'pipe_w', seg=10, bend=0.4, flow='water')
        line([(20.6, 0, 1.2), (24.2, 0, 1.0)], 0.17, 'hot', flow='rod', heat='bar')
        box((22.6, 0, 0), (1.2, 1.4, 1.6), 'machine', bevel=0.05)
    # 15-stand rolling mill
    with ctx(asset='RM-01', unit='RM-01'):
        for k, x in enumerate(STANDS):
            m = 'yellow' if k == 6 else 'machine'
            box((x, 0, 0), (1.15, 1.7, 1.2), m, bevel=0.05)
            for yy in (-0.6, 0.6):
                box((x, yy, 1.2), (1.0, 0.3, 0.9), m, bevel=0.04)
            box((x, 0, 2.1), (1.1, 1.7, 0.2), m, bevel=0.03)
            for zz in (0.85, 1.15):
                cyl((x, -0.45, zz), (x, 0.45, zz), 0.14, 'chrome', seg=14)
            box((x, 1.8, 0), (1.0, 1.5, 1.3), 'gearbox', bevel=0.04, heat='gear')
            cyl((x, 0.85, 1.0), (x, 1.05, 1.0), 0.08, 'steel', seg=8)
        line([(24.2, 0, 1.0), (48.6, 0, 1.0)], 0.09, 'hot', flow='rod', heat='rod')
        box((37, 3.4, 0), (24, 1.0, 0.8), 'dark', bevel=0.03)
        cyl((25, 3.4, 1.1), (48.5, 3.4, 1.1), 0.14, 'steel', seg=12)
        motor((49.6, 3.4, 1.1), (1, 0, 0), 2.6, 0.9, 'blue')
        tank_v((36, 6, 0), 1.1, 2.2, mat='white', roof=0.2)
        pump_h((38.5, 6, 0), 0, 0.8)
        pipe([(36, 4.9, 2.2), (36, 2.8, 2.6), (48, 2.8, 2.6)], 0.08, 'pipe_w', seg=10, bend=0.3, flow='water')
        cabinet((30, -2.4, 0), (3.0, 0.6, 2.1))
        stack_light((37, -1.0, 2.3))
    # quench tube, laying head, coil conveyor and coils
    with ctx(asset='CL-01', unit='CL-01'):
        cyl((49, 0, 1.0), (62, 0, 1.0), 0.32, 'stainless', seg=20, heat='quench')
        for x in range(50, 62, 2):
            box((x, 0, 0), (0.2, 0.5, 0.68), 'struct', bevel=0)
        lathe((62.4, 0, 1.6), [(0.15, 0), (0.6, 0.3), (0.9, 0.9), (0.9, 1.2)], 'machine', ax=(1, 0, -0.3), seg=24, cap0=True, cap1=True)
        box((63.4, 0, 0), (1.6, 1.6, 1.4), 'dark', bevel=0.04)
        box((69, 0, 0), (9, 2.2, 0.6), 'dark', bevel=0.03)
        for k in range(7):
            x = 65 + k * 1.2
            lathe((x, 0, 0.62), [(0.95, 0), (0.95, 0.06), (0.7, 0.06), (0.7, 0)], 'alum', seg=24, cap0=False)
        rod_coil((75, 0), r=1.5, h=1.6, mat='alum')
        for (x, y) in ((78, -3.5), (75, -4.2), (72, -4.0)):
            rod_coil((x, y), r=1.3, h=1.3, mat='alum')
        cabinet((66, -1.8, 0), (1.4, 0.5, 2.0))
    with ctx(asset='RDV-01', unit='RDV-01'):
        mast((57, -2.2), (57, -0.7, 3.2))
        camera((57, -0.7, 3.2), (57, 0, 1.2), fov=0.4)
    with ctx(asset='SFV-01', unit='SFV-01'):
        box((5, -6.4, 0), (0.12, 0.12, 6), 'struct', bevel=0)
        camera((5, -6.2, 6.1), (4, -1, 0), fov=1.0, size=1.3)


# ---------------------------------------------------------------- aluminium drawing and stranding
STR = [('ST-01', -3.0), ('ST-02', 4.0), ('ST-03', 11.0)]
RBD = [('RBD-01', -14.0), ('RBD-02', -9.5)]


def area_strand():
    ground(-12, -24, 56, 22)
    shed(-4, -17, 48, 15, 10, 'str', doors=(('e', 0, 4, 5),), crane=True)
    for (a, y) in RBD:
        with ctx(asset=a, unit=a):
            rod_coil((-1.5, y), mat='alum')
            draw_machine(1.0, y, ln=7.0, wire='alum', anneal=False)
            line([(-1.0, y, 1.3), (1.0, y, 1.6), (10.0, y, 1.6)], 0.03, 'alum', flow='wire')
            stack_light((1.2, y - 1.1, 1.56))
    with ctx(asset='AF-01', unit='AF-01'):
        box((26, -12, 0), (8.4, 5.4, 0.2), 'dark', bevel=0.02)
        furnace_box((26, -12, 0.2), (8, 5, 3.2), casing='machine2', lining='refractory', heat_shell='afshell', heat_in='age', t=0.18)
        with ctx(cut='inner', heat='age'):
            for k in range(3):
                cyl((23.8 + k * 2.2, -13.0, 1.1), (23.8 + k * 2.2, -11.0, 1.1), 0.85, 'alum', seg=20)
        box((26, -12, 3.4), (2.0, 1.2, 0.6), 'blue', bevel=0.04)
        cabinet((31.5, -12, 0), (1.2, 1.4, 2.2), face=1)
        for (x, y) in ((19, -14.5), (21, -14.5), (19, -9.5)):
            cyl((x, y - 0.6, 1.0), (x, y + 0.6, 1.0), 0.9, 'alum', seg=20)
            box((x, y, 0), (1.6, 1.4, 0.12), 'wood', bevel=0)
    for i, (a, y) in enumerate(STR):
        with ctx(asset=a, unit=a):
            drum((0, y), r=1.1, w=0.9, core='alum')
            for j, (x0, x1) in enumerate(((3, 9), (10, 16), (17, 23))):
                cage(x0, x1, y, wire='alum', spin=f'x:{0.6 + 0.15 * i if j % 2 == 0 else -(0.6 + 0.15 * i)}', name=f'{a}.cage{j}')
                box((x1 + 0.6, y, 0), (0.6, 1.0, ZC + 0.6), 'dark', bevel=0.03)
                lathe((x1 + 0.45, y, ZC + 0.4), [(0.08, 0), (0.25, 0), (0.25, 0.3), (0.08, 0.3)], 'steel', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
            capstan((28, y), r=1.4, spin='z:-0.6', name=f'{a}.capstan')
            line([(0.8, y, ZC + 0.4), (36.0, y, ZC + 0.4)], 0.06, 'alum', flow='wire')
            cabinet((26, y - 1.6, 0), (1.0, 0.5, 1.9))
            stack_light((28.6, y + 1.2, ZC - 0.1 + 0.06))
        with ctx(asset='DW-01', unit='DW-01'):
            drum((36, y), r=1.6, w=1.4, core='alum', spin='z:-0.25', name=f'DW-01.{i}')
            box((33.4, y, 0), (0.8, 2.2, 1.0), 'machine', bevel=0.03)
            box((33.4, y, 1.0), (0.3, 2.0, 0.6), 'gearbox', bevel=0.02)
            cabinet((36, y - 1.8, 0), (1.0, 0.5, 1.8))
        with ctx(asset='STV-01', unit='STV-01'):
            mast((23.6, y - 2.0), (23.6, y - 0.6, 3.0))
            camera((23.6, y - 0.5, 3.0), (23.8, y, ZC + 0.4), fov=0.4)
    with ctx(asset='CTL-01', unit='CTL-01'):
        hut((42, -12, 0), (8, 6, 3.4))
        box((40, -14.6, 0), (2.4, 0.6, 2.2), 'blue', bevel=0.04)     # tensile tester
        cyl((40, -14.6, 2.2), (40, -14.6, 3.0), 0.08, 'chrome', seg=8)


# ---------------------------------------------------------------- copper drawing, bunching and compacting
CUL = [('CRB-01', -9.0), ('MWD-01', -3.0), ('MWD-02', 3.0)]


def area_draw():
    ground(-14, -20, 46, 22)
    shed(-6, -12, 38, 14, 9, 'drw', doors=(('w', 0, 4, 4.5),), crane=True)
    for i, (a, y) in enumerate(CUL):
        with ctx(asset=a, unit=a):
            if i == 0:
                rod_coil((-3.5, y), mat='copper')
            else:
                for k in range(8):
                    xx, yy = -4.6 + (k % 4) * 1.1, y - 0.6 + (k // 4) * 1.2
                    lathe((xx, yy, 0), [(0.2, 0), (0.45, 0), (0.45, 0.06), (0.32, 0.06), (0.32, 0.54), (0.45, 0.54), (0.45, 0.6), (0.2, 0.6)], 'steel', seg=20, cap1=True)
                    lathe((xx, yy, 0.06), [(0.42, 0), (0.42, 0.48)], 'copper', seg=20)
            ln = 8.0 if i else 7.0
            draw_machine(0.0, y, ln=ln, wire='copper')
            line([(-2.5, y, 1.2), (0.0, y, 1.6), (ln + 4.4, y, 1.6)], 0.05 if i else 0.04, 'copper', flow='wire')
            tank_v((4, y + 2.6, 0), 0.6, 1.2, mat='white', roof=0.15)
            stack_light((ln - 0.4, y - 1.0, 1.56))
    with ctx(unit='drw', asset=None):
        tank_v((24, -6, 0), 1.6, 2.6, mat='white', roof=0.3)
        pump_h((27, -6, 0), 0, 0.9)
        pump_h((27, -4.6, 0), 0, 0.9, mat='teal')
        pipe([(24, -4.4, 2.8), (24, 0, 4.2), (4, 0, 4.2)], 0.1, 'pipe_w', seg=10, bend=0.5, flow='water')
        for (a, y) in CUL:
            pipe([(4.0, y + 1.2, 4.2), (4.0, y + 1.2, 1.5)], 0.06, 'pipe_w', seg=8)
        cyl((4, -8.0, 4.2), (4, 2.0, 4.2), 0.1, 'pipe_w', seg=10)
    with ctx(asset='BN-01', unit='BN-01'):
        drum((-3, 10), r=0.7, w=0.6, flange='machine2', core='copper')
        box((3, 10, 0), (5, 2.6, 0.6), 'machine', bevel=0.05)
        for xx in (0.6, 5.4):
            box((xx, 10, 0.6), (0.4, 2.4, 1.8), 'machine', bevel=0.04)
        box((3, 10, 2.4), (5, 2.6, 0.12), 'blue', bevel=0.03)
        with cover((0, -1, 0)):
            box((3, 8.72, 0.6), (4.4, 0.04, 1.8), 'glass', bevel=0)
        box((3, 11.28, 0.6), (4.4, 0.04, 1.8), 'machine', bevel=0)
        with ctx(spin='x:6', origin=(3, 10, 1.3), name='BN-01.bow'):
            pts = [(1 + 4 * s, 10 + 0.9 * math.sin(PI * s), 1.3) for s in [k / 12 for k in range(13)]]
            emit(g_sweep([V(p) for p in pts], 0.05, 8, bend=0.3), 'stainless')
            cyl((0.8, 10, 1.3), (5.2, 10, 1.3), 0.06, 'chrome', seg=10)
        with ctx(cut='inner'):
            cyl((3, 9.5, 1.3), (3, 10.5, 1.3), 0.55, 'copper', seg=20)
        motor((6.2, 10, 0.7), (1, 0, 0), 0.9, 0.3, 'blue')
        stack_light((5.2, 8.9, 2.52))
    with ctx(asset='CS-01', unit='CS-01'):
        drum((9, 10), r=1.0, core='copper')
        for j, (x0, x1) in enumerate(((12, 17), (18.5, 23.5))):
            cage(x0, x1, 10, r=1.0, mat='orange', wire='copper', spin=f'x:{0.9 if j == 0 else -0.9}', name=f'CS-01.cage{j}')
        box((25, 10, 0), (1.2, 1.4, 2.0), 'dark', bevel=0.04)
        capstan((28.5, 10), r=1.2, spin='z:-0.6', name='CS-01.capstan')
        drum((34, 10), r=1.4, w=1.2, core='copper', spin='z:-0.25', name='CS-01.takeup')
        line([(9.8, 10, ZC + 0.4), (34, 10, ZC + 0.4)], 0.08, 'copper', flow='wire')
        stack_light((28.5, 11.3, ZC))


# ---------------------------------------------------------------- LV insulation lines
EXL = [('EX-01', -6.0, 'blue', 'core_b'), ('EX-02', 0.0, 'band', 'core'), ('EX-03', 6.0, 'band', 'core')]


def area_insul():
    ground(-12, -22, 50, 16)
    shed(-4, -15, 42, 9, 9, 'ins', doors=(('e', -12, 4, 4.5),), crane=True)
    for i, (a, y, col, core) in enumerate(EXL):
        with ctx(asset=a, unit=a):
            drum((-1, y), r=1.0, core='copper')
            box((3, y, 0), (1.2, 1.0, ZC - 0.2), 'machine', bevel=0.04)
            box((3, y, ZC - 0.2), (1.0, 0.8, 0.6), 'orange', bevel=0.04, heat='pre')
            extruder((6, y), ln=2.6, r=0.24, mat=col, heat='ext', dryer=(i == 1))
            trough(8, 24, y, heat='trough')
            ring_station(25.4, y, mat='orange')
            box((27.4, y, 0.2), (1.4, 0.9, 1.6), 'red', bevel=0.05)
            capstan((31, y), r=0.9, spin='z:-1.0', name=f'{a}.capstan')
            drum((37, y), r=1.3, w=1.1, core=core, spin='z:-0.4', name=f'{a}.takeup')
            line([(-0.2, y, ZC), (5.4, y, ZC)], 0.05, 'copper', flow='wire')
            line([(6.6, y, ZC), (37, y, ZC)], 0.08, core, flow='core')
            cabinet((29, y - 1.4, 0), (1.6, 0.5, 2.0))
            stack_light((6.6, y - 0.7, ZC + 0.5))


# ---------------------------------------------------------------- CCV line
CAT = [(4 + 70 * (k / 24), 0.0, 15.5 - 14 * (k / 24) ** 1.5) for k in range(25)]
ZONES = [(0, 4, 'z1'), (4, 8, 'z2'), (8, 12, 'z3'), (12, 16, 'z4')]


def tower(x0, y0, x1, y1, h, floor):
    for x in (x0, x1):
        for y in (y0, y1):
            box((x, y, 0), (0.4, 0.4, h), 'struct', bevel=0.02)
    for z in (floor, h):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.25), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.25), 'concrete', bevel=0.02)
        handrail((x0, y0), (x1, y0), z)
    for (a, b) in (((x0, y0), (x1, y0)), ((x0, y1), (x1, y1))):
        beam((a[0], a[1], 0.3), (b[0], b[1], floor - 0.3), 0.12, 'struct')
        beam((a[0], a[1], floor + 0.3), (b[0], b[1], h - 0.3), 0.12, 'struct')
    # stair
    for k in range(12):
        box((x0 - 1.0, y0 + 0.4 + k * 0.45, k * floor / 12), (1.0, 0.35, 0.06), 'struct', bevel=0)


def area_ccv():
    ground(-20, -16, 96, 16)
    shed(-14, -10, 90, 10, 20, 'ccv', doors=(('w', 0, 4, 5),))
    with ctx(asset='CCV-EXT', unit='CCV-EXT'):
        drum((-12, 0), r=1.6, w=1.3, core='copper')
        capstan((-7.5, 0), r=1.1, spin='z:-0.4', name='CCV.capstan')
        tower(-3, -3, 5, 3, 14, 7)
        lathe((-2.8, 0, 15.4), [(0.1, -0.1), (0.7, -0.1), (0.7, 0.1), (0.1, 0.1)], 'steel', ax=(0, 1, 0), seg=24, cap0=True, cap1=True)
        line([(-11, 0, 2.6), (-7.5, 0, 2.2), (-3.4, 0, 15.0), (-2.8, 0, 16.1), (3.4, 0, 15.5)], 0.06, 'copper', flow='wire')
        lathe((2.2, 0, 15.5), [(0.3, 0), (0.7, 0.3), (0.7, 1.4), (0.3, 1.8)], 'stainless', ax=(1, 0, 0), seg=24, cap0=True, cap1=True, heat='melt')
        for (dy, r, col, dz) in ((-4.2, 0.36, 'band', 0.0), (3.2, 0.22, 'blue', 0.0), (-3.0, 0.22, 'blue', 0.9)):
            sg = 1 if dy > 0 else -1
            lathe((2.8, 0.4 * sg, 15.5 + dz), [(r, 0), (r, abs(dy))], 'stainless', ax=(0, sg, 0), seg=18, heat='melt')
            for k in range(3):
                lathe((2.8, (0.8 + k * abs(dy) * 0.25) * sg, 15.5 + dz), [(r + 0.1, 0), (r + 0.1, 0.4)], 'copper', ax=(0, sg, 0), seg=18, cap0=True, cap1=True, heat='melt')
            box((2.8, dy + sg * 0.9, 14.3 + dz - 0.5), (1.1, 1.4, 1.4), col, bevel=0.05)
            lathe((2.8, dy - sg * 0.4, 15.9 + dz), [(0.1, 0), (0.45, 0.6), (0.45, 1.1), (0.0, 1.12)], 'white', seg=18)
        cabinet((1, -2.4, 14), (1.4, 0.5, 1.9))
        stack_light((2.8, -2.4, 16.0))
    for k in range(len(CAT) - 1):
        z = next((zz for zz in ZONES if zz[0] <= k < zz[1]), None)
        a = 'CCV-TUBE' if z else 'CCV-COOL'
        hk = z[2] if z else 'cool'
        p0, p1 = V(CAT[k]), V(CAT[k + 1])
        d = p1 - p0
        r = 0.55 if z else 0.48
        with ctx(asset=a, unit=a):
            if z:
                with cover((0, -1, 0)):
                    emit(g_lathe(p0, [(r, 0), (r, d.length)], d, 20, a0=-PI / 2, a1=PI / 2), 'furnace', heat=hk)
                emit(g_lathe(p0, [(r, 0), (r, d.length)], d, 20, a0=PI / 2, a1=3 * PI / 2), 'furnace', heat=hk)
                emit(g_lathe(p0, [(r + 0.06, 0), (r + 0.06, 0.12)], d, 20, cap0=True, cap1=True), 'struct', heat=hk)
                with ctx(cut='inner', heat=hk):
                    emit(g_sweep([p0, p1], 0.12, 10, caps=True), 'hot')
            else:
                emit(g_lathe(p0, [(r, 0), (r, d.length)], d, 20), 'pipe_w', heat=hk)
                emit(g_lathe(p0, [(r + 0.05, 0), (r + 0.05, 0.12)], d, 20, cap0=True, cap1=True), 'struct', heat=hk)
            if k % 2 == 0:
                box((CAT[k][0], 0, 0), (0.3, 0.3, CAT[k][2] - r), 'struct', bevel=0.01)
                box((CAT[k][0], 0, CAT[k][2] - r - 0.2), (0.4, 1.4, 0.2), 'struct', bevel=0)
    with ctx(asset='CCV-COOL', unit='CCV-COOL'):
        box((75, 0, 0), (2, 2, 2.4), 'dark', bevel=0.04)
        box((79, 0, 0.3), (3.4, 1.4, 0.8), 'green', bevel=0.04)
        for zz in (1.15, 1.65):
            box((79, 0, zz), (3.2, 1.0, 0.18), 'black', bevel=0.05, flow='core' if zz < 1.5 else None)
        box((79, 0, 1.85), (3.4, 1.4, 0.5), 'green', bevel=0.04)
        drum((86, 0), r=1.9, w=1.5, core='core', spin='z:-0.15', name='CCV.takeup')
        line([(74, 0, 1.4), (86, 0, 1.4)], 0.1, 'core', flow='core')
        cabinet((82, -1.8, 0), (1.2, 0.5, 2.0))
    with ctx(asset='CCV-TUBE', unit='CCV-TUBE'):
        tank_v((14, 7, 0), 1.0, 5.0, mat='white', roof=0.6, legs=0.3)
        pipe([(14, 6, 5.5), (14, 1, 9), (14, 0.4, 13.0)], 0.08, 'pipe_g', seg=10, bend=0.8, flow='gas')
        cabinet((20, -2.2, 0), (2.4, 0.6, 2.1))
    with ctx(unit='CCV-EXT', asset=None):
        hut((-8, -7, 0), (6, 4, 3))


# ---------------------------------------------------------------- laying-up, armouring and sheathing
FL = {'lu': -12.0, 'sh1': -4.0, 'ar': 4.0, 'sh2': 12.0}


def area_finish():
    ground(-14, -22, 50, 22)
    shed(-6, -16, 42, 16, 10, 'fin', doors=(('w', 0, 4, 5),), crane=True)
    y = FL['lu']
    with ctx(asset='LU-01', unit='LU-01'):
        for (x, dy) in ((-2, -1.4), (1, 0), (4, 1.4)):
            drum((x, y + dy), r=1.0, core='core')
        box((8.5, y, 0), (1, 1.2, ZC + 0.4), 'dark', bevel=0.04)
        lathe((8.3, y, ZC + 0.6), [(0.05, 0), (0.3, 0), (0.3, 0.4), (0.05, 0.4)], 'steel', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
        for x in (12, 24):
            box((x, y, 0), (1.2, 3.6, 0.6), 'green', bevel=0.04)
            for s in (-1, 1):
                box((x, y + s * 1.5, 0.6), (1.0, 0.5, 1.8), 'green', bevel=0.04)
            lathe((x - 0.2, y, 2.4), [(1.9, 0), (2.1, 0), (2.1, 0.4), (1.9, 0.4)], 'green', ax=(1, 0, 0), seg=32, cap0=True, cap1=True)
        with ctx(spin='x:0.5', origin=(18, y, 2.4), name='LU-01.cradle'):
            for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                cyl((12.6, y + a * 1.4, 2.4 + b * 1.4), (23.4, y + a * 1.4, 2.4 + b * 1.4), 0.1, 'green', seg=10)
            for x in (12.6, 23.4):
                lathe((x - 0.1, y, 2.4), [(1.7, 0), (1.9, 0), (1.9, 0.2), (1.7, 0.2)], 'green', ax=(1, 0, 0), seg=28, cap0=True, cap1=True)
            lathe((18, y - 0.7, 2.4), [(0.12, 0), (1.25, 0), (1.25, 0.06), (0.8, 0.06), (0.8, 1.34), (1.25, 1.34), (1.25, 1.4), (0.12, 1.4)], 'wood', ax=(0, 1, 0), seg=24, cap0=True, cap1=True)
            lathe((18, y - 0.64, 2.4), [(1.0, 0), (1.0, 1.28)], 'core', ax=(0, 1, 0), seg=24)
        line([(0, y, ZC + 0.6), (8.5, y, ZC + 0.6), (12.6, y, 2.4)], 0.09, 'core', flow='core')
        cabinet((10, y - 2.6, 0), (1.6, 0.5, 2.0))
    for a, y in (('SH-01', FL['sh1']), ('SH-02', FL['sh2'])):
        with ctx(asset=a, unit=a):
            drum((-1, y), r=1.4, w=1.2, core='core')
            extruder((6, y), ln=3.0, r=0.3, mat='band', heat='sh')
            trough(8, 26, y, heat='trough')
            ring_station(27.4, y, r0=0.3, r1=0.6, mat='orange')
            capstan((33, y), r=1.0, spin='z:-0.6', name=f'{a}.capstan')
            drum((39, y), r=1.8, w=1.4, core='black', spin='z:-0.2', name=f'{a}.takeup')
            line([(0.2, y, ZC), (39, y, ZC)], 0.13, 'black', flow='core')
            cabinet((31, y - 1.6, 0), (1.6, 0.5, 2.0))
            stack_light((6.6, y - 0.7, ZC + 0.5))
    y = FL['ar']
    with ctx(asset='AR-01', unit='AR-01'):
        drum((-1, y), r=1.4, w=1.2, core='black')
        cage(4, 16, y, r=1.6, mat='orange', wire='steel', n=10, spin='x:0.5', name='AR-01.cage')
        box((17.2, y, 0), (0.8, 1.2, ZC + 0.6), 'dark', bevel=0.04)
        capstan((25, y), r=1.8, spin='z:-0.3', name='AR-01.bull')
        drum((34, y), r=1.8, w=1.4, core='black', spin='z:-0.2', name='AR-01.takeup')
        line([(0.2, y, ZC + 0.4), (34, y, ZC + 0.4)], 0.12, 'black', flow='core')
        cabinet((20, y - 1.8, 0), (1.6, 0.5, 2.0))
    y = FL['sh2']
    with ctx(asset='CSV-01', unit='CSV-01'):
        box((29.6, y, 0), (1.4, 1.4, ZC - 0.85), 'dark', bevel=0.04)
        lathe((29.15, y, ZC), [(0.35, 0), (0.8, 0), (0.8, 0.9), (0.35, 0.9)], 'machine', ax=(1, 0, 0), seg=32, cap0=True, cap1=True)
        lathe((29.15, y, ZC), [(0.35, 0.9), (0.35, 0)], 'machine', ax=(1, 0, 0), seg=32)
        for (dz, dy) in ((0, -1), (0, 1), (1, 0)):
            camera((30.2, y + dy * 0.62, ZC + dz * 0.62), (30.2, y, ZC), fov=0.4, size=0.5, cone=False)
        cabinet((29.6, y + 2.2, 0), (1.0, 0.6, 1.8), face=1)


# ---------------------------------------------------------------- routine test, packing and drum yard
YARD = [(20 + k * 3.6, 2 + r * 3.4) for r in range(4) for k in range(8)]


def area_dispatch():
    ground(-10, -18, 66, 22, roads=((48, -7, 66, -1),))
    shed(-4, -13, 16, 10, 9, 'dsp', doors=(('e', 4, 4, 4.5),))
    with ctx(asset='HV-01', unit='HV-01'):
        pts = [(0, -11), (12, -11), (12, -3), (0, -3)]
        for (a, b) in zip(pts, pts[1:] + pts[:1]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2))
            for k in range(n):
                xx, yy = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
                box((xx, yy, 0), (0.08, 0.08, 2.2), 'yellow', bevel=0)
            cyl((a[0], a[1], 2.2), (b[0], b[1], 2.2), 0.04, 'yellow', seg=6)
            emit(g_box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1), (abs(b[0] - a[0]) + 0.02, abs(b[1] - a[1]) + 0.02, 2.0), 0), 'fov')
        box((3, -8, 0), (2.4, 2.4, 2.0), 'xfmr', bevel=0.06)
        lathe((3, -8, 2.0), [(0.4, 0)] + [((0.62 if k % 2 else 0.45), 0.15 + k * 0.15) for k in range(20)] + [(0.3, 3.2)], 'porcelain', seg=18)
        lathe((3, -8, 5.2), [(0.2, -0.3), (0.6, -0.25), (0.95, 0), (0.6, 0.25), (0.2, 0.3)], 'chrome', seg=24, cap0=True, cap1=True)
        drum((8.5, -7), r=1.8, w=1.4, core='black')
        pipe([(3.9, -8, 5.2), (7, -7.6, 4.2), (8.5, -6.2, 2.4)], 0.04, 'copper', seg=6, bend=0.6)
        hut((6, -1, 0), (5, 2.6, 2.8))
        stack_light((12, -11, 2.2))
    with ctx(asset='LAB-01', unit='LAB-01'):
        hut((27, -9, 0), (10, 6, 3.4))
    with ctx(asset='PK-01', unit='PK-01'):
        for k, (x, y) in enumerate(((1.5, 5), (5.5, 5), (9.5, 5))):
            drum((x, y), r=1.6, w=1.4, flange='wood' if k < 2 else 'carton', core='black' if k < 2 else 'wood', stand=False)
        box((5.5, 8.4, 0), (8, 1.4, 1.0), 'wood', bevel=0.03)
        cabinet((12.5, 8.6, 0), (1.0, 0.6, 1.6), face=-1)
    with ctx(asset='YD-01', unit='YD-01'):
        for k, (x, y) in enumerate(YARD):
            drum((x, y), r=1.3 + (k % 3) * 0.15, w=1.1, flange='wood' if k % 5 else 'carton', core='black', stand=False)
        # truck at the loading bay with two drums
        box((52, -4, 0.6), (8, 2.5, 0.4), 'dark', bevel=0.04)
        box((52, -4, 1.0), (8, 2.5, 0.12), 'steel', bevel=0.02)
        box((57.4, -4, 0.6), (2.2, 2.4, 2.4), 'blue', bevel=0.2, segs=2)
        box((58.5, -4, 1.9), (0.06, 2.1, 0.9), 'glass', bevel=0)
        for dx in (48.8, 50.2, 56.8):
            cyl((dx, -5.25, 0.5), (dx, -2.75, 0.5), 0.5, 'black', seg=16)
        for x in (50, 53.2):
            drum((x, -4), r=1.2, w=1.0, core='black', stand=False, z0=1.12)
        forklift((44, 0.0), PI / 2)
    with ctx(asset='DWV-01', unit='DWV-01'):
        for (x, y) in ((18, 0), (46, 0), (46, 15)):
            cyl((x, y, 0), (x, y, 7), 0.12, 'steel', seg=10)
            camera((x, y, 7.2), (33, 8, 0), fov=0.9, size=1.3, cone=False)


# ---------------------------------------------------------------- utilities
def area_util():
    ground(-14, -14, 44, 14)
    with ctx(asset='CMP-01', unit='CMP-01', heat='comp'):
        box((3, 0, 0), (16, 9, 0.2), 'concrete', bevel=0.02, heat=None)
        for x in (-2, 2.5, 7):
            with xf((x, -1, 0.2), 0, 1.3):
                compressor((0, 0, 0))
        tank_v((7, 3.2, 0.2), 0.9, 3.4, mat='white', roof=0.4, legs=0.3)
        pipe([(-3, 1.2, 2.6), (9, 1.2, 2.6), (9, 3.2, 3.8), (11, 3.2, 3.8)], 0.1, 'pipe_a', seg=10, bend=0.4, flow='air', heat=None)
        for x in (-2, 2.5, 7):
            pipe([(x + 1.4, 0.0, 1.9), (x + 1.4, 1.2, 2.6)], 0.07, 'pipe_a', seg=8, bend=0.2, heat=None)
    with ctx(asset='CHL-01', unit='CHL-01'):
        box((20, 0.5, 0), (8, 9, 0.15), 'concrete', bevel=0.02)
        for (x, y) in ((17, -2), (17, 3)):
            chiller((x, y, 0.15), s=1.1)
        ct_cells((26, 7), 2, name='CHL-01.ct')
        pipe([(23.2, 0.5, 1.0), (24, 0.5, 2.0), (24, 4.4, 3.0)], 0.12, 'pipe_w', seg=10, bend=0.5, flow='chw')
        pipe([(16, -2.5, 0.98), (14, -2.5, 0.98), (14, -2.5, 3.6), (11, -2.5, 3.6)], 0.12, 'pipe_w', seg=10, bend=0.4, flow='chw')
    with ctx(asset='N2-01', unit='N2-01'):
        box((-4, -6.5, 0), (7, 4, 0.15), 'concrete', bevel=0.02)
        for (x, y) in ((-6, -7), (-4.6, -7)):
            tank_v((x, y, 0.15), 0.55, 3.2, mat='pipe_w', roof=0.3, legs=0.2)
        tank_v((-1.5, -7, 0.15), 0.9, 3.8, mat='white', roof=0.5, legs=0.3)
        box((-5.3, -4.8, 0.15), (3.2, 1.4, 1.6), 'blue', bevel=0.05)
        pipe([(-6, -7, 3.9), (-6, -7, 4.3), (-1.5, -7, 4.3), (-1.5, -7, 4.6)], 0.06, 'pipe_g', seg=8, bend=0.2)
        pipe([(-1.5, -6.1, 1.5), (-1.5, -2.0, 1.5), (-1.5, -2.0, 3.2), (-9, -2.0, 3.2)], 0.07, 'pipe_g', seg=8, bend=0.3, flow='gas')
    with ctx(asset='TR-01', unit='TR-01'):
        box((32.5, -3, -0.01), (12, 9, 0.06), 'gravel', bevel=0)
        transformer((30, -5, 0), s=1.5)
        transformer((35, -5, 0), s=1.5)
        switchgear((29.5, 1.5, 0), n=8)
        for x in (30, 35):
            pipe([(x, -3.4, 0.4), (x, 0.3, 0.4)], 0.1, 'black', seg=8)


# ---------------------------------------------------------------- areas and preview views
AREAS = {
    'ccr': (area_ccr, {'overview': ((-20, -60, 40), (36, 0, 1), 30, (True,)), 'caster': ((10, -14, 8), (18, 0, 2.5), 34, (True,))}),
    'strand': (area_strand, {'overview': ((-18, -50, 36), (22, -1, 1), 30, (True,)), 'cages': ((2, -14, 7), (12, -3, 1.5), 34, (True,))}),
    'draw': (area_draw, {'overview': ((-18, -38, 30), (15, 0, 1), 30, (True,)), 'bunch': ((0, 1, 6), (8, 10, 1.3), 34, (True,))}),
    'insul': (area_insul, {'overview': ((-14, -40, 28), (17, -3, 1), 30, (True,)), 'ext': ((0, -16, 6), (6, -6, 1.2), 34, (True,))}),
    'ccv': (area_ccv, {'overview': ((-10, -70, 40), (37, 0, 6), 30, (True,)), 'head': ((-10, -16, 20), (2, 0, 14), 34, (True,))}),
    'finish': (area_finish, {'overview': ((-16, -48, 34), (17, 0, 1), 30, (True,)), 'twister': ((4, -24, 7), (16, -12, 2), 34, (True,))}),
    'dispatch': (area_dispatch, {'overview': ((-14, -50, 36), (26, 0, 1), 30, (True,))}),
    'util': (area_util, {'overview': ((-14, -38, 26), (14, 0, 1), 30, (True,))}),
}


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = args[args.index('--area') + 1] if '--area' in args else 'ccr'
    fn, views = AREAS[area]
    run(fn, views, f'cables-{area}.glb')
