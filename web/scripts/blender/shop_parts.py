"""Shop-floor parts for the factory twins (auto, oee, cmms, automobile, conveyor), built on lib.py.

Each part is drawn at the origin in its own frame (x along the machine, y across, z up); place it with
`with xf(at, rot):`. Asset and unit come from the caller's ctx(). Enclosed machines use enclosure(): each wall is a
cutaway cover with an outward normal, so the side facing the camera opens and the machine inside shows.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_lathe, g_sweep, g_icosphere, g_poly, build_objects)

PI = math.pi


def mats():
    material('machine', '#dfe2e5', 0.15, 0.45)       # machine enamel, light grey
    material('machine2', '#c3c8ce', 0.2, 0.45)
    material('blue', '#2f5d8a', 0.25, 0.42)          # accent, motors
    material('teal', '#2f6f6a', 0.25, 0.42)
    material('navy', '#26374b', 0.25, 0.45)
    material('green', '#3f7a58', 0.2, 0.5)
    material('steel', '#8f979f', 0.6, 0.42)
    material('stainless', '#b8bec4', 0.85, 0.3)
    material('chrome', '#d3d8dd', 1.0, 0.18)
    material('struct', '#56616c', 0.35, 0.55)
    material('dark', '#33383f', 0.3, 0.6)
    material('rubber', '#24272b', 0.0, 0.8)
    material('belt', '#2b2e33', 0.0, 0.75)
    material('gearbox', '#59636d', 0.4, 0.5)
    material('heater', '#8c5c45', 0.5, 0.5)
    material('copper', '#b8734a', 0.9, 0.35)
    material('brass', '#b58b3c', 1.0, 0.35)
    material('glass', '#30455a', 0.4, 0.1)
    material('screen', '#1d3550', 0.2, 0.2, emit=('#2a5a8a', 0.6))
    material('lens', '#1a2633', 0.3, 0.1, emit=('#3d7fd0', 0.8))
    material('led_g', '#3a9a5c', 0.0, 0.3, emit=('#3a9a5c', 0.35))
    material('led_a', '#c98d1c', 0.0, 0.3)
    material('led_r', '#a33a35', 0.0, 0.3)
    material('glow', '#e07a32', 0.0, 0.5, emit=('#ff7a2a', 2.0))
    material('hot', '#c55a32', 0.3, 0.5, emit=('#d9551f', 0.6))
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('orange', '#d0702c', 0.2, 0.45)
    material('robot', '#e09a1f', 0.25, 0.4)
    material('white', '#ebebe7', 0.05, 0.55)
    material('red', '#a9473d', 0.1, 0.6)
    material('wall', '#dde1e4', 0.2, 0.55)
    material('band', '#3d5a78', 0.3, 0.45)
    material('roof', '#909ca8', 0.5, 0.45)
    material('floor', '#b8bdb7', 0.0, 0.75)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('marking', '#e8e6df', 0.0, 0.7)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('wood', '#a67c52', 0.0, 0.8)
    material('carton', '#c4a072', 0.0, 0.85)
    material('film', '#d9c48a', 0.1, 0.35)
    material('alu', '#c3c8cd', 0.7, 0.35)
    material('insul', '#2a2d31', 0.0, 0.7)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('pipe_w', '#4f7f9a', 0.2, 0.5)          # water lines
    material('pipe_a', '#5f8b73', 0.2, 0.5)          # compressed air lines
    material('pipe_o', '#8a6a4a', 0.2, 0.5)          # thermic oil lines
    material('ct', '#a8b3ac', 0.1, 0.6)
    material('water', '#3f7e9d', 0.1, 0.08)
    material('oil', '#4a3a24', 0.2, 0.15)
    material('pet', '#cddde6', 0.1, 0.15)            # PET bottles
    material('pet_full', '#9dbb86', 0.1, 0.2)
    material('cap', '#b6403b', 0.1, 0.4)
    material('label', '#3f62a8', 0.0, 0.5)
    material('granule', '#e6e2d6', 0.0, 0.8)
    material('ore', '#6d4c3c', 0.0, 0.95)
    material('coal', '#2e2f33', 0.0, 0.9)
    material('sinter', '#5e4b44', 0.2, 0.85)
    material('pvc', '#6f757d', 0.05, 0.35)
    material('hdpe', '#2a2c30', 0.05, 0.4)
    material('car_red', '#9c2a2e', 0.5, 0.25)
    material('car_blue', '#27477a', 0.5, 0.25)
    material('car_white', '#e4e6e8', 0.3, 0.25)
    material('car_grey', '#6c7279', 0.6, 0.25)
    material('car_black', '#25272b', 0.5, 0.25)
    material('biw', '#b9bec4', 0.7, 0.4)             # bare body in white
    material('primer', '#a7a49b', 0.1, 0.5)
    material('tyre', '#1e2023', 0.0, 0.85)


# ---------------------------------------------------------------- small helpers
def cover(n=None):
    """A cutaway cover panel: hides in cutaway (with n: only while it faces the camera)."""
    return ctx(cut='cover', panel=new_panel(), n=n)


def quad2(p, mat, **kw):
    emit(([V(q) for q in p], [tuple(range(len(p))), tuple(reversed(range(len(p))))], None), mat, **kw)


def obox(p0, p1, w, h, mat, **kw):
    """Box member from p0 to p1 (centre line), w across, h up."""
    emit(g_sweep([p0, p1], max(w, h) / 2, hw=(w / 2, h / 2), caps=True), mat, **kw)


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
    for k in range(5):
        t = 0.18 + k * 0.13
        lathe(p0, [(r * 1.06, ln * t), (r * 1.06, ln * t + ln * 0.03)], mat, ax=a, seg=20)
    cyl(p0 - a * 0.15 * ln, p0, r * 0.18, 'steel', seg=10)
    if abs(a.z) < 0.5:
        box(tuple(p0 + a * ln * 0.5 + V((0, 0, r * 0.85))), (r * 0.7, r * 0.6, r * 0.45), mat, bevel=0.03)
        if feet:
            box(tuple(p0 + a * ln * 0.5 - V((0, 0, r))), (ln * 0.7, r * 1.6, 0.06), 'dark', bevel=0.01)


def pump(rot=0.0, s=1.0, mat='blue'):
    """End-suction pump with motor on a skid, along +x, at the origin."""
    with xf((0, 0, 0), rot, s):
        box((0.55, 0, 0), (2.0, 0.7, 0.16), 'dark', bevel=0.03)
        lathe((-0.15, 0, 0.48), [(0.18, -0.2), (0.3, -0.16), (0.32, 0.05), (0.26, 0.2)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
        cyl((-0.15, 0, 0.48), (-0.62, 0, 0.48), 0.1, 'steel', seg=10)
        cyl((-0.15, 0, 0.74), (-0.15, 0, 1.05), 0.09, 'steel', seg=10)
        cyl((0.17, 0, 0.48), (0.42, 0, 0.48), 0.1, 'yellow', seg=10)
        motor((0.45, 0, 0.48), (1, 0, 0), 0.95, 0.27, mat)


def stack_light(at, h=0.7):
    """Machine stack light on a short pole: green, amber, red lenses."""
    x, y, z = at
    cyl((x, y, z), (x, y, z + h * 0.45), 0.03, 'steel', seg=8)
    zz = z + h * 0.45
    for m in ('led_g', 'led_a', 'led_r'):
        cyl((x, y, zz), (x, y, zz + h * 0.15), 0.055, m, seg=12)
        zz += h * 0.16
    cyl((x, y, zz), (x, y, zz + 0.03), 0.05, 'dark', seg=12)


def cabinet(c, s=(0.8, 0.5, 2.0), mat='machine', rot=0.0, screen=True):
    """Electrical panel: body, plinth, door split and handles, HMI screen on the front (-y)."""
    with xf(c, rot):
        w, d, h = s
        box((0, 0, 0), (w, d, 0.1), 'dark', bevel=0.01)
        box((0, 0, 0.1), (w, d, h - 0.1), mat, bevel=0.025)
        if w > 0.7:
            box((0, -d / 2 - 0.004, 0.15), (0.01, 0.01, h - 0.25), 'dark', bevel=0)
        for sx in ((-1, 1) if w > 0.7 else (1,)):
            box((sx * w * 0.12, -d / 2 - 0.02, h * 0.5), (0.03, 0.03, 0.18), 'dark', bevel=0)
        if screen:
            box((-w * 0.22, -d / 2 - 0.01, h * 0.62), (min(0.4, w * 0.35), 0.02, 0.28), 'screen', bevel=0)


def enclosure(c, s, mat='machine', roof=True, base_mat='dark', glass=None, band=None):
    """Machine guard / housing open in cutaway: four wall panels (covers with outward normals) and a roof cover.
    glass: (side, w, h, z) window on side 's'|'n'|'e'|'w'. band: accent strip material along the top."""
    x, y, z = c
    w, d, h = s
    box((x, y, z), (w + 0.06, d + 0.06, 0.12), base_mat, bevel=0.02)
    t = 0.06
    walls = {'s': ((x, y - d / 2 + t / 2), (w, t), (0, -1, 0)), 'n': ((x, y + d / 2 - t / 2), (w, t), (0, 1, 0)),
             'w': ((x - w / 2 + t / 2, y), (t, d), (-1, 0, 0)), 'e': ((x + w / 2 - t / 2, y), (t, d), (1, 0, 0))}
    for side, (cc, ss, n) in walls.items():
        with cover(n):
            box((cc[0], cc[1], z + 0.12), (ss[0], ss[1], h - 0.12), mat, bevel=0.02)
            if band:
                box((cc[0] + n[0] * 0.012, cc[1] + n[1] * 0.012, z + h - 0.22), (ss[0] + (0.01 if n[0] else 0), ss[1] + (0.01 if n[1] else 0), 0.12), band, bevel=0)
            if glass and glass[0] == side:
                gw, gh, gz = glass[1], glass[2], glass[3]
                if n[1]:
                    box((cc[0], cc[1] + n[1] * 0.035, z + gz), (gw, 0.02, gh), 'glass', bevel=0)
                else:
                    box((cc[0] + n[0] * 0.035, cc[1], z + gz), (0.02, gw, gh), 'glass', bevel=0)
    if roof:
        with cover():
            box((x, y, z + h), (w, d, 0.05), mat, bevel=0.01)


# ---------------------------------------------------------------- buildings
def pad(x0, y0, x1, y1, mat='concrete'):
    """The one ground pad under the plant (unit 'site', left out of the overview framing)."""
    with ctx(unit='site', asset=None, cut=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.25), (x1 - x0, y1 - y0, 0.25), 0), mat)


def shed(x0, y0, x1, y1, h, unit, doors=(), dado=1.2, crane=False, windows=True, mat='wall', floor=True, cols=True):
    """Portal-frame building, cut open in cutaway: wall cladding hides while it faces the camera, the roof hides,
    the concrete dado stays. doors: (side 's'|'n'|'e'|'w', pos, w, h)."""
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
                k = int(ln / 1.5)
                for i in range(1, k):
                    t = -ln / 2 + i * ln / k
                    if along_x:
                        box((c[0] + t, c[1] + n[1] * 0.15, dado), (0.06, 0.05, h - dado - 0.6), mat, bevel=0)
                    else:
                        box((c[0] + n[0] * 0.15, c[1] + t, dado), (0.05, 0.06, h - dado - 0.6), mat, bevel=0)
                if along_x:
                    box((c[0], c[1] + n[1] * 0.16, h - 0.6), (s[0] + 0.3, 0.08, 0.6), 'band', bevel=0)
                    if windows and ln > 6:
                        box((c[0], c[1] + n[1] * 0.17, h * 0.55), (ln - 3, 0.05, 1.3), 'glass', bevel=0)
                else:
                    box((c[0] + n[0] * 0.16, c[1], h - 0.6), (0.08, s[1] + 0.3, 0.6), 'band', bevel=0)
                    if windows and ln > 6:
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
        if cols:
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
            # crane runway girders stay in cutaway; the bridge is parked at one end
            for side in (-1, 1):
                if long_x:
                    box((cx, cy + side * (D / 2 - 0.9), h - 2.2), (W - 0.6, 0.4, 0.6), 'struct', bevel=0.02)
                else:
                    box((cx + side * (W / 2 - 0.9), cy, h - 2.2), (0.4, D - 0.6, 0.6), 'struct', bevel=0.02)
            if long_x:
                box((x0 + 3, cy, h - 1.6), (1.2, D - 1.6, 0.8), 'yellow', bevel=0.05)
                box((x0 + 3, cy - 1.5, h - 2.25), (1.4, 1.6, 0.65), 'yellow', bevel=0.05)
                cyl((x0 + 3, cy - 1.5, h - 2.25), (x0 + 3, cy - 1.5, h - 4.6), 0.03, 'dark', seg=6)
                box((x0 + 3, cy - 1.5, h - 4.9), (0.35, 0.2, 0.3), 'yellow', bevel=0.03)
            else:
                box((cx, y0 + 3, h - 1.6), (W - 1.6, 1.2, 0.8), 'yellow', bevel=0.05)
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


def aisle(x0, y0, x1, y1, w=0.1):
    """Yellow floor marking rectangle."""
    for (a, b) in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.06), (abs(b[0] - a[0]) + w, abs(b[1] - a[1]) + w, 0.01), 'yellow', bevel=0)


def tree(at, s=1.0):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.5 * s), 1.8 * s, 1, 1.15), 'foliage')


# ---------------------------------------------------------------- material handling
def conveyor(p0, p1, w=0.6, mat='belt', frame='machine2', legs=True, flow='product', guide=False, rollers=False):
    """Belt (or roller) conveyor from p0 to p1 (belt top centre line): side channels, end drums, legs, drive."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    L = d.length
    t = d / L
    side = V((-t.y, t.x, 0)).normalized() if abs(t.z) < 0.99 else V((0, 1, 0))
    top0, top1 = p0 - V((0, 0, 0.03)), p1 - V((0, 0, 0.03))
    if rollers:
        n = max(2, int(L / 0.25))
        for i in range(n + 1):
            c = p0 + d * (i / n) - V((0, 0, 0.06))
            cyl(c - side * w / 2, c + side * w / 2, 0.05, 'steel', seg=8)
    else:
        emit(g_sweep([top0, top1], w / 2, hw=(w / 2, 0.03), caps=True), mat, flow=flow)
    for s in (-1, 1):
        o = side * s * (w / 2 + 0.05)
        obox(p0 + o - V((0, 0, 0.1)), p1 + o - V((0, 0, 0.1)), 0.06, 0.2, frame)
        if guide:
            obox(p0 + o * 1.05 + V((0, 0, 0.12)), p1 + o * 1.05 + V((0, 0, 0.12)), 0.03, 0.05, 'stainless')
    for p in (p0, p1):
        cyl(p - side * w / 2 - V((0, 0, 0.1)), p + side * w / 2 - V((0, 0, 0.1)), 0.08, 'steel', seg=12)
    if legs:
        n = max(1, int(L / 2.5))
        for i in range(n + 1):
            c = p0 + d * (i / n)
            if c.z < 0.5:
                continue
            for s in (-1, 1):
                q = c + side * s * (w / 2 + 0.03)
                box((q.x, q.y, 0), (0.06, 0.06, c.z - 0.2), frame, bevel=0)
    # drive at the head end
    hd = p1 - V((0, 0, 0.32)) + side * (w / 2 + 0.25)
    motor(hd, side, 0.35, 0.11, 'blue', feet=False)


def camera(at, look, mat='dark', arm=True):
    """Industrial camera: housing, lens with lit ring, mount to the structure above or beside."""
    at, look = V(at), V(look)
    d = (look - at).normalized()
    lathe(at - d * 0.18, [(0.0, 0), (0.07, 0.0), (0.07, 0.2), (0.0, 0.2)], mat, ax=d, seg=12, cap0=True, cap1=True)
    box(tuple(at - d * 0.32 - V((0, 0, 0.05))), (0.14, 0.14, 0.11), mat, bevel=0.015)
    lathe(at + d * 0.02, [(0.08, 0), (0.08, 0.03), (0.05, 0.03)], 'lens', ax=d, seg=12, cap1=True)
    if arm:
        cyl(tuple(at - d * 0.3), tuple(at - d * 0.3 + V((0, 0, 0.35))), 0.02, 'steel', seg=6)


def arch(x, y, w, h, along='x', mat='struct'):
    """Inspection gantry over a conveyor: two posts and a top beam."""
    if along == 'x':
        for s in (-1, 1):
            box((x, y + s * w / 2, 0), (0.1, 0.1, h), mat, bevel=0.01)
        obox((x, y - w / 2 - 0.05, h), (x, y + w / 2 + 0.05, h), 0.1, 0.1, mat)
    else:
        for s in (-1, 1):
            box((x + s * w / 2, y, 0), (0.1, 0.1, h), mat, bevel=0.01)
        obox((x - w / 2 - 0.05, y, h), (x + w / 2 + 0.05, y, h), 0.1, 0.1, mat)


def fence(pts, h=2.0, mat='yellow'):
    """Safety fence along a polyline: posts and three rails (mesh read as rails)."""
    for (a, b) in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(L / 1.4))
        for i in range(n + 1):
            x = a[0] + (b[0] - a[0]) * i / n
            y = a[1] + (b[1] - a[1]) * i / n
            box((x, y, 0), (0.06, 0.06, h), mat, bevel=0)
        for z in (0.15, h * 0.55, h - 0.03):
            obox((a[0], a[1], z), (b[0], b[1], z), 0.03, 0.04, mat)
        for k in range(int(L / 0.12)):
            t = (k + 0.5) / int(L / 0.12)
            x = a[0] + (b[0] - a[0]) * t
            y = a[1] + (b[1] - a[1]) * t
            box((x, y, 0.15), (0.012, 0.012, h - 0.2), 'dark', bevel=0)


def pallet(at, rot=0.0, load=0, mat='carton'):
    with xf(at, rot):
        for x in (-0.5, 0, 0.5):
            box((x, 0, 0), (0.1, 1.0, 0.1), 'wood', bevel=0)
        for y in (-0.45, 0, 0.45):
            box((0, y, 0.1), (1.2, 0.1, 0.03), 'wood', bevel=0)
        box((0, 0, 0.13), (1.2, 1.0, 0.02), 'wood', bevel=0)
        for k in range(load):
            box((0, 0, 0.15 + k * 0.32), (1.16, 0.96, 0.3), mat, bevel=0.01)


# ---------------------------------------------------------------- machine tools
def vmc(w=2.8, d=2.2, h=2.6, accent='blue', kind='vmc', heat=None):
    """CNC machining centre facing -y: enclosure with sliding door and window, control pendant, chip conveyor,
    inside the column, spindle head, table and part (kind 'vmc' | 'hmc' | 'lathe' | 'hob')."""
    enclosure((0, 0, 0), (w, d, h), 'machine', glass=('s', w * 0.45, h * 0.35, h * 0.42), band=accent)
    # door rails and handle on the front
    with cover((0, -1, 0)):
        box((0, -d / 2 - 0.03, h * 0.88), (w * 0.9, 0.04, 0.06), 'steel', bevel=0)
        box((w * 0.08, -d / 2 - 0.05, h * 0.45), (0.04, 0.04, 0.5), 'dark', bevel=0)
    # pendant
    box((w / 2 + 0.08, -d / 2 + 0.25, h * 0.35), (0.12, 0.5, 0.9), 'navy', bevel=0.02)
    box((w / 2 + 0.15, -d / 2 + 0.25, h * 0.55), (0.02, 0.38, 0.3), 'screen', bevel=0)
    # chip conveyor at the back, coolant tank
    obox((-w * 0.2, d / 2 - 0.1, 0.35), (-w * 0.2, d / 2 + 0.9, 1.2), 0.5, 0.35, 'machine2')
    box((-w * 0.2, d / 2 + 1.0, 0), (0.6, 0.6, 0.6), 'struct', bevel=0.02)
    box((w * 0.2, d / 2 + 0.3, 0), (0.8, 0.5, 0.55), 'machine2', bevel=0.02)
    stack_light((w / 2 - 0.15, d / 2 - 0.15, h + 0.05), 0.6)
    # inside
    if kind == 'lathe':
        box((0, 0.2, 0.12), (w * 0.85, d * 0.5, 0.75), 'machine2', bevel=0.03)        # slant bed
        lathe((-w * 0.3, 0.15, 1.2), [(0.3, 0), (0.3, 0.5), (0.18, 0.55)], 'gearbox', ax=(1, 0, 0), seg=16, cap0=True, cap1=True, heat=heat)
        with ctx(spin='x:6', origin=(-w * 0.3 + 0.6, 0.15, 1.2), name=f'{_nm()}.chuck'):
            lathe((-w * 0.3 + 0.5, 0.15, 1.2), [(0.24, 0), (0.24, 0.16), (0.0, 0.16)], 'steel', ax=(1, 0, 0), seg=16, cap0=True, cap1=True)
            for k in range(3):
                th = k * 2 * PI / 3
                box((-w * 0.3 + 0.7, 0.15 + math.cos(th) * 0.14, 1.2 + math.sin(th) * 0.14 - 0.04), (0.08, 0.07, 0.08), 'dark', bevel=0)
            cyl((-w * 0.3 + 0.66, 0.15, 1.2), (w * 0.05, 0.15, 1.2), 0.06, 'chrome', seg=10)
        box((w * 0.12, 0.3, 0.87), (0.5, 0.5, 0.5), 'machine2', bevel=0.03)
        lathe((w * 0.12, 0.05, 1.2), [(0.0, 0), (0.22, 0.0), (0.22, 0.12), (0.0, 0.12)], 'steel', ax=(0, -1, 0), seg=8, cap0=True, cap1=True)
        box((w * 0.35, 0.15, 0.87), (0.35, 0.35, 0.5), 'machine2', bevel=0.02)      # tailstock
    elif kind == 'hob':
        box((0, 0.3, 0.12), (w * 0.8, d * 0.6, 0.6), 'machine2', bevel=0.03)
        box((-w * 0.22, 0.45, 0.72), (0.7, 0.7, h - 0.9), 'machine2', bevel=0.03)    # column
        box((-w * 0.02, 0.05, 1.3), (0.55, 0.45, 0.45), 'gearbox', bevel=0.02, heat=heat)     # hob head
        cyl((0.02, -0.18, 1.52), (0.02, 0.28, 1.52), 0.09, 'steel', seg=12)
        with ctx(spin='y:0.6', origin=(w * 0.2, 0.0, 0.9), name=f'{_nm()}.table'):
            lathe((w * 0.2, 0.0, 0.72), [(0.32, 0), (0.32, 0.12), (0.0, 0.12)], 'steel', seg=20, cap0=True, cap1=True)
            sprocket((w * 0.2, 0.0, 0.84), 0.28, 0.06, 18)
        box((w * 0.2, 0.0, 0.72), (0.08, 0.08, 1.0), 'chrome', bevel=0)
        box((w * 0.32, 0.45, 0.72), (0.4, 0.4, h - 1.2), 'machine2', bevel=0.02)  # tailstock column
    else:
        box((0, 0.3, 0.12), (w * 0.85, d * 0.55, 0.55), 'machine2', bevel=0.03)      # base
        box((0, -0.05, 0.67), (w * 0.62, d * 0.35, 0.16), 'steel', bevel=0.02)      # table
        for k in range(4):
            box((-w * 0.25 + k * w * 0.17, -0.05 - d * 0.175 - 0.002, 0.7), (0.03, 0.005, 0.1), 'dark', bevel=0)
        box((0, -0.05, 0.83), (w * 0.22, d * 0.18, 0.22), 'alu', bevel=0.02)        # part in the fixture
        box((0, d * 0.32, 0.67), (w * 0.4, d * 0.22, h - 0.85), 'machine2', bevel=0.03)  # column
        box((0, d * 0.12, h - 1.05), (0.42, 0.5, 0.55), 'gearbox', bevel=0.03, heat=heat)        # spindle head
        if kind == 'hmc':
            lathe((0, d * 0.12, h - 1.05), [(0.12, 0), (0.1, -0.35)], 'steel', ax=(0, -1, 0), seg=12, cap1=True)
            box((0, -d / 2 - 0.7, 0), (w * 0.7, 1.4, 0.75), 'machine2', bevel=0.03)   # pallet changer
            box((0, -d / 2 - 0.7, 0.75), (1.0, 1.0, 0.08), 'steel', bevel=0.01)
            box((0, -d / 2 - 0.7, 0.83), (0.5, 0.5, 0.45), 'alu', bevel=0.02)
        else:
            cyl((0, d * 0.12 - 0.05, h - 1.05), (0, d * 0.12 - 0.05, h - 1.4), 0.1, 'steel', seg=12)
            cyl((0, d * 0.12 - 0.05, h - 1.4), (0, d * 0.12 - 0.05, h - 1.62), 0.025, 'chrome', seg=8)
        # tool magazine on the side
        lathe((-w / 2 - 0.05, d * 0.15, h * 0.62), [(0.42, 0), (0.42, 0.22), (0.0, 0.22)], 'machine2', ax=(-1, 0, 0), seg=20, cap0=True, cap1=True)


_N = [0]


def _nm():
    _N[0] += 1
    return f'p{_N[0]}'


def sprocket(c, r, th, teeth, mat='steel'):
    """Flat sprocket (disk with teeth) lying in the xy plane at c."""
    x, y, z = c
    lathe((x, y, z), [(r * 0.25, 0), (r * 0.82, 0), (r * 0.82, th), (r * 0.25, th)], mat, seg=max(16, teeth), cap0=False, cap1=False)
    for k in range(teeth):
        a = k * 2 * PI / teeth
        box((x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9, z), (r * 0.18, r * 0.11, th), mat, bevel=0, rotz=a)
    lathe((x, y, z), [(r * 0.25, th), (r * 0.25, 0)], mat, seg=12)


def press(h=7.5, w=3.4, d=2.6, accent='blue', heat=None, spin_name=None):
    """Straight-side mechanical press: bed, uprights, crown with flywheel and motor, slide and die set, guards."""
    # bed and bolster
    box((0, 0, 0), (w + 0.6, d, 1.1), accent, bevel=0.06)
    box((0, 0, 1.1), (w - 0.2, d - 0.3, 0.18), 'steel', bevel=0.02)
    # uprights
    for sx in (-1, 1):
        box((sx * (w / 2 - 0.15), 0, 1.1), (0.7, d, h - 2.6), accent, bevel=0.05)
        for sy in (-1, 1):
            cyl((sx * (w / 2 - 0.15), sy * (d / 2 - 0.25), 0.3), (sx * (w / 2 - 0.15), sy * (d / 2 - 0.25), h - 0.6), 0.06, 'chrome', seg=8)
    # crown
    box((0, 0, h - 1.5), (w + 0.7, d + 0.2, 1.5), accent, bevel=0.08)
    box((0, 0, h), (w * 0.6, d * 0.7, 0.3), 'machine2', bevel=0.04)
    # flywheel and motor on top
    fx = -w * 0.25
    with ctx(spin='z:-2.5', origin=(fx, 0, h + 0.95), name=spin_name or f'{_nm()}.fly'):
        lathe((fx - 0.25, 0, h + 0.95), [(0.15, 0), (0.85, 0), (0.85, 0.42), (0.15, 0.42)], 'gearbox', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
        for k in range(4):
            a = k * PI / 2
            box((fx - 0.27, math.cos(a) * 0.5, h + 0.95 + math.sin(a) * 0.5 - 0.06), (0.03, 0.4 * abs(math.cos(a)) + 0.08, 0.4 * abs(math.sin(a)) + 0.08), 'dark', bevel=0)
    motor((w * 0.1, d * 0.25, h + 0.6), (1, 0, 0), 1.0, 0.3, 'blue')
    for sy in (-1, 1):
        obox((fx - 0.05, sy * 0.25, h + 0.3), (w * 0.15, sy * 0.25, h + 0.3), 0.08, 0.06, 'dark')
    # slide (ram) and die set (die shows heat)
    box((0, 0, h - 3.2), (w - 1.1, d - 0.5, 1.7), 'machine2', bevel=0.04)
    with ctx(heat=heat):
        box((0, 0, 1.28), (w - 1.4, d - 0.8, 0.45), 'steel', bevel=0.02)
        box((0, 0, h - 3.6), (w - 1.4, d - 0.8, 0.4), 'steel', bevel=0.02)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl((sx * (w / 2 - 0.9), sy * (d / 2 - 0.55), 1.73), (sx * (w / 2 - 0.9), sy * (d / 2 - 0.55), h - 3.6), 0.05, 'chrome', seg=8)
    # light curtains and a guard on the back
    for sx in (-1, 1):
        box((sx * (w / 2 - 0.55), -d / 2 - 0.1, 1.2), (0.08, 0.08, 1.6), 'yellow', bevel=0.01)
    # control panel and lube unit
    cabinet((w / 2 + 1.1, -0.4, 0), (0.9, 0.6, 1.9), 'machine')
    box((-w / 2 - 0.8, 0.6, 0), (0.6, 0.6, 1.0), 'red', bevel=0.03)
    cyl((-w / 2 - 0.8, 0.6, 1.0), (-w / 2 - 0.8, 0.6, 1.5), 0.2, 'yellow', seg=12)
    stack_light((w / 2 + 0.3, -d / 2 + 0.2, h), 0.7)
    # pit edge / foundation plate
    box((0, 0, -0.02), (w + 2.2, d + 1.6, 0.04), 'concrete2', bevel=0)


def coil_line(x0, x1, z=1.2):
    """Uncoiler with a strip coil and a straightener feeding along +x into a press."""
    lathe((x0, 0, 0.0), [(0.6, 0), (0.6, 0.9), (0.45, 0.9)], 'machine2', seg=16, cap1=True)
    with ctx(spin='y:0.4', origin=(x0, 0, 1.3), name=f'{_nm()}.coil'):
        lathe((x0 - 0.0, -0.3, 1.3), [(0.35, 0), (0.95, 0), (0.95, 0.6), (0.35, 0.6)], 'steel', ax=(0, 1, 0), seg=28, cap0=False, cap1=False)
        lathe((x0, -0.3, 1.3), [(0.95, 0), (0.35, 0)], 'steel', ax=(0, 1, 0), seg=28)
        lathe((x0, 0.3, 1.3), [(0.35, 0), (0.95, 0)], 'steel', ax=(0, 1, 0), seg=28)
    box(((x0 + x1) / 2 + 0.7, 0, 0), (1.4, 1.4, z - 0.1), 'machine', bevel=0.04)
    for k in range(4):
        cyl(((x0 + x1) / 2 + 0.2 + k * 0.32, -0.5, z + 0.05), ((x0 + x1) / 2 + 0.2 + k * 0.32, 0.5, z + 0.05), 0.08, 'chrome', seg=10)
    obox((x0 + 0.9, 0, z + 0.05), (x1, 0, z), 0.62, 0.01, 'steel')


def imm(s=1.0, accent='blue', heat_b='barrel', heat_m='mould'):
    """Injection moulding machine along x (clamp at +x): base, clamp with platens, tie bars and mould,
    injection unit with heater bands, hopper, guards (covers) and the control panel. Overall about 7.5 m x s."""
    with xf((0, 0, 0), 0, s):
        box((0, 0, 0), (7.6, 1.5, 0.95), accent, bevel=0.05)
        box((0, 0, 0.95), (7.6, 1.55, 0.06), 'dark', bevel=0)
        # clamp: fixed platen, moving platen, rear platen, tie bars, toggle
        box((0.4, 0, 1.0), (0.45, 1.6, 1.7), 'machine2', bevel=0.04)
        box((1.8, 0, 1.0), (0.4, 1.5, 1.6), 'machine2', bevel=0.04)
        box((3.6, 0, 1.0), (0.5, 1.6, 1.7), 'machine2', bevel=0.04)
        for sy in (-1, 1):
            for sz in (1.25, 2.45):
                cyl((0.15, sy * 0.6, sz), (3.9, sy * 0.6, sz), 0.07, 'chrome', seg=10)
        for sz in (1.45, 2.25):
            obox((2.0, 0, sz), (3.4, 0, sz + 0.1), 0.25, 0.18, 'steel')
        with ctx(heat=heat_m):
            box((0.8, 0, 1.15), (0.4, 1.05, 1.3), 'steel', bevel=0.02)
            box((1.38, 0, 1.15), (0.36, 1.05, 1.3), 'steel', bevel=0.02)
        # injection unit
        box((-2.6, 0, 1.0), (2.0, 0.9, 0.55), 'machine2', bevel=0.03)
        with ctx(heat=heat_b):
            cyl((-1.6, 0, 1.85), (0.25, 0, 1.85), 0.12, 'steel', seg=14)
            for k in range(5):
                cyl((-1.45 + k * 0.33, 0, 1.85), (-1.25 + k * 0.33, 0, 1.85), 0.17, 'heater', seg=14)
            lathe((0.25, 0, 1.85), [(0.12, 0), (0.05, 0.12)], 'steel', ax=(1, 0, 0), seg=12, cap1=True)
        box((-3.0, 0, 1.55), (1.2, 0.7, 0.6), 'gearbox', bevel=0.03)
        motor((-3.6, 0, 1.85), (-1, 0, 0), 0.6, 0.22, accent, feet=False)
        lathe((-1.45, 0, 2.05), [(0.08, 0), (0.08, 0.3), (0.38, 0.75), (0.38, 1.25), (0.3, 1.3)], 'machine', seg=16, cap1=True)
        # guards: open in cutaway (front ones only while facing the camera)
        with cover((0, -1, 0)):
            box((1.9, -0.82, 1.0), (3.4, 0.05, 1.5), 'machine', bevel=0.02)
            box((1.9, -0.86, 1.25), (2.4, 0.02, 1.0), 'glass', bevel=0)
            box((-1.6, -0.5, 1.6), (2.4, 0.05, 0.6), 'machine', bevel=0.02)
        with cover((0, 1, 0)):
            box((1.9, 0.82, 1.0), (3.4, 0.05, 1.5), 'machine', bevel=0.02)
            box((1.9, 0.86, 1.25), (2.4, 0.02, 1.0), 'glass', bevel=0)
        with cover():
            box((1.9, 0, 2.5), (3.4, 1.7, 0.05), 'machine', bevel=0.01)
        # control panel
        box((-0.6, -0.95, 1.0), (0.7, 0.25, 1.3), 'navy', bevel=0.03)
        box((-0.6, -1.08, 1.55), (0.5, 0.02, 0.4), 'screen', bevel=0)
        stack_light((-0.6, -0.9, 2.3), 0.6)
        # take-off chute and conveyor out of the clamp
        obox((1.1, -0.3, 0.98), (1.1, -1.4, 0.6), 0.6, 0.05, 'stainless')


def robot6(at, rot=0.0, reach=1.0, pose=(0.0, 0.5, -0.9, 0.4), mat='robot', tool='gun', base=True):
    """Six-axis industrial robot: base, turret, lower arm, upper arm, wrist and tool. pose: (waist, shoulder, elbow, wrist)."""
    k = reach
    with xf(at, rot):
        if base:
            box((0, 0, 0), (0.9 * k, 0.9 * k, 0.12), 'dark', bevel=0.02)
        lathe((0, 0, 0.12), [(0.38 * k, 0), (0.38 * k, 0.25 * k), (0.32 * k, 0.32 * k)], mat, seg=18, cap1=True)
        wa, sh, el, wr = pose
        with xf((0, 0, 0.44 * k), wa):
            box((0.05 * k, 0, 0), (0.6 * k, 0.55 * k, 0.4 * k), mat, bevel=0.06)
            j2 = V((0.15 * k, 0, 0.35 * k))
            lathe(j2 + V((0, -0.3 * k, 0)), [(0.2 * k, 0), (0.2 * k, 0.6 * k)], mat, ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
            a1 = 1.05 * k
            j3 = j2 + V((math.sin(sh) * a1, 0, math.cos(sh) * a1))
            obox(j2 + V((0, -0.2 * k, 0)), j3 + V((0, -0.2 * k, 0)), 0.26 * k, 0.24 * k, mat)
            lathe(j3 + V((0, -0.33 * k, 0)), [(0.16 * k, 0), (0.16 * k, 0.5 * k)], mat, ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
            ang = sh + PI / 2 + el
            a2 = 1.15 * k
            j5 = j3 + V((math.sin(ang) * a2, 0, math.cos(ang) * a2))
            lathe(j3 + V((-math.sin(ang) * 0.3 * k, 0, -math.cos(ang) * 0.3 * k)), [(0.15 * k, 0), (0.15 * k, 0.32 * k), (0.11 * k, 0.5 * k), (0.09 * k, a2 + 0.3 * k)], mat,
                  ax=(math.sin(ang), 0, math.cos(ang)), seg=14, cap0=True, cap1=True)
            ang2 = ang + wr
            dd = V((math.sin(ang2), 0, math.cos(ang2)))
            lathe(j5, [(0.07 * k, 0), (0.07 * k, 0.12 * k)], 'dark', ax=dd, seg=10, cap1=True)
            tp = j5 + dd * 0.12 * k
            if tool == 'gun':
                obox(tp, tp + dd * 0.25 * k, 0.18 * k, 0.12 * k, 'dark')
                cyl(tp + dd * 0.25 * k, tp + dd * 0.45 * k + V((0, 0, 0)), 0.025 * k, 'copper', seg=6)
                obox(tp + dd * 0.1 * k + V((0, 0, 0.12 * k)), tp + dd * 0.4 * k + V((0, 0, 0.12 * k)), 0.05 * k, 0.05 * k, 'copper')
            elif tool == 'gripper':
                obox(tp, tp + dd * 0.1 * k, 0.5 * k, 0.5 * k, 'dark')
                for sx in (-1, 1):
                    obox(tp + dd * 0.1 * k + V((0, sx * 0.22 * k, 0)), tp + dd * 0.35 * k + V((0, sx * 0.22 * k, 0)), 0.05 * k, 0.4 * k, 'steel')
            elif tool == 'nozzle':
                cyl(tp, tp + dd * 0.3 * k, 0.06 * k, 'stainless', seg=8)


# ---------------------------------------------------------------- utilities
def compressor_pkg(s=1.0, accent='teal'):
    """Screw air compressor package: acoustic canopy with louvres, cooler fan on top, panel."""
    with xf((0, 0, 0), 0, s):
        box((0, 0, 0), (2.8, 1.7, 0.1), 'dark', bevel=0.01)
        enclosure((0, 0, 0.1), (2.6, 1.5, 1.85), 'machine', roof=False)
        with cover():
            box((0, 0, 1.95), (2.64, 1.54, 0.08), accent, bevel=0.01)
        with cover((0, -1, 0)):
            for k in range(8):
                box((-0.9 + k * 0.14, -0.79, 0.45), (0.06, 0.02, 0.9), 'steel', bevel=0)
            box((0.7, -0.79, 1.1), (0.4, 0.02, 0.3), 'screen', bevel=0)
        lathe((0.6, 0, 2.03), [(0.5, 0), (0.5, 0.2), (0.0, 0.22)], 'dark', seg=16)
        # inside: airend, motor, separator tank
        with ctx(heat='comp'):
            lathe((-0.6, 0, 0.9), [(0.0, 0), (0.28, 0.05), (0.28, 0.7), (0.0, 0.75)], 'gearbox', ax=(1, 0, 0), seg=16)
            motor((0.25, 0, 0.75), (1, 0, 0), 0.8, 0.3, 'blue', feet=False)
            lathe((-0.9, 0.35, 0.2), [(0.0, 0), (0.25, 0.05), (0.25, 1.05), (0.0, 1.15)], 'steel', seg=14)


def receiver(r=0.9, h=3.2, mat='white'):
    """Vertical air receiver: legs, dished heads, valves."""
    for k in range(3):
        a = k * 2 * PI / 3
        box((math.cos(a) * r * 0.7, math.sin(a) * r * 0.7, 0), (0.12, 0.12, 0.5), 'struct', bevel=0)
    lathe((0, 0, 0.4), [(0.0, 0), (r * 0.8, 0.12), (r, 0.35), (r, h - 0.35), (r * 0.8, h - 0.12), (0.0, h)], mat, seg=24)
    cyl((0, 0, 0.4 + h), (0, 0, 0.7 + h), 0.06, 'steel', seg=8)
    cyl((r, 0, 1.0), (r + 0.25, 0, 1.0), 0.08, 'steel', seg=8)


def transformer(s=1.0):
    """Oil-filled power transformer on its plinth: tank, radiator fins, conservator, HV and LV bushings."""
    with xf((0, 0, 0), 0, s):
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
        box((1.3, 0, 1.0), (0.4, 0.9, 1.0), 'xfmr', bevel=0.03)


def switchboard(n=5, w=0.8, d=0.8, h=2.2, mat='machine', inner=None, heat=None):
    """Row of switchgear / MCC panels along +x from the origin, fronts facing -y. inner: (bus heat keys) busbars
    behind the doors shown in cutaway."""
    for i in range(n):
        x = i * w
        box((x, 0, 0), (w - 0.02, d, 0.1), 'dark', bevel=0)
        if inner:
            # cubicle frame stays (back, sides, roof); the door and its fittings open in cutaway
            box((x, d / 2 - 0.03, 0.1), (w - 0.02, 0.06, h - 0.1), mat, bevel=0.01)
            for sx in (-1, 1):
                box((x + sx * (w / 2 - 0.03), 0, 0.1), (0.04, d, h - 0.1), mat, bevel=0.005)
            box((x, 0, h - 0.05), (w - 0.02, d, 0.05), mat, bevel=0.01)
        with cover((0, -1, 0)) if inner else ctx():
            if not inner:
                box((x, 0, 0.1), (w - 0.02, d, h - 0.1), mat, bevel=0.02)
            box((x, -d / 2 - 0.005, 0.2) if not inner else (x, -d / 2 + 0.02, 0.1), (w - 0.12, 0.01, h - 0.4) if not inner else (w - 0.04, 0.04, h - 0.15), mat, bevel=0)
            box((x + w * 0.3, -d / 2 - 0.02, h * 0.5), (0.03, 0.03, 0.15), 'dark', bevel=0)
            box((x - w * 0.15, -d / 2 - 0.01, h * 0.72), (0.18, 0.01, 0.14), 'screen', bevel=0)
            for k in range(3):
                cyl((x - w * 0.25 + k * 0.1, -d / 2, h * 0.86), (x - w * 0.25 + k * 0.1, -d / 2 - 0.02, h * 0.86), 0.025, ('led_g', 'led_a', 'led_r')[k], seg=8)
    if inner:
        x0, x1 = -w / 2 + 0.05, (n - 1) * w + w / 2 - 0.05
        with ctx(cut='inner'):
            for k, hk in enumerate(inner):
                box(((x0 + x1) / 2, -0.15 + k * 0.15, h * 0.78), (x1 - x0, 0.05, 0.12), 'copper', bevel=0, heat=hk)
            for i in range(n):
                for k in range(3):
                    box((i * w, 0.1, 0.25 + k * 0.45), (w - 0.25, 0.35, 0.32), 'machine2', bevel=0.02)
                    box((i * w - 0.05, -0.08, 0.35 + k * 0.45), (0.08, 0.02, 0.1), 'dark', bevel=0)


def chiller_ac(s=1.0, fans=3, name='CH'):
    """Air-cooled screw chiller: base frame, V coils, fan deck with spinning fans, compressors and evaporator."""
    with xf((0, 0, 0), 0, s):
        L = fans * 1.6
        box((L / 2 - 0.8, 0, 0), (L + 0.6, 2.2, 0.2), 'dark', bevel=0.02)
        with ctx(heat='evap'):
            cyl((-0.4, -0.4, 0.6), (L - 1.0, -0.4, 0.6), 0.38, 'insul', seg=20)
        with ctx(heat='comp'):
            for k in range(2):
                lathe((0.6 + k * 1.6, 0.45, 0.55), [(0.0, 0), (0.3, 0.02), (0.3, 0.9), (0.0, 0.95)], 'machine2', ax=(1, 0, 0), seg=16)
        for sy in (-1, 1):
            emit(g_poly([(-0.8, sy * 1.05, 0.2), (L - 0.8, sy * 1.05, 0.2), (L - 0.8, sy * 0.3, 2.3), (-0.8, sy * 0.3, 2.3)][::(1 if sy > 0 else -1)]), 'alu')
            emit(g_poly([(-0.8, sy * 1.05, 0.2), (L - 0.8, sy * 1.05, 0.2), (L - 0.8, sy * 0.3, 2.3), (-0.8, sy * 0.3, 2.3)][::(-1 if sy > 0 else 1)]), 'alu')
        box((L / 2 - 0.8, 0, 2.3), (L + 0.2, 2.2, 0.12), 'machine', bevel=0.02)
        for k in range(fans):
            x = k * 1.6
            lathe((x, 0, 2.42), [(0.72, 0), (0.72, 0.3), (0.76, 0.32)], 'machine', seg=24)
            with ctx(spin='y:5', origin=(x, 0, 2.6), name=f'{name}.fan{k}'):
                cyl((x, 0, 2.55), (x, 0, 2.66), 0.12, 'dark', seg=10)
                for b in range(5):
                    th = b * 2 * PI / 5
                    box((x + math.cos(th) * 0.38, math.sin(th) * 0.38, 2.6), (0.6, 0.16, 0.02), 'dark', bevel=0, rotz=th + 0.3)
            for b in range(4):
                th = b * PI / 4
                box((x, 0, 2.72), (1.44, 0.025, 0.025), 'steel', bevel=0, rotz=th)
        box((L - 0.4, -1.15, 0.2), (0.7, 0.3, 1.6), 'machine', bevel=0.03)
        box((L - 0.4, -1.31, 1.2), (0.4, 0.02, 0.3), 'screen', bevel=0)


def ct_cell(x, y, name, heat='ct'):
    """One induced-draft cooling tower cell 4.2 m square with its fan (spins), gearbox and motor."""
    with ctx(heat=heat):
        box((x, y, 0), (4.6, 4.6, 0.8), 'concrete', bevel=0.03)
        box((x, y, 0.8), (4.2, 4.2, 0.9), 'ct', bevel=0.04)
        for k in range(6):
            for sy in (-1, 1):
                box((x, y + sy * 2.12, 1.75 + k * 0.3), (4.0, 0.12, 0.08), 'ct', bevel=0)
        box((x, y, 1.7), (3.9, 3.9, 1.8), 'ct', bevel=0)
        box((x, y, 3.5), (4.2, 4.2, 1.2), 'ct', bevel=0.04)
        box((x, y, 4.7), (4.3, 4.3, 0.1), 'struct', bevel=0)
        lathe((x, y, 4.8), [(1.75, 0), (1.7, 0.4), (1.8, 1.4), (1.85, 1.45)], 'ct', seg=28)
        lathe((x, y, 4.8), [(1.85, 1.45), (1.7, 0.4), (1.65, 0)], 'ct', seg=28)
        handrail((x - 2.1, y - 2.1), (x + 2.1, y - 2.1), 4.8)
    with ctx(spin='y:2.4', origin=(x, y, 5.4), name=name):
        cyl((x, y, 5.25), (x, y, 5.6), 0.22, 'dark', seg=12)
        for b in range(6):
            th = b * PI / 3
            box((x + math.cos(th) * 0.85, y + math.sin(th) * 0.85, 5.4), (1.3, 0.26, 0.04), 'dark', bevel=0, rotz=th)
    box((x, y, 4.8), (0.5, 0.5, 0.4), 'gearbox', bevel=0.03)
    cyl((x, y, 5.2), (x, y, 5.25), 0.12, 'steel', seg=8)
    motor((x + 1.0, y + 2.0, 4.85), (0, 0, 1), 0.5, 0.22, 'blue')


def fan_c(rot=0.0, s=1.0, name='fan', mat='machine2'):
    """Centrifugal fan along +x: scroll housing, inlet cone, outlet up, motor with coupling guard."""
    with xf((0, 0, 0), rot, s):
        box((0.6, 0, 0), (2.6, 1.2, 0.2), 'dark', bevel=0.02)
        lathe((0, -0.3, 1.2), [(0.0, 0), (0.95, 0), (1.0, 0.05), (1.0, 0.55), (0.95, 0.6), (0.0, 0.6)], mat, ax=(0, 1, 0), seg=24)
        box((0.5, 0, 1.2), (1.0, 0.6, 1.0), mat, bevel=0.03)
        lathe((0, -0.3, 1.2), [(0.45, 0), (0.35, -0.35)], mat, ax=(0, 1, 0), seg=16)
        box((0, 0.35, 0.2), (0.4, 0.3, 1.0), 'struct', bevel=0)
        cyl((0, 0.3, 1.2), (0, 0.9, 1.2), 0.07, 'steel', seg=8)
        lathe((0, 0.55, 1.2), [(0.2, 0), (0.2, 0.25)], 'yellow', ax=(0, 1, 0), seg=10, cap0=True, cap1=True)
        motor((0, 0.9, 1.2), (0, 1, 0), 0.8, 0.3, 'blue', feet=False)
        box((0, 1.3, 0.2), (0.6, 0.8, 0.7), 'dark', bevel=0.02)


def chimney(h=14, r=0.8, mat='steel'):
    lathe((0, 0, 0), [(r * 1.6, 0), (r * 1.6, 0.4), (r * 1.1, 0.5), (r, 1.0), (r, h - 0.4), (r * 1.08, h - 0.4), (r * 1.08, h), (r * 0.9, h)], mat, seg=20, cap0=True)
    for z in (h * 0.35, h * 0.7):
        lathe((0, 0, z), [(r * 1.06, 0), (r * 1.06, 0.15)], 'struct', seg=20)
    box((0, 0, -0.02), (r * 3.6, r * 3.6, 0.3), 'concrete', bevel=0.03)


def dg_set(name='DG'):
    """Diesel generator in an acoustic canopy, radiator end, silencer and stack on top."""
    box((0, 0, 0), (6.4, 2.4, 0.3), 'concrete', bevel=0.03)
    enclosure((0, 0, 0.3), (6.0, 2.2, 2.4), 'green', roof=True, base_mat='dark')
    with cover((0, -1, 0)):
        for k in range(3):
            box((-1.8 + k * 1.8, -1.12, 0.7), (1.4, 0.02, 1.6), 'green', bevel=0)
            box((-1.3 + k * 1.8, -1.14, 1.4), (0.04, 0.04, 0.2), 'dark', bevel=0)
    with cover((1, 0, 0)):
        for k in range(10):
            box((3.02, 0, 0.6 + k * 0.18), (0.03, 1.8, 0.06), 'dark', bevel=0)
    with ctx(heat='engine'):
        box((-0.6, 0, 0.42), (3.0, 1.1, 1.3), 'navy', bevel=0.06)
        lathe((-2.1, 0, 1.0), [(0.0, 0), (0.6, 0), (0.6, 1.2), (0.0, 1.2)], 'blue', ax=(-1, 0, 0), seg=18)
        box((2.2, 0, 0.42), (0.3, 1.8, 1.9), 'dark', bevel=0.02)
    cyl((0.4, 0.6, 2.7), (0.4, 0.6, 3.1), 0.25, 'steel', seg=12)
    cyl((-0.6, 0.6, 3.1), (1.6, 0.6, 3.1), 0.3, 'alu', seg=14)
    cyl((1.6, 0.6, 3.1), (1.6, 0.6, 4.6), 0.18, 'steel', seg=12)


def vtank(r, h, mat='white', cone=0.0, legs=0.0, roof=0.3):
    """Vertical tank or hopper silo: optional cone bottom on legs, dished roof."""
    z0 = legs
    if legs > 0:
        for k in range(4):
            a = PI / 4 + k * PI / 2
            box((math.cos(a) * r * 0.82, math.sin(a) * r * 0.82, 0), (0.18, 0.18, legs + cone + 0.3), 'struct', bevel=0.01)
    prof = []
    if cone > 0:
        prof += [(0.12 * r, 0), (r, cone)]
    else:
        prof += [(0.0, 0), (r, 0)]
    prof += [(r, cone + h), (r * 0.9, cone + h + roof * 0.6), (0.15 * r, cone + h + roof)]
    lathe((0, 0, z0), prof, mat, seg=24, cap1=True, cap0=cone > 0)
    lathe((0, 0, z0 + cone + h * 0.5), [(r * 1.02, 0), (r * 1.02, 0.08)], 'struct', seg=24)


# ---------------------------------------------------------------- export and preview renders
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
        eye, tgt, lens = views[name]
        cam = render._cam(name, eye, tgt, lens)
        sc.camera = cam
        for cut in (False, True):
            if cut and '--nocut' in args:
                continue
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


def run(build, views, out_default):
    """Command line: --out FILE.glb [--pack] [--no-export] [--renders DIR [--views a,b] [--res WxH] [--samples N]]."""
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else out_default
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
    bpy.context.scene.collection.children.link(col)
    mats()
    build(args)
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
