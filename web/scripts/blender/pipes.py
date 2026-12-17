"""Prince Pipes plant: the 3D twin model, built with Blender (bpy) and exported as one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/pipes.py --out web/public/models/pipes.glb [--pack] [--renders DIR [--views a,b]]

Same plant and layout as the old procedural twin (pipes-twin.jsx): the CPD bay with its resin silos, the extrusion
hall with lines L03, L05 and L07, IMM cell B, the utilities (chiller house, cooling tower, compressor room, 33 kV
incomer) and the site. Asset ids come from demos/pipes.js. Cutaway opens the buildings, the extruder barrels (twin
screws and heater zones), the die heads, the vacuum and spray tanks, the IMM guards and barrels and the CPD mixers.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_sweep, g_frustum_rect, g_icosphere, g_lathe, build_objects)

PI = math.pi
ZC = 1.25                                   # pipe / barrel axis height of the extrusion lines
LINES = [(3, 0.0, 'pvc', 0.17, False), (5, 8.0, 'pvc', 0.16, False), (7, 16.0, 'cpvc', 0.08, True)]
IMMS = [('IMM-14', 4.0, 1.0, 'blue'), ('IMM-22', 16.0, 0.85, 'teal'), ('IMM-31', 28.0, 1.15, 'blue')]
IMM_Y = 36.0
CPD = [('CPD-03', -17.0, 3.0), ('CPD-04', -17.0, 12.0)]
SILOS = [(-29.0, 2.0), (-29.0, 8.0), (-29.0, 14.0)]
UX = 62.0


def mats():
    material('machine', '#d8dbde', 0.15, 0.45)       # machine casings (light grey enamel)
    material('blue', '#2f5d8a', 0.25, 0.42)          # accent and motors
    material('teal', '#2f6f6a', 0.25, 0.42)
    material('steel', '#8f979f', 0.6, 0.42)
    material('stainless', '#b8bec4', 0.85, 0.3)
    material('chrome', '#d3d8dd', 1.0, 0.18)         # tie bars, rods
    material('screw', '#a3abb3', 1.0, 0.32)          # extruder and IMM screws
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('dark', '#33383f', 0.3, 0.6)            # bases, frames, rubber
    material('gearbox', '#59636d', 0.4, 0.5)
    material('heater', '#8c5c45', 0.5, 0.5)          # ceramic band heaters
    material('brass', '#b58b3c', 1.0, 0.35)          # calibrator sleeves
    material('mould', '#6c737b', 0.85, 0.35)
    material('pvc', '#6f757d', 0.05, 0.35)           # grey PVC-U pipe
    material('cpvc', '#d6bf94', 0.05, 0.4)           # CPVC pipe
    material('water', '#3f7e9d', 0.1, 0.08)
    material('glass', '#30455a', 0.4, 0.1)
    material('screen', '#1d3550', 0.2, 0.2, emit=('#2a5a8a', 0.6))
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('orange', '#d0702c', 0.2, 0.45)
    material('white', '#ebebe7', 0.05, 0.55)
    material('blend', '#f1efe8', 0.0, 0.9)           # PVC dry blend
    material('alu', '#c3c8cd', 0.7, 0.35)            # silo shells, insulated pipes
    material('insul', '#2a2d31', 0.0, 0.7)           # chiller evaporator insulation
    material('chiller', '#5c7187', 0.3, 0.45)
    material('ct', '#a8b3ac', 0.1, 0.6)              # cooling tower FRP
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('pipe_w', '#4f7f9a', 0.2, 0.5)          # chilled water lines
    material('pipe_a', '#5f8b73', 0.2, 0.5)          # compressed air lines
    material('wall', '#dde1e4', 0.2, 0.55)           # cladding
    material('band', '#3d5a78', 0.3, 0.45)           # fascia band
    material('roof', '#909ca8', 0.5, 0.45)
    material('floor', '#b8bdb7', 0.0, 0.75)          # epoxy floor
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('marking', '#e8e6df', 0.0, 0.7)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('wood', '#a67c52', 0.0, 0.8)
    material('carton', '#c4a072', 0.0, 0.85)
    material('red', '#a9473d', 0.1, 0.6)


def cover(n=None):
    """A cutaway cover panel: hides in cutaway (with n: only while it faces the camera)."""
    return ctx(cut='cover', panel=new_panel(), n=n)


def quad2(p, mat, **kw):
    """Flat polygon seen from both sides (always-visible cut faces)."""
    emit(([V(q) for q in p], [tuple(range(len(p))), tuple(reversed(range(len(p))))], None), mat, **kw)


def handrail(p0, p1, z, mat='yellow', h=1.05):
    x0, y0 = p0
    x1, y1 = p1
    n = max(1, int(math.hypot(x1 - x0, y1 - y0) / 1.8))
    for i in range(n + 1):
        t = i / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        cyl((x, y, z), (x, y, z + h), 0.025, mat, seg=6, caps=False)
    cyl((x0, y0, z + h), (x1, y1, z + h), 0.03, mat, seg=6)
    cyl((x0, y0, z + h * 0.5), (x1, y1, z + h * 0.5), 0.022, mat, seg=6)


def motor(p0, ax, ln, r, mat='blue', feet=True):
    """TEFC motor: finned body, end bells, fan cowl, terminal box."""
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=20, cap0=True, cap1=True)
    for k in range(6):
        t = 0.16 + k * 0.11
        lathe(p0, [(r * 1.06, ln * t), (r * 1.06, ln * t + ln * 0.03)], mat, ax=a, seg=20)
    cyl(p0 - a * 0.18 * ln, p0, r * 0.18, 'steel', seg=10)
    if abs(a.z) < 0.5:
        box(tuple(p0 + a * ln * 0.5 + V((0, 0, r * 0.85))), (r * 0.7, r * 0.6, r * 0.45), mat, bevel=0.03)
        if feet:
            box(tuple(p0 + a * ln * 0.5 - V((0, 0, r))), (ln * 0.7, r * 1.6, 0.06), 'dark', bevel=0.01)


def pump_h(at, rot=0.0, s=1.0, mat='blue'):
    """End-suction pump with motor on a skid, along +x."""
    with xf(at, rot, s):
        box((0.55, 0, 0), (2.0, 0.7, 0.16), 'dark', bevel=0.03)
        lathe((-0.15, 0, 0.48), [(0.18, -0.2), (0.3, -0.16), (0.32, 0.05), (0.26, 0.2)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
        cyl((-0.15, 0, 0.48), (-0.62, 0, 0.48), 0.1, 'steel', seg=10)
        cyl((-0.15, 0, 0.74), (-0.15, 0, 1.05), 0.09, 'steel', seg=10)
        cyl((0.17, 0, 0.48), (0.42, 0, 0.48), 0.1, 'yellow', seg=10)
        motor((0.45, 0, 0.48), (1, 0, 0), 0.95, 0.27, mat)


def tub_half(x0, x1, y, z, ro, ri, mat, seg=20, **kw):
    """Lower half of a thick cylindrical shell along x (always visible), with its cut faces."""
    lathe((x0, y, z), [(ro, 0), (ro, x1 - x0)], mat, ax=(1, 0, 0), seg=seg, a0=0, a1=PI, **kw)
    lathe((x0, y, z), [(ri, x1 - x0), (ri, 0)], mat, ax=(1, 0, 0), seg=seg, a0=0, a1=PI, **kw)
    for sy in (-1, 1):
        quad2([(x0, y + sy * ri, z), (x1, y + sy * ri, z), (x1, y + sy * ro, z), (x0, y + sy * ro, z)], mat, **kw)
    for xx in (x0, x1):
        emit(g_lathe((xx, y, z), [(ri, 0), (ro, 0)], (1, 0, 0), seg, a0=0, a1=PI), mat, **kw)
        emit(g_lathe((xx, y, z), [(ro, 0), (ri, 0)], (1, 0, 0), seg, a0=0, a1=PI), mat, **kw)


def lid_half(x0, x1, y, z, ro, mat, seg=20, **kw):
    """Upper half of a cylinder along x as a cutaway cover (hides in cutaway)."""
    with ctx(cut='cover'):
        lathe((x0, y, z), [(ro, 0), (ro, x1 - x0)], mat, ax=(1, 0, 0), seg=seg, a0=PI, a1=2 * PI, **kw)
        emit(g_lathe((x0, y, z), [(0.0, 0), (ro, 0)], (1, 0, 0), seg, a0=PI, a1=2 * PI), mat, **kw)
        emit(g_lathe((x1, y, z), [(ro, 0), (0.0, 0)], (1, 0, 0), seg, a0=PI, a1=2 * PI), mat, **kw)


def g_flight(x0, ln, y, z, r_root, r_tip, pitch, th, hand=1, steps=12):
    """Helical screw flight along x: a thick ribbon from the root to the tip radius."""
    n = max(2, int(ln / pitch * steps))
    verts, faces = [], []
    for k in range(n + 1):
        s = ln * k / n
        a = hand * 2 * PI * s / pitch
        c, sn = math.cos(a), math.sin(a)
        rr = r_root(s / ln) if callable(r_root) else r_root
        rt = r_tip(s / ln) if callable(r_tip) else r_tip
        for (r, dx) in ((rr, -th / 2), (rt, -th / 2), (rt, th / 2), (rr, th / 2)):
            verts.append(V((x0 + s + dx, y + r * c, z + r * sn)))
    for k in range(n):
        a, b = 4 * k, 4 * (k + 1)
        faces += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1), (a + 2, a + 3, b + 3, b + 2)]
    return verts, faces, None


def screw(x0, ln, y, z, r0, r1, tip0, tip1, pitch, hand, name, rate, heat='screw'):
    """A screw (root cone + flight) that spins about its axis in the viewer."""
    with ctx(spin=f'x:{rate}', origin=(x0 + ln / 2, y, z), name=name, cut='inner', heat=heat):
        lathe((x0, y, z), [(r0 * 0.6, -0.02), (r0, 0), (r1, ln), (r1 * 0.5, ln + 0.06)], 'screw', ax=(1, 0, 0), seg=12, cap0=True, cap1=True)
        emit(g_flight(x0 + 0.05, ln - 0.1, y, z, lambda t: r0 + (r1 - r0) * t, lambda t: tip0 + (tip1 - tip0) * t, pitch, pitch * 0.2, hand, 16), 'screw')


# ---------------------------------------------------------------- buildings
def shed(x0, y0, x1, y1, h, unit, doors=(), dado=1.2, crane=False, windows=True, mat='wall', floor=True):
    """Portal-frame building, cut open in cutaway: wall cladding panels hide while they face the camera (the far walls
    stay as the inside of the box), the roof hides, the concrete dado stays. doors: (side 's'|'n'|'e'|'w', pos, w, h)."""
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        if floor:
            box((cx, cy, 0), (W, D, 0.06), 'floor', bevel=0)
        walls = {'s': ((cx, y0), (W, 0.25), (0, -1, 0)), 'n': ((cx, y1), (W, 0.25), (0, 1, 0)),
                 'w': ((x0, cy), (0.25, D), (-1, 0, 0)), 'e': ((x1, cy), (0.25, D), (1, 0, 0))}
        for side, (c, s, n) in walls.items():
            along_x = abs(n[1]) > 0.5
            ln = s[0] if along_x else s[1]
            box((c[0], c[1], 0), (s[0] + (0.3 if along_x else 0.1), s[1] + (0.1 if along_x else 0.3), dado), 'concrete2', bevel=0.02)
            with cover(n):
                box((c[0], c[1], dado), (s[0], s[1], h - dado), mat, bevel=0.03)
                o = 0.15
                # cladding ribs and fascia band
                k = int(ln / 1.5)
                for i in range(1, k):
                    t = -ln / 2 + i * ln / k
                    if along_x:
                        box((c[0] + t, c[1] + n[1] * o, dado), (0.06, 0.05, h - dado - 0.6), mat, bevel=0)
                    else:
                        box((c[0] + n[0] * o, c[1] + t, dado), (0.05, 0.06, h - dado - 0.6), mat, bevel=0)
                if along_x:
                    box((c[0], c[1] + n[1] * 0.16, h - 0.6), (s[0] + 0.3, 0.08, 0.6), 'band', bevel=0)
                    if windows:
                        box((c[0], c[1] + n[1] * 0.17, h * 0.55), (ln - 3, 0.05, 1.3), 'glass', bevel=0)
                else:
                    box((c[0] + n[0] * 0.16, c[1], h - 0.6), (0.08, s[1] + 0.3, 0.6), 'band', bevel=0)
                    if windows:
                        box((c[0] + n[0] * 0.17, c[1], h * 0.55), (0.05, ln - 3, 1.3), 'glass', bevel=0)
                for (ds, pos, dw, dh) in doors:
                    if ds != side:
                        continue
                    if along_x:
                        box((pos, c[1] + n[1] * 0.2, 0), (dw, 0.08, dh), 'roof', bevel=0)
                        box((pos, c[1] + n[1] * 0.3, dh), (dw + 0.4, 0.3, 0.35), 'band', bevel=0.02)
                    else:
                        box((c[0] + n[0] * 0.2, pos, 0), (0.08, dw, dh), 'roof', bevel=0)
                        box((c[0] + n[0] * 0.3, pos, dh), (0.3, dw + 0.4, 0.35), 'band', bevel=0.02)
        # steel columns along the long walls (hide with their wall), roof trusses and roof (hide in cutaway)
        long_x = W >= D
        span = W if long_x else D
        nb = max(2, int(span / 6))
        for side in (-1, 1):
            nrm = (0, side, 0) if long_x else (side, 0, 0)
            with cover(nrm):
                for i in range(nb + 1):
                    t = -span / 2 + 0.4 + i * (span - 0.8) / nb
                    if long_x:
                        box((cx + t, cy + side * (D / 2 - 0.45), 0), (0.4, 0.5, h), 'struct', bevel=0.02)
                    else:
                        box((cx + side * (W / 2 - 0.45), cy + t, 0), (0.5, 0.4, h), 'struct', bevel=0.02)
                if crane:
                    if long_x:
                        box((cx, cy + side * (D / 2 - 0.9), h - 2.2), (W - 0.6, 0.4, 0.6), 'struct', bevel=0.02)
                    else:
                        box((cx + side * (W / 2 - 0.9), cy, h - 2.2), (0.4, D - 0.6, 0.6), 'struct', bevel=0.02)
        ridge = h + min(1.8, (D if long_x else W) * 0.07)
        with ctx(cut='cover'):
            e = 0.45
            if long_x:
                emit(([V((x0 - e, y0 - e, h)), V((x1 + e, y0 - e, h)), V((x1 + e, cy, ridge)), V((x0 - e, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x1 + e, y1 + e, h)), V((x0 - e, y1 + e, h)), V((x0 - e, cy, ridge)), V((x1 + e, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x0 - e, y0 - e, h)), V((x0 - e, cy, ridge)), V((x0 - e, y1 + e, h))], [(0, 1, 2)], None), mat)
                emit(([V((x1 + e, y1 + e, h)), V((x1 + e, cy, ridge)), V((x1 + e, y0 - e, h))], [(0, 1, 2)], None), mat)
                emit(([V((x0 - e, y0 - e, h - 0.02)), V((x0 - e, y1 + e, h - 0.02)), V((x1 + e, y1 + e, h - 0.02)), V((x1 + e, y0 - e, h - 0.02))], [(0, 1, 2, 3)], None), 'roof')
                for i in range(1, nb):
                    xx = x0 + i * W / nb
                    box((xx, cy, h - 0.7), (0.25, D - 0.6, 0.7), 'struct', bevel=0)
                for i in range(int(W / 12)):
                    box((x0 + 6 + i * 12, cy, ridge - 0.1), (3.0, 1.6, 0.5), 'alu', bevel=0.05)
                # skylight strips
                for sy in (-1, 1):
                    yy = cy + sy * D * 0.25
                    zz = h + (ridge - h) * 0.5 + 0.03
                    box((cx, yy, zz), (W - 4, 1.2, 0.04), 'glass', bevel=0)
            else:
                emit(([V((x0 - e, y1 + e, h)), V((x0 - e, y0 - e, h)), V((cx, y0 - e, ridge)), V((cx, y1 + e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x1 + e, y0 - e, h)), V((x1 + e, y1 + e, h)), V((cx, y1 + e, ridge)), V((cx, y0 - e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x0 - e, y0 - e, h)), V((x1 + e, y0 - e, h)), V((cx, y0 - e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x1 + e, y1 + e, h)), V((x0 - e, y1 + e, h)), V((cx, y1 + e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x0 - e, y0 - e, h - 0.02)), V((x0 - e, y1 + e, h - 0.02)), V((x1 + e, y1 + e, h - 0.02)), V((x1 + e, y0 - e, h - 0.02))], [(0, 1, 2, 3)], None), 'roof')
                for i in range(1, nb):
                    yy = y0 + i * D / nb
                    box((cx, yy, h - 0.7), (W - 0.6, 0.25, 0.7), 'struct', bevel=0)
            if crane:
                # EOT crane bridge parked at one end
                if long_x:
                    box((x0 + 3, cy, h - 1.6), (1.4, D - 1.4, 0.8), 'yellow', bevel=0.05)
                    box((x0 + 3, cy - 2, h - 2.3), (1.2, 1.6, 0.7), 'yellow', bevel=0.05)


def ext_aisle(x0, y0, x1, y1, unit):
    with ctx(unit=unit, asset=None):
        box(((x0 + x1) / 2, (y0 + y1) / 2, 0.06), (x1 - x0, y1 - y0, 0.012), 'yellow', bevel=0)


# ---------------------------------------------------------------- extrusion line
def tank(x0, x1, y, z0, h, asset, ys, pr, vac_first=False):
    """Vacuum calibration / spray cooling tank: stainless tub on legs; the front wall and the lid are covers,
    inside are the water, the spray headers, the pipe supports (and the calibrator sleeve in the vacuum tank)."""
    w = 1.25
    xm, ln = (x0 + x1) / 2, x1 - x0
    with ctx(asset=asset, heat='vac'):
        # frame on rails
        for xx in (x0 + 0.35, xm, x1 - 0.35):
            for sy in (-1, 1):
                box((xx, y + sy * 0.5, 0.08), (0.12, 0.12, z0 - 0.08), 'struct', bevel=0.01)
            box((xx, y, z0 - 0.16), (0.14, 1.12, 0.14), 'struct', bevel=0.01)
            for sy in (-1, 1):
                cyl((xx - 0.12, y + sy * 0.5, 0.06), (xx + 0.12, y + sy * 0.5, 0.06), 0.06, 'dark', seg=8)
        for sy in (-1, 1):
            box((xm, y + sy * 0.5, 0.0), (ln + 0.6, 0.08, 0.03), 'steel', bevel=0)
            box((xm, y + sy * 0.5, z0 - 0.3), (ln - 0.4, 0.1, 0.14), 'struct', bevel=0.01)
        # tub: floor, back wall, end walls
        box((xm, y, z0), (ln, w, 0.05), 'stainless', bevel=0.01)
        box((xm, y + w / 2 - 0.02, z0), (ln, 0.04, h), 'stainless', bevel=0)
        for xx in (x0 + 0.02, x1 - 0.02):
            box((xx, y, z0), (0.04, w, h), 'stainless', bevel=0)
        # flanges where the pipe passes
        for xx in (x0, x1):
            for yy in ys:
                lathe((xx, y + yy, ZC), [(pr + 0.04, -0.06), (pr + 0.12, -0.06), (pr + 0.12, 0.06), (pr + 0.04, 0.06)], 'steel', ax=(1, 0, 0), seg=14)
        # front wall with windows (cover, hides when it faces the camera)
        with cover((0, -1, 0)):
            box((xm, y - w / 2 + 0.02, z0), (ln, 0.04, h), 'stainless', bevel=0)
            k = max(2, int(ln / 1.6))
            for i in range(k):
                wx = x0 + (i + 0.5) * ln / k
                box((wx, y - w / 2 - 0.005, z0 + 0.25), (ln / k - 0.35, 0.02, h - 0.5), 'glass', bevel=0)
            for i in range(k + 1):
                box((x0 + i * ln / k, y - w / 2 - 0.02, z0), (0.07, 0.05, h), 'stainless', bevel=0)
        # lid in sections with handles (cover)
        with cover((0, 0, 1)):
            k = max(2, int(ln / 1.6))
            for i in range(k):
                lx = x0 + (i + 0.5) * ln / k
                box((lx, y, z0 + h), (ln / k - 0.03, w + 0.06, 0.05), 'stainless', bevel=0.01)
                cyl((lx - 0.2, y - w / 2 + 0.05, z0 + h + 0.1), (lx + 0.2, y - w / 2 + 0.05, z0 + h + 0.1), 0.02, 'steel', seg=6)
            cyl((x0, y + w / 2 - 0.02, z0 + h + 0.05), (x1, y + w / 2 - 0.02, z0 + h + 0.05), 0.035, 'steel', seg=8)
        # inside: water, spray headers, pipe cradles, calibrator
        with ctx(cut='inner'):
            box((xm, y, z0 + 0.05), (ln - 0.08, w - 0.08, 0.32), 'water', bevel=0)
            for sy in (-0.38, 0.38):
                cyl((x0 + 0.1, y + sy, z0 + h - 0.16), (x1 - 0.1, y + sy, z0 + h - 0.16), 0.035, 'steel', seg=8)
                for i in range(int(ln / 0.5)):
                    xx = x0 + 0.3 + i * 0.5
                    cyl((xx, y + sy, z0 + h - 0.16), (xx, y + sy * 0.8, z0 + h - 0.26), 0.02, 'brass', seg=6, caps=False)
            for i in range(int(ln / 1.2)):
                xx = x0 + 0.6 + i * 1.2
                for yy in ys:
                    box((xx, y + yy, z0), (0.08, 0.36, ZC - pr - z0 - 0.02), 'struct', bevel=0)
                    cyl((xx, y + yy - 0.12, ZC - pr - 0.04), (xx, y + yy + 0.12, ZC - pr - 0.04), 0.04, 'dark', seg=8)
            if vac_first:
                for yy in ys:
                    lathe((x0 + 0.05, y + yy, ZC), [(pr + 0.01, 0), (pr + 0.07, 0), (pr + 0.07, 0.55), (pr + 0.01, 0.55)], 'brass', ax=(1, 0, 0), seg=18)
                    for i in range(5):
                        lathe((x0 + 0.1 + i * 0.1, y + yy, ZC), [(pr + 0.07, 0), (pr + 0.1, 0), (pr + 0.1, 0.04), (pr + 0.07, 0.04)], 'brass', ax=(1, 0, 0), seg=18)
        # vacuum / water pump under the tank, water and vacuum piping
        pump_h((x0 + 0.9, y + 1.15, 0), 0, 0.75)
        pipe([(x0 + 0.5, y + 1.15, 0.36), (x0 + 0.5, y + 0.66, 0.36), (x0 + 0.5, y + 0.66, z0 + 0.1)], 0.06, 'steel', seg=8)
        if vac_first:
            lathe((x0 + 1.8, y + 1.0, 1.2), [(0.0, -0.1), (0.3, 0), (0.3, 0.9), (0.0, 1.0)], 'stainless', seg=16)
            pipe([(x0 + 1.8, y + 1.0, 2.2), (x0 + 1.8, y + 0.4, 2.2), (x0 + 1.8, y + 0.4, z0 + h)], 0.05, 'steel', seg=8)
            cyl((x0 + 1.4, y - w / 2 - 0.05, z0 + h - 0.25), (x0 + 1.4, y - w / 2 - 0.1, z0 + h - 0.25), 0.1, 'white', seg=12)


def extruder(n, y, pr, ys, unit):
    ext, drv = f'EXT-L0{n}', (f'DRV-L0{n}' if n != 7 else f'EXT-L0{n}')
    big = n != 7
    s = 1.0 if big else 0.82
    with ctx(asset=drv, heat='gear'):
        # cabinet bed under the drive, motor, coupling guard, gearbox, thrust housing
        box((-0.4, y, 0), (5.0, 1.3, 0.08), 'dark', bevel=0.01)
        box((-0.4, y, 0.08), (5.0, 1.2, ZC - 0.45 * s - 0.08), 'machine', bevel=0.03)
        box((-0.4, y - 0.61, 0.08), (4.6, 0.02, 0.1), 'blue', bevel=0)
        motor((-2.75, y, ZC), (1, 0, 0), 1.65, 0.45 * s, 'blue', feet=False)
        lathe((-1.05, y, ZC), [(0.26 * s, 0), (0.3 * s, 0.05), (0.3 * s, 0.4), (0.26 * s, 0.45)], 'yellow', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
        box((0.3, y, ZC - 0.6 * s), (1.5 * s, 1.15 * s, 1.25 * s), 'gearbox', bevel=0.08, segs=2)
        for i in range(5):
            box((-0.3 * s + i * 0.3 * s, y, ZC - 0.6 * s), (0.05, 1.21 * s, 1.15 * s), 'gearbox', bevel=0)
        cyl((0.3, y - 0.62 * s, ZC + 0.4 * s), (0.3, y - 0.66 * s, ZC + 0.4 * s), 0.08, 'glass', seg=10)
        lathe((1.05 * s + 0.05, y, ZC), [(0.4 * s, 0), (0.4 * s, 0.35), (0.3 * s, 0.6)], 'gearbox', ax=(1, 0, 0), seg=18, cap0=True, cap1=True)
    with ctx(asset=ext):
        bx0, bx1 = 1.8, 7.9
        ro, ri = 0.32 * s, 0.22 * s
        # lower frame with heater blowers under the barrel
        box((5.1, y, 0), (6.6, 1.0, 0.12), 'dark', bevel=0.01)
        for xx in (2.2, 7.6):
            box((xx, y, 0.12), (0.5, 0.7, ZC - ro - 0.12), 'machine', bevel=0.03)
        zones = [(3.2 + k * 0.92, 3.2 + (k + 1) * 0.92) for k in range(5)]
        for k, (z0, z1) in enumerate(zones):
            zm = (z0 + z1) / 2
            with ctx(heat=f'z{k + 1}'):
                box((zm, y, 0.12), (0.52, 0.5, 0.42), 'machine', bevel=0.03)
                cyl((zm, y - 0.25, 0.33), (zm, y - 0.29, 0.33), 0.16, 'dark', seg=14)
                box((zm, y, 0.54), (0.24, 0.24, ZC - ro - 0.6), 'steel', bevel=0)
        # barrel: the lower half stays, the upper half and the shroud open in cutaway
        tub_half(bx0, bx1, y, ZC, ro, ri, 'steel', seg=20, heat='z5')
        lid_half(bx0, bx1, y, ZC, ro, 'steel', seg=20, heat='z5')
        box((2.75, y, ZC + ro * 0.6), (0.7, 0.55, 0.3), 'steel', bevel=0.02)   # feed throat block
        for k, (z0, z1) in enumerate(zones):
            for j in range(2):
                b0 = z0 + 0.06 + j * 0.44
                prof = [(ro, 0), (ro + 0.1, 0.02), (ro + 0.1, 0.36), (ro, 0.38)]
                lathe((b0, y, ZC), prof, 'heater', ax=(1, 0, 0), seg=20, a0=0, a1=PI, heat=f'z{k + 1}')
                quad2([(b0, y - ro, ZC), (b0 + 0.38, y - ro, ZC), (b0 + 0.38, y - ro - 0.1, ZC), (b0, y - ro - 0.1, ZC)], 'heater', heat=f'z{k + 1}')
                quad2([(b0, y + ro, ZC), (b0 + 0.38, y + ro, ZC), (b0 + 0.38, y + ro + 0.1, ZC), (b0, y + ro + 0.1, ZC)], 'heater', heat=f'z{k + 1}')
                with ctx(cut='cover'):
                    lathe((b0, y, ZC), prof, 'heater', ax=(1, 0, 0), seg=20, a0=PI, a1=2 * PI, heat=f'z{k + 1}')
            # thermocouple well
            cyl((z0 + 0.46, y - ro - 0.02, ZC + 0.05), (z0 + 0.46, y - ro - 0.2, ZC + 0.05), 0.02, 'steel', seg=6)
        # shroud over the barrel (perforated guard), in zone sections
        with ctx(cut='cover'):
            for k, (z0, z1) in enumerate([(bx0 + 0.05, 3.2)] + zones):
                hk = 'z1' if k == 0 else f'z{k}'
                lathe((z0, y, ZC), [(0.5 * s, 0.01), (0.5 * s, z1 - z0 - 0.01)], 'machine', ax=(1, 0, 0), seg=20, a0=PI, a1=2 * PI, heat=hk)
                for sy in (-1, 1):
                    box(((z0 + z1) / 2, y + sy * 0.5 * s, ZC - 0.42), (z1 - z0 - 0.02, 0.03, 0.42), 'machine', bevel=0, heat=hk)
                if k:
                    for j in range(6):
                        a = PI + PI * (j + 0.5) / 6
                        cy_, cz = math.cos(a), math.sin(a)
                        box(((z0 + z1) / 2, y - 0.505 * s * cy_, ZC - 0.505 * s * cz - 0.02), (z1 - z0 - 0.2, 0.04, 0.04), 'steel', bevel=0)
            box(((bx0 + bx1) / 2, y - 0.52 * s, ZC - 0.1), (bx1 - bx0 - 0.3, 0.02, 0.06), 'blue', bevel=0)
        # twin screws inside (counter-rotating, conical: deep feed flights, shallow metering)
        for i, sy in enumerate((-1, 1)):
            screw(bx0 + 0.05, bx1 - bx0 - 0.1, y + sy * 0.1 * s, ZC, 0.06 * s, 0.075 * s, 0.115 * s, 0.09 * s, 0.36 * s, sy,
                  f'{ext}.screw{i}', -1.6 * sy)
        # doser and hopper on a frame, vacuum loader on top
        hx = 2.75
        for dx in (-0.55, 0.55):
            for dy in (-0.55, 0.55):
                box((hx + dx, y + dy, ZC + 0.3), (0.08, 0.08, 1.75 - 0.3), 'struct', bevel=0)
        box((hx, y, 3.0), (1.3, 1.3, 0.08), 'struct', bevel=0.01)
        lathe((hx, y, 3.08), [(0.14, 0), (0.75, 0.7), (0.75 * s + 0.05, 1.6), (0.7, 1.68)], 'stainless', seg=20, cap1=True)
        lathe((hx, y, 4.76), [(0.32, 0), (0.32, 0.55), (0.22, 0.75), (0.0, 0.78)], 'white', seg=16, cap0=True)
        cyl((hx, y, ZC + ro), (hx, y, 3.08), 0.1, 'stainless', seg=10)
        box((hx - 0.25, y - 0.45, 2.45), (0.5, 0.35, 0.4), 'blue', bevel=0.03)
        # screen changer and adaptor, die head on its cart
        with ctx(heat='die'):
            box((8.15, y, ZC - 0.42), (0.5, 0.95, 0.84), 'steel', bevel=0.03)
            cyl((8.15, y - 0.48, ZC), (8.15, y - 1.05, ZC), 0.1, 'chrome', seg=10)
            cyl((8.15, y - 0.65, ZC), (8.15, y - 0.95, ZC), 0.16, 'steel', seg=12)
        dx0, dx1 = 8.4, 10.0
        rd = 0.5 * s
        prof_o = [(0.24 * s, 0), (rd, 0.25), (rd, 1.25), (pr + 0.2 * s, 1.6)]
        with ctx(heat='die'):
            lathe((dx0, y, ZC), prof_o, 'steel', ax=(1, 0, 0), seg=24, a0=0, a1=PI)
            # cut faces of the die body
            for sy in (-1, 1):
                quad2([(dx0, y + sy * 0.12 * s, ZC), (dx0 + 0.25, y + sy * 0.3 * s, ZC), (dx0 + 0.25, y + sy * rd, ZC), (dx0, y + sy * 0.24 * s, ZC)], 'steel')
                quad2([(dx0 + 0.25, y + sy * 0.3 * s, ZC), (dx0 + 1.25, y + sy * (pr + 0.06), ZC), (dx0 + 1.25, y + sy * rd, ZC), (dx0 + 0.25, y + sy * rd, ZC)], 'steel')
                quad2([(dx0 + 1.25, y + sy * (pr + 0.06), ZC), (dx1, y + sy * (pr + 0.01), ZC), (dx1, y + sy * (pr + 0.2 * s), ZC), (dx0 + 1.25, y + sy * rd, ZC)], 'steel')
            with ctx(cut='cover'):
                lathe((dx0, y, ZC), prof_o, 'steel', ax=(1, 0, 0), seg=24, a0=PI, a1=2 * PI)
            for j in range(3):
                b0 = dx0 + 0.32 + j * 0.3
                lathe((b0, y, ZC), [(rd, 0), (rd + 0.06, 0.02), (rd + 0.06, 0.22), (rd, 0.24)], 'heater', ax=(1, 0, 0), seg=24, a0=0, a1=PI, heat='die')
                with ctx(cut='cover'):
                    lathe((b0, y, ZC), [(rd, 0), (rd + 0.06, 0.02), (rd + 0.06, 0.22), (rd, 0.24)], 'heater', ax=(1, 0, 0), seg=24, a0=PI, a1=2 * PI, heat='die')
        # inside the die: spider, mandrel and the melt annulus forming the pipe
        with ctx(cut='inner'):
            lathe((dx0 + 0.05, y, ZC), [(0.0, 0), (0.1 * s, 0.1), (0.24 * s, 0.4), (pr - 0.02, 1.2), (pr - 0.04, 1.55)], 'chrome', ax=(1, 0, 0), seg=20, cap1=True, heat='die')
            for j in range(4):
                a = j * PI / 2 + PI / 4
                box((dx0 + 0.55, y + math.cos(a) * 0.22 * s, ZC + math.sin(a) * 0.22 * s - 0.02), (0.18, 0.04, 0.04), 'chrome', bevel=0, heat='die')
            lathe((dx0 + 0.3, y, ZC), [(0.27 * s, 0), (pr + 0.04, 0.95), (pr + 0.0, 1.3)], 'orange', ax=(1, 0, 0), seg=20, heat='melt')
        box((9.2, y, 0), (1.2, 0.9, 0.1), 'dark', bevel=0.01)
        for dx in (-0.45, 0.45):
            box((9.2 + dx, y, 0.1), (0.1, 0.7, ZC - rd - 0.1), 'struct', bevel=0)
        box((9.2, y, ZC - rd - 0.12), (1.0, 0.8, 0.1), 'struct', bevel=0)
        # operator panel with HMI
        px = -1.6
        box((px, y - 1.95, 0), (2.0, 0.55, 2.0), 'machine', bevel=0.03)
        box((px, y - 1.95, 2.0), (2.04, 0.59, 0.1), 'blue', bevel=0.01)
        box((px - 0.4, y - 2.235, 1.2), (0.55, 0.02, 0.4), 'screen', bevel=0)
        for i in range(3):
            cyl((px + 0.25 + i * 0.12, y - 2.22, 1.35), (px + 0.25 + i * 0.12, y - 2.26, 1.35), 0.03, 'red' if i == 0 else 'yellow' if i == 1 else 'steel', seg=8)
        # melt pressure transducer at the adaptor
        cyl((8.15, y, ZC + 0.42), (8.15, y, ZC + 0.75), 0.03, 'steel', seg=6)
        box((8.15, y, ZC + 0.75), (0.12, 0.12, 0.14), 'blue', bevel=0)


def ext_line(n, y, pmat, pr, twin):
    ext, vac, ho = f'EXT-L0{n}', f'VAC-L0{n}', f'HO-L0{n}'
    utg = f'UTG-L0{n}' if n != 7 else None
    unit = f'l0{n}'
    ys = (-0.22, 0.22) if twin else (0.0,)
    with ctx(unit=unit):
        extruder(n, y, pr, ys, unit)
        # tanks: vacuum calibration, two spray tanks
        tank(10.5, 16.5, y, 0.55, 1.3, vac, ys, pr, vac_first=True)
        tank(17.2, 23.6, y, 0.55, 1.15, vac, ys, pr)
        tank(24.2, 30.6, y, 0.55, 1.15, vac, ys, pr)
        # the pipe from the die to the cutter (stripes move along it), hot at the die, cool after the spray tanks
        segs = [(10.0, 10.5, 'p0', ext), (10.5, 16.5, 'p1', vac), (16.5, 23.6, 'p2', vac), (23.6, 30.6, 'p3', vac), (30.6, 38.4, 'p4', ho)]
        for yy in ys:
            for (a0, a1, hk, asset) in segs:
                emit(g_sweep([(a0, y + yy, ZC), (a1, y + yy, ZC)], pr, 14, caps=False, uv_len=0.6), pmat, asset=asset, heat=hk, flow='pipe')
        # chilled water drops to the tanks
        pipe([(16.85, -3.2, 6.4), (16.85, y - 0.9, 6.4), (16.85, y - 0.9, 2.2), (16.85, y + 0.75, 2.2), (16.85, y + 0.75, 1.4)], 0.06, 'pipe_w', seg=8, bend=0.2, asset=vac)
        pipe([(17.2, y + 0.75, 1.4), (16.5, y + 0.75, 1.4)], 0.06, 'pipe_w', seg=8, asset=vac)
        # ultrasonic wall gauge (or the inkjet printer on L07)
        gx = 31.6
        if utg:
            with ctx(asset=utg):
                lathe((gx - 0.22, y, ZC), [(pr + 0.2, 0), (pr + 0.55, 0), (pr + 0.55, 0.44), (pr + 0.2, 0.44), (pr + 0.2, 0)], 'orange', ax=(1, 0, 0), seg=24)
                lathe((gx - 0.24, y, ZC), [(pr + 0.18, 0), (pr + 0.24, 0), (pr + 0.24, 0.48), (pr + 0.18, 0.48)], 'dark', ax=(1, 0, 0), seg=24)
                for j in range(8):
                    a = j * PI / 4
                    cyl((gx, y + math.cos(a) * (pr + 0.2), ZC + math.sin(a) * (pr + 0.2)), (gx, y + math.cos(a) * (pr + 0.08), ZC + math.sin(a) * (pr + 0.08)), 0.025, 'steel', seg=6)
                box((gx, y, 0), (0.9, 0.9, 0.08), 'dark', bevel=0.01)
                box((gx, y, 0.08), (0.3, 0.5, ZC - pr - 0.55 - 0.08), 'machine', bevel=0.02)
                box((gx + 0.9, y - 1.3, 0), (0.7, 0.5, 1.55), 'white', bevel=0.03)
                box((gx + 0.9, y - 1.56, 1.0), (0.5, 0.02, 0.4), 'screen', bevel=0)
                pipe([(gx + 0.9, y - 1.05, 1.4), (gx + 0.9, y - 0.4, 1.4), (gx + 0.2, y - 0.4, ZC + pr + 0.5)], 0.025, 'dark', seg=6)
        else:
            with ctx(asset=ho):
                box((gx, y, 0), (0.8, 1.2, 0.85), 'machine', bevel=0.03)
                box((gx, y, ZC + 0.2), (0.4, 0.9, 0.3), 'dark', bevel=0.03)
                box((gx + 0.9, y - 1.3, 0), (0.6, 0.5, 1.4), 'white', bevel=0.03)
        with ctx(asset=ho):
            # caterpillar haul-off
            hx = 34.0
            box((hx, y, 0), (3.0, 1.5, 0.08), 'dark', bevel=0.01)
            box((hx, y, 0.08), (3.0, 1.4, 0.72), 'machine', bevel=0.04)
            box((hx, y - 0.71, 0.72), (3.0, 0.02, 0.08), 'blue', bevel=0)
            for xx in (hx - 1.45, hx + 1.45):
                box((xx, y, 0.8), (0.1, 1.4, 1.6), 'machine', bevel=0.02)
            box((hx, y, 2.4), (3.0, 1.4, 0.35), 'machine', bevel=0.04)
            box((hx, y, 2.75), (3.04, 1.44, 0.05), 'blue', bevel=0)
            for yy in ys:
                for (zb, zt) in ((0.95, ZC - pr - 0.01), (ZC + pr + 0.01, 2.25)):
                    box((hx, y + yy, zb), (2.6, 0.32 if not twin else 0.26, zt - zb), 'dark', bevel=0.1, segs=2)
                    for i in range(11):
                        zz = zt - 0.04 if zb < ZC else zb
                        box((hx - 1.25 + i * 0.25, y + yy, zz), (0.12, 0.34 if not twin else 0.28, 0.04), 'steel', bevel=0)
            for dx in (-0.8, 0.8):
                cyl((hx + dx, y, 2.75), (hx + dx, y, 3.25), 0.09, 'chrome', seg=10)
                cyl((hx + dx, y, 3.05), (hx + dx, y, 3.45), 0.13, 'steel', seg=12)
            box((hx, y - 1.1, 0), (0.6, 0.4, 1.4), 'machine', bevel=0.03)
            box((hx, y - 1.31, 0.9), (0.4, 0.02, 0.3), 'screen', bevel=0)
            # planetary saw cutter with chip extraction
            cx = 37.6
            box((cx, y, 0), (2.0, 1.7, 0.08), 'dark', bevel=0.01)
            box((cx, y, 0.08), (1.9, 1.6, 2.2), 'machine', bevel=0.05)
            box((cx, y, 2.28), (1.94, 1.64, 0.08), 'blue', bevel=0.01)
            box((cx, y - 0.81, 0.9), (1.2, 0.02, 0.9), 'glass', bevel=0)
            pipe([(cx + 0.4, y + 0.5, 2.3), (cx + 0.4, y + 0.5, 4.2), (cx + 0.4, y + 3.5, 4.2)], 0.14, 'alu', seg=12, bend=0.5)
            # tipping table with V rollers, then the belling (socketing) machine
            t0, t1 = 39.2, 45.4
            box(((t0 + t1) / 2, y, 0.86), (t1 - t0, 1.0, 0.08), 'struct', bevel=0.01)
            for i in range(6):
                xx = t0 + 0.3 + i * (t1 - t0 - 0.6) / 5
                for sy in (-1, 1):
                    box((xx, y + sy * 0.42, 0), (0.12, 0.12, 0.86), 'struct', bevel=0)
                for yy in ys:
                    for sy in (-1, 1):
                        cyl((xx, y + yy + sy * 0.03, 0.97 + 0.05), (xx, y + yy + sy * (0.03 + pr * 1.4), 0.97 + pr * 0.7 + 0.05), 0.05, 'dark', seg=8)
            for yy in ys:
                cyl((t0 + 0.4, y + yy, 1.02 + pr + 0.05), (t1 - 0.3, y + yy, 1.02 + pr + 0.05), pr, pmat, seg=14)
            with ctx(heat='bell'):
                bx = 46.8
                box((bx, y, 0), (2.4, 2.2, 0.1), 'dark', bevel=0.01)
                box((bx, y, 0.1), (2.2, 2.0, 1.1), 'machine', bevel=0.04)
                box((bx - 0.4, y, 1.2), (1.2, 1.4, 0.9), 'heater', bevel=0.05)
                box((bx + 0.6, y, 1.2), (0.8, 1.6, 1.3), 'machine', bevel=0.04)
                box((bx + 0.6, y, 2.5), (0.84, 1.64, 0.08), 'blue', bevel=0.01)
                box((bx - 0.4, y - 0.71, 1.4), (0.8, 0.02, 0.4), 'glass', bevel=0)
            # finished pipes in the rack beside the table
            for r in range(3):
                for k in range(6 - r):
                    yy = y - 1.5 - k * pr * 2.05 - r * pr
                    zz = 0.3 + pr + r * pr * 1.75
                    cyl((t0 + 0.2, yy, zz), (t1 - 0.4, yy, zz), pr, pmat, seg=12)
            for xx in (t0 + 0.6, t1 - 0.8):
                box((xx, y - 1.5 - 0.7, 0), (0.15, 1.6, 0.3), 'wood', bevel=0)


def hall():
    shed(-5, -6, 57, 21.5, 9.5, 'hall', doors=(('e', 5, 5, 5), ('s', 52, 5, 5)), crane=True)
    with ctx(unit='hall'):
        ext_aisle(49.0, -5.6, 49.25, 21.1, 'hall')
        ext_aisle(51.4, -5.6, 51.65, 21.1, 'hall')
        for i in range(2):
            ext_aisle(-4.6, -3.0 + i * 2.6, 48.8, -2.85 + i * 2.6, 'hall')
        # MCC panels on the back wall
        for k in range(10):
            box((1 + k * 1.0, 20.75, 0.05), (0.95, 0.6, 2.2), 'machine', bevel=0.02)
            box((1 + k * 1.0, 20.44, 1.2), (0.5, 0.02, 0.7), 'band', bevel=0)
        # finished pipe bundles near the door, a forklift
        for (n, y, pmat, pr, twin) in LINES:
            for j in range(2):
                for kz in range(2):
                    bundle((53.6, y - 1.6 + j * 2.0, 0.08 + kz * 0.95), pmat, 0.08 if pmat == 'cpvc' else 0.11)
        forklift((50.4, 10.0), PI / 2)
    # chilled water header along the south side of the hall
    pipe([(-4.6, -3.2, 6.4), (48, -3.2, 6.4), (48, -3.2, 7.4), (57.5, -3.2, 7.4)], 0.18, 'pipe_w', seg=12, bend=0.6, unit='hall', flow='chw')
    pipe([(-4.6, -2.7, 6.4), (48.5, -2.7, 6.4), (48.5, -2.7, 7.0), (57.5, -2.7, 7.0)], 0.14, 'pipe_w', seg=12, bend=0.5, unit='hall')
    pipe([(-4.6, -4.2, 7.0), (57.5, -4.2, 7.0)], 0.08, 'pipe_a', seg=10, unit='hall', flow='air')
    with ctx(unit='hall', asset=None):
        for x in range(0, 48, 6):
            box((x, -3.2, 6.1), (0.12, 1.6, 0.1), 'struct', bevel=0)
            box((x, -3.9, 6.1), (0.1, 0.1, 3.4), 'struct', bevel=0)
    for (n, y, pmat, pr, twin) in LINES:
        ext_line(n, y, pmat, pr, twin)


def bundle(at, pmat, pr):
    x, y, z = at
    for r in range(4):
        for k in range(5 - (r % 2)):
            yy = y - 0.5 + k * pr * 2.05 + (r % 2) * pr
            zz = z + 0.12 + pr + r * pr * 1.8
            cyl((x - 2.8, yy, zz), (x + 2.8, yy, zz), pr, pmat, seg=10)
    for dx in (-2.0, 0.0, 2.0):
        box((x + dx, y, z), (0.12, 1.2, 0.1), 'wood', bevel=0)
        box((x + dx, y, z + 0.1), (0.04, 1.1, pr * 7.5), 'dark', bevel=0)


def forklift(at, rot):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (2.2, 1.1, 0.75), 'yellow', bevel=0.1, segs=2)
        box((-0.7, 0, 1.0), (0.6, 1.0, 0.5), 'dark', bevel=0.08)
        for dy in (-0.5, 0.5):
            beam((-0.35, dy, 1.0), (0.15, dy, 2.1), 0.06, 'dark')
            beam((0.5, dy, 1.0), (0.15, dy, 2.1), 0.06, 'dark')
        box((-0.1, 0, 2.1), (1.2, 1.1, 0.06), 'dark', bevel=0)
        for dy in (-0.35, 0.35):
            box((1.2, dy, 0), (0.08, 0.12, 2.6), 'steel', bevel=0)
            box((1.8, dy, 0.08), (1.2, 0.12, 0.05), 'steel', bevel=0)
        for dx in (-0.7, 0.7):
            for dy in (-0.55, 0.55):
                cyl((dx, dy, 0.3), (dx, dy * 1.1, 0.3), 0.3, 'dark', seg=12)


# ---------------------------------------------------------------- CPD bay
def mixer_vessel(o, prof, mat, heat, inner):
    """Vertical vessel split in four quarter covers (each hides while it faces the camera); inner() draws inside."""
    for q in range(4):
        a0 = q * PI / 2
        mid = a0 + PI / 4
        # lathe frame for z: point = (-sin t, cos t)
        n = (-math.sin(mid), math.cos(mid), 0)
        with cover(n):
            lathe(o, prof, mat, seg=32, a0=a0, a1=a0 + PI / 2, heat=heat)
    with ctx(cut='inner'):
        inner()


def cpd_set(a, x, y):
    with ctx(asset=a, unit=a.lower()), xf((x, y, 0)):
        # mezzanine: columns, deck, handrails, stair
        for dx in (-2.8, 2.8):
            for dy in (-2.0, 2.0):
                box((dx, dy, 0), (0.3, 0.3, 4.2), 'struct', bevel=0.02)
        for dy in (-2.0, 2.0):
            box((0, dy, 3.85), (6.0, 0.25, 0.35), 'struct', bevel=0.01)
        box((0, 0, 4.2), (6.0, 4.4, 0.12), 'steel', bevel=0.02)
        handrail((-3.0, -2.2), (1.8, -2.2), 4.32)
        handrail((-3.0, 2.2), (3.0, 2.2), 4.32)
        handrail((-3.0, -2.2), (-3.0, 2.2), 4.32)
        handrail((3.0, -0.6), (3.0, 2.2), 4.32)
        for sy in (-1, 1):
            beam((3.2, -1.45 + sy * 0.45, 4.2), (6.6, -1.45 + sy * 0.45, 0.0), 0.12, 'struct')
        for i in range(15):
            t = (i + 0.5) / 15
            box((3.2 + 3.4 * t, -1.45, 4.2 - 4.2 * t - 0.03), (0.24, 0.9, 0.04), 'steel', bevel=0)
        # hot mixer on the deck, belt drive and motor
        hx = -1.0
        mixer_vessel((hx, 0, 4.32), [(0.0, 0.0), (0.95, 0.05), (1.05, 0.25), (1.05, 1.7), (0.95, 1.85), (0.45, 2.05), (0.0, 2.1)], 'stainless', 'hot',
                     lambda: hot_inside(hx))
        lathe((hx, 0, 4.32), [(1.12, 0.3), (1.12, 0.36)], 'steel', seg=32)
        lathe((hx, 0, 4.32), [(1.12, 1.55), (1.12, 1.61)], 'steel', seg=32)
        cyl((hx, 0, 6.4), (hx, 0, 6.9), 0.14, 'stainless', seg=12)
        cyl((hx + 0.55, 0.55, 6.2), (hx + 0.55, 0.55, 6.9), 0.07, 'chrome', seg=8)
        cyl((hx + 0.55, 0.55, 6.9), (hx + 0.55, 0.55, 7.2), 0.1, 'steel', seg=10)
        box((hx, -1.6, 4.32), (0.8, 0.9, 0.5), 'yellow', bevel=0.05)
        motor((hx, -1.7, 4.82), (0, 0, 1), 1.1, 0.4, 'blue')
        box((hx, -0.85, 4.32), (0.5, 1.2, 0.22), 'yellow', bevel=0.05)
        # discharge valve and chute to the cooler
        box((hx + 1.15, 0, 4.6), (0.4, 0.5, 0.45), 'stainless', bevel=0.03)
        pipe([(hx + 1.3, 0, 4.6), (hx + 1.3, 0, 4.0), (0.8, 0, 3.15)], 0.16, 'stainless', seg=12, bend=0.3)
        cyl((hx + 1.5, 0, 4.82), (hx + 1.9, 0, 4.82), 0.06, 'chrome', seg=8)
        # cooler below the deck
        mixer_vessel((0.8, 0, 0.6), [(0.0, 0.0), (1.5, 0.05), (1.6, 0.3), (1.6, 1.9), (1.45, 2.1), (0.5, 2.3), (0.0, 2.35)], 'stainless', 'cool',
                     lambda: cool_inside(0.8))
        lathe((0.8, 0, 0.6), [(1.66, 0.4), (1.66, 1.8)], 'alu', seg=32, a0=PI * 0.25, a1=PI * 0.75)
        for k in range(4):
            th = k * PI / 2 + PI / 4
            box((0.8 + 1.4 * math.cos(th), 1.4 * math.sin(th), 0), (0.2, 0.2, 0.75), 'struct', bevel=0.01)
        motor((2.7, -0.9, 0.5), (0, 1, 0), 1.0, 0.38, 'blue')
        box((2.7, 0.3, 0.12), (0.5, 1.4, 0.7), 'yellow', bevel=0.05)
        box((2.7, -0.4, 0), (0.9, 2.4, 0.12), 'dark', bevel=0.02)
        box((0.8 + 1.55, 0.9, 0.7), (0.45, 0.4, 0.4), 'stainless', bevel=0.03)
        # weighing hopper over the hot mixer on load cells
        for dx in (-0.6, 0.6):
            for dy in (-0.6, 0.6):
                box((hx + dx, dy, 4.32), (0.1, 0.1, 3.0), 'struct', bevel=0)
        box((hx, 0, 7.3), (1.4, 1.4, 0.1), 'struct', bevel=0.01)
        lathe((hx, 0, 6.95), [(0.12, 0), (0.7, 0.65), (0.7, 1.35), (0.6, 1.45)], 'stainless', seg=20, cap1=True)
        # control panel
        box((-2.3, -1.4, 4.32), (0.8, 0.45, 1.6), 'machine', bevel=0.03)
        box((-2.3, -1.63, 5.3), (0.5, 0.02, 0.35), 'screen', bevel=0)


def hot_inside(hx):
    lathe((hx, 0, 4.37), [(0.0, 0.0), (0.98, 0.0), (0.9, 0.55), (0.5, 0.75), (0.0, 0.8)], 'blend', seg=24, heat='hot')
    with ctx(spin='y:5.0', origin=(hx, 0, 4.6), name='mixer.hot'):
        cyl((hx, 0, 4.37), (hx, 0, 5.3), 0.09, 'chrome', seg=10)
        for k in range(3):
            th = k * 2 * PI / 3
            box((hx + math.cos(th) * 0.45, math.sin(th) * 0.45, 4.45), (0.85, 0.12, 0.05), 'chrome', bevel=0, rotz=th)
            box((hx + math.cos(th + 0.5) * 0.42, math.sin(th + 0.5) * 0.42, 4.75), (0.75, 0.1, 0.05), 'chrome', bevel=0, rotz=th + 0.5)


def cool_inside(cx):
    lathe((cx, 0, 0.65), [(0.0, 0.0), (1.52, 0.0), (1.4, 0.6), (0.6, 0.8), (0.0, 0.85)], 'blend', seg=24, heat='cool')
    with ctx(spin='y:1.2', origin=(cx, 0, 1.0), name='mixer.cool'):
        cyl((cx, 0, 0.65), (cx, 0, 1.8), 0.1, 'chrome', seg=10)
        for k in range(2):
            th = k * PI
            box((cx + math.cos(th) * 0.75, math.sin(th) * 0.75, 0.7), (1.4, 0.16, 0.06), 'chrome', bevel=0, rotz=th + 0.3)


def silo(x, y, cream=False):
    with ctx(unit='bay', asset=None):
        box((x, y, 0), (5.2, 5.2, 0.25), 'concrete', bevel=0.04)
        lathe((x, y, 0), [(0.22, 2.6), (2.0, 5.1), (2.0, 14.2), (1.85, 14.5), (0.9, 15.0), (0.25, 15.15)], 'white' if cream else 'alu', seg=32)
        for k in range(4):
            th = k * PI / 2 + PI / 4
            px, py = x + 1.75 * math.cos(th), y + 1.75 * math.sin(th)
            box((px, py, 0.25), (0.22, 0.22, 5.0), 'struct', bevel=0.01)
            th2 = th + PI / 2
            qx, qy = x + 1.75 * math.cos(th2), y + 1.75 * math.sin(th2)
            beam((px, py, 0.6), (qx, qy, 4.6), 0.07, 'struct')
            beam((px, py, 4.6), (qx, qy, 0.6), 0.07, 'struct')
        lathe((x, y, 0), [(2.02, 8.0), (2.02, 8.08)], 'steel', seg=32)
        lathe((x, y, 0), [(2.02, 11.2), (2.02, 11.28)], 'steel', seg=32)
        # rotary valve and conveying pick-up under the cone
        box((x, y, 2.0), (0.5, 0.5, 0.55), 'steel', bevel=0.03)
        motor((x + 0.25, y, 2.27), (1, 0, 0), 0.45, 0.14, 'blue', feet=False)
        # ladder with cage and roof handrail
        lx, ly = x - 2.1, y
        for sy in (-0.25, 0.25):
            cyl((lx, ly + sy, 0.25), (lx, ly + sy, 15.6), 0.03, 'yellow', seg=6)
        for k in range(10):
            z = 3.0 + k * 1.3
            lathe((lx - 0.35, ly, z), [(0.38, 0), (0.38, 0.05)], 'yellow', seg=10, a0=PI * 0.0, a1=PI)
        lathe((x, y, 15.0), [(1.6, 0.5), (1.6, 0.55)], 'yellow', seg=24)
        for k in range(8):
            th = k * PI / 4
            cyl((x + 1.6 * math.cos(th), y + 1.6 * math.sin(th), 14.6), (x + 1.6 * math.cos(th), y + 1.6 * math.sin(th), 15.55), 0.025, 'yellow', seg=6, caps=False)
        # fill pipe up the side with the truck coupling
        pipe([(x + 1.2, y - 2.3, 1.0), (x + 1.2, y - 2.3, 14.8), (x + 0.6, y - 1.2, 15.0)], 0.07, 'steel', seg=8, bend=0.4)


def cpd_bay():
    shed(-25, -4, -8.5, 19, 12.5, 'bay', doors=(('e', 4, 4.5, 4.5),))
    with ctx(unit='bay', asset=None):
        # resin and additive bags on pallets, control room
        for (x, y) in ((-22.4, 16.4), (-20.8, 16.4), (-22.4, 14.9)):
            box((x, y, 0.06), (1.3, 1.1, 0.14), 'wood', bevel=0.01)
            for k in range(3):
                box((x, y, 0.2 + k * 0.28), (1.2, 1.0, 0.27), 'blend', bevel=0.08)
        box((-22, -1.6, 0.06), (4, 3, 3), 'machine', bevel=0.04)
        box((-22, -0.08, 0.9), (3.6, 0.04, 1.6), 'glass', bevel=0)
        box((-22, -1.6, 3.06), (4.2, 3.2, 0.12), 'band', bevel=0.02)
        # additive bag dump station with dust hood
        box((-12, 8, 0.06), (2, 2, 1.0), 'yellow', bevel=0.05)
        emit(g_frustum_rect((-12, 8, 1.06), (1.6, 1.6), (0.6, 0.6), 0.8), 'steel')
        lathe((-12, 8, 1.06), [(0.25, 1.5), (0.25, 2.2)], 'steel', seg=12)
    for (a, x, y) in CPD:
        cpd_set(a, x, y)
    for i, (x, y) in enumerate(SILOS):
        silo(x, y, cream=(i == 2))
    # resin conveying from the silos to the weighing hoppers
    for i, (x, y) in enumerate(SILOS):
        ty = 3.0 if y < 8 else 12.0
        pipe([(x, y, 2.27), (x + 2.6, y, 2.27), (x + 2.6, y, 8.9), (-18.0, ty, 8.9), (-18.0, ty, 8.45)], 0.1, 'steel', seg=10, bend=0.6, unit='bay', flow='air')
    # dry blend from the coolers to the extruder hoppers in the hall
    targets = [(CPD[0], 0.0), (CPD[1], 8.0), (CPD[1], 16.0)]
    for k, ((a, x, y), ly) in enumerate(targets):
        dz = 7.6 + k * 0.35
        pipe([(x + 2.15, y + 0.9, 0.9), (-10.0, y + 0.9 + k * 0.3, 0.9), (-10.0, y + 0.9 + k * 0.3, dz), (-6.5, ly - 1.0, dz), (2.75, ly - 1.0, dz), (2.75, ly, dz), (2.75, ly, 5.35)],
             0.09, 'steel', seg=10, bend=0.5, asset=a, unit=a.lower(), flow='product')


# ---------------------------------------------------------------- IMM cell
def imm(a, x, s, accent):
    unit = a.lower()
    with ctx(asset=a, unit=unit), xf((x, IMM_Y, 0), 0, s):
        zb = 0.95
        # machine bed
        box((0.7, 0, 0), (10.6, 1.75, 0.08), 'dark', bevel=0.01)
        box((0.7, 0, 0.08), (10.5, 1.6, zb - 0.08), 'machine', bevel=0.04)
        box((0.7, -0.81, zb - 0.22), (10.5, 0.02, 0.14), accent, bevel=0)
        box((0.7, 0.81, zb - 0.22), (10.5, 0.02, 0.14), accent, bevel=0)
        # injection unit: carriage, barrel (cut open), heater bands, screw, hopper with dryer, injection cylinders
        box((-2.6, 0, zb), (3.8, 1.0, 0.25), 'dark', bevel=0.02)
        bz = 1.75
        box((-4.3, 0, zb + 0.25), (1.0, 1.0, 1.05), 'machine', bevel=0.05)
        box((-4.3, 0, zb + 1.3), (1.04, 1.04, 0.06), accent, bevel=0.01)
        for sy in (-1, 1):
            cyl((-3.8, sy * 0.38, bz + 0.1), (-2.4, sy * 0.38, bz + 0.1), 0.07, 'chrome', seg=8)
        with ctx(heat='imm_b'):
            tub_half(-3.8, -0.9, 0, bz, 0.2, 0.11, 'steel', seg=18)
            lid_half(-3.8, -0.9, 0, bz, 0.2, 'steel', seg=18)
            for k in range(4):
                b0 = -3.4 + k * 0.62
                prof = [(0.2, 0), (0.29, 0.02), (0.29, 0.42), (0.2, 0.44)]
                lathe((b0, 0, bz), prof, 'heater', ax=(1, 0, 0), seg=18, a0=0, a1=PI)
                with ctx(cut='cover'):
                    lathe((b0, 0, bz), prof, 'heater', ax=(1, 0, 0), seg=18, a0=PI, a1=2 * PI)
            lathe((-0.9, 0, bz), [(0.2, 0), (0.12, 0.15), (0.05, 0.25)], 'steel', ax=(1, 0, 0), seg=14, cap1=True)
            with ctx(cut='cover'):
                lathe((-3.7, 0, bz), [(0.36, 0.0), (0.36, 2.6)], 'machine', ax=(1, 0, 0), seg=18, a0=PI, a1=2 * PI)
                for sy in (-1, 1):
                    box((-2.4, sy * 0.36, zb + 0.25), (2.6, 0.03, bz - zb - 0.25), 'machine', bevel=0)
        screw(-3.75, 2.8, 0, bz, 0.05, 0.075, 0.1, 0.1, 0.22, 1, f'{a}.screw', 1.4, heat='imm_b')
        lathe((-3.35, 0, bz + 0.2), [(0.08, 0), (0.08, 0.3), (0.4, 0.75), (0.4, 1.3), (0.35, 1.36)], 'stainless', seg=16, cap1=True)
        lathe((-3.35, 0, bz + 1.56), [(0.3, 0), (0.3, 0.5), (0.0, 0.55)], 'white', seg=14, cap0=True)
        # clamp: stationary, moving and rear platens, tie bars, toggle, clamp cylinder
        box((-0.6, 0, zb), (0.38, 1.55, 2.05), 'machine', bevel=0.04)
        box((1.3, 0, zb + 0.05), (0.36, 1.45, 1.95), 'machine', bevel=0.04)
        box((3.9, 0, zb), (0.45, 1.55, 2.05), 'machine', bevel=0.04)
        for sy in (-0.55, 0.55):
            for zz in (zb + 0.3, zb + 1.75):
                cyl((-0.85, sy, zz), (4.25, sy, zz), 0.075, 'chrome', seg=10)
                cyl((-0.86, sy, zz), (-0.92, sy, zz), 0.11, 'steel', seg=10)
                cyl((4.12, sy, zz), (4.2, sy, zz), 0.11, 'steel', seg=10)
        for sy in (-0.35, 0.35):
            for (za, zm, zc_) in ((zb + 0.55, zb + 0.25, zb + 0.55), (zb + 1.5, zb + 1.8, zb + 1.5)):
                beam((1.5, sy, za), (2.6, sy, zm), 0.12, 'steel')
                beam((2.6, sy, zm), (3.7, sy, zc_), 0.12, 'steel')
        box((3.0, 0, zb + 0.82), (0.4, 0.6, 0.4), 'steel', bevel=0.03)
        cyl((4.12, 0, zb + 1.02), (5.2, 0, zb + 1.02), 0.26, 'machine', seg=18)
        cyl((3.2, 0, zb + 1.02), (4.12, 0, zb + 1.02), 0.08, 'chrome', seg=8)
        # mould: fixed and moving halves with water hoses
        with ctx(heat='mould'):
            box((-0.17, 0, zb + 0.15), (0.5, 1.05, 1.65), 'mould', bevel=0.02)
            box((0.82, 0, zb + 0.15), (0.6, 1.05, 1.65), 'mould', bevel=0.02)
            for k in range(3):
                for sy in (-1, 1):
                    cyl((-0.1 + k * 0.4, sy * 0.53, zb + 0.5 + k * 0.4), (-0.1 + k * 0.4, sy * 0.62, zb + 0.5 + k * 0.4), 0.035, 'blue' if k % 2 else 'red', seg=6)
        # guards: front and rear sliding doors with windows, top cover (hide while facing the camera)
        for sy in (-1, 1):
            with cover((0, sy, 0)):
                box((1.65, sy * 0.86, zb), (4.9, 0.05, 2.15), 'machine', bevel=0.01)
                box((1.3, sy * 0.89, zb + 0.4), (3.4, 0.02, 1.4), 'glass', bevel=0)
                box((1.65, sy * 0.9, zb + 2.0), (4.9, 0.03, 0.12), accent, bevel=0)
        with cover((0, 0, 1)):
            box((1.65, 0, zb + 2.15), (4.9, 1.75, 0.06), 'machine', bevel=0.01)
        # sprue picker on the fixed platen
        box((-0.6, 0.55, zb + 2.21), (0.25, 0.25, 0.9), 'struct', bevel=0.01)
        box((0.6, 0.55, zb + 3.05), (2.6, 0.2, 0.2), 'yellow', bevel=0.02)
        box((1.2, 0.55, zb + 2.35), (0.12, 0.12, 0.7), 'steel', bevel=0)
        # operator panel, hydraulic power pack motor, oil cooler
        box((-1.9, -1.15, 0), (0.9, 0.5, 2.0), 'machine', bevel=0.03)
        box((-1.9, -1.41, 1.3), (0.6, 0.02, 0.45), 'screen', bevel=0)
        cyl((-1.9, -1.15, 2.0), (-1.9, -1.15, 2.5), 0.03, 'dark', seg=6)
        for k, m in enumerate(('red', 'yellow', 'steel')):
            cyl((-1.9, -1.15, 2.5 + k * 0.13), (-1.9, -1.15, 2.62 + k * 0.13), 0.06, m, seg=10)
        motor((3.8, 1.25, 0.45), (1, 0, 0), 1.2, 0.36, accent)
        box((5.4, 1.2, 0), (0.8, 0.7, 0.9), 'steel', bevel=0.03)
        # parts conveyor out the side and the bin, mould temperature controller
        beam((0.3, 0.8, zb - 0.15), (0.3, 2.9, 1.15), 0.5, 'dark')
        box((0.3, 3.35, 0), (0.9, 0.9, 0.85), 'blue', bevel=0.04)
        box((-2.4, 1.55, 0), (0.8, 0.6, 1.1), 'machine', bevel=0.03)
        box((-2.4, 1.24, 0.7), (0.4, 0.02, 0.25), 'screen', bevel=0)
        pipe([(-2.1, 1.25, 1.0), (-1.2, 1.0, 1.2), (-0.1, 0.62, zb + 0.9)], 0.035, 'red', seg=6, bend=0.3)
        pipe([(-2.3, 1.25, 0.9), (-1.0, 1.0, 1.0), (0.3, 0.62, zb + 0.5)], 0.035, 'blue', seg=6, bend=0.3)


def imm_cell():
    shed(-5, IMM_Y - 6.5, 37, IMM_Y + 7.5, 8.0, 'cell', doors=(('s', 30, 4, 4.2),))
    with ctx(unit='cell', asset=None):
        ext_aisle(-4.6, IMM_Y - 4.6, 36.6, IMM_Y - 4.35, 'cell')
        # granulator, part bins, cartons of fittings at the end of the conveyor
        box((-1.8, IMM_Y + 4.4, 0.06), (1.6, 1.4, 1.4), 'teal', bevel=0.06)
        emit(g_frustum_rect((-1.8, IMM_Y + 4.4, 1.46), (1.0, 1.0), (1.4, 1.4), 0.6), 'steel')
        motor((-0.9, IMM_Y + 4.4, 0.4), (1, 0, 0), 0.7, 0.25, 'blue')
        for i in range(3):
            for j in range(2):
                box((33.2 + i * 0.9, IMM_Y - 5 + j * 0.9, 0.06), (0.8, 0.8, 0.6 + ((i + j) % 2) * 0.5), 'carton', bevel=0.02)
        # parts conveyor to packing
        beam((-3, IMM_Y - 3.2, 0.8), (35, IMM_Y - 3.2, 0.8), 0.7, 'dark')
        for k in range(14):
            xx = -2.5 + k * 2.8
            for sy in (-0.3, 0.3):
                box((xx, IMM_Y - 3.2 + sy, 0.06), (0.08, 0.08, 0.7), 'struct', bevel=0)
    for (a, x, s, accent) in IMMS:
        imm(a, x, s, accent)
    # chilled water header to the moulds
    pipe([(-3, IMM_Y + 2.6, 5.2), (37.4, IMM_Y + 2.6, 5.2)], 0.15, 'pipe_w', seg=12, unit='cell', flow='chw')
    for (a, x, s, _) in IMMS:
        pipe([(x - 2.4 * s, IMM_Y + 2.6, 5.2), (x - 2.4 * s, IMM_Y + 1.55 * s, 5.2), (x - 2.4 * s, IMM_Y + 1.55 * s, 1.1 * s)], 0.05, 'pipe_w', seg=8, bend=0.2, asset=a, unit=a.lower())


# ---------------------------------------------------------------- utilities
def chiller(a, at, s):
    with ctx(asset=a, unit='chillers'), xf(at, 0, s):
        box((2.5, 0, 0), (5.4, 2.0, 0.2), 'dark', bevel=0.02)
        for xx in (0.4, 4.6):
            box((xx, 0, 0.2), (0.3, 1.9, 0.5), 'struct', bevel=0.01)
        with ctx(heat='evap'):
            cyl((0, -0.5, 0.75), (5, -0.5, 0.75), 0.5, 'insul', seg=24)
            lathe((0, -0.5, 0.75), [(0.5, 0), (0.42, -0.18), (0.0, -0.24)], 'insul', ax=(1, 0, 0), seg=24)
            lathe((5, -0.5, 0.75), [(0.5, 0), (0.42, 0.18), (0.0, 0.24)], 'insul', ax=(1, 0, 0), seg=24)
        with ctx(heat='cond'):
            cyl((0, 0.55, 0.8), (5, 0.55, 0.8), 0.52, 'chiller', seg=24)
            lathe((0, 0.55, 0.8), [(0.55, -0.02), (0.55, -0.2), (0.0, -0.22)], 'chiller', ax=(1, 0, 0), seg=24)
            lathe((5, 0.55, 0.8), [(0.55, 0.02), (0.55, 0.2), (0.0, 0.22)], 'chiller', ax=(1, 0, 0), seg=24)
        with ctx(heat='comp'):
            for x in (1.3, 3.3):
                lathe((x - 0.8, 0.05, 1.85), [(0.0, 0), (0.32, 0.02), (0.34, 0.3), (0.34, 1.0), (0.28, 1.4), (0.0, 1.45)], 'chiller', ax=(1, 0, 0), seg=18)
                box((x, 0.05, 1.3), (1.3, 0.5, 0.25), 'dark', bevel=0.02)
                cyl((x + 0.6, 0.05, 2.1), (x + 0.6, 0.05, 2.6), 0.1, 'steel', seg=10)
        lathe((4.4, -0.1, 1.3), [(0.0, 0), (0.28, 0.05), (0.28, 1.1), (0.0, 1.2)], 'chiller', seg=16)
        box((5.3, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((5.3, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
        for (yy, zz, m) in ((-0.5, 0.75, 'pipe_w'), (0.55, 0.8, 'pipe_w')):
            cyl((-0.25, yy, zz), (-0.8, yy, zz), 0.18, m, seg=12)


def ct_cells(at, cells):
    x0, y0 = at
    with ctx(unit='chillers', asset=None, heat='ct'):
        box((x0 + (cells - 1) * 2.2, y0, 0), (cells * 4.4 + 0.4, 4.8, 0.8), 'concrete', bevel=0.03)
        for i in range(cells):
            x = x0 + i * 4.4
            box((x, y0, 0.8), (4.2, 4.2, 0.9), 'ct', bevel=0.04)
            # louvres
            for k in range(6):
                for sy in (-1, 1):
                    box((x, y0 + sy * 2.12, 1.75 + k * 0.3), (4.0, 0.12, 0.08), 'ct', bevel=0, rotz=0)
            box((x, y0, 1.7), (3.9, 3.9, 1.8), 'ct', bevel=0)
            box((x, y0, 3.5), (4.2, 4.2, 1.2), 'ct', bevel=0.04)
            box((x, y0, 4.7), (4.3, 4.3, 0.1), 'struct', bevel=0)
            lathe((x, y0, 4.8), [(1.75, 0), (1.7, 0.4), (1.8, 1.4), (1.85, 1.45)], 'ct', seg=28)
            lathe((x, y0, 4.8), [(1.85, 1.45), (1.7, 0.4), (1.65, 0)], 'ct', seg=28)
            handrail((x - 2.1, y0 - 2.1), (x + 2.1, y0 - 2.1), 4.8)
            with ctx(spin='y:2.4', origin=(x, y0, 5.4), name=f'CT.fan{i}', heat=None):
                cyl((x, y0, 5.25), (x, y0, 5.6), 0.22, 'dark', seg=12)
                for b in range(6):
                    th = b * PI / 3
                    box((x + math.cos(th) * 0.85, y0 + math.sin(th) * 0.85, 5.4), (1.3, 0.26, 0.04), 'dark', bevel=0, rotz=th)
            cyl((x, y0, 4.8), (x, y0, 5.25), 0.12, 'steel', seg=8)
            motor((x + 1.0, y0 + 2.0, 4.85), (0, 0, 1), 0.5, 0.22, 'blue')
        # stair to the fan deck
        beam((x0 - 2.6, y0 - 2.9, 0), (x0 - 2.6 + 4.6, y0 - 2.9, 4.8), 0.1, 'struct')


def compressor(a, at):
    with ctx(asset=a, unit='air', heat='comp'), xf(at):
        box((0, 0, 0), (2.8, 1.7, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), (2.6, 1.5, 1.85), 'machine', bevel=0.05)
        box((0, 0, 1.95), (2.64, 1.54, 0.08), 'teal', bevel=0.01)
        box((-0.4, -0.76, 0.35), (1.2, 0.02, 1.0), 'dark', bevel=0)
        for k in range(8):
            box((-0.9 + k * 0.14, -0.77, 0.4), (0.06, 0.02, 0.9), 'steel', bevel=0)
        box((0.7, -0.76, 1.1), (0.4, 0.02, 0.3), 'screen', bevel=0)
        lathe((0.6, 0, 2.03), [(0.5, 0), (0.5, 0.2), (0.0, 0.22)], 'dark', seg=16)
        pipe([(1.3, 0.3, 1.5), (2.2, 0.3, 1.5), (2.2, 0.3, 0.6)], 0.07, 'pipe_a', seg=8, bend=0.2)


def transformer(at, s=1.0, rot=0.0):
    with ctx(asset='MDB-01', unit='power', heat='xfmr'), xf(at, rot, s):
        box((0, 0, 0), (3.2, 2.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.3, 1.4, 2.1), 'xfmr', bevel=0.06)
        for k in range(7):
            x = -1.05 + k * 0.35
            for y in (-1.0, 1.0):
                box((x, y, 0.5), (0.05, 0.5, 1.7), 'xfmr', bevel=0.0)
        cyl((-1.0, 0.45, 2.75), (0.6, 0.45, 2.75), 0.3, 'xfmr', seg=16)
        for x in (-0.6, 0.0, 0.6):
            lathe((x, -0.35, 2.4), [(0.09, 0)] + [(0.15 if k % 2 else 0.1, 0.1 + k * 0.1) for k in range(9)] + [(0.05, 1.05)], 'porcelain', seg=10)
        for x in (-0.5, 0.0, 0.5):
            lathe((x, 0.2, 2.4), [(0.07, 0), (0.11, 0.1), (0.08, 0.2), (0.11, 0.3), (0.06, 0.55)], 'porcelain', seg=8)


def utilities():
    ux = UX
    with ctx(unit='util', asset=None):
        box((ux + 9, 9.5, 0), (30, 32, 0.05), 'paving', bevel=0)
    # chiller house
    shed(ux - 3.5, -4.5, ux + 9, 8, 6.0, 'chillers', doors=(('n', ux + 4, 3, 3.6),), windows=False)
    chiller('CH-02', (ux - 1, -0.5, 0.06), 1.1)
    chiller('CH-05', (ux - 1, 4.5, 0.06), 0.95)
    for (a, y) in (('CH-02', -2.6), ('CH-05', 2.4)):
        with ctx(asset=a, unit='chillers'):
            pump_h((ux + 6.0, y, 0.06), 0, 1.0)
            pump_h((ux + 6.0, y + 1.1, 0.06), 0, 1.0, mat='teal')
    ct_cells((ux + 14, -1), 2)
    pipe([(ux + 7.5, -0.5, 3.0), (ux + 11.2, -0.5, 3.0), (ux + 11.2, -0.5, 1.2), (ux + 11.8, -0.5, 1.2)], 0.16, 'pipe_w', seg=12, bend=0.4, unit='chillers', asset='CH-02', flow='cw')
    pipe([(ux + 7.5, 0.3, 3.4), (ux + 11.6, 0.3, 3.4), (ux + 11.6, 0.3, 4.6), (ux + 12.6, 0.3, 4.6)], 0.16, 'pipe_w', seg=12, bend=0.4, unit='chillers', asset='CH-02', flow='cw')
    # compressor room
    shed(ux - 3.5, 10.5, ux + 9, 20.5, 5.2, 'air', doors=(('e', 15.5, 3, 3.4),), windows=False)
    compressor('AC-01', (ux, 13.8, 0.06))
    compressor('AC-02', (ux, 17.4, 0.06))
    with ctx(unit='air', asset=None):
        lathe((ux + 6.4, 15.5, 0.06), [(0.0, 0.2), (0.85, 0.4), (0.9, 0.6), (0.9, 3.4), (0.85, 3.6), (0.0, 3.85)], 'white', seg=24)
        for k in range(3):
            th = k * 2 * PI / 3
            box((ux + 6.4 + math.cos(th) * 0.7, 15.5 + math.sin(th) * 0.7, 0.06), (0.1, 0.1, 0.5), 'struct', bevel=0)
        box((ux + 6.4, 13.0, 0.06), (1.0, 0.8, 1.5), 'machine', bevel=0.04)
        pipe([(ux + 2.2, 14.1, 1.5), (ux + 4.5, 14.1, 1.5), (ux + 5.5, 15.5, 2.0)], 0.07, 'pipe_a', seg=8, bend=0.3)
        pipe([(ux + 2.2, 17.7, 1.5), (ux + 4.5, 17.7, 1.5), (ux + 5.5, 15.5, 2.0)], 0.07, 'pipe_a', seg=8, bend=0.3)
    # substation: transformer yard, switchgear, 33 kV line
    transformer((ux + 15, 15, 0.05), 1.3)
    with ctx(unit='power', asset='MDB-01'):
        box((ux + 15, 15, 0.0), (7, 7, 0.08), 'gravel', bevel=0)
        for (x, y, w, d) in ((ux + 15, 11.5, 7, 0.2), (ux + 15, 18.5, 7, 0.2), (ux + 18.5, 15, 0.2, 7)):
            box((x, y, 0), (w, d, 1.8), 'concrete2', bevel=0.02)
        # switchgear kiosk
        box((ux + 14.5, 22.2, 0), (7.4, 2.4, 0.2), 'concrete', bevel=0.02)
        for i in range(8):
            px = ux + 11.4 + i * 0.86
            box((px, 22.2, 0.2), (0.82, 1.4, 2.3), 'machine', bevel=0.02)
            box((px, 21.49, 1.6), (0.45, 0.02, 0.45), 'dark', bevel=0)
            cyl((px + 0.25, 21.48, 1.1), (px + 0.25, 21.45, 1.1), 0.04, 'red', seg=6)
        box((ux + 14.5, 22.2, 2.5), (7.6, 2.0, 0.1), 'roof', bevel=0.02)
        # cable to the transformer, overhead line from the east
        pipe([(ux + 15, 18.3, 0.4), (ux + 15, 21.0, 0.4)], 0.12, 'dark', seg=8)
        for (x, y) in ((ux + 24, 15.0), (ux + 32, 15.0)):
            cyl((x, y, 0), (x, y, 10), 0.18, 'concrete', seg=10)
            box((x, y, 9.3), (0.2, 2.4, 0.2), 'struct', bevel=0)
            for dy in (-0.9, 0.0, 0.9):
                lathe((x, y + dy, 9.5), [(0.06, 0), (0.12, 0.1), (0.08, 0.2), (0.12, 0.3), (0.05, 0.45)], 'porcelain', seg=8)
        for dy in (-0.9, 0.0, 0.9):
            cyl((ux + 32, 15 + dy, 9.95), (ux + 24, 15 + dy, 9.95), 0.02, 'dark', seg=4)
            pipe([(ux + 24, 15 + dy, 9.95), (ux + 19.5, 15 + dy * 0.6, 6.5), (ux + 15.8, 15 - 0.45 + dy * 0.5, 3.9)], 0.02, 'dark', seg=4, bend=0.1)
    # pipe rack: chiller house to the hall and on to the IMM cell
    rack_pts = [(ux - 4.5, 2.0), (ux - 4.5, 33.0), (37.6, 33.0)]
    with ctx(unit='util', asset=None):
        for (p0, p1) in zip(rack_pts, rack_pts[1:]):
            ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            nseg = max(1, int(ln / 6))
            for i in range(nseg + 1):
                t = i / nseg
                x, y = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
                if abs(x - p0[0]) < 1e-6 and abs(y - p0[1]) < 1e-6 and p0 != rack_pts[0]:
                    continue
                along_x = abs(p1[0] - p0[0]) > 1
                for o in (-0.7, 0.7):
                    px, py = (x, y + o) if along_x else (x + o, y)
                    box((px, py, 0), (0.25, 0.25, 6.0), 'struct', bevel=0.01)
                    box((px, py, 0), (0.6, 0.6, 0.2), 'concrete', bevel=0.02)
                if along_x:
                    box((x, y, 5.75), (0.2, 1.8, 0.25), 'struct', bevel=0)
                else:
                    box((x, y, 5.75), (1.8, 0.2, 0.25), 'struct', bevel=0)
    path = [(ux - 3.5, 2.0), (ux - 4.5, 2.0), (ux - 4.5, 33.0), (37.6, 33.0), (36.5, 33.0)]
    for (dy, r, m, fl, z) in ((-0.45, 0.16, 'pipe_w', 'chw', 6.2), (0.0, 0.13, 'pipe_w', None, 6.15), (0.45, 0.08, 'pipe_a', 'air', 6.1)):
        pts = [(x + (dy if i in (1, 2) else 0), y + (dy if i >= 2 else 0), z) for i, (x, y) in enumerate(path)]
        pipe(pts, r, m, seg=12, bend=0.9, unit='util', flow=fl)
    # short bridge from the chiller house into the hall
    for (dy, r, m, fl) in ((-0.45, 0.16, 'pipe_w', 'chw'), (0.45, 0.08, 'pipe_a', 'air')):
        pipe([(ux - 3.5, 2.0 + dy, 5.2), (57.2, 2.0 + dy, 5.2), (57.2, -3.2 + dy * 0.6, 5.2), (56.5, -3.2 + dy * 0.6, 7.2)], r, m, seg=12, bend=0.6, unit='util', flow=fl)


# ---------------------------------------------------------------- site
def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.5 * s), 1.8 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.6 * s), 1.15 * s, 1, 1.1), 'foliage' if alt else 'foliage2')


def car(at, rot, mat):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (4.2, 1.8, 0.75), mat, bevel=0.2, segs=2)
        box((-0.2, 0, 1.0), (2.3, 1.6, 0.6), 'glass', bevel=0.15)
        for dx in (-1.35, 1.35):
            for dy in (-0.82, 0.82):
                cyl((dx, dy, 0.33), (dx, dy * 1.12, 0.33), 0.33, 'dark', seg=10)


def truck(at, rot):
    with ctx(unit='site', asset=None), xf((at[0], at[1], 0), rot):
        box((0, 0, 0.6), (11, 2.4, 0.4), 'dark', bevel=0.04)
        box((4.6, 0, 1.0), (2.0, 2.4, 2.4), 'white', bevel=0.2, segs=2)
        box((5.55, 0, 2.0), (0.1, 2.1, 0.9), 'glass', bevel=0)
        box((-1.0, 0, 1.0), (8.6, 2.4, 0.12), 'steel', bevel=0.02)
        for k in range(5):
            box((-5.2 + k * 2.1, -1.15, 1.1), (0.1, 0.1, 1.2), 'struct', bevel=0)
            box((-5.2 + k * 2.1, 1.15, 1.1), (0.1, 0.1, 1.2), 'struct', bevel=0)
        for r in range(3):
            for k in range(8 - r):
                yy = -0.95 + k * 0.25 + r * 0.12
                zz = 1.24 + r * 0.21
                cyl((-5.2, yy, zz), (3.2, yy, zz), 0.12, 'pvc' if r < 2 else 'cpvc', seg=8)
        for dx in (-4.0, -2.8, 3.8):
            cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'dark', seg=12)


def site():
    with ctx(unit='site', asset=None):
        emit(g_box((26, 14, -0.3), (164, 104, 0.3), 0), 'lawn')
        for (x0, y0, x1, y1) in ((-46, -13, 98, -8), (-46, 24.5, 98, 28.5), (-36, -26, -32, 58), (88, -26, 92, 58), (24, -26, 28, -13)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.06), 0), 'asphalt')
        for x in range(-44, 96, 6):
            emit(g_box((x + 1.5, -10.5, 0.06), (3, 0.18, 0.01), 0), 'marking')
            emit(g_box((x + 1.5, 26.5, 0.06), (3, 0.18, 0.01), 0), 'marking')
        # paved plant areas around the buildings
        for (x0, y0, x1, y1) in ((-31.5, -7.5, 57.5, 24), (-6, 28.8, 40, 44.5), (-32, -7.5, -25, 18), (56, -7, 88, 24)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.04), 0), 'paving')
        # admin block with glazing and entrance canopy
        box((8, -21, 0), (22, 9, 7.5), 'wall', bevel=0.08)
        box((8, -21, 7.5), (22.4, 9.4, 0.5), 'band', bevel=0.05)
        for z in (1.2, 4.2):
            box((8, -25.52, z), (21, 0.06, 2.0), 'glass', bevel=0)
            box((8, -16.48, z), (21, 0.06, 2.0), 'glass', bevel=0)
        box((8, -26.6, 3.0), (5, 2.4, 0.25), 'band', bevel=0.03)
        for dx in (-2.2, 2.2):
            cyl((8 + dx, -27.5, 0), (8 + dx, -27.5, 3.0), 0.1, 'steel', seg=8)
        # gate, security cabin and boundary wall along the road
        box((-30, -11.4, 0), (2.6, 2.2, 2.6), 'wall', bevel=0.05)
        box((-30, -11.4, 2.6), (3.0, 2.6, 0.25), 'band', bevel=0.03)
        box((-34, -13.6, 1.0), (6, 0.12, 0.12), 'red', bevel=0)
        box((-34, -13.6, 0), (0.2, 0.2, 1.1), 'steel', bevel=0)
        for (x0, x1) in ((-55, -36.5), (-31.5, 24), (28.5, 108)):
            box(((x0 + x1) / 2, -27.6, 0), (x1 - x0, 0.25, 1.8), 'concrete', bevel=0.02)
        # parking with cars
        emit(g_box((30, -21, 0.0), (30, 8, 0.07), 0), 'asphalt')
        mats_ = ['white', 'blue', 'steel', 'red', 'white', 'dark', 'steel', 'white', 'teal', 'white']
        for k in range(10):
            box((17.3 + k * 2.6, -21, 0.07), (0.1, 5, 0.01), 'marking', bevel=0)
            if k % 4 != 3:
                car((18.6 + k * 2.6, -21), PI / 2, mats_[k])
        # truck loading pipes at the finished goods door
        truck((50, -10.5), 0)
        # lamp posts
        for k in range(10):
            x = -40 + k * 14
            cyl((x, -14.2, 0), (x, -14.2, 8), 0.1, 'steel', seg=6)
            box((x, -13.6, 7.9), (0.35, 1.4, 0.15), 'steel', bevel=0)
        # trees
        spots = [(-44, -20), (-40, -4), (-40, 10), (-40, 22), (-40, 36), (-40, 50), (-20, 50), (-6, 50), (10, 50), (26, 50), (44, 50), (60, 50), (76, 50),
                 (94, 40), (94, 26), (94, 10), (94, -4), (96, -20), (80, -20), (66, -20), (-16, -20), (-6, -20), (40, -21), (46, 38), (52, 44), (68, 32), (80, 32)]
        for i, at in enumerate(spots):
            tree(at, 0.9 + 0.25 * ((i * 7) % 3) / 2, i % 2 == 1)


def build():
    mats()
    site()
    cpd_bay()
    hall()
    imm_cell()
    utilities()


# ---------------------------------------------------------------- export and preview renders
VIEWS = {
    'overview': ((-60, -95, 85), (28, 16, 0), 32),
    'line': ((-6, -16, 9), (8, 2, 1.5), 34),
    'barrel': ((4.2, -2.8, 3.3), (5.4, 0, 1.15), 34),
    'hall': ((-14, -30, 30), (22, 8, 1), 32),
    'cpd': ((-48, -14, 22), (-20, 7, 4), 34),
    'imm': ((2, 18, 13), (14, 36, 1.5), 34),
    'util': ((52, -24, 26), (70, 8, 2), 34),
}


def previews(objs, outdir, args):
    import render
    os.makedirs(outdir, exist_ok=True)
    render._setup(int(args[args.index('--samples') + 1]) if '--samples' in args else 16)
    sc = bpy.context.scene
    if '--res' in args:
        w, h = args[args.index('--res') + 1].split('x')
        sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
    only = args[args.index('--views') + 1].split(',') if '--views' in args else list(VIEWS)
    for name in only:
        eye, tgt, lens = VIEWS[name]
        cam = render._cam(name, eye, tgt, lens)
        sc.camera = cam
        for cut in ((False, True) if name != 'overview' else (False,)):
            for o in objs:
                c = o.get('cutaway')
                hide = False
                if c == 'inner':
                    hide = not cut
                elif c == 'cover' and cut:
                    n = o.get('n')
                    if n is None:
                        hide = True
                    else:
                        nb = V((n[0], -n[2], n[1]))
                        ctr = sum((o.matrix_world @ V(b) for b in o.bound_box), V()) / 8
                        hide = nb.dot(V(eye) - ctr) > 0
                o.hide_render = hide
            sc.render.filepath = os.path.join(outdir, f'{name}{"-cut" if cut else ""}.png')
            bpy.ops.render.render(write_still=True)
            print('rendered', sc.render.filepath)


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'pipes.glb'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
    bpy.context.scene.collection.children.link(col)
    build()
    objs = build_objects(col)
    nf = sum(len(o.data.polygons) for o in objs)
    print(f'objects {len(objs)}, faces {nf}')
    if '--no-export' not in args:
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', export_extras=True, export_yup=True,
                                  export_apply=False, export_texcoords=True, export_normals=True, export_materials='EXPORT',
                                  export_cameras=False, export_lights=False, export_animations=False)
        if '--pack' in args:
            import shutil
            import subprocess
            raw = os.path.abspath(out) + '.raw.glb'
            shutil.move(os.path.abspath(out), raw)
            subprocess.run(['npx', '--yes', 'gltfpack@0.25.0', '-i', raw, '-o', os.path.abspath(out), '-cc', '-kn', '-ke', '-km'], check=True)
            os.remove(raw)
        print('wrote', out, os.path.getsize(out) // 1024, 'KB')
    if renders:
        previews(objs, renders, args)


if __name__ == '__main__':
    main()
