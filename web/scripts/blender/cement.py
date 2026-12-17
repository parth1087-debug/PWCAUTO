"""Aravali Cement, Unit 2: the 3D twin model of the whole plant, built with Blender (bpy), exported as one GLB.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/cement.py --out web/public/models/cement.glb [--pack] [--renders DIR]

One model serves both twin boards of cement-twin.jsx (twin-kiln frames the pyro line, twin-grinding the mills and
packing). Every part of an asset carries the asset id from demos/cement.js in its `asset` property.
Cutaway: `cutaway: "cover"` parts hide (with `n`, an outward normal, only when they face the camera), and
`cutaway: "inner"` parts show only then: the cyclone dip tubes and meal, the kiln lining, coating, ring and clinker
bed, the cooler grate and clinker bed, the raw and coal mill tables, rollers and separators, the ball mill liners and
media charge, the clinker silo pile, the bag filter bags, the packers. `heat` names the thermal value in the
board's heat table, `flow` the medium of the moving stripes, `spin` a turning part ('axis:rad/s', three axes).

Layout (metres, x east along the kiln, y north, z up): raw materials in the north-west (crusher, longitudinal
store, raw mill and blending silo), the 2-string preheater tower, the 64 m kiln with the grate cooler, coal mill and
WHRS around it, and the grinding unit, silos, packing plant and utilities south of the main road.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, build_objects  # noqa: E402
from lib import g_box, g_prism, g_frustum_rect, g_icosphere  # noqa: E402
from cement_parts import (mats, quarters, g_bed, g_gear, motor, fan_centrifugal, cyclone, vrm, chimney, silo,  # noqa: E402
                          bag_filter, belt, gallery, bucket_elevator, hall, building, transformer, camera, tree,
                          tree_row, car, truck)

# ---------------------------------------------------------------- layout
KX0, KX1, KZ, KR = -24.0, 40.0, 9.5, 2.4       # kiln inlet / outlet x, axis height, shell radius (64 m x 4.8 m)
KDIRS = [(0, -1, 0), (0, 0, 1), (0, 1, 0), (0, 0, -1)]
TXW, TXE = -41.0, -32.0                          # preheater cyclone columns (west, east)
STR = (-8.0, 8.0)                                # the two strings
PCX = -19.0                                      # calciner
STAGES = [  # stage, x, z of cylinder bottom, r, inlet side
    (5, TXE, 26.0, 3.2, 1), (4, TXW, 42.0, 3.2, 1), (3, TXE, 58.0, 3.2, -1), (2, TXW, 74.0, 3.2, 1)]
C1X, C1Z, C1R = -36.5, 86.0, 2.3
MILLS = [('CM-01', 'MCH-01', -54.0), ('CM-02', 'MCH-02', -70.0)]
MX0, MX1, MZ, MR = 50.0, 64.0, 5.2, 2.2         # ball mill shell x range, axis height, radius
CSX, CSY = 100.0, 40.0                           # clinker silo


def kx(d):
    """x of a point d metres from the kiln outlet."""
    return KX1 - d


def cyc_top(x, zb, r):
    return zb + 0.9 * 2 * r + 1.6


def inlet_pt(x, y, zb, r, side):
    hc = 0.9 * 2 * r
    return (x + side * r * 1.05, y - r * 0.38, zb + hc * 0.32 + hc * 0.31)


# ---------------------------------------------------------------- raw materials
def raw_materials():
    # quarry face behind the crusher: stepped benches
    with ctx(unit='raw', asset=None):
        for k in range(4):
            emit(g_prism([(-176 + k * 3, 84 + k * 3.2, 0), (-128 - k * 4, 84 + k * 3.2, 0), (-128 - k * 4, 100, 0), (-176 + k * 3, 100, 0)], 3.0 * (k + 1)), 'quarry')
    # CR-01: dump hopper, crusher building, dumper
    with ctx(unit='raw', asset='CR-01'):
        box((-158, 80, 0), (16, 12, 7), 'concrete', bevel=0.1)                  # ramp wall / hopper bunker
        emit(g_frustum_rect((-158, 80, 7), (6, 6), (10, 9), 3.0), 'steel')
        box((-150, 72, 0), (10, 10, 15), 'wall', bevel=0.12)                     # crusher house
        box((-150, 72, 15), (10.4, 10.4, 0.4), 'roof', bevel=0.05)
        for z in (3, 7, 11):
            box((-150, 66.97, z), (8, 0.08, 1.1), 'glass', bevel=0)
        # impact crusher rotor housing and drive (outside on the east wall)
        box((-144.2, 72, 1.2), (1.6, 3.4, 2.4), 'green', bevel=0.08)
        motor((-143.2, 74.5, 2.4), (1, 0, 0), 2.6, 0.8, 'blue')
        emit(g_frustum_rect((-158, 86, 0), (8, 4), (8, 8), 6.8), 'quarry')     # dump ramp
        truck((-158, 90), -math.pi / 2, body='tipper', cab='yellow', load='limestone')
    # BC-03: crusher discharge belt to the stacker along the north side of the store
    with ctx(unit='raw', asset='BC-03'):
        belt([(-147, 72, 2.0), (-140, 77, 2.0), (-82, 77, 2.0)], 1.6, 'stone')
        box((-80.6, 77, 0), (2.6, 2.6, 3.4), 'green', bevel=0.06)               # head drive
        motor((-80.6, 75, 2.2), (0, -1, 0), 1.4, 0.45, 'blue')
    with ctx(unit='raw', asset='VCAM-03'):
        cyl((-136, 80.5, 0), (-136, 80.5, 7.5), 0.14, 'steel', seg=8)
        box((-136, 79.6, 7.4), (0.3, 2.0, 0.2), 'steel', bevel=0)
        camera((-136, 78.8, 7.2), (-130, 77, 2.6), 1.2)
    # longitudinal limestone store: windrow pile, side stacker and bridge reclaimer
    with ctx(unit='raw', asset=None):
        px0, px1, pw, ph = -136, -86, 18, 9.0
        verts, faces = [], []
        nx_, ny_ = 20, 10
        for i in range(nx_ + 1):
            for j in range(ny_ + 1):
                xx = px0 + (px1 - px0) * i / nx_
                yy = 66 - pw / 2 + pw * j / ny_
                ex = min(1.0, (xx - px0) / 9.0, (px1 - xx) / 9.0)
                ey = 1 - abs(yy - 66) / (pw / 2)
                z = ph * min(max(0.0, ey) * 1.25, 1.0) ** 0.9 * max(0.0, ex) ** 0.7 + 0.12 * math.sin(i * 1.7 + j * 2.3)
                verts.append(V((xx, yy, max(0.02, z))))
        for i in range(nx_):
            for j in range(ny_):
                a = i * (ny_ + 1) + j
                faces.append((a, a + ny_ + 1, a + ny_ + 2, a + 1))
        emit((verts, faces, None), 'limestone')
        for yy in (74.6, 79.4):
            box((-111, yy, 0), (54, 0.16, 0.16), 'steel', bevel=0)
        # side stacker on the north rails, boom over the pile
        with xf((-118, 79, 0)):
            box((0, -2.4, 0.15), (4.2, 2.0, 1.2), 'yellow', bevel=0.08)
            box((0, 0, 1.35), (3.0, 3.0, 3.6), 'yellow', bevel=0.08)
            beam((0, 0, 4.0), (0, -12, 10.5), 0.9, 'yellow')
            beam((0, 0, 4.9), (0, 3.2, 9.0), 0.5, 'yellow')
            beam((0, 3.2, 9.0), (0, -12, 11.5), 0.18, 'steel')
            box((0, 4.0, 7.6), (2.4, 2.0, 2.0), 'concrete2', bevel=0.06)       # counterweight
        # bridge reclaimer across the pile with its harrow
        with xf((-92, 66, 0)):
            for yy in (-11.2, 11.2):
                box((0, yy, 0), (5.0, 1.6, 1.4), 'yellow', bevel=0.08)
                box((0, yy, 1.4), (1.2, 1.2, 9.6), 'yellow', bevel=0.05)
            box((0, 0, 11.0), (2.0, 24.0, 1.8), 'yellow', bevel=0.08)
            box((-1.6, 0, 1.0), (0.6, 21.0, 0.9), 'steel', bevel=0.04)
            for k in range(6):
                beam((-1.0, -9 + k * 3.6, 10.8), (-3.2, -6 + k * 3.6, 2.0), 0.14, 'steel')
            box((0, 6.0, 12.8), (2.6, 3.0, 2.4), 'wall', bevel=0.06)
    # reclaim belt along the south side, the cross-belt analyser (RMX-01), gallery up to the mill bins
    with ctx(unit='raw', asset='RMX-01'):
        belt([(-134, 54.5, 1.6), (-103, 54.5, 1.6)], 1.6, 'stone')
        box((-112, 54.5, 0), (5.0, 4.4, 4.8), 'wall', bevel=0.08)
        box((-112, 54.5, 4.8), (5.4, 4.8, 0.3), 'roof', bevel=0.04)
        box((-112, 51.8, 0), (1.6, 1.0, 2.0), 'blue', bevel=0.05)                  # analyser cabinet
        box((-106, 52.8, 0), (3.0, 2.4, 2.6), 'white', bevel=0.06)                 # XRF lab cabin
    with ctx(unit='raw', asset='RM-01'):
        gallery((-102, 54.5, 1.4), (-102, 41, 19.6), w=3.0, h=2.6, flow='stone')
        gallery((-102, 41, 19.6), (-102, 33, 19.6), w=3.0, h=2.6, flow='stone')
        # raw mill feed bins (limestone, additive, iron ore) on legs, weigh feeders, belt into the mill
        for k, xb in enumerate((-108.0, -102.0, -96.0)):
            lathe((xb, 37, 0), [(0.5, 7.6), (2.6, 11.2), (2.6, 19.0), (2.2, 19.6)], 'casing', seg=24, cap1=True)
            for dx in (-1.8, 1.8):
                box((xb + dx, 37 - 1.8, 0), (0.4, 0.4, 11.2), 'struct', bevel=0.02)
                box((xb + dx, 37 + 1.8, 0), (0.4, 0.4, 11.2), 'struct', bevel=0.02)
            box((xb, 37, 5.6), (1.4, 3.4, 1.0), 'blue', bevel=0.05)
        belt([(-111, 34.8, 4.2), (-96, 34.8, 4.2), (-93, 30, 8.0), (-96.5, 23.5, 12.2)], 1.2, 'stone', legs=True)
    # RM-01 vertical roller mill, its two cyclones, RMF-01 fan
    vrm((-100, 18, 0), 1.0, 'RM-01', 'rawmill', 'raw', 'Raw mill')
    with ctx(unit='raw', asset='RM-01', heat='rawmill'):
        duct([(-100, 18, 24.5), (-100, 18, 27), (-108, 18, 27), (-110.5, 14.2, 24.6)], 2.0, 2.0, 'clad', bend=1.4, flow='gasf')
        duct([(-108, 18, 27), (-110.5, 21.8, 24.6)], 2.0, 2.0, 'clad', bend=0.5, flow='gasf')
        for yy in (14.0, 22.0):
            cyclone(-114, yy, 18.0, 2.6, 'rawmill', inlet=1)
            for dx in (-2.2, 2.2):
                for dy in (-2.2, 2.2):
                    box((-114 + dx, yy + dy, 0), (0.5, 0.5, 18.0), 'struct', bevel=0.02)
            pipe([(-114, yy, 9.5), (-114, yy, 7.0), (-90, 30 if yy > 18 else 26, 3.0)], 0.4, 'steel', bend=1.0, flow='meal')
    with ctx(unit='raw', asset='RMF-01'):
        fan_centrifugal((-126, 18, 0), math.pi / 2, 2.0, 'steel')
        duct([(-114, 14, 26.8), (-114, 14, 29), (-120, 14, 29), (-120, 18, 29), (-124, 18, 10)], 1.6, 1.6, 'clad', bend=1.2, flow='gasf')
        duct([(-128, 19.8, 7.0), (-128, 19.8, 10), (-128, -2, 10), (-112, -14, 12)], 1.8, 1.8, 'clad', bend=1.6, flow='gasf')
    # blending (CF) silo, raw meal elevator, kiln feed elevator to the preheater top
    with ctx(unit='raw', asset=None):
        silo(-78, 34, 9.5, 46, cut=None)
        bucket_elevator(-89.5, 26, 48)
        pipe([(-89.5, 26, 49.6), (-84, 30, 48.6)], 0.5, 'casing', bend=0, flow='meal')
        pipe([(-90, 30, 3.0), (-89.5, 26.8, 1.2)], 0.4, 'steel', bend=0, flow='meal')
    with ctx(unit='ph', asset='PH-01'):
        pipe([(-70, 30, 2.5), (-52, 12, 2.5), (-50.5, 10, 2.5)], 0.45, 'casing', bend=2.0, flow='meal')
        bucket_elevator(-50.5, 10, 96)
        pipe([(-50.5, 10, 97.6), (-44, 8, 92.2), (-41.6, 8, 86.5)], 0.45, 'casing', bend=1.0, flow='meal')


# ---------------------------------------------------------------- preheater, calciner, gas train
def preheater():
    with ctx(unit='ph', asset='PH-01'):
        # concrete tower: columns, perimeter beams and gratings at each cyclone floor
        cols_x, cols_y = (-47.0, -36.5, -27.0), (-14.0, -2.0, 2.0, 14.0)
        for x in cols_x:
            for y in cols_y:
                box((x, y, 0), (1.1, 1.1, 94.6), 'concrete', bevel=0.04)
        floors = (17.0, 33.0, 49.0, 65.0, 81.0, 94.0)
        for z in floors:
            for y in (-14.0, 14.0, -2.0, 2.0):
                beam((cols_x[0], y, z), (cols_x[-1], y, z), 0.8, 'concrete')
            for x in cols_x:
                beam((x, -14, z), (x, 14, z), 0.8, 'concrete')
            for y, w in ((-14.6, 2.2), (14.6, 2.2), (0.0, 4.6)):
                box(((cols_x[0] + cols_x[-1]) / 2, y, z + 0.4), (cols_x[-1] - cols_x[0] + 2.4, w, 0.14), 'struct', bevel=0)
            for x in (cols_x[0] - 0.6, cols_x[-1] + 0.6):
                box((x, 0, z + 0.4), (2.2, 30.4, 0.14), 'struct', bevel=0)
            # hand rail
            for y in (-15.6, 15.6):
                box(((cols_x[0] + cols_x[-1]) / 2, y, z + 1.4), (cols_x[-1] - cols_x[0] + 2.4, 0.06, 0.06), 'yellow', bevel=0)
        box((-37, 0, 94.0), (21.6, 30.4, 0.5), 'concrete2', bevel=0.04)          # top deck
        box((-44, -10, 94.5), (6, 6, 4.0), 'wall', bevel=0.08)                   # top house (feed, air blasters)
        box((-44, -10, 98.5), (6.4, 6.4, 0.3), 'roof', bevel=0.04)
        # stair and lift tower
        box((-50.4, -11, 0), (3.6, 4.2, 98.0), 'wall', bevel=0.08)
        box((-50.4, -11, 98.0), (4.0, 4.6, 0.4), 'roof', bevel=0.05)
        for z in range(4, 96, 4):
            box((-52.25, -11, z), (0.06, 3.2, 1.0), 'glass', bevel=0)

        # cyclones: stages 2-5 in two strings, twin C1 per string
        for (st, x, zb, r, side) in STAGES:
            for ys in STR:
                cyclone(x, ys, zb, r, f'ph{st}', inlet=side)
        for ys in STR:
            for dy in (-3.1, 3.1):
                cyclone(C1X, ys + dy, C1Z, C1R, 'ph1', inlet=-1)
        # gas risers between the stages (round, flow of kiln gas)
        for ys in STR:
            s5, s4, s3, s2 = STAGES
            for (a, b) in ((s5, s4), (s4, s3), (s3, s2)):
                _, xa, za, ra, _ = a
                _, xb, zbb, rb, sb = b
                p_in = inlet_pt(xb, ys, zbb, rb, sb)
                top = cyc_top(xa, za, ra)
                out = (p_in[0] + sb * 1.6, p_in[1], p_in[2])
                pipe([(xa, ys, top - 0.2), (xa, ys, top + 2.4), out, (p_in[0] - sb * 0.4, p_in[1], p_in[2])], 1.25, 'clad', bend=1.6,
                     flow='gasf', heat=f'ph{a[0]}')
            top2 = cyc_top(TXW, 74.0, 3.2)
            for dy in (-3.1, 3.1):
                p_in = inlet_pt(C1X, ys + dy, C1Z, C1R, -1)
                pipe([(TXW, ys, top2 - 0.2), (TXW, ys, top2 + 1.6), (p_in[0] - 1.4, p_in[1], p_in[2]), (p_in[0] + 0.3, p_in[1], p_in[2])], 0.95, 'clad', bend=1.2, flow='gasf', heat='ph2')
            # C1 outlets to the top header
            for dy in (-3.1, 3.1):
                t1 = cyc_top(C1X, C1Z, C1R)
                pipe([(C1X, ys + dy, t1 - 0.2), (C1X, ys + dy, 96.2), (C1X + 0.01, ys * 0.5 + dy * 0.2, 96.2)], 0.95, 'clad', bend=0.9, heat='ph1')
            # meal pipes: each cone into the riser feeding the stage below it, C5 to the kiln inlet, C4 to the calciner
            pipe([(C1X, ys - 3.1, C1Z - 6.4), (-34.8, ys - 1.6, 71.0)], 0.32, 'steel', bend=0, flow='meal')
            pipe([(C1X, ys + 3.1, C1Z - 6.4), (-34.8, ys + 0.6, 71.0)], 0.32, 'steel', bend=0, flow='meal')
            pipe([(TXW, ys, 74.0 - 8.7), (TXW, ys, 63.0), (-37.6, ys - 0.6, 55.5)], 0.32, 'steel', bend=0.6, flow='meal')
            pipe([(TXE, ys, 58.0 - 8.7), (TXE, ys, 47.4), (-34.6, ys - 0.4, 40.2)], 0.32, 'steel', bend=0.6, flow='meal')
            pipe([(TXW, ys, 42.0 - 8.7), (TXW, ys, 30.4), (-22.2, ys * 0.3, 24.0)], 0.32, 'steel', bend=1.0, flow='meal')
            pipe([(TXE, ys, 26.0 - 8.7), (TXE, ys, 16.2), (-26.4, ys * 0.25, 14.6)], 0.32, 'steel', bend=1.0, flow='meal')
        with ctx(heat='ph1'):
            duct([(C1X, -11.6, 96.2), (C1X, 11.6, 96.2)], 2.6, 2.6, 'clad', bend=0)
            duct([(C1X - 1.2, 0, 96.2), (-59.5, 0, 96.2), (-59.5, 0, 72.0)], 2.8, 2.8, 'clad', bend=2.2, flow='gasf')
            for x in (-47.0, -53.0, -59.5):
                beam((x, -1.4, 94.6 if x == -47 else 72.0), (x, -1.4, 94.9), 0.4, 'struct')

    # PC-01: calciner (in-line, from the kiln riser), its gooseneck down to the C5s, burners, TAD inlet
    with ctx(unit='ph', asset='PC-01'):
        prof = [(1.6, 15.2), (3.2, 19.6), (3.2, 52.0), (2.7, 55.0), (1.6, 57.6)]
        lin = [(1.4, 15.4), (2.95, 19.8), (2.95, 52.0), (2.45, 55.0)]
        quarters((PCX, 0, 0), prof, 'clad', seg=32, dirs=[(-1, 0, 0), (0, -1, 0), (1, 0, 0), (0, 1, 0)], lining=(lin, 'refractory', 'calc'), heat='calc')
        for z in (22.0, 30.0, 38.0, 46.0):
            lathe((PCX, 0, z), [(3.22, 0), (3.34, 0), (3.34, 0.25), (3.22, 0.25)], 'struct', seg=32)
        for x in (PCX - 4.2, PCX + 4.2):
            for y in (-4.2, 4.2):
                box((x, y, 0), (0.8, 0.8, 34.0), 'struct', bevel=0.02)
        for z in (17.0, 33.0):
            box((PCX, 0, z), (9.6, 9.6, 0.14), 'struct', bevel=0)
            for y in (-4.2, 4.2):
                beam((PCX - 4.2, y, z), (PCX + 4.2, y, z), 0.5, 'struct')
        # burners and the AF chute
        for t in (0.8, 2.3, 3.9, 5.4):
            p = V((PCX + math.cos(t) * 3.25, math.sin(t) * 3.25, 24.0))
            cyl(tuple(p), tuple(p + V((math.cos(t), math.sin(t), 0.3)) * 1.4), 0.2, 'steel', seg=8)
        with ctx(cut='inner', heat='calc'):
            for t in (0.8, 2.3, 3.9, 5.4):
                p = V((PCX + math.cos(t) * 2.9, math.sin(t) * 2.9, 24.0))
                cyl(tuple(p), tuple(p - V((math.cos(t), math.sin(t), 0)) * 0.9), 0.16, 'steel', seg=8)
            lathe((PCX, 0, 0), [(1.3, 16.2), (2.2, 20.0), (1.2, 26.0)], 'meal', seg=20)
        for ys in STR:
            p_in = inlet_pt(TXE, ys, 26.0, 3.2, 1)
            pipe([(PCX, 0, 57.2), (PCX, 0, 60.6), (-24.6, ys * 0.85, 60.6), (-24.6, ys, 33.4), (-24.6, p_in[1], p_in[2]), (p_in[0] + 0.4, p_in[1], p_in[2])], 1.3, 'clad', bend=2.0, flow='gasf', heat='calc_out')
        # kiln inlet chamber and riser into the calciner bottom
        box((-26, 0, 0), (6.0, 8.4, 14.6), 'casing', bevel=0.1, heat='kiln_in')
        box((-26, 0, 14.6), (6.4, 8.8, 0.4), 'struct', bevel=0.04)
        pipe([(-26, 0, 14.0), (-24.0, 0, 15.0), (PCX - 0.4, 0, 15.6)], 1.6, 'clad', bend=1.4, heat='kiln_in')
    # AFR-01: alternative fuel shed, shredder, inclined belt gallery to the calciner
    with ctx(unit='ph', asset='AFR-01'):
        hall(-12, -30, 4, -20, 8.0, 'ph', crane=False)
        emit(g_frustum_rect((-4, -25, 0), (6, 5), (8, 6), 1.6), 'coal')           # shredded AF pile inside
        box((-9, -22, 0), (3.0, 3.0, 2.6), 'green', bevel=0.08)                     # shredder
        gallery((-3, -19.4, 3.0), (-14.8, -6.0, 27.0), w=2.6, h=2.4, flow='afr')
        pipe([(-14.8, -6.0, 27.6), (-16.6, -3.2, 26.0)], 0.5, 'steel', bend=0)
        box((-14.8, -6.0, 0), (0.8, 0.8, 27.0), 'struct', bevel=0.02)


def gas_train():
    # WHR-01 (part 1): PH boiler next to the tower, gas from C1 top
    with ctx(unit='whr', asset='WHR-01', heat='whr_ph'):
        box((-59.5, 0, 30.0), (9.0, 10.0, 41.0), 'casing', bevel=0.12)
        for z in range(33, 70, 5):
            box((-59.5, -5.1, z), (9.2, 0.25, 0.4), 'struct', bevel=0)
            box((-54.9, 0, z), (0.25, 10.2, 0.4), 'struct', bevel=0)
        emit(g_frustum_rect((-59.5, 0, 26.0), (3, 3), (9.0, 10.0), 4.0), 'casing')
        for x in (-63.6, -55.4):
            for y in (-4.6, 4.6):
                box((x, y, 0), (0.8, 0.8, 30.0), 'struct', bevel=0.02)
        lathe((-64, 0, 72.6), [(0.0, -0.6), (1.2, 0), (1.2, 7.0), (0.0, 7.6)], 'clad', ax=(1, 0, 0), seg=20)   # steam drum
        box((-59.5, 0, 71.0), (9.4, 10.4, 0.5), 'struct', bevel=0.04)
    # ID-01: kiln ID fan; gas to the raw mill (drying) and on to the kiln bag house
    with ctx(unit='ph', asset='ID-01', heat='gas'):
        duct([(-59.5, 0, 26.2), (-59.5, 0, 22), (-59.5, -14, 12.0), (-62, -18.4, 8.0)], 2.6, 2.6, 'clad', bend=2.2, flow='gasf')
        fan_centrifugal((-62, -22, 0), math.pi, 2.4, 'steel')
        duct([(-64.0, -22, 8.2), (-64.0, -22, 12.4), (-78, -6, 12.4), (-92, 10, 6.0), (-95.4, 14.0, 3.2)], 2.4, 2.4, 'clad', bend=2.4, flow='gasf')
        duct([(-76.0, -22, 12.4), (-80.0, -22, 12.4)], 2.0, 2.0, 'clad', bend=0)
    # kiln and raw mill bag house, fan, stack with CEMS-01
    bag_filter(-104, -26, -80, -14, 9.0, 8.0, asset=None, heat='bagh', n_mod=6, unit='ph')
    with ctx(unit='ph', asset='CEMS-01'):
        duct([(-104.4, -20, 14.0), (-108, -20, 14.0), (-112, -20, 9.0), (-116, -20, 9.0)], 2.4, 2.4, 'clad', bend=1.6, flow='gasf', heat='stack')
        chimney((-120, -20, 0), 100.0, 2.8, heat='stack', asset='CEMS-01')
        for z in (42.0,):
            box((-120, -23.8, z), (2.0, 1.2, 1.8), 'white', bevel=0.06)               # analyser shelter on the platform
            cyl((-120, -23.2, z + 1.0), (-120, -22.4, z + 1.0), 0.12, 'steel', seg=8)


# ---------------------------------------------------------------- kiln
def kiln():
    with ctx(unit='kiln', asset='KL-01'):
        # shell in 8 heat bands from the outlet (scanner positions), each as four cover quarters with the lining
        for i in range(8):
            xa = kx(8 * (i + 1))
            quarters((xa, 0, KZ), [(KR, 0), (KR, 8.0)], 'shell', ax=(1, 0, 0), seg=40, dirs=KDIRS,
                     lining=([(KR - 0.26, 0), (KR - 0.26, 8.0)], 'refractory', f'lin{i}'), edge=(KR, KR - 0.26, 0, 8.0, 'refractory'),
                     heat=f'sh{i}')
            # weld seam ring every 8 m (gives the shell its scale)
            lathe((xa, 0, KZ), [(KR + 0.02, -0.06), (KR + 0.05, 0), (KR + 0.02, 0.06)], 'tyre', ax=(1, 0, 0), seg=40, cut='cover')
        # coating from 3 to 30 m with the ring build-up at 22-26 m; burning zone coating thicker near the flame
        prof = []
        for k in range(28):
            d = 30 - k
            c = 0.16 + 0.14 * math.exp(-((d - 12) / 7) ** 2) + 0.42 * math.exp(-((d - 24) / 1.6) ** 2)
            prof.append((KR - 0.26 - c, 30 - d))
        quarters((kx(30), 0, KZ), prof, 'coating', ax=(1, 0, 0), seg=40, dirs=KDIRS, heat='coat')
        quarters((kx(25.6), 0, KZ), [(KR - 0.62, 0), (KR - 0.9, 0.8), (KR - 0.95, 2.4), (KR - 0.66, 3.2)], 'coating', ax=(1, 0, 0), seg=40, dirs=KDIRS, heat='ring')
        # clinker / meal bed inside (cutaway)
        for k, (d0, d1, m) in enumerate(((0.4, 16, 'clinker'), (16, 32, 'clinker'), (32, 48, 'meal'), (48, 63.6, 'meal'))):
            emit(g_bed(kx(d1), kx(d0), 0, KZ, KR - 0.5, -KR * 0.42), m, cut='inner', heat=f'bed{k}')
        # inlet and outlet seals, nose ring
        lathe((KX0, 0, KZ), [(KR + 0.2, -0.6), (KR + 0.6, -0.6), (KR + 0.6, 0.6), (KR + 0.2, 0.9)], 'steel', ax=(1, 0, 0), seg=40)
        lathe((KX1, 0, KZ), [(KR + 0.2, -0.9), (KR + 0.6, -0.6), (KR + 0.6, 0.5), (KR + 0.2, 0.6)], 'steel', ax=(1, 0, 0), seg=40)
        # tyres (turn), support rollers, piers, thrust roller
        for i, d in enumerate((8.0, 34.0, 58.0)):
            x = kx(d)
            with ctx(spin='x:0.34', origin=(x, 0, KZ), name=f'KL-01.tyre{i}'):
                lathe((x, 0, KZ), [(KR + 0.06, -0.55), (KR + 0.62, -0.55), (KR + 0.62, 0.55), (KR + 0.06, 0.55)], 'tyre', ax=(1, 0, 0), seg=48)
                for k in range(16):
                    t = k * math.pi / 8
                    box((x - 0.75, math.cos(t) * (KR + 0.08), KZ + math.sin(t) * (KR + 0.08) - 0.04), (0.3, 0.42, 0.08), 'steel', bevel=0, rotz=0)
            box((x, 0, 0), (5.0, 10.0, 4.2), 'concrete', bevel=0.1)
            box((x, 0, 4.2), (3.6, 7.6, 0.6), 'dark', bevel=0.04)
            for s in (-1, 1):
                cy_, cz_ = s * 3.75 * math.sin(math.radians(30)), KZ - 3.75 * math.cos(math.radians(30))
                lathe((x - 0.7, cy_, cz_), [(0.2, -0.3), (0.75, -0.1), (0.75, 1.3), (0.2, 1.5)], 'steel', ax=(1, 0, 0), seg=20)
                for dx in (-1.3, 1.3):
                    box((x + dx, cy_, 4.8), (0.9, 1.4, cz_ - 4.8 + 0.4), 'green', bevel=0.06)
            if i == 1:
                lathe((x + 1.2, 0, KZ - 3.6), [(0.0, -0.4), (0.55, -0.4), (0.55, 0.4), (0.0, 0.4)], 'steel', ax=(0, 0, 1), seg=16)
        # girth gear (turns) at 42 m, with its spring plates
        gx = kx(42.0)
        with ctx(spin='x:0.34', origin=(gx, 0, KZ), name='KL-01.gear'):
            emit(g_gear(gx - 0.4, 0.8, 0, KZ, KR + 0.35, KR + 1.0, KR + 1.18, 72), 'tyre')
            for k in range(12):
                t = k * math.pi / 6
                p0 = V((gx, math.cos(t) * (KR + 0.05), KZ + math.sin(t) * (KR + 0.05)))
                p1 = V((gx, math.cos(t + 0.35) * (KR + 0.4), KZ + math.sin(t + 0.35) * (KR + 0.4)))
                beam(tuple(p0), tuple(p1), 0.16, 'steel')
        # gear guard (lower half) and pier under the drive
        lathe((gx - 0.6, 0, KZ), [(KR + 1.5, 0), (KR + 1.5, 1.2)], 'yellow', ax=(1, 0, 0), seg=24, a0=math.pi * 0.05, a1=math.pi * 0.95)
        # burner pipe (main burner) through the hood into the kiln
        cyl((53.0, 0, KZ), (41.2, 0, KZ), 0.36, 'steel', seg=14)
        cyl((41.2, 0, KZ), (39.4, 0, KZ), 0.36, 'steel', seg=14, cut='inner')
        box((52.0, 0, 0), (3.0, 2.0, KZ - 0.8), 'struct', bevel=0.04)
        box((52.0, 0, KZ - 0.8), (2.6, 1.6, 0.8), 'blue', bevel=0.05)
    # KDG-01: kiln main drive: pinion, gearbox, motor, auxiliary drive on a plinth
    gx = kx(42.0)
    with ctx(unit='kiln', asset='KDG-01'):
        py, pz = -3.62, KZ - 1.95
        box((gx - 4.5, py, 0), (12.0, 4.4, 5.8), 'concrete', bevel=0.1)
        lathe((gx - 0.45, py, pz), [(0.3, -0.1), (0.62, -0.1), (0.62, 0.9), (0.3, 0.9)], 'tyre', ax=(1, 0, 0), seg=24)
        for dx in (-1.1, 1.0):
            box((gx + dx, py, 5.8), (0.8, 1.6, pz - 5.8 + 0.5), 'green', bevel=0.06)
        cyl((gx + 1.2, py, pz), (gx - 4.2, py, pz), 0.28, 'steel', seg=12)
        box((gx - 5.4, py, 5.8), (3.0, 2.8, 3.4), 'green', bevel=0.14)
        cyl((gx - 6.9, py, pz), (gx - 7.8, py, pz), 0.3, 'steel', seg=12)
        motor((gx - 7.8, py, pz), (-1, 0, 0), 3.0, 0.95, 'blue')
        motor((gx - 4.6, py - 2.4, 6.6), (-1, 0, 0), 1.2, 0.36, 'blue')      # auxiliary (barring) drive
    # KCAM-01: burning zone camera at the hood, shell scanner on its pole
    with ctx(unit='kiln', asset='KCAM-01'):
        camera((46.4, -2.6, 13.2), (KX1 - 12, 0, KZ), 1.4)
        box((46.6, -2.6, 12.0), (0.6, 0.6, 0.7), 'steel', bevel=0.02)
        cyl((10, -17, 0), (10, -17, 9.0), 0.22, 'steel', seg=10)
        box((10, -17, 0), (1.2, 1.2, 0.6), 'concrete', bevel=0.04)
        box((10, -16.6, 9.0), (1.2, 1.0, 0.9), 'camera', bevel=0.06)
        lathe((10, -16.0, 9.45), [(0.0, 0), (0.25, 0), (0.25, 0.3)], 'glass', ax=(0, 1, 0), seg=12)
    # TAD: tertiary air duct from the hood to the calciner, on trestles
    with ctx(unit='kiln', asset='PC-01', heat='tad'):
        pipe([(43.4, 0, 15.6), (43.4, 6.6, 18.2), (-12.0, 6.6, 18.2), (PCX + 2.6, 2.6, 22.4)], 1.4, 'clad', bend=2.6, flow='hotair')
        for x in range(36, -12, -12):
            box((x, 6.6, 0), (0.6, 0.6, 16.6), 'struct', bevel=0.02)
            box((x, 6.6, 16.4), (0.8, 3.2, 0.4), 'struct', bevel=0.02)
        box((14.0, 6.6, 19.4), (2.4, 2.4, 1.0), 'steel', bevel=0.06)               # TAD damper
        box((14.0, 8.2, 19.6), (0.8, 0.8, 0.8), 'blue', bevel=0.04)


# ---------------------------------------------------------------- cooler, clinker, WHR
def cooler():
    x0, x1 = 45.0, 77.0
    W = 8.4
    with ctx(unit='cooler', asset='CL-01'):
        # kiln hood
        box((43.3, 0, 0), (5.4, 9.4, 16.0), 'casing', bevel=0.12, heat='hood')
        box((43.3, 0, 16.0), (5.8, 9.8, 0.4), 'struct', bevel=0.04)
        # housing: front wall, roof and end wall are covers, the back wall stays (lined)
        for (c, s, n) in (((61, -W / 2 - 0.15, 0), (x1 - x0, 0.3, 11.0), (0, -1, 0)), ((x1 + 0.15, 0, 0), (0.3, W + 0.6, 11.0), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n, heat='cooler'):
                box(c, s, 'casing', bevel=0.05)
                for k in range(9):
                    if abs(n[1]) > 0.5:
                        box((x0 + 1 + k * 3.8, c[1] - 0.18, 0), (0.3, 0.2, 11.0), 'struct', bevel=0)
                for z in (2.8, 7.0):
                    if abs(n[1]) > 0.5:
                        box((61, c[1] - 0.2, z), (x1 - x0, 0.2, 0.35), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1), heat='cooler'):
            box((61, 0, 11.0), (x1 - x0 + 0.6, W + 0.6, 0.4), 'casing', bevel=0.05)
            for k in range(8):
                box((x0 + 2 + k * 4, 0, 11.4), (0.35, W + 0.6, 0.45), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 1, 0), heat='cooler'):
            box((61, W / 2 + 0.15, 0), (x1 - x0, 0.3, 11.0), 'casing', bevel=0.05)
            box((61, W / 2 - 0.15, 3.2), (x1 - x0, 0.3, 7.8), 'refractory', bevel=0)
        # inside (cutaway): stepped grate plates, clinker bed in four zones, compartment walls, roller crusher
        with ctx(cut='inner'):
            for k in range(31):
                x = x0 + 0.5 + k
                z = 3.5 - k * 0.04 + (0.08 if k % 2 else 0)
                box((x, 0, z), (0.92, W - 0.4, 0.16), 'liner', bevel=0)
            for k in range(4):
                xa = x0 + 0.5 + k * 7.6
                za = 3.5 - (k * 7.6) * 0.04 + 0.2
                h = 0.9 - k * 0.12
                emit(g_box((xa + 3.8, 0, za), (7.5, W - 0.6, h), 0), 'clinker', heat=f'cg{k}')
                box((xa, 0, 0.2), (0.2, W - 0.4, za - 0.4), 'casing', bevel=0)
            for k in range(3):
                y = -2.2 + k * 2.2
                with ctx(spin='z:1.6', origin=(75.4, y, 2.0), name=f'CL-01.crusher{k}'):
                    cyl((75.4, y - 1.0, 2.0), (75.4, y + 1.0, 2.0), 0.55, 'liner', seg=12)
                    for j in range(6):
                        t = j * math.pi / 3
                        box((75.4 + math.cos(t) * 0.6, y, 2.0 + math.sin(t) * 0.6 - 0.12), (0.22, 1.9, 0.24), 'liner', bevel=0, rotz=0)
        # cooling air fans on the north side with their ducts to the compartments
        for k in range(8):
            fx = x0 + 2.0 + k * 3.9
            fan_centrifugal((fx, 9.6, 0), math.pi, 0.62, 'steel')
            duct([(fx, 8.6, 1.3), (fx, W / 2 + 0.4, 1.3)], 0.6, 0.8, 'clad', bend=0)
        # clinker discharge and the pan conveyor to the clinker silo
        emit(g_frustum_rect((x1 + 1.2, 0, 0.6), (2.0, 2.0), (2.6, 5.0), 1.4), 'casing')
        belt([(x1 + 1.6, 0, 0.8), (x1 + 5.0, 0, 0.8), (CSX - 6.0, CSY - 10.0, 31.0), (CSX - 2.0, CSY - 2.0, 33.6)], 1.8, 'clinker', hood=True)
        box((x1 + 4.0, 0, 0), (3.0, 3.0, 2.4), 'green', bevel=0.06)
    with ctx(unit='cooler', asset='CCAM-01'):
        camera((48.0, -4.9, 13.6), (49, 0, 3.6), 1.2)
        box((48.0, -4.6, 11.4), (0.3, 0.3, 2.2), 'steel', bevel=0)
    # clinker silo with the pile inside (cutaway)
    with ctx(unit='cooler', asset=None):
        silo(CSX, CSY, 11.0, 32.0, cut=[(0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)], fill=('clinker', 16.0), heat='silo', cone=True)
        box((CSX, CSY - 11.5, 0), (5.0, 2.0, 4.0), 'concrete2', bevel=0.06)          # reclaim tunnel portal
    # WHR-01 (part 2): AQC boiler on the cooler exhaust, turbine house, air cooled condenser, steam line
    with ctx(unit='whr', asset='WHR-01', heat='whr_aqc'):
        duct([(66, 2.0, 11.4), (66, 2.0, 15.0), (62, 12.0, 23.0), (62, 15.4, 23.0)], 2.2, 2.2, 'clad', bend=1.8, flow='hotair')
        box((62, 20, 4.0), (8.0, 8.0, 22.0), 'casing', bevel=0.12)
        emit(g_frustum_rect((62, 20, 0.8), (2.4, 2.4), (8.0, 8.0), 3.2), 'casing')
        for x in (58.4, 65.6):
            for y in (16.4, 23.6):
                box((x, y, 0), (0.7, 0.7, 4.2), 'struct', bevel=0.02)
        lathe((57.5, 20, 27.6), [(0.0, -0.5), (1.0, 0), (1.0, 9.0), (0.0, 9.5)], 'clad', ax=(1, 0, 0), seg=18)
        box((62, 20, 26.0), (8.4, 8.4, 0.4), 'struct', bevel=0.04)
        duct([(58.0, 20, 6.0), (53.6, 20, 6.0)], 1.6, 1.6, 'clad', bend=0, flow='gasf')
    bag_filter(44.0, 16.0, 53.6, 24.0, 6.0, 6.0, asset='CL-01', heat=None, n_mod=3, bags_cut=False, unit='cooler')
    with ctx(unit='cooler', asset='CL-01'):
        chimney((42, 29, 0), 36.0, 1.3, heat='stack2', asset='CL-01')
        duct([(44.0, 20, 10.4), (42.0, 20, 10.4), (42.0, 27.2, 10.4)], 1.2, 1.2, 'clad', bend=0.8)
    with ctx(unit='whr', asset='WHR-01'):
        hall(104, -28, 120, -16, 13.0, 'whr', crane=True)
        with ctx(cut='inner'):
            lathe((107, -22, 3.6), [(0.6, 0), (1.6, 0.5), (1.9, 3.5), (2.2, 5.5), (0.6, 6.0)], 'steel', ax=(1, 0, 0), seg=24)
            lathe((113.4, -22, 3.6), [(1.3, 0), (1.3, 4.2)], 'green', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
            box((111, -22, 0), (13, 4, 2.0), 'concrete2', bevel=0.04)
        # air cooled condenser on its steel table
        for x in (106.0, 112.0, 118.0):
            for y in (-11.0, -5.0):
                box((x, y, 0), (0.6, 0.6, 9.0), 'struct', bevel=0.02)
        box((112, -8, 9.0), (14.0, 8.0, 0.4), 'struct', bevel=0.03)
        for k in range(3):
            xa = 106 + k * 4.6
            emit(g_prism([(xa - 0.3, -11.6, 9.4), (xa + 3.9, -11.6, 9.4), (xa + 3.9, -4.4, 9.4), (xa - 0.3, -4.4, 9.4)], 3.2), 'steel')
            lathe((107.8 + k * 4.6, -8, 12.6), [(1.5, 0), (1.5, 1.2)], 'dark', seg=20)
        with ctx(heat='steam'):
            pipe([(-59.5, -5.6, 68.0), (-59.5, -12.0, 64.0), (-59.5, -12.0, 7.0), (100.0, -12.0, 7.0), (104.4, -16.4, 7.0)], 0.32, 'clad', bend=2.0, flow='steam')
            pipe([(56.0, 20, 27.6), (56.0, 13.4, 27.0), (56.0, 13.4, 8.2), (84.0, 13.4, 8.2), (96.6, 1.0, 8.2), (96.6, -12.6, 8.2), (104.4, -17.0, 8.2)], 0.26, 'clad', bend=1.6, flow='steam')
            for x in range(-48, 100, 10):
                box((x, -12.3, 0), (0.4, 0.4, 6.7), 'struct', bevel=0)
                box((x, -12.3, 6.6), (0.4, 1.6, 0.3), 'struct', bevel=0)
            for x in (64.0, 76.0):
                box((x, 13.4, 0), (0.4, 0.4, 7.9), 'struct', bevel=0)


# ---------------------------------------------------------------- coal mill
def coal_mill():
    with ctx(unit='coal', asset=None):
        # raw coal shed with the pile and a reclaim belt
        hall(30, 40, 58, 56, 10.0, 'coal', crane=False)
        verts, faces = [], []
        for i in range(13):
            for j in range(7):
                xx = 32 + 24 * i / 12
                yy = 42 + 12 * j / 6
                z = 5.0 * max(0.0, 1 - abs(yy - 48) / 6) * min(1.0, (xx - 32) / 4, (56 - xx) / 4)
                verts.append(V((xx, yy, max(0.02, z))))
        for i in range(12):
            for j in range(6):
                a = i * 7 + j
                faces.append((a, a + 7, a + 8, a + 1))
        emit((verts, faces, None), 'coal')
        belt([(34, 39, 1.0), (24, 33, 12.0)], 1.0, 'coal')
    with ctx(unit='coal', asset='CML-01'):
        # raw coal bin over the mill feeder
        lathe((22, 33, 0), [(0.5, 9.0), (2.2, 11.8), (2.2, 15.6), (1.8, 16.0)], 'casing', seg=20, cap1=True)
        for dx in (-1.5, 1.5):
            for dy in (-1.5, 1.5):
                box((22 + dx, 33 + dy, 0), (0.35, 0.35, 11.8), 'struct', bevel=0.02)
        pipe([(22, 33, 9.0), (20, 30, 7.0), (17.6, 28, 7.2)], 0.4, 'steel', bend=0.8, flow='coal')
    vrm((14, 26, 0), 0.62, 'CML-01', 'coalmill', 'coal', 'Coal mill')
    with ctx(unit='coal', asset='CML-01', heat='coalmill'):
        # mill outlet to the coal bag filter, fan, fine coal bins, coal pipes to the main burner and the calciner
        duct([(14, 26, 14.8), (14, 26, 17.6), (20, 22, 17.6), (24.4, 22, 15.6)], 1.2, 1.2, 'clad', bend=1.0, flow='coal')
        bag_filter(24.4, 18.0, 33.6, 26.0, 10.0, 6.0, asset='CML-01', heat='coalmill', n_mod=3, unit='coal')
        fan_centrifugal((36.5, 22.0, 0), -math.pi / 2, 1.0, 'steel')
        for k, yb in enumerate((14.0, 9.6)):
            lathe((30, yb, 0), [(0.4, 6.0), (1.9, 9.0), (1.9, 15.0), (1.6, 15.6)], 'casing', seg=20, cap1=True)
            for dx in (-1.3, 1.3):
                for dy in (-1.3, 1.3):
                    box((30 + dx, yb + dy, 0), (0.3, 0.3, 9.0), 'struct', bevel=0.02)
            box((30, yb, 4.0), (1.4, 1.8, 1.2), 'blue', bevel=0.04)
        pipe([(29.0, 18.0, 4.0), (30, 14, 5.0)], 0.3, 'steel', bend=0, flow='coal')
        pipe([(30, 14, 4.0), (30, 11.6, 3.0), (48.8, 11.6, 3.0), (48.8, 2.0, 3.0), (52.8, 0.6, KZ - 0.3)], 0.22, 'steel', bend=1.0, flow='coal')
        pipe([(30, 9.6, 4.0), (30, 4.0, 4.0), (30, 4.0, 13.0), (-10, 4.0, 13.0), (PCX + 3.4, 2.0, 23.6)], 0.2, 'steel', bend=1.2, flow='coal')
        for x in range(20, -10, -10):
            box((x, 4.0, 0), (0.3, 0.3, 12.8), 'struct', bevel=0)


# ---------------------------------------------------------------- grinding unit
def cement_mill(aid, cid, y):
    L = MX1 - MX0
    with ctx(unit='mills', asset=aid):
        prof = [(1.0, -1.4), (MR * 0.92, -0.3), (MR, 0), (MR, L), (MR * 0.92, L + 0.3), (1.0, L + 1.4)]
        lin = [(MR - 0.2, 0.1), (MR - 0.2, L - 0.1)]
        quarters((MX0, y, MZ), prof, 'shell', ax=(1, 0, 0), seg=36, dirs=KDIRS, lining=(lin, 'liner', 'cm'), edge=(MR, MR - 0.2, 0.0, L, 'liner'), heat='cm')
        for xx in (MX0 + 4.0,):
            lathe((xx, y, MZ), [(MR + 0.02, -0.08), (MR + 0.06, 0), (MR + 0.02, 0.08)], 'tyre', ax=(1, 0, 0), seg=36)
        # trunnions, bearings on concrete pedestals
        for (xa, xb) in ((MX0 - 3.0, MX0 - 1.4), (MX1 + 1.4, MX1 + 3.0)):
            cyl((xa, y, MZ), (xb, y, MZ), 1.0, 'steel', seg=20)
            xc = (xa + xb) / 2
            box((xc, y, 0), (2.4, 4.0, MZ - 1.4), 'concrete', bevel=0.08)
            box((xc, y, MZ - 1.4), (1.8, 3.2, 1.6), 'green', bevel=0.12, heat='bearing')
            lathe((xc - 0.8, y, MZ), [(1.2, 0), (1.2, 1.6)], 'green', ax=(1, 0, 0), seg=20, a0=-0.15, a1=math.pi + 0.15, heat='bearing')
        # feed chute and discharge housing
        box((MX0 - 4.6, y, MZ - 0.6), (1.6, 1.6, 4.2), 'casing', bevel=0.06)
        box((MX1 + 4.2, y, 0), (2.6, 3.2, MZ + 2.2), 'casing', bevel=0.08)
        # girth gear (turns), pinion, gearbox, motor
        gx = MX1 - 1.6
        with ctx(spin='x:1.6', origin=(gx, y, MZ), name=f'{aid}.gear'):
            emit(g_gear(gx - 0.35, 0.7, y, MZ, MR + 0.1, MR + 0.62, MR + 0.78, 64), 'tyre')
            lathe((gx, y, MZ), [(MR + 0.08, -0.4), (MR + 0.16, -0.4), (MR + 0.16, 0.4)], 'steel', ax=(1, 0, 0), seg=36)
        lathe((gx - 0.55, y, MZ), [(MR + 1.05, 0), (MR + 1.05, 1.1)], 'yellow', ax=(1, 0, 0), seg=24, a0=math.pi * 1.05, a1=math.pi * 1.95)
        py = y - (MR + 0.7 + 0.45)
        lathe((gx - 0.4, py, MZ), [(0.25, 0), (0.48, 0), (0.48, 0.8), (0.25, 0.8)], 'tyre', ax=(1, 0, 0), seg=20)
        box((gx + 2.0, py, 0), (8.0, 3.0, MZ - 0.9), 'concrete', bevel=0.08)
        cyl((gx + 0.4, py, MZ), (gx + 2.2, py, MZ), 0.24, 'steel', seg=10)
        box((gx + 3.2, py, MZ - 0.9), (2.4, 2.4, 2.6), 'green', bevel=0.12)
        motor((gx + 4.8, py, MZ), (1, 0, 0), 3.2, 1.05, 'blue')
        # discharge bucket elevator to the separator
        bucket_elevator(MX1 + 6.4, y + 2.4, 24.0, w=1.4, d=2.2)
        pipe([(MX1 + 6.4, y + 2.4, 25.4), (86.0, -62.0 + (y + 62) * 0.3, 27.0)], 0.45, 'casing', bend=0, flow='cement')
    with ctx(unit='mills', asset=cid):
        # media charge (cutaway): compartment 1 coarse balls, diaphragm, compartment 2
        emit(g_bed(MX0 + 0.3, MX0 + 3.8, y, MZ, MR - 0.22, -MR * 0.18), 'balls', cut='inner', heat='cm_in')
        emit(g_bed(MX0 + 4.3, MX1 - 0.3, y, MZ, MR - 0.22, -MR * 0.2), 'balls', cut='inner', heat='cm_in')
        lathe((MX0 + 4.05, y, MZ), [(0.4, 0), (MR - 0.2, 0), (MR - 0.2, 0.25), (0.4, 0.25)], 'liner', ax=(1, 0, 0), seg=28, cut='inner', cap0=True)
        k = 0
        for i in range(14):
            for j in range(3):
                bx = MX0 + 0.8 + i * (L - 1.6) / 13
                by = y - 1.1 + j * 1.1 + 0.25 * math.sin(i * 1.7 + j)
                emit(g_icosphere((bx, by, MZ - MR * 0.2 + 0.1), 0.2 if bx < MX0 + 4 else 0.14, 1), 'balls', cut='inner')
                k += 1


def grinding():
    # clinker galleries from the clinker silo to the feed bins
    with ctx(unit='mills', asset=None):
        gallery((CSX, CSY - 12.5, 1.6), (CSX, -36.0, 22.0), w=3.0, h=2.6, flow='clinker')
        gallery((CSX, -36.0, 22.0), (36.0, -36.0, 22.0), w=3.0, h=2.6, flow='clinker')
        gallery((36.0, -36.0, 22.0), (36.0, -74.0, 22.0), w=3.0, h=2.6, flow='clinker')
        for k, (yb, m) in enumerate(((-50.0, 'clinker'), (-58.0, 'gypsum'), (-66.0, 'cementp'), (-74.0, 'clinker'))):
            lathe((36.0, yb, 0), [(0.5, 7.0), (3.0, 10.4), (3.0, 20.6), (2.6, 21.4)], 'casing', seg=24, cap1=True)
            for dx in (-2.1, 2.1):
                for dy in (-2.1, 2.1):
                    box((36.0 + dx, yb + dy, 0), (0.4, 0.4, 10.4), 'struct', bevel=0.02)
            box((36.0, yb, 4.6), (1.4, 3.0, 1.0), 'blue', bevel=0.05)
    for (aid, cid, y) in MILLS:
        with ctx(unit='mills', asset=aid):
            belt([(37.4, y - 2.0, 3.6), (41.0, y - 2.0, 3.6), (MX0 - 4.0, y, MZ + 3.6)], 1.0, 'clinker', legs=True)
        cement_mill(aid, cid, y)
    hall(43.0, -79.0, 81.0, -45.0, 18.0, 'mills', n_cols=4, door=(46, 5, 6))
    # separator structure, separator, process bag filter, mill vent fans
    with ctx(unit='mills', asset=None):
        for x in (82.0, 90.0):
            for y in (-56.0, -68.0):
                box((x, y, 0), (0.8, 0.8, 22.0), 'struct', bevel=0.02)
        box((86.0, -62.0, 22.0), (10.0, 14.0, 0.5), 'struct', bevel=0.04)
        for z in (8.0, 15.0):
            box((86.0, -62.0, z), (9.6, 13.6, 0.14), 'struct', bevel=0)
        lathe((86.0, -62.0, 22.5), [(1.0, 0), (3.2, 2.0), (3.4, 2.2), (3.4, 6.4), (2.2, 7.4)], 'casing', seg=32, cap1=True, heat='sep')
        motor((86.0, -62.0, 29.9), (0, 0, 1), 1.8, 0.6, 'blue')
        duct([(86.0, -62.0, 29.0), (86.0, -66.0, 31.0), (90.0, -76.0, 22.0)], 1.6, 1.6, 'clad', bend=1.4, flow='cement')
        pipe([(86.0, -62.0, 22.5), (86.0, -62.0, 18.0), (MX0 - 4.0, -54.0, 12.0)], 0.4, 'casing', bend=1.0, flow='meal')
        bag_filter(84.0, -82.0, 96.0, -72.0, 12.0, 8.0, asset=None, heat='sep', n_mod=3, unit='mills')
        fan_centrifugal((99.0, -78.0, 0), -math.pi / 2, 1.2, 'steel')
        # cement silos with bulk loading between them
        for yy in (-53.0, -71.0):
            silo(108.0, yy, 7.5, 32.0, roof_house=True)
            pipe([(96.0, -77.0, 20.4), (100.0, yy, 33.0), (104.0, yy, 33.6)], 0.4, 'casing', bend=1.0, flow='cement')
        box((108.0, -62.0, 0), (5.0, 6.0, 0.15), 'concrete2', bevel=0)
        for dx in (-2.2, 2.2):
            box((108.0 + dx, -62.0, 0), (0.4, 0.4, 7.0), 'struct', bevel=0)
        box((108.0, -62.0, 7.0), (5.0, 3.6, 1.2), 'casing', bevel=0.05)
        cyl((108.0, -62.0, 7.0), (108.0, -62.0, 4.6), 0.4, 'steel', seg=10)
        truck((108.0, -62.0), math.pi / 2, body='bulker', cab='blue')


def packing():
    with ctx(unit='pack', asset=None):
        hall(90.0, -102.0, 122.0, -86.0, 13.0, 'pack', n_cols=4, crane=False)
        for yy in (-53.0, -71.0):
            pipe([(108.0, yy - 7.6, 1.6), (108.0, -84.0, 1.6), (108.0, -84.0, 11.0)], 0.4, 'casing', bend=1.0, flow='cement')
        bucket_elevator(118.0, -84.0, 16.0, w=1.4, d=2.0)
    for aid, x in (('PK-01', 100.0), ('PK-02', 113.0)):
        with ctx(unit='pack', asset=aid):
            # feed bin over the packer, rotary packer (turns), bag belt to the truck loader
            lathe((x, -94.0, 0), [(0.3, 7.2), (1.6, 8.6), (1.6, 10.8), (1.2, 11.2)], 'casing', seg=20, cap1=True)
            pipe([(108.0, -84.0, 11.0), (x, -90.0, 11.0), (x, -94.0, 11.2)], 0.3, 'casing', bend=1.0, flow='cement')
            box((x, -94.0, 0), (4.6, 4.6, 0.4), 'concrete2', bevel=0.04)
            with ctx(spin='y:0.8', origin=(x, -94.0, 3.0), name=f'{aid}.rotor'):
                lathe((x, -94.0, 0.4), [(1.9, 0), (1.9, 0.35), (0.6, 0.6), (0.6, 5.6), (1.6, 6.0), (1.6, 6.6), (0.3, 6.8)], 'steel', seg=24, cap1=True)
                for k in range(8):
                    t = k * math.pi / 4
                    bx, by = x + math.cos(t) * 1.75, -94.0 + math.sin(t) * 1.75
                    box((bx, by, 2.2), (0.7, 0.55, 2.4), 'blue', bevel=0.05, rotz=t)
                    box((bx + math.cos(t) * 0.35, by + math.sin(t) * 0.35, 1.6), (0.35, 0.5, 0.6), 'sack', bevel=0.04, rotz=t)
            belt([(x, -96.6, 1.0), (x, -101.6, 1.0), (x, -106.0, 2.8)], 0.8, 'bags', legs=True)
            # telescopic truck loader
            box((x, -103.2, 3.8), (1.6, 3.4, 0.6), 'yellow', bevel=0.05)
            beam((x, -103.0, 4.2), (x, -108.8, 3.4), 0.9, 'yellow')
            truck((x, -112.0), math.pi / 2, body='flat', cab='white')
            for i in range(3):
                box((x + 0.4, -98.5 - i * 1.5, 1.45), (0.55, 0.85, 0.22), 'sack', bevel=0.04)
    with ctx(unit='pack', asset=None):
        # truck loading canopy
        for x in (92.0, 106.5, 121.0):
            for y in (-104.5, -119.5):
                box((x, y, 0), (0.5, 0.5, 8.0), 'struct', bevel=0.02)
        emit(g_box((106.5, -112.0, 8.0), (30.6, 16.4, 0.35), 0), 'roof', cut='cover', panel=new_panel(), n=(0, 0, 1))
        for x in (92.0, 106.5, 121.0):
            beam((x, -104.5, 8.0), (x, -119.5, 8.0), 0.5, 'struct')
    with ctx(unit='pack', asset='BCAM-01'):
        for xx in (100.0, 113.0):
            camera((xx + 2.6, -105.2, 7.6), (xx, -111, 1.8), 1.2)
        cyl((106.5, -104.5, 8.4), (106.5, -104.5, 11.0), 0.12, 'steel', seg=8)
        camera((106.5, -105.0, 10.8), (106.5, -96, 2.0), 1.0)


# ---------------------------------------------------------------- utilities
def utilities():
    with ctx(unit='util', asset='CPP-01'):
        building(-84, -80, -68, -60, 30.0, 'util', mat='casing', windows=False, asset='CPP-01')
        for k in range(9):
            box((-84 + k * 2.0, -80.15, 0), (0.25, 0.25, 30.0), 'struct', bevel=0)
            box((-84.15, -80 + k * 2.5, 0), (0.25, 0.25, 30.0), 'struct', bevel=0)
        for z in (8.0, 16.0, 24.0):
            box((-76, -80.6, z), (17.0, 1.2, 0.14), 'struct', bevel=0)
        box((-76, -70, 30.4), (6, 8, 5), 'casing', bevel=0.08)
        building(-100, -78, -86, -64, 15.0, 'util', asset='CPP-01')
        chimney((-62, -84, 0), 62.0, 2.2, heat='stack3', asset='CPP-01')
        duct([(-68, -74, 10.0), (-64.6, -82.0, 10.0), (-63.6, -84, 10.0)], 1.6, 1.6, 'clad', bend=1.2, flow='gasf')
        bag_filter(-68.0, -96.0, -58.0, -88.0, 8.0, 6.0, asset='CPP-01', n_mod=2, bags_cut=False, unit='util')
        # induced-draught cooling tower cells
        box((-112, -71, 0), (14, 10, 8.4), 'concrete', bevel=0.08)
        for k in range(3):
            lathe((-116.4 + k * 4.4, -71, 8.4), [(1.8, 0), (1.8, 2.6), (2.0, 3.0)], 'clad', seg=24)
        emit(g_box((-112, -71, 0), (16, 12, 0.3), 0), 'water')
        lathe((-60, -66, 0), [(4.5, 0), (4.5, 7.0), (0.0, 8.0)], 'concrete2', seg=28, cap1=True)   # coal bunker dome
    with ctx(unit='util', asset='PWR-01'):
        emit(g_box((-30, -71, 0), (24, 18, 0.1), 0), 'gravel')
        for k, x in enumerate((-36.0, -26.0)):
            transformer((x, -74.0, 0.1), 1.3)
        for x in (-41.0, -19.0):
            for y in (-64.0, -78.0):
                beam((x, y, 0), (x, y, 11.0), 0.35, 'steel')
            beam((x, -64.0, 11.0), (x, -78.0, 11.0), 0.3, 'steel')
        for o in (-2.2, 0, 2.2):
            pipe([(-41.0, -71.0 + o, 9.6), (-19.0, -71.0 + o, 9.6)], 0.07, 'steel', seg=6, bend=0)
        box((-24, -64.0, 0.1), (6.0, 3.6, 3.4), 'wall', bevel=0.06)
        # captive solar field (12 MWp shown as a few tables)
        for r_ in range(6):
            for c_ in range(3):
                with xf((-150 + c_ * 12, -56 - r_ * 6.0, 0)):
                    for dx in (-4.5, 4.5):
                        box((dx, 0, 0), (0.15, 0.15, 1.2), 'steel', bevel=0)
                    emit(([V((-5.4, -1.6, 0.8)), V((5.4, -1.6, 0.8)), V((5.4, 1.6, 2.3)), V((-5.4, 1.6, 2.3))], [(0, 1, 2, 3)], None), 'solar')
    with ctx(unit='util', asset='AC-11'):
        building(18, -52, 30, -44, 5.5, 'util', asset='AC-11')
        for k in range(2):
            lathe((32.5 + k * 3, -48, 0), [(0.0, 0.2), (1.0, 0.5), (1.0, 4.4), (0.0, 4.9)], 'white', seg=18)
            cyl((32.5 + k * 3, -48, 0), (32.5 + k * 3, -48, 0.6), 0.6, 'dark', seg=8)
        pipe([(30.2, -46, 4.0), (32.5, -46.8, 4.0)], 0.12, 'steel', seg=8, bend=0)
    with ctx(unit='util', asset='SCAM-01'):
        for (x, y, lx, ly) in ((-30, -29.0, -26, -20), (30, -29.0, 28, -18), (84, -12.0, 70, -2), (-60, 44.0, -78, 30), (-140, 50.0, -120, 60), (0, -80.0, 10, -92)):
            cyl((x, y, 0), (x, y, 9.0), 0.16, 'steel', seg=8)
            camera((x, y, 9.2), (lx, ly, 0), 1.0)


# ---------------------------------------------------------------- site
def site():
    with ctx(unit='site', asset=None):
        emit(g_box((-25, -14, -0.3), (302, 232, 0.3), 0), 'lawn')
        roads = (((-172, -32), (124, -32), 7), ((-172, 92), (-20, 92), 6), ((-168, -126), (-168, 92), 6), ((124, -126), (124, 60), 6),
                 ((-172, -126), (124, -126), 6), ((-52, -32), (-52, -60), 5), ((20, -32), (20, -40), 5), ((106.5, -32), (106.5, -44), 6),
                 ((-150, 92), (-150, 60), 6), ((-20, 92), (-20, 60), 5), ((112, -32), (112, -28), 5))
        for (p0, p1, w) in roads:
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.06), 0), 'asphalt')
        emit(g_box((106.5, -112, 0), (34, 22, 0.07), 0), 'asphalt')       # truck yard
        for (x0, y0, x1, y1) in ((-130, -28, 92, 60), (28, -80, 122, -38), (-100, -100, -52, -50), (-165, 48, -80, 88)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.09), 0), 'paving')
        emit(g_box((-152, 82, 0), (40, 34, 0.08), 0), 'gravel')
        # central control room, admin, workshop, labs, parking, gate
        building(-16, -56, 4, -44, 9.0, 'site')
        building(-130, -56, -110, -44, 7.0, 'site')
        building(-52, 40, -36, 52, 6.0, 'site')
        emit(g_box((-6, -66, 0), (22, 7, 0.08), 0), 'asphalt')
        cols = ['white', 'blue', 'steel', 'redband', 'white', 'dark', 'steel', 'white']
        for k in range(8):
            car((-15 + k * 2.6, -66), math.pi / 2, cols[k])
        box((-164, -36, 0), (2.4, 2.4, 3), 'wall', bevel=0.06)
        box((-164, -36, 3), (3.0, 3.0, 0.3), 'roof', bevel=0.04)
        box((-168, -35.5, 1.1), (6, 0.15, 0.15), 'redband', bevel=0)
        for k in range(12):
            x = -160 + k * 24
            cyl((x, -36.6, 0), (x, -36.6, 9), 0.12, 'steel', seg=6)
            box((x, -37.4, 8.9), (0.4, 1.8, 0.2), 'steel', bevel=0)
        truck((40, -30.0), 0.0, body='bulker', cab='white')
        truck((-110, -30.0), math.pi, body='flat', cab='blue')
        tree_row((-174, -130), (122, -130), 12)
        tree_row((-174, 98), (-10, 98), 12)
        tree_row((-174, -120), (-174, 80), 12)
        tree_row((128, -120), (128, 56), 12)
        for at in ((-40, -40), (-48, -44), (8, -40), (-136, -40), (-120, -40), (-100, -40), (-80, -40), (12, 60), (24, 66),
                   (0, 70), (-10, 64), (60, 70), (72, 64), (-34, 60), (-30, 70), (-140, -100), (-120, -110), (-90, -116), (60, -110), (40, -116)):
            tree(at)


def build():
    mats()
    site()
    raw_materials()
    preheater()
    gas_train()
    kiln()
    cooler()
    coal_mill()
    grinding()
    packing()
    utilities()


# ---------------------------------------------------------------- export and preview renders
RENDER_VIEWS = {
    'overview': ((-210, -235, 170), (-15, -10, 10), 30),
    'pyro': ((-105, -95, 70), (-10, 0, 25), 30),
    'kiln': ((10, -48, 26), (20, 0, 8), 34),
    'grind': ((140, -150, 75), (80, -70, 8), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'cement.glb'
    renders = args[args.index('--renders') + 1] if '--renders' in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('Plant')
    bpy.context.scene.collection.children.link(col)
    build()
    objs = build_objects(col)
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
        render.VIEWS = RENDER_VIEWS
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
