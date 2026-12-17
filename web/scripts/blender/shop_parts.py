"""Shared machine-shop parts for the factory twins built from several small areas (lgb, cables): palette, portal
sheds, motors, pumps, cameras with their field of view, conveyors, compressors, chillers, cooling towers,
transformers, switchgear, DG sets, and the export / preview driver (one GLB per area).

Coordinates are the twin's: metres, x along the line, y across, z up (see lib.py).
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_lathe, g_poly, g_sweep, build_objects, MATS)

PI = math.pi


def mats():
    material('machine', '#d8dbde', 0.15, 0.45)       # machine casings (light grey enamel)
    material('machine2', '#c3c8cd', 0.2, 0.45)
    material('blue', '#2f5d8a', 0.25, 0.42)          # accent and motors
    material('teal', '#2f6f6a', 0.25, 0.42)
    material('green', '#3f6b4f', 0.25, 0.45)
    material('steel', '#8f979f', 0.6, 0.42)
    material('stainless', '#b8bec4', 0.85, 0.3)
    material('chrome', '#d3d8dd', 1.0, 0.18)
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('dark', '#33383f', 0.3, 0.6)            # bases, frames, rubber
    material('black', '#1f2226', 0.2, 0.55)
    material('gearbox', '#59636d', 0.4, 0.5)
    material('copper', '#b8734a', 1.0, 0.35)
    material('alum', '#c9ced3', 0.9, 0.32)           # aluminium wire, rod, coils
    material('refractory', '#c9b9a0', 0.0, 0.85)     # furnace lining
    material('firebrick', '#9c6a4c', 0.0, 0.85)
    material('furnace', '#7b858f', 0.45, 0.5)        # furnace casing
    material('hot', '#ffb15a', 0.2, 0.5, emit=('#ff8a2a', 2.2))   # glowing steel
    material('oil', '#3a2c1c', 0.1, 0.15)
    material('water', '#3f7e9d', 0.1, 0.08)
    material('glass', '#30455a', 0.4, 0.1)
    material('screen', '#1d3550', 0.2, 0.2, emit=('#2a5a8a', 0.6))
    material('lamp_g', '#3fbf6f', 0.0, 0.3, emit=('#3fbf6f', 1.5))
    material('lamp_a', '#6b5a2a', 0.0, 0.4)
    material('lamp_r', '#5b2b2b', 0.0, 0.4)
    material('lens', '#101418', 0.6, 0.1)
    fov = material('fov', '#5aa0e6', 0.0, 0.4, emit=('#4a90e2', 0.8), alpha=0.22)
    fov.surface_render_method = 'BLENDED'
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('orange', '#d0702c', 0.2, 0.45)
    material('red', '#a9473d', 0.1, 0.6)
    material('white', '#ebebe7', 0.05, 0.55)
    material('chiller', '#5c7187', 0.3, 0.45)
    material('insul', '#2a2d31', 0.0, 0.7)
    material('ct', '#a8b3ac', 0.1, 0.6)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('dg', '#c9a43c', 0.2, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('pipe_w', '#4f7f9a', 0.2, 0.5)
    material('pipe_a', '#5f8b73', 0.2, 0.5)
    material('pipe_g', '#c9a43c', 0.2, 0.5)          # gas lines
    material('solar', '#1c2c44', 0.6, 0.15)
    material('wall', '#dde1e4', 0.2, 0.55)
    material('band', '#3d5a78', 0.3, 0.45)
    material('roof', '#909ca8', 0.5, 0.45)
    material('alu', '#c3c8cd', 0.7, 0.35)
    material('floor', '#b8bdb7', 0.0, 0.75)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('marking', '#e8c84a', 0.0, 0.7)
    material('wood', '#a67c52', 0.0, 0.8)
    material('carton', '#c4a072', 0.0, 0.85)
    material('bin', '#3d6ea0', 0.1, 0.6)
    material('plastic', '#e2e4e6', 0.0, 0.5)
    material('core', '#3a3f46', 0.1, 0.45)          # insulated core and sheathed cable
    material('core_b', '#2c4a8a', 0.1, 0.45)


def cover(n=None):
    """A cutaway cover panel: hides in cutaway (with n: only while it faces the camera)."""
    return ctx(cut='cover', panel=new_panel(), n=n)


def quad2(p, mat, **kw):
    """Flat polygon seen from both sides."""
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


def pad(x0, y0, x1, y1, mat='concrete', z=-0.02, h=0.05):
    with ctx(unit='site', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0, y1 - y0, h), 0), mat)


def ground(x0, y0, x1, y1, roads=()):
    """One ground pad under the area (lawn margin, paved apron) and only the given road stubs."""
    with ctx(unit='site', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.3), (x1 - x0, y1 - y0, 0.3), 0), 'lawn')
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.02), (x1 - x0 - 6, y1 - y0 - 6, 0.04), 0), 'paving')
        for (a0, b0, a1, b1) in roads:
            emit(g_box(((a0 + a1) / 2, (b0 + b1) / 2, 0), (a1 - a0, b1 - b0, 0.05), 0), 'asphalt')


def walkway(x0, y0, x1, y1, z=0.045):
    """Yellow floor marking around an aisle."""
    with ctx(unit='site', asset=None):
        for (a, b, c, d) in ((x0, y0, x1, y0), (x0, y1, x1, y1)):
            emit(g_box(((a + c) / 2, b, z), (c - a, 0.1, 0.01), 0), 'marking')


# ---------------------------------------------------------------- buildings
def shed(x0, y0, x1, y1, h, unit, doors=(), dado=1.2, crane=False, windows=True, mat='wall', floor=True):
    """Portal-frame building, cut open in cutaway: wall cladding hides while it faces the camera (the far walls stay
    as the inside of the box), the roof hides, the concrete dado stays. doors: (side 's'|'n'|'e'|'w', pos, w, h)."""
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
                k = int(ln / 1.5)
                for i in range(1, k):
                    t = -ln / 2 + i * ln / k
                    if along_x:
                        box((c[0] + t, c[1] + n[1] * o, dado), (0.06, 0.05, h - dado - 0.6), mat, bevel=0)
                    else:
                        box((c[0] + n[0] * o, c[1] + t, dado), (0.05, 0.06, h - dado - 0.6), mat, bevel=0)
                if along_x:
                    box((c[0], c[1] + n[1] * 0.16, h - 0.6), (s[0] + 0.3, 0.08, 0.6), 'band', bevel=0)
                    if windows and ln > 6:
                        box((c[0], c[1] + n[1] * 0.17, h * 0.55), (ln - 3, 0.05, 1.2), 'glass', bevel=0)
                else:
                    box((c[0] + n[0] * 0.16, c[1], h - 0.6), (0.08, s[1] + 0.3, 0.6), 'band', bevel=0)
                    if windows and ln > 6:
                        box((c[0] + n[0] * 0.17, c[1], h * 0.55), (0.05, ln - 3, 1.2), 'glass', bevel=0)
                for (ds, pos, dw, dh) in doors:
                    if ds != side:
                        continue
                    if along_x:
                        box((pos, c[1] + n[1] * 0.2, 0), (dw, 0.08, dh), 'roof', bevel=0)
                        box((pos, c[1] + n[1] * 0.3, dh), (dw + 0.4, 0.3, 0.35), 'band', bevel=0.02)
                    else:
                        box((c[0] + n[0] * 0.2, pos, 0), (0.08, dw, dh), 'roof', bevel=0)
                        box((c[0] + n[0] * 0.3, pos, dh), (0.3, dw + 0.4, 0.35), 'band', bevel=0.02)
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
                    box((x0 + i * W / nb, cy, h - 0.7), (0.25, D - 0.6, 0.7), 'struct', bevel=0)
                for sy in (-1, 1):
                    box((cx, cy + sy * D * 0.25, h + (ridge - h) * 0.5 + 0.03), (W - 4, 1.2, 0.04), 'glass', bevel=0)
            else:
                emit(([V((x0 - e, y1 + e, h)), V((x0 - e, y0 - e, h)), V((cx, y0 - e, ridge)), V((cx, y1 + e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x1 + e, y0 - e, h)), V((x1 + e, y1 + e, h)), V((cx, y1 + e, ridge)), V((cx, y0 - e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x0 - e, y0 - e, h)), V((x1 + e, y0 - e, h)), V((cx, y0 - e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x1 + e, y1 + e, h)), V((x0 - e, y1 + e, h)), V((cx, y1 + e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x0 - e, y0 - e, h - 0.02)), V((x0 - e, y1 + e, h - 0.02)), V((x1 + e, y1 + e, h - 0.02)), V((x1 + e, y0 - e, h - 0.02))], [(0, 1, 2, 3)], None), 'roof')
                for i in range(1, nb):
                    box((cx, y0 + i * D / nb, h - 0.7), (W - 0.6, 0.25, 0.7), 'struct', bevel=0)
            if crane:
                if long_x:
                    box((x0 + 3, cy, h - 1.6), (1.4, D - 1.4, 0.8), 'yellow', bevel=0.05)
                    box((x0 + 3, cy - 2, h - 2.3), (1.2, 1.6, 0.7), 'yellow', bevel=0.05)
                else:
                    box((cx, y0 + 3, h - 1.6), (W - 1.4, 1.4, 0.8), 'yellow', bevel=0.05)


# ---------------------------------------------------------------- small equipment
def cabinet(at, s=(1.2, 0.5, 2.0), mat='machine', screen=True, face=-1, rot=0.0):
    """Control panel or MCC section, door on the face side (-y by default), HMI screen and handle."""
    with xf(at, rot):
        box((0, 0, 0), (s[0] + 0.06, s[1] + 0.06, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), s, mat, bevel=0.03)
        y = face * (s[1] / 2 + 0.01)
        box((0, y, 0.1 + s[2] * 0.06), (s[0] * 0.9, 0.02, s[2] * 0.86), mat, bevel=0.005)
        if screen:
            box((-s[0] * 0.15, y + face * 0.01, 0.1 + s[2] * 0.58), (min(0.42, s[0] * 0.4), 0.02, 0.3), 'screen', bevel=0)
        box((s[0] * 0.32, y + face * 0.02, 0.1 + s[2] * 0.45), (0.04, 0.03, 0.22), 'dark', bevel=0)


def stack_light(p, lamp='g'):
    """Stack light on a short mast: red, amber, green; the lit one glows."""
    x, y, z = p
    cyl((x, y, z), (x, y, z + 0.18), 0.025, 'steel', seg=8)
    for i, c in enumerate(('g', 'a', 'r')):
        m = 'lamp_g' if c == lamp == 'g' else ('lamp_a' if c == 'a' else ('lamp_r' if c == 'r' else 'lamp_a'))
        if c == 'g' and lamp != 'g':
            m = 'lamp_a'
        cyl((x, y, z + 0.18 + i * 0.1), (x, y, z + 0.27 + i * 0.1), 0.055, m, seg=12)
    cyl((x, y, z + 0.48), (x, y, z + 0.5), 0.05, 'dark', seg=12)


def camera(p, look, fov=0.5, aspect=0.75, size=1.0, cone=True):
    """Industrial camera with lens hood and ring light, aimed at look; its field of view drawn as a faint pyramid."""
    p, look = V(p), V(look)
    d = (look - p).normalized()
    s = size
    lathe(p - d * 0.22 * s, [(0.0, 0), (0.09 * s, 0.0), (0.1 * s, 0.02), (0.1 * s, 0.3 * s), (0.08 * s, 0.32 * s)], 'dark', ax=d, seg=14, cap1=True)
    lathe(p + d * 0.1 * s, [(0.065 * s, 0), (0.07 * s, 0.12 * s), (0.05 * s, 0.13 * s)], 'lens', ax=d, seg=14, cap1=True)
    lathe(p + d * 0.2 * s, [(0.07 * s, 0), (0.15 * s, 0.0), (0.15 * s, 0.04 * s), (0.07 * s, 0.04 * s)], 'white', ax=d, seg=18, cap0=True, cap1=True)
    if not cone:
        return
    up = V((1, 0, 0)) if abs(d.z) > 0.95 else V((0, 0, 1))
    r = d.cross(up).normalized()
    u = r.cross(d).normalized()
    ln = (look - p).length
    hw = math.tan(fov / 2) * ln
    hh = hw * aspect
    cs = [look + r * hw * i + u * hh * j for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    apex = p + d * 0.24 * s
    verts = [apex] + cs
    faces = [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (1, 4, 3, 2)]
    emit((verts, faces + [tuple(reversed(f)) for f in faces], None), 'fov')


def gantry(x, y0, y1, h, w=0.08):
    """Camera gantry: two posts and a top beam across the line at x, from y0 to y1."""
    for y in (y0, y1):
        box((x, y, 0), (0.3, 0.3, 0.03), 'dark', bevel=0)
        box((x, y, 0.03), (w * 1.4, w * 1.4, h), 'struct', bevel=0.01)
    box((x, (y0 + y1) / 2, h), (w * 1.4, abs(y1 - y0) + w * 1.4, w * 1.4), 'struct', bevel=0.01)


def mast(base, top, w=0.08):
    """Camera arm: post from base up and an arm over to top."""
    bx, by = base
    tx, ty, tz = top
    box((bx, by, 0), (0.3, 0.3, 0.03), 'dark', bevel=0)
    box((bx, by, 0.03), (w * 1.4, w * 1.4, tz + 0.1), 'struct', bevel=0.01)
    beam((bx, by, tz + 0.1), (tx, ty, tz + 0.1), w * 1.2, 'struct')


def belt_conveyor(x0, x1, y, z, w=0.8, flow=None, belt='black', frame='struct', legs=True, rollers=True, z1=None):
    """Flat belt conveyor along x from x0 to x1 at top height z (to z1 at the end), side frames, end drums, legs."""
    z1 = z if z1 is None else z1
    L = x1 - x0
    zs = lambda x: z + (z1 - z) * (x - x0) / L
    for sy in (-1, 1):
        beam((x0, y + sy * (w / 2 + 0.06), zs(x0) - 0.08), (x1, y + sy * (w / 2 + 0.06), zs(x1) - 0.08), 0.1, frame)
    emit(g_box_slope(x0, x1, y, zs(x0) - 0.02, zs(x1) - 0.02, w, 0.04), belt, flow=flow)
    for xx in (x0, x1):
        cyl((xx, y - w / 2, zs(xx) - 0.1), (xx, y + w / 2, zs(xx) - 0.1), 0.1, 'steel', seg=14)
    if rollers:
        n = max(1, int(L / 1.2))
        for i in range(1, n):
            xx = x0 + i * L / n
            cyl((xx, y - w / 2, zs(xx) - 0.11), (xx, y + w / 2, zs(xx) - 0.11), 0.05, 'steel', seg=8)
    if legs:
        n = max(1, int(L / 2.5))
        for i in range(n + 1):
            xx = x0 + 0.2 + i * (L - 0.4) / n
            for sy in (-1, 1):
                box((xx, y + sy * (w / 2 + 0.04), 0), (0.08, 0.08, zs(xx) - 0.12), frame, bevel=0)
            box((xx, y, 0.25), (0.06, w + 0.1, 0.06), frame, bevel=0)


def g_box_slope(x0, x1, y, za, zb, w, t):
    """Flat slab along x from (x0, za) to (x1, zb), width w, thickness t (UV u = metres along it)."""
    hw = w / 2
    verts = [V((x0, y - hw, za - t)), V((x1, y - hw, zb - t)), V((x1, y + hw, zb - t)), V((x0, y + hw, za - t)),
             V((x0, y - hw, za)), V((x1, y - hw, zb)), V((x1, y + hw, zb)), V((x0, y + hw, za))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (3, 0, 4, 7), (1, 2, 6, 5)]
    L = math.hypot(x1 - x0, zb - za) / 1.5
    uvs = [[(0, 0), (L, 0), (L, 1), (0, 1)]] * 6
    return verts, faces, uvs


def tank_v(at, r, h, mat='white', roof=0.4, legs=0.0, cone=0.0, seg=28, **kw):
    """Vertical tank or receiver with dished head, optional cone bottom and legs."""
    x, y, z = at
    z0 = z + legs
    prof = []
    if cone:
        prof += [(0.12, z0), (r, z0 + cone)]
    else:
        prof += [(0.0, z0 - 0.05), (r * 0.9, z0), (r, z0 + 0.12)]
    prof += [(r, z0 + cone + h), (r * 0.88, z0 + cone + h + roof * 0.5), (r * 0.5, z0 + cone + h + roof * 0.9), (0.0, z0 + cone + h + roof)]
    lathe((x, y, 0), [(a, b) for a, b in prof], mat, seg=seg, cap0=bool(cone), **kw)
    if legs or cone:
        for k in range(4):
            th = PI / 4 + k * PI / 2
            box((x + math.cos(th) * r * 0.85, y + math.sin(th) * r * 0.85, z), (0.14, 0.14, legs + cone + 0.3), 'struct', bevel=0.01)


def bin_(at, s=(1.1, 0.8, 0.7), mat='bin'):
    """Stackable plastic tote."""
    x, y, z = at
    emit(g_frustum(x, y, z, s[0] * 0.9, s[1] * 0.9, s[0], s[1], s[2]), mat)
    box((x, y, z + s[2] - 0.05), (s[0] + 0.04, s[1] + 0.04, 0.06), mat, bevel=0.01)


def g_frustum(x, y, z, bw, bd, tw, td, h):
    b = [(x - bw / 2, y - bd / 2, z), (x + bw / 2, y - bd / 2, z), (x + bw / 2, y + bd / 2, z), (x - bw / 2, y + bd / 2, z)]
    t = [(x - tw / 2, y - td / 2, z + h), (x + tw / 2, y - td / 2, z + h), (x + tw / 2, y + td / 2, z + h), (x - tw / 2, y + td / 2, z + h)]
    verts = [V(p) for p in b + t]
    faces = [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return verts, faces, None


def pallet(at, load=None, h=0.9):
    x, y = at
    for dy in (-0.45, 0, 0.45):
        box((x, y + dy, 0), (1.2, 0.1, 0.1), 'wood', bevel=0)
    box((x, y, 0.1), (1.2, 1.0, 0.04), 'wood', bevel=0)
    if load:
        box((x, y, 0.14), (1.1, 0.9, h), load, bevel=0.03)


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

def machine_guard(x0, x1, y0, y1, h, z=0.0, n_front=(0, -1, 0)):
    """Mesh guard with posts: the operator-side panel is a cutaway cover."""
    for (xx, yy) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        box((xx, yy, z), (0.06, 0.06, h), 'yellow', bevel=0)
    with cover(n_front):
        box(((x0 + x1) / 2, y0, z + 0.2), (x1 - x0 - 0.06, 0.02, h - 0.3), 'glass', bevel=0)
        box(((x0 + x1) / 2, y0, z + h - 0.05), (x1 - x0, 0.05, 0.05), 'yellow', bevel=0)
    box(((x0 + x1) / 2, y1, z + 0.2), (x1 - x0 - 0.06, 0.02, h - 0.3), 'glass', bevel=0)

def g_coil(x0, x1, z, r, turns, seg=10):
    """Copper induction coil: a helix of square tube along x."""
    pts = []
    n = turns * 16
    for i in range(n + 1):
        t = i / n
        th = t * turns * 2 * PI
        pts.append((x0 + (x1 - x0) * t, math.cos(th) * r, z + math.sin(th) * r))
    return g_sweep(pts, 0.035, 6, bend=0.0, caps=True)

# ---------------------------------------------------------------- utilities
def compressor(at, rot=0.0, accent='teal'):
    """Packaged screw compressor: enclosure with louvres, cooler fan on top, HMI, discharge pipe."""
    with xf(at, rot):
        box((0, 0, 0), (2.8, 1.7, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), (2.6, 1.5, 1.85), 'machine', bevel=0.05)
        box((0, 0, 1.95), (2.64, 1.54, 0.08), accent, bevel=0.01)
        box((-0.4, -0.76, 0.35), (1.2, 0.02, 1.0), 'dark', bevel=0)
        for k in range(8):
            box((-0.9 + k * 0.14, -0.77, 0.4), (0.06, 0.02, 0.9), 'steel', bevel=0)
        box((0.7, -0.76, 1.1), (0.4, 0.02, 0.3), 'screen', bevel=0)
        lathe((0.6, 0, 2.03), [(0.5, 0), (0.5, 0.2), (0.0, 0.22)], 'dark', seg=18)
        pipe([(1.3, 0.3, 1.5), (2.2, 0.3, 1.5), (2.2, 0.3, 0.6)], 0.07, 'pipe_a', seg=8, bend=0.2)


def chiller(at, s=1.0, rot=0.0):
    """Water-cooled screw chiller: evaporator and condenser shells, two compressors, panel."""
    with xf(at, rot, s):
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
        box((5.3, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((5.3, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
        for (yy, zz) in ((-0.5, 0.75), (0.55, 0.8)):
            cyl((-0.25, yy, zz), (-0.8, yy, zz), 0.18, 'pipe_w', seg=12)


def ct_cells(at, cells, asset=None, unit=None, name='CT'):
    """Induced-draft cooling tower cells along x with louvres, fan stacks and turning fans."""
    x0, y0 = at
    with ctx(heat='ct'):
        box((x0 + (cells - 1) * 2.2, y0, 0), (cells * 4.4 + 0.4, 4.8, 0.8), 'concrete', bevel=0.03)
        for i in range(cells):
            x = x0 + i * 4.4
            box((x, y0, 0.8), (4.2, 4.2, 0.9), 'ct', bevel=0.04)
            for k in range(6):
                for sy in (-1, 1):
                    box((x, y0 + sy * 2.12, 1.75 + k * 0.3), (4.0, 0.12, 0.08), 'ct', bevel=0)
            box((x, y0, 1.7), (3.9, 3.9, 1.8), 'ct', bevel=0)
            box((x, y0, 3.5), (4.2, 4.2, 1.2), 'ct', bevel=0.04)
            box((x, y0, 4.7), (4.3, 4.3, 0.1), 'struct', bevel=0)
            lathe((x, y0, 4.8), [(1.75, 0), (1.7, 0.4), (1.8, 1.4), (1.85, 1.45)], 'ct', seg=28)
            lathe((x, y0, 4.8), [(1.85, 1.45), (1.7, 0.4), (1.65, 0)], 'ct', seg=28)
            handrail((x - 2.1, y0 - 2.1), (x + 2.1, y0 - 2.1), 4.8)
            with ctx(spin='y:2.4', origin=(x, y0, 5.4), name=f'{name}.fan{i}', heat=None):
                cyl((x, y0, 5.25), (x, y0, 5.6), 0.22, 'dark', seg=12)
                for b in range(6):
                    th = b * PI / 3
                    box((x + math.cos(th) * 0.85, y0 + math.sin(th) * 0.85, 5.4), (1.3, 0.26, 0.04), 'dark', bevel=0, rotz=th)
            cyl((x, y0, 4.8), (x, y0, 5.25), 0.12, 'steel', seg=8)
            motor((x + 1.0, y0 + 2.0, 4.85), (0, 0, 1), 0.5, 0.22, 'blue')
        beam((x0 - 2.6, y0 - 2.9, 0), (x0 - 2.6 + 4.6, y0 - 2.9, 4.8), 0.1, 'struct')


def transformer(at, s=1.0, rot=0.0, heat='xfmr'):
    """Oil-filled power transformer: tank, radiator fins, conservator, HV and LV bushings, plinth."""
    with ctx(heat=heat), xf(at, rot, s):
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


def switchgear(at, n=6, rot=0.0, roof=True):
    """Indoor-type switchgear line-up on a plinth (kiosk roof), along +x from at."""
    with xf(at, rot):
        w = n * 0.86
        box((w / 2 - 0.43, 0, 0), (w + 0.6, 2.4, 0.2), 'concrete', bevel=0.02)
        for i in range(n):
            px = i * 0.86
            box((px, 0, 0.2), (0.82, 1.4, 2.3), 'machine', bevel=0.02)
            box((px, -0.71, 1.6), (0.45, 0.02, 0.45), 'dark', bevel=0)
            box((px, -0.71, 0.6), (0.6, 0.02, 0.7), 'machine2', bevel=0)
            cyl((px + 0.25, -0.72, 1.1), (px + 0.25, -0.75, 1.1), 0.04, 'red', seg=6)
        if roof:
            box((w / 2 - 0.43, 0, 2.6), (w + 0.8, 2.2, 0.1), 'roof', bevel=0.02)
            for (xx, yy) in ((-0.7, -1.0), (w - 0.15, -1.0), (-0.7, 1.0), (w - 0.15, 1.0)):
                box((xx, yy, 0.2), (0.1, 0.1, 2.4), 'struct', bevel=0)


def dg_set(at, rot=0.0):
    """Diesel generator set in an acoustic enclosure: louvres, doors, exhaust silencer and stack, fuel tank base."""
    with xf(at, rot):
        box((0, 0, 0), (5.8, 2.3, 0.35), 'dark', bevel=0.03)
        box((0, 0, 0.35), (5.4, 2.0, 2.2), 'dg', bevel=0.06, heat='dg')
        for k in range(7):
            box((-2.3 + k * 0.32, -1.01, 0.8), (0.18, 0.03, 1.4), 'dark', bevel=0)
            box((2.0 - k * 0.12, 0, 2.55), (0.06, 1.6, 0.02), 'dark', bevel=0)
        for xx in (-0.6, 0.8):
            box((xx, -1.02, 0.5), (1.1, 0.02, 1.9), 'dg', bevel=0.01)
            box((xx + 0.45, -1.04, 1.3), (0.03, 0.03, 0.22), 'dark', bevel=0)
        cyl((1.6, 0.4, 2.55), (1.6, 0.4, 3.0), 0.14, 'steel', seg=10, heat='exh')
        cyl((0.6, 0.4, 3.1), (2.4, 0.4, 3.1), 0.28, 'steel', seg=16, heat='exh')
        pipe([(2.4, 0.4, 3.1), (2.8, 0.4, 3.1), (2.8, 0.4, 4.6)], 0.14, 'steel', seg=10, bend=0.3, heat='exh')
        box((-2.65, 0, 0.6), (0.1, 1.6, 1.6), 'screen', bevel=0)


def overhead_line(x0, x1, y, z, hz=6.5, drop_to=None):
    """Incoming overhead line: two poles with insulators and three conductors dropping to drop_to (x, y, z)."""
    for x in (x0, x1):
        cyl((x, y, 0), (x, y, z + 0.4), 0.16, 'concrete', seg=10)
        box((x, y, z), (0.18, 2.2, 0.18), 'struct', bevel=0)
        for dy in (-0.85, 0.0, 0.85):
            lathe((x, y + dy, z + 0.18), [(0.05, 0), (0.1, 0.08), (0.07, 0.16), (0.1, 0.24), (0.04, 0.38)], 'porcelain', seg=8)
    for dy in (-0.85, 0.0, 0.85):
        cyl((x0, y + dy, z + 0.55), (x1, y + dy, z + 0.55), 0.018, 'black', seg=4)
        if drop_to:
            dx, ddy, dz = drop_to
            pipe([(x1, y + dy, z + 0.55), ((x1 + dx) / 2, (y + dy + ddy + dy * 0.4) / 2, (z + dz) / 2 + 0.6), (dx, ddy + dy * 0.4, dz)], 0.018, 'black', seg=4, bend=0.1)


# ---------------------------------------------------------------- export and previews
def run(build, views, default_out):
    """Build, export one GLB (optionally packed) and render previews. args: --out F --pack --renders DIR --views a,b
    --samples N --res WxH --no-export."""
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else default_out
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
    bpy.context.scene.collection.children.link(col)
    mats()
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
        previews(objs, renders, args, views)


def previews(objs, outdir, args, views):
    import render
    os.makedirs(outdir, exist_ok=True)
    render._setup(int(args[args.index('--samples') + 1]) if '--samples' in args else 16)
    sc = bpy.context.scene
    w, h = (args[args.index('--res') + 1].split('x') if '--res' in args else ('640', '400'))
    sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 2
    only = args[args.index('--views') + 1].split(',') if '--views' in args else list(views)
    for name in only:
        eye, tgt, lens, cuts = views[name]
        cam = render._cam(name, eye, tgt, lens)
        sc.camera = cam
        for cut in cuts:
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
