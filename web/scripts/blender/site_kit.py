"""Shared parts for the building-services and factory twins (airport, pdm, pharma-api, pharma-formulation, biscuits,
chips): one material palette, buildings that open in cutaway, utility equipment (pumps, chillers, tower cells, AHUs,
transformers, panels, DG sets, compressors, tanks), conveyors, and run() that builds, exports, packs and renders.

Built on lib.py (same buckets, transform stack and glTF extras). Each demo script calls run(build, views, out).
Coordinates are the twin's: metres, x along, y across, z up.
"""
import math
import os
import sys

import bpy  # noqa: F401  (bpy first: it makes bmesh importable)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, emit, ctx, xf, new_panel, beam, material,  # noqa: E402,F401
                 g_icosphere, build_objects, BUCKETS, MATS)

PI = math.pi


def mats():
    material('machine', '#d8dbde', 0.15, 0.45)       # machine casings (light grey enamel)
    material('white', '#ebebe7', 0.05, 0.55)
    material('cream', '#e4ddcc', 0.05, 0.55)
    material('blue', '#2f5d8a', 0.25, 0.42)          # motors, accents
    material('navy', '#26405e', 0.25, 0.45)
    material('teal', '#2f6f6a', 0.25, 0.42)
    material('green', '#4c7a4e', 0.2, 0.5)
    material('red', '#a9473d', 0.15, 0.55)
    material('fire', '#b8382f', 0.2, 0.45)           # fire pumps and lines
    material('orange', '#d0702c', 0.2, 0.45)
    material('yellow', '#d4a22a', 0.2, 0.5)          # handrails, guards
    material('steel', '#8f979f', 0.6, 0.42)
    material('ss', '#bcc2c8', 0.9, 0.26)             # stainless (process vessels, food contact)
    material('ss_dull', '#a0a7ae', 0.75, 0.4)
    material('chrome', '#d3d8dd', 1.0, 0.18)
    material('alu', '#c3c8cd', 0.7, 0.35)            # cladding, insulated pipes, ducts
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('dark', '#33383f', 0.3, 0.6)            # bases, frames, rubber
    material('belt', '#2a2d31', 0.0, 0.75)           # conveyor belts
    material('gearbox', '#59636d', 0.4, 0.5)
    material('insul', '#2a2d31', 0.0, 0.7)
    material('chiller', '#5c7187', 0.3, 0.45)
    material('ct', '#a8b3ac', 0.1, 0.6)              # cooling tower FRP
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('panel', '#d3d6d0', 0.15, 0.5)          # electrical panels
    material('copper', '#b87333', 0.9, 0.35)
    material('busbar', '#b4a37a', 0.5, 0.45)         # bus duct housing
    material('battery', '#3b4048', 0.2, 0.55)
    material('pipe_w', '#4f7f9a', 0.2, 0.5)          # water lines
    material('pipe_c', '#5aa3c8', 0.2, 0.45)         # chilled water
    material('pipe_a', '#5f8b73', 0.2, 0.5)          # compressed air / green lines
    material('pipe_s', '#a9744f', 0.3, 0.5)          # steam (insulation band colour)
    material('pipe_g', '#c9a23a', 0.3, 0.5)          # gas
    material('water', '#3f7e9d', 0.1, 0.08)
    material('waterc', '#5d9cb8', 0.0, 0.1, alpha=0.75)
    material('glass', '#30455a', 0.4, 0.1)
    material('glassc', '#9fb6c8', 0.1, 0.05, alpha=0.35)  # see-through glazing
    material('screen', '#1d3550', 0.2, 0.2, emit=('#2a5a8a', 0.6))
    material('lamp', '#fff4d2', 0.0, 0.3, emit=('#ffe7a8', 2.0))
    material('wall', '#dde1e4', 0.2, 0.55)           # cladding
    material('wall2', '#c9ced3', 0.25, 0.5)
    material('band', '#3d5a78', 0.3, 0.45)           # fascia band
    material('roof', '#909ca8', 0.5, 0.45)
    material('floor', '#b8bdb7', 0.0, 0.75)          # epoxy floor
    material('floor2', '#d6d2c6', 0.0, 0.6)          # terrazzo / clean-room floor
    material('carpet', '#59677a', 0.0, 0.95)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('apron', '#bfc0bb', 0.0, 0.9)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('marking', '#e8e6df', 0.0, 0.7)
    material('marking_y', '#e0b53a', 0.0, 0.7)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('wood', '#a67c52', 0.0, 0.8)
    material('carton', '#c4a072', 0.0, 0.85)
    material('seat', '#3f5f8f', 0.1, 0.6)
    material('skin', '#c9a184', 0.0, 0.7)
    material('cloth', '#4a5a78', 0.0, 0.85)
    material('cloth2', '#7a4f5a', 0.0, 0.85)
    material('aircraft', '#eef0f2', 0.3, 0.35)
    material('food', '#d9a55b', 0.0, 0.7)            # biscuits, dough, chips
    material('dough', '#e6d3a8', 0.0, 0.8)
    material('powder', '#e2dccb', 0.0, 0.8)
    material('oil', '#c7962e', 0.2, 0.12, alpha=0.8)
    material('liquor', '#c39a5a', 0.0, 0.18, alpha=0.55)
    material('glr', '#294f7a', 0.15, 0.08)           # glass-lined vessels (deep blue enamel)
    material('jacket', '#5d7896', 0.3, 0.45)
    material('flame', '#ff9a3c', 0.0, 0.5, emit=('#ff7a1a', 4.0))
    material('pharma', '#eef1f3', 0.1, 0.35)         # clean-room panels


# ---------------------------------------------------------------- small helpers
def cover(n=None):
    """A cutaway cover panel: hides in cutaway (with n: only while it faces the camera)."""
    return ctx(cut='cover', panel=new_panel(), n=n)


def quad2(p, mat, **kw):
    """Flat polygon seen from both sides."""
    emit(([V(q) for q in p], [tuple(range(len(p))), tuple(reversed(range(len(p))))], None), mat, **kw)


def ground(x0, y0, x1, y1, mat='paving', z=0.0, t=0.12):
    with ctx(unit='site', asset=None):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z - t), (x1 - x0, y1 - y0, t), mat, bevel=0)


def road(p0, p1, w=7.0, z=0.01):
    """Straight road stub with a centre line."""
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    a = math.atan2(y1 - y0, x1 - x0)
    with ctx(unit='site', asset=None):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.1), (L, w, 0.1), 'asphalt', bevel=0, rotz=a)
        n = int(L / 6)
        for i in range(n):
            t = (i + 0.5) / n
            box((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z), (2.6, 0.15, 0.01), 'marking', bevel=0, rotz=a)


def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.5 * s), 1.8 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.6 * s), 1.15 * s, 1, 1.1), 'foliage' if alt else 'foliage2')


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


def ladder(x, y, z0, z1, face=(0, -1)):
    fx, fy = face
    px, py = -fy * 0.25, fx * 0.25
    for s in (-1, 1):
        cyl((x + px * s, y + py * s, z0), (x + px * s, y + py * s, z1 + 1.0), 0.025, 'yellow', seg=6)
    for k in range(int((z1 - z0) / 0.3)):
        z = z0 + 0.3 * (k + 1)
        cyl((x - px, y - py, z), (x + px, y + py, z), 0.018, 'yellow', seg=5, caps=False)


def stair(p0, p1, w=1.1, mat='struct'):
    """Straight flight from p0 (x, y, z bottom) to p1 (top)."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    h = V((d.x, d.y, 0)).normalized()
    side = V((-h.y, h.x, 0)) * (w / 2)
    for s in (-1, 1):
        beam(p0 + side * s, p1 + side * s, 0.14, mat)
        cyl(p0 + side * s * 1.05 + V((0, 0, 1.0)), p1 + side * s * 1.05 + V((0, 0, 1.0)), 0.025, 'yellow', seg=6)
    n = max(2, int(d.z / 0.19))
    a = math.atan2(h.y, h.x)
    for i in range(1, n):
        q = p0 + d * (i / n)
        box((q.x, q.y, q.z - 0.03), (0.28, w, 0.04), 'struct', bevel=0, rotz=a)


# ---------------------------------------------------------------- rotating machines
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


def pump_h(at, rot=0.0, s=1.0, mat='blue', casing='steel'):
    """End-suction pump with motor on a skid, along +x (suction at -x, discharge up)."""
    with xf(at, rot, s):
        box((0.55, 0, 0), (2.0, 0.7, 0.16), 'dark', bevel=0.03)
        lathe((-0.15, 0, 0.48), [(0.18, -0.2), (0.3, -0.16), (0.32, 0.05), (0.26, 0.2)], casing, ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
        cyl((-0.15, 0, 0.48), (-0.62, 0, 0.48), 0.1, casing, seg=10)
        lathe((-0.62, 0, 0.48), [(0.16, 0), (0.16, 0.05)], casing, ax=(1, 0, 0), seg=12, cap0=True, cap1=True)
        cyl((-0.15, 0, 0.74), (-0.15, 0, 1.05), 0.09, casing, seg=10)
        cyl((0.17, 0, 0.48), (0.42, 0, 0.48), 0.1, 'yellow', seg=10)
        motor((0.45, 0, 0.48), (1, 0, 0), 0.95, 0.27, mat)


def pump_v(at, s=1.0, mat='blue', casing='steel'):
    """Vertical inline pump: casing in the line, motor on top."""
    with xf(at, 0, s):
        box((0, 0, 0), (0.8, 0.8, 0.15), 'dark', bevel=0.02)
        lathe((0, 0, 0.15), [(0.3, 0), (0.34, 0.1), (0.34, 0.45), (0.22, 0.6), (0.18, 0.9)], casing, seg=18, cap1=True)
        for sy in (-1, 1):
            cyl((0, sy * 0.3, 0.4), (0, sy * 0.6, 0.4), 0.12, casing, seg=12)
        motor((0, 0, 0.95), (0, 0, 1), 0.75, 0.24, mat)


_uid = [0]


def fan_wheel(c, r, ax='z', blades=8, mat='dark', name=None, rate=3.0):
    """A spinning fan rotor (own object, pivot at c)."""
    axis = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}[ax]
    _uid[0] += 1
    with ctx(spin=f'{"x" if ax == "x" else "z" if ax == "y" else "y"}:{rate}', origin=c, name=name or f'fan{_uid[0]}'):
        cyl(V(c) - V(axis) * 0.12, V(c) + V(axis) * 0.12, r * 0.18, mat, seg=12)
        for b in range(blades):
            th = b * 2 * PI / blades
            if ax == 'z':
                box((c[0] + math.cos(th) * r * 0.55, c[1] + math.sin(th) * r * 0.55, c[2] - 0.02), (r * 0.8, r * 0.22, 0.04), mat, bevel=0, rotz=th)
            else:
                d = V((0, math.cos(th), math.sin(th))) if ax == 'x' else V((math.cos(th), 0, math.sin(th)))
                beam(V(c) + d * r * 0.15, V(c) + d * r * 0.95, r * 0.2, mat)


# ---------------------------------------------------------------- buildings
def shed(x0, y0, x1, y1, h, unit, doors=(), dado=1.2, windows=True, mat='wall', floor='floor', vents=True, asset=None):
    """Portal-frame building, cut open in cutaway: wall panels hide while they face the camera (the far walls stay
    as the inside of the box), the roof hides, the concrete dado stays. doors: (side 's'|'n'|'e'|'w', pos, w, h)."""
    with ctx(unit=unit, asset=asset):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        if floor:
            box((cx, cy, 0), (W, D, 0.06), floor, bevel=0)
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
                    if windows and ln > 5:
                        box((c[0], c[1] + n[1] * 0.17, h * 0.55), (ln - 3, 0.05, min(1.3, h * 0.2)), 'glass', bevel=0)
                else:
                    box((c[0] + n[0] * 0.16, c[1], h - 0.6), (0.08, s[1] + 0.3, 0.6), 'band', bevel=0)
                    if windows and ln > 5:
                        box((c[0] + n[0] * 0.17, c[1], h * 0.55), (0.05, ln - 3, min(1.3, h * 0.2)), 'glass', bevel=0)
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
                if vents:
                    for i in range(int(W / 12)):
                        box((x0 + 6 + i * 12, cy, ridge - 0.1), (3.0, 1.6, 0.5), 'alu', bevel=0.05)
            else:
                emit(([V((x0 - e, y1 + e, h)), V((x0 - e, y0 - e, h)), V((cx, y0 - e, ridge)), V((cx, y1 + e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x1 + e, y0 - e, h)), V((x1 + e, y1 + e, h)), V((cx, y1 + e, ridge)), V((cx, y0 - e, ridge))], [(0, 1, 2, 3)], None), 'roof')
                emit(([V((x0 - e, y0 - e, h)), V((x1 + e, y0 - e, h)), V((cx, y0 - e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x1 + e, y1 + e, h)), V((x0 - e, y1 + e, h)), V((cx, y1 + e, ridge))], [(0, 1, 2)], None), mat)
                emit(([V((x0 - e, y0 - e, h - 0.02)), V((x0 - e, y1 + e, h - 0.02)), V((x1 + e, y1 + e, h - 0.02)), V((x1 + e, y0 - e, h - 0.02))], [(0, 1, 2, 3)], None), 'roof')
                for i in range(1, nb):
                    box((cx, y0 + i * D / nb, h - 0.7), (W - 0.6, 0.25, 0.7), 'struct', bevel=0)


def block(x0, y0, x1, y1, h, unit, mat='wall', parapet=0.8, windows=True, floor='floor', dado=0.6, asset=None, roof=True,
          bands=None):
    """Flat-roof masonry / panel building (plant room, pump house, UPS room). Walls are covers that hide while they
    face the camera; the roof is a cover that hides in cutaway. bands: window band heights."""
    with ctx(unit=unit, asset=asset):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        if floor:
            box((cx, cy, 0), (W, D, 0.08), floor, bevel=0)
        sides = [((cx, y0), (W, 0.25), (0, -1, 0)), ((cx, y1), (W, 0.25), (0, 1, 0)),
                 ((x0, cy), (0.25, D), (-1, 0, 0)), ((x1, cy), (0.25, D), (1, 0, 0))]
        for (c, s, n) in sides:
            along_x = abs(n[1]) > 0.5
            ln = s[0] if along_x else s[1]
            box((c[0], c[1], 0), (s[0] + 0.06, s[1] + 0.06, dado), 'concrete2', bevel=0.02)
            with cover(n):
                box((c[0], c[1], dado), (s[0], s[1], h + parapet - dado), mat, bevel=0.03)
                box((c[0], c[1], h + parapet), (s[0] + 0.1, s[1] + 0.1, 0.12), 'concrete', bevel=0.02)
                if windows and ln > 4:
                    for zb in (bands or [h * 0.5]):
                        if along_x:
                            box((c[0], c[1] + n[1] * 0.14, zb), (ln - 2, 0.05, 1.2), 'glass', bevel=0)
                        else:
                            box((c[0] + n[0] * 0.14, c[1], zb), (0.05, ln - 2, 1.2), 'glass', bevel=0)
        if roof:
            with ctx(cut='cover'):
                box((cx, cy, h - 0.25), (W, D, 0.25), 'concrete', bevel=0)
                box((cx, cy, h), (W - 0.3, D - 0.3, 0.04), 'roof', bevel=0)


def slab(x0, y0, x1, y1, z, mat='floor2', t=0.35, edge='struct', **kw):
    box(((x0 + x1) / 2, (y0 + y1) / 2, z - t), (x1 - x0, y1 - y0, t), mat, bevel=0, **kw)
    if edge:
        box(((x0 + x1) / 2, y0, z - t - 0.05), (x1 - x0, 0.15, t + 0.05), edge, bevel=0, **kw)
        box(((x0 + x1) / 2, y1, z - t - 0.05), (x1 - x0, 0.15, t + 0.05), edge, bevel=0, **kw)


def columns(xs, ys, z0, z1, mat='concrete', w=0.5):
    for x in xs:
        for y in ys:
            box((x, y, z0), (w, w, z1 - z0), mat, bevel=0.03)


def glass_wall(p0, p1, z0, z1, mull=2.0, n=None):
    """Curtain wall: see-through glazing with mullions, a cover with outward normal n."""
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    a = math.atan2(y1 - y0, x1 - x0)
    with cover(n):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z0), (L, 0.06, z1 - z0), 'glassc', bevel=0, rotz=a)
        k = max(1, int(L / mull))
        for i in range(k + 1):
            t = i / k
            box((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0), (0.1, 0.14, z1 - z0), 'struct', bevel=0, rotz=a)
        for zz in (z0, (z0 + z1) / 2, z1 - 0.1):
            box(((x0 + x1) / 2, (y0 + y1) / 2, zz), (L, 0.14, 0.1), 'struct', bevel=0, rotz=a)


# ---------------------------------------------------------------- vessels and tanks
def tank_v(at, r, h, mat='white', roof='cone', legs=0.0, ladder_=True, seg=32, **kw):
    """Vertical tank on a plinth (or legs): shell, roof (cone | dome | flat), top ring and a ladder."""
    x, y, z = at
    z0 = z + legs
    if legs > 0:
        for k in range(4):
            th = PI / 4 + k * PI / 2
            cyl((x + math.cos(th) * r * 0.8, y + math.sin(th) * r * 0.8, z), (x + math.cos(th) * r * 0.8, y + math.sin(th) * r * 0.8, z0 + 0.2), 0.08 * max(1, r), 'struct', seg=8, **kw)
        lathe((x, y, z0 - 0.4), [(0.0, 0), (r * 0.5, 0.1), (r * 0.9, 0.3), (r, 0.4)], mat, seg=seg, **kw)
    else:
        lathe((x, y, z), [(r + 0.25, 0), (r + 0.25, 0.25)], 'concrete', seg=seg, cap1=True)
        z0 = z + 0.25
    prof = [(r, 0), (r, h)]
    if roof == 'cone':
        prof += [(r * 0.98, h + 0.02), (0.25, h + r * 0.2), (0.0, h + r * 0.21)]
    elif roof == 'dome':
        prof += [(r * math.cos(t), h + r * 0.35 * math.sin(t)) for t in (i / 6 * PI / 2 for i in range(1, 7))]
    lathe((x, y, z0), prof, mat, seg=seg, cap1=(roof == 'flat'), **kw)
    lathe((x, y, z0), [(r + 0.04, h * 0.33), (r + 0.04, h * 0.33 + 0.06)], mat, seg=seg, **kw)
    lathe((x, y, z0), [(r + 0.04, h * 0.66), (r + 0.04, h * 0.66 + 0.06)], mat, seg=seg, **kw)
    if ladder_ and h > 2.5:
        ladder(x, y - r - 0.3, z0, z0 + h)
    return z0


def hvessel(at, ln, r, mat='ss', axis='x', floor=0.0, saddle=True, **kw):
    x, y, z = at
    ax = (1, 0, 0) if axis == 'x' else (0, 1, 0)
    prof = [(0.0, -r * 0.42), (r * 0.6, -r * 0.34), (r * 0.9, -r * 0.16), (r, 0), (r, ln), (r * 0.9, ln + r * 0.16), (r * 0.6, ln + r * 0.34), (0.0, ln + r * 0.42)]
    o = (x - ln / 2, y, z) if axis == 'x' else (x, y - ln / 2, z)
    lathe(o, prof, mat, ax=ax, seg=28, **kw)
    if saddle:
        for sx in (-ln / 3, ln / 3):
            c = (x + sx, y, floor) if axis == 'x' else (x, y + sx, floor)
            hh = z - r * 0.55 - floor
            box(c, (0.3, r * 1.4, hh) if axis == 'x' else (r * 1.4, 0.3, hh), 'dark', bevel=0.03)


# ---------------------------------------------------------------- utilities
def chiller(at, s=1.0, rot=0.0, heat=('evap', 'cond')):
    """Water-cooled centrifugal / screw chiller: evaporator and condenser shells, two compressors, panel."""
    with xf(at, rot, s):
        box((0, 0, 0), (5.4, 2.0, 0.2), 'dark', bevel=0.02)
        for xx in (-2.1, 2.1):
            box((xx, 0, 0.2), (0.3, 1.9, 0.5), 'struct', bevel=0.01)
        with ctx(heat=heat[0]):
            cyl((-2.5, -0.5, 0.75), (2.5, -0.5, 0.75), 0.5, 'insul', seg=24)
            lathe((-2.5, -0.5, 0.75), [(0.5, 0), (0.42, -0.18), (0.0, -0.24)], 'insul', ax=(1, 0, 0), seg=24)
            lathe((2.5, -0.5, 0.75), [(0.5, 0), (0.42, 0.18), (0.0, 0.24)], 'insul', ax=(1, 0, 0), seg=24)
        with ctx(heat=heat[1]):
            cyl((-2.5, 0.55, 0.8), (2.5, 0.55, 0.8), 0.52, 'chiller', seg=24)
            lathe((-2.5, 0.55, 0.8), [(0.55, -0.02), (0.55, -0.2), (0.0, -0.22)], 'chiller', ax=(1, 0, 0), seg=24)
            lathe((2.5, 0.55, 0.8), [(0.55, 0.02), (0.55, 0.2), (0.0, 0.22)], 'chiller', ax=(1, 0, 0), seg=24)
        for x in (-1.2, 0.8):
            lathe((x - 0.8, 0.05, 1.85), [(0.0, 0), (0.32, 0.02), (0.34, 0.3), (0.34, 1.0), (0.28, 1.4), (0.0, 1.45)], 'chiller', ax=(1, 0, 0), seg=18)
            box((x, 0.05, 1.3), (1.3, 0.5, 0.25), 'dark', bevel=0.02)
            cyl((x + 0.6, 0.05, 2.1), (x + 0.6, 0.05, 2.6), 0.1, 'steel', seg=10)
        lathe((1.9, -0.1, 1.3), [(0.0, 0), (0.28, 0.05), (0.28, 1.1), (0.0, 1.2)], 'chiller', seg=16)
        box((2.8, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((2.8, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
        for (yy, zz) in ((-0.5, 0.75), (0.55, 0.8)):
            cyl((-2.75, yy, zz), (-3.3, yy, zz), 0.18, 'pipe_w', seg=12)


def ct_cell(at, w=4.2, rate=2.4, name=None):
    """One induced-draft cooling tower cell with its own spinning fan."""
    x, y = at
    box((x, y, 0), (w + 0.4, w + 0.4, 0.8), 'concrete', bevel=0.03)
    box((x, y, 0.8), (w, w, 0.9), 'ct', bevel=0.04)
    for k in range(6):
        for sy in (-1, 1):
            box((x, y + sy * (w / 2 + 0.02), 1.75 + k * 0.3), (w - 0.2, 0.12, 0.08), 'ct', bevel=0)
    box((x, y, 1.7), (w - 0.3, w - 0.3, 1.8), 'ct', bevel=0)
    box((x, y, 3.5), (w, w, 1.2), 'ct', bevel=0.04)
    box((x, y, 4.7), (w + 0.1, w + 0.1, 0.1), 'struct', bevel=0)
    rr = w * 0.42
    lathe((x, y, 4.8), [(rr, 0), (rr * 0.97, 0.4), (rr * 1.03, 1.4), (rr * 1.06, 1.45)], 'ct', seg=28)
    lathe((x, y, 4.8), [(rr * 1.06, 1.45), (rr * 0.97, 0.4), (rr * 0.94, 0)], 'ct', seg=28)
    handrail((x - w / 2, y - w / 2), (x + w / 2, y - w / 2), 4.8)
    _uid[0] += 1
    with ctx(spin=f'y:{rate}', origin=(x, y, 5.4), name=name or f'ctfan{_uid[0]}', heat=None):
        cyl((x, y, 5.25), (x, y, 5.6), 0.22, 'dark', seg=12)
        for b in range(6):
            th = b * PI / 3
            box((x + math.cos(th) * rr * 0.5, y + math.sin(th) * rr * 0.5, 5.4), (rr * 0.75, 0.26, 0.04), 'dark', bevel=0, rotz=th)
    cyl((x, y, 4.8), (x, y, 5.25), 0.12, 'steel', seg=8)
    motor((x + 1.0, y + w / 2 - 0.2, 4.85), (0, 0, 1), 0.5, 0.22, 'blue')


def transformer(at, s=1.0, rot=0.0):
    with xf(at, rot, s):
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


def panels(at, n, rot=0.0, w=0.8, d=0.7, h=2.2, mat='panel', screen_every=4):
    """Line-up of switchgear / MCC panels along +x from at, doors facing -y."""
    with xf(at, rot):
        L = n * w
        box((L / 2, 0, 0), (L + 0.2, d + 0.3, 0.1), 'dark', bevel=0)
        for i in range(n):
            x = (i + 0.5) * w
            box((x, 0, 0.1), (w - 0.02, d, h), mat, bevel=0.015)
            box((x, -d / 2 - 0.005, 0.25), (w - 0.14, 0.01, h * 0.42), 'wall2', bevel=0)
            box((x, -d / 2 - 0.005, 0.35 + h * 0.48), (w - 0.14, 0.01, h * 0.36), 'wall2', bevel=0)
            if i % screen_every == 1:
                box((x, -d / 2 - 0.012, h * 0.72), (0.22, 0.01, 0.16), 'screen', bevel=0)
            for zz in (h * 0.3, h * 0.75):
                box((x + w * 0.35, -d / 2 - 0.02, zz), (0.04, 0.03, 0.18), 'dark', bevel=0)
        box((L / 2, 0, 0.1 + h), (L, d, 0.08), 'dark', bevel=0)


def cabinet(c, s, mat='panel', face=(0, -1), screen=True):
    x, y, z = c
    box((x, y, z), s, mat, bevel=0.02)
    fx, fy = face
    if screen:
        box((x + fx * (s[0] / 2 + 0.005), y + fy * (s[1] / 2 + 0.005), z + s[2] * 0.62), (0.3 if fy else 0.01, 0.01 if fy else 0.3, 0.2), 'screen', bevel=0)


def dg_set(at, rot=0.0, s=1.0, mat='green'):
    """Containerless 2 MVA diesel generator: skid, engine block, radiator with fan, alternator, exhaust."""
    with xf(at, rot, s):
        box((0, 0, 0), (7.2, 2.2, 0.35), 'dark', bevel=0.03)
        box((-0.6, 0, 0.35), (3.6, 1.5, 1.4), mat, bevel=0.08)
        for k in range(6):
            cyl((-2.1 + k * 0.6, -0.45, 1.75), (-2.1 + k * 0.6, -0.45, 2.05), 0.16, mat, seg=10)
            cyl((-2.1 + k * 0.6, 0.45, 1.75), (-2.1 + k * 0.6, 0.45, 2.05), 0.16, mat, seg=10)
        box((-0.6, 0, 1.75), (3.4, 0.5, 0.3), 'dark', bevel=0.03)
        lathe((2.2, 0, 1.05), [(0.0, -0.9), (0.75, -0.85), (0.8, -0.7), (0.8, 0.7), (0.75, 0.85), (0.0, 0.9)], 'navy', ax=(1, 0, 0), seg=24)
        box((2.2, 0, 0.35), (1.6, 1.3, 0.3), 'dark', bevel=0.02)
        box((3.0, 0.9, 0.6), (0.6, 0.4, 0.8), 'panel', bevel=0.02)
        box((-3.0, 0, 0.35), (0.5, 2.1, 2.3), 'struct', bevel=0.03)
        fan_wheel((-3.3, 0, 1.5), 0.9, ax='x', blades=6, name=None, rate=4)
        pipe([(-0.6, 0.6, 2.1), (-0.6, 0.6, 3.2), (1.4, 0.6, 3.2), (1.4, 0.6, 5.5)], 0.18, 'steel', seg=12, bend=0.4)
        lathe((1.4, 0.6, 3.6), [(0.32, 0), (0.32, 1.3)], 'alu', seg=16, cap0=True, cap1=True)


def compressor(at, rot=0.0, s=1.0, mat='machine', accent='teal'):
    with xf(at, rot, s):
        box((0, 0, 0), (2.8, 1.7, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), (2.6, 1.5, 1.85), mat, bevel=0.05)
        box((0, 0, 1.95), (2.64, 1.54, 0.08), accent, bevel=0.01)
        box((-0.4, -0.76, 0.35), (1.2, 0.02, 1.0), 'dark', bevel=0)
        for k in range(8):
            box((-0.9 + k * 0.14, -0.77, 0.4), (0.06, 0.02, 0.9), 'steel', bevel=0)
        box((0.7, -0.76, 1.1), (0.4, 0.02, 0.3), 'screen', bevel=0)
        lathe((0.6, 0, 2.03), [(0.5, 0), (0.5, 0.2), (0.0, 0.22)], 'dark', seg=16)
        pipe([(1.3, 0.3, 1.5), (2.2, 0.3, 1.5), (2.2, 0.3, 0.6)], 0.07, 'pipe_a', seg=8, bend=0.2)


def ahu(at, ln=7.0, w=2.4, h=2.4, rot=0.0, name=None, mat='machine'):
    """Air handling unit on a base frame, along +x: mixing box, filters, coil, fan section (cover lifts in cutaway
    to show the coil and the turning plug fan), supply duct up from the fan end."""
    with xf(at, rot):
        box((ln / 2, 0, 0), (ln + 0.2, w + 0.2, 0.25), 'struct', bevel=0.02)
        z0 = 0.25
        # always-visible floor tray and bottom rails; the casing is a cover
        box((ln / 2, 0, z0), (ln, w, 0.08), 'dark', bevel=0)
        with cover((0, 0, 1)):
            box((ln / 2, 0, z0 + h - 0.1), (ln, w, 0.12), mat, bevel=0.03)
        with cover((0, -1, 0)):
            box((ln / 2, -w / 2, z0), (ln, 0.06, h), mat, bevel=0.02)
            for k in range(5):
                xx = ln * (k + 0.5) / 5
                box((xx, -w / 2 - 0.04, z0 + 0.2), (ln / 5 - 0.12, 0.03, h - 0.4), mat, bevel=0.01)
                box((xx + ln / 10 - 0.25, -w / 2 - 0.07, z0 + h * 0.5), (0.05, 0.04, 0.2), 'dark', bevel=0)
        box((ln / 2, w / 2, z0), (ln, 0.06, h), mat, bevel=0.02)
        for xx in (0.0, ln):
            box((xx, 0, z0), (0.06, w, h), mat, bevel=0.02)
        for k in range(6):
            box((ln * k / 5, 0, z0), (0.08, w + 0.04, h + 0.02), 'struct', bevel=0)
        # inside: filter bank, coil, plug fan
        with ctx(cut='inner'):
            for k in range(4):
                box((ln * 0.25, -w / 2 + 0.3 + k * (w - 0.6) / 3, z0 + 0.1), (0.1, (w - 0.6) / 3 - 0.05, h - 0.3), 'white', bevel=0)
            box((ln * 0.45, 0, z0 + 0.1), (0.35, w - 0.2, h - 0.3), 'copper', bevel=0)
            for k in range(10):
                box((ln * 0.45 + 0.19, -w / 2 + 0.2 + k * (w - 0.4) / 9, z0 + 0.1), (0.02, 0.02, h - 0.3), 'alu', bevel=0)
        fan_c = (ln * 0.72, 0, z0 + h * 0.5)
        lathe((ln * 0.72 - 0.35, 0, z0 + h * 0.5), [(h * 0.36, 0), (h * 0.38, 0.1)], 'steel', ax=(1, 0, 0), seg=20, cut='inner')
        with ctx(cut='inner'):
            fan_wheel(fan_c, h * 0.34, ax='x', blades=10, mat='blue', name=name, rate=6)
            motor((ln * 0.72 + 0.2, 0, z0 + h * 0.5), (1, 0, 0), 0.7, 0.24, 'blue', feet=False)
        # supply and return ducts up through the roof
        box((ln * 0.9, 0, z0 + h), (1.0, w * 0.6, 1.2), 'alu', bevel=0.02)
        box((0.5, 0, z0 + h), (0.9, w * 0.6, 0.9), 'alu', bevel=0.02)
        for k, yy in enumerate((-w / 2 - 0.3,)):
            pipe([(ln * 0.45, yy + 0.2, z0 + 0.4), (ln * 0.45, yy - 0.3, z0 + 0.4), (ln * 0.45, yy - 0.3, z0 + 0.0)], 0.07, 'pipe_c', seg=8, bend=0.15)


def conveyor(p0, p1, w=0.8, legs=True, belt='belt', frame='steel', roll=True, leg_to=0.0):
    """Belt conveyor between two points (any slope): side frames, belt, idlers and legs."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    L = d.length
    h = V((d.x, d.y, 0)).normalized()
    side = V((-h.y, h.x, 0))
    for s in (-1, 1):
        beam(p0 + side * s * (w / 2 + 0.04) - V((0, 0, 0.08)), p1 + side * s * (w / 2 + 0.04) - V((0, 0, 0.08)), 0.1, frame)
    emit(_strip(p0, p1, side, w / 2), belt)
    if roll:
        for i in range(int(L / 1.4) + 1):
            q = p0 + d * (i / max(1, int(L / 1.4)))
            cyl(q - side * w / 2 - V((0, 0, 0.09)), q + side * w / 2 - V((0, 0, 0.09)), 0.05, 'steel', seg=6, caps=False)
    if legs:
        n = max(1, int(L / 3.0))
        for i in range(n + 1):
            q = p0 + d * (i / n)
            if q.z - leg_to > 0.3:
                for s in (-1, 1):
                    beam((q.x + side.x * s * w / 2, q.y + side.y * s * w / 2, leg_to), (q.x + side.x * s * w / 2, q.y + side.y * s * w / 2, q.z - 0.1), 0.07, frame)


def _strip(p0, p1, side, hw):
    a, b = p0 - side * hw, p0 + side * hw
    c, d = p1 + side * hw, p1 - side * hw
    return [a, b, c, d], [(0, 3, 2, 1)], None


def person(at, mat='cloth', h=1.7):
    x, y, z = at
    lathe((x, y, z), [(0.13, 0), (0.16, h * 0.45), (0.22, h * 0.55), (0.2, h * 0.8), (0.08, h * 0.84)], mat, seg=8, cap0=True, cap1=True)
    emit(g_icosphere((x, y, z + h * 0.92), 0.12, 1, 1.15), 'skin')


def chimney(at, h, r, mat='concrete'):
    x, y = at
    lathe((x, y, 0), [(r * 1.5, 0), (r * 1.5, 0.5), (r * 1.2, 0.6), (r, 1.0), (r * 0.82, h), (r * 0.9, h + 0.4), (r * 0.78, h + 0.5)], mat, seg=24, cap1=False)
    for k in (0.55, 0.92):
        lathe((x, y, 0), [(r * (1 - 0.18 * k) + 0.05, h * k), (r * (1 - 0.18 * k) + 0.05, h * k + 0.6)], 'red', seg=24)


# ---------------------------------------------------------------- run: build, export, pack, render
def _render(objs, views, outdir, args):
    import render
    os.makedirs(outdir, exist_ok=True)
    render._setup(int(args[args.index('--samples') + 1]) if '--samples' in args else 16)
    sc = bpy.context.scene
    w, h = (args[args.index('--res') + 1].split('x') if '--res' in args else ('640', '400'))
    sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
    only = args[args.index('--views') + 1].split(',') if '--views' in args else list(views)
    for name in only:
        eye, tgt, lens = views[name]
        sc.camera = render._cam(name, eye, tgt, lens)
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


def run(build, views, default_out):
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else default_out
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    BUCKETS.clear()
    MATS.clear()
    _uid[0] = 0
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
        _render(objs, views, renders, args)


# ---------------------------------------------------------------- process equipment
def dish(r, d, k=6):
    """2:1 dished head profile [(r, z)] from the rim (z = 0) to the crown (z = d)."""
    return [(r * math.cos(t), d * math.sin(t)) for t in (i / k * PI / 2 for i in range(k + 1))]


def reactor(at, r, h, name, mat='ss', jacket='steel', liquid='liquor', fill=0.6, rate=2.0, motor_mat='blue', heat=None,
            legs=True, nozzles=True, liquid_heat=None):
    """Jacketed agitated vessel standing on a floor at at (z = floor level, bottom head hangs below): dished heads,
    jacket, body flange, top drive (motor and gearbox), brackets. The shell is a cover (hides in cutaway); the liquid
    and the turning agitator (shaft, impellers, own object) show inside, with baffles."""
    x, y, z = at
    zb = z + r * 0.25           # straight shell starts here; bottom head below
    d = r * 0.5
    with ctx(heat=heat):
        with cover(None):
            prof = [(rr, zb - dd) for rr, dd in reversed(dish(r, d))][:-1] + [(r, zb), (r, zb + h)] + [(rr, zb + h + dd) for rr, dd in dish(r, d)][1:]
            prof[0] = (0.0, prof[0][1])
            lathe((x, y, 0), [(p[0], p[1]) for p in prof], mat, seg=32)
            if jacket:
                lathe((x, y, 0), [(r + 0.06, zb - d * 0.5), (r + 0.12, zb), (r + 0.12, zb + h * 0.8), (r + 0.06, zb + h * 0.82)], jacket, seg=32)
        lathe((x, y, 0), [(r + 0.16, zb + h), (r + 0.16, zb + h + 0.12)], 'steel', seg=32)
    with ctx(cut='inner'):
        lathe((x, y, 0), [(0.0, zb - d + 0.05), (r * 0.7, zb - d * 0.7), (r - 0.04, zb - 0.02), (r - 0.04, zb + h * fill), (0.0, zb + h * fill)], liquid, seg=28,
              heat=liquid_heat)
        for k in range(4):
            th = PI / 4 + k * PI / 2
            box((x + math.cos(th) * (r - 0.15), y + math.sin(th) * (r - 0.15), zb), (0.06, 0.18, h * 0.9), 'ss_dull', bevel=0, rotz=th)
        with ctx(spin=f'y:{rate}', origin=(x, y, zb), name=name):
            cyl((x, y, zb - d * 0.6), (x, y, zb + h + d), 0.06, 'chrome', seg=8)
            for zi in (zb - d * 0.3, zb + h * 0.4):
                cyl((x, y, zi - 0.06), (x, y, zi + 0.06), 0.14, 'chrome', seg=10)
                for b in range(3):
                    th = b * 2 * PI / 3
                    box((x + math.cos(th) * r * 0.32, y + math.sin(th) * r * 0.32, zi - 0.1), (r * 0.5, 0.06, 0.22), 'chrome', bevel=0, rotz=th + 0.4)
    # top drive, nozzles, lugs
    zt = zb + h + d
    box((x, y, zt - 0.1), (0.7, 0.7, 0.5), 'gearbox', bevel=0.04)
    motor((x, y, zt + 0.4), (0, 0, 1), 0.8, 0.25, motor_mat)
    if nozzles:
        for k, (dx, dy) in enumerate(((r * 0.55, 0.2), (-r * 0.5, -r * 0.3), (0.1, r * 0.55))):
            cyl((x + dx, y + dy, zt - d * 0.4), (x + dx, y + dy, zt + 0.25), 0.1, mat, seg=10)
            lathe((x + dx, y + dy, zt + 0.22), [(0.17, 0), (0.17, 0.06)], 'steel', seg=12, cap1=True)
    if legs:
        for k in range(4):
            th = PI / 4 + k * PI / 2
            box((x + math.cos(th) * (r + 0.25), y + math.sin(th) * (r + 0.25), z - 0.05), (0.5, 0.5, 0.3), 'struct', bevel=0.02)


def platform(x0, y0, x1, y1, z, legs=True, rails=True, mat='struct', holes=()):
    """Steel platform: grating deck (with square cut-outs holes [(x, y, half)]), edge beams, columns, handrails."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    if not holes:
        box((cx, cy, z - 0.06), (x1 - x0, y1 - y0, 0.06), 'steel', bevel=0)
    else:
        # strips between the holes along x
        xs = sorted([x0, x1] + [h[0] - h[2] for h in holes] + [h[0] + h[2] for h in holes])
        for i in range(len(xs) - 1):
            a, b = xs[i], xs[i + 1]
            mid = (a + b) / 2
            hit = [h for h in holes if abs(h[0] - mid) < h[2]]
            if not hit:
                box((mid, cy, z - 0.06), (b - a, y1 - y0, 0.06), 'steel', bevel=0)
            else:
                hx, hy, hr = hit[0]
                box((mid, (y0 + hy - hr) / 2, z - 0.06), (b - a, hy - hr - y0, 0.06), 'steel', bevel=0)
                box((mid, (hy + hr + y1) / 2, z - 0.06), (b - a, y1 - hy - hr, 0.06), 'steel', bevel=0)
    for yy in (y0, y1):
        box((cx, yy, z - 0.4), (x1 - x0, 0.2, 0.34), mat, bevel=0)
    for xx in (x0, x1):
        box((xx, cy, z - 0.4), (0.2, y1 - y0, 0.34), mat, bevel=0)
    if legs:
        nx = max(1, int((x1 - x0) / 6))
        for i in range(nx + 1):
            xx = x0 + 0.15 + i * (x1 - x0 - 0.3) / nx
            for yy in (y0 + 0.15, y1 - 0.15):
                box((xx, yy, 0), (0.3, 0.3, z - 0.06), mat, bevel=0.02)
    if rails:
        handrail((x0, y0), (x1, y0), z)
        handrail((x0, y1), (x1, y1), z)
        handrail((x0, y0), (x0, y1), z)


def cfan(at, rot=0.0, s=1.0, mat='blue', motor_mat='blue', r=1.0, w=0.8):
    """Centrifugal fan: scroll casing (axis along local y), inlet cone, outlet up, pedestal bearing and motor."""
    with xf(at, rot, s):
        box((0, 0.6, 0), (2.4 * r, 3.2, 0.25), 'concrete', bevel=0.03)
        zc = 0.25 + r * 1.15
        prof = [(0.0, -w / 2), (r * 0.9, -w / 2), (r * 1.05, -w / 2 + 0.05), (r * 1.05, w / 2 - 0.05), (r * 0.9, w / 2), (0.0, w / 2)]
        lathe((0, 0, zc), prof, mat, ax=(0, 1, 0), seg=28)
        box((r * 0.55, 0, zc), (r * 0.95, w, r * 1.25), mat, bevel=0.03)          # scroll tongue to the outlet
        box((r * 0.55, 0, 0.25), (r * 1.4, w + 0.3, zc - 0.25 - r * 0.6), 'struct', bevel=0.02)
        lathe((0, -w / 2, zc), [(r * 0.5, 0), (r * 0.62, -0.5), (r * 0.66, -0.6)], 'steel', ax=(0, 1, 0), seg=20)
        box((0, w / 2 + 0.6, 0.25), (0.6, 0.8, zc - 0.5), 'struct', bevel=0.02)
        lathe((0, w / 2 + 0.6, zc), [(0.28, -0.35), (0.28, 0.35)], 'gearbox', ax=(0, 1, 0), seg=14, cap0=True, cap1=True)
        cyl((0, w / 2, zc), (0, w / 2 + 1.25, zc), 0.08, 'chrome', seg=8)
        box((0, w / 2 + 1.0, zc - 0.05), (0.4, 0.25, 0.3), 'yellow', bevel=0.02)
        motor((0, w / 2 + 1.3, zc), (0, 1, 0), 1.4 * r, 0.42 * r, motor_mat)
        box((0, w / 2 + 2.0, 0.25), (0.9 * r, 1.4 * r, zc - 0.25 - 0.42 * r), 'struct', bevel=0.02)
    return zc


def frustum(c, s0, s1, h, mat, **kw):
    from lib import g_frustum_rect
    emit(g_frustum_rect(c, s0, s1, h), mat, **kw)
