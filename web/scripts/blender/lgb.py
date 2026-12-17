"""LGB chain and sprocket plants: the 3D twin models, built with Blender (bpy), one GLB per area for the web viewer.

    python web/scripts/blender/lgb.py --area ht --out web/public/models/lgb-ht.glb [--pack] [--renders DIR]

Areas (same layout and asset ids as the old procedural twin, lgb-twin.jsx; ids from demos/lgb.js):
  ht         Annur heat treatment: sealed quench furnace HTF-01 and mesh belt line HTF-02
  assembly   Annur chain assembly line 3: CA-03, cameras VIS-SEA-01 and VIS-ASM-01, gauge PG-01
  sprocket   Vallam Vadagal sprocket line 1: hobbers (HB-11 connected), induction IH-04, camera VIS-SPR-01
  press      Pongalur fine blanking press FB-07 and plate camera VIS-BLA-01
  forging    LGB Forge cell 3: billet heater BH-03, forging and trim presses, camera VIS-FOR-01
  utilities  Annur utilities: AC-01/02, CH-01, CT-01, INC-01, TR-01, DG-01, rooftop solar PV-01
  bawal      Bawal kit packing (VIS-KIT-01) and the 11 kV substation (INC-B1, TR-B2)
Cutaway opens the buildings, the furnace chambers (lining, radiant tubes, glowing load, quench oil), the billet
heater coils, the machine guards and the press crowns.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, xf, beam, g_box, g_lathe  # noqa: E402
from shop_parts import (PI, cover, quad2, handrail, motor, pump_h, ground, shed, cabinet, stack_light, camera,  # noqa: E402
                        gantry, mast, belt_conveyor, tank_v, bin_, pallet, compressor, chiller, ct_cells, transformer,
                        switchgear, dg_set, run, walkway)


# ---------------------------------------------------------------- shared shop pieces
def furnace_box(c, s, casing='furnace', lining='refractory', heat_shell='shell', heat_in='zone', t=0.28, open_sides='sxyz'):
    """Insulated furnace chamber on base point c (x, y, z bottom), size s. Each wall is a cutaway cover: the steel
    casing outside and the refractory lining inside; walls facing the camera hide, the far ones show the lining.
    Corner angles and the hearth always stay."""
    x, y, z = c
    w, d, h = s
    faces = [((x, y - d / 2, z), (w, 0.08, h), (0, -1, 0)), ((x, y + d / 2, z), (w, 0.08, h), (0, 1, 0)),
             ((x - w / 2, y, z), (0.08, d, h), (-1, 0, 0)), ((x + w / 2, y, z), (0.08, d, h), (1, 0, 0))]
    for (cc, ss, n) in faces:
        with cover(n):
            box((cc[0] - n[0] * 0.04, cc[1] - n[1] * 0.04, cc[2]), (max(ss[0] - 0.02, 0.08), max(ss[1] - 0.02, 0.08), ss[2]), casing, bevel=0.02, heat=heat_shell)
            li = (cc[0] - n[0] * (t / 2 + 0.08), cc[1] - n[1] * (t / 2 + 0.08), cc[2] + t * 0.5)
            ls = (ss[0] - 2 * t if n[0] == 0 else t, ss[1] - 2 * t if n[1] == 0 else t, ss[2] - t)
            box(li, ls, lining, bevel=0, heat=heat_in)
            # stiffener ribs on the casing
            k = int((w if n[0] == 0 else d) / 0.9)
            for i in range(1, k):
                o = -((w if n[0] == 0 else d) / 2) + i * (w if n[0] == 0 else d) / k
                if n[0] == 0:
                    box((x + o, cc[1] + n[1] * 0.03, z), (0.08, 0.08, h), casing, bevel=0, heat=heat_shell)
                else:
                    box((cc[0] + n[0] * 0.03, y + o, z), (0.08, 0.08, h), casing, bevel=0, heat=heat_shell)
    with cover((0, 0, 1)):
        box((x, y, z + h), (w + 0.1, d + 0.1, 0.12), casing, bevel=0.03, heat=heat_shell)
        box((x, y, z + h - t * 0.8), (w - 2 * t, d - 2 * t, t * 0.8), lining, bevel=0, heat=heat_in)
    box((x, y, z), (w - 0.1, d - 0.1, t), 'firebrick', bevel=0, heat=heat_in)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((x + sx * (w / 2), y + sy * (d / 2), z), (0.16, 0.16, h + 0.1), 'struct', bevel=0.01)


def load_tray(at, n=(3, 3), mat='hot', heat='zone', s=0.3, h=0.35, inner=True):
    """Basket of parts (pins, bushes) on a grid tray."""
    x, y, z = at
    kw = dict(cut='inner') if inner else {}
    box((x, y, z), (n[0] * s + 0.15, n[1] * s + 0.15, 0.06), 'steel', bevel=0, heat=heat, **kw)
    for i in range(n[0]):
        for j in range(n[1]):
            cyl((x + (i - (n[0] - 1) / 2) * s, y + (j - (n[1] - 1) / 2) * s, z + 0.06), (x + (i - (n[0] - 1) / 2) * s, y + (j - (n[1] - 1) / 2) * s, z + 0.06 + h), s * 0.38, mat, seg=10, heat=heat, **kw)


def machine_guard(x0, x1, y0, y1, h, z=0.0, n_front=(0, -1, 0)):
    """Mesh guard with posts: the operator-side panel is a cutaway cover."""
    for (xx, yy) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        box((xx, yy, z), (0.06, 0.06, h), 'yellow', bevel=0)
    with cover(n_front):
        box(((x0 + x1) / 2, y0, z + 0.2), (x1 - x0 - 0.06, 0.02, h - 0.3), 'glass', bevel=0)
        box(((x0 + x1) / 2, y0, z + h - 0.05), (x1 - x0, 0.05, 0.05), 'yellow', bevel=0)
    box(((x0 + x1) / 2, y1, z + 0.2), (x1 - x0 - 0.06, 0.02, h - 0.3), 'glass', bevel=0)


def gear_disc(c, r, w, teeth=24, mat='steel', ax=(0, 0, 1), **kw):
    """Sprocket: disc with a hub, bore and teeth round the rim (axis vertical by default)."""
    x, y, z = c
    lathe((x, y, z), [(r * 0.22, 0), (r * 0.9, 0), (r * 0.9, w), (r * 0.22, w)], mat, seg=max(24, teeth), cap0=False, cap1=False, **kw)
    lathe((x, y, z), [(r * 0.22, w), (r * 0.22, 0)], mat, seg=16, **kw)
    lathe((x, y, z), [(r * 0.22, 0), (r * 0.9, 0)], mat, seg=max(24, teeth), **kw)
    lathe((x, y, z), [(r * 0.9, w), (r * 0.22, w)], mat, seg=max(24, teeth), **kw)
    for k in range(teeth):
        th = k * 2 * PI / teeth
        box((x + math.cos(th) * r * 0.95, y + math.sin(th) * r * 0.95, z), (r * 0.14, r * 0.09, w), mat, bevel=0, rotz=th, **kw)


# ---------------------------------------------------------------- heat treatment (Annur)
def sealed_quench(ox, oy):
    """HTF-01: charge car on rails, vestibule with the oil quench under it, heating chamber with radiant tubes and
    the recirculation fan, burner train, endo gas generator, oil cooler."""
    with ctx(asset='HTF-01', unit='htf-01'), xf((ox, oy, 0)):
        # heating chamber over its base
        box((0, 0, 0), (3.5, 3.3, 1.8), 'furnace', bevel=0.04, heat='shell')
        for k in range(4):
            box((-1.3 + k * 0.85, -1.66, 0.3), (0.5, 0.03, 1.2), 'dark', bevel=0)
        furnace_box((0, 0, 1.8), (3.4, 3.2, 2.4))
        with ctx(cut='inner', heat='zone'):
            for k in range(4):
                xx = -1.2 + k * 0.6
                for yy in (-1.05, 1.05):
                    pipe([(xx, yy, 2.25), (xx, yy, 3.8), (xx + 0.25, yy, 3.95), (xx + 0.5, yy, 3.8), (xx + 0.5, yy, 2.25)], 0.08, 'stainless', seg=10, bend=0.12)
            box((0, 0, 2.08), (2.2, 1.6, 0.12), 'firebrick', bevel=0)
        load_tray((0, 0, 2.2), n=(4, 3))
        load_tray((0, 0, 2.66), n=(4, 3))
        with ctx(spin='y:4', origin=(0.0, 0.0, 3.8), name='HTF-01.fan', cut='inner', heat='zone'):
            lathe((0, 0, 3.7), [(0.12, 0), (0.5, 0.05), (0.5, 0.15), (0.12, 0.2)], 'stainless', seg=18, cap0=True, cap1=True)
            for b in range(8):
                th = b * PI / 4
                box((math.cos(th) * 0.36, math.sin(th) * 0.36, 3.72), (0.3, 0.04, 0.16), 'stainless', bevel=0, rotz=th)
        motor((0.0, 0.0, 4.35), (0, 0, 1), 0.7, 0.26, 'blue')
        # burner train on the +y side
        for k in range(4):
            xx = -0.9 + k * 0.6
            cyl((xx, 1.65, 2.8), (xx, 2.05, 2.8), 0.16, 'orange', seg=12, heat='burner')
            cyl((xx, 2.05, 2.8), (xx, 2.2, 2.8), 0.1, 'steel', seg=10)
            pipe([(xx, 2.2, 2.8), (xx, 2.45, 2.8), (xx, 2.45, 3.4)], 0.04, 'pipe_g', seg=8, bend=0.1)
        cyl((-1.3, 2.45, 3.4), (1.2, 2.45, 3.4), 0.06, 'pipe_g', seg=10)
        pipe([(-1.3, 2.45, 3.4), (-1.7, 2.45, 3.4), (-1.7, 2.45, 5.6), (8.0, 2.45, 5.6), (8.0, 2.0, 2.7)], 0.07, 'pipe_g', seg=10, bend=0.4, flow='gas')
        # vestibule (load / unload chamber) with the quench oil under it
        box((-2.6, 0, 0), (1.9, 2.9, 0.15), 'dark', bevel=0.02)
        with cover((0, -1, 0)):
            box((-2.6, -1.42, 0.15), (1.8, 0.06, 3.05), 'furnace', bevel=0.02, heat='vest')
        with cover((-1, 0, 0)):
            box((-3.48, 0, 0.15), (0.06, 2.8, 1.75), 'furnace', bevel=0.02, heat='vest')
        with cover((0, 0, 1)):
            box((-2.6, 0, 3.2), (1.9, 2.9, 0.1), 'furnace', bevel=0.02, heat='vest')
        box((-2.6, 1.42, 0.15), (1.8, 0.06, 3.05), 'furnace', bevel=0.02, heat='vest')
        box((-3.48, 0, 1.9), (0.08, 2.8, 1.4), 'furnace', bevel=0.02, heat='vest')
        # outer door (lifted) with the flame curtain under it, door hoist frame
        box((-3.62, 0, 2.0), (0.14, 1.9, 1.5), 'steel', bevel=0.03, heat='vest')
        for yy in (-1.1, 1.1):
            box((-3.7, yy, 0.15), (0.14, 0.14, 4.4), 'struct', bevel=0.01)
        box((-3.7, 0, 4.5), (0.2, 2.4, 0.2), 'struct', bevel=0.01)
        cyl((-3.7, 0, 4.6), (-3.7, 0, 5.3), 0.1, 'chrome', seg=10)
        cyl((-3.68, -0.9, 1.75), (-3.68, 0.9, 1.75), 0.03, 'pipe_g', seg=8)
        with ctx(heat='burner'):
            for k in range(7):
                yy = -0.75 + k * 0.25
                lathe((-3.68, yy, 1.78), [(0.04, 0), (0.07, 0.12), (0.0, 0.28)], 'hot', seg=8)
        with ctx(cut='inner', heat='quench'):
            box((-2.6, 0, 0.18), (1.7, 2.7, 1.25), 'oil', bevel=0)
            box((-2.6, 0, 1.43), (1.4, 1.4, 0.06), 'steel', bevel=0)     # quench elevator
            for yy in (-0.6, 0.6):
                cyl((-2.6, yy, 1.49), (-2.6, yy, 3.0), 0.04, 'chrome', seg=8)
            for k in range(3):
                cyl((-2.6 + (k - 1) * 0.5, -1.2, 0.5), (-2.6 + (k - 1) * 0.5, -1.2, 1.3), 0.09, 'steel', seg=8)   # agitators
        load_tray((-2.6, 0, 1.49), n=(3, 3), mat='steel', heat='quench')
        # charge car on rails
        for yy in (-0.6, 0.6):
            box((-7.3, yy, 0), (3.8, 0.12, 0.16), 'steel', bevel=0)
        box((-6.6, 0, 0.16), (1.8, 1.6, 0.6), 'machine', bevel=0.04)
        box((-6.6, 0, 0.76), (1.5, 1.4, 0.12), 'dark', bevel=0.02)
        for xx in (-7.3, -5.9):
            for yy in (-0.6, 0.6):
                cyl((xx, yy - 0.08, 0.2), (xx, yy + 0.08, 0.2), 0.16, 'dark', seg=12)
        cabinet((-6.6, -1.4, 0), (0.7, 0.4, 1.1), mat='machine')
        load_tray((-6.6, 0, 0.88), n=(3, 3), mat='steel', heat=None, inner=False)
        load_tray((-6.6, 0, 1.3), n=(3, 3), mat='steel', heat=None, inner=False)
        # top platform and handrail over the chamber
        box((0.2, 0, 4.32), (3.8, 3.6, 0.08), 'struct', bevel=0, cut='cover')
        handrail((-1.7, -1.8), (2.1, -1.8), 4.4)
        # quench oil cooler and circulation pump
        box((6.2, 2.4, 0), (2.0, 1.0, 0.12), 'dark', bevel=0.02)
        for k in range(2):
            cyl((5.3, 2.2 + k * 0.4, 0.55), (7.1, 2.2 + k * 0.4, 0.55), 0.18, 'teal', seg=14, heat='quench')
        pump_h((4.4, 3.4, 0), 0, 0.8, mat='blue')
        pipe([(3.8, 3.4, 0.38), (-2.6, 3.4, 0.38), (-2.6, 1.5, 0.38)], 0.08, 'steel', seg=10, bend=0.3, flow='oil')
        cabinet((1.5, -2.6, 0), (2.4, 0.6, 2.1), mat='machine')
    # endo gas generator (retort cabinet with its flue)
    with ctx(asset='HTF-01', unit='htf-01'), xf((ox + 8, oy + 2, 0)):
        box((0, 0, 0), (2.4, 1.8, 0.12), 'dark', bevel=0.02)
        box((0, 0, 0.12), (2.2, 1.6, 2.5), 'machine2', bevel=0.05, heat='endo')
        box((0, -0.81, 1.5), (0.5, 0.02, 0.35), 'screen', bevel=0)
        for k in range(5):
            box((-0.6 + k * 0.25, -0.81, 0.4), (0.12, 0.02, 0.8), 'dark', bevel=0)
        lathe((0.5, 0.3, 2.62), [(0.22, 0), (0.22, 2.4), (0.28, 2.5), (0.28, 2.8)], 'steel', seg=12, heat='flue')
        cyl((-0.7, 0.4, 2.62), (-0.7, 0.4, 3.0), 0.1, 'steel', seg=10)


def mesh_belt(ox, oy):
    """HTF-02: loader, hardening furnace (muffle), oil quench, washer, tempering furnace and the mesh belt through
    them all; burners on the operator side, exhaust stack."""
    Z = 1.15
    with ctx(asset='HTF-02', unit='htf-02'), xf((ox, oy, 0)):
        # loader with skip and vibratory feeder
        box((-1.0, 0, 0), (2.2, 1.8, 0.9), 'machine', bevel=0.04)
        emit(g_frust(-1.0, 0, 0.9, 1.0, 0.9, 1.8, 1.5, 0.9), 'machine2')
        cabinet((-1.0, -1.5, 0), (1.0, 0.45, 1.6))
        # hardening furnace
        box((5.0, 0, 0), (9.2, 2.5, 1.0), 'dark', bevel=0.03)
        furnace_box((5.0, 0, 1.0), (9.0, 2.3, 1.7))
        with ctx(cut='inner', heat='zone'):
            box((5.0, 0, 1.45), (8.4, 1.4, 0.04), 'stainless', bevel=0)
            lathe((0.6, 0, 1.7), [(0.0, 0), (0.75, 0), (0.75, 8.8), (0.0, 8.8)], 'refractory', ax=(1, 0, 0), seg=16, a0=0, a1=PI)
        for k in range(6):
            xx = 1.6 + k * 1.4
            cyl((xx, -1.2, 1.9), (xx, -1.65, 1.9), 0.14, 'orange', seg=12, heat='burner')
            cyl((xx, -1.65, 1.9), (xx, -1.8, 1.9), 0.09, 'steel', seg=10)
            pipe([(xx, -1.8, 1.9), (xx, -1.95, 1.9), (xx, -1.95, 2.95)], 0.035, 'pipe_g', seg=8, bend=0.1)
        cyl((1.3, -1.95, 2.95), (8.9, -1.95, 2.95), 0.05, 'pipe_g', seg=10, flow='gas')
        lathe((5.0, 0, 2.82), [(0.3, 0), (0.3, 1.6), (0.36, 1.7), (0.36, 1.9)], 'steel', seg=14, heat='flue')
        # oil quench tank and elevator conveyor
        with cover((0, -1, 0)):
            box((10.8, -1.21, 0), (2.6, 0.06, 1.4), 'steel', bevel=0.02, heat='quench')
        box((10.8, 1.21, 0), (2.6, 0.06, 1.4), 'steel', bevel=0.02, heat='quench')
        for xx in (9.53, 12.07):
            box((xx, 0, 0), (0.06, 2.4, 1.4), 'steel', bevel=0.02, heat='quench')
        box((10.8, 0, 0), (2.5, 2.3, 1.1), 'oil', bevel=0, heat='quench')
        box((10.8, 0, 1.4), (2.7, 2.5, 0.06), 'struct', bevel=0, cut='cover')
        # washer and tempering furnace
        box((13.6, 0, 0), (2.6, 2.0, 2.0), 'stainless', bevel=0.05)
        box((13.6, -1.01, 0.5), (1.6, 0.02, 1.0), 'glass', bevel=0)
        cyl((13.6, 0.4, 2.0), (13.6, 0.4, 2.6), 0.12, 'steel', seg=10)
        box((18.2, 0, 0), (6.0, 2.3, 0.6), 'dark', bevel=0.03)
        furnace_box((18.2, 0, 0.6), (5.8, 2.2, 1.8), casing='machine2', heat_shell='tshell', heat_in='temper', t=0.18)
        lathe((18.2, 0, 2.48), [(0.22, 0), (0.22, 1.2)], 'steel', seg=12, heat='flue')
        cabinet((18.2, 1.6, 0), (1.6, 0.5, 2.0), face=1)
        # the mesh belt from the loader to the unloading table
        box((10.0, 0, Z - 0.03), (24.0, 1.2, 0.05), 'steel', bevel=0, flow='belt')
        for xx in (-2.0, 22.0):
            cyl((xx, -0.65, Z - 0.12), (xx, 0.65, Z - 0.12), 0.12, 'steel', seg=14)
        box((21.0, 0, 0), (2.2, 1.4, Z - 0.15), 'struct', bevel=0.02)
        # load on the belt: cold before, glowing inside, quenched after
        for k in range(12):
            xx = -1.8 + k * 0.55
            if xx > 0.4:
                break
            box((xx, 0, Z), (0.4, 1.0, 0.08), 'steel', bevel=0)
        with ctx(cut='inner', heat='zone'):
            for k in range(15):
                box((1.0 + k * 0.55, 0, Z), (0.4, 1.0, 0.08), 'hot', bevel=0)
        for k in range(10):
            box((15.6 + k * 0.6, 0, Z), (0.4, 1.0, 0.08), 'dark', bevel=0, cut='inner', heat='temper')
        for k in range(4):
            box((19.8 + k * 0.55, 0, Z), (0.4, 1.0, 0.08), 'dark', bevel=0)


def g_frust(x, y, z, bw, bd, tw, td, h):
    b = [(x - bw / 2, y - bd / 2, z), (x + bw / 2, y - bd / 2, z), (x + bw / 2, y + bd / 2, z), (x - bw / 2, y + bd / 2, z)]
    t = [(x - tw / 2, y - td / 2, z + h), (x + tw / 2, y - td / 2, z + h), (x + tw / 2, y + td / 2, z + h), (x - tw / 2, y + td / 2, z + h)]
    return [V(p) for p in b + t], [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None


def area_ht():
    ground(-22, -24, 36, 14, roads=((-22, 8.5, 36, 12.5),))
    shed(-12, -16, 26, 6, 9, 'ht', doors=(('w', -10, 4, 4.5), ('n', 18, 4, 4.5)), crane=True)
    walkway(-11.5, -6.6, 25.5, -3.6)
    sealed_quench(2, 0)
    mesh_belt(0, -10)
    with ctx(unit='ht', asset=None):
        for k in range(3):
            for j in range(k + 1):
                load_tray((-10, -2 + k * 1.6, 0.0 + j * 0.42), n=(3, 3), mat='steel', heat=None, inner=False)
        for (x, y) in ((23, -11), (23, -9.6), (23.2, -8.2)):
            bin_((x, y, 0))
        pallet((-10, -11), load='carton', h=0.7)


# ---------------------------------------------------------------- chain assembly line 3 (Annur)
def area_assembly():
    ground(-12, -13, 30, 12, roads=((-12, 7.5, 30, 10.5),))
    shed(-4, -6, 22, 5, 7, 'asm', doors=(('n', 18, 3.5, 4),))
    walkway(-3.5, -4.0, 21.5, -2.4)
    LEN = 14.0
    with ctx(asset='CA-03', unit='line'):
        # machine bed with leveling feet and the top plate
        box((LEN / 2, 0, 0), (LEN, 1.6, 0.86), 'machine', bevel=0.05)
        box((LEN / 2, 0, 0.86), (LEN + 0.1, 1.7, 0.06), 'steel', bevel=0.01)
        for k in range(8):
            box((0.4 + k * (LEN - 0.8) / 7, -0.81, 0.15), (1.2, 0.02, 0.55), 'machine2', bevel=0)
        for k in range(5):
            x = 1.5 + k * 2.4
            # C-frame press station with its hydraulic cylinder and a light guard
            box((x, 0.35, 0.92), (1.2, 0.5, 1.9), 'blue' if k % 2 else 'machine', bevel=0.05)
            box((x, 0.0, 2.45), (1.2, 1.0, 0.4), 'blue' if k % 2 else 'machine', bevel=0.05)
            cyl((x, -0.15, 2.85), (x, -0.15, 3.35), 0.17, 'steel', seg=16)
            cyl((x, -0.15, 2.45), (x, -0.15, 1.6), 0.06, 'chrome', seg=10)
            box((x, -0.15, 1.35), (0.3, 0.3, 0.25), 'dark', bevel=0.02)
            box((x, -0.15, 0.92), (0.5, 0.5, 0.1), 'dark', bevel=0.01)
            machine_guard(x - 0.62, x + 0.62, -0.75, 0.1, 1.5, z=0.92)
            # vibratory bowl feeder on its stand, track down to the station
            bx = x + 0.4
            box((bx, 1.45, 0), (0.6, 0.6, 1.55), 'struct', bevel=0.02)
            lathe((bx, 1.45, 1.55), [(0.2, 0), (0.25, 0.12), (0.45, 0.15), (0.48, 0.45), (0.5, 0.5)], 'stainless', seg=24, cap0=True)
            lathe((bx, 1.45, 1.55), [(0.46, 0.48), (0.42, 0.2), (0.0, 0.18)], 'stainless', seg=24)
            beam((bx - 0.2, 1.0, 2.0), (x + 0.15, 0.55, 1.35), 0.08, 'stainless')
            stack_light((x + 0.5, 0.55, 2.85))
        # the chain running through the stations to the reel (stripes move with the line)
        box((7.6, -0.15, 0.95), (15.2, 0.09, 0.04), 'black', bevel=0, flow='chain')
        cabinet((-0.8, -1.2, 0), (0.8, 0.5, 1.9))
        cabinet((LEN / 2, 1.3, 0), (2.4, 0.6, 2.0), face=1)
        # output reel (turns)
        box((LEN + 1.2, 0, 0), (1.2, 1.4, 0.4), 'dark', bevel=0.02)
        for yy in (-0.5, 0.5):
            box((LEN + 1.2, yy, 0.4), (0.25, 0.12, 1.0), 'struct', bevel=0.01)
        with ctx(spin='z:-0.8', origin=(LEN + 1.2, 0, 1.4), name='CA-03.reel'):
            lathe((LEN + 1.2, 0, 1.4), [(0.2, -0.32), (1.0, -0.32), (1.0, -0.28), (0.45, -0.28), (0.45, 0.28), (1.0, 0.28), (1.0, 0.32), (0.2, 0.32)], 'steel', ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
            lathe((LEN + 1.2, 0, 1.4), [(0.75, -0.27), (0.75, 0.27)], 'black', ax=(0, 1, 0), seg=28)
            for k in range(4):
                th = k * PI / 2
                box((LEN + 1.2 + math.cos(th) * 0.6, -0.33, 1.4 + math.sin(th) * 0.6), (0.18, 0.02, 0.18), 'dark', bevel=0)
        motor((LEN + 1.2, 0.75, 1.4), (0, 1, 0), 0.5, 0.2, 'blue', feet=False)
    # vision gantry along the line with the two cameras
    with ctx(unit='vision', asset=None):
        for x in (3.9, 11.1):
            box((x, -1.6, 0), (0.35, 0.35, 0.03), 'dark', bevel=0)
            box((x, -1.6, 0.03), (0.12, 0.12, 4.2), 'struct', bevel=0.01)
        box((7.5, -1.6, 4.2), (7.4, 0.14, 0.14), 'struct', bevel=0.01)
    for (a, x) in (('VIS-SEA-01', 5.3), ('VIS-ASM-01', 10.2)):
        with ctx(asset=a, unit='vision'):
            beam((x, -1.6, 4.2), (x, -1.6, 3.95), 0.08, 'struct')
            camera((x, -1.6, 3.9), (x, -0.15, 1.0), fov=0.45)
            lathe((x, -0.15, 1.85), [(0.35, 0), (0.42, 0.06), (0.35, 0.1)], 'white', seg=24)    # ring light
            cyl((x, -0.15, 1.95), (x, -1.0, 4.2), 0.02, 'black', seg=4)
    with ctx(asset='VIS-ASM-01', unit='vision'):
        cabinet((7.7, -2.6, 0), (1.0, 0.6, 1.8), face=-1)
        box((7.7, -2.95, 1.25), (0.5, 0.04, 0.35), 'screen', bevel=0)
    # length and pitch gauge
    with ctx(asset='PG-01', unit='gauge'):
        box((18.2, -0.2, 0), (2.6, 1.2, 0.95), 'machine', bevel=0.05)
        box((18.2, -0.2, 0.95), (2.7, 1.3, 0.05), 'steel', bevel=0.01)
        for xx in (17.1, 19.3):
            cyl((xx, -0.6, 1.05), (xx, 0.2, 1.05), 0.12, 'steel', seg=14)
        box((18.2, -0.2, 1.0), (2.2, 0.06, 0.03), 'black', bevel=0, flow='chain')
        box((17.6, 0.2, 1.0), (0.12, 0.12, 1.3), 'struct', bevel=0.01)
        box((18.2, 0.2, 2.25), (1.3, 0.12, 0.12), 'struct', bevel=0.01)
        box((18.6, -0.2, 1.6), (0.4, 0.4, 0.6), 'orange', bevel=0.03)
        cyl((18.6, -0.2, 1.6), (18.6, -0.2, 1.1), 0.04, 'chrome', seg=8)
        cyl((19.2, -0.2, 1.05), (19.9, -0.2, 1.05), 0.12, 'steel', seg=12)    # tension cylinder
        cabinet((18.2, -1.3, 0), (0.9, 0.4, 1.6))
        pipe([(LEN + 1.2, -0.15, 2.3), (16.4, -0.15, 1.2), (17.2, -0.2, 1.02)], 0.04, 'black', seg=6, bend=0.3, flow='chain')
    with ctx(unit='gauge', asset=None):
        box((18.2, 2.2, 0), (2.0, 1.0, 0.9), 'wood', bevel=0.02)
        for k in range(3):
            lathe((17.6 + k * 0.6, 2.2, 0.9), [(0.25, 0), (0.25, 0.12)], 'steel', seg=18, cap1=True)
    with ctx(unit='line', asset=None):
        for k in range(5):
            bin_((2 + k * 2.4, 2.4, 0))


# ---------------------------------------------------------------- sprocket line 1 (Vallam Vadagal)
HOB = [('HB-09', 0.0), ('HB-10', 4.5), ('HB-11', 9.0), ('HB-12', 13.5)]


def hobber(x, a, accent):
    """CNC hobbing machine: enclosure with sliding door and window, column and hob head inside (cutaway), control
    panel on a swing arm, chip conveyor and coolant tank at the back."""
    u = 'hob' if a else 'spr'
    with ctx(asset=a, unit=u), xf((x, 0, 0)):
        box((0, 0, 0), (3.0, 2.3, 0.35), 'dark', bevel=0.03)
        with cover((0, -1, 0)):
            box((-0.15, -1.1, 0.35), (2.5, 0.06, 1.85), 'machine', bevel=0.02)
            box((-0.45, -1.15, 0.9), (1.2, 0.04, 1.0), 'glass', bevel=0)
            box((0.45, -1.16, 1.2), (0.06, 0.05, 0.5), 'dark', bevel=0)
        with cover((0, 0, 1)):
            box((0, 0, 2.2), (3.0, 2.3, 0.12), accent, bevel=0.02)
            box((-0.2, 0.3, 2.32), (1.0, 0.8, 0.45), accent, bevel=0.04)
        box((0, 1.12, 0.35), (2.9, 0.06, 1.85), 'machine', bevel=0.02)
        for xx in (-1.47, 1.47):
            box((xx, 0, 0.35), (0.06, 2.2, 1.85), 'machine', bevel=0.02)
        box((1.35, -1.1, 0.35), (0.3, 0.06, 1.85), 'machine', bevel=0.02)
        with ctx(cut='inner'):
            box((0.6, 0.5, 0.35), (0.9, 0.9, 1.7), 'machine2', bevel=0.04)       # column
            box((0.15, 0.2, 1.25), (0.5, 0.5, 0.45), 'gearbox', bevel=0.03)       # hob head
            cyl((-0.25, -0.1, 1.45), (0.35, -0.1, 1.45), 0.07, 'chrome', seg=12)
            gear_disc((-0.25, -0.1, 1.35), 0.12, 0.2, teeth=10, mat='copper')
            lathe((-0.4, -0.3, 0.35), [(0.4, 0), (0.4, 0.55), (0.3, 0.6)], 'gearbox', seg=24, cap1=True)   # work table
            gear_disc((-0.4, -0.3, 0.95), 0.3, 0.1, teeth=26, mat='steel')
        cabinet((1.75, -0.6, 0), (0.5, 0.6, 1.9), face=-1, rot=0)
        beam((1.6, -1.2, 1.9), (1.3, -1.45, 1.9), 0.06, 'struct')
        box((1.2, -1.5, 1.45), (0.5, 0.12, 0.45), 'dark', bevel=0.02)
        box((1.2, -1.57, 1.55), (0.35, 0.02, 0.25), 'screen', bevel=0)
        # chip conveyor and coolant tank
        beam((-0.6, 1.5, 0.4), (-0.6, 2.6, 1.6), 0.35, 'machine2')
        box((-0.6, 2.75, 0), (0.6, 0.6, 1.0), 'red', bevel=0.02)
        box((0.6, 1.6, 0), (1.4, 0.8, 0.6), 'dark', bevel=0.02)
        stack_light((1.3, 0.9, 2.32))


def induction(x):
    """IH-04: generator cabinet, step-down transformer, machine with the coil and quench ring behind the guard,
    quench water tank and chiller."""
    with ctx(asset='IH-04', unit='ih'), xf((x, 0, 0)):
        cabinet((-2.2, 0.4, 0), (1.6, 1.0, 2.2), face=-1)
        for k in range(6):
            box((-2.65 + k * 0.18, -0.12, 0.4), (0.08, 0.02, 0.9), 'dark', bevel=0)
        box((0.6, 0, 0), (2.4, 1.8, 1.0), 'blue', bevel=0.05)
        box((0.6, 0, 1.0), (2.4, 1.8, 0.05), 'steel', bevel=0)
        box((0.6, 0.75, 1.05), (2.0, 0.3, 1.5), 'machine', bevel=0.04)
        box((0.6, 0.1, 2.5), (2.0, 1.3, 0.25), 'machine', bevel=0.04)
        machine_guard(-0.4, 1.6, -0.82, 0.6, 1.45, z=1.05)
        with ctx(heat='coil'):
            lathe((0.6, 0, 1.45), [(0.22, 0), (0.34, 0), (0.34, 0.22), (0.22, 0.22)], 'copper', seg=24, cap0=True, cap1=True)
            gear_disc((0.6, 0, 1.53), 0.18, 0.06, teeth=18, mat='hot')
        lathe((0.6, 0, 1.75), [(0.18, 0), (0.3, 0), (0.3, 0.1), (0.18, 0.1)], 'steel', seg=20, cap0=True, cap1=True, heat='quenchw')
        cyl((0.6, 0, 2.5), (0.6, 0, 1.75), 0.05, 'chrome', seg=8)
        pipe([(-2.0, 0.4, 2.3), (-2.0, 0.4, 2.7), (0.4, 0.4, 2.7), (0.4, 0.2, 1.7)], 0.06, 'copper', seg=10, bend=0.2)
        box((2.6, 0, 0), (1.4, 1.4, 0.9), 'pipe_w', bevel=0.03, heat='quenchw')
        pipe([(2.6, -0.4, 0.9), (2.6, -0.4, 2.0), (0.9, -0.2, 2.0), (0.8, -0.1, 1.85)], 0.04, 'pipe_w', seg=8, bend=0.2, flow='water')
        box((-0.9, 1.6, 0), (1.2, 0.8, 1.4), 'chiller', bevel=0.04)
        stack_light((1.45, 0.75, 2.75))


def area_sprocket():
    ground(-12, -12, 42, 12, roads=((-12, 7.5, 42, 10.5),))
    shed(-4, -5, 34, 5, 7, 'spr', doors=(('w', 0, 3.5, 4),))
    walkway(-3.5, -3.6, 33.5, -2.3)
    with ctx(unit='spr', asset=None):
        pallet((-2.6, 2.6), load='steel', h=0.35)
        for k in range(3):
            gear_disc((-2.9 + k * 0.32, 2.6, 0.5 + k * 0.0), 0.28, 0.1, teeth=22, mat='steel')
    for (aid, x) in HOB:
        hobber(x, aid if aid == 'HB-11' else None, 'blue' if aid == 'HB-11' else 'band')
    induction(20.5)
    # sprocket conveyor through the camera to the bins
    with ctx(asset='VIS-SPR-01', unit='vis'):
        belt_conveyor(24.5, 32.0, 0, 0.9, w=0.8, flow='part')
        for k in range(5):
            gear_disc((25.0 + k * 1.4, 0, 0.92), 0.3, 0.1, teeth=24, mat='steel')
        mast((27.2, -1.3), (27.2, 0.0, 3.1))
        camera((27.2, 0.0, 3.1), (27.2, 0, 0.95), fov=0.5)
        lathe((27.2, 0, 1.8), [(0.35, 0), (0.42, 0.06), (0.35, 0.1)], 'white', seg=24)
        cabinet((27.2, -1.9, 0), (0.8, 0.5, 1.6))
        bin_((28.5, 1.4, 0), mat='red')
        beam((28.2, 0.4, 0.88), (28.5, 1.1, 0.7), 0.15, 'stainless')
    with ctx(unit='vis', asset=None):
        bin_((32.8, 0, 0), s=(1.1, 1.0, 0.8))


# ---------------------------------------------------------------- fine blanking press FB-07 (Pongalur)
def fb_press():
    """630 T triple-action hydraulic fine blanking press: bed, side frames, crown with the main and ring-cylinders
    (cutaway), slide and tool, hydraulic pack with accumulators, coil line in front."""
    with ctx(asset='FB-07', unit='press'):
        box((0, 0, -0.3), (4.4, 3.4, 0.3), 'concrete2', bevel=0.02)
        box((0, 0, 0), (3.8, 2.9, 1.5), 'teal', bevel=0.06)
        for sx in (-1, 1):
            box((sx * 1.55, 0, 1.5), (0.7, 2.6, 4.0), 'teal', bevel=0.06)
            box((sx * 1.9, -1.0, 1.7), (0.02, 0.4, 3.4), 'dark', bevel=0)
        with cover((0, -1, 0)):
            box((0, -1.25, 5.5), (3.9, 0.4, 1.6), 'teal', bevel=0.06)
        with cover((0, 0, 1)):
            box((0, 0, 7.05), (3.9, 2.95, 0.12), 'teal', bevel=0.03)
        box((0, 0.2, 5.5), (3.9, 2.5, 1.55), 'teal', bevel=0.06)
        with ctx(cut='inner'):
            cyl((0, -0.4, 5.6), (0, -0.4, 6.9), 0.7, 'chrome', seg=24)
            cyl((0, -0.4, 6.9), (0, -0.4, 7.0), 0.75, 'steel', seg=24)
        box((0, 0, 3.4), (2.3, 2.0, 0.9), 'steel', bevel=0.04)         # slide
        box((0, 0, 2.9), (1.6, 1.3, 0.5), 'gearbox', bevel=0.02)       # upper tool
        box((0, 0, 1.5), (1.6, 1.3, 0.55), 'gearbox', bevel=0.02)      # lower tool
        box((0, 0, 1.5), (2.6, 2.2, 0.08), 'dark', bevel=0)
        for sx in (-1, 1):
            cyl((sx * 0.8, -0.3, 4.3), (sx * 0.8, -0.3, 5.5), 0.12, 'chrome', seg=12)
        machine_guard(-1.2, 1.2, -1.5, 1.2, 1.6, z=1.5)
        # hydraulic pack, accumulators and oil tank
        box((0, 3.6, 0), (2.6, 1.6, 1.0), 'blue', bevel=0.04)
        motor((-0.8, 3.6, 1.35), (1, 0, 0), 1.2, 0.35, 'blue', feet=False)
        for k in range(3):
            tank_v((0.9 + k * 0.4, 3.2, 1.0), 0.15, 1.2, mat='red', roof=0.15, seg=14)
        tank_v((2.0, 3.8, 0), 0.6, 1.4, mat='white', roof=0.2)
        pipe([(0.2, 3.0, 1.0), (0.2, 2.2, 1.0), (0.2, 1.4, 4.0), (0.2, 1.4, 5.8)], 0.07, 'steel', seg=10, bend=0.4, flow='oil')
        pipe([(-0.4, 3.0, 1.0), (-0.4, 2.2, 1.0), (-0.4, 1.4, 4.0), (-0.4, 1.4, 5.4)], 0.07, 'steel', seg=10, bend=0.4)
        cabinet((2.6, -1.8, 0), (0.9, 0.5, 2.0))
        # coil line: decoiler, straightener, strip into the tool
        box((-5.5, 0, 0), (1.2, 1.4, 0.3), 'dark', bevel=0.02)
        box((-5.5, 0.6, 0.3), (0.5, 0.2, 1.2), 'machine', bevel=0.03)
        with ctx(spin='z:0.4', origin=(-5.5, 0, 1.4), name='FB-07.coil'):
            lathe((-5.5, 0, 1.4), [(0.35, -0.2), (1.15, -0.2), (1.15, 0.2), (0.35, 0.2)], 'steel', ax=(0, 1, 0), seg=32, cap0=True, cap1=True)
            lathe((-5.5, 0, 1.4), [(0.12, -0.35), (0.35, -0.35), (0.35, -0.2), (0.12, -0.2)], 'dark', ax=(0, 1, 0), seg=16, cap0=True)
        box((-2.9, 0, 0), (1.4, 1.4, 1.4), 'machine', bevel=0.05)
        for k in range(5):
            cyl((-3.4 + k * 0.25, -0.4, 1.5 + (k % 2) * 0.12), (-3.4 + k * 0.25, 0.4, 1.5 + (k % 2) * 0.12), 0.07, 'chrome', seg=10)
        box((-2.9, 0, 1.75), (1.4, 1.0, 0.25), 'machine', bevel=0.03)
        pipe([(-5.5, 0, 2.55), (-4.4, 0, 2.0), (-3.5, 0, 1.56), (-0.8, 0, 1.6), (1.4, 0, 1.75)], 0.02, 'steel', seg=4, bend=0.4)
        box((-2.2, 0, 1.56), (2.6, 0.5, 0.03), 'steel', bevel=0, flow='strip')
        stack_light((1.6, 1.2, 7.1))


def area_press():
    ground(-18, -13, 22, 13, roads=((-18, 8.5, 22, 12),))
    shed(-10, -6, 14, 6, 10, 'pr', doors=(('n', -6, 4, 5),), crane=True)
    walkway(-9.5, -4.2, 13.5, -2.8)
    fb_press()
    with ctx(asset='VIS-BLA-01', unit='vis'):
        belt_conveyor(2.2, 10.0, 0, 1.4, w=0.9, flow='part', z1=0.9)
        for k in range(8):
            xx = 2.8 + k * 0.9
            z = 1.4 - (xx - 2.2) / 7.8 * 0.5
            box((xx, (k % 3 - 1) * 0.18, z), (0.45, 0.3, 0.03), 'stainless', bevel=0)
        mast((7.0, -1.4), (7.0, 0.0, 3.3))
        camera((7.0, 0, 3.3), (7.0, 0, 1.05), fov=0.55)
        lathe((7.0, 0, 2.0), [(0.4, 0), (0.48, 0.06), (0.4, 0.1)], 'white', seg=24)
        cabinet((7.0, -2.0, 0), (0.8, 0.5, 1.6))
        bin_((8.6, 1.4, 0), mat='red')
        beam((8.3, 0.4, 1.0), (8.6, 1.1, 0.75), 0.15, 'stainless')
    with ctx(unit='vis', asset=None):
        bin_((11.0, 0, 0), s=(1.2, 1.0, 0.8))
        pallet((11.2, 2.4), load='carton', h=0.8)


# ---------------------------------------------------------------- forging cell 3 (LGB Forge)
def billet_heater():
    """BH-03: bar magazine and pinch rolls, three induction coil sections (cutaway shows the billets heating up
    inside), power cabinet and capacitor rack, pyrometer, exit conveyor to the press."""
    with ctx(asset='BH-03', unit='heater'):
        box((-2.2, 0, 0), (2.4, 2.2, 0.95), 'machine', bevel=0.05)
        for k in range(6):
            cyl((-3.2, -0.8 + k * 0.32, 1.1), (-1.2, -0.8 + k * 0.32, 1.1), 0.1, 'steel', seg=10)
        for xx in (-3.3, -1.1):
            box((xx, 0, 0.95), (0.08, 2.2, 0.35), 'struct', bevel=0)
        box((-0.8, 0, 0.9), (0.4, 0.9, 0.9), 'gearbox', bevel=0.03)
        for zz in (1.2, 1.42):
            cyl((-0.8, -0.3, zz), (-0.8, 0.3, zz), 0.1, 'chrome', seg=12)
        box((2.2, 0, 0), (5.8, 1.5, 0.85), 'dark', bevel=0.03)
        for (i, (x0, x1)) in enumerate(((-0.5, 1.2), (1.4, 3.1), (3.3, 5.0))):
            hk = f'bh{i + 1}'
            xm = (x0 + x1) / 2
            with cover((0, -1, 0)):
                lathe((x0, 0, 1.3), [(0.5, 0), (0.5, x1 - x0)], 'blue', ax=(1, 0, 0), seg=24, a0=PI, a1=2 * PI, heat=hk)
                box((xm, -0.25, 0.85), (x1 - x0, 0.5, 0.15), 'blue', bevel=0.01, heat=hk)
            with cover((0, 1, 0)):
                lathe((x0, 0, 1.3), [(0.5, 0), (0.5, x1 - x0)], 'blue', ax=(1, 0, 0), seg=24, a0=0, a1=PI, heat=hk)
            for xx in (x0, x1):
                lathe((xx, 0, 1.3), [(0.14, 0), (0.55, 0), (0.55, 0.06 if xx == x0 else -0.06), (0.14, 0.06 if xx == x0 else -0.06)], 'machine', ax=(1, 0, 0), seg=24, cap0=False)
            with ctx(cut='inner', heat=hk):
                emit(g_coil(x0 + 0.1, x1 - 0.1, 1.3, 0.34, 7), 'copper')
                for k in range(3):
                    xx = x0 + 0.1 + k * (x1 - x0 - 0.2) / 3
                    cyl((xx, 0, 1.3), (xx + 0.45, 0, 1.3), 0.12, 'hot' if i > 0 else 'steel', seg=12)
            box((xm, 0.85, 0.85), (0.4, 0.3, 0.5), 'copper', bevel=0.02)
        # power cabinet with the capacitor rack
        box((3.2, 1.8, 0), (2.6, 1.0, 2.2), 'machine', bevel=0.05)
        for k in range(4):
            box((2.2 + k * 0.62, 1.29, 0.3), (0.5, 0.02, 1.6), 'machine2', bevel=0)
        box((2.2, 1.28, 1.4), (0.4, 0.02, 0.3), 'screen', bevel=0)
        for k in range(3):
            cyl((1.1 + k * 1.9, 0.6, 1.05), (1.1 + k * 1.9, 1.3, 1.6), 0.05, 'copper', seg=8)
        # pyrometer and exit conveyor
        box((5.6, -0.7, 0), (0.12, 0.12, 1.9), 'struct', bevel=0)
        cyl((5.6, -0.7, 1.9), (5.6, -0.2, 1.6), 0.06, 'dark', seg=10)
        box((6.8, 0, 0), (2.6, 0.8, 0.85), 'dark', bevel=0.03)
        for k in range(8):
            cyl((5.7 + k * 0.3, -0.3, 0.95), (5.7 + k * 0.3, 0.3, 0.95), 0.06, 'steel', seg=8)
        cyl((6.4, 0, 1.06), (7.0, 0, 1.06), 0.12, 'hot', seg=12, heat='billet')
        stack_light((4.3, 2.2, 2.2))
    with ctx(asset='BH-03', unit='heater'):
        belt_conveyor(8.0, 11.6, 0, 1.0, w=0.6, flow='part', z1=1.4)
        cyl((9.5, 0, 1.2), (10.1, 0, 1.25), 0.12, 'hot', seg=12, heat='billet')


def g_coil(x0, x1, z, r, turns, seg=10):
    """Copper induction coil: a helix of square tube along x."""
    from lib import g_sweep
    pts = []
    n = turns * 16
    for i in range(n + 1):
        t = i / n
        th = t * turns * 2 * PI
        pts.append((x0 + (x1 - x0) * t, math.cos(th) * r, z + math.sin(th) * r))
    return g_sweep(pts, 0.035, 6, bend=0.0, caps=True)


def forge_press(x, h, mat, name, big):
    """Mechanical hot forging press: bed, frame, crown with flywheel (turns) and drive motor, slide and die set,
    lube and die spray, guard. The die area glows hot in cutaway."""
    with ctx(unit='fg', asset=None), xf((x, 0, 0)):
        box((0, 0, -0.4), (4.4, 3.6, 0.4), 'concrete2', bevel=0.02)
        box((0, 0, 0), (3.6, 2.8, 1.4), mat, bevel=0.06)
        for sx in (-1, 1):
            box((sx * 1.45, 0, 1.4), (0.75, 2.6, h - 2.6), mat, bevel=0.06)
        box((0, 0, h - 1.2), (3.8, 2.9, 1.5), mat, bevel=0.07)
        with ctx(spin='z:1.6', origin=(0, 1.75, h - 0.35), name=name + '.fly'):
            lathe((0, 1.5, h - 0.35), [(0.15, 0), (1.0 if big else 0.75, 0), (1.0 if big else 0.75, 0.35), (0.15, 0.35)], 'dark', ax=(0, 1, 0), seg=32, cap0=True, cap1=True)
            for k in range(5):
                th = k * 2 * PI / 5
                box((math.cos(th) * 0.5, 1.48, h - 0.35 + math.sin(th) * 0.5), (0.18, 0.04, 0.18), 'steel', bevel=0)
        motor((1.0, 1.6, h + 0.6), (-1, 0, 0), 1.2, 0.35, 'blue', feet=False)
        box((0, 0, 2.6), (2.2, 1.8, 0.9 if big else 0.6), 'steel', bevel=0.04)       # slide
        box((0, 0, 2.2), (1.2, 1.0, 0.4), 'gearbox', bevel=0.02)
        box((0, 0, 1.4), (1.4, 1.2, 0.35), 'gearbox', bevel=0.02)
        with ctx(cut='inner', heat='die'):
            box((0, 0, 1.75), (0.6, 0.6, 0.2), 'hot', bevel=0.03)
        machine_guard(-1.1, 1.1, -1.45, 1.1, 1.3, z=1.4)
        box((2.4, -1.6, 0), (0.8, 0.5, 2.0), 'machine', bevel=0.03)


def area_forging():
    ground(-14, -13, 42, 13, roads=((-14, 8.5, 42, 12),))
    shed(-6, -6, 34, 6, 11, 'fg', doors=(('w', 0, 4, 5),), crane=True)
    walkway(-5.5, -4.4, 33.5, -3.0)
    billet_heater()
    with ctx(unit='fg', asset=None):
        for k in range(10):
            cyl((-5.0, -2.2 + k * 0.15, 0.08), (-2.5, -2.2 + k * 0.15, 0.08), 0.07, 'steel', seg=8)
    forge_press(14.0, 8.0, 'red', 'press1', True)
    forge_press(20.5, 5.5, 'red', 'press2', False)
    with ctx(unit='fg', asset=None):
        belt_conveyor(11.6, 12.6, 0, 1.4, w=0.6)
        belt_conveyor(16.0, 18.6, 0, 1.4, w=0.6)
    with ctx(asset='VIS-FOR-01', unit='vis'):
        belt_conveyor(22.5, 31.0, 0, 1.4, w=0.8, flow='part', z1=0.9)
        for k in range(7):
            xx = 23.0 + k * 1.15
            z = 1.4 - (xx - 22.5) / 8.5 * 0.5
            hk = 'p1' if xx < 25.5 else ('p2' if xx < 28 else 'p3')
            cyl((xx, -0.1, z + 0.12), (xx + 0.5, 0.1, z + 0.12), 0.14, 'hot' if hk == 'p1' else 'gearbox', seg=12, heat=hk)
        mast((27.0, -1.4), (27.0, 0.0, 3.3))
        camera((27.0, 0, 3.3), (27.0, 0, 1.15), fov=0.55)
        lathe((27.0, 0, 2.0), [(0.4, 0), (0.48, 0.06), (0.4, 0.1)], 'white', seg=24)
        cabinet((27.0, -2.0, 0), (0.8, 0.5, 1.6))
    with ctx(unit='vis', asset=None):
        bin_((32.0, 0, 0), s=(1.2, 1.2, 0.9), mat='gearbox')


# ---------------------------------------------------------------- utilities of the main plant (Annur)
def area_utilities():
    ground(-36, -16, 30, 18, roads=((24, -16, 28, 18),))
    # assembly hall roof with the 1.4 MWp rooftop plant
    with ctx(asset='PV-01', unit='solar'):
        x0, y0, w, d, h = -22, 6, 22, 16, 5
        box((x0, y0, 0), (w, d, h), 'wall', bevel=0.05)
        box((x0, y0, h), (w + 0.3, d + 0.3, 0.3), 'band', bevel=0.03)
        for k in range(6):
            box((x0 - w / 2 + 2 + k * 3.6, y0 - d / 2 - 0.02, 1.5), (2.4, 0.05, 1.6), 'glass', bevel=0)
        for r in range(7):
            yy = y0 - d / 2 + 1.5 + r * (d - 3) / 6
            for c in range(5):
                xx = x0 - w / 2 + 2.4 + c * 4.3
                emit(g_panel(xx, yy, h + 0.4, 3.9, 1.5, 0.22), 'solar')
                for sx in (-1.6, 1.6):
                    box((xx + sx, yy + 0.5, h + 0.3), (0.06, 0.06, 0.45), 'steel', bevel=0)
        box((x0 + w / 2 + 0.6, y0 - 4, 0), (1.2, 0.6, 1.8), 'machine', bevel=0.03)   # inverters
        box((x0 + w / 2 + 0.6, y0 - 2.4, 0), (1.2, 0.6, 1.8), 'machine', bevel=0.03)
    # compressor room
    shed(-2, -8, 10, 0, 5, 'air', doors=(('e', -4, 3, 3.4),), windows=False)
    with ctx(asset='AC-01', unit='air', heat='comp'):
        compressor((1.5, -5.5, 0.06), accent='teal')
    with ctx(asset='AC-02', unit='air', heat='comp'):
        compressor((1.5, -2.2, 0.06), accent='teal')
    with ctx(unit='air', asset=None):
        tank_v((7.0, -4.0, 0.06), 0.9, 3.0, mat='white', roof=0.5, legs=0.3)
        box((7.0, -6.6, 0.06), (1.0, 0.8, 1.5), 'machine', bevel=0.04)
        pipe([(3.7, -5.2, 0.66), (4.6, -5.2, 0.66), (4.6, -5.2, 2.6), (6.1, -4.0, 2.6)], 0.08, 'pipe_a', seg=10, bend=0.3, flow='air')
        pipe([(3.7, -1.9, 0.66), (4.6, -1.9, 0.66), (4.6, -1.9, 2.6), (6.1, -4.0, 2.6)], 0.08, 'pipe_a', seg=10, bend=0.3, flow='air')
        pipe([(7.0, -4.0, 3.9), (7.0, -4.0, 4.6), (-3.0, -4.0, 4.6), (-3.0, -1.0, 4.6), (-11.0, -1.0, 4.6)], 0.1, 'pipe_a', seg=10, bend=0.5, flow='air')
    # chiller, pumps and cooling tower
    with ctx(unit='cooling', asset=None):
        box((5.0, 4.5, 0), (13, 5, 0.1), 'concrete', bevel=0.02)
    with ctx(asset='CH-01', unit='cooling'):
        chiller((-0.5, 4.0, 0.1), s=1.1)
        pump_h((7.0, 3.4, 0.1), 0, 0.9)
        pump_h((7.0, 4.8, 0.1), 0, 0.9, mat='teal')
        pipe([(-1.4, 3.45, 0.92), (-2.2, 3.45, 0.92), (-2.2, 3.45, 3.6), (-11.0, 3.45, 3.6)], 0.14, 'pipe_w', seg=12, bend=0.4, flow='chw')
        pipe([(8.4, 3.4, 0.53), (9.0, 3.4, 0.53), (9.0, 3.4, 3.2), (11.0, 6.0, 3.2), (11.0, 6.0, 4.2)], 0.13, 'pipe_w', seg=12, bend=0.4, flow='cw')
    with ctx(asset='CT-01', unit='cooling'):
        ct_cells((11.0, 8.0), 2, name='CT-01')
    # substation: incomer, transformer yard, DG
    with ctx(asset='INC-01', unit='power'):
        switchgear((14.0, -1.5, 0), n=6)
        for (x, y) in ((19.0, -14.0),):
            cyl((x, y, 0), (x, y, 7.0), 0.16, 'concrete', seg=10)
            box((x, y, 6.6), (2.2, 0.18, 0.18), 'struct', bevel=0)
            for dx in (-0.85, 0.0, 0.85):
                lathe((x + dx, y, 6.78), [(0.05, 0), (0.1, 0.08), (0.07, 0.16), (0.1, 0.24), (0.04, 0.38)], 'porcelain', seg=8)
                pipe([(x + dx, y, 7.16), (x + dx * 0.5, -10.5, 5.6), (19.0 - 0.6 + dx * 0.7, -7.2, 4.1)], 0.018, 'black', seg=4, bend=0.2)
        pipe([(18.4, -4.8, 0.35), (18.4, -2.6, 0.35), (17.0, -2.6, 0.35)], 0.1, 'black', seg=8, bend=0.3)
    with ctx(asset='TR-01', unit='power'):
        transformer((19.0, -6.0, 0), s=1.2, heat='xfmr')
        box((19.0, -6.0, -0.01), (6, 6, 0.06), 'gravel', bevel=0)
        for (x, y, w, d) in ((19.0, -9.0, 6, 0.2), (22.0, -6.0, 0.2, 6)):
            box((x, y, 0), (w, d, 1.8), 'concrete2', bevel=0.02)
    with ctx(asset='DG-01', unit='power'):
        dg_set((21.0, 4.0, 0))


def g_panel(x, y, z, w, d, tilt):
    """Tilted PV module row (facing -y, raised at the back), with a frame edge."""
    hz = math.sin(tilt) * d / 2
    hy = math.cos(tilt) * d / 2
    verts = [V((x - w / 2, y - hy, z - hz)), V((x + w / 2, y - hy, z - hz)), V((x + w / 2, y + hy, z + hz)), V((x - w / 2, y + hy, z + hz))]
    verts += [V((p.x, p.y, p.z - 0.04)) for p in verts]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return verts, faces, None


# ---------------------------------------------------------------- Bawal: kit packing and power
def area_bawal():
    ground(-12, -12, 36, 12, roads=((-12, 7.5, 36, 10.5),))
    shed(-4, -5, 18, 5, 7, 'kits', doors=(('e', 2.5, 3.5, 4),))
    walkway(-3.5, -3.8, 17.5, -2.5)
    with ctx(unit='kits', asset=None):
        belt_conveyor(-2.0, 16.0, 0, 0.9, w=1.0, flow='kit')
        for k in range(4):
            x = 1.0 + k * 2.2
            box((x, 1.7, 0), (1.6, 1.0, 0.85), 'machine2', bevel=0.03)
            box((x, 1.7, 0.85), (1.7, 1.1, 0.05), 'wood', bevel=0.01)
            for (dx, m) in ((-0.5, 'bin'), (0.0, 'red'), (0.5, 'bin')):
                box((x + dx, 2.0, 0.9), (0.35, 0.3, 0.2), m, bevel=0.02)
            beam((x - 0.75, 2.2, 0.9), (x - 0.75, 2.2, 2.2), 0.05, 'struct')
            beam((x + 0.75, 2.2, 0.9), (x + 0.75, 2.2, 2.2), 0.05, 'struct')
            box((x, 2.2, 2.2), (1.6, 0.08, 0.08), 'struct', bevel=0)
            box((x, 2.15, 2.1), (1.3, 0.1, 0.05), 'white', bevel=0)
        for k in range(6):
            box((-1.2 + k * 2.6, 0, 0.92), (0.8, 0.6, 0.35), 'carton', bevel=0.02)
        # carton sealer and pallet
        box((14.6, 0, 0.9), (1.6, 1.3, 0.12), 'machine', bevel=0.02)
        for yy in (-0.6, 0.6):
            box((14.6, yy, 1.02), (1.4, 0.1, 0.9), 'machine', bevel=0.02)
        box((14.6, 0, 1.75), (1.4, 1.3, 0.2), 'blue', bevel=0.03)
        pallet((16.5, 1.8), load='carton', h=1.2)
        pallet((16.5, -1.8), load='carton', h=0.6)
    with ctx(asset='VIS-KIT-01', unit='kits'):
        mast((11.0, -1.5), (11.0, 0.0, 3.3))
        camera((11.0, 0, 3.3), (11.0, 0, 1.0), fov=0.6)
        lathe((11.0, 0, 2.0), [(0.45, 0), (0.52, 0.06), (0.45, 0.1)], 'white', seg=24)
        cabinet((11.0, -2.2, 0), (0.8, 0.5, 1.6))
        box((11.0, 0, 0.92), (0.8, 0.6, 0.35), 'carton', bevel=0.02)
        bin_((12.4, 1.4, 0), mat='red')
    # 11 kV substation
    with ctx(unit='power', asset=None):
        box((27, 0, -0.01), (12, 12, 0.06), 'gravel', bevel=0)
        for (x, y, w, d) in ((27, -6, 12, 0.15), (27, 6, 12, 0.15), (33, 0, 0.15, 12)):
            box((x, y, 0), (w, d, 2.2), 'steel', bevel=0)
            for k in range(int(max(w, d) / 2.5) + 1):
                if w > d:
                    box((x - w / 2 + k * 2.5, y, 0), (0.08, 0.08, 2.3), 'struct', bevel=0)
                else:
                    box((x, y - d / 2 + k * 2.5, 0), (0.08, 0.08, 2.3), 'struct', bevel=0)
    with ctx(asset='TR-B2', unit='power'):
        transformer((27.0, -2.0, 0), s=1.2, heat='xfmr')
    with ctx(asset='INC-B1', unit='power'):
        switchgear((23.0, 3.5, 0), n=6)
        x, y = 27.0, -9.0
        cyl((x, y, 0), (x, y, 7.0), 0.16, 'concrete', seg=10)
        box((x, y, 6.6), (2.2, 0.18, 0.18), 'struct', bevel=0)
        for dx in (-0.85, 0.0, 0.85):
            lathe((x + dx, y, 6.78), [(0.05, 0), (0.1, 0.08), (0.07, 0.16), (0.1, 0.24), (0.04, 0.38)], 'porcelain', seg=8)
            pipe([(x + dx, y, 7.16), (x + dx * 0.5, -6.0, 5.6), (27.0 - 0.6 + dx * 0.7, -3.2, 4.1)], 0.018, 'black', seg=4, bend=0.2)
        pipe([(27.0, -0.6, 0.35), (27.0, 2.3, 0.35), (25.0, 2.3, 0.35)], 0.1, 'black', seg=8, bend=0.3)


# ---------------------------------------------------------------- areas and preview views
AREAS = {
    'ht': (area_ht, {'overview': ((-30, -48, 30), (6, -5, 1), 30, (True,)), 'sq': ((-10, -12, 8), (0, 0, 2.5), 32, (True,))}),
    'assembly': (area_assembly, {'overview': ((-10, -26, 16), (9, 0, 1), 32, (True,)), 'cams': ((3, -8, 5), (8, 0, 1.5), 34, (True,))}),
    'sprocket': (area_sprocket, {'overview': ((-6, -32, 18), (15, 0, 1), 32, (True,)), 'ih': ((15, -8, 5), (21, 0, 1.5), 34, (True,))}),
    'press': (area_press, {'overview': ((-16, -26, 16), (1, 0, 3), 32, (True,)), 'press': ((-6, -10, 6), (0, 0, 3), 34, (True,))}),
    'forging': (area_forging, {'overview': ((-10, -36, 20), (14, 0, 2), 32, (True,)), 'heater': ((-3, -8, 5), (3, 0, 1.2), 34, (True,))}),
    'utilities': (area_utilities, {'overview': ((-30, -44, 34), (2, 0, 2), 30, (True,)), 'power': ((8, -20, 10), (18, -3, 2), 34, (True,))}),
    'bawal': (area_bawal, {'overview': ((-6, -34, 20), (14, 0, 1), 32, (True,))}),
}


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = args[args.index('--area') + 1] if '--area' in args else 'ht'
    fn, views = AREAS[area]
    run(fn, views, f'lgb-{area}.glb')
