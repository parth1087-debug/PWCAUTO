"""Shared parts for the factory-hall twins (tyre, textiles, sheet vision, safety), built on lib.py.

Halls with cutaway cladding, conveyors, cabinets, cameras, utilities (boiler, chiller, cooling tower, compressor,
transformer, switchgear, DG set, PSA nitrogen, tanks), plus the export / pack / preview runner that writes one GLB
per area. Materials are one neutral, professional palette shared by these twins.
"""
import math
import os
import sys

import bpy  # noqa: F401
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from lib import (V, box, cyl, lathe, pipe, emit, ctx, xf, new_panel, beam, material, g_box, g_icosphere,  # noqa: E402
                 build_objects)

PI = math.pi


def mats():
    material('machine', '#d8dbde', 0.15, 0.45)       # machine casings (light grey enamel)
    material('machine2', '#c3c8cc', 0.2, 0.45)
    material('blue', '#2f5d8a', 0.25, 0.42)          # accent and motors
    material('teal', '#2f6f6a', 0.25, 0.42)
    material('green', '#4f7d5a', 0.2, 0.45)
    material('press', '#a5463c', 0.25, 0.45)         # press frames (oxide red)
    material('steel', '#8f979f', 0.6, 0.42)
    material('stainless', '#b8bec4', 0.85, 0.3)
    material('chrome', '#d3d8dd', 1.0, 0.18)
    material('roll', '#c9ced3', 1.0, 0.2)            # polished rolls
    material('struct', '#56616c', 0.35, 0.55)
    material('dark', '#33383f', 0.3, 0.6)
    material('gearbox', '#59636d', 0.4, 0.5)
    material('rubber', '#26272b', 0.0, 0.75)         # cured tyres, belts
    material('green_t', '#5c5a57', 0.0, 0.8)         # green (uncured) tyre
    material('compound', '#2d2e31', 0.0, 0.7)
    material('strip', '#c8ccd1', 0.9, 0.25)          # metal strip
    material('paint', '#466c96', 0.3, 0.35)          # painted strip
    material('yarn', '#ecebe4', 0.0, 0.75)
    material('cotton', '#f2f0e8', 0.0, 0.95)
    material('poly', '#e2d6aa', 0.0, 0.6)
    material('chips', '#e9e4d2', 0.0, 0.7)
    material('melt', '#d9a35a', 0.1, 0.3)
    material('water', '#3f7e9d', 0.1, 0.08)
    material('glass', '#30455a', 0.4, 0.1)
    material('screen', '#1d3550', 0.2, 0.2, emit=('#2a5a8a', 0.6))
    material('lightbar', '#f4f6f8', 0.0, 0.3, emit=('#eaf2ff', 2.5))
    material('led_g', '#2fa35a', 0.0, 0.3, emit=('#2fd36a', 2.0))
    material('led_a', '#e0a020', 0.0, 0.3, emit=('#ffb020', 1.6))
    material('led_r', '#d04040', 0.0, 0.3, emit=('#ff3a3a', 1.6))
    material('fov', '#5a9ee0', 0.0, 0.4, alpha=0.18)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('orange', '#d0702c', 0.2, 0.45)
    material('red', '#a9473d', 0.1, 0.6)
    material('white', '#ebebe7', 0.05, 0.55)
    material('alu', '#c3c8cd', 0.7, 0.35)
    material('insul', '#2a2d31', 0.0, 0.7)
    material('chiller', '#5c7187', 0.3, 0.45)
    material('ct', '#a8b3ac', 0.1, 0.6)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('panel', '#d3d6d0', 0.15, 0.5)
    material('pipe_s', '#b9a27a', 0.3, 0.5)          # steam (insulated, cladding tint)
    material('pipe_w', '#4f7f9a', 0.2, 0.5)          # water
    material('pipe_a', '#5f8b73', 0.2, 0.5)          # air
    material('pipe_n', '#7fa6c0', 0.25, 0.45)        # nitrogen
    material('wall', '#dde1e4', 0.2, 0.55)
    material('band', '#3d5a78', 0.3, 0.45)
    material('roof', '#909ca8', 0.5, 0.45)
    material('floor', '#b8bdb7', 0.0, 0.75)
    material('floor2', '#9fb0a6', 0.0, 0.7)          # walkway / zone paint
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('marking', '#e8e6df', 0.0, 0.7)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('wood', '#a67c52', 0.0, 0.8)
    material('carton', '#c4a072', 0.0, 0.85)
    material('brick', '#9a6a52', 0.0, 0.85)
    material('pv', '#22344c', 0.5, 0.15)
    material('scrap', '#7a5a44', 0.4, 0.8)


# ---------------------------------------------------------------- small helpers
def p3(at):
    return (at[0], at[1], at[2] if len(at) > 2 else 0.0)


def cover(n=None):
    """A cutaway cover panel: hides in cutaway (with n: only while it faces the camera)."""
    return ctx(cut='cover', panel=new_panel(), n=n)


def inner():
    return ctx(cut='inner')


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
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=18, cap0=True, cap1=True)
    for k in range(4):
        t = 0.2 + k * 0.17
        lathe(p0, [(r * 1.06, ln * t), (r * 1.06, ln * t + ln * 0.04)], mat, ax=a, seg=18)
    cyl(p0 - a * 0.15 * ln, p0, r * 0.18, 'steel', seg=10)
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


def cabinet(c, s=(1.2, 0.6, 2.0), mat='panel', face=(0, -1), screen=True):
    """Control cabinet standing on c, doors on the face side."""
    x, y, z = c
    box((x, y, z), (s[0], s[1], 0.1), 'dark', bevel=0.01)
    box((x, y, z + 0.1), (s[0], s[1], s[2] - 0.1), mat, bevel=0.03)
    fx, fy = face
    if fy:
        yy = y + fy * (s[1] / 2 + 0.005)
        box((x, yy, z + 0.2), (0.02, 0.012, s[2] - 0.35), 'dark', bevel=0)
        if screen:
            box((x - s[0] * 0.25, yy, z + s[2] * 0.62), (s[0] * 0.3, 0.015, s[2] * 0.16), 'screen', bevel=0)
    else:
        xx = x + fx * (s[0] / 2 + 0.005)
        box((xx, y, z + 0.2), (0.012, 0.02, s[2] - 0.35), 'dark', bevel=0)
        if screen:
            box((xx, y - s[1] * 0.25, z + s[2] * 0.62), (0.015, s[1] * 0.3, s[2] * 0.16), 'screen', bevel=0)


def stack_light(p, lit='led_g'):
    """Signal tower: green / amber / red segments on a pole, one of them lit."""
    x, y, z = p
    cyl((x, y, z), (x, y, z + 0.35), 0.025, 'steel', seg=8)
    for k, m in enumerate(('led_g', 'led_a', 'led_r')):
        cyl((x, y, z + 0.35 + k * 0.12), (x, y, z + 0.46 + k * 0.12), 0.06, m if m == lit else 'white', seg=12)
    cyl((x, y, z + 0.71), (x, y, z + 0.75), 0.05, 'dark', seg=12)


def camera(p, look, fov=0.55, reach=None, cone=True, size=1.0, mount=True):
    """Analytics camera: housing with sun hood aimed at look, bracket, and an optional see-through field-of-view cone."""
    p, look = V(p), V(look)
    d = (look - p)
    L = d.length
    a = d.normalized()
    s = size
    lathe(p - a * 0.18 * s, [(0.0, 0), (0.09 * s, 0.01), (0.1 * s, 0.05), (0.1 * s, 0.42 * s), (0.07 * s, 0.44 * s), (0.0, 0.45 * s)], 'white', ax=a, seg=14)
    cyl(p + a * 0.27 * s, p + a * 0.29 * s, 0.065 * s, 'glass', seg=12)
    lathe(p - a * 0.2 * s, [(0.125 * s, 0.0), (0.125 * s, 0.5 * s)], 'white', ax=a, seg=14, a0=PI * 0.15, a1=PI * 0.85)
    if mount:
        cyl(p, p + V((0, 0, 0.25 * s)), 0.03 * s, 'dark', seg=8)
    if cone:
        R = (reach or L)
        rad = math.tan(fov / 2) * R
        lathe(p + a * 0.3 * s, [(0.06 * s, 0.0), (rad, R - 0.3 * s)], 'fov', ax=a, seg=20)


def conveyor(p0, p1, w=1.0, z=None, legs=2.4, mat='struct', belt='rubber', rollers=True, **kw):
    """Belt conveyor between two points (top of belt at their z), with side frames, rollers and legs."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    L = d.length
    if L < 1e-3:
        return
    ang = math.atan2(d.y, d.x)
    ux = V((math.cos(ang), math.sin(ang), 0))
    uy = V((-ux.y, ux.x, 0))
    emit_box_along(p0 - V((0, 0, 0.06)), p1 - V((0, 0, 0.06)), w, 0.06, belt, **kw)
    for sy in (-1, 1):
        o = uy * (w / 2 + 0.06) * sy
        emit_box_along(p0 + o - V((0, 0, 0.2)), p1 + o - V((0, 0, 0.2)), 0.08, 0.22, mat)
    if rollers:
        cyl(p0 - V((0, 0, 0.12)) - uy * w / 2, p0 - V((0, 0, 0.12)) + uy * w / 2, 0.12, 'steel', seg=12)
        cyl(p1 - V((0, 0, 0.12)) - uy * w / 2, p1 - V((0, 0, 0.12)) + uy * w / 2, 0.12, 'steel', seg=12)
    n = max(1, int(L / legs))
    for i in range(n + 1 if legs < 50 else 0):
        q = p0 + d * (i / n)
        if q.z < 0.3:
            continue
        for sy in (-1, 1):
            o = uy * (w / 2 + 0.06) * sy
            box((q.x + o.x, q.y + o.y, 0), (0.08, 0.08, q.z - 0.2), mat, bevel=0)


def emit_box_along(p0, p1, w, h, mat, **kw):
    """Rectangular bar from p0 to p1 (centre line at the top face), width w across, height h down."""
    from lib import g_sweep
    p0, p1 = V(p0), V(p1)
    c0, c1 = p0 - V((0, 0, h / 2)), p1 - V((0, 0, h / 2))
    emit(g_sweep([c0, c1], max(w, h) / 2, hw=(w / 2, h / 2), caps=True, uv_len=3.0), mat, **kw)


def person(x, y, vest='orange', rot=0.0):
    """A worker in overalls with a hi-vis vest and hard hat (about 1.75 m)."""
    with xf((x, y, 0), rot):
        for dy in (-0.11, 0.11):
            cyl((0, dy, 0), (0, dy, 0.85), 0.085, 'band', seg=8)
        lathe((0, 0, 0.82), [(0.17, 0), (0.2, 0.15), (0.21, 0.55), (0.12, 0.62)], vest, seg=10, cap0=True, cap1=True)
        for dy in (-0.25, 0.25):
            cyl((0, dy, 1.4), (0.05, dy * 1.05, 0.9), 0.055, vest, seg=8)
        emit(g_icosphere((0, 0, 1.58), 0.11, 1), 'paving')
        lathe((0, 0, 1.6), [(0.15, 0), (0.13, 0.06), (0.08, 0.13), (0.0, 0.15)], 'yellow', seg=12, cap0=True)


def forklift(at, rot, mat='yellow'):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (2.2, 1.1, 0.75), mat, bevel=0.1, segs=2)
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


def truck(at, rot, body='white', load='carton'):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.6), (11, 2.4, 0.4), 'dark', bevel=0.04)
        box((4.6, 0, 1.0), (2.0, 2.4, 2.4), body, bevel=0.2, segs=2)
        box((5.55, 0, 2.0), (0.1, 2.1, 0.9), 'glass', bevel=0)
        box((-1.0, 0, 1.0), (8.6, 2.5, 2.7), load, bevel=0.06)
        for dx in (-4.0, -2.8, 3.8):
            cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'dark', seg=12)


def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.5 * s), 1.8 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.6 * s), 1.15 * s, 1, 1.1), 'foliage' if alt else 'foliage2')


def ground(x0, y0, x1, y1, roads=(), trees=()):
    """One pad under the area, a few road stubs (x0, y0, x1, y1) and up to a handful of trees."""
    with ctx(unit='site', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.3), (x1 - x0, y1 - y0, 0.3), 0), 'paving')
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.32), (x1 - x0 + 16, y1 - y0 + 16, 0.3), 0), 'lawn')
        for (a, b, c, d) in roads:
            emit(g_box(((a + c) / 2, (b + d) / 2, 0), (abs(c - a), abs(d - b), 0.03), 0), 'asphalt')
    for i, t in enumerate(trees):
        tree(t, 0.9 + 0.2 * (i % 3) / 2, i % 2 == 1)


# ---------------------------------------------------------------- halls
def shed(x0, y0, x1, y1, h, unit, doors=(), dado=1.2, crane=False, windows=True, mat='wall', floor=True, skylights=True):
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
            with cover(n):
                box((c[0], c[1], 0), (s[0] + (0.3 if along_x else 0.1), s[1] + (0.1 if along_x else 0.3), dado), 'concrete2', bevel=0.02)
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
                for i in range(int(W / 12)):
                    box((x0 + 6 + i * 12, cy, ridge - 0.1), (3.0, 1.6, 0.5), 'alu', bevel=0.05)
                if skylights:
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


def room(x0, y0, x1, y1, h, unit, mat='wall', roof='roof'):
    """Small flat-roofed brick / panel building whose walls and roof open in cutaway."""
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0, y1 - y0, 0.08), 'floor', bevel=0)
        for (c, s, n) in (((cx, y0), (x1 - x0, 0.25), (0, -1, 0)), ((cx, y1), (x1 - x0, 0.25), (0, 1, 0)),
                          ((x0, cy), (0.25, y1 - y0), (-1, 0, 0)), ((x1, cy), (0.25, y1 - y0), (1, 0, 0))):
            with cover(n):
                box((c[0], c[1], 0), s + (h,), mat, bevel=0.03)
                if abs(n[1]) > 0.5:
                    box((c[0], c[1] + n[1] * 0.14, h * 0.45), (s[0] * 0.6, 0.04, 1.0), 'glass', bevel=0)
        with cover():
            box((cx, cy, h), (x1 - x0 + 0.5, y1 - y0 + 0.5, 0.3), roof, bevel=0.04)
            box((cx, cy, h + 0.3), (x1 - x0 + 0.5, y1 - y0 + 0.5, 0.35), 'band', bevel=0.02)


# ---------------------------------------------------------------- utilities
def boiler(at, a, unit, heat='boiler', length=7.0, r=1.6, stack_h=16.0):
    """Three-pass shell boiler on a skid along x, burner at -x, smoke box and chimney at +x."""
    x, y = at
    with ctx(asset=a, unit=unit):
        box((x, y, 0), (length + 2.4, r * 2 + 0.6, 0.35), 'concrete', bevel=0.04)
        for dx in (-length * 0.35, length * 0.35):
            box((x + dx, y, 0.35), (0.6, r * 1.6, 0.6), 'struct', bevel=0.02)
        with ctx(heat=heat):
            cyl((x - length / 2, y, 0.95 + r), (x + length / 2, y, 0.95 + r), r, 'alu', seg=32)
            for k in range(1, 6):
                xx = x - length / 2 + k * length / 6
                lathe((xx, y, 0.95 + r), [(r + 0.02, 0), (r + 0.02, 0.06)], 'steel', ax=(1, 0, 0), seg=32)
            lathe((x + length / 2, y, 0.95 + r), [(r, 0), (r * 0.98, 0.25), (0.0, 0.32)], 'steel', ax=(1, 0, 0), seg=32)
            lathe((x - length / 2, y, 0.95 + r), [(r, 0), (r * 0.98, -0.2), (0.0, -0.25)], 'steel', ax=(1, 0, 0), seg=32)
        # burner and fan
        box((x - length / 2 - 0.9, y, 0.35 + r * 0.6), (1.1, 1.0, 1.1), 'red', bevel=0.06)
        motor((x - length / 2 - 1.2, y - 0.9, 1.0), (0, 0, 1), 0.6, 0.22, 'blue')
        # steam valve, safety valves and feed pumps
        cyl((x + 1, y, 0.95 + 2 * r), (x + 1, y, 0.95 + 2 * r + 0.6), 0.14, 'steel', seg=12)
        for dx in (-1.2, -0.6):
            cyl((x + dx, y, 0.95 + 2 * r), (x + dx, y, 0.95 + 2 * r + 0.45), 0.08, 'red', seg=10)
        # smoke box and chimney
        box((x + length / 2 + 0.6, y, 0.35), (1.0, r * 1.8, r * 2.2), 'steel', bevel=0.04)
        cyl((x + length / 2 + 0.6, y, 0.35 + r * 2.2), (x + length / 2 + 0.6, y, stack_h), 0.45, 'alu', seg=20)
        lathe((x + length / 2 + 0.6, y, stack_h), [(0.47, 0), (0.5, 0.15)], 'dark', seg=20)
        for k in range(3):
            lathe((x + length / 2 + 0.6, y, 5 + k * 4), [(0.47, 0), (0.47, 0.1)], 'steel', seg=20)
        pump_h((x - 2, y - r - 1.4, 0), 0, 0.7)
        pump_h((x + 1, y - r - 1.4, 0), 0, 0.7)
        cabinet((x - length / 2 - 0.6, y + r + 0.8, 0), (1.6, 0.6, 2.0), face=(0, -1))


def vtank(x, y, r, h, mat='white', z0=0.0, legs=0.0, cone=0.0, roof=0.3, ladder=True, **kw):
    """Vertical tank or vessel: optional legs and bottom cone, dished roof."""
    zb = z0 + legs
    prof = []
    if cone > 0:
        prof += [(0.12, zb), (r, zb + cone)]
    else:
        prof += [(0.0, zb), (r, zb)]
    prof += [(r, zb + cone + h), (r * 0.7, zb + cone + h + roof * 0.7), (0.0, zb + cone + h + roof)]
    lathe((x, y, 0), prof, mat, seg=28, **kw)
    if legs > 0:
        for k in range(4):
            th = k * PI / 2 + PI / 4
            box((x + r * 0.85 * math.cos(th), y + r * 0.85 * math.sin(th), z0), (0.2, 0.2, legs + cone * 0.5), 'struct', bevel=0.01)
    else:
        lathe((x, y, 0), [(r + 0.25, z0), (r + 0.25, z0 + 0.25), (0.0, z0 + 0.25)], 'concrete', seg=28)
    if ladder and h > 3:
        lx = x - r - 0.25
        for sy in (-0.22, 0.22):
            cyl((lx, y + sy, zb), (lx, y + sy, zb + cone + h + 0.6), 0.025, 'yellow', seg=6)


def chiller(at, a, unit, s=1.0, heat_e='evap', heat_c='cond'):
    at = p3(at)
    with ctx(asset=a, unit=unit), xf(at, 0, s):
        box((2.5, 0, 0), (5.4, 2.0, 0.2), 'dark', bevel=0.02)
        for xx in (0.4, 4.6):
            box((xx, 0, 0.2), (0.3, 1.9, 0.5), 'struct', bevel=0.01)
        with ctx(heat=heat_e):
            cyl((0, -0.5, 0.75), (5, -0.5, 0.75), 0.5, 'insul', seg=24)
            lathe((0, -0.5, 0.75), [(0.5, 0), (0.42, -0.18), (0.0, -0.24)], 'insul', ax=(1, 0, 0), seg=24)
            lathe((5, -0.5, 0.75), [(0.5, 0), (0.42, 0.18), (0.0, 0.24)], 'insul', ax=(1, 0, 0), seg=24)
        with ctx(heat=heat_c):
            cyl((0, 0.55, 0.8), (5, 0.55, 0.8), 0.52, 'chiller', seg=24)
            lathe((0, 0.55, 0.8), [(0.55, -0.02), (0.55, -0.2), (0.0, -0.22)], 'chiller', ax=(1, 0, 0), seg=24)
            lathe((5, 0.55, 0.8), [(0.55, 0.02), (0.55, 0.2), (0.0, 0.22)], 'chiller', ax=(1, 0, 0), seg=24)
        for x in (1.3, 3.3):
            lathe((x - 0.8, 0.05, 1.85), [(0.0, 0), (0.32, 0.02), (0.34, 0.3), (0.34, 1.0), (0.28, 1.4), (0.0, 1.45)], 'chiller', ax=(1, 0, 0), seg=18)
            box((x, 0.05, 1.3), (1.3, 0.5, 0.25), 'dark', bevel=0.02)
        lathe((4.4, -0.1, 1.3), [(0.0, 0), (0.28, 0.05), (0.28, 1.1), (0.0, 1.2)], 'chiller', seg=16)
        box((5.3, -0.75, 0.2), (0.6, 0.5, 1.9), 'machine', bevel=0.03)
        box((5.3, -1.01, 1.2), (0.4, 0.02, 0.35), 'screen', bevel=0)
        for (yy, zz) in ((-0.5, 0.75), (0.55, 0.8)):
            cyl((-0.25, yy, zz), (-0.8, yy, zz), 0.18, 'pipe_w', seg=12)


def ct_cells(at, cells, a=None, unit='util', heat='ct', spin_name='CT'):
    x0, y0 = at
    with ctx(unit=unit, asset=a, heat=heat):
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
            with ctx(spin='y:2.4', origin=(x, y0, 5.4), name=f'{spin_name}.fan{i}', heat=None):
                cyl((x, y0, 5.25), (x, y0, 5.6), 0.22, 'dark', seg=12)
                for b in range(6):
                    th = b * PI / 3
                    box((x + math.cos(th) * 0.85, y0 + math.sin(th) * 0.85, 5.4), (1.3, 0.26, 0.04), 'dark', bevel=0, rotz=th)
            cyl((x, y0, 4.8), (x, y0, 5.25), 0.12, 'steel', seg=8)
            motor((x + 1.0, y0 + 2.0, 4.85), (0, 0, 1), 0.5, 0.22, 'blue')
        beam((x0 - 2.6, y0 - 2.9, 0), (x0 - 2.6 + 4.6, y0 - 2.9, 4.8), 0.1, 'struct')


def compressor(at, a, unit, heat='comp', s=1.0):
    at = p3(at)
    with ctx(asset=a, unit=unit, heat=heat), xf(at, 0, s):
        box((0, 0, 0), (2.8, 1.7, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), (2.6, 1.5, 1.85), 'machine', bevel=0.05)
        box((0, 0, 1.95), (2.64, 1.54, 0.08), 'teal', bevel=0.01)
        box((-0.4, -0.76, 0.35), (1.2, 0.02, 1.0), 'dark', bevel=0)
        for k in range(8):
            box((-0.9 + k * 0.14, -0.77, 0.4), (0.06, 0.02, 0.9), 'steel', bevel=0)
        box((0.7, -0.76, 1.1), (0.4, 0.02, 0.3), 'screen', bevel=0)
        lathe((0.6, 0, 2.03), [(0.5, 0), (0.5, 0.2), (0.0, 0.22)], 'dark', seg=16)
        pipe([(1.3, 0.3, 1.5), (2.2, 0.3, 1.5), (2.2, 0.3, 0.6)], 0.07, 'pipe_a', seg=8, bend=0.2)
    with ctx(asset=a, unit=unit):
        vtank(at[0] + 3.4 * s, at[1], 0.6 * s, 2.4 * s, 'alu', legs=0.3, ladder=False)


def transformer(at, a, unit, s=1.0, rot=0.0, heat='xfmr'):
    at = p3(at)
    with ctx(asset=a, unit=unit, heat=heat), xf(at, rot, s):
        box((0, 0, 0), (3.2, 2.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.3, 1.4, 2.1), 'xfmr', bevel=0.06)
        for k in range(7):
            x = -1.05 + k * 0.35
            for y in (-1.0, 1.0):
                box((x, y, 0.5), (0.05, 0.5, 1.7), 'xfmr', bevel=0.0)
        cyl((-1.0, 0.45, 2.75), (0.6, 0.45, 2.75), 0.3, 'xfmr', seg=16)
        for x in (-0.6, 0.0, 0.6):
            lathe((x, -0.35, 2.4), [(0.09, 0)] + [(0.15 if k % 2 else 0.1, 0.1 + k * 0.1) for k in range(9)] + [(0.05, 1.05)], 'porcelain', seg=10)


def switchgear(at, a, unit, n=4, rot=0.0):
    at = p3(at)
    with ctx(asset=a, unit=unit), xf(at, rot):
        box((0, 0, 0), (n * 0.9 + 0.4, 1.6, 0.15), 'concrete', bevel=0.02)
        for k in range(n):
            x = -(n - 1) * 0.45 + k * 0.9
            box((x, 0, 0.15), (0.86, 1.0, 2.2), 'panel', bevel=0.02)
            box((x, -0.51, 1.3), (0.5, 0.02, 0.6), 'dark', bevel=0)
            box((x + 0.2, -0.51, 1.75), (0.12, 0.02, 0.1), 'led_g', bevel=0)
        box((0, 0, 2.35), (n * 0.9 + 0.1, 1.1, 0.08), 'dark', bevel=0)


def dg_set(at, a, unit, rot=0.0):
    at = p3(at)
    with ctx(asset=a, unit=unit), xf(at, rot):
        box((0, 0, 0), (7.2, 2.6, 0.3), 'concrete', bevel=0.03)
        box((0, 0, 0.3), (6.6, 2.2, 2.6), 'green', bevel=0.08)
        for k in range(6):
            box((-2.6 + k * 0.5, -1.11, 1.0), (0.3, 0.02, 1.4), 'dark', bevel=0)
        box((2.6, -1.11, 1.0), (0.6, 0.02, 0.4), 'screen', bevel=0)
        cyl((-2.5, 0.5, 2.9), (-2.5, 0.5, 4.6), 0.18, 'steel', seg=12)
        lathe((-2.5, 0.5, 4.6), [(0.19, 0), (0.24, 0.2)], 'dark', seg=12)


def psa(at, a, unit, heat=None):
    """PSA nitrogen generator: twin adsorber towers, receiver, skid and panel."""
    x, y = at
    with ctx(asset=a, unit=unit, heat=heat):
        box((x + 0.8, y, 0), (5.2, 2.6, 0.2), 'dark', bevel=0.02)
        for dx in (-0.6, 0.6):
            vtank(x + dx, y, 0.45, 3.2, 'blue', z0=0.2, legs=0.3, ladder=False)
        vtank(x + 2.4, y, 0.8, 3.6, 'white', z0=0.2, legs=0.3, ladder=False)
        pipe([(x - 0.6, y, 4.2), (x - 0.6, y - 0.9, 4.2), (x + 0.6, y - 0.9, 4.2), (x + 0.6, y, 4.2)], 0.06, 'pipe_n', seg=8, bend=0.2)
        pipe([(x + 0.6, y - 0.9, 4.2), (x + 2.4, y - 0.9, 4.2), (x + 2.4, y - 0.9, 3.0), (x + 2.4, y - 0.8, 3.0)], 0.06, 'pipe_n', seg=8, bend=0.2)
        cabinet((x - 1.6, y, 0.2), (0.8, 0.6, 1.8), face=(-1, 0))


def solar_roof(x0, y0, x1, y1, z, a, unit, rows=6):
    """PV rows on a roof (fixed tilt facing south)."""
    with ctx(asset=a, unit=unit):
        d = (y1 - y0) / rows
        for r in range(rows):
            yc = y0 + d * (r + 0.5)
            emit(([V((x0, yc - d * 0.32, z + 0.3)), V((x1, yc - d * 0.32, z + 0.3)), V((x1, yc + d * 0.32, z + 0.3 + d * 0.3)), V((x0, yc + d * 0.32, z + 0.3 + d * 0.3))],
                  [(0, 1, 2, 3)], None), 'pv')
            for k in range(int((x1 - x0) / 3) + 1):
                xx = x0 + k * 3
                box((xx, yc + d * 0.3, z), (0.08, 0.08, 0.3 + d * 0.3), 'steel', bevel=0)


# ---------------------------------------------------------------- export, pack and previews
def _setup_render(args):
    import render
    render._setup(int(args[args.index('--samples') + 1]) if '--samples' in args else 16)
    sc = bpy.context.scene
    w, h = (args[args.index('--res') + 1].split('x') if '--res' in args else ('640', '400'))
    sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 2
    return render


def previews(objs, outdir, args, views, prefix):
    render = _setup_render(args)
    sc = bpy.context.scene
    os.makedirs(outdir, exist_ok=True)
    only = args[args.index('--views') + 1].split(',') if '--views' in args else list(views)
    for name in only:
        if name not in views:
            continue
        eye, tgt, lens = views[name][:3]
        cuts = views[name][3] if len(views[name]) > 3 else (False, True)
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
            sc.render.filepath = os.path.join(outdir, f'{prefix}-{name}{"-cut" if cut else ""}.png')
            bpy.ops.render.render(write_still=True)
            print('rendered', sc.render.filepath)


def run(areas, default_prefix):
    """areas: {name: (build_fn, out_basename, views)}. Args: --outdir DIR, --only a,b, --pack, --renders DIR,
    --views v1,v2, --samples N, --res WxH, --no-export."""
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    outdir = args[args.index('--outdir') + 1] if '--outdir' in args else '.'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    only = args[args.index('--only') + 1].split(',') if '--only' in args else list(areas)
    for name in only:
        build_fn, outname, views = areas[name]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        lib.BUCKETS.clear()
        lib.MATS.clear()
        col = bpy.data.collections.new('Plant')
        bpy.context.scene.collection.children.link(col)
        mats()
        build_fn()
        objs = build_objects(col)
        nf = sum(len(o.data.polygons) for o in objs)
        print(f'[{name}] objects {len(objs)}, faces {nf}')
        if '--no-export' not in args:
            out = os.path.abspath(os.path.join(outdir, outname))
            os.makedirs(os.path.dirname(out), exist_ok=True)
            bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_extras=True, export_yup=True,
                                      export_apply=False, export_texcoords=True, export_normals=True, export_materials='EXPORT',
                                      export_cameras=False, export_lights=False, export_animations=False)
            if '--pack' in args:
                import shutil
                import subprocess
                raw = out + '.raw.glb'
                shutil.move(out, raw)
                subprocess.run(['npx', '--yes', 'gltfpack@0.25.0', '-i', raw, '-o', out, '-cc', '-kn', '-ke', '-km'], check=True)
                os.remove(raw)
            print('wrote', out, os.path.getsize(out) // 1024, 'KB')
        if renders:
            previews(objs, renders, args, views, f'{default_prefix}-{name}')
