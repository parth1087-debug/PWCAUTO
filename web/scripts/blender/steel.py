"""Konark Steel: the integrated works as one 3D twin model, built with Blender (bpy), one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/steel.py --out web/public/models/steel.glb [--pack] [--renders DIR]

Same plant, layout and asset ids as the old steel twin (steel-twin.jsx): pellet plant and DRI kiln, mini blast furnace
with stoves, EAF melt shop with LF and ladles, and the coke oven battery (moved onto the same site, north of the pellet
plant). Added from the demo (demos/steel.js): induction furnace bay, the 4-strand billet caster in the casting bay,
the bar mill (walking beam furnace, roughing, intermediate and finishing stands, QTB, cooling bed, bundling) and the
utilities (cooling tower, compressor house). Same conventions as power_plant.py: `asset`, `unit`, `cutaway`
('cover' / 'inner', `n` for covers that hide only when they face the camera), `heat`, `flow`, `spin`.
Rotating parts on a tilted axis (kiln, cooler, balling disc) hang under a named empty that carries the tilt, so the
viewer spins the mesh node about its own local axis.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material, MATS,  # noqa: E402
                 g_box, g_prism, g_frustum_rect, g_icosphere, g_lathe, g_sweep, build_objects)
from power_plant import (mats as power_mats, motor, transformer, tree, tree_row, car, fan_centrifugal,  # noqa: E402
                         pump_v, _fanblade)

PI = math.pi

# ---------------------------------------------------------------- layout (same as the old twin)
KF, KD, KR = V((-6, 28, 9.6)), V((-56, 28, 7.6)), 2.3          # DRI kiln feed / discharge end, shell radius
CF, CD, CR = V((-56, 19, 4.6)), V((-30, 19, 3.6)), 1.7         # rotary cooler
DISC, DISC_AX = V((-36, 58.5, 5.6)), V((0, -0.72, 0.7)).normalized()
GX0, GY = -24, 56
ZONES = [('UDD', 4, 'IND-01', 'udd'), ('DDD', 5, 'IND-01', 'ddd'), ('PH', 6, 'IND-01', 'ph'), ('Firing', 9, 'IND-02', 'fire'),
         ('AF', 5, 'IND-02', 'af'), ('C1', 5, 'IND-02', 'c1'), ('C2', 4, 'IND-02', 'c2')]
ZX = []
_x = GX0
for _z in ZONES:
    ZX.append((_x, _x + _z[1])); _x += _z[1]
GX1 = ZX[-1][1]
FANS = [('PF-03', -16), ('PF-02', -4), ('PF-01', 8)]
BF = (26, -6)
BFPROF = [(3.2, 0), (3.2, 4), (4.1, 7.5), (4.1, 9.5), (3.75, 14), (3.4, 19), (3.0, 24), (3.0, 25.5), (1.7, 28), (1.7, 29)]
BF_BANDS = [(0, 4, 'bf_hearth'), (4, 9.5, 'bf_bosh'), (9.5, 19, 'bf_stack'), (19, 25.5, 'bf_upper'), (25.5, 29, 'bf_top')]
STOVES = [(8, -21, 'STV-01'), (14.5, -21, 'STV-02'), (21, -21, 'STV-03')]
RAIL = [(36, -2), (36, -14), (-8, -14)]
EAF = (-24, -22)
EL = [(EAF[0] + 1.1 * math.cos(math.radians(d)), EAF[1] + 1.1 * math.sin(math.radians(d))) for d in (90, 210, 330)]
LADLE, LFC, BUCKET, DRIBIN = (-18.5, -27.5), (-10.5, -27.5), (-31, -13), (-24, -14)
SHOP = (-42, -60, -4, -8, 20)                                  # melt shop + casting bay hall: x0, y0, x1, y1, h
TURRET, TUND_Y = (-14, -38), -44.5
STRANDS = [-18.5, -15.5, -12.5, -9.5]
MILL = (-46, -82, 88, -64, 14)                                 # bar mill hall
MY = -73                                                       # mill line
RHF = (-40, -18)                                               # walking beam furnace x0, x1
STANDS = ([('RS-01', -12 + 3 * k, 'H') for k in range(6)] + [('IS-01', 10 + 3 * k, 'HV'[k % 2]) for k in range(6)]
          + [('FS-01', 32 + 3 * k, 'HV'[k % 2]) for k in range(6)])
COKE = (-8, 98)                                                # coke battery site origin (old coke board coordinates)
NOV, OW, OX0 = 48, 1.2, -28.8
QTX, CSY, PSY = 42, 10.5, -11


def ovX(i):
    return OX0 + (i + 0.5) * OW


def _rad(prof, z):
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
    return prof[-1][0]


def _cut(prof, z0, z1):
    """Part of a lathe profile [(r, z)] between z0 and z1."""
    pts = [(_rad(prof, z0), z0)] + [(r, z) for r, z in prof if z0 < z < z1] + [(_rad(prof, z1), z1)]
    return pts


# ---------------------------------------------------------------- materials (power palette + steel works)
def mats():
    power_mats()
    material('shell', '#5f6872', 0.55, 0.5)          # furnace shells, heavy plate
    material('brick', '#9a5b45', 0.0, 0.9)           # refractory brick
    material('firebrick', '#c4a07c', 0.0, 0.88)
    material('checker', '#a46a52', 0.0, 0.92)
    material('graphite', '#3b3d42', 0.3, 0.45)
    material('melt', '#ffc070', 0.0, 0.4, emit=('#ff7a1c', 3.2))
    material('hotbar', '#ff9a50', 0.2, 0.5, emit=('#ff5a10', 1.8))
    material('slag', '#4b4239', 0.0, 0.95)
    material('ore', '#7a4a36', 0.0, 0.95)
    material('pelletm', '#615753', 0.0, 0.9)
    material('cokem', '#2c2c2f', 0.0, 0.95)
    material('scrap', '#6d5141', 0.5, 0.75)
    material('sponge', '#6c7177', 0.3, 0.8)
    material('panel_w', '#3f6c8c', 0.4, 0.45)        # water-cooled panels
    material('belt', '#26282c', 0.0, 0.8)
    material('roll', '#a7adb3', 0.85, 0.28)
    material('housing', '#3b5d8c', 0.3, 0.45)        # mill stand housings (muted brand blue)
    material('orange', '#d27a2c', 0.2, 0.5)
    material('billet', '#4f4a48', 0.6, 0.6)


# ---------------------------------------------------------------- pivots: named empties for parts that spin on a tilted axis
PIVOTS = {}


def pivot(name, at, quat):
    PIVOTS[name] = (V(at), quat)


def apply_pivots(objs, col):
    empties = {}
    for ob in objs:
        for name, (at, q) in PIVOTS.items():
            if ob.name.startswith(name + '.'):
                e = empties.get(name)
                if e is None:
                    e = bpy.data.objects.new(name + '.pivot', None)
                    e.location = at
                    e.rotation_mode = 'QUATERNION'
                    e.rotation_quaternion = q
                    col.objects.link(e)
                    empties[name] = e
                ob.parent = e
    return list(empties.values())


# ---------------------------------------------------------------- small reusable pieces
def conveyor(p0, p1, flow, w=1.6, mat='wall', trestle=True, asset=None, cover=False):
    """Belt conveyor: hooded gallery truss on trestles, with the belt and its moving load on the top (flow stripes)."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    dh = V((d.x, d.y, 0)).normalized()
    side = V((-dh.y, dh.x, 0))
    kw = {} if asset is None else {'asset': asset}
    # stringers and walkway
    for s_ in (-1, 1):
        o = side * (w / 2) * s_
        beam(tuple(p0 + o), tuple(p1 + o), 0.22, 'struct', **kw)
    duct([tuple(p0 + V((0, 0, 0.05))), tuple(p1 + V((0, 0, 0.05)))], w * 0.75, 0.1, 'belt', bend=0, **kw)
    duct([tuple(p0 + V((0, 0, 0.14))), tuple(p1 + V((0, 0, 0.14)))], w * 0.55, 0.08, 'belt', bend=0, flow=flow, **kw)
    # hood (half pipe covers) every few metres
    L = d.length
    n = max(1, int(L / 9))
    if trestle:
        for i in range(n + 1):
            q = p0 + d * (i / n)
            if q.z < 1.2:
                continue
            for s_ in (-1, 1):
                o = side * (w / 2 - 0.1) * s_
                beam((q.x + o.x, q.y + o.y, 0), (q.x + o.x, q.y + o.y, q.z), 0.3, 'struct', **kw)
            beam(tuple(q - side * (w / 2)), tuple(q + side * (w / 2)), 0.22, 'struct', **kw)


def legs(x, y, r, z, n=4, w=0.35, phase=PI / 4, **kw):
    for k in range(n):
        t = phase + k * 2 * PI / n
        box((x + math.cos(t) * r, y + math.sin(t) * r, 0), (w, w, z), 'struct', bevel=0.02, **kw)
    for k in range(n):
        t0, t1 = phase + k * 2 * PI / n, phase + (k + 1) * 2 * PI / n
        beam((x + math.cos(t0) * r, y + math.sin(t0) * r, z * 0.45), (x + math.cos(t1) * r, y + math.sin(t1) * r, z * 0.45), 0.16, 'struct', **kw)


def bin_(x, y, r, z0, z1, mat='steel', cone=2.2, n_legs=4, **kw):
    """Storage bin / silo on legs with a conical bottom."""
    lathe((x, y, 0), [(0.35, z0 - cone), (r, z0), (r, z1), (r * 0.94, z1 + 0.25), (0.3, z1 + 0.55)], mat, seg=24, cap0=True, cap1=True, **kw)
    lathe((x, y, 0), [(r + 0.05, z1 - 0.15), (r + 0.05, z1 + 0.05)], 'struct', seg=24, **kw)
    legs(x, y, r * 0.85, z0 + 0.2, n=n_legs, **kw)


def stack(x, y, h, r0, r1, mat='steel', heat=None, bands=True, **kw):
    lathe((x, y, 0), [(r0 * 1.25, 0), (r0 * 1.25, 0.6), (r0, 0.9), (r1, h), (r1 * 1.08, h + 0.25), (r1 * 0.9, h + 0.3)], mat, seg=24, heat=heat, **kw)
    if bands:
        for z in (h - 4, h - 2):
            rr = r0 + (r1 - r0) * z / h + 0.03
            lathe((x, y, z), [(rr, 0), (rr, 1.0)], 'redband', seg=24, **kw)
    lathe((x, y, h * 0.6), [(r0 + (r1 - r0) * 0.6 + 0.05, 0), (r0 + (r1 - r0) * 0.6 + 0.8, 0), (r0 + (r1 - r0) * 0.6 + 0.8, 0.12)], 'struct', seg=24, **kw)


def pile(cx, cy, ln, w, h, mat, seed=0.0):
    """Stockpile windrow with a rounded crest."""
    nx_, ny_ = 12, 8
    verts, faces = [], []
    for i in range(nx_ + 1):
        for j in range(ny_ + 1):
            xx = cx - ln / 2 + ln * i / nx_
            yy = cy - w / 2 + w * j / ny_
            ex = max(0.0, 1 - (abs(xx - cx) / (ln / 2)) ** 6)
            ey = 1 - (abs(yy - cy) / (w / 2)) ** 1.6
            z = h * max(0.0, ey) * ex ** 0.5 + 0.06 * math.sin(i * 1.7 + j * 2.3 + seed)
            verts.append(V((xx, yy, max(0.02, z))))
    for i in range(nx_):
        for j in range(ny_):
            a = i * (ny_ + 1) + j
            faces.append((a, a + ny_ + 1, a + ny_ + 2, a + 1))
    emit((verts, faces, None), mat)


def platform(c, s, z, rail=True, **kw):
    """Grating platform with handrail."""
    box((c[0], c[1], z), (s[0], s[1], 0.12), 'struct', bevel=0, **kw)
    if rail:
        for (a, b) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            p0 = (c[0] + a[0] * s[0] / 2, c[1] + a[1] * s[1] / 2, z + 1.05)
            p1 = (c[0] + b[0] * s[0] / 2, c[1] + b[1] * s[1] / 2, z + 1.05)
            beam(p0, p1, 0.06, 'yellow', **kw)


def quarters(o, prof, mat, seg=32, heat=None, bands=None, **kw):
    """Shell of revolution split into four quarter covers (each hides only when it faces the camera).
    bands: [(z0, z1, heat)] cuts the profile into heat bands."""
    for q in range(4):
        a0 = q * PI / 2 + PI / 4
        mid = a0 + PI / 4
        pid = new_panel()
        nn = (math.cos(mid), math.sin(mid), 0)
        for (z0, z1, hk) in (bands or [(prof[0][1], prof[-1][1], heat)]):
            lathe(o, _cut(prof, z0, z1), mat, seg=seg, a0=a0, a1=a0 + PI / 2, cut='cover', panel=pid, n=nn, heat=hk, **kw)


def hall(x0, y0, x1, y1, h, unit, door=None, crane_x=None, band='concrete2', far_walls=True):
    """Steel portal-frame shop: walls (covers with outward normals), roof (cover), columns, crane."""
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        for (c, s, n) in (((cx, y0), (W, 0.3), (0, -1, 0)), ((cx, y1), (W, 0.3), (0, 1, 0)),
                          ((x0, cy), (0.3, D), (-1, 0, 0)), ((x1, cy), (0.3, D), (1, 0, 0))):
            box((c[0] + n[0] * 0.1, c[1] + n[1] * 0.1, 0), (s[0] + 0.1 if s[0] > 1 else 0.5, s[1] + 0.1 if s[1] > 1 else 0.5, 1.4), band, bevel=0.03)
            with ctx(cut='cover', panel=new_panel(), n=n if far_walls else None):
                box((c[0], c[1], 1.4), (s[0], s[1], h - 1.4), 'wall', bevel=0.05)
                if abs(n[1]) > 0.5:
                    box((c[0], c[1] + n[1] * 0.18, h * 0.66), (W - 2, 0.06, 2.4), 'glass', bevel=0)
                    for k in range(int(W / 6) + 1):
                        box((x0 + k * W / int(W / 6), c[1] + n[1] * 0.2, 1.4), (0.35, 0.3, h - 1.4), 'roof', bevel=0)
                else:
                    box((c[0] + n[0] * 0.18, c[1], h * 0.66), (0.06, D - 2, 2.4), 'glass', bevel=0)
                    for k in range(int(D / 6) + 1):
                        box((c[0] + n[0] * 0.2, y0 + k * D / int(D / 6), 1.4), (0.3, 0.35, h - 1.4), 'roof', bevel=0)
                if door and n[1] == door[3]:
                    box((door[0], c[1] + n[1] * 0.22, 0), (door[1], 0.1, door[2]), 'roof', bevel=0)
        with ctx(cut='cover', panel=new_panel()):
            ridge = h + 2.2
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x1 + 0.5, y0 - 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x0 - 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x0 - 0.5, y1 + 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x1 + 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x0 - 0.5, y1 + 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x1 + 0.5, y0 - 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x0 - 0.5, y0 - 0.5, h - 0.01)), V((x0 - 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y0 - 0.5, h - 0.01))], [(0, 1, 2, 3)], None), 'roof')
            n_v = max(2, int(W / 14))
            for k in range(n_v):
                box((x0 + 6 + k * (W - 12) / max(1, n_v - 1), cy, ridge - 0.2), (3.0, 2.4, 1.1), 'clad', bevel=0.05)
        # columns and crane girders: near row hides with the walls, the far row stays as the frame
        for yy, ny in ((y0, -1), (y1, 1)):
            with ctx(cut='cover', panel=new_panel(), n=(0, ny, 0)):
                nb = int(W / 12)
                for k in range(nb + 1):
                    xx = x0 + 0.8 + k * (W - 1.6) / nb
                    box((xx, yy - ny * 0.7, 0), (0.8, 0.8, h - 0.2), 'struct', bevel=0.02)
                box((cx, yy - ny * 1.4, h - 5.5), (W - 1, 0.6, 0.8), 'struct', bevel=0.02)
        if crane_x is not None:
            with ctx(cut='cover'):
                box((crane_x, cy, h - 4.7), (3.0, D - 3.0, 1.4), 'yellow', bevel=0.08)
                box((crane_x, cy + D * 0.15, h - 3.3), (2.6, 3.2, 1.2), 'yellow', bevel=0.06)


def office(x0, y0, x1, y1, h, unit='site'):
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0, y1 - y0, h), 'white', bevel=0.12)
        box((cx, cy, h), (x1 - x0 + 0.5, y1 - y0 + 0.5, 0.45), 'roof', bevel=0.06)
        z = 1.2
        while z < h - 1:
            for yy, s in ((y0, -1), (y1, 1)):
                box((cx, yy + s * 0.03, z), (x1 - x0 - 1.6, 0.08, 1.6), 'glass', bevel=0)
            for xx, s in ((x0, -1), (x1, 1)):
                box((xx + s * 0.03, cy, z), (0.08, y1 - y0 - 1.6, 1.6), 'glass', bevel=0)
            z += 3.4
        box((cx, y0 - 1.2, 0), (5, 2.4, 0.2), 'concrete', bevel=0.03)
        box((cx, y0 - 1.2, 3.2), (6, 3, 0.25), 'roof', bevel=0.03)


# ================================================================ DRI kiln, cooler, WHRB
def rotary(name, p0, p1):
    """Local frame for a rotating drum from p0 to p1: local +x along the axis, origin at the middle."""
    d = (p1 - p0)
    q = d.normalized().to_track_quat('X', 'Z')
    pivot(name, (p0 + p1) / 2, q)
    return d.length


def dri():
    with ctx(unit='dri'):
        KL = rotary('DRK-01.shell', KF, KD)
        PIVOTS['DRK-01.inner'] = PIVOTS['DRK-01.shell']
        PIVOTS['DRK-01.tyre'] = PIVOTS['DRK-01.shell']
        kz = ['kz1', 'kz3', 'kz5', 'kz7', 'kz9']
        # ---- shell (spins): five heat segments, feed end at local -L/2, discharge at +L/2
        with ctx(asset='DRK-01', name='DRK-01.shell', spin='x:0.22'):
            for i, hk in enumerate(kz):
                a, b = -KL / 2 + KL * i / 5, -KL / 2 + KL * (i + 1) / 5
                lathe((a, 0, 0), [(KR, 0), (KR, b - a)], 'shell', ax=(1, 0, 0), seg=36, heat=hk, cut='cover')
            # shell weld seams and air-tube fans riding on the shell
            for k in range(9):
                u = -KL / 2 + 3 + k * (KL - 6) / 8
                lathe((u, 0, 0), [(KR + 0.04, 0), (KR + 0.04, 0.18)], 'dark', ax=(1, 0, 0), seg=36, cut='cover')
            for k in range(6):
                u = -KL / 2 + 8 + k * 6.8
                t = k * 2.1
                c = V((u, math.cos(t) * (KR + 0.45), math.sin(t) * (KR + 0.45)))
                box(tuple(c - V((0, 0, 0.3))), (0.9, 0.7, 0.6), 'blue', bevel=0.05, cut='cover')
        # ---- axial thermocouple heads on the shell, one per zone (DRT-01), turn with the shell
        with ctx(asset='DRT-01', name='DRK-01.shell', spin='x:0.22'):
            for i in range(5):
                u = -KL / 2 + KL * (0.05 + 0.225 * i)
                box((u, 0, KR - 0.05), (0.7, 0.7, 0.5), 'yellow', bevel=0.05)
                cyl((u, 0, KR + 0.45), (u, 0, KR + 0.9), 0.12, 'dark', seg=8)
        # ---- riding rings and girth gear (spin with the shell, stay in cutaway)
        with ctx(asset='DRK-01', name='DRK-01.tyre', spin='x:0.22'):
            for s in (0.1, 0.37, 0.63, 0.9):
                u = -KL / 2 + KL * s
                lathe((u - 0.45, 0, 0), [(KR + 0.05, 0), (KR + 0.42, 0.05), (KR + 0.42, 0.85), (KR + 0.05, 0.9)], 'steel', ax=(1, 0, 0), seg=40)
            u = -KL / 2 + KL * 0.55
            lathe((u - 0.2, 0, 0), [(KR + 0.05, 0), (KR + 0.75, 0.02), (KR + 0.75, 0.38), (KR + 0.05, 0.4)], 'dark', ax=(1, 0, 0), seg=48)
        # ---- inside (cutaway, static): lower half lining, charge bed, air tubes
        with ctx(asset='DRK-01', name='DRK-01.inner', cut='inner'):
            for i, hk in enumerate(kz):
                a, b = -KL / 2 + KL * i / 5, -KL / 2 + KL * (i + 1) / 5
                lathe((a, 0, 0), [(KR - 0.06, 0), (KR - 0.06, b - a)], 'brick', ax=(1, 0, 0), seg=36, a0=0.15, a1=PI - 0.15, heat=hk)
                emit(g_box(((a + b) / 2, 0, -1.65), (b - a, 2.6, 0.35), 0), 'ore', heat=hk)
            for k in range(5):
                u = -KL / 2 + 6 + k * 8.5
                cyl((u, -0.6, KR - 0.1), (u, -0.6, -0.9), 0.09, 'steel', seg=6)
            # end walls (lower halves)
            for u, s in ((-KL / 2, 1), (KL / 2, -1)):
                emit(g_lathe((u, 0, 0), [(0.0, 0), (KR, 0)] if s > 0 else [(KR, 0), (0.0, 0)], (1, 0, 0), 36, a0=0, a1=PI), 'brick')
        # ---- static: piers with support rollers, drive, hoods, burner (world frame)
        ax = (KD - KF).normalized()

        def kat(s):
            return KF + ax * (s * KL)
        with ctx(asset='DRK-01'):
            for s in (0.1, 0.37, 0.63, 0.9):
                p = kat(s)
                box((p.x, p.y, 0), (2.2, 6.2, p.z - KR - 1.25), 'concrete', bevel=0.08)
                box((p.x, p.y, p.z - KR - 1.25), (2.0, 5.4, 0.35), 'dark', bevel=0.04)
                for sy in (-1, 1):
                    cyl((p.x - 0.5, p.y + sy * 1.55, p.z - KR - 0.48), (p.x + 0.5, p.y + sy * 1.55, p.z - KR - 0.48), 0.5, 'steel', seg=18)
                    box((p.x, p.y + sy * 1.55, p.z - KR - 0.95), (1.4, 0.9, 0.3), 'dark', bevel=0.03)
            p = kat(0.55)
            box((p.x, p.y + 3.6, 0), (2.6, 2.2, p.z - 1.2), 'concrete', bevel=0.06)
            box((p.x, p.y + 3.4, p.z - 1.6), (1.6, 1.6, 1.4), 'dark', bevel=0.06)     # pinion and gearbox
            motor((p.x + 0.8, p.y + 3.4, p.z - 0.9), (1, 0, 0), 2.0, 0.5, 'blue')
            # feed end: transition hood with the feed chute, on the ABC structure
            box((-3.5, 28, 0), (5, 7, 13), 'wall', bevel=0.08)
            for (dx, dy) in ((-2.3, -3.3), (2.3, -3.3), (2.3, 3.3), (-2.3, 3.3)):
                box((-3.5 + dx, 28 + dy, 0), (0.5, 0.5, 13), 'struct', bevel=0.02)
            box((-5.0, 28, 6.8), (2.6, 5.6, 5.8), 'casing', bevel=0.1, heat='kiln_out')
            cyl((-3.8, 28, 13.6), (-5.6, 28, 10.8), 0.45, 'steel', seg=10)
            platform((-3.5, 28), (5.6, 7.6), 13.0)
            # discharge end: firing hood, central burner and the chute down to the cooler
            box((-58.6, 28, 0), (5, 7.4, 11.2), 'struct', bevel=0.05)
            box((-57.4, 28, 4.4), (2.8, 6.2, 6.6), 'casing', bevel=0.1, heat='kz9')
            pipe([(-62, 28, 7.6), (-58.9, 28, 7.6)], 0.28, 'steel', seg=10)
            box((-62.6, 28, 6.6), (1.4, 1.4, 2.0), 'blue', bevel=0.05)
            pipe([(-57.6, 26.0, 4.4), (-56.8, 21.6, 4.8)], 0.55, 'casing', seg=12, bend=0.5, asset='RC-01')
            platform((-58.6, 28), (5.6, 8), 11.2)
        # ---- feed: ore, coal and pellet bins over the feed end conveyor
        for i, x in enumerate((-2, 2.5, 7)):
            bin_(x, 40, 1.7, 4.6, 11, mat=('casing', 'dark', 'casing')[i], asset='DRK-01')
        with ctx(asset='DRK-01'):
            conveyor((-3.5, 40, 2.6), (9, 40, 2.6), 'ore', w=1.4)
            conveyor((9.5, 39.5, 2.6), (-1.5, 30.5, 13.2), 'ore', w=1.4)
        # ---- rotary cooler (spins) with its sprays
        CL = rotary('RC-01.shell', CF, CD)
        with ctx(asset='RC-01', name='RC-01.shell', spin='x:0.5'):
            for i, hk in enumerate(('cool_hot', 'cool_cold')):
                a, b = -CL / 2 + CL * i / 2, -CL / 2 + CL * (i + 1) / 2
                lathe((a, 0, 0), [(CR, 0), (CR, b - a)], 'steel', ax=(1, 0, 0), seg=28, heat=hk)
            for s in (0.18, 0.82):
                u = -CL / 2 + CL * s
                lathe((u - 0.35, 0, 0), [(CR + 0.04, 0), (CR + 0.34, 0.05), (CR + 0.34, 0.65), (CR + 0.04, 0.7)], 'dark', ax=(1, 0, 0), seg=32)
            for k in range(7):
                lathe((-CL / 2 + 3 + k * 3.3, 0, 0), [(CR + 0.03, 0), (CR + 0.03, 0.12)], 'dark', ax=(1, 0, 0), seg=28)
        cax = (CD - CF).normalized()
        with ctx(asset='RC-01'):
            for s in (0.18, 0.82):
                p = CF + cax * (s * CL)
                box((p.x, p.y, 0), (1.6, 4.6, p.z - CR - 0.9), 'concrete', bevel=0.06)
                for sy in (-1, 1):
                    cyl((p.x - 0.35, p.y + sy * 1.2, p.z - CR - 0.35), (p.x + 0.35, p.y + sy * 1.2, p.z - CR - 0.35), 0.38, 'steel', seg=14)
            # spray header over the shell
            pipe([(-52, 19, CF.z + CR + 0.9), (-33, 19, CD.z + CR + 0.9)], 0.12, 'pipe_w', seg=8, flow='water')
            for k in range(8):
                x = -51 + k * 2.4
                cyl((x, 19, CF.z + CR + 0.9 - (x + 52) / 26 * 1.0), (x, 19, CF.z + CR + 0.2 - (x + 52) / 26 * 1.0), 0.05, 'pipe_w', seg=6)
            # discharge and product separation building
            box((-29, 19, 0), (2.4, 3.2, 3.0), 'casing', bevel=0.06)
            box((-26, 15, 0), (6, 6, 8), 'wall', bevel=0.08)
            box((-26, 15, 8), (6.4, 6.4, 0.35), 'roof', bevel=0.04)
            for k in range(2):
                box((-26, 11.97, 2 + k * 3), (4.6, 0.08, 1.2), 'glass', bevel=0)
            conveyor((-30.0, 19, 3.0), (-26.5, 16.0, 6.6), 'dri', w=1.2)
            # product conveyor to the melt shop DRI bunker
            conveyor((-25.5, 12.0, 7.8), (-24.2, -12.0, 17.6), 'dri', w=1.4)
        # ---- WHRB: after-burning chamber, boiler (cover casing, tube banks inside), ESP and stack
        with ctx(asset='WHB-01'):
            lathe((-3.5, 28, 13), [(2.5, 0), (2.5, 9.0), (2.0, 10.0), (1.2, 10.4)], 'casing', seg=28, cap1=True, heat='whb_in')
            duct([(-3.5, 28, 22.8), (-3.5, 28, 25.2), (5.5, 28, 25.2), (8.0, 28, 22.0)], 1.7, 1.7, 'casing', bend=1.4, heat='whb_in', flow='gas')
            box((11, 28, 0), (7.6, 9.6, 1.0), 'concrete', bevel=0.05)
            for (c, s, n) in (((11, 23.2, 1), (7, 0.3, 19), (0, -1, 0)), ((11, 32.8, 1), (7, 0.3, 19), (0, 1, 0)),
                              ((7.5, 28, 1), (0.3, 9.6, 19), (-1, 0, 0)), ((14.5, 28, 1), (0.3, 9.6, 19), (1, 0, 0))):
                pid = new_panel()
                box(c, s, 'clad', bevel=0.04, cut='cover', panel=pid, n=n, heat='whb')
                z = 3
                while z < 19:
                    if abs(n[1]) > 0.5:
                        box((c[0], c[1] + n[1] * 0.25, z), (7.4, 0.25, 0.35), 'struct', bevel=0, cut='cover', panel=pid, n=n)
                    else:
                        box((c[0] + n[0] * 0.25, c[1], z), (0.25, 9.8, 0.35), 'struct', bevel=0, cut='cover', panel=pid, n=n)
                    z += 3.2
            box((11, 28, 20), (7.6, 9.8, 1.2), 'clad', bevel=0.08)
            lathe((8, 28, 22.2), [(0.0, -0.4), (0.9, 0), (0.9, 6), (0.0, 6.4)], 'clad', ax=(1, 0, 0), seg=24)       # steam drum
            with ctx(cut='inner', heat='whb'):
                for k in range(7):
                    z = 3.0 + k * 2.3
                    for j in range(7):
                        y = 24.4 + j * 1.2
                        cyl((8.0, y, z), (14.0, y, z), 0.14, 'tube_hot' if k > 3 else 'tube_eco', seg=6, caps=False)
            duct([(14.6, 30, 5), (17.4, 31, 5)], 1.4, 1.4, 'casing', bend=0, flow='gas')
            stack(19, 31, 42, 1.6, 1.2, heat='whb_stack')
            box((16, 40, 0), (8, 5, 6.5), 'casing', bevel=0.08)
            for k in range(3):
                emit(g_frustum_rect((13.5 + k * 2.5, 40, 1.4), (0.6, 0.6), (2.3, 4.6), 1.8), 'casing')
            box((16, 40, 6.5), (8.2, 5.2, 0.3), 'roof', bevel=0.03)
            transformer((7, 35, 0), 0.8)


# ================================================================ pellet plant
def pellet():
    with ctx(unit='pellet'):
        with ctx(asset='BD-01'):
            for i, x in enumerate((-60, -56, -52, -48)):
                bin_(x, 61, 1.7, 5.2, 12, mat=('casing', 'dark', 'white', 'casing')[i])
            conveyor((-61, 61, 2.2), (-46.5, 61, 2.2), 'ore', w=1.2, trestle=False)
            conveyor((-46, 61, 2.2), (-44.6, 60, 4.0), 'ore', w=1.2, trestle=False)
            # mixer drum
            box((-41, 60, 0), (6.4, 2.8, 2.6), 'concrete', bevel=0.06)
            lathe((-44.2, 60, 4.2), [(1.2, -0.1), (1.4, 0), (1.4, 6.2), (1.2, 6.3)], 'steel', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
            for u in (0.9, 5.3):
                lathe((-44.2 + u, 60, 4.2), [(1.45, 0), (1.62, 0.05), (1.62, 0.45), (1.45, 0.5)], 'dark', ax=(1, 0, 0), seg=24)
            motor((-37.6, 61.6, 3.0), (1, 0, 0), 1.4, 0.4, 'blue')
            conveyor((-37.6, 60, 6.6), (-36.4, 59.6, 8.8), 'ore', w=1.0, trestle=False)
            # balling disc: pedestal and drive (static), pan (spins about its tilted axis)
            box((DISC.x, DISC.y + 0.8, 0), (3.4, 3.4, 3.4), 'concrete', bevel=0.06)
            box((DISC.x, DISC.y + 1.0, 3.4), (2.2, 1.6, 1.4), 'dark', bevel=0.05)
            motor((DISC.x + 1.2, DISC.y + 2.4, 3.4), (1, 0, 0), 1.3, 0.38, 'blue')
            # scraper beam over the pan
            beam((DISC.x - 4.2, DISC.y - 1.0, 4.0), (DISC.x - 4.2, DISC.y - 1.0, 9.6), 0.3, 'struct')
            beam((DISC.x - 4.2, DISC.y - 1.0, 9.4), (DISC.x + 2.0, DISC.y - 0.6, 8.0), 0.3, 'struct')
        pivot('BD-01.pan', DISC, DISC_AX.to_track_quat('Z', 'Y'))
        with ctx(asset='BD-01', name='BD-01.pan', spin='y:0.7'):
            lathe((0, 0, 0), [(0.0, -0.1), (3.8, -0.1), (3.8, 0.95), (3.9, 1.0)], 'steel', seg=40, cap0=True)
            lathe((0, 0, 0), [(0.0, 0.0), (3.7, 0.02)], 'pelletm', seg=40)
            emit(g_lathe((0, 0, 0), [(3.6, 0.02), (2.2, 0.4), (1.4, 0.08)], (0, 0, 1), 40, a0=PI * 0.9, a1=PI * 1.7), 'pelletm')
            for k in range(12):
                t = k * PI / 6
                box((math.cos(t) * 2.2, math.sin(t) * 2.2, -0.7), (0.15, 3.0, 0.6), 'dark', bevel=0, rotz=t + PI / 2)
        with ctx(asset='BD-01'):
            box((-30, 57, 0), (4.2, 3.2, 1.4), 'struct', bevel=0.04)
            box((-30, 57, 1.4), (4.0, 3.0, 0.9), 'casing', bevel=0.05)            # roller screen
            conveyor((-33, 57.4, 3.6), (-29.4, 57, 2.6), 'green', w=1.0, trestle=False)
            conveyor((-28.2, 56.8, 2.6), (-24.6, 56, 4.2), 'green', w=1.0, trestle=False)
        # ---- travelling grate: windboxes, pallet cars, bed (cutaway), hoods (covers) per zone
        with ctx(asset='IND-01'):
            box(((GX0 + GX1) / 2, GY, 0), (GX1 - GX0 + 4, 7.6, 0.5), 'concrete', bevel=0.05)
            for x in range(GX0 - 1, GX1 + 2, 3):
                for sy in (-1, 1):
                    box((x, GY + sy * 3.2, 0.5), (0.5, 0.5, 6.0), 'struct', bevel=0.02)
            # head and tail sprockets
            for x, a in ((GX0 - 1.4, 'IND-01'), (GX1 + 1.4, 'IND-02')):
                cyl((x, GY - 2.6, 2.9), (x, GY + 2.6, 2.9), 1.0, 'dark', seg=20, asset=a)
            motor((GX1 + 1.4, GY + 3.4, 2.9), (0, 1, 0), 1.4, 0.45, 'blue')
        for i, (name, ln, a, hk) in enumerate(ZONES):
            x0, x1 = ZX[i]
            mid = (x0 + x1) / 2
            tall = 4.6 if hk == 'fire' else 4.0 if hk in ('ph', 'af') else 3.2
            with ctx(asset=a):
                emit(g_frustum_rect((mid, GY, 0.5), (x1 - x0 - 1.2, 1.4), (x1 - x0 - 0.2, 4.2), 1.9), 'casing')   # windbox
                box((mid, GY, 2.4), (x1 - x0 - 0.1, 4.6, 0.4), 'dark', bevel=0.02)                                  # grate bars
                for k in range(int(ln / 1.5)):
                    xx = x0 + 0.75 + k * 1.5
                    for sy in (-1, 1):
                        box((xx, GY + sy * 2.4, 2.6), (1.38, 0.25, 0.9), 'dark', bevel=0.02)                   # pallet side walls
                # pellet bed under the hood (cutaway)
                box((mid, GY, 2.8), (x1 - x0 - 0.05, 4.5, 0.45), 'pelletm', bevel=0, cut='inner', heat=hk)
                # hood: refractory-lined casing over the zone
                hood = 'clad' if hk in ('c1', 'c2') else 'casing'
                box((mid, GY, 3.5), (x1 - x0 - 0.12, 5.0, tall), hood, bevel=0.08, cut='cover', heat=hk)
                for k in range(int(ln / 2) + 1):
                    xx = x0 + 0.2 + k * (ln - 0.4) / max(1, int(ln / 2))
                    box((xx, GY, 3.5 + tall), (0.25, 5.2, 0.3), 'struct', bevel=0, cut='cover')
                    for sy in (-1, 1):
                        box((xx, GY + sy * 2.6, 3.5), (0.25, 0.25, tall), 'struct', bevel=0, cut='cover')
                # hood inside (cutaway): lining
                box((mid, GY + 2.3, 3.4), (x1 - x0 - 0.2, 0.3, tall - 0.3), 'brick', bevel=0, cut='inner', heat=hk)
                if hk == 'fire':
                    for k in range(5):
                        bx = x0 + 1 + k * 1.75
                        for sy in (-1, 1):
                            cyl((bx, GY + sy * 2.6, 6.6), (bx, GY + sy * 3.6, 7.4), 0.22, 'dark', seg=10)
                            cyl((bx, GY + sy * 3.6, 7.4), (bx, GY + sy * 3.6, 9.2), 0.12, 'steel', seg=8)
        with ctx(asset='IND-01', heat='af'):
            pipe([(ZX[4][0] + 2, GY, 7.5), (ZX[4][0] + 2, GY, 11.4), (ZX[0][0] + 1.5, GY, 11.4), (ZX[0][0] + 1.5, GY, 6.8)], 0.75, 'clad', seg=14, bend=1.2, flow='hotair')
        # ---- process fans, waste gas ESP and stack
        for a, x in FANS:
            with ctx(asset=a):
                fan_centrifugal((x, 45.6, 0), 0, 1.15, 'steel')
                duct([(x, GY - 3.8, 1.2), (x, 50.0, 1.2), (x, 44.9, 1.2)], 1.2, 1.2, 'casing', bend=1.0, flow='gas', heat='pf_gas')
        with ctx(asset='PF-03', heat='pf_gas'):
            box((-28, 46, 0), (7, 6, 1.2), 'concrete', bevel=0.05)
            box((-28, 46, 4.0), (6.4, 5.4, 6.4), 'casing', bevel=0.08)
            for dx in (-1.6, 1.6):
                emit(g_frustum_rect((-28 + dx, 46, 1.4), (0.5, 0.5), (3.0, 5.2), 2.6), 'casing')
            for (dx, dy) in ((-3, -2.5), (3, -2.5), (3, 2.5), (-3, 2.5)):
                box((-28 + dx, 46 + dy, 1.2), (0.4, 0.4, 2.8), 'struct', bevel=0.02)
            box((-28, 46, 10.4), (6.6, 5.6, 0.4), 'roof', bevel=0.04)
            duct([(-17.6, 46, 2.3), (-24.8, 46, 4.0)], 1.1, 1.1, 'casing', bend=0, flow='gas')
            duct([(-31.2, 46, 6.0), (-33.6, 46, 6.0)], 1.1, 1.1, 'casing', bend=0, flow='gas')
            stack(-35, 46, 48, 1.8, 1.3, heat='stack')
        # ---- product: pellet pile and conveyor to the DRI feed bins
        with ctx(asset='IND-02'):
            lathe((21, 57, 0), [(5.0, 0), (3.2, 2.2), (0.4, 4.5), (0.0, 4.6)], 'pelletm', seg=24)
            conveyor((GX1 + 1.8, GY, 3.6), (19.5, 57, 6.0), 'pellet', w=1.2)
            conveyor((20.5, 52.5, 0.6), (12, 44, 8), 'pellet', w=1.2)
            conveyor((12, 44, 8), (7.5, 40.6, 11.6), 'pellet', w=1.2)


# ================================================================ coke oven battery and by-product plant (own block, north)
def coke():
    with xf((COKE[0], COKE[1], 0)), ctx(unit='coke'):
        with ctx(asset='COB-01'):
            box((0, 0, 0), (64, 16, 3), 'concrete', bevel=0.08)
            # battery masonry: one block that drops in cutaway (oven chambers and heating walls inside)
            box((0, 0, 3), (NOV * OW + 0.4, 12.4, 6.0), 'brick', bevel=0.05, cut='cover', heat='coke_wall')
            with ctx(cut='inner'):
                for i in range(NOV + 1):
                    x = OX0 + i * OW
                    box((x, 0, 3), (0.5, 11.8, 6.0), 'firebrick', bevel=0, heat='coke_flue')
                for i in range(NOV):
                    box((ovX(i), 0, 3.05), (0.66, 11.6, 5.0 + 0.6 * (i % 3) / 2), 'cokem', bevel=0, heat='coke_charge')
            box((0, 0, 9), (NOV * OW + 1.2, 13.2, 0.6), 'concrete', bevel=0.05)            # top deck
            # buckstays, doors and ascension pipes per oven
            # pusher side and coke side: each a cover facing out, so in cutaway the near side opens onto the ovens
            for sy in (-1, 1):
                with ctx(cut='cover', panel=new_panel(), n=(0, sy, 0)):
                    for i in range(NOV + 1):
                        box((OX0 + i * OW, sy * 6.55, 2.6), (0.3, 0.45, 7.8), 'struct', bevel=0)
                    for i in range(NOV):
                        box((ovX(i), sy * 6.32, 3.2), (0.78, 0.16, 5.6), 'dark', bevel=0.02)
            for i in range(NOV):
                x = ovX(i)
                for yy in (-3.2, 0, 3.2):
                    cyl((x, yy, 9.6), (x, yy, 9.9), 0.22, 'dark', seg=6)
                cyl((x, 4.6, 9.6), (x, 4.6, 12.0), 0.16, 'steel', seg=6)
            pipe([(OX0 - 0.6, 4.6, 12.6), (-OX0 + 3, 4.6, 12.6)], 0.85, 'steel', seg=16, heat='cm', flow='gas')
            for yy in (-1.5, 1.5):
                box((0, yy, 9.6), (60, 0.2, 0.16), 'steel', bevel=0)
            # charging car on the top
            box((-10, 0, 9.75), (3.2, 3.8, 0.5), 'dark', bevel=0.04)
            box((-10, 0, 10.25), (3.0, 3.4, 2.0), 'orange', bevel=0.1)
            for dx in (-0.7, 0.7):
                lathe((-10 + dx, 0, 10.25), [(0.6, 2.0), (0.7, 2.6), (0.2, 3.0)], 'orange', seg=12, cap1=True)
            # coal tower and stack
            box((-35, 0, 0), (7, 8, 26), 'wall', bevel=0.1)
            emit(g_frustum_rect((-35, 0, 26), (7.4, 8.4), (5, 6), 2.0), 'roof')
            for z in (6, 12, 18):
                box((-35, -4.03, z), (5.6, 0.08, 1.4), 'glass', bevel=0)
            stack(-41, 13, 48, 1.9, 1.3, mat='brick', heat='coke_stack', bands=False)
            duct([(-30, 7.5, 0.8), (-39.4, 12.4, 0.8)], 1.0, 1.0, 'brick', bend=0.8)
            pile(-35, 26, 16, 7, 3.8, 'coal', 1.0)
            conveyor((-35, 21, 1.0), (-35, 5, 24.0), 'coal', w=1.6)
        # rails: pusher side and coke side
        with ctx(asset=None):
            for y in (PSY - 0.8, PSY + 0.8, CSY - 0.9, CSY + 0.9):
                box((4 if y < 0 else 12, y, 0), (76 if y < 0 else 92, 0.14, 0.18), 'steel', bevel=0)
            for k in range(46):
                box((-34 + k * 2, PSY, 0), (0.3, 2.6, 0.1), 'concrete2', bevel=0)
                box((-34 + k * 2, CSY, 0), (0.3, 2.8, 0.1), 'concrete2', bevel=0)
        # pusher machine at the next oven and the door / guide car on the coke side
        ox = ovX(14)
        with ctx(asset='PM-01'):
            box((ox, PSY, 0.3), (5.0, 4.6, 1.2), 'dark', bevel=0.06)
            box((ox, PSY, 1.5), (4.4, 4.2, 6.8), 'orange', bevel=0.12)
            box((ox - 1.0, PSY - 1.4, 8.3), (2.6, 1.6, 2.2), 'orange', bevel=0.08)
            box((ox - 1.0, PSY - 2.23, 8.8), (2.0, 0.06, 1.0), 'glass', bevel=0)
            box((ox + 1.2, PSY + 1.2, 8.3), (1.4, 1.6, 1.4), 'dark', bevel=0.05)
            cyl((ox, PSY + 2.1, 5.4), (ox, -6.4, 5.4), 0.32, 'steel', seg=12)              # ram
            box((ox, -6.6, 4.4), (0.9, 0.4, 2.1), 'dark', bevel=0.03)                     # ram head at the door
            cyl((ox + 0.9, PSY + 2.1, 8.6), (ox + 0.9, -6.4, 8.6), 0.16, 'steel', seg=8)  # leveller bar
            for dx in (-1.8, 1.8):
                for dy in (-1.6, 1.6):
                    cyl((ox + dx, PSY + dy - 0.2, 0.45), (ox + dx, PSY + dy + 0.2, 0.45), 0.42, 'dark', seg=12)
            box((ox, 8.3, 0.3), (3.4, 2.8, 1.0), 'dark', bevel=0.05)
            box((ox, 8.3, 1.3), (3.0, 2.4, 7.4), 'orange', bevel=0.1)
            box((ox, 7.0, 3.2), (1.0, 0.6, 5.6), 'dark', bevel=0.03)                      # coke guide
        with ctx(asset='QT-01'):
            # quench car (loaded, hot) and its loco, under the coke guide
            box((ox, CSY, 0.3), (7.6, 3.4, 0.6), 'dark', bevel=0.04)
            emit(g_frustum_rect((ox, CSY, 0.9), (7.2, 3.0), (7.6, 3.4), 1.9), 'struct')
            emit(g_prism([(ox - 3.6, CSY - 1.5, 2.6), (ox + 3.6, CSY - 1.5, 2.6), (ox + 3.6, CSY + 1.5, 2.6), (ox - 3.6, CSY + 1.5, 2.6)], 0.22), 'melt', heat='coke_car')
            box((ox + 6.4, CSY, 0.3), (5.0, 3.0, 3.2), 'loco', bevel=0.15)
            # quench tower, wharf
            box((QTX, CSY, 0), (7.4, 7.4, 1.0), 'concrete', bevel=0.05)
            for (dx, dy) in ((-3.3, -3.3), (3.3, -3.3), (3.3, 3.3), (-3.3, 3.3)):
                box((QTX + dx, CSY + dy, 1.0), (0.8, 0.8, 7.0), 'concrete', bevel=0.04)
            box((QTX, CSY, 8.0), (7.4, 7.4, 13.0), 'concrete2', bevel=0.08)
            for z in range(10, 20, 2):
                box((QTX, CSY - 3.72, z), (6.2, 0.08, 0.5), 'dark', bevel=0)
            emit(g_frustum_rect((QTX, CSY, 21), (7.4, 7.4), (5.0, 5.0), 3.0), 'concrete2')
            box((QTX, CSY, 24), (5.0, 5.0, 1.8), 'steel', bevel=0.05)
            for k in range(5):
                box((QTX, CSY - 2.0 + k, 25.8), (4.6, 0.12, 0.6), 'dark', bevel=0)
            emit(([V((46.5, 12.0, 0.2)), V((56, 12.0, 0.2)), V((56, 18.0, 2.4)), V((46.5, 18.0, 2.4))], [(0, 1, 2, 3)], None), 'cokem')
            box((51, 18.4, 0), (10, 0.6, 2.6), 'concrete', bevel=0.03)
            conveyor((56.5, 15, 1.0), (66, 24, 8.0), 'coke', w=1.4)
            box((66.6, 24.6, 0), (4, 4, 10), 'wall', bevel=0.06)
            box((66.6, 24.6, 10), (4.4, 4.4, 0.3), 'roof', bevel=0.03)
        # by-product plant: primary coolers, exhauster house, tar tanks, gas holder
        with ctx(asset='BPP-01', unit='coke'):
            pipe([(-OX0 + 3, 4.6, 12.6), (36, -9, 12.6), (44, -14, 12.6)], 0.8, 'steel', seg=14, bend=2.5, flow='gas', heat='cm')
            for x in (44, 48, 52):
                lathe((x, -14, 0), [(1.6, 0), (1.6, 0.6), (1.4, 0.8), (1.4, 14), (1.0, 15.0), (0.4, 15.6)], 'casing', seg=24, cap1=True, heat='bpp')
                legs(x, -14, 1.2, 1.0, n=4, w=0.3)
                pipe([(x, -14, 15.4), (x, -14, 16.6), (x + 2, -14, 16.6)], 0.35, 'steel', seg=10, bend=0.6)
            platform((48, -14), (12, 4.6), 8.0)
            box((57, -9, 0), (6, 4.4, 4.6), 'wall', bevel=0.06)
            box((57, -9, 4.6), (6.4, 4.8, 0.3), 'roof', bevel=0.03)
            for x in (46, 51):
                lathe((x, -22, 0), [(2.1, 0), (2.1, 4.2), (1.8, 4.6), (0.0, 4.8)], 'dark', seg=24, cap1=True)
            box((48.5, -22, 0), (9, 5.4, 0.6), 'concrete2', bevel=0.03)
            pipe([(52, -12.6, 12), (54, -11, 4.6), (56, -9, 4.6)], 0.5, 'steel', seg=10, bend=0.8, flow='gas')
            pipe([(59.6, -9, 2.2), (62, -12, 2.2), (63.5, -14, 2.2)], 0.5, 'steel', seg=10, bend=0.8, flow='gas')
            # gas holder: tank, guide columns
            lathe((66, -14, 0), [(7.0, 0), (7.0, 18), (6.2, 19.8), (3.5, 21.0), (0.0, 21.4)], 'white', seg=40, cap1=True)
            for k in range(10):
                t = k * PI / 5
                box((66 + math.cos(t) * 7.25, -14 + math.sin(t) * 7.25, 0), (0.45, 0.45, 20.6), 'struct', bevel=0.02, rotz=t)
            for z in (6.5, 13):
                lathe((66, -14, z), [(7.05, 0), (7.4, 0), (7.4, 0.25), (7.05, 0.25)], 'struct', seg=40)


# ================================================================ blast furnace, stoves, gas cleaning, cast house
def blast_furnace():
    bx, by = BF
    with ctx(unit='bf'):
        with ctx(asset='BF-01'):
            box((bx, by, -0.2), (13, 13, 0.7), 'concrete', bevel=0.08)
            # furnace shell: quarter covers in heat bands, cooling stave rings
            quarters((bx, by, 0.5), BFPROF, 'shell', seg=36, bands=BF_BANDS)
            for z in (4, 7.5, 9.5, 14, 19, 24):
                r = _rad(BFPROF, z) + 0.06
                quarters((bx, by, 0.5), [(r, z - 0.15), (r, z + 0.15)], 'struct', seg=36)
            # inside (cutaway): lining, burden layers, cohesive zone, raceways, hearth pool and deadman
            with ctx(cut='inner'):
                z = 13.4
                k = 0
                while z < 26.6:
                    h = 1.15 if k % 2 == 0 else 0.85
                    r0, r1 = _rad(BFPROF, z) - 0.35, _rad(BFPROF, z + h) - 0.35
                    hk = 'bf_stack' if z < 19 else 'bf_upper'
                    lathe((bx, by, 0.5), [(0.0, z), (r0, z), (r1, z + h), (0.0, z + h)], 'ore' if k % 2 == 0 else 'cokem', seg=28, heat=hk)
                    z += h
                    k += 1
                lathe((bx, by, 0.5), [(0.0, 8.0), (3.7, 9.6), (3.45, 12.8), (0.0, 13.4)], 'cokem', seg=28, heat='bf_cz')    # cohesive zone (inverted V)
                lathe((bx, by, 0.5), [(0.0, 3.4), (2.6, 4.0), (1.4, 7.6), (0.0, 8.6)], 'cokem', seg=24, heat='bf_bosh')    # deadman
                lathe((bx, by, 0.5), [(0.0, 0.6), (2.9, 0.6), (2.9, 2.2), (0.0, 2.2)], 'melt', seg=28, heat='hm')            # hot metal
                lathe((bx, by, 0.5), [(0.0, 2.2), (2.9, 2.2), (2.9, 3.0), (0.0, 3.0)], 'slag', seg=28, heat='bf_hearth')
                for k in range(12):
                    t = k * PI / 6
                    emit(g_icosphere((bx + math.cos(t) * 3.2, by + math.sin(t) * 3.2, 8.4), 0.75, 1, 0.8), 'melt', heat='raceway')
            # tuyeres, blowpipes and bustle main (hot blast)
            ring = [(bx + 6.2 * math.cos(i / 24 * 2 * PI), by + 6.2 * math.sin(i / 24 * 2 * PI), 9.6) for i in range(25)]
            pipe(ring, 0.65, 'brick', seg=12, bend=0.1, heat='hb')
            for k in range(12):
                t = k * PI / 6
                c, s = math.cos(t), math.sin(t)
                pipe([(bx + 6.2 * c, by + 6.2 * s, 9.0), (bx + 5.8 * c, by + 5.8 * s, 8.2), (bx + 4.6 * c, by + 4.6 * s, 8.4)], 0.18, 'steel', seg=8, bend=0.3, heat='hb')
            # furnace tower: columns, platforms, top
            for (dx, dy) in ((-6.5, -6.5), (6.5, -6.5), (6.5, 6.5), (-6.5, 6.5)):
                box((bx + dx, by + dy, 0.5), (0.8, 0.8, 35), 'struct', bevel=0.03)
            for z in (11, 20, 29.5):
                platform((bx, by), (13.8, 13.8), z)
            for z in (11, 20, 29.5, 35.5):
                for (a, b) in (((-6.5, -6.5), (6.5, -6.5)), ((6.5, -6.5), (6.5, 6.5)), ((6.5, 6.5), (-6.5, 6.5)), ((-6.5, 6.5), (-6.5, -6.5))):
                    beam((bx + a[0], by + a[1], z), (bx + b[0], by + b[1], z), 0.5, 'struct')
            # charging top: bell-less top hopper and receiving hopper
            lathe((bx, by, 29.5), [(1.7, 0), (2.3, 1.2), (2.3, 3.4), (1.0, 4.4), (0.4, 4.6)], 'steel', seg=24, cap1=True)
            lathe((bx - 1.2, by + 1.0, 34.0), [(0.4, 0), (1.6, 1.4), (1.6, 3.0)], 'steel', seg=20, cap0=True)
            # stock house and the charging conveyor to the top
            box((6, 14, 0), (14, 8, 10), 'wall', bevel=0.08)
            box((6, 14, 10), (14.4, 8.4, 0.35), 'roof', bevel=0.04)
            for x in (1, 4.5, 8, 11.5):
                box((x, 9.95, 1.5), (2.4, 0.08, 1.2), 'glass', bevel=0)
            conveyor((10, 12, 1.0), (bx - 2.2, by + 1.2, 35.0), 'ore', w=2.0)
            pile(2, 24, 14, 7, 4.0, 'ore', 2.0)
        # uptakes, downcomer, dust catcher and scrubber (BFT-01)
        with ctx(asset='BFT-01', heat='topgas'):
            for k in range(4):
                t = k * PI / 2 + PI / 4
                pipe([(bx + math.cos(t) * 1.3, by + math.sin(t) * 1.3, 28.4), (bx + math.cos(t) * 1.6, by + math.sin(t) * 1.6, 36.5), (bx + math.cos(t) * 0.6, by + math.sin(t) * 0.6, 39.6)], 0.5, 'clad', seg=12, bend=1.2)
            pipe([(bx, by, 39.6), (bx + 1.2, by - 1.6, 40.0), (34, -15, 30), (38, -20, 19.2)], 0.95, 'clad', seg=16, bend=3.0, flow='gas')
            lathe((38, -20, 0), [(0.45, 6.0), (2.7, 9.6), (2.7, 16.0), (1.4, 18.6), (1.0, 19.4)], 'casing', seg=28, cap0=True, cap1=True)
            legs(38, -20, 2.3, 9.4, n=4, w=0.45)
            box((38, -20, 0), (6, 6, 0.4), 'concrete', bevel=0.04)
            lathe((46, -20, 0), [(2.0, 0), (2.0, 12.5), (1.4, 13.6), (0.5, 14.2)], 'casing', seg=24, cap1=True)
            pipe([(40.4, -20, 7.6), (43.2, -20, 7.6), (44.2, -20, 10.5)], 0.8, 'clad', seg=14, bend=1.0, flow='gas')
            pipe([(46, -20, 14.0), (46, -20, 15.6), (47.5, -17, 15.6), (47.5, -10, 15.6), (47.5, -10, 4)], 0.7, 'steel', seg=12, bend=1.2, flow='gas')
            box((47.5, -8.4, 0), (3.6, 3.2, 3.6), 'wall', bevel=0.05)
            stack(52, -8, 22, 0.6, 0.5, mat='steel')                                   # bleeder / flare stack
        # stoves: quarter covers (dome and shell bands), checkers and combustion chamber inside
        stprof = [(2.9, 0), (2.9, 22), (2.5, 24), (1.7, 25.6), (0.5, 26.4)]
        for i, (x, y, a) in enumerate(STOVES):
            with ctx(asset=a):
                box((x, y, -0.2), (6.8, 6.8, 0.6), 'concrete', bevel=0.05)
                quarters((x, y, 0.4), stprof, 'shell', seg=32, bands=[(0, 8, 'stv_low'), (8, 18, 'stv_mid'), (18, 26.4, 'stv_dome')])
                for z in (6, 12, 18):
                    quarters((x, y, 0.4), [(2.96, z), (2.96, z + 0.3)], 'struct', seg=32)
                with ctx(cut='inner'):
                    lathe((x + 0.55, y, 0.4), [(2.15, 0.6), (2.15, 20.5), (0.0, 20.5)], 'checker', seg=24, heat='stv_mid')
                    for z in range(2, 20, 2):
                        lathe((x + 0.55, y, 0.4 + z), [(2.18, 0), (2.18, 0.12)], 'brick', seg=24)
                    lathe((x - 1.85, y, 0.4), [(0.75, 0.6), (0.75, 22.4)], 'firebrick', seg=14, heat='stv_dome')
                    lathe((x, y, 0.4), [(0.0, 22.2), (2.6, 22.2), (2.3, 24.0), (1.6, 25.3), (0.0, 25.9)], 'firebrick', seg=24, heat='stv_dome')
                # burner, valves and branches
                cyl((x - 2.9, y, 2.6), (x - 4.6, y, 2.6), 0.6, 'steel', seg=14)
                box((x - 5.2, y, 1.5), (1.2, 1.6, 2.2), 'blue', bevel=0.05)
                pipe([(x, y + 2.9, 11.5), (x, y + 3.8, 11.5)], 0.7, 'brick', seg=12, heat='hb')
                box((x, y + 3.6, 10.6), (1.6, 0.6, 1.8), 'steel', bevel=0.05)                                    # hot blast valve
                pipe([(x + 1.6, y - 2.4, 2.0), (x + 1.6, y - 3.6, 2.0), (x + 1.6, -26, 2.0)], 0.55, 'steel', seg=12, bend=0.6, flow='air')
                platform((x, y), (7.0, 7.0), 22.4, rail=False)
                box((x + 3.2, y + 3.2, 0.4), (0.6, 0.6, 22.0), 'struct', bevel=0.02)
        with ctx(asset='BF-01', heat='hb'):
            pipe([(5, -17.2, 11.5), (bx, -17.2, 11.5), (bx, -12.4, 10.2), (bx, -6.2 - 6.2, 9.6)], 0.8, 'brick', seg=16, bend=2.0, flow='hotair')
        with ctx(asset='BF-01'):
            pipe([(4, -26, 2.0), (26, -26, 2.0), (30, -26, 2.0)], 0.7, 'steel', seg=14, bend=0, flow='air')       # cold blast main
            box((32, -27, 0), (6, 5, 5), 'wall', bevel=0.06)                                              # blower house
            box((32, -27, 5), (6.4, 5.4, 0.3), 'roof', bevel=0.03)
        # cast house: platform, shed, runner (hot metal) and the hot metal car
        with ctx(asset='BFH-01'):
            box((33.5, -6, 0), (7, 14, 4.2), 'concrete', bevel=0.06)
            for (dx, dy) in ((-3.3, -6.8), (3.3, -6.8), (3.3, 6.8), (-3.3, 6.8)):
                box((33.5 + dx, -6 + dy, 4.2), (0.5, 0.5, 8), 'struct', bevel=0.02)
            emit(([V((29.6, -13.5, 12.2)), V((37.4, -13.5, 12.2)), V((37.4, 1.5, 13.6)), V((29.6, 1.5, 13.6))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((29.6, 1.5, 13.6)), V((37.4, 1.5, 13.6)), V((37.4, -13.5, 12.2)), V((29.6, -13.5, 12.2))], [(0, 1, 2, 3)], None), 'roof')
            pipe([(bx + 3.4, by, 1.6), (31.2, -6, 4.0), (35.5, -2.6, 4.0)], 0.32, 'melt', seg=8, bend=0.8, heat='hm')
            box((35.0, -6, 4.2), (2.6, 2.0, 1.4), 'dark', bevel=0.05)                                     # mud gun / drill
        with ctx(asset='BF-01'):
            # hot metal rail to the melt shop and a ladle car on it
            for (a, b) in zip(RAIL, RAIL[1:]):
                d = V((b[0] - a[0], b[1] - a[1], 0))
                n = V((-d.y, d.x, 0)).normalized()
                for s in (-0.75, 0.75):
                    duct([(a[0] + n.x * s, a[1] + n.y * s, 0.09), (b[0] + n.x * s, b[1] + n.y * s, 0.09)], 0.12, 0.18, 'steel', bend=0)
            hx, hy = 14, -14
            box((hx, hy, 0.3), (8.6, 2.8, 0.8), 'dark', bevel=0.05)
            for dx in (-3.2, 3.2):
                for dy in (-1.0, 1.0):
                    cyl((hx + dx, hy + dy - 0.15, 0.5), (hx + dx, hy + dy + 0.15, 0.5), 0.45, 'dark', seg=12)
            lathe((hx - 4.0, hy, 2.9), [(0.5, -0.2), (1.4, 1.2), (1.6, 4.0), (1.4, 6.8), (0.5, 8.2)], 'brick', ax=(1, 0, 0), seg=20, cap0=True, cap1=True, heat='hmcar')
            box((hx, hy, 1.1), (2.4, 2.4, 0.6), 'dark', bevel=0.05)
        # pulverised coal injection
        with ctx(asset='PCI-01'):
            lathe((13, -4, 0), [(0.4, 3.2), (2.0, 6.0), (2.0, 16.0), (1.6, 16.8), (0.6, 17.2)], 'white', seg=24, cap0=True, cap1=True)
            legs(13, -4, 1.7, 6.2, n=4, w=0.4)
            box((13, -4, 0), (5, 5, 0.3), 'concrete', bevel=0.03)
            box((13, 1.6, 0), (5, 4, 4.4), 'wall', bevel=0.06)
            box((13, 1.6, 4.4), (5.4, 4.4, 0.3), 'roof', bevel=0.03)
            pipe([(13, -4, 2.8), (13, -4, 1.0), (16, -4.5, 1.0), (19.6, -5, 9.4)], 0.14, 'dark', seg=8, bend=0.6, flow='coal')


# ================================================================ melt shop: EAF, LF, ladles, fume extraction
def melt_shop():
    ex, ey = EAF
    with ctx(unit='eaf'):
        hall(SHOP[0], SHOP[1], SHOP[2], SHOP[3], SHOP[4], 'eaf', door=(-8, 7, 9, 1), crane_x=-33)
        # EAF bay operating floor
        with ctx(asset=None):
            box((-24, -21, 0), (30, 22, 0.15), 'concrete2', bevel=0)
        with ctx(asset='EAF-01'):
            box((ex, ey, 0), (12, 12, 2.2), 'concrete', bevel=0.08)                                    # furnace pit wall
            box((ex, ey, 2.2), (11, 11, 0.3), 'struct', bevel=0.03)                                    # working platform
            # hearth (bowl) stays; upper shell of water-cooled panels and the roof are covers
            lathe((ex, ey, 0), [(2.6, 1.6), (3.3, 2.2), (3.6, 4.0)], 'shell', seg=36, cap0=True, heat='eaf_low')
            quarters((ex, ey, 0), [(3.6, 4.0), (3.8, 6.2)], 'panel_w', seg=36, heat='eaf_upper')
            for z in (4.6, 5.3, 6.0):
                quarters((ex, ey, 0), [(3.86, z), (3.86, z + 0.18)], 'shell', seg=36)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1), heat='eaf_roof'):
                lathe((ex, ey, 0), [(4.0, 6.2), (3.6, 6.75), (2.2, 7.7)], 'panel_w', seg=36)
                lathe((ex, ey, 0), [(2.2, 7.7), (1.2, 8.1), (0.0, 8.2)], 'firebrick', seg=24)
                lathe((ex, ey, 0), [(4.05, 6.05), (4.05, 6.35)], 'shell', seg=36)
            # inside: bath, slag, scrap still melting, lining
            with ctx(cut='inner'):
                lathe((ex, ey, 0), [(0.0, 3.3), (3.45, 3.3), (3.45, 4.0), (0.0, 4.0)], 'melt', seg=36, heat='bath')
                lathe((ex, ey, 0), [(3.55, 4.0), (3.7, 6.1)], 'brick', seg=36, heat='eaf_upper')
                for k in range(9):
                    t = k * 0.9 + 0.3
                    r = 2.2 + 0.6 * math.sin(k * 1.7)
                    emit(g_icosphere((ex + math.cos(t) * r, ey + math.sin(t) * r, 4.2), 0.55 + 0.2 * (k % 3), 1, 0.7), 'scrap', heat='eaf_upper')
            # electrodes, arms, masts, flexible cables, transformer vault
            for k, (x, y) in enumerate(EL):
                cyl((x, y, 4.6), (x, y, 14.6), 0.36, 'graphite', seg=14)
                for z in range(6, 14, 2):
                    cyl((x, y, z), (x, y, z + 0.08), 0.37, 'dark', seg=14)
                z = 12.4 + k * 0.8
                box((x, y, z), (0.9, 0.9, 0.6), 'copper', bevel=0.05)
                duct([(x, y, z + 0.3), (ex - 6.2, y, z + 0.3)], 0.7, 0.55, 'copper', bend=0)
                box((ex - 6.2, y, 2.5), (0.9, 0.9, z + 0.8 - 2.5), 'shell', bevel=0.04)
                pipe([(ex - 9.0, ey + (y - ey) * 0.5, 7.8), (ex - 7.5, y, z - 1.4), (ex - 6.6, y, z + 0.1)], 0.16, 'copper', seg=8, bend=1.2)
            with ctx(cut='cover', panel=new_panel(), n=(-1, 0, 0)):
                box((ex - 11.4, ey, 0), (5, 8, 9), 'wall', bevel=0.08)
            box((ex - 11.4, ey, 9), (5.4, 8.4, 0.35), 'roof', bevel=0.04)
            transformer((ex - 11.6, ey, 0), 1.6, rot=PI / 2)
            # 4th hole duct (water-cooled elbow) and DRI bunker with its chute
            pipe([(ex + 1.5, ey + 1.6, 7.8), (ex + 1.5, ey + 1.6, 12.4), (ex - 4, ey - 0.6, 16.6), (-44.5, -23, 16.6)], 0.85, 'panel_w', seg=16, bend=2.0, flow='gas', asset='FES-01')
            lathe((DRIBIN[0], DRIBIN[1], 0), [(0.4, 11.4), (2.3, 13.8), (2.3, 17.6), (2.0, 17.9)], 'steel', seg=24, cap0=True, cap1=True)
            pipe([(DRIBIN[0], DRIBIN[1], 11.4), (ex + 0.4, ey + 1.6, 8.0)], 0.2, 'dark', seg=8, flow='dri')
            # tapping: EBT side, the ladle under the furnace on its car (LIR-01 scanner looks at its shell)
        with ctx(asset='LIR-01'):
            ladle(LADLE[0], LADLE[1], 0.9, 'ladle_shell', 'lf')
            box((LADLE[0], LADLE[1], 0.1), (5.0, 4.4, 0.8), 'dark', bevel=0.05)
            for (dx, dy) in ((-1.9, -1.8), (1.9, -1.8), (1.9, 1.8), (-1.9, 1.8)):
                cyl((LADLE[0] + dx, LADLE[1] + dy - 0.15, 0.4), (LADLE[0] + dx, LADLE[1] + dy + 0.15, 0.4), 0.32, 'dark', seg=10)
            for y in (LADLE[1] - 1.5, LADLE[1] + 1.5):
                box(((LADLE[0] + LFC[0]) / 2, y, 0.0), (12, 0.14, 0.12), 'steel', bevel=0)
            # IR scanner on its post
            box((LADLE[0] + 3.4, LADLE[1] - 3.4, 0), (0.25, 0.25, 6.2), 'struct', bevel=0)
            box((LADLE[0] + 3.0, LADLE[1] - 3.0, 6.0), (0.7, 0.5, 0.5), 'dark', bevel=0.05)
        with ctx(asset='LF-01'):
            ladle(LFC[0], LFC[1], 0.9, 'ladle_shell', 'lf')
            box((LFC[0], LFC[1], 0.1), (5.0, 4.4, 0.8), 'dark', bevel=0.05)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                lathe((LFC[0], LFC[1], 0), [(2.5, 5.4), (2.4, 5.9), (1.2, 6.7), (0.0, 6.9)], 'panel_w', seg=28, heat='lf_roof')
            for dx in (-0.6, 0, 0.6):
                cyl((LFC[0] + dx, LFC[1] + (0.3 if dx == 0 else -0.2), 4.4), (LFC[0] + dx, LFC[1] + (0.3 if dx == 0 else -0.2), 12.4), 0.24, 'graphite', seg=12)
            box((LFC[0] + 2.6, LFC[1], 2.0), (0.8, 0.8, 10.8), 'shell', bevel=0.04)
            duct([(LFC[0], LFC[1], 11.4), (LFC[0] + 2.6, LFC[1], 11.4)], 2.0, 0.5, 'copper', bend=0)
            box((LFC[0] + 5.6, LFC[1], 0), (3.6, 4.2, 5.2), 'wall', bevel=0.06)
            transformer((LFC[0] + 5.6, LFC[1] - 4.6, 0), 0.9)
            pipe([(LFC[0], LFC[1] + 1.6, 6.6), (LFC[0], LFC[1] + 3.6, 12.0), (LFC[0] - 6, -31, 15.8), (-30, -31, 16.0), (-44.5, -25.0, 16.0)], 0.5, 'steel', seg=12, bend=1.6, flow='gas', asset='FES-01')
        with ctx(asset='SCAM-01'):
            # scrap bucket on its stand and the grading camera over it
            lathe((BUCKET[0], BUCKET[1], 0.6), [(1.5, 0), (1.95, 2.8), (2.0, 3.1)], 'shell', seg=24, cap0=True)
            lathe((BUCKET[0], BUCKET[1], 0.6), [(0.0, 2.6), (1.9, 2.7)], 'scrap', seg=24)
            for k in range(5):
                t = k * 1.3
                emit(g_icosphere((BUCKET[0] + math.cos(t) * 0.9, BUCKET[1] + math.sin(t) * 0.9, 3.4), 0.45, 1, 0.7), 'scrap')
            box((BUCKET[0], BUCKET[1], 0), (3.6, 3.6, 0.6), 'dark', bevel=0.04)
            box((BUCKET[0] - 2.6, BUCKET[1], 0), (0.25, 0.25, 9.0), 'struct', bevel=0)
            box((BUCKET[0] - 2.2, BUCKET[1], 8.8), (0.9, 0.5, 0.5), 'dark', bevel=0.05)
        # fume extraction: duct, spark arrestor, bag house, ID fan and stack
        with ctx(asset='FES-01', heat='fes'):
            pipe([(-44.5, -23, 16.6), (-48, -23, 16.6), (-48, -23, 12.2)], 0.85, 'steel', seg=16, bend=1.2, flow='gas')
            lathe((-48, -30.5, 0), [(0.4, 2.0), (1.6, 4.0), (1.6, 9.0), (0.6, 9.8)], 'casing', seg=20, cap0=True, cap1=True)
            box((-49, -24, 0), (7.6, 11.6, 0.4), 'concrete', bevel=0.03)
            for k in range(4):
                y = -28.2 + k * 2.8
                box((-49, y, 4.6), (6.6, 2.6, 6.0), 'casing', bevel=0.06)
                emit(g_frustum_rect((-49, y, 2.4), (0.6, 0.6), (6.4, 2.4), 2.2), 'casing')
                box((-49, y, 10.6), (6.0, 2.2, 0.5), 'steel', bevel=0.03)
            for (dx, dy) in ((-3, -29.4), (3, -29.4), (3, -18.6), (-3, -18.6)):
                box((-49 + dx, dy, 0.4), (0.5, 0.5, 4.2), 'struct', bevel=0.02)
            platform((-49, -24), (8.0, 12.0), 11.2)
            fan_centrifugal((-49, -16.0, 0), PI, 1.3, 'yellow')
            duct([(-49, -18.4, 6), (-49, -17.0, 3.4)], 1.3, 1.3, 'casing', bend=0.6, flow='gas')
            stack(-49, -11.6, 30, 1.25, 0.95, heat='fes')
            duct([(-49, -14.6, 3.0), (-49, -12.9, 3.0)], 1.2, 1.2, 'casing', bend=0)
        # scrap yard by the melt shop: piles, truck, magnet crane gantry
        with ctx(unit='eaf', asset='SCAM-01'):
            pile(-62, -4, 16, 9, 4.2, 'scrap', 0.5)
            pile(-62, -16, 12, 7, 3.4, 'scrap', 1.5)
            for y in (-24, 1):
                box((-62, y, 0), (22, 0.6, 0.4), 'concrete', bevel=0)
            for x in (-72, -52):
                for y in (-24, 1):
                    box((x, y, 0), (0.6, 0.6, 11), 'struct', bevel=0.02)
                beam((x, -24, 11), (x, 1, 11), 0.8, 'struct')
            box((-62, -10, 11), (21, 2.2, 1.2), 'yellow', bevel=0.06)
            box((-62, -10, 9.4), (2.4, 2.4, 1.6), 'yellow', bevel=0.05)
            cyl((-62, -10, 9.4), (-62, -10, 4.2), 0.05, 'dark', seg=6)
            cyl((-62, -10, 4.2), (-62, -10, 3.8), 0.8, 'dark', seg=16)
        with ctx(unit='eaf'):
            truck_((-54, -36), PI / 2, 'orange')


def ladle(x, y, z0, heat_shell, heat_steel, r=2.0, h=3.4, trunnion=True):
    """Steel ladle: shell (quarter covers), lining and steel inside, rim, trunnions."""
    prof = [(r * 0.8, z0), (r, z0 + 0.3), (r * 1.08, z0 + h)]
    quarters((x, y, 0), prof, 'shell', seg=28, heat=heat_shell)
    lathe((x, y, 0), [(0.0, z0), (r * 0.8, z0)], 'shell', seg=28)
    lathe((x, y, 0), [(r * 1.08, z0 + h), (r * 1.15, z0 + h), (r * 1.15, z0 + h + 0.25), (r * 0.9, z0 + h + 0.25)], 'shell', seg=28)
    lathe((x, y, 0), [(r * 0.9, z0 + h + 0.24), (0.0, z0 + h + 0.24)], 'melt', seg=28, heat=heat_steel)        # steel surface
    with ctx(cut='inner'):
        lathe((x, y, 0), [(r * 0.62, z0 + 0.3), (r * 0.86, z0 + h)], 'brick', seg=28, heat=heat_shell)
        lathe((x, y, 0), [(0.0, z0 + 0.35), (r * 0.62, z0 + 0.35), (r * 0.86, z0 + h + 0.2), (0.0, z0 + h + 0.2)], 'melt', seg=28, heat=heat_steel)
    if trunnion:
        for s in (-1, 1):
            cyl((x + s * r * 1.04, y, z0 + h * 0.66), (x + s * (r * 1.04 + 0.45), y, z0 + h * 0.66), 0.28, 'steel', seg=12)
            box((x + s * r * 1.03, y, z0 + h * 0.5), (0.25, 0.9, 1.0), 'shell', bevel=0.03)


def truck_(at, rot, col):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.5), (9.0, 2.5, 0.4), 'dark', bevel=0.04)
        box((3.6, 0, 0.9), (2.0, 2.5, 2.3), col, bevel=0.15)
        box((4.4, 0, 2.2), (0.06, 2.1, 0.8), 'glass', bevel=0)
        emit(g_frustum_rect((-1.0, 0, 0.9), (6.0, 2.2), (6.6, 2.5), 1.6), 'struct')
        emit(g_prism([(-3.9, -1.0, 2.5), (1.9, -1.0, 2.5), (1.9, 1.0, 2.5), (-3.9, 1.0, 2.5)], 0.5), 'scrap')
        for dx in (-3.2, -2.0, 3.6):
            cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'dark', seg=12)


# ================================================================ induction furnace bay (IF-01, IFC-01)
def induction():
    with ctx(unit='eaf'):
        x0, y0, x1, y1, h = -76, -50, -58, -36, 11
        hall(x0, y0, x1, y1, h, 'eaf', crane_x=-72)
        with ctx(asset='IF-01'):
            box((-67, -43, 0), (16, 12, 0.15), 'concrete2', bevel=0)
            box((-67, -41.5, 0), (13, 5, 3.0), 'concrete', bevel=0.06)          # furnace platform
            platform((-67, -41.5), (13, 5), 3.0)
            for x in (-70.5, -63.5):
              with xf((0, 0, 2.6)):
                # furnace body: yoke cage (cover, faces the camera), coil and crucible inside
                for q in range(4):
                    a0 = q * PI / 2 + PI / 4
                    mid = a0 + PI / 4
                    lathe((x, -41.5, 0), [(1.7, 0.6), (1.7, 3.6)], 'shell', seg=24, a0=a0, a1=a0 + PI / 2, cut='cover', panel=new_panel(), n=(math.cos(mid), math.sin(mid), 0), heat='if_shell')
                lathe((x, -41.5, 0), [(1.75, 3.6), (1.75, 3.85), (1.2, 3.85)], 'dark', seg=24)
                lathe((x, -41.5, 0), [(0.0, 3.7), (1.1, 3.7)], 'melt', seg=24, heat='if_melt')
                with ctx(cut='inner'):
                    for k in range(9):
                        lathe((x, -41.5, 0.9 + k * 0.3), [(1.45, 0), (1.55, 0.06), (1.55, 0.18), (1.45, 0.24)], 'copper', seg=24, heat='if_coil')
                    lathe((x, -41.5, 0), [(1.05, 0.7), (1.15, 3.6)], 'firebrick', seg=24, heat='if_melt')
                    lathe((x, -41.5, 0), [(0.0, 0.8), (1.0, 0.8), (1.1, 3.4), (0.0, 3.4)], 'melt', seg=24, heat='if_melt')
                for s in (-1, 1):
                    box((x + s * 1.9, -41.5, 0.3), (0.4, 0.8, 3.2), 'housing', bevel=0.03)
                pipe([(x, -43.2, 1.8), (x, -45.6, 1.8), (-67, -45.6, 1.8)], 0.12, 'copper', seg=8, bend=0.5, flow='power')
            # power supply panels (VIP) along the wall
            for k in range(6):
                box((-74 + k * 1.3, -48.6, 0.15), (1.2, 0.9, 2.3), 'white', bevel=0.03)
            transformer((-61, -47, 0.15), 0.8)
        with ctx(asset='IFC-01'):
            # cooling water skid outside: plate heat exchanger, pumps, expansion tank, dry cooler fans
            box((-66, -54.5, 0), (12, 5.6, 0.3), 'concrete', bevel=0.03)
            box((-70, -54.5, 0.3), (2.0, 1.0, 2.2), 'steel', bevel=0.04)
            for k in range(4):
                box((-70, -54.5 + (k - 1.5) * 0.24, 0.5), (1.8, 0.06, 1.8), 'dark', bevel=0)
            for k in range(2):
                pump_v((-66.4 + k * 2.2, -55.6, 0.3), 0.8, 'teal')
            lathe((-61.6, -53.6, 0.3), [(0.0, 0.8), (0.7, 1.0), (0.7, 3.2), (0.0, 3.4)], 'white', seg=20)
            legs(-61.6, -53.6, 0.5, 1.0, n=3, w=0.15)
            pipe([(-70, -53.8, 1.6), (-70, -50.6, 1.6), (-70.5, -50.2, 1.6), (-70.5, -43.2, 1.6)], 0.18, 'pipe_w', seg=8, bend=0.5, flow='water', heat='if_cw')
            pipe([(-64.6, -55.6, 1.0), (-63.5, -51.0, 1.0), (-63.5, -43.2, 1.0)], 0.18, 'pipe_w', seg=8, bend=0.5, flow='water', heat='if_cw')
            box((-66, -59.5, 0), (10, 3.4, 2.8), 'struct', bevel=0.04)          # dry cooler
            for k in range(3):
                lathe((-69.2 + k * 3.2, -59.5, 2.8), [(1.35, 0), (1.35, 0.4)], 'casing', seg=20)
                with ctx(spin='y:3.0', origin=(-69.2 + k * 3.2, -59.5, 3.0), name=f'IFC-01.fan{k}'):
                    cyl((-69.2 + k * 3.2, -59.5, 2.85), (-69.2 + k * 3.2, -59.5, 3.1), 0.22, 'dark', seg=10)
                    for b in range(5):
                        emit(_fanblade((-69.2 + k * 3.2, -59.5, 3.0), b * 2 * PI / 5, 0.2, 1.25, 0.32), 'steel')


# ================================================================ casting bay: 4-strand billet caster (CCM-01, BCAM-01)
def caster():
    tx, ty = TURRET
    with ctx(unit='cast'):
        with ctx(asset=None):
            box((-23, -47, 0), (36, 24, 0.15), 'concrete2', bevel=0)
        with ctx(asset='CCM-01'):
            # casting floor on columns
            box((-14, -41.4, 7.0), (16, 3.2, 0.4), 'concrete', bevel=0.05)
            for x in (-21.5, -14, -6.5):
                for y in (-40.2, -42.6):
                    box((x, y, 0), (0.8, 0.8, 7.0), 'concrete', bevel=0.04)
            platform((-14, -41.4), (16, 3.2), 7.4)
            # ladle turret: column, arms, ladle in cast position and one waiting
            lathe((tx, ty, 0), [(2.2, 0), (2.2, 0.6), (1.4, 0.8), (1.2, 8.6), (1.6, 9.2), (1.6, 9.8)], 'housing', seg=28, cap1=True)
            for s in (-1, 1):
                box((tx, ty + s * 3.0, 9.2), (1.6, 5.6, 0.7), 'housing', bevel=0.05)
                for dx in (-2.3, 2.3):
                    box((tx + dx, ty + s * 5.5, 8.8), (0.5, 0.9, 1.6), 'housing', bevel=0.04)
            ladle(tx, ty - 5.5, 9.2, 'ladle_shell', 'cast_ladle', r=2.0, h=3.4)
            ladle(tx, ty + 5.5, 9.2, 'ladle_shell', 'cast_ladle', r=2.0, h=3.4)
            cyl((tx, ty - 5.5, 9.2), (tx, ty - 5.5, 8.6), 0.12, 'graphite', seg=8)              # shroud
            # tundish with lid (cover), steel inside, stopper rods
            with ctx(heat='tundish'):
                emit(g_frustum_rect((tx, TUND_Y, 7.4), (9.0, 1.4), (10.0, 2.2), 1.4), 'shell')
                with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                    box((tx, TUND_Y, 8.8), (10.2, 2.4, 0.3), 'firebrick', bevel=0.04)
                with ctx(cut='inner'):
                    box((tx, TUND_Y, 8.0), (9.4, 1.8, 0.75), 'melt', bevel=0)
            for x in STRANDS:
                cyl((x, TUND_Y, 8.6), (x, TUND_Y, 10.4), 0.09, 'graphite', seg=8)
                box((x, TUND_Y - 0.6, 10.2), (0.4, 0.4, 0.4), 'dark', bevel=0.03)
            box((tx, TUND_Y + 2.2, 7.4), (11, 1.2, 0.6), 'yellow', bevel=0.04)                 # tundish car
            # strands: mould, spray chamber (cover), strand (hot, inside), withdrawal straighteners, run-out, torch
            R, zm = 5.2, 6.4
            for i, x in enumerate(STRANDS):
                box((x, TUND_Y, zm), (1.0, 1.0, 1.0), 'panel_w', bevel=0.05, cut='cover', panel=new_panel())  # mould housing
                box((x, TUND_Y, zm), (0.16, 0.16, 1.0), 'melt', bevel=0, cut='inner', heat='mould')
                arc = [(x, TUND_Y - R + R * math.cos(t * PI / 2 / 8), zm - R * math.sin(t * PI / 2 / 8)) for t in range(9)]
                arc = arc + [(x, TUND_Y - R - 9.5, zm - R)]
                pts = [(p[0], p[1] - 0.0, p[2]) for p in arc]
                # billet strand (hot, with flow along the line): visible between the straighteners, inside the spray chamber
                emit(g_sweep(pts, 0.14, hw=(0.13, 0.13), bend=0.01), 'hotbar', heat='strand', flow='steel')
                # spray chamber over the curved part
                with ctx(cut='cover', panel=new_panel()):
                    emit(g_sweep([(x, TUND_Y - 0.2, zm - 0.6), (x, TUND_Y - 1.4, zm - 2.6), (x, TUND_Y - 3.2, zm - 4.4), (x, TUND_Y - 5.4, zm - 5.6)], 0.5, hw=(0.42, 0.55), bend=1.4), 'clad')
                # roller segments along the arc and the straight run
                for t in range(2, 9):
                    p = arc[t]
                    box((x, p[1], p[2] - 0.35), (0.7, 0.3, 0.2), 'dark', bevel=0)
                for k in range(3):
                    yy = TUND_Y - R - 1.2 - k * 1.6
                    box((x, yy, zm - R - 0.55), (1.1, 1.0, 0.35), 'housing', bevel=0.03)
                    box((x, yy, zm - R + 0.25), (1.1, 1.0, 0.45), 'housing', bevel=0.03)
                    cyl((x, yy, zm - R + 0.95), (x, yy, zm - R + 1.6), 0.15, 'steel', seg=8)
                box((x, TUND_Y - R - 7.0, zm - R - 0.55), (1.0, 2.0, 0.35), 'dark', bevel=0.02)   # torch cut machine
                box((x, TUND_Y - R - 7.0, zm - R + 0.3), (0.9, 1.0, 0.7), 'orange', bevel=0.04)
            # strand frames and mould water lines
            for y in (TUND_Y - R - 1.2, TUND_Y - R - 7.0):
                box((-14, y, 0), (12, 0.5, zm - R - 0.55), 'struct', bevel=0.02)
            for x in (-20, -8):
                beam((x, TUND_Y + 0.6, 0), (x, TUND_Y + 0.6, 7.0), 0.5, 'struct')
            pipe([(-24, -40.5, 0.6), (-21, -40.5, 0.6), (-21, TUND_Y + 1.0, 6.9), (-8.5, TUND_Y + 1.0, 6.9)], 0.22, 'pipe_w', seg=10, bend=0.8, flow='water')
            box((-26, -40, 0), (4, 4, 3.6), 'wall', bevel=0.05)                                 # mould water pump house
            # run-out roller table and transfer to the cooling bed
            y_out = TUND_Y - R - 13.2
            for x in STRANDS:
                box((x, y_out + 1.8, 0), (1.2, 5.0, 0.55), 'struct', bevel=0.02)
        # cooling bed with billets and the billet surface camera gantry (BCAM-01)
        with ctx(asset='BCAM-01'):
            box((-27, -58.0, 0), (15, 3.6, 0.5), 'struct', bevel=0.02)
            for k in range(14):
                box((-33.8 + k * 1.05, -58.0, 0.5), (0.12, 3.4, 0.25), 'dark', bevel=0)
            for k in range(9):
                emit(g_box((-33.0 + k * 1.3, -58.0, 0.75), (0.16, 3.2, 0.16), 0), 'hotbar' if k > 5 else 'billet', heat='billet_bed')
            for x in (-34.6, -19.4):
                box((x, -58.0, 0), (0.3, 0.3, 5.0), 'yellow', bevel=0)
            box((-27, -58.0, 4.8), (15.4, 0.4, 0.4), 'yellow', bevel=0)
            for k in range(3):
                box((-31 + k * 4, -58.0, 4.4), (0.5, 0.4, 0.4), 'dark', bevel=0.03)
        with ctx(asset='CCM-01'):
            box((-14, -58.0, 0), (12, 1.6, 0.55), 'struct', bevel=0.02)
            # billet transfer table out of the hall to the reheating furnace charging side
            for k in range(16):
                box((-38.0, -59.0 - k * 0.6, 0), (1.4, 0.18, 0.6), 'dark', bevel=0)
            box((-38.0, -63.5, 0), (1.6, 10.0, 0.3), 'struct', bevel=0.02)


# ================================================================ bar mill: RHF, stands, QTB, cooling bed, bundling
def mill():
    x0, y0, x1, y1, h = MILL
    with ctx(unit='mill'):
        hall(x0, y0, x1, y1, h, 'mill', crane_x=24)
        with ctx(asset=None):
            box(((x0 + x1) / 2, MY, 0), (x1 - x0 - 1, y1 - y0 - 1, 0.15), 'concrete2', bevel=0)
            # mill line roller table and the pulpit
            box(((RHF[1] + 86) / 2, MY, 0), (86 - RHF[1], 1.2, 0.55), 'struct', bevel=0.02)
            box((22, -66.6, 0), (6, 2.6, 3.2), 'struct', bevel=0.03)
            box((22, -66.6, 3.2), (6, 2.6, 2.6), 'white', bevel=0.08)
            box((22, -67.95, 3.6), (5.4, 0.08, 1.8), 'glass', bevel=0)
        # ---- walking beam reheating furnace
        fx0, fx1 = RHF
        fl = fx1 - fx0
        zones = [('rhf_pre', fx0, fx0 + fl * 0.4), ('rhf_heat', fx0 + fl * 0.4, fx0 + fl * 0.75), ('rhf_soak', fx0 + fl * 0.75, fx1)]
        with ctx(asset='RHF-01'):
            box(((fx0 + fx1) / 2, MY, 0), (fl + 1.0, 11.0, 1.4), 'concrete', bevel=0.06)
            for hk, a, b in zones:
                for (c, s, n) in ((((a + b) / 2, MY - 4.6, 1.4), (b - a, 0.5, 5.4), (0, -1, 0)), (((a + b) / 2, MY + 4.6, 1.4), (b - a, 0.5, 5.4), (0, 1, 0))):
                    pid = new_panel()
                    box(c, s, 'shell', bevel=0.04, cut='cover', panel=pid, n=n, heat=hk)
                    k = 0
                    while a + 1.0 + k * 2.2 < b:
                        box((a + 1.0 + k * 2.2, c[1] + n[1] * 0.3, 1.4), (0.3, 0.2, 5.4), 'struct', bevel=0, cut='cover', panel=pid, n=n)
                        k += 1
                    # burners along both side walls
                    for kk in range(int((b - a) / 3)):
                        bx_ = a + 1.5 + kk * 3
                        cyl((bx_, c[1] + n[1] * 0.25, 5.6), (bx_, c[1] + n[1] * 1.4, 5.6), 0.28, 'dark', seg=10)
                        cyl((bx_, c[1] + n[1] * 1.4, 5.6), (bx_, c[1] + n[1] * 1.4, 7.4), 0.12, 'steel', seg=6)
                with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                    box(((a + b) / 2, MY, 6.8), (b - a, 9.8, 0.7), 'firebrick', bevel=0.05, heat=hk)
                    for k in range(int((b - a) / 2.5) + 1):
                        box((a + 0.3 + k * 2.5, MY, 7.5), (0.3, 9.9, 0.4), 'struct', bevel=0)
                with ctx(cut='inner'):
                    box(((a + b) / 2, MY, 1.4), (b - a, 8.8, 0.4), 'brick', bevel=0, heat=hk)
                    box(((a + b) / 2, MY + 4.25, 1.4), (b - a, 0.3, 5.0), 'brick', bevel=0, heat=hk)
                    k = 0
                    while a + 0.4 + k * 0.55 < b - 0.2:
                        emit(g_box((a + 0.4 + k * 0.55, MY, 3.3), (0.16, 7.0, 0.16), 0), 'hotbar' if hk != 'rhf_pre' else 'billet', heat=hk)
                        k += 1
            with ctx(cut='inner'):
                for yy in (MY - 2.4, MY - 0.8, MY + 0.8, MY + 2.4):
                    box(((fx0 + fx1) / 2, yy, 1.8), (fl - 0.4, 0.3, 1.5), 'steel', bevel=0, heat='rhf_heat')   # walking and fixed beams
            # charging table, discharge extractor door, recuperator and stack outside the hall
            box((fx0 - 1.2, MY, 1.4), (1.2, 7.4, 3.2), 'shell', bevel=0.05)
            box((fx1 + 0.8, MY, 1.4), (1.2, 2.4, 3.0), 'dark', bevel=0.05)
            duct([(fx0 + 2.0, MY + 4.0, 7.2), (fx0 + 2.0, MY + 4.0, 10.6), (fx0 + 2.0, -84, 10.6), (fx0 + 2.0, -88, 6.0)], 1.6, 1.6, 'casing', bend=1.6, flow='gas', heat='rhf_flue')
            box((fx0 + 2.0, -89.5, 0), (3.6, 3.6, 6.0), 'clad', bevel=0.06, heat='rhf_flue')
            stack(fx0 + 6.5, -89.5, 36, 1.4, 1.05, heat='rhf_flue')
            duct([(fx0 + 3.8, -89.5, 3.0), (fx0 + 5.2, -89.5, 3.0)], 1.0, 1.0, 'casing', bend=0)
            fan_centrifugal((fx0 + 11, -88.6, 0), 0, 1.0, 'blue')
            pipe([(fx0 + 11.85, -88.6, 3.3), (fx0 + 11.85, -88.6, 9.6), (fx0 + 11.85, -78.4, 9.6), (fx0 + 11.85, -78.4, 7.6)], 0.5, 'clad', seg=12, bend=1.0, flow='hotair')
        # ---- the hot bar through the mill (sections shrink stand by stand)
        with ctx(asset='RS-01', heat='bar_r'):
            emit(g_sweep([(fx1 + 0.8, MY, 1.2), (STANDS[5][1] + 1.4, MY, 1.2)], 0.11, seg=8), 'hotbar')
        with ctx(asset='IS-01', heat='bar_i'):
            emit(g_sweep([(STANDS[5][1] + 1.4, MY, 1.2), (STANDS[11][1] + 1.4, MY, 1.2)], 0.075, seg=8), 'hotbar')
        with ctx(asset='FS-01', heat='bar_f'):
            emit(g_sweep([(STANDS[11][1] + 1.4, MY, 1.2), (61, MY, 1.2)], 0.05, seg=8), 'hotbar')
        # ---- stands: housings, rolls (spin), spindles, gearboxes and motors on the drive side
        for i, (a, x, kind) in enumerate(STANDS):
            k = i % 6
            sz = 1.15 - 0.25 * (i // 6)
            rr = 0.42 * sz
            with ctx(asset=a):
                box((x, MY, 0), (1.8 * sz + 0.6, 3.8 * sz + 1.0, 0.55), 'dark', bevel=0.03)                     # soleplate
                if kind == 'H':
                    for sy in (-1, 1):
                        box((x, MY + sy * 1.35 * sz, 0.55), (1.3 * sz, 0.5 * sz, 3.5 * sz), 'housing', bevel=0.05)
                    box((x, MY, 0.55 + 3.5 * sz), (1.3 * sz, 3.2 * sz, 0.5 * sz), 'housing', bevel=0.05)
                    for zc, sgn in ((1.2 - rr - 0.02, 1), (1.2 + rr + 0.02, -1)):
                        with ctx(spin=f'z:{3.0 * sgn}', origin=(x, MY, zc), name=f'{a}.roll{i}{sgn}'):
                            cyl((x, MY - 1.1 * sz, zc), (x, MY + 1.1 * sz, zc), rr, 'roll', seg=20)
                            for g in (-0.5, 0, 0.5):
                                lathe((x, MY + g * sz, zc), [(rr + 0.01, -0.05), (rr + 0.01, 0.05)], 'dark', ax=(0, 1, 0), seg=20)
                    # spindles to the pinion stand and gearbox
                    for zc in (1.2 - rr - 0.02, 1.2 + rr + 0.02):
                        cyl((x, MY + 1.1 * sz, zc), (x, MY + 3.4, 1.4), 0.12 * sz + 0.04, 'steel', seg=10)
                    box((x, MY + 3.9, 0.3), (1.4 * sz + 0.2, 1.2, 2.2), 'dark', bevel=0.05)
                    gx = MY + 5.2
                else:
                    # vertical stand: rolls on a vertical axis, drive from above
                    for sx in (-1, 1):
                        box((x + sx * 1.0 * sz, MY, 0.55), (0.45 * sz, 1.6 * sz, 3.0 * sz), 'housing', bevel=0.05)
                    box((x, MY, 0.55 + 3.0 * sz), (2.4 * sz, 1.6 * sz, 0.5 * sz), 'housing', bevel=0.05)
                    for sy, sgn in ((-1, 1), (1, -1)):
                        yc = MY + sy * (rr + 0.02)
                        with ctx(spin=f'y:{3.0 * sgn}', origin=(x, yc, 1.2), name=f'{a}.roll{i}{sgn}'):
                            cyl((x, yc, 0.6), (x, yc, 2.2 * sz + 0.4), rr, 'roll', seg=20)
                    box((x, MY, 0.55 + 3.5 * sz), (1.2, 1.2, 1.2), 'dark', bevel=0.05)
                    motor((x, MY, 1.75 + 3.5 * sz), (0, 0, 1), 1.6 * sz, 0.5 * sz, 'blue')
                    gx = None
                if gx is not None:
                    # gearbox: casing (FS gearboxes open in cutaway: gear pair inside), then the motor
                    gb = (x, gx, 0)
                    box((x, gx, 0), (1.9, 2.0, 0.3), 'concrete', bevel=0.03)
                    with ctx(cut='cover' if a == 'FS-01' else None, panel=new_panel() if a == 'FS-01' else None):
                        box((x, gx, 0.3), (1.6, 1.8, 1.9), 'shell', bevel=0.08)
                    if a == 'FS-01':
                        with ctx(cut='inner'):
                            lathe((x - 0.2, gx, 1.0), [(0.0, -0.3), (0.62, -0.3), (0.62, 0.3), (0.0, 0.3)], 'copper', ax=(0, 1, 0), seg=24)
                            lathe((x + 0.35, gx, 1.75), [(0.0, -0.25), (0.3, -0.25), (0.3, 0.25), (0.0, 0.25)], 'roll', ax=(0, 1, 0), seg=18)
                    cyl((x, gx - 1.0, 1.4), (x, MY + 4.5, 1.4), 0.14, 'steel', seg=10)
                    motor((x, gx + 1.0, 1.3), (0, 1, 0), 1.6 * sz + 0.4, 0.6 * sz + 0.1, 'blue')
                    box((x, gx + 2.0, 0), (1.6, 2.4, 0.65), 'concrete', bevel=0.03)
            if k == 5 and i < 17:
                # crop shear and looper after each group
                with ctx(asset=a):
                    box((x + 1.5, MY, 0.55), (0.9, 2.4, 1.8), 'orange', bevel=0.05)
                    box((x + 1.5, MY - 1.6, 0.55), (0.9, 0.8, 1.0), 'blue', bevel=0.05)
        # mill line camera gantry over the finishing stands
        with ctx(asset='MCAM-01'):
            for yy in (MY - 3.0, MY + 3.0):
                box((41, yy, 0), (0.3, 0.3, 5.6), 'yellow', bevel=0)
            box((41, MY, 5.4), (0.4, 6.4, 0.4), 'yellow', bevel=0)
            for dy in (-1.2, 1.2):
                box((41, MY + dy, 4.9), (0.5, 0.5, 0.5), 'dark', bevel=0.04)
        # ---- QTB (thermex) and the cooling bed
        with ctx(asset=None, unit='mill'):
            box((57, MY, 0.55), (8, 1.4, 1.2), 'steel', bevel=0.06)
            for k in range(4):
                lathe((54 + k * 2, MY, 1.2), [(0.75, 0), (0.75, 0.4)], 'panel_w', ax=(1, 0, 0), seg=16)
            pipe([(54, MY + 3.0, 0.6), (54, MY + 0.8, 1.4), (60, MY + 0.8, 1.4)], 0.18, 'pipe_w', seg=8, bend=0.5, flow='water')
        with ctx(asset='TMT-01', unit='mill'):
            box((74, -70, 0), (22, 10, 0.6), 'struct', bevel=0.03)
            for k in range(36):
                box((63.6 + k * 0.6, -70, 0.6), (0.12, 9.6, 0.35), 'dark', bevel=0)
            for k in range(22):
                emit(g_box((74, -74.4 + k * 0.42, 0.95), (21, 0.06, 0.06), 0), 'hotbar' if k < 6 else 'billet', heat='bed')
            # cold shear, bundling and the bar counting and tag camera
            box((85.6, -72.5, 0), (1.8, 4, 2.2), 'orange', bevel=0.05)
            for k in range(4):
                cyl((79, -66.8, 0.5 + k * 0.62), (86.5, -66.8, 0.5 + k * 0.62), 0.3, 'billet', seg=10)
            for xx in (80, 86):
                box((xx, -68.2, 0), (0.3, 0.3, 4.6), 'yellow', bevel=0)
            box((83, -68.2, 4.4), (6.4, 0.4, 0.4), 'yellow', bevel=0)
            box((83, -68.2, 3.9), (0.6, 0.5, 0.5), 'dark', bevel=0.04)


# ================================================================ utilities: cooling tower (CT-01), compressor house (AC-21)
def utilities():
    with ctx(unit='util'):
        cells = [(38 + 8.4 * k, -96) for k in range(3)]
        with ctx(asset='CT-01', heat='tower'):
            box((46.4, -96, 0), (27, 10, 1.0), 'concrete', bevel=0.08)
            emit(g_box((46.4, -96, 0.9), (26.2, 9.2, 0.12), 0), 'water')
            for i, (x, y) in enumerate(cells):
                pid = new_panel()
                box((x, y, 1.0), (8.2, 8.2, 6.4), 'concrete2', bevel=0.06, cut='cover', panel=pid, n=(0, -1, 0))
                for side in (-1, 1):
                    for k in range(6):
                        box((x, y + side * 4.12, 1.5 + k * 0.42), (7.2, 0.1, 0.18), 'dark', bevel=0, cut='cover', panel=pid, n=(0, -1, 0))
                with ctx(cut='inner'):
                    for k in range(6):
                        box((x, y, 2.4 + k * 0.4), (7.6, 7.6, 0.08), 'tube_eco', bevel=0)
                    for k in range(5):
                        cyl((x - 3.6, y - 3 + k * 1.5, 5.6), (x + 3.6, y - 3 + k * 1.5, 5.6), 0.1, 'pipe_w', seg=6)
                box((x, y, 7.4), (8.4, 8.4, 0.4), 'concrete', bevel=0.05)
                lathe((x, y, 7.8), [(3.2, 0), (3.2, 0.3), (3.0, 0.6), (3.1, 2.2), (3.35, 2.9)], 'casing', seg=32)
                box((x + 1.7, y, 7.8), (0.9, 0.7, 0.8), 'blue', bevel=0.04)
                with ctx(spin='y:2.2', origin=(x, y, 8.8), name=f'CT-01.fan{i}', heat=None):
                    cyl((x, y, 8.5), (x, y, 9.1), 0.45, 'dark', seg=14)
                    for b in range(6):
                        emit(_fanblade((x, y, 8.8), b * PI / 3, 0.45, 2.95, 0.55), 'steel')
            for i in range(2):
                pump_v((34 + i * 3.0, -88.6, 0), 1.2, 'teal')
            pipe([(34.9, -88.6, 1.0), (34.9, -86, 1.0), (30, -86, 1.0), (30, -82.6, 1.0)], 0.4, 'pipe_w', seg=12, bend=1.2, flow='water', heat='cw')
            pipe([(56, -82.6, 1.6), (56, -86, 1.6), (59, -89, 1.6), (59, -91.4, 1.6)], 0.4, 'pipe_w', seg=12, bend=1.2, flow='water', heat='cwh')
        with ctx(asset='AC-21'):
            cx, cy = 12, -96
            box((cx, cy, 0), (14, 9, 0.4), 'concrete', bevel=0.04)
            for (c, s, n) in (((cx, cy - 4.3, 0.4), (14, 0.3, 6), (0, -1, 0)), ((cx, cy + 4.3, 0.4), (14, 0.3, 6), (0, 1, 0)),
                              ((cx - 6.9, cy, 0.4), (0.3, 8.6, 6), (-1, 0, 0)), ((cx + 6.9, cy, 0.4), (0.3, 8.6, 6), (1, 0, 0))):
                pid = new_panel()
                box(c, s, 'wall', bevel=0.04, cut='cover', panel=pid, n=n)
                if abs(n[1]) > 0.5:
                    box((c[0], c[1] + n[1] * 0.18, 3.6), (12, 0.06, 1.4), 'glass', bevel=0, cut='cover', panel=pid, n=n)
            with ctx(cut='cover', panel=new_panel()):
                box((cx, cy, 6.4), (14.6, 9.6, 0.4), 'roof', bevel=0.04)
            for k in range(3):
                x = cx - 4.2 + k * 4.2
                box((x, cy + 0.6, 0.4), (3.0, 2.0, 2.0), 'white', bevel=0.12)
                box((x, cy + 0.6, 2.4), (2.6, 1.8, 0.2), 'housing', bevel=0.03)
                box((x - 0.8, cy - 1.2, 0.4), (1.2, 0.8, 1.2), 'steel', bevel=0.05)
            pipe([(cx - 4.2, cy - 1.6, 1.6), (cx - 4.2, cy - 2.6, 1.6), (cx + 6.0, cy - 2.6, 1.6), (cx + 9.0, cy - 2.6, 1.6)], 0.15, 'steel', seg=8, bend=0.4, flow='air')
            lathe((cx + 9.8, cy - 2.6, 0), [(0.0, 0.5), (0.9, 0.9), (0.9, 5.2), (0.0, 5.6)], 'white', seg=20)
            legs(cx + 9.8, cy - 2.6, 0.7, 0.9, n=3, w=0.15)
            box((cx + 9.8, cy + 1.2, 0), (1.8, 1.4, 2.0), 'steel', bevel=0.06)
            pipe([(cx + 9.8, cy + 1.2, 2.0), (cx + 9.8, cy + 1.2, 4.0), (cx + 9.8, -84, 4.0), (cx + 9.8, -82, 8.0)], 0.12, 'steel', seg=8, bend=0.6, flow='air')
        # main receiving substation for the melt shop
        with ctx(asset=None, unit='util'):
            emit(g_box((-64, 22, 0), (18, 12, 0.12), 0), 'gravel')
            transformer((-68, 22, 0.1), 1.6)
            transformer((-60, 22, 0.1), 1.6)
            for x in (-72, -56):
                box((x, 16.5, 0), (0.4, 0.4, 9), 'steel', bevel=0)
            beam((-72, 16.5, 9), (-56, 16.5, 9), 0.4, 'steel')


# ================================================================ site
def site():
    with ctx(unit='site', asset=None):
        emit(g_box((-2, 9, -0.3), (206, 250, 0.3), 0), 'lawn')
        roads = (((-96, -106), (92, -106), 7), ((-96, 70), (92, 70), 6), ((-96, -106), (-96, 128), 6), ((92, -106), (92, 128), 6),
                 ((-96, 5), (92, 5), 5), ((-96, 128), (92, 128), 5))
        for i, (p0, p1, w) in enumerate(roads):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.12 + 0.01 * i), 0), 'asphalt')
        for i, (x0, y0, x1, y1) in enumerate(((-46, -84, 88, -62), (-80, -60, 0, 1), (0, -32, 56, 26), (-66, 8, 30, 66), (-50, 74, 68, 126), (4, -102, 66, -85))):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.04 + 0.008 * i), 0), 'paving')
        # raw material yard by the pellet plant and DRI kiln
        emit(g_box((-80, 40, 0), (24, 44, 0.07), 0), 'gravel')
        pile(-80, 54, 18, 8, 4.4, 'ore', 0.2)
        pile(-80, 42, 18, 8, 4.0, 'coal', 0.9)
        pile(-80, 30, 18, 8, 3.8, 'ore', 1.7)
        # admin block, parking, gate
        office(64, -50, 86, -36, 10)
        emit(g_box((76, -26, 0), (24, 10, 0.08), 0), 'asphalt')
        cols = ['white', 'housing', 'steel', 'redband', 'white', 'dark', 'steel', 'white', 'housing']
        for k in range(9):
            car((66 + k * 2.6, -26), PI / 2, cols[k])
        box((92, -18, 0), (2.4, 2.4, 3), 'wall', bevel=0.06)
        box((92, -18, 3), (3.0, 3.0, 0.3), 'roof', bevel=0.04)
        # lamp posts along the main road
        for k in range(9):
            x = -88 + k * 22
            cyl((x, -101.6, 0), (x, -101.6, 9), 0.12, 'steel', seg=6)
            box((x, -102.4, 8.9), (0.4, 1.8, 0.2), 'steel', bevel=0)
        tree_row((-100, -113), (96, -113), 11)
        tree_row((-100, 132), (96, 132), 11)
        tree_row((-102, -102), (-102, 124), 11)
        tree_row((98, -102), (98, 124), 11)
        for at in ((66, -56), (74, -56), (82, -56), (86, -44), (70, 12), (78, 12), (86, 12), (72, 60), (80, 48), (86, 30), (76, 36), (-88, -80), (-88, -70), (-80, -92), (-70, -92), (-88, 12), (-80, 12)):
            tree(at)


def build():
    mats()
    site()
    dri()
    pellet()
    coke()
    blast_furnace()
    melt_shop()
    induction()
    caster()
    mill()
    utilities()


# ---------------------------------------------------------------- preview views (eye, target, lens), twin coordinates
VIEWS = {
    'overview': ((-190, -230, 170), (-5, -5, 6), 30),
    'route': ((-120, -95, 75), (-15, 0, 8), 30),
    'melt': ((-2, -2, 46), (-24, -40, 4), 28),
    'mill': ((10, -120, 36), (20, -73, 2), 30),
    'bf': ((70, 10, 40), (22, -10, 14), 30),
    'coke': ((40, 40, 40), (0, 98, 6), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'steel.glb'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
    bpy.context.scene.collection.children.link(col)
    build()
    objs = build_objects(col)
    apply_pivots(objs, col)
    nf = sum(len(o.data.polygons) for o in objs)
    print(f'objects {len(objs)}, faces {nf}')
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
        import render
        render.VIEWS.clear()
        render.VIEWS.update(VIEWS)
        bpy.context.view_layer.update()
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
