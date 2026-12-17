"""100 MW coal unit: the 3D twin model, built with Blender (bpy) and exported as one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/power_plant.py --out web/public/models/power-plant.glb [--renders DIR]

Same plant and layout as the old procedural twin (power-twin.jsx). Every mesh of an asset carries the asset id
from demos/power.js in its `asset` property. Cutaway: `cutaway: "cover"` parts (casings, outer walls, top halves)
hide in cutaway; a cover with `n` (outward normal) hides only when it faces the camera, so the far walls stay as
the inside of the box. `cutaway: "inner"` parts show only in cutaway. `heat` names the thermal value (see the
HEAT table in twin-gltf config), `flow` the medium for the animated flow stripes, `spin` a rotating part.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_prism, g_frustum_rect, g_icosphere, g_poly, g_lathe, build_objects, BUCKETS)

# ---------------------------------------------------------------- layout (same as the old twin)
MILLS = [('MILL-A', -14, 11), ('MILL-B', -7, 13.5), ('MILL-C', 0, 16), ('MILL-D', 7, 18.5), ('MILL-E', 14, 21)]
FX0, FX1, FY, FH = -38, -22, 8, 52
BX0, BX1 = -14, -2
MX = -48
TY, TZ = -40, 11.2
HY, DX, DY, DZ = -55, -57, -46, 12.5
CT_CELLS = [(34.5, -24), (42.5, -24), (50.5, -24), (34.5, -32), (42.5, -32), (50.5, -32)]


def mats():
    material('clad', '#c3c8cd', 0.55, 0.42)          # aluminium cladding (boiler casing, insulated pipes)
    material('casing', '#d6d3cb', 0.1, 0.62)         # painted light warm grey casings
    material('steel', '#8e969f', 0.55, 0.45)         # machinery steel
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('dark', '#353b43', 0.3, 0.6)            # bases, frames
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors and pumps (muted brand blue)
    material('teal', '#3d746d', 0.25, 0.45)
    material('gen', '#4d7a69', 0.25, 0.42)           # generator green
    material('turb', '#c7ccd2', 0.7, 0.3)            # turbine lagging
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('refractory', '#8a5a44', 0.0, 0.9)
    material('membrane', '#5c6068', 0.7, 0.45)       # water wall tubes
    material('tube_hot', '#7d4b3b', 0.65, 0.5)       # SH / RH tubes
    material('tube_eco', '#56626f', 0.7, 0.45)
    material('copper', '#b87333', 1.0, 0.35)
    material('blade', '#c4bdab', 1.0, 0.28)
    material('coal', '#1f1f21', 0.0, 0.95)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('redband', '#a9473d', 0.1, 0.6)
    material('white', '#ebebe7', 0.05, 0.55)
    material('glass', '#33475c', 0.4, 0.12)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('water', '#4d7f98', 0.1, 0.08)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('wagon', '#6a5546', 0.3, 0.7)
    material('loco', '#2f5f99', 0.3, 0.45)
    material('pipe_w', '#5f8b73', 0.2, 0.5)          # painted water lines
    material('roof', '#909ca8', 0.5, 0.45)
    material('wall', '#dde1e4', 0.2, 0.55)           # building cladding sheets
    material('ash', '#a39d92', 0.0, 0.9)
    material('lamp', '#ffb48a', 0.0, 0.5, emit=('#ff9a5c', 4.0))


# ---------------------------------------------------------------- reusable equipment
def hvessel(at, ln, r, mat='white', heat=None, saddle=True):
    x, y, z = at
    prof = [(0.0, -r * 0.42), (r * 0.6, -r * 0.34), (r * 0.9, -r * 0.16), (r, 0), (r, ln), (r * 0.9, ln + r * 0.16), (r * 0.6, ln + r * 0.34), (0.0, ln + r * 0.42)]
    lathe((x - ln / 2, y, z), prof, mat, ax=(1, 0, 0), seg=24, heat=heat)
    if saddle:
        for sx in (-ln / 3, ln / 3):
            box((x + sx, y, z - r - 0.25), (0.5, r * 1.5, r * 0.6), 'dark', bevel=0.04)
            box((x + sx, y, 0), (0.7, r * 1.6, max(0.1, z - r - 0.25)), 'concrete', bevel=0.05)
    # nozzles
    cyl((x - ln * 0.25, y, z + r * 0.9), (x - ln * 0.25, y, z + r + 0.35), r * 0.16, 'steel', seg=10)
    cyl((x + ln * 0.3, y, z + r * 0.9), (x + ln * 0.3, y, z + r + 0.35), r * 0.12, 'steel', seg=10)


def motor(p0, ax, ln, r, mat='blue'):
    """TEFC motor: finned body, end bells, fan cowl, terminal box."""
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=20, cap0=True, cap1=True)
    for k in range(9):
        t = 0.14 + k * 0.08
        lathe(p0, [(r * 1.08, ln * t), (r * 1.08, ln * t + ln * 0.025)], mat, ax=a, seg=20)
    cyl(p0 - a * 0.25 * ln, p0, r * 0.2, 'steel', seg=12)
    box(tuple(p0 + a * ln * 0.5 + V((0, 0, r * 0.85))), (r * 0.7, r * 0.6, r * 0.45), mat, bevel=0.03)


def pump_h(at, rot=0.0, s=1.0, mat='blue', multistage=False):
    """Horizontal pump on a skid with motor (+ hydraulic coupling for the BFPs)."""
    with xf(at, rot, s):
        box((0.9, 0, 0), (4.6 if multistage else 2.8, 1.0, 0.22), 'dark', bevel=0.04)
        if multistage:
            lathe((-1.2, 0, 0.62), [(0.25, -0.1), (0.42, 0), (0.42, 0.25), (0.36, 0.3), (0.36, 1.4), (0.42, 1.45), (0.42, 1.7), (0.25, 1.8)], 'steel', ax=(1, 0, 0), seg=18, cap0=True, cap1=True)
            for k in range(5):
                lathe((-0.9 + k * 0.22, 0, 0.62), [(0.4, 0), (0.4, 0.06)], 'steel', ax=(1, 0, 0), seg=18)
            box((0.95, 0, 0.22), (0.9, 0.8, 0.75), 'steel', bevel=0.06)   # hydraulic coupling
            motor((1.6, 0, 0.62), (1, 0, 0), 1.9, 0.42, mat)
            pipe([(-1.0, 0, 1.0), (-1.0, 0, 1.6)], 0.14, 'steel', seg=10)
        else:
            lathe((-0.2, 0, 0.5), [(0.2, -0.25), (0.36, -0.2), (0.38, 0.05), (0.32, 0.25)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
            cyl((-0.2, -0.45, 0.5), (-0.2, -0.9, 0.5), 0.13, 'steel', seg=10)
            cyl((-0.2, 0, 0.82), (-0.2, 0, 1.2), 0.11, 'steel', seg=10)
            cyl((0.15, 0, 0.5), (0.5, 0, 0.5), 0.12, 'steel', seg=10)
            motor((0.55, 0, 0.5), (1, 0, 0), 1.2, 0.34, mat)


def pump_v(at, s=1.0, mat='teal'):
    """Vertical can pump (CEP / CW): motor on a stool over the barrel."""
    with xf(at, 0, s):
        box((0, 0, 0), (1.4, 1.4, 0.25), 'dark', bevel=0.04)
        lathe((0, 0, 0.25), [(0.45, 0), (0.45, 0.5), (0.55, 0.55), (0.55, 0.65), (0.3, 0.7), (0.3, 1.1)], 'steel', seg=18, cap1=True)
        cyl((0, 0, 0.6), (0.9, 0, 0.6), 0.16, 'steel', seg=10)
        motor((0, 0, 1.1), (0, 0, 1), 1.4, 0.42, mat)


def transformer(at, s=1.0, mat='xfmr', rot=0.0):
    with xf(at, rot, s):
        box((0, 0, 0), (3.2, 2.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.3, 1.4, 2.1), mat, bevel=0.06)
        for k in range(7):
            x = -1.05 + k * 0.35
            for y in (-1.0, 1.0):
                box((x, y, 0.5), (0.05, 0.5, 1.7), mat, bevel=0.0)
        cyl((-1.0, 0.45, 2.75), (0.6, 0.45, 2.75), 0.3, mat, seg=16)          # conservator
        for x in (-0.6, 0.0, 0.6):
            lathe((x, -0.35, 2.4), [(0.09, 0)] + [(0.15 if k % 2 else 0.1, 0.1 + k * 0.1) for k in range(9)] + [(0.05, 1.05)], 'porcelain', seg=10)
        for x in (-0.5, 0.0, 0.5):
            lathe((x, 0.2, 2.4), [(0.07, 0), (0.11, 0.1), (0.08, 0.2), (0.11, 0.3), (0.06, 0.55)], 'porcelain', seg=8)
        box((1.25, 0, 0.3), (0.3, 0.8, 1.2), 'steel', bevel=0.03)


# ---------------------------------------------------------------- boiler
def boiler():
    u = 'boiler'
    with ctx(unit=u):
        # main support steel: columns and floor beams (top-supported boiler)
        xs = [-41, -34.5, -28, -21.5, -15, -8, -1]
        ys = [-11, 11]
        with ctx(asset='BLR-01'):
            for x in xs:
                for y in ys:
                    box((x, y, 0), (0.7, 0.7, FH + 6), 'struct', bevel=0.03)
                    box((x, y, 0), (1.3, 1.3, 0.6), 'concrete', bevel=0.05)
            for x in (-41, -1):
                for y in (-4, 4):
                    box((x, y, 0), (0.7, 0.7, FH + 6), 'struct', bevel=0.03)
            for z in (24, 44, FH + 5.6):
                for y in ys:
                    beam((xs[0], y, z), (xs[-1], y, z), 0.45, 'struct')
                for x in (-41, -1):
                    beam((x, -11, z), (x, 11, z), 0.45, 'struct')
            # top girders carrying the hangers
            for x in (-36, -30, -24, -11, -5):
                beam((x, -11, FH + 5.6), (x, 11, FH + 5.6), 0.8, 'struct')
            # gratings / platforms around the furnace at burner and drum level
            for z in (24, 44):
                for y in (-10.2, 10.2):
                    box((-21, y, z), (40, 1.6, 0.12), 'struct', bevel=0)
            # stair and lift tower
            box((-44.5, -9, 0), (4, 4, FH + 9), 'wall', bevel=0.08)
            box((-44.5, -9, FH + 9), (4.4, 4.4, 0.4), 'roof', bevel=0.05)
            for z in range(4, int(FH + 8), 4):
                box((-44.5, -11.05, z), (4.02, 0.06, 1.0), 'glass', bevel=0)

        # ---- furnace walls: cover panels (outer cladding + inner tube membrane) with buckstays
        def wall(c, s, n, asset, heat, ribs_axis='x'):
            pid = new_panel()
            with ctx(asset=asset, cut='cover', panel=pid, n=n, heat=heat):
                box(c, s, 'casing', bevel=0.06)
                # buckstays: horizontal stiffeners on the outside every 4 m
                nx, ny = n[0], n[1]
                z0, z1 = c[2], c[2] + s[2]
                z = z0 + 2.5
                while z < z1 - 1:
                    if abs(nx) > 0.5:
                        box((c[0] + nx * (s[0] / 2 + 0.2), c[1], z), (0.4, s[1] + 0.6, 0.45), 'struct', bevel=0.03)
                    elif abs(ny) > 0.5:
                        box((c[0], c[1] + ny * (s[1] / 2 + 0.2), z), (s[0] + 0.6, 0.4, 0.45), 'struct', bevel=0.03)
                    z += 4
                # inner face: water-wall membrane (corrugated tubes), seen from inside in cutaway
                if abs(nx) > 0.5 or abs(ny) > 0.5:
                    along = 0 if abs(ny) > 0.5 else 1
                    L = s[0] if along == 0 else s[1]
                    k = int(L / 0.7)
                    inner = (c[0] - nx * (s[0] / 2 + 0.03), c[1] - ny * (s[1] / 2 + 0.03))
                    verts, faces = [], []
                    for i in range(k * 2 + 1):
                        t = -L / 2 + L * i / (k * 2)
                        d = 0.0 if i % 2 == 0 else 0.22
                        px = inner[0] - nx * d + (t if along == 0 else 0)
                        py = inner[1] - ny * d + (t if along == 1 else 0)
                        verts += [(px, py, z0 + 0.1), (px, py, z1 - 0.1)]
                    for i in range(k * 2):
                        a, b = i * 2, (i + 1) * 2
                        f = (a, b, b + 1, a + 1)
                        # face towards the inside
                        keep = (along == 0 and ny > 0) or (along == 1 and nx < 0)
                        faces.append(f if keep else tuple(reversed(f)))
                    emit(([V(v) for v in verts], faces, None), 'membrane', asset='WW-01')
        hf = 'fur'
        wall((-30, -FY - 0.2, 4), (FX1 - FX0 + 0.8, 0.4, FH - 4), (0, -1, 0), 'WW-01', hf)
        wall((-30, FY + 0.2, 4), (FX1 - FX0 + 0.8, 0.4, FH - 4), (0, 1, 0), 'WW-01', hf)
        wall((FX0 - 0.2, 0, 4), (0.4, 2 * FY, FH - 4), (-1, 0, 0), 'WW-01', hf)
        wall((FX1 + 0.2, 0, 4), (0.4, 2 * FY, 30), (1, 0, 0), 'WW-01', hf)      # furnace rear wall up to the nose
        # horizontal pass (between furnace and back pass)
        wall(((FX1 + BX0) / 2, -FY - 0.2, 34), (BX0 - FX1, 0.4, FH - 34), (0, -1, 0), 'SH-01', 'hp')
        wall(((FX1 + BX0) / 2, FY + 0.2, 34), (BX0 - FX1, 0.4, FH - 34), (0, 1, 0), 'SH-01', 'hp')
        with ctx(asset='SH-01', heat='hp'):
            box(((FX1 + BX0) / 2, 0, 33.6), (BX0 - FX1, 2 * FY, 0.4), 'casing', bevel=0.04)        # floor of the pass
            emit(g_frustum_rect((FX1 + 1.5, 0, 30), (3, 2 * FY), (1, 2 * FY), 4), 'refractory')     # furnace nose
        # back pass
        wall(((BX0 + BX1) / 2, -FY - 0.2, 12), (BX1 - BX0 + 0.8, 0.4, FH - 12), (0, -1, 0), 'ECO-01', 'eco_gas')
        wall(((BX0 + BX1) / 2, FY + 0.2, 12), (BX1 - BX0 + 0.8, 0.4, FH - 12), (0, 1, 0), 'ECO-01', 'eco_gas')
        wall((BX1 + 0.2, 0, 12), (0.4, 2 * FY, FH - 12), (1, 0, 0), 'ECO-01', 'eco_gas')
        wall((BX0 - 0.2, 0, 12), (0.4, 2 * FY, 22), (-1, 0, 0), 'ECO-01', 'eco_gas')
        # roof / penthouse: one cover panel facing up
        pid = new_panel()
        with ctx(asset='BLR-01', cut='cover', panel=pid, n=(0, 0, 1), heat='roof'):
            box(((FX0 + BX1) / 2, 0, FH), (BX1 - FX0 + 1.2, 2 * FY + 1.2, 2.6), 'clad', bevel=0.12)
            for x in range(-37, -1, 3):
                box((x, 0, FH + 2.6), (0.25, 2 * FY + 1.0, 0.25), 'clad', bevel=0.0)
        # bottom ash hopper (always visible) and back-pass gas hopper
        with ctx(asset='FUR-01', heat='fur'):
            emit(g_frustum_rect(((FX0 + FX1) / 2, 0, 0.8), (FX1 - FX0 - 6, 3), (FX1 - FX0, 2 * FY), 3.2), 'casing')
            box(((FX0 + FX1) / 2, 0, 0), (FX1 - FX0 - 5, 4, 0.8), 'concrete2', bevel=0.05)   # submerged scraper conveyor
            # inside floor glow surface (cutaway)
            box(((FX0 + FX1) / 2, 0, 4.0), (FX1 - FX0 - 0.2, 2 * FY - 0.2, 0.1), 'refractory', bevel=0, cut='inner')
        with ctx(asset='ECO-01', heat='eco_gas'):
            emit(g_frustum_rect(((BX0 + BX1) / 2, 0, 7.5), (5, 5), (BX1 - BX0 + 0.8, 2 * FY + 0.8), 4.5), 'casing')

        # ---- burners: corner windboxes, 5 elevations of nozzles (tangential firing)
        with ctx(asset='FUR-01'):
            for (x, y) in ((FX0, -FY), (FX1, -FY), (FX1, FY), (FX0, FY)):
                sx, sy = (-1 if x < -30 else 1), (-1 if y < 0 else 1)
                box((x + sx * 0.6, y + sy * 0.6, 9), (2.0, 2.0, 15), 'steel', bevel=0.08)
                for z in (11, 13.5, 16, 18.5, 21):
                    cyl((x + sx * 1.6, y + sy * 1.6, z), (x + sx * 2.2, y + sy * 2.2, z), 0.32, 'dark', seg=10)
                    # nozzle tips inside (cutaway)
                    cyl((x - sx * 0.2, y - sy * 0.2, z), (x - sx * 1.0, y - sy * 1.0, z), 0.28, 'dark', seg=8, cut='inner')
                # secondary air duct to the windbox
                duct([(x + sx * 0.6, y + sy * 1.9, 23.5), (x + sx * 0.6, y + sy * 3.0, 23.5), (x + sx * 0.6, sy * 11.5, 23.5)], 1.3, 1.3, 'clad', bend=0.8, heat='hotair')

        # ---- inside the furnace: platen superheater hanging from the roof
        with ctx(asset='SH-01', cut='inner', heat='platen'):
            for k in range(6):
                x = -34 + k * 1.6
                for j in range(10):
                    y = -5.6 + j * 1.25
                    cyl((x, y, FH - 0.4), (x, y, 36.5), 0.17, 'tube_hot', seg=6, caps=False)
                box((x, 0, 36.0), (0.4, 12.0, 0.5), 'tube_hot', bevel=0.15)
            # horizontal pass: final SH then reheater pendants
            for k in range(3):
                x = -21 + k * 0.9
                for j in range(12):
                    y = -6.4 + j * 1.16
                    cyl((x, y, FH - 0.4), (x, y, 42.5), 0.14, 'tube_hot', seg=6, caps=False, heat='fsh')
                box((x, 0, 42.0), (0.32, 13.4, 0.45), 'tube_hot', bevel=0.12, heat='fsh')
        with ctx(asset='RH-01', cut='inner', heat='rh'):
            for k in range(3):
                x = -17.4 + k * 0.9
                for j in range(12):
                    y = -6.4 + j * 1.16
                    cyl((x, y, FH - 0.4), (x, y, 42.5), 0.14, 'copper', seg=6, caps=False)
                box((x, 0, 42.0), (0.32, 13.4, 0.45), 'copper', bevel=0.12)
        # back pass: LTSH banks over the economiser banks (horizontal serpentines)
        with ctx(cut='inner'):
            for k in range(4):
                z = 39 + k * 2.2
                for j in range(9):
                    x = BX0 + 0.9 + j * (BX1 - BX0 - 1.8) / 8
                    cyl((x, -FY + 0.6, z), (x, FY - 0.6, z), 0.16, 'tube_hot', seg=6, caps=False, asset='SH-01', heat='ltsh')
                box(((BX0 + BX1) / 2, -FY + 0.5, z - 0.2), (BX1 - BX0 - 1.0, 0.3, 0.4), 'tube_hot', bevel=0.05, asset='SH-01', heat='ltsh')
                box(((BX0 + BX1) / 2, FY - 0.8, z - 0.2), (BX1 - BX0 - 1.0, 0.3, 0.4), 'tube_hot', bevel=0.05, asset='SH-01', heat='ltsh')
            for k in range(6):
                z = 19 + k * 2.2
                for j in range(9):
                    x = BX0 + 0.9 + j * (BX1 - BX0 - 1.8) / 8
                    cyl((x, -FY + 0.6, z), (x, FY - 0.6, z), 0.16, 'tube_eco', seg=6, caps=False, asset='ECO-01', heat='eco')
                box(((BX0 + BX1) / 2, -FY + 0.5, z - 0.2), (BX1 - BX0 - 1.0, 0.3, 0.4), 'tube_eco', bevel=0.05, asset='ECO-01', heat='eco')
                box(((BX0 + BX1) / 2, FY - 0.8, z - 0.2), (BX1 - BX0 - 1.0, 0.3, 0.4), 'tube_eco', bevel=0.05, asset='ECO-01', heat='eco')

        # ---- steam drum, downcomers, risers, headers
        with ctx(asset='BLR-01', heat='drum'):
            hvessel((-30, 0, FH + 7.2), 15, 1.5, mat='clad', saddle=False)
            for x in (-35, -25):
                box((x, 0, FH + 2.6), (0.5, 3.4, 3.0), 'struct', bevel=0.03)
            for (x, y) in ((FX0 - 0.9, -FY - 0.9), (FX1 + 0.9, -FY - 0.9), (FX1 + 0.9, FY + 0.9), (FX0 - 0.9, FY + 0.9)):
                pipe([(-36 if x < -30 else -24, y * 0.12, FH + 6.0), (x, y, FH + 4.5), (x, y, 4.0), (x, y, 3.4)], 0.42, 'clad', bend=2.0)
            # ring header at the bottom of the water walls
            pipe([(FX0 - 0.9, -FY - 0.9, 3.6), (FX1 + 0.9, -FY - 0.9, 3.6), (FX1 + 0.9, FY + 0.9, 3.6), (FX0 - 0.9, FY + 0.9, 3.6), (FX0 - 0.9, -FY - 0.9, 3.6)], 0.5, 'steel', bend=0.6, asset='WW-01')
            # riser and saturated steam tubes, roof to drum
            for x in (-36, -33, -30, -27, -24):
                for y in (-6, 6):
                    pipe([(x, y, FH + 2.6), (x, y * 0.5, FH + 4.4), (x, y * 0.2, FH + 6.2)], 0.22, 'clad', bend=1.2)
            # safety valves and vents on the drum
            for x in (-33, -27):
                cyl((x, 0, FH + 8.6), (x, 0, FH + 10.2), 0.22, 'steel', seg=10)
                cyl((x, 0, FH + 10.2), (x, 0, FH + 13.5), 0.3, 'clad', seg=12)



def fan_centrifugal(at, rot, s, mat):
    """ID / PA fan: volute casing with an upward discharge, inlet box on the -y side, motor on the +y side."""
    with xf(at, rot, s):
        box((0.4, 0.4, 0), (4.4, 4.8, 0.3), 'concrete', bevel=0.05)
        lathe((0, -0.55, 1.75), [(1.5, 0), (1.62, 0.08), (1.62, 1.02), (1.5, 1.1)], mat, ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
        box((0.85, 0, 1.75), (1.4, 1.1, 1.7), mat, bevel=0.05)                    # discharge (up)
        emit(g_frustum_rect((0.0, -1.35, 1.0), (1.3, 0.6), (1.6, 0.6), 1.6), mat)   # inlet box
        cyl((0, 0.55, 1.75), (0, 1.3, 1.75), 0.18, 'steel', seg=12)
        box((0, 1.0, 0.3), (0.6, 0.5, 1.3), 'dark', bevel=0.04)
        motor((0, 1.45, 1.75), (0, 1, 0), 1.7, 0.6, 'blue')


def fan_axial(at, rot, s, mat):
    """FD fan: axial casing (inlet at -y, discharge at +y), motor upstream of the inlet bell."""
    with xf(at, rot, s):
        box((0.0, -0.8, 0), (2.2, 6.2, 0.3), 'concrete', bevel=0.05)
        lathe((0, -1.8, 1.6), [(1.5, -0.1), (1.5, 0), (1.15, 0.5), (1.15, 2.4), (1.3, 3.2), (1.3, 3.6)], mat, ax=(0, 1, 0), seg=28)
        lathe((0, -1.8, 1.6), [(0.45, 0.4), (0.45, 2.4)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
        for k in range(8):
            t = k * math.pi / 4
            box((math.cos(t) * 0.8, -0.6, 1.6 + math.sin(t) * 0.8 - 0.04), (0.06, 0.6, 0.08), 'steel', bevel=0, rotz=0)
        motor((0, -3.7, 1.6), (0, 1, 0), 1.5, 0.55, 'blue')
        box((0, -3.0, 0.3), (1.1, 1.6, 0.75), 'dark', bevel=0.04)


def _rad(prof, z):
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
    return prof[-1][0]


def _funnel(xa, small, xb, big):
    """Rectangular transition along x: small (sy, sz, cz) at xa to big (by, bz, z0) at xb."""
    sy, sz, cz = small
    by, bz, z0 = big
    A = [(xa, -sy / 2, cz - sz / 2), (xa, sy / 2, cz - sz / 2), (xa, sy / 2, cz + sz / 2), (xa, -sy / 2, cz + sz / 2)]
    B = [(xb, -by / 2, z0), (xb, by / 2, z0), (xb, by / 2, z0 + bz), (xb, -by / 2, z0 + bz)]
    verts = [V(p) for p in A + B]
    faces = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    if xb < xa:
        faces = [tuple(reversed(f)) for f in faces]
    return verts, faces, None


# ---------------------------------------------------------------- air and gas
def air_and_gas():
    u = 'flue'
    with ctx(unit=u):
        # ---- regenerative air preheater: casing in four quarter covers + top cover, rotor inside (spins)
        cx, cy = 6, 0
        with ctx(asset='APH-01', heat='aph'):
            box((cx, cy, 0), (11, 11, 1.2), 'concrete', bevel=0.06)
            for q in range(4):
                a0 = q * math.pi / 2
                mid = a0 + math.pi / 4
                pid = new_panel()
                nn = (math.cos(mid), math.sin(mid), 0)
                lathe((cx, cy, 1.2), [(4.7, 0), (4.7, 10.2)], 'casing', seg=40, a0=a0, a1=a0 + math.pi / 2, cut='cover', panel=pid, n=nn)
                for z in (3.0, 6.0, 9.0):
                    lathe((cx, cy, 1.2 + z), [(4.7, 0), (4.88, 0.05), (4.88, 0.3), (4.7, 0.35)], 'struct', seg=40, a0=a0, a1=a0 + math.pi / 2, cut='cover', panel=pid, n=nn)
            pid = new_panel()
            lathe((cx, cy, 11.4), [(4.75, 0), (4.75, 0.4), (0.0, 0.8)], 'casing', seg=40, cut='cover', panel=pid, n=(0, 0, 1))
            lathe((cx, cy, 1.2), [(4.75, 0), (4.75, 0.4)], 'casing', seg=40, cap0=True)
            # rotor: hub, diaphragms and heating baskets (cold end / hot end), rotates
            with ctx(spin='y:0.35', origin=(cx, cy, 6), name='APH-01.rotor', cut='inner'):
                cyl((cx, cy, 1.4), (cx, cy, 11.2), 0.55, 'dark', seg=16)
                lathe((cx, cy, 2.0), [(0.6, 0), (4.3, 0), (4.3, 3.6), (0.6, 3.6)], 'tube_eco', seg=40, heat='aph_cold')
                lathe((cx, cy, 6.0), [(0.6, 0), (4.3, 0), (4.3, 4.6), (0.6, 4.6)], 'tube_hot', seg=40)
                for k in range(12):
                    t = k * math.pi / 6
                    box((cx + math.cos(t) * 2.45, cy + math.sin(t) * 2.45, 1.8), (3.9, 0.12, 9.0), 'steel', bevel=0, rotz=t)
            box((cx, cy, 10.8), (9.2, 0.9, 0.25), 'dark', bevel=0.02, cut='inner')     # sector plates
            box((cx, cy, 1.8), (9.2, 0.9, 0.25), 'dark', bevel=0.02, cut='inner')
            # gas outlet at the bottom, to the ESP inlet funnel
            duct([(9.4, 0, 3.4), (11.6, 0, 3.4), (11.6, 0, 9.4), (12.2, 0, 9.4)], 3.0, 3.0, 'casing', bend=1.2, heat='gas', flow='gasf')
        # flue gas duct from the back pass hopper over the top of the APH
        with ctx(asset='APH-01', heat='gas'):
            duct([((BX0 + BX1) / 2, 0, 7.6), ((BX0 + BX1) / 2, 0, 4.6), (-2.5, 0, 4.6), (0.0, 0, 14.6), (6, 0, 14.6), (6, 0, 12.0)], 3.6, 3.6, 'casing', bend=2.0, flow='gasf')

        # ---- ESP: three fields, hoppers, roof with TR sets, inlet and outlet funnels
        with ctx(asset='ESP-01', heat='esp'):
            for i in range(3):
                x = 16 + i * 5.2
                box((x, 0, 5), (5.1, 11, 9), 'casing', bevel=0.08)
                for dy in (-5.5, 5.5):
                    for xx in (-1.7, 0, 1.7):
                        box((x + xx, dy + (0.08 if dy > 0 else -0.08), 5.2), (0.18, 0.2, 8.6), 'struct', bevel=0)
                box((x, 0, 14), (4.6, 10, 1.4), 'roof', bevel=0.08)
                box((x - 1, 2.2, 15.4), (1.6, 1.4, 1.4), 'xfmr', bevel=0.05)        # TR set
                box((x + 1.2, -2.6, 15.4), (1.2, 1.0, 1.0), 'steel', bevel=0.05)     # rapper drive
                for dy in (-2.75, 2.75):
                    emit(g_frustum_rect((x, dy, 1.4), (0.8, 0.8), (4.8, 5.3), 3.6), 'casing')
                    cyl((x, dy, 1.4), (x, dy, 0.6), 0.3, 'steel', seg=10)
                for dy in (-5.2, 5.2):
                    for dx in (-2.3, 2.3):
                        box((x + dx, dy, 0), (0.6, 0.6, 5), 'struct', bevel=0.02)
            emit(_funnel(12.2, (3.0, 3.0, 9.4), 13.45, (10.6, 8.6, 5.2)), 'casing')
            emit(_funnel(31.4, (3.0, 3.0, 9.4), 28.75, (10.6, 8.6, 5.2)), 'casing')
            box((21.2, -5.6, 15.4), (15.4, 1.0, 0.1), 'struct', bevel=0)

        # ---- ID fans and the ducts to the stack
        for id_, y in (('ID-A', -5), ('ID-B', 5)):
            with ctx(asset=id_):
                fan_centrifugal((38, y, 0), -math.pi / 2, 1.25, 'steel')
                duct([(31.4, 0, 9.4), (33.4, 0, 9.4), (34.6, y * 0.7, 4.6), (35.6, y, 2.3), (36.4, y, 2.3)], 1.6, 1.6, 'casing', bend=1.2, heat='gas', flow='gasf')
                duct([(38, y - 1.05, 3.6), (38, y - 1.05, 6.6), (43.0, y * 0.35, 6.6), (45.0, y * 0.12, 6.6)], 1.5, 1.5, 'casing', bend=1.3, heat='gas', flow='gasf')
        with ctx(asset='STK-01', heat='gas'):
            duct([(44.0, 0, 6.6), (46.0, 0, 6.6)], 2.2, 2.2, 'casing', bend=0)
            chimney((48, 0, 0), 82, 3.6)

        # ---- FD fans (axial) and PA fans (radial), cold air ducts into the APH, hot air out
        for id_, x, tx in (('FD-A', 1.5, 4.8), ('FD-B', 8.5, 7.2)):
            with ctx(asset=id_):
                fan_axial((x, -16, 0), 0, 1.0, 'gen')
                duct([(x, -14.2, 1.6), (x, -12.0, 1.6), (tx, -6.5, 2.2), (tx, -3.0, 2.2)], 1.5, 1.5, 'clad', bend=1.0, flow='air', heat='air')
        for id_, x, tx in (('PA-A', 1.5, 4.8), ('PA-B', 8.5, 7.2)):
            with ctx(asset=id_):
                fan_centrifugal((x, 16, 0), 0, 1.0, 'steel')
                duct([(x + 0.85, 16, 3.3), (x + 0.85, 16, 4.4), (x + 0.85, 12.0, 4.4), (tx, 6.5, 2.6), (tx, 3.0, 2.2)], 1.1, 1.1, 'clad', bend=0.8, flow='air', heat='air')
        with ctx(asset='FD-A', heat='hotair'):
            duct([(6, -3.0, 12.6), (6, -9.6, 14.6), (6, -13.2, 16.6), (-2, -13.2, 16.6), (-30, -13.2, 16.6), (-30, -11.6, 17.6), (-30, -11.6, 23.5)], 2.0, 2.0, 'clad', bend=2.0, flow='hotair')
            duct([(-38.6, -11.6, 23.5), (-21.4, -11.6, 23.5)], 1.6, 1.6, 'clad', bend=0)
            duct([(-38.6, 11.6, 23.5), (-21.4, 11.6, 23.5)], 1.6, 1.6, 'clad', bend=0)
        with ctx(asset='PA-A', heat='hotair'):
            duct([(6, 3.0, 12.6), (6, 9.6, 9.0), (6, 12.6, 6.5), (-2, 12.6, 6.5), (-30, 12.6, 6.5), (MX + 3.4, 12.6, 6.5), (MX + 3.4, 12.6, 3.0), (MX + 3.4, 8.0, 3.0), (MX + 3.4, -15.5, 3.0)], 1.4, 1.4, 'clad', bend=1.2, flow='hotair')
            for _, y, _z in MILLS:
                duct([(MX + 3.4, y + 1.2, 3.0), (MX + 1.6, y + 1.2, 3.0)], 0.8, 0.8, 'clad', bend=0)

        # ---- ash: silo, pipes
        with ctx(asset='ASH-01', unit='ash'):
            ash_silo((22, 20, 0))
            pipe([(16, 3.2, 1.2), (16, 9.5, 1.2), (21, 9.5, 1.2), (21, 17.5, 1.2), (21, 17.5, 15.6), (21.5, 19, 16.6)], 0.22, 'steel', bend=0.8, flow='ash')
            pipe([(-30, 2.2, 0.6), (-30, 25, 0.6), (19, 25, 0.6), (19, 21.5, 0.6), (19, 21.5, 4.2)], 0.25, 'steel', bend=1.0, flow='ash')


def chimney(at, h, r):
    x, y, _ = at
    prof = [(r * 1.35, 0), (r * 1.3, 1.2), (r * 1.12, h * 0.3), (r * 0.82, h * 0.85), (r * 0.78, h)]
    zp = [(a, b) for a, b in prof]
    lathe((x, y, 0), prof, 'concrete', seg=40, heat='stack')
    lathe((x, y, h - 0.4), [(r * 0.8, 0), (r * 0.86, 0.3), (r * 0.86, 1.2), (r * 0.62, 1.4), (r * 0.62, 0.9)], 'dark', seg=40)
    for z0, z1 in ((h - 13.5, h - 11.0), (h - 8.5, h - 6.0), (h - 3.5, h - 1.0)):
        lathe((x, y, 0), [(_rad(zp, z0) + 0.04, z0), (_rad(zp, z1) + 0.04, z1)], 'redband', seg=40)
    for z in (h * 0.3, h * 0.62, h - 6.6):
        rr = _rad(zp, z) + 0.05
        lathe((x, y, z), [(rr, 0), (rr + 1.0, 0), (rr + 1.0, 0.14), (rr, 0.14)], 'struct', seg=32)
        lathe((x, y, z), [(rr + 1.0, 0.14), (rr + 1.0, 1.1)], 'struct', seg=32)
    for k in range(4):
        t = k * math.pi / 2 + 0.4
        emit(g_icosphere((x + math.cos(t) * r * 0.84, y + math.sin(t) * r * 0.84, h + 1.1), 0.25, 1), 'lamp')
    # ladder
    box((x - _rad(zp, 1.0) - 0.3, y, 0), (0.2, 0.7, h * 0.3), 'struct', bevel=0)

def ash_silo(at):
    x, y, _ = at
    r = 3.2
    lathe((x, y, 0), [(0.5, 4.2), (r, 7.2), (r, 17), (r * 0.9, 17.6), (0.8, 18.2)], 'casing', seg=32, cap1=True, heat='ash')
    for k in range(4):
        t = k * math.pi / 2 + math.pi / 4
        box((x + math.cos(t) * r * 0.85, y + math.sin(t) * r * 0.85, 0), (0.6, 0.6, 7.4), 'struct', bevel=0.02)
    box((x, y, 18.2), (2.2, 2.2, 1.4), 'steel', bevel=0.05)          # bag filter
    box((x, y + 4.6, 0), (4.0, 6.0, 0.1), 'concrete2', bevel=0)      # truck bay


# ---------------------------------------------------------------- coal
def coal():
    u = 'coal'
    with ctx(unit=u, asset='CHP-01'):
        # stockpile: windrow with a rounded crest
        px, plen, pw, ph = -94, 24, 12, 6.5
        verts, faces = [], []
        nx_, ny_ = 14, 9
        for i in range(nx_ + 1):
            for j in range(ny_ + 1):
                xx = px - plen / 2 + plen * i / nx_
                yy = -pw / 2 + pw * j / ny_
                ex = max(0.0, 1 - (abs(xx - px) / (plen / 2)) ** 6)
                ey = 1 - (abs(yy) / (pw / 2)) ** 1.6
                z = ph * max(0.0, ey) * ex ** 0.5 + 0.05 * math.sin(i * 1.7 + j * 2.3)
                verts.append(V((xx, yy, max(0.02, z))))
        for i in range(nx_):
            for j in range(ny_):
                a = i * (ny_ + 1) + j
                faces.append((a, a + ny_ + 1, a + ny_ + 2, a + 1))
        emit((verts, faces, None), 'coal')
        # second pile and stacker-reclaimer on its rail
        emit(_shift((verts, faces, None), (0, -11.5, 0), 0.6), 'coal')
        for yy in (-6.9, -6.1):
            box((-94, yy, 0), (34, 0.15, 0.15), 'steel', bevel=0)
        with xf((-89, -6.5, 0)):
            box((0, 0, 0.15), (4.0, 3.2, 1.2), 'yellow', bevel=0.08)
            lathe((0, 0, 1.35), [(1.4, 0), (1.4, 0.5)], 'yellow', seg=24, cap1=True)
            box((0, 0, 1.85), (2.2, 2.2, 2.2), 'yellow', bevel=0.08)
            beam((0, 0, 3.0), (-11, 5.5, 3.8), 0.9, 'yellow')
            beam((1.5, 0, 3.8), (5.5, -2.5, 6.5), 0.5, 'yellow')
            lathe((-11.3, 5.6, 3.8), [(0.0, -0.5), (1.6, -0.5), (1.6, 0.5), (0.0, 0.5)], 'dark', ax=(1, -0.5, 0), seg=20)
        # crusher house
        box((-74, 0, 0), (8, 8, 12), 'wall', bevel=0.1)
        emit(g_prism([(-78.2, -4.2, 12), (-69.8, -4.2, 12), (-69.8, 4.2, 12), (-78.2, 4.2, 12)], 0.4), 'roof')
        for z in (3, 6.5, 10):
            box((-74, -4.03, z), (7.0, 0.08, 1.0), 'glass', bevel=0)
        # galleries on trestles
        gallery((-84, 0, 1.6), (-78, 0, 9.4))
        gallery((-70, 0, 9.8), (MX - 4.2, 0, 37.6))
        # bunker bay: structure with cladding, five bunkers
        box((MX, 0, 26), (9, 38, 14), 'wall', bevel=0.12)
        box((MX, 0, 40), (9.4, 38.4, 0.5), 'roof', bevel=0.06)
        for yy in range(-16, 18, 4):
            box((MX - 4.53, yy, 30), (0.08, 2.4, 1.2), 'glass', bevel=0)
        for yy in (-18.5, -10.5, -3.5, 3.5, 10.5, 18.5):
            for dx in (-3.8, 3.8):
                box((MX + dx, yy, 0), (1.0, 1.0, 26), 'concrete', bevel=0.05)
        for yy in (-18.5, 18.5):
            box((MX, yy, 12), (8.6, 0.8, 0.8), 'concrete', bevel=0.05)
        for id_, y, zb in MILLS:
            lathe((MX, y, 16.5), [(0.5, 0), (0.5, 1.0), (2.8, 5.5), (2.8, 9.5)], 'steel', seg=24, cap1=False)
            # gravimetric feeder and down-spout
            box((MX, y, 13.6), (1.3, 2.6, 1.3), 'blue', bevel=0.06, asset=id_)
            pipe([(MX, y, 16.6), (MX, y, 14.9)], 0.3, 'steel', seg=10, asset=id_)
            pipe([(MX, y - 0.9, 13.6), (MX, y - 0.9, 6.4)], 0.3, 'steel', seg=10, flow='coal', asset=id_)
    for id_, y, zb in MILLS:
        with ctx(unit=u, asset=id_):
            bowl_mill((MX, y, 0), (FX0 - 1.8, y * 0.42, zb))


def _shift(geom, d, s=1.0):
    verts, faces, uvs = geom
    c = V((-94, 0, 0))
    return [V((c.x + (v.x - c.x) * s + d[0], c.y + (v.y - c.y) * s + d[1], v.z * s + d[2])) for v in verts], faces, uvs


def gallery(p0, p1, w=2.6, h=2.4):
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    dh = V((d.x, d.y, 0)).normalized()
    side = V((-dh.y, dh.x, 0))
    pts = [p0, p1]
    duct([tuple(p0 + V((0, 0, h / 2))), tuple(p1 + V((0, 0, h / 2)))], w, h, 'wall', bend=0, flow=None)
    # roof ridge and window band
    duct([tuple(p0 + V((0, 0, h + 0.12))), tuple(p1 + V((0, 0, h + 0.12)))], w + 0.3, 0.22, 'roof', bend=0)
    n = max(1, int(d.length / 10))
    for i in range(1, n + 1):
        q = p0 + d * (i / (n + 0.4))
        if q.z < 1.5:
            continue
        for s_ in (-1, 1):
            o = side * (w / 2 - 0.2) * s_
            beam((q.x + o.x, q.y + o.y, 0), (q.x + o.x, q.y + o.y, q.z), 0.4, 'struct')
        beam(tuple(q - side * (w / 2)), tuple(q + side * (w / 2)), 0.3, 'struct')
    pipe([tuple(p0 + V((0, 0, 0.6))), tuple(p1 + V((0, 0, 0.6)))], 0.3, 'coal', seg=6, flow='coal', cut='inner')


def bowl_mill(at, to):
    x, y, _ = at
    box((x, y, 0), (4.4, 4.4, 0.5), 'concrete', bevel=0.05)
    lathe((x, y, 0.5), [(1.9, 0), (1.9, 1.6), (2.1, 1.7), (2.1, 2.0), (2.0, 2.2), (2.0, 3.4), (1.2, 4.8), (0.7, 5.4), (0.5, 6.0)], 'steel', seg=28, cap1=True, heat='mill')
    lathe((x, y, 0.5), [(2.15, 2.3), (2.15, 2.5)], 'dark', seg=28)
    box((x + 2.6, y, 0.5), (1.6, 1.3, 1.1), 'dark', bevel=0.06)   # gearbox drive
    motor((x + 3.4, y, 1.1), (1, 0, 0), 1.6, 0.45, 'blue')
    # coal pipes up to the burners (pipe from classifier top)
    pipe([(x, y, 6.0), (x, y, to[2] - 1.0), (x + 1.2, y, to[2]), (to[0], to[1], to[2])], 0.28, 'steel', bend=1.4, flow='coal')


# ---------------------------------------------------------------- turbine island
def turbine_island():
    u = 'tg'
    with ctx(unit=u):
        # pedestal deck on columns
        with ctx(asset=None):
            box((-20, TY, 7.6), (54, 11, 1.2), 'concrete', bevel=0.12)
            for x in (-45, -35, -25, -15, -5, 5):
                for yy in (TY - 4.6, TY + 4.6):
                    box((x, yy, 0), (1.3, 1.3, 7.6), 'concrete', bevel=0.06)
            # operating floor around the machine (grating band)
            box((-20, TY - 7.2, 8.4), (60, 3.0, 0.15), 'struct', bevel=0)
            box((-20, TY + 7.2, 8.4), (60, 3.0, 0.15), 'struct', bevel=0)
        ax = (1, 0, 0)
        with ctx(asset='TG-01'):
            # HP turbine: lower half (visible), upper half (cover), rotor inside
            for (x0, prof, heat) in ((-45.5, [(1.2, 0), (1.8, 1.0), (2.0, 4.4), (1.4, 6.0)], 'hpt'),
                                     (-37.5, [(1.4, 0), (2.2, 1.2), (2.4, 6.6), (1.6, 8.0)], 'ipt')):
                lathe((x0, TY, TZ), prof, 'turb', ax=ax, seg=32, a0=0, a1=math.pi, heat=heat)
                lathe((x0, TY, TZ), prof, 'turb', ax=ax, seg=32, a0=math.pi, a1=2 * math.pi, cut='cover', heat=heat)
                # horizontal joint flange
                box((x0 + prof[-1][1] / 2, TY, TZ - 0.1), (prof[-1][1] * 0.95, max(p[0] for p in prof) * 2 + 0.5, 0.2), 'steel', bevel=0.03)
                # end caps of the lower half
                emit(g_lathe((x0, TY, TZ), [(0.0, 0), (prof[0][0], 0)], ax, 32, a0=0, a1=math.pi), 'turb', heat=heat)
                emit(g_lathe((x0 + prof[-1][1], TY, TZ), [(prof[-1][0], 0), (0.0, 0)], ax, 32, a0=0, a1=math.pi), 'turb', heat=heat)
            # LP: exhaust hood, lower box + upper hood cover
            box((-20, TY, 7.0), (12.4, 8.2, 4.2), 'turb', bevel=0.12, heat='lpt')
            lathe((-26.2, TY, TZ), [(4.0, 0), (4.0, 12.4)], 'turb', ax=ax, seg=40, a0=math.pi, a1=2 * math.pi, cut='cover', heat='lpt')
            emit(g_lathe((-26.2, TY, TZ), [(0.0, 0), (4.0, 0)], ax, 40, a0=math.pi, a1=2 * math.pi), 'turb', cut='cover', heat='lpt')
            emit(g_lathe((-13.8, TY, TZ), [(4.0, 0), (0.0, 0)], ax, 40, a0=math.pi, a1=2 * math.pi), 'turb', cut='cover', heat='lpt')
            # bearing pedestals
            for x in (-46.6, -38.6, -28.8, -12.4, -0.6):
                box((x, TY, 8.8), (1.4, 2.6, 2.2), 'steel', bevel=0.08)
            # rotor: shaft and blade rows (spins about x)
            with ctx(spin='x:1.2', origin=(-20, TY, TZ), name='TG-01.rotor', cut='inner'):
                cyl((-47.5, TY, TZ), (-12.0, TY, TZ), 0.42, 'steel', seg=16)
                rows = [(-44.6 + k * 1.05, 0.55, 1.05 + k * 0.1, 26) for k in range(5)] + \
                       [(-36.3 + k * 1.15, 0.7, 1.3 + k * 0.14, 28) for k in range(6)] + \
                       [(-20 + sd * (1.2 + k * 1.5), 1.0, 1.6 + k * 0.55, 30) for k in range(4) for sd in (-1, 1)]
                for (x, hub, tip, nb) in rows:
                    lathe((x - 0.2, TY, TZ), [(0.4, 0), (hub, 0.05), (hub, 0.4), (0.4, 0.45)], 'steel', ax=ax, seg=24)
                    for b in range(nb):
                        t = 2 * math.pi * b / nb
                        emit(_blade((x, TY, TZ), t, hub, tip, 0.34), 'blade')
            # couplings
            for x in (-39.2, -29.4, -12.4):
                cyl((x - 0.3, TY, TZ), (x + 0.3, TY, TZ), 0.75, 'steel', seg=20, cut='inner')
        with ctx(asset='GEN-01', heat='gen'):
            prof = [(1.6, -0.4), (2.8, 0), (2.8, 9.0), (1.6, 9.4)]
            lathe((-11, TY, TZ), prof, 'gen', ax=ax, seg=36, a0=0, a1=math.pi)
            lathe((-11, TY, TZ), prof, 'gen', ax=ax, seg=36, a0=math.pi, a1=2 * math.pi, cut='cover')
            emit(g_lathe((-11.4, TY, TZ), [(0.0, 0), (1.6, 0)], ax, 36, a0=0, a1=math.pi), 'gen')
            emit(g_lathe((-1.6, TY, TZ), [(1.6, 0), (0.0, 0)], ax, 36, a0=0, a1=math.pi), 'gen')
            box((-6.5, TY, 8.2), (9.6, 6.4, 0.6), 'gen', bevel=0.06)
            # stator core and winding overhang (inner)
            lathe((-10.2, TY, TZ), [(2.5, 0), (2.5, 7.6), (1.5, 7.6), (1.5, 0)], 'copper', ax=ax, seg=36, a0=0, a1=math.pi, cut='inner')
            with ctx(spin='x:1.2', origin=(-6.5, TY, TZ), name='GEN-01.rotor', cut='inner'):
                cyl((-10.8, TY, TZ), (-2.0, TY, TZ), 1.3, 'steel', seg=24)
                for k in range(8):
                    t = k * math.pi / 4
                    box((-6.4, TY + math.cos(t) * 1.25, TZ + math.sin(t) * 1.25 - 0.1), (7.6, 0.2, 0.2), 'copper', bevel=0, rotz=0)
            # coolers on top (TEWAC) and exciter
            box((-6.5, TY, TZ + 2.6), (5.2, 3.0, 1.4), 'gen', bevel=0.1, cut='cover')
            lathe((-1.0, TY, TZ), [(1.0, 0), (1.15, 0.2), (1.15, 3.2), (0.8, 3.6)], 'blue', ax=ax, seg=28, cap0=True, cap1=True)
            box((1.2, TY, 8.8), (3.6, 2.6, 0.6), 'dark', bevel=0.04)
            # neutral / line terminal box and bus duct start
            box((-6.5, TY - 3.6, 6.0), (3.2, 1.8, 2.2), 'gen', bevel=0.06)

        # condenser under the LP: front wall and top are covers, tube bundle inside
        with ctx(asset='COND-01', heat='cond'):
            cx0, cx1, cz0, cz1 = -25.5, -14.5, 0.6, 7.0
            for (c, s, n) in (((-20, TY - 4.6, cz0), (11, 0.3, cz1 - cz0), (0, -1, 0)),
                              ((-20, TY + 4.6, cz0), (11, 0.3, cz1 - cz0), (0, 1, 0))):
                pid = new_panel()
                box(c, s, 'steel', bevel=0.05, cut='cover', panel=pid, n=n)
                for xx in (-23, -20, -17):
                    box((xx, c[1] + n[1] * 0.25, cz0), (0.3, 0.2, cz1 - cz0), 'struct', bevel=0, cut='cover', panel=pid, n=n)
            box((-20, TY, 0), (11.6, 9.8, 0.6), 'concrete', bevel=0.05)
            box((-20, TY, cz0), (11, 9, 0.3), 'steel', bevel=0.03)                  # hotwell floor
            for sx in (-1, 1):
                box((-20 + sx * 6.1, TY, cz0), (1.2, 8.0, 5.0), 'blue', bevel=0.12)  # water boxes
                for yy in (-2.2, 2.2):
                    cyl((-20 + sx * 6.7, TY + yy, 2.6), (-20 + sx * 8.4, TY + yy, 2.6), 0.75, 'pipe_w', seg=20)
            for k in range(8):
                for j in range(3):
                    yy = TY - 3.4 + k * 0.97
                    zz = 1.8 + j * 1.2 + (k % 2) * 0.5
                    cyl((-25.2, yy, zz), (-14.8, yy, zz), 0.28, 'tube_eco', seg=8, caps=False, cut='inner')
            box((-20, TY, cz1 - 0.2), (10.4, 8.4, 0.6), 'steel', bevel=0.05)        # neck under the LP

        # main steam, cold and hot reheat, crossover
        with ctx(unit='boiler'):
            pipe([(-19, -FY - 1.2, FH + 1.2), (-19, -FY - 1.6, 20), (-19, -36, 20), (-46.5, -36, 20), (-46.5, TY, 20), (-46.5, TY, TZ + 1.8)], 0.55, 'clad', bend=1.8, asset='BLR-01', flow='steam', heat='steam')
            cyl((-19, -FY - 1.6, 42.5), (-19, -FY - 1.6, 39.4), 0.85, 'steel', seg=16, asset='ATT-01', heat='steam')
            pipe([(-38.6, TY + 1.8, TZ + 1.8), (-38.6, TY + 1.8, 22), (-38.6, -34, 22), (-16.5, -34, 22), (-16.5, -FY - 1.6, 22), (-16.5, -FY - 1.6, 46)], 0.48, 'clad', bend=1.8, asset='RH-01', flow='crh', heat='crh')
            pipe([(-14.5, -FY - 1.2, 50), (-14.5, -FY - 1.6, 24), (-14.5, -32, 24), (-35.6, -32, 24), (-35.6, TY + 2.2, 24), (-35.6, TY + 2.2, TZ + 2.0)], 0.5, 'clad', bend=1.8, asset='RH-01', flow='steam', heat='hrh')
        pipe([(-29.6, TY, TZ + 2.2), (-29.6, TY, TZ + 5.4), (-22, TY, TZ + 5.4), (-22, TY, TZ + 4.0)], 0.6, 'clad', bend=1.5, asset='TG-01', flow='steam', heat='ipt', cut='cover')
        # pipe rack along the boiler front (supports for the steam lines)
        for x in (-44, -34, -24, -16):
            box((x, -34.6, 0), (0.5, 0.5, 24.5), 'struct', bevel=0.02, unit='boiler')
            box((x, -32.8, 19.4), (0.4, 4.4, 0.4), 'struct', bevel=0.02, unit='boiler')


def _blade(c, t, hub, tip, w):
    """One twisted blade as a thin quad strip from hub to tip at angle t around the x axis."""
    cx, cy, cz = c
    verts, faces = [], []
    n = 3
    for i in range(n + 1):
        r = hub + (tip - hub) * i / n
        tw = 0.5 + 0.5 * i / n
        dirv = V((0, math.cos(t), math.sin(t)))
        tng = V((0, -math.sin(t), math.cos(t)))
        a = V((math.cos(tw), 0, 0)) * (w / 2) + tng * math.sin(tw) * (w / 2)
        p = V(c) + dirv * r
        verts += [p - a, p + a]
    for i in range(n):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2))
        faces.append((a + 2, a + 3, a + 1, a))
    return verts, faces, None


# ---------------------------------------------------------------- feed cycle
EXTS = [('HPH-6', -42.5, (-45, HY, 3.2)), ('HPH-5', -39, (-38.5, HY, 3.2)), ('DEA-01', -32, (DX + 1.5, DY, DZ)),
        ('LPH-3', -24, (-23.5, HY, 3)), ('LPH-2', -18.5, (-18, HY, 3)), ('LPH-1', -15.6, (-12.5, HY, 3))]


def feed_cycle():
    u = 'feed'
    with ctx(unit=u):
        for id_, x in (('HPH-6', -45), ('HPH-5', -38.5)):
            with ctx(asset=id_, heat='hph'):
                hvessel((x, HY, 3.2), 5.4, 1.05, mat='clad')
        with ctx(asset='DEA-01', heat='dea'):
            box((DX, DY, DZ - 2.9), (11, 4.6, 0.5), 'concrete', bevel=0.05)
            for x in (DX - 4.5, DX + 4.5):
                for y in (DY - 1.8, DY + 1.8):
                    box((x, y, 0), (0.9, 0.9, DZ - 2.9), 'concrete', bevel=0.05)
            hvessel((DX, DY, DZ), 9, 1.6, mat='clad', saddle=False)
            for sx in (-3, 3):
                box((DX + sx, DY, DZ - 2.4), (0.6, 2.4, 0.9), 'dark', bevel=0.03)
            lathe((DX + 2, DY, DZ + 1.2), [(1.0, 0), (1.0, 3.2), (0.8, 3.7), (0.3, 3.95)], 'clad', seg=24, cap1=True)
            cyl((DX + 2, DY, DZ + 5.1), (DX + 2, DY, DZ + 6.6), 0.12, 'steel', seg=8)
        for id_, x in (('LPH-3', -23.5), ('LPH-2', -18), ('LPH-1', -12.5)):
            with ctx(asset=id_, heat='lph'):
                hvessel((x, HY, 3), 4.4, 0.85, mat='clad')
        # extraction lines from the turbine to the heaters
        for id_, xt, h in EXTS:
            top = h[2] + (1.6 if id_ == 'DEA-01' else 1.05)
            pipe([(xt, TY - 1.8, TZ - 1.4), (xt, TY - 7, TZ - 1.4), (xt, TY - 7, top + 1.2), (h[0], TY - 7, top + 1.2), (h[0], h[1], top + 1.2), (h[0], h[1], top)], 0.3, 'clad', bend=0.9, asset=id_, flow='ext', heat='ext')
        # pumps
        for id_, x in (('BFP-A', -60), ('BFP-B', -55), ('BFP-C', -50)):
            with ctx(asset=id_):
                pump_h((x, -62, 0), math.pi / 2, 1.25, 'blue', multistage=True)
        for id_, x in (('CEP-A', -14), ('CEP-B', -10)):
            with ctx(asset=id_):
                pump_v((x, -47.5, 0), 1.0, 'teal')
        # condensate: hotwell, CEP, LP heaters, deaerator
        pipe([(-14.6, -45, 1.0), (-14.0, -47.0, 1.0), (-11, -50, 1.6), (-10.5, HY + 2.4, 1.2), (-25.6, HY + 2.4, 1.2), (-25.6, -57.6, 1.2), (DX + 5.4, -57.6, 1.2), (DX + 5.4, DY, 1.2), (DX + 5.4, DY, DZ), (DX + 4.4, DY, DZ)], 0.26, 'pipe_w', bend=0.8, asset='CEP-A', flow='water', heat='cw_cond')
        # feedwater: deaerator to BFPs, HP heaters and up to the economiser
        pipe([(DX - 2, DY, DZ - 1.6), (DX - 2, DY, 1.2), (-55, DY, 1.2), (-55, -60.4, 1.2)], 0.3, 'pipe_w', bend=0.8, asset='DEA-01', flow='water', heat='fw')
        pipe([(-50, -60.4, 1.6), (-50, HY - 1.8, 1.6), (-36, HY - 1.8, 1.6), (-36, HY, 2.2), (-48.5, HY, 2.2), (-49.5, HY, 2.2), (-49.5, -25, 2.2), (-6, -25, 2.2), (-6, -FY - 1.0, 2.2), (-6, -FY - 1.0, 24)], 0.34, 'pipe_w', bend=1.0, asset='BFP-A', flow='water', heat='fw')
        pipe([(-1.6, FY + 0.8, 33), (-1.6, FY + 1.6, 33), (-1.6, FY + 1.6, FH + 2.6), (-24, 1.6, FH + 6.0)], 0.32, 'clad', bend=1.4, asset='ECO-01', flow='water', heat='fw', unit='boiler')


# ---------------------------------------------------------------- CW, electrical
def cooling_and_power():
    with ctx(unit='cw'):
        with ctx(asset='CT-01', heat='tower'):
            # basin and cells (counter-flow, induced draft), louvres, fan decks and stacks
            box((42.5, -28, 0), (25, 17, 1.0), 'concrete', bevel=0.08)
            emit(g_box((42.5, -28, 0.9), (24.2, 16.2, 0.12), 0), 'water')
            for (x, y) in CT_CELLS:
                box((x, y, 1.0), (7.9, 7.9, 7.2), 'concrete2', bevel=0.06)
                for side in (-1, 1):
                    for k in range(6):
                        box((x, y + side * 3.98, 1.6 + k * 0.42), (7.0, 0.1, 0.18), 'dark', bevel=0)
                box((x, y, 8.2), (8.0, 8.0, 0.4), 'concrete', bevel=0.05)
                lathe((x, y, 8.6), [(3.1, 0), (3.1, 0.3), (2.9, 0.6), (3.0, 2.4), (3.25, 3.2)], 'casing', seg=36)
            box((42.5, -28 - 8.2, 8.6), (24, 0.08, 1.1), 'yellow', bevel=0)      # handrail band
            box((42.5, -28 + 8.2, 8.6), (24, 0.08, 1.1), 'yellow', bevel=0)
        for i, (x, y) in enumerate(CT_CELLS):
            with ctx(asset=f'CTF-{i + 1}'):
                box((x + 1.6, y, 8.6), (0.9, 0.7, 0.8), 'blue', bevel=0.04)     # motor (gearbox in the stack)
                with ctx(spin='y:2.2', origin=(x, y, 9.6), name=f'CTF-{i + 1}.fan'):
                    cyl((x, y, 9.3), (x, y, 9.9), 0.45, 'dark', seg=16)
                    for b in range(6):
                        t = b * math.pi / 3
                        emit(_fanblade((x, y, 9.6), t, 0.45, 2.85, 0.55), 'steel')
        for id_, x, y in (('CWP-A', 24, -33), ('CWP-B', 24, -37)):
            with ctx(asset=id_):
                pump_v((x, y, 0), 1.6, 'teal')
        # CW supply to the condenser and hot return to the tower (buried lines shown at grade)
        pipe([(29.8, -33, 0.9), (26.4, -33, 0.9), (21, -33, 1.4), (-6, -33, 1.4), (-11.4, -36.4, 2.6)], 0.62, 'pipe_w', bend=2.0, asset='CWP-A', flow='water', heat='cw')
        pipe([(-28.6, -38, 2.6), (-30, -31, 3.6), (-30, -20.5, 3.6), (56, -20.5, 3.6), (56, -28, 3.6), (55.2, -28, 3.6)], 0.62, 'pipe_w', bend=2.0, asset='CT-01', flow='hot', heat='cwh')
    with ctx(unit='elec'):
        with ctx(asset='GT-01', heat='gt'):
            transformer((12, -48, 0), 2.0)
            box((12, -44.5, 0), (8, 0.4, 5.5), 'concrete2', bevel=0.04)      # fire wall
        with ctx(asset='UAT-01', heat='uat'):
            transformer((12, -58, 0), 1.3)
        with ctx(asset='BUS-01'):
            for i in range(10):
                box((-1.5 + i * 0.85, -64, 0), (0.8, 1.2, 2.4), 'white', bevel=0.03)
                box((-1.5 + i * 0.85, -64.62, 1.4), (0.5, 0.04, 0.6), 'dark', bevel=0)
        # isolated phase bus duct: generator terminals to the GT, tap-off to the UAT
        with ctx(asset='GEN-01'):
            duct([(-6.5, TY - 4.4, 7.2), (-6.5, -46, 7.2), (-6.5, -48, 7.2), (9.0, -48, 7.2), (9.6, -48, 5.4)], 1.0, 0.9, 'steel', bend=1.0, flow='power')
        with ctx(asset='UAT-01'):
            duct([(8, -48, 7.2), (8, -58, 6.0), (10.6, -58, 4.4)], 0.6, 0.6, 'steel', bend=0.8, flow='power')
            pipe([(13.2, -58.5, 2.8), (8, -62, 1.2), (4, -64, 1.2)], 0.14, 'dark', bend=0.8, flow='power', asset='BUS-01')
        switchyard((34, -60), 22, 13)
        with ctx(asset='GT-01'):
            for k, dz in enumerate((-0.4, 0, 0.4)):
                pipe([(13.4, -48.6 + k * 0.6, 6.2), (25, -55.5 + k * 0.6, 8.2 + dz * 0), (27.2, -55.5 + k * 1.6, 8.2)], 0.05, 'dark', seg=6, bend=0, flow='power' if k == 1 else None)


def _fanblade(c, t, r0, r1, w):
    verts, faces = [], []
    cx, cy, cz = c
    for i, r in enumerate((r0, r1)):
        tw = 0.45 - 0.2 * i
        d = V((math.cos(t), math.sin(t), 0))
        tn = V((-math.sin(t), math.cos(t), 0))
        a = tn * math.cos(tw) * (w / 2) + V((0, 0, 1)) * math.sin(tw) * (w / 2)
        p = V(c) + d * r
        verts += [p - a, p + a]
    faces = [(0, 1, 3, 2), (2, 3, 1, 0)]
    return verts, faces, None


def switchyard(at, w, d):
    x, y = at
    with ctx(asset='GT-01'):
        emit(g_box((x, y, 0), (w, d, 0.12), 0), 'gravel')
        for b in range(3):
            bx = x - w / 2 + 6 + b * 5.5
            for yy in (y - d / 2 + 1.5, y + d / 2 - 1.5):
                lattice_post((bx, yy), 9.0)
            beam((bx, y - d / 2 + 1.5, 9.0), (bx, y + d / 2 - 1.5, 9.0), 0.4, 'steel')
            for o in (-2.2, 0, 2.2):
                box((bx + 1.8, y + o, 0.12), (0.5, 0.5, 2.0), 'steel', bevel=0.02)
                lathe((bx + 1.8, y + o, 2.1), [(0.15, 0)] + [(0.26 if k % 2 else 0.17, 0.12 + k * 0.14) for k in range(10)] + [(0.1, 1.6)], 'porcelain', seg=10)
                box((bx - 1.2, y + o, 0.12), (0.35, 0.35, 3.0), 'steel', bevel=0.02)
                lathe((bx - 1.2, y + o, 3.1), [(0.12, 0)] + [(0.2 if k % 2 else 0.13, 0.1 + k * 0.12) for k in range(7)] + [(0.08, 0.95)], 'porcelain', seg=8)
        for o in (-2.2, 0, 2.2):
            pipe([(x - w / 2 + 3, y + o, 7.0), (x + w / 2 - 2, y + o, 7.0)], 0.09, 'steel', seg=8, bend=0)
        box((x + w / 2 - 3, y + d / 2 + 3.2, 0), (6, 4, 3.4), 'wall', bevel=0.06, asset=None, unit='elec')
        emit(g_prism([(x + w / 2 - 6.2, y + d / 2 + 1.0, 3.4), (x + w / 2 + 0.2, y + d / 2 + 1.0, 3.4), (x + w / 2 + 0.2, y + d / 2 + 5.4, 3.4), (x + w / 2 - 6.2, y + d / 2 + 5.4, 3.4)], 0.3), 'roof', asset=None)
        # fence
        for (p0, p1) in (((x - w / 2, y - d / 2), (x + w / 2, y - d / 2)), ((x + w / 2, y - d / 2), (x + w / 2, y + d / 2)), ((x + w / 2, y + d / 2), (x - w / 2, y + d / 2)), ((x - w / 2, y + d / 2), (x - w / 2, y - d / 2))):
            box(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0), (max(0.05, abs(p1[0] - p0[0])), max(0.05, abs(p1[1] - p0[1])), 2.0), 'struct', bevel=0, asset=None)


def lattice_post(at, h):
    x, y = at
    for dx in (-0.4, 0.4):
        for dy in (-0.4, 0.4):
            beam((x + dx, y + dy, 0), (x + dx * 0.6, y + dy * 0.6, h), 0.12, 'steel')
    z = 0.0
    while z < h - 1:
        beam((x - 0.38, y - 0.38, z), (x + 0.36, y - 0.36, z + 1.2), 0.06, 'steel')
        beam((x - 0.38, y + 0.38, z), (x + 0.36, y + 0.36, z + 1.2), 0.06, 'steel')
        z += 1.2


# ---------------------------------------------------------------- buildings and site
def hall(x0, y0, x1, y1, h, unit, door=None):
    """Turbine hall: steel portal frame, wall panels (covers with outward normals), roof (cover), EOT crane."""
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        for (c, s, n) in (((cx, y0, 0), (W, 0.3, h), (0, -1, 0)), ((cx, y1, 0), (W, 0.3, h), (0, 1, 0)),
                          ((x0, cy, 0), (0.3, D, h), (-1, 0, 0)), ((x1, cy, 0), (0.3, D, h), (1, 0, 0))):
            pid = new_panel()
            # the whole wall drops in cutaway (a far wall would hide the boiler row behind the hall)
            box((c[0] + n[0] * 0.1, c[1] + n[1] * 0.1, 0), (s[0] + 0.1 if s[0] > 1 else 0.5, s[1] + 0.1 if s[1] > 1 else 0.5, 1.2), 'concrete2', bevel=0.03)
            with ctx(cut='cover', panel=pid):
                box((c[0], c[1], 1.2), (s[0], s[1], h - 1.2), 'wall', bevel=0.05)
                # window band and cladding joints
                if abs(n[1]) > 0.5:
                    box((c[0], c[1] + n[1] * 0.18, h * 0.62), (W - 2, 0.06, 2.6), 'glass', bevel=0)
                    for k in range(int(W / 6) + 1):
                        box((x0 + k * 6, c[1] + n[1] * 0.2, 1.2), (0.4, 0.3, h - 1.2), 'roof', bevel=0)
                else:
                    box((c[0] + n[0] * 0.18, c[1], h * 0.62), (0.06, D - 2, 2.6), 'glass', bevel=0)
                    for k in range(int(D / 6) + 1):
                        box((c[0] + n[0] * 0.2, y0 + k * 6, 1.2), (0.3, 0.4, h - 1.2), 'roof', bevel=0)
                if door and abs(n[1]) > 0.5 and n[1] < 0:
                    box((door[0], c[1] - 0.2, 0), (door[1], 0.1, door[2]), 'roof', bevel=0)
        pid = new_panel()
        with ctx(cut='cover', panel=pid):
            # pitched roof
            ridge = h + 2.2
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x1 + 0.5, y0 - 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x0 - 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x0 - 0.5, y1 + 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x1 + 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x0 - 0.5, y1 + 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x1 + 0.5, y0 - 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x0 - 0.5, y0 - 0.5, h - 0.01)), V((x0 - 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y0 - 0.5, h - 0.01))], [(0, 1, 2, 3)], None), 'roof')
            # roof ventilators
            for k in range(6):
                box((x0 + 8 + k * (W - 16) / 5, cy, ridge - 0.2), (2.4, 2.4, 1.0), 'clad', bevel=0.05)
        # columns and crane girders: in cutaway the near row hides with the walls, the far row stays as the frame
        for yy, ny in ((y0, -1), (y1, 1)):
            with ctx(cut='cover', panel=new_panel(), n=(0, ny, 0)):
                for k in range(int(W / 12) + 1):
                    xx = x0 + 0.8 + k * (W - 1.6) / int(W / 12)
                    box((xx, yy - ny * 0.7, 0), (0.8, 0.8, h - 0.2), 'struct', bevel=0.02)
                box((cx, yy - ny * 1.4, h - 6.5), (W - 1, 0.6, 0.8), 'struct', bevel=0.02)
        # EOT crane bridge (parked at the BFP end; out of the way in cutaway)
        with ctx(cut='cover'):
            box((-61, cy, h - 5.7), (3.0, D - 2.6, 1.4), 'yellow', bevel=0.08)
            box((-61, cy - 4, h - 4.3), (2.4, 3.0, 1.2), 'yellow', bevel=0.06)


def building(x0, y0, x1, y1, h, unit, mat='wall', windows=True):
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0, y1 - y0, h), mat, bevel=0.1)
        box((cx, cy, h), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.5), 'roof', bevel=0.06)
        if windows:
            z = 1.4
            while z < h - 1:
                box((cx, y0 - 0.03, z), (x1 - x0 - 2, 0.08, 1.3), 'glass', bevel=0)
                box((cx, y1 + 0.03, z), (x1 - x0 - 2, 0.08, 1.3), 'glass', bevel=0)
                z += 3.4


def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.2 * s), 0.22 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.6 * s), 1.9 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.6 * s, y - 0.4 * s, 4.8 * s), 1.2 * s, 1, 1.1), 'foliage2' if not alt else 'foliage')


def tree_row(p0, p1, step):
    n = int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / step)
    for i in range(n + 1):
        t = i / max(1, n)
        tree((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t), 1.0 + 0.15 * math.sin(i * 2.1), i % 2 == 1)


def car(at, rot, col):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (4.2, 1.8, 0.75), col, bevel=0.2, segs=2)
        box((-0.2, 0, 1.0), (2.3, 1.6, 0.6), 'glass', bevel=0.15)
        for dx in (-1.35, 1.35):
            for dy in (-0.82, 0.82):
                cyl((dx, dy, 0.33), (dx, dy * 1.12, 0.33), 0.33, 'dark', seg=10)


def wagon(at):
    x, y = at
    with xf((x, y, 0)):
        box((0, 0, 0.9), (9.6, 3.0, 0.3), 'dark', bevel=0.03)
        emit(g_frustum_rect((0, 0, 1.2), (9.2, 2.8), (9.6, 3.1), 2.2), 'wagon')
        emit(g_prism([(-4.6, -1.35, 3.3), (4.6, -1.35, 3.3), (4.6, 1.35, 3.3), (-4.6, 1.35, 3.3)], 0.3), 'coal')
        for dx in (-3.4, -2.2, 2.2, 3.4):
            cyl((dx, -0.85, 0.48), (dx, 0.85, 0.48), 0.46, 'dark', seg=12)


def site():
    with ctx(unit='site', asset=None):
        emit(g_box((-26, -25, -0.3), (200, 134, 0.3), 0), 'lawn')
        # roads
        for (p0, p1, w) in (((-126, -80), (74, -80), 7), ((-126, 34), (74, 34), 6), ((-114, -92), (-114, 42), 6), ((66, -92), (66, 42), 6), ((-70, -80), (-70, -70), 5), ((24, 34), (24, 27), 5)):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.06), 0), 'asphalt')
        # paved plant areas
        for (x0, y0, x1, y1) in ((-60, -14, 58, 28), (8, -70, 58, -40), (-82, -10, -64, 10), (-72, -72, 12, -25)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.09), 0), 'paving')
        # coal yard ground
        emit(g_box((-94, -6, 0), (40, 30, 0.07), 0), 'gravel')
        # rail siding with a rake of wagons and a loco
        for yy in (-18.75, -17.25):
            box((-96, yy, 0.1), (60, 0.14, 0.18), 'steel', bevel=0)
        for k in range(30):
            box((-125 + k * 2, -18, 0.07), (0.3, 2.6, 0.1), 'concrete2', bevel=0)
        with ctx(unit='coal'):
            with xf((-120, -18, 0)):
                box((0, 0, 0.9), (12, 3.0, 0.4), 'dark', bevel=0.04)
                box((0.8, 0, 1.3), (9.6, 2.8, 2.8), 'loco', bevel=0.2)
                box((-4.6, 0, 1.3), (2.4, 3.0, 3.1), 'loco', bevel=0.15)
                box((-4.6, -1.52, 2.6), (1.8, 0.06, 1.0), 'glass', bevel=0)
                for dx in (-4, -2.6, 2.6, 4):
                    cyl((dx, -0.85, 0.5), (dx, 0.85, 0.5), 0.5, 'dark', seg=12)
            with ctx(asset='CHP-01'):
                for k in range(5):
                    wagon((-106 + k * 10.6, -18))
            # track hopper shed over the siding
            box((-74, -18, 0), (12, 6, 0.2), 'concrete2', bevel=0)
            for dx in (-5.6, 5.6):
                for dy in (-2.8, 2.8):
                    box((-74 + dx, -18 + dy, 0), (0.4, 0.4, 7), 'struct', bevel=0)
            box((-74, -18, 7), (12.4, 6.4, 0.3), 'roof', bevel=0.04)
        # admin and control block, workshop, DM plant
        building(-106, -66, -84, -54, 9, 'site')
        building(-80, 14, -64, 26, 8, 'site')
        with ctx(unit='feed', asset='DM-01'):
            box((-96, -40, 0), (10, 7, 5), 'wall', bevel=0.08)
            box((-96, -40, 5), (10.4, 7.4, 0.3), 'roof', bevel=0.04)
            for k in range(3):
                lathe((-103 + k * 0.0, -44 + k * 4, 0), [(1.1, 0), (1.1, 4.2), (0.8, 4.8), (0.2, 5.0)], 'clad', seg=20, cap1=True)
            lathe((-89, -45, 0), [(2.6, 0), (2.6, 6), (0.0, 6.3)], 'white', seg=32, cap1=True)
        # parking with cars, gate
        emit(g_box((-95, -73.5, 0), (22, 7, 0.08), 0), 'asphalt')
        cols = ['white', 'blue', 'steel', 'redband', 'white', 'dark', 'steel', 'white']
        for k in range(8):
            car((-104 + k * 2.6, -73.5), math.pi / 2, cols[k])
            box((-105.3 + k * 2.6, -73.5, 0.08), (0.1, 5, 0.02), 'white', bevel=0)
        box((-110, -84.5, 0), (2.4, 2.4, 3), 'wall', bevel=0.06)
        box((-110, -84.5, 3), (3.0, 3.0, 0.3), 'roof', bevel=0.04)
        box((-114, -84, 1.1), (6, 0.15, 0.15), 'redband', bevel=0)
        # fly ash tanker at the silo
        with ctx(unit='ash'):
            with xf((22.5, 27.5, 0), math.pi / 2):
                box((0, 0, 0.5), (11, 2.4, 0.4), 'dark', bevel=0.04)
                box((4.4, 0, 0.9), (2.2, 2.4, 2.4), 'white', bevel=0.15)
                lathe((-4.6, 0, 2.2), [(0.0, -0.3), (1.15, 0), (1.15, 7.2), (0.0, 7.5)], 'white', ax=(1, 0, 0), seg=20)
                for dx in (-4, -2.8, 3.8):
                    cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'dark', seg=12)
        # lamp posts along the main road
        for k in range(9):
            x = -110 + k * 22
            cyl((x, -76.6, 0), (x, -76.6, 9), 0.12, 'steel', seg=6)
            box((x, -77.4, 8.9), (0.4, 1.8, 0.2), 'steel', bevel=0)
        # trees
        tree_row((-122, -88), (70, -88), 11)
        tree_row((-122, 39.5), (70, 39.5), 11)
        tree_row((-121, -72), (-121, 30), 11)
        tree_row((71, -72), (71, 30), 11)
        for at in ((-80, -62), (-80, -54), (-90, -48), (-100, -48), (-108, -48), (-86, -30), (-104, -30), (-60, 30), (-52, 30), (-44, 30), (60, 0), (60, 10), (60, 20)):
            tree(at)


def build():
    mats()
    site()
    coal()
    boiler()
    air_and_gas()
    turbine_island()
    feed_cycle()
    cooling_and_power()
    hall(-68, -70, 9, -27, 30, 'tg', door=(-60, 6, 7))


# ---------------------------------------------------------------- export and preview renders
def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'power-plant.glb'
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
                              export_cameras=False, export_lights=False, export_animations=False,
                              export_draco_mesh_compression_enable='--draco' in args,
                              export_draco_mesh_compression_level=6, export_draco_position_quantization=14,
                              export_draco_normal_quantization=10, export_draco_texcoord_quantization=10)
    if '--pack' in args:
        # meshopt compression + quantization (three's MeshoptDecoder reads it, no extra files)
        import shutil
        import subprocess
        raw = os.path.abspath(out) + '.raw.glb'
        shutil.move(os.path.abspath(out), raw)
        subprocess.run(['npx', '--yes', 'gltfpack@0.25.0', '-i', raw, '-o', os.path.abspath(out), '-cc', '-kn', '-ke', '-km'], check=True)
        os.remove(raw)
    print('wrote', out, os.path.getsize(out) // 1024, 'KB')
    if renders:
        import render
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
