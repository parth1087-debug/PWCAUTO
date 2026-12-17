"""Raw material handling system (conveyor demo): the whole RMHS as one 3D twin model, built with Blender (bpy).

    python web/scripts/blender/conveyor.py --out web/public/models/conveyor.glb [--pack] [--renders DIR]

Same layout and asset ids as the old procedural twin (conveyor-twin.jsx, demos/conveyor.js): the wagon tippler WT-01,
belts BC-01, BC-02, BC-05, BC-07 (trunk incline in its gallery), BC-09 (shuttle over the proportioning bins) and BC-12
(to the BF stock house), each with its vision arch VS-xx, idler line IDL-xx and head drive DRV-xx; the stockyard with
the stacker-reclaimer SR-01 (bucket wheel turns), the sinter plant and the hot tray conveyors CHN-01/02 with their tray
vision TRV-01/02. Belt lengths are shortened. Cutaway opens the junction houses, the gallery and the buildings.
"""
import math
import os
import sys
from contextlib import contextmanager

import bpy  # noqa: F401  (loads bmesh for lib)
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from lib import V, box, cyl, lathe, pipe, emit, ctx, xf, g_box  # noqa: E402
from shop_parts import PI, pad, shed, cover, obox, motor, cabinet, camera, handrail, vtank, chimney, run  # noqa: E402

BELTS = [
    dict(b='BC-01', vs='VS-01', idl='IDL-01', drv='DRV-01', pts=[(-54, -30, 1.2), (-32, -30, 7)], u='bc01'),
    dict(b='BC-02', vs='VS-02', idl='IDL-02', drv='DRV-02', pts=[(-28, -28, 8), (-18, -14, 1.4), (36, -14, 1.4)], u='bc02'),
    dict(b='BC-05', vs='VS-05', idl='IDL-05', drv='DRV-05', pts=[(38, -14, 1.2), (50, -14, 7)], u='bc05'),
    dict(b='BC-07', vs='VS-07', idl='IDL-07', drv='DRV-07', pts=[(54, -10, 8), (54, 40, 30)], u='bc07', gal=True),
    dict(b='BC-09', vs='VS-09', idl='IDL-09', drv='DRV-09', pts=[(52, 44, 31), (12, 44, 31)], u='bc09'),
    dict(b='BC-12', vs='VS-12', idl='IDL-12', drv='DRV-12', pts=[(-56, 44, 1.4), (-80, 44, 18)], u='bc12'),
]
W = 1.4   # belt width


@contextmanager
def rot_axis(o, ang, axis='X'):
    """Rotate everything emitted inside about an axis through point o."""
    o = V(o)
    m = Matrix.Translation(o) @ Matrix.Rotation(ang, 4, axis) @ Matrix.Translation(-o)
    lib._stack.append(lib._stack[-1] @ m)
    try:
        yield
    finally:
        lib._stack.pop()


def frame_of(p0, p1):
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    t = d.normalized()
    side = V((-t.y, t.x, 0)).normalized()
    up = t.cross(side) * -1
    if up.z < 0:
        up = -up
    return p0, p1, d, t, side, up


def idler_station(c, side, up, hot):
    """Three-roll troughing idler set and a return roller below."""
    with ctx(heat='idl_hot' if hot else 'idl'):
        cyl(c - side * 0.3, c + side * 0.3, 0.07, 'steel', seg=10)
        for s in (-1, 1):
            a = c + side * s * 0.34
            b = c + side * s * (W / 2 + 0.12) + up * 0.28
            cyl(a, b, 0.07, 'steel', seg=10)
        cyl(c - side * (W / 2 + 0.05) - up * 0.42, c + side * (W / 2 + 0.05) - up * 0.42, 0.06, 'steel', seg=10)
    obox(c - side * (W / 2 + 0.2) - up * 0.12, c + side * (W / 2 + 0.2) - up * 0.12, 0.08, 0.06, 'struct')


def belt_run(B, p0, p1, seg_i, hot_i, gal=False):
    p0, p1, d, t, side, up = frame_of(p0, p1)
    L = d.length
    with ctx(asset=B['b'], unit=B['u']):
        # belt (troughed: flat centre and two raised wings) and the material on it
        emit(lib.g_sweep([p0 + up * 0.08, p1 + up * 0.08], 0.3, hw=(0.3, 0.02), caps=True), 'belt', flow='ore')
        for s in (-1, 1):
            a0 = p0 + side * s * 0.5 + up * 0.18
            a1 = p1 + side * s * 0.5 + up * 0.18
            obox(a0, a1, 0.42, 0.03, 'belt')
        emit(lib.g_sweep([p0 + up * 0.17, p1 + up * 0.17], 0.4, hw=(0.42, 0.09), caps=True), 'ore', flow='ore')
        # return strand and stringers
        obox(p0 - up * 0.48, p1 - up * 0.48, W, 0.02, 'belt')
        for s in (-1, 1):
            obox(p0 + side * s * (W / 2 + 0.22) - up * 0.18, p1 + side * s * (W / 2 + 0.22) - up * 0.18, 0.1, 0.3, 'struct')
        # walkway along one side with handrail on elevated runs
        if not gal and min(p0.z, p1.z) > 2.5:
            ws = side * (W / 2 + 0.85)
            obox(p0 + ws - up * 0.3, p1 + ws - up * 0.3, 0.9, 0.05, 'gravel')
            for k in (0.5, 1.05):
                obox(p0 + side * (W / 2 + 1.28) + up * (k - 0.3), p1 + side * (W / 2 + 1.28) + up * (k - 0.3), 0.04, 0.04, 'yellow')
        # trestles (portal legs) where the belt is off the ground
        if not gal:
            n = max(1, int(L / 6))
            for i in range(n + 1):
                c = p0 + d * (i / n)
                if c.z < 1.0:
                    continue
                for s in (-1, 1):
                    q = c + side * s * (W / 2 + 0.25)
                    box((q.x, q.y, 0), (0.22, 0.22, c.z - 0.45), 'struct', bevel=0.01)
                    box((q.x, q.y, 0), (0.5, 0.5, 0.25), 'concrete2', bevel=0.02)
                obox(c - side * (W / 2 + 0.3) - up * 0.45, c + side * (W / 2 + 0.3) - up * 0.45, 0.16, 0.16, 'struct')
                if c.z > 3:
                    q0 = c - side * (W / 2 + 0.25)
                    q1 = c + side * (W / 2 + 0.25)
                    obox((q0.x, q0.y, 0.4), (q1.x, q1.y, c.z - 0.6), 0.06, 0.06, 'struct')
    # idlers (the hottest one carries its own heat key)
    with ctx(asset=B['idl'], unit=B['u']):
        n = max(3, int(L / 2.4))
        for i in range(n + 1):
            idler_station(p0 + d * (i / n), side, up, seg_i == hot_i[0] and i == hot_i[1](n))


def gallery(B, p0, p1):
    """Enclosed truss gallery over the trunk incline: floor and walkway stay, walls and roof are cutaway covers."""
    p0, p1, d, t, side, up = frame_of(p0, p1)
    L = d.length
    with ctx(unit=B['u'], asset=B['b']):
        obox(p0 - up * 0.75, p1 - up * 0.75, 4.2, 0.18, 'gravel')
        for s in (-1, 1):
            obox(p0 + side * s * 2.1 - up * 0.85, p1 + side * s * 2.1 - up * 0.85, 0.25, 0.4, 'struct')
            obox(p0 + side * s * 2.1 + up * 2.3, p1 + side * s * 2.1 + up * 2.3, 0.2, 0.2, 'struct')
        n = int(L / 3)
        for i in range(n + 1):
            c = p0 + d * (i / n)
            for s in (-1, 1):
                obox(c + side * s * 2.1 - up * 0.7, c + side * s * 2.1 + up * 2.3, 0.15, 0.15, 'struct')
        for s in (-1, 1):
            with cover((s * side.x, s * side.y, 0)):
                obox(p0 + side * s * 2.2 + up * 0.8, p1 + side * s * 2.2 + up * 0.8, 0.06, 3.1, 'wall')
                obox(p0 + side * s * 2.26 + up * 1.6, p1 + side * s * 2.26 + up * 1.6, 0.04, 0.5, 'glass')
        with cover((0, 0, 1)):
            obox(p0 + up * 2.5, p1 + up * 2.5, 4.6, 0.08, 'roof')
        # trestle towers
        nt = max(1, int(L / 12))
        for i in range(nt + 1):
            c = p0 + d * (i / nt) - up * 0.9
            if c.z < 1:
                continue
            for s in (-1, 1):
                for e in (-1, 1):
                    q = c + side * s * 2.0 + t * e * 1.2
                    box((q.x, q.y, 0), (0.3, 0.3, c.z), 'struct', bevel=0.01)
                    box((q.x, q.y, 0), (0.7, 0.7, 0.3), 'concrete2', bevel=0.02)
                q0 = c + side * s * 2.0 - t * 1.2
                q1 = c + side * s * 2.0 + t * 1.2
                for z in (c.z * 0.33, c.z * 0.66):
                    obox((q0.x, q0.y, z), (q1.x, q1.y, z), 0.12, 0.12, 'struct')
                obox((q0.x, q0.y, 0.4), (q1.x, q1.y, c.z * 0.33), 0.08, 0.08, 'struct')


def head_drive(B, head, t, side):
    """Head pulley, right-angle gearbox and motor on a drive platform."""
    head = V(head)
    with ctx(asset=B['b'], unit=B['u']):
        cyl(head - side * 0.85 - V((0, 0, 0.2)), head + side * 0.85 - V((0, 0, 0.2)), 0.42, 'steel', seg=20)
        for s in (-1, 1):
            box(tuple(head + side * s * 1.0 - V((0, 0, 0.9))), (0.5, 0.35, 0.6), 'dark', bevel=0.02)
    with ctx(asset=B['drv'], unit=B['u'], heat='motor'):
        g = head + side * 1.55 - V((0, 0, 0.35))
        box(tuple(g - V((0, 0, 0.45))), (0.9, 0.8, 0.9), 'gearbox', bevel=0.05)
        cyl(head + side * 0.85 - V((0, 0, 0.2)), g - V((0, 0, 0.0)), 0.1, 'steel', seg=10)
        motor(g - t * 0.6 + V((0, 0, 0.0)), -t, 1.7, 0.42, 'blue')
        if head.z > 2.5:
            pl = head + side * 1.5 - t * 1.2 - V((0, 0, 1.05))
            box(tuple(pl), (3.4, 2.6, 0.12), 'gravel', bevel=0)
            for e in (-1, 1):
                for s in (-1, 1):
                    q = pl + t * e * 1.4 + side * s * 1.1
                    box((q.x, q.y, 0), (0.18, 0.18, pl.z), 'struct', bevel=0)
        cabinet(tuple(head + side * 2.6 - t * 2.0 - V((0, 0, head.z))), (0.9, 0.5, 2.0), 'machine', rot=math.atan2(side.y, side.x) + PI / 2)


def vision_arch(B, c, t, side, inside=False):
    """Belt vision station: portal over the belt with the camera and a light bar looking down."""
    c = V(c)
    with ctx(asset=B['vs'], unit=B['u']):
        z0 = 0.0 if c.z < 2 else c.z - 0.7
        hz = c.z + (2.0 if inside else 2.6)
        for s in (-1, 1):
            q = c + side * s * (W / 2 + 0.55)
            box((q.x, q.y, z0), (0.16, 0.16, hz - z0), 'blue', bevel=0.01)
        a = c + side * -(W / 2 + 0.6)
        b = c + side * (W / 2 + 0.6)
        obox((a.x, a.y, hz), (b.x, b.y, hz), 0.18, 0.18, 'blue')
        obox((a.x, a.y, hz - 0.3), (b.x, b.y, hz - 0.3), 0.12, 0.05, 'lens')
        camera((c.x - t.x * 0.25, c.y - t.y * 0.25, hz - 0.25), (c.x + t.x * 0.2, c.y + t.y * 0.2, c.z), 'dark', arm=False)
        cabinet(tuple(V((a.x, a.y, z0)) - side * 0.6), (0.6, 0.35, 1.0), 'machine', rot=math.atan2(side.y, side.x) + PI / 2, screen=False)


def belt(B):
    pts = B['pts']
    hot = (len(pts) - 2, lambda n: round(n * 0.6))
    for i in range(len(pts) - 1):
        if B.get('gal'):
            gallery(B, pts[i], pts[i + 1])
        belt_run(B, pts[i], pts[i + 1], i, hot, gal=B.get('gal'))
    # tail pulley
    p0, p1, d, t, side, up = frame_of(pts[0], pts[1])
    with ctx(asset=B['b'], unit=B['u']):
        cyl(p0 - side * 0.85 - V((0, 0, 0.2)), p0 + side * 0.85 - V((0, 0, 0.2)), 0.35, 'steel', seg=18)
        lathe(p0 + up * 0.5 - t * 0.2, [(0.0, 0.9), (0.9, 0.9), (0.5, 0.0), (0.0, 0.0)], 'struct', seg=4, cap0=True)  # loading chute
    vf = 0.12 if B.get('gal') else 0.3
    vision_arch(B, p0 + d * vf, t, side, inside=B.get('gal'))
    q0, q1, d2, t2, side2, up2 = frame_of(pts[-2], pts[-1])
    head_drive(B, q1, t2, side2)


def junction_house(at, h, u, s=6.0):
    """Steel-framed junction (transfer) tower with cladding; walls and roof open in cutaway, the chute shows."""
    x, y = at
    with ctx(unit=u, asset=None):
        for i in (-1, 1):
            for j in (-1, 1):
                box((x + i * (s / 2 - 0.2), y + j * (s / 2 - 0.2), 0), (0.4, 0.4, h), 'struct', bevel=0.02)
                box((x + i * (s / 2 - 0.2), y + j * (s / 2 - 0.2), 0), (0.9, 0.9, 0.3), 'concrete2', bevel=0.02)
        for z in [h * k / 3 for k in (1, 2)] + [h - 0.2]:
            box((x, y, z), (s, s, 0.15), 'gravel', bevel=0)
        for n, c, sz in (((0, -1, 0), (x, y - s / 2), (s + 0.2, 0.12)), ((0, 1, 0), (x, y + s / 2), (s + 0.2, 0.12)),
                         ((-1, 0, 0), (x - s / 2, y), (0.12, s + 0.2)), ((1, 0, 0), (x + s / 2, y), (0.12, s + 0.2))):
            with cover(n):
                box((c[0], c[1], max(0.0, h - 9)), (sz[0], sz[1], min(h, 9)), 'wall', bevel=0.01)
                box((c[0] + n[0] * 0.08, c[1] + n[1] * 0.08, h - 1.2), (sz[0] + 0.06 if n[0] == 0 else 0.06, sz[1] + 0.06 if n[1] == 0 else 0.06, 0.6), 'band', bevel=0)
        with cover((0, 0, 1)):
            box((x, y, h), (s + 0.6, s + 0.6, 0.25), 'roof', bevel=0.02)
        with ctx(cut='inner'):
            lathe((x, y, h * 0.35), [(0.35, 0), (0.9, h * 0.25), (0.9, h * 0.45)], 'steel', seg=4)
        if h > 12:   # open steel tower below the clad top on the tall one
            for z in range(4, int(h - 9), 4):
                for (a, b) in (((x - s / 2, y - s / 2), (x + s / 2, y - s / 2)), ((x - s / 2, y + s / 2), (x + s / 2, y + s / 2)),
                               ((x - s / 2, y - s / 2), (x - s / 2, y + s / 2)), ((x + s / 2, y - s / 2), (x + s / 2, y + s / 2))):
                    obox((a[0], a[1], z), (b[0], b[1], z), 0.15, 0.15, 'struct')
            # stair tower
            for z in range(0, int(h - 2), 3):
                obox((x - s / 2 - 1.2, y - 1, z), (x - s / 2 - 1.2, y + 1, z + 3), 0.9, 0.08, 'gravel')


def tippler():
    """Rotary wagon tippler: two end rings with the cradle and a wagon tipped part-way, under a steel shed."""
    with ctx(asset='WT-01', unit='tip'):
        box((-64, -30, -0.2), (14, 9, 0.4), 'concrete2', bevel=0.02)
        for x in (-71.5, -56.5):
            box((x, -30, 0), (1.2, 7, 1.6), 'concrete', bevel=0.03)          # roller pedestals
        th = 0.55
        with rot_axis((-64, -30, 3.6), th):
            for x in (-70.5, -57.5):
                lathe((x, -30, 3.6), [(3.6, -0.25), (4.3, -0.25), (4.3, 0.25), (3.6, 0.25)], 'blue', ax=(1, 0, 0), seg=40, cap0=True, cap1=True)
                for k in range(8):
                    a = k * PI / 4
                    obox((x, -30 + math.cos(a) * 3.6, 3.6 + math.sin(a) * 3.6), (x, -30, 3.6), 0.25, 0.3, 'blue')
            for z, y in ((1.0, -30), (5.2, -32.2)):
                obox((-70.5, y, z), (-57.5, y, z), 0.6, 0.5, 'blue')               # cradle and side clamp beams
            # wagon in the cradle
            box((-64, -30, 1.3), (12.4, 3.0, 0.5), 'dark', bevel=0.03)
            box((-64, -30, 1.8), (12.2, 3.1, 2.6), 'red', bevel=0.04)
            box((-64, -30, 4.3), (11.6, 2.6, 0.12), 'ore', bevel=0)
            for x in (-68.5, -66.7, -61.3, -59.5):
                for s in (-1, 1):
                    cyl((x, -30 + s * 0.75, 1.0), (x, -30 + s * 0.65, 1.0), 0.45, 'dark', seg=12)
        for s in (-1, 1):
            obox((-80, -30 + s * 0.75, 0.9), (-48, -30 + s * 0.75, 0.9), 0.12, 0.15, 'steel')   # track
        for x in range(-80, -47, 2):
            box((x, -30, 0.6), (0.3, 2.4, 0.18), 'concrete2', bevel=0)
        # hopper below feeding BC-01
        lathe((-60, -30, 0.2), [(0.6, 0), (2.2, 1.6), (2.2, 2.0)], 'steel', seg=4)
        # steel shed over the tippler (open in cutaway)
        with ctx(asset=None):
            for x in (-72, -64, -56):
                for s in (-1, 1):
                    box((x, -30 + s * 5.6, 0), (0.4, 0.5, 12), 'struct', bevel=0.02)
            for s in (-1, 1):
                with cover((0, s, 0)):
                    box((-64, -30 + s * 5.8, 6), (16.6, 0.12, 6), 'wall', bevel=0.01)
                    box((-64, -30 + s * 5.9, 11), (16.8, 0.1, 0.6), 'band', bevel=0)
            with cover((0, 0, 1)):
                box((-64, -30, 12), (17.4, 12.2, 0.25), 'roof', bevel=0.02)
            box((-64, -24.6, 10), (16, 0.5, 0.6), 'struct', bevel=0)
            box((-61, -24.6, 9.2), (1.4, 1.6, 0.8), 'yellow', bevel=0.04)          # side arm charger hoist
        cabinet((-66, -37, 0), (3.0, 0.7, 2.1), 'machine')


def stockyard():
    """Two windrow piles either side of the yard belt and the stacker-reclaimer on its rails (bucket wheel turns)."""
    with ctx(asset='SR-01', unit='yard'):
        for y, mat in ((-25, 'ore'), (-1, 'coal')):
            h, w, L = 6.0, 10.0, 46.0
            x0, x1 = -14, -14 + L
            v = [V((x0, y - w / 2, 0)), V((x1, y - w / 2, 0)), V((x1, y + w / 2, 0)), V((x0, y + w / 2, 0)),
                 V((x0 + h, y - 0.6, h)), V((x1 - h, y - 0.6, h)), V((x1 - h, y + 0.6, h)), V((x0 + h, y + 0.6, h))]
            f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
            emit((v, f, None), mat)
    with ctx(unit='yard', asset=None):
        for y in (-16.6, -11.4):
            obox((-20, y, 0.15), (40, y, 0.15), 0.18, 0.2, 'steel')
            box((10, y, 0), (60, 0.9, 0.12), 'concrete2', bevel=0)
    with ctx(asset='SR-01', unit='yard'):
        x = 12.0
        for y in (-16.6, -11.4):
            for e in (-1, 1):
                box((x + e * 2.4, y, 0.25), (2.6, 1.0, 1.1), 'yellow', bevel=0.05)        # bogies
        for e in (-1, 1):
            for y in (-16.6, -11.4):
                obox((x + e * 2.4, y, 1.3), (x, -14, 5.8), 0.5, 0.5, 'yellow')          # portal legs
        lathe((x, -14, 5.8), [(0.0, 0), (2.6, 0), (2.6, 1.0), (0.0, 1.0)], 'yellow', seg=24, cap1=True)   # slew ring
        box((x, -14, 6.8), (3.4, 4.0, 2.4), 'machine', bevel=0.06)                      # machinery house
        box((x - 1.9, -14.8, 7.0), (0.06, 1.6, 0.9), 'glass', bevel=0)
        # boom over the coal pile and the counterweight arm
        obox((x, -13, 8.4), (x, -6.6, 5.6), 1.2, 1.0, 'yellow')
        obox((x, -15, 8.6), (x, -20.5, 8.0), 0.9, 0.8, 'yellow')
        box((x, -20.5, 6.6), (2.4, 2.2, 1.8), 'concrete2', bevel=0.05)
        obox((x, -14, 13.0), (x, -7.2, 6.2), 0.12, 0.12, 'steel')                       # stays from the A-frame
        obox((x, -14, 13.0), (x, -20.5, 8.8), 0.12, 0.12, 'steel')
        obox((x, -14, 6.8), (x, -14, 13.2), 0.45, 0.45, 'yellow')
        emit(lib.g_sweep([V((x, -13, 9.0)), V((x, -7.0, 6.2))], 0.4, hw=(0.45, 0.06), caps=True), 'belt', flow='ore')   # boom belt
        with ctx(spin='x:-1.1', origin=(x + 0.9, -6.2, 5.0), name='SR-01.wheel'):
            lathe((x + 0.6, -6.2, 5.0), [(2.0, 0), (2.3, 0), (2.3, 0.6), (2.0, 0.6)], 'yellow', ax=(1, 0, 0), seg=32, cap0=True, cap1=True)
            cyl((x + 0.6, -6.2, 5.0), (x + 1.2, -6.2, 5.0), 0.3, 'steel', seg=12)
            for k in range(10):
                a = k * 2 * PI / 10
                c = (x + 0.9, -6.2 + math.cos(a) * 2.4, 5.0 + math.sin(a) * 2.4)
                box((c[0], c[1], c[2] - 0.25), (0.8, 0.55, 0.5), 'steel', bevel=0.04)
                obox((x + 0.9, -6.2, 5.0), (c[0], c[1], c[2]), 0.1, 0.1, 'yellow')
        stack = (x - 1.6, -12.2, 8.0)
        cyl(stack, (stack[0], stack[1], 8.7), 0.06, 'dark', seg=6)


def bins():
    """Proportioning bin building: open steel frame, seven cone-bottom bins, BC-09 shuttle on the top deck."""
    with ctx(unit='bc09', asset=None):
        x0, x1, y0, y1 = 12, 50, 40, 48
        for xx in range(x0, x1 + 1, 6):
            for y in (y0, y1):
                box((xx, y, 0), (0.5, 0.5, 30), 'struct', bevel=0.02)
                box((xx, y, 0), (1.0, 1.0, 0.3), 'concrete2', bevel=0.02)
        for z in (14.0, 29.6):
            box(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0 + 0.6, y1 - y0 + 0.6, 0.2), 'gravel', bevel=0)
            for y in (y0, y1):
                obox((x0, y, z + 0.1), (x1, y, z + 0.1), 0.35, 0.5, 'struct')
            handrail((x0, y0 - 0.2), (x1, y0 - 0.2), z + 0.2)
        for z in (5.0, 9.0, 20.0, 25.0):
            for y in (y0, y1):
                obox((x0, y, z), (x1, y, z), 0.2, 0.2, 'struct')
        with cover((0, 0, 1)):
            box(((x0 + x1) / 2, (y0 + y1) / 2, 33.6), (x1 - x0 + 1.2, y1 - y0 + 1.2, 0.2), 'roof', bevel=0.02)
        for xx in range(x0, x1 + 1, 6):
            for y in (y0, y1):
                box((xx, y, 29.8), (0.3, 0.3, 3.8), 'struct', bevel=0)
        for k in range(7):
            with xf((16 + k * 5, 44, 10)):
                vtank(2.0, 12.0, 'machine2', cone=4.0, legs=0.0, roof=0.4)
            cyl((16 + k * 5, 44, 9.2), (16 + k * 5, 44, 10.2), 0.35, 'steel', seg=10)
        # collecting belt under the bins out to the sinter plant
        emit(lib.g_sweep([V((44, 44, 8.6)), V((6, 44, 8.6))], 0.5, hw=(0.55, 0.05), caps=True), 'belt', flow='ore')
        obox((44, 44, 8.3), (6, 44, 8.3), 1.4, 0.3, 'struct')


def sinter_and_trays():
    with ctx(unit='sinter', asset=None):
        shed(-21, 37, 5, 51, 18, 'sinter', doors=(('w', 41.5, 3.2, 3.2), ('w', 47.5, 3.2, 3.2)))
        # sinter strand inside: pallets under the ignition hood and the wind boxes
        box((-8, 44, 3.0), (20, 4.2, 0.8), 'dark', bevel=0.03)
        with ctx(heat='strand'):
            box((-8, 44, 3.8), (20, 4.0, 0.6), 'sinter', bevel=0.02, flow='ore')
        for k in range(8):
            lathe((-16.5 + k * 2.4, 44, 0.3), [(0.4, 0), (1.4, 2.6), (1.4, 2.7)], 'steel', seg=4)
        with ctx(heat='ign'):
            box((-14, 44, 4.4), (3.4, 4.6, 1.8), 'heater', bevel=0.06)
        box((5.8, 44, 7.0), (3.2, 4.0, 3.0), 'steel', bevel=0.04)                         # breaker and cooler feed
        with xf((10, 54, 0)):
            chimney(46, 1.6)
        duct = [(-8, 51.2, 1.6), (-8, 54, 1.6), (8.4, 54, 1.6)]
        pipe(duct, 0.9, 'steel', seg=14)
    for ch, tv, y, u in (('CHN-01', 'TRV-01', 41.5, 'tc01'), ('CHN-02', 'TRV-02', 47.5, 'tc02')):
        with ctx(asset=ch, unit=u):
            obox((-54, y, 0.7), (-18, y, 0.7), 2.6, 0.9, 'dark')
            for s in (-1, 1):
                obox((-54, y + s * 1.35, 1.25), (-18, y + s * 1.35, 1.25), 0.1, 0.3, 'struct')
            emit(lib.g_sweep([V((-54, y, 1.18)), V((-18, y, 1.18))], 1.1, hw=(1.15, 0.03), caps=True), 'steel', flow='sinter')
            for x in range(-52, -17, 4):
                for s in (-1, 1):
                    box((x, y + s * 1.2, 0), (0.25, 0.25, 0.35), 'struct', bevel=0)
            cyl((-54.6, y - 1.3, 1.0), (-54.6, y + 1.3, 1.0), 0.55, 'steel', seg=18)
            with ctx(heat='motor'):
                motor((-55.6, y + (1.6 if y > 44 else -1.6), 0.9), (0, 1 if y > 44 else -1, 0), 1.2, 0.45, 'blue')
        with ctx(asset=tv, unit=u):
            for k in range(12):
                x = -52.5 + k * 2.9
                with ctx(heat=f'tray{min(5, (11 - k) // 2)}'):
                    box((x, y, 1.22), (2.6, 2.2, 0.12), 'dark', bevel=0.02)
                    box((x, y, 1.34), (2.3, 1.9, 0.32), 'sinter', bevel=0.05)
            for s in (-1, 1):
                box((-42, y + s * 1.9, 0), (0.16, 0.16, 3.6), 'blue', bevel=0.01)
            obox((-42, y - 1.95, 3.6), (-42, y + 1.95, 3.6), 0.18, 0.18, 'blue')
            camera((-42.25, y, 3.35), (-41.9, y, 1.4), 'dark', arm=False)
            obox((-42.2, y - 1.6, 3.35), (-42.2, y + 1.6, 3.35), 0.12, 0.05, 'lens')
    # transfer hopper onto BC-12
    with ctx(unit='bc12', asset='BC-12'):
        lathe((-56, 44, 1.8), [(0.5, 0), (1.6, 1.4), (1.6, 1.8)], 'steel', seg=4)
        obox((-55, 41.5, 2.2), (-55.8, 43.4, 3.0), 0.9, 0.1, 'steel')
        obox((-55, 47.5, 2.2), (-55.8, 44.6, 3.0), 0.9, 0.1, 'steel')


def stock_house():
    shed(-92, 37, -81, 51, 22, 'bc12', doors=(('w', 44, 4, 5),), windows=False)
    with ctx(unit='bc12', asset=None, cut='inner'):
        for k in range(3):
            with xf((-87, 40 + k * 4, 6)):
                vtank(1.5, 8.0, 'machine2', cone=3.0, roof=0.3)
        obox((-81, 44, 18.3), (-91, 44, 18.3), 1.4, 0.3, 'struct')
        emit(lib.g_sweep([V((-81, 44, 18.5)), V((-91, 44, 18.5))], 0.5, hw=(0.55, 0.05), caps=True), 'belt', flow='ore')


def area():
    pad(-96, -42, 66, 58)
    tippler()
    junction_house((-30, -30), 10, 'bc01')
    junction_house((52, -14), 10, 'bc05')
    junction_house((54, 44), 34, 'bc07')
    for B in BELTS:
        belt(B)
    stockyard()
    bins()
    sinter_and_trays()
    stock_house()


VIEWS = {'a': ((-110, -110, 90), (0, 6, 4), 30), 'b': ((-6, -36, 16), (12, -12, 4), 32), 'c': ((-30, 24, 14), (-40, 44, 1.5), 32),
         'd': ((70, -24, 22), (54, 8, 12), 32)}

if __name__ == '__main__':
    run(lambda args: area(), VIEWS, 'conveyor.glb')
