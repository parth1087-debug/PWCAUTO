"""Safety vision: the plant 3D twin model (one GLB), built with Blender (bpy).

    python web/scripts/blender/safety.py --outdir web/public/models [--pack] [--renders DIR]

Same layout, coordinates and asset ids as the old procedural twin in safety-twin.jsx:
  press shop (four presses, robot cell), fabrication bay (welding and grinding benches, EOT crane), stores with racks and
  a forklift, paint store, gate complex (gatehouse, turnstiles, boom barrier, truck), transformer yard, scrap yard,
  security control room (edge server and NVR racks) and the perimeter fence.
Each zone is a painted floor pad carrying its zone id (ZN-*), so the twin tints it by the zone's live state. The twelve
analytics cameras (CAM-*) carry see-through field-of-view cones. Cutaway opens the halls and the control room.
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import box, cyl, lathe, ctx, emit, g_box  # noqa: E402
from factory_kit import (PI, cover, inner, handrail, motor, cabinet, stack_light, camera, shed, room,  # noqa: E402
                         ground, vtank, transformer, run, person, forklift, truck)

ZN = {'ZN-PRESS': ((-42, 0, -2, 24), 'press'), 'ZN-FAB': ((2, 0, 40, 24), 'fab'), 'ZN-STORES': ((-42, -32, -12, -8), 'stores'),
      'ZN-GATE': ((6, -46, 34, -32), 'gate'), 'ZN-YARD': ((44, -14, 64, 14), 'yard')}
CAMS = [
    ('CAM-PS-01', (-30, 1, 7), (-30, 11, 0), 'press'), ('CAM-PS-02', (-4, 4, 7), (-6, 13, 0), 'press'), ('CAM-PS-03', (-22, 23, 7), (-20, 5, 0), 'press'),
    ('CAM-FB-01', (10, 1, 7), (12, 11, 0), 'fab'), ('CAM-FB-02', (32, 1, 7), (31, 11, 0), 'fab'), ('CAM-FB-03', (20, 23, 11), (20, 12, 8.5), 'fab'),
    ('CAM-ST-01', (-27, -9, 6), (-27, -24, 0), 'stores'), ('CAM-ST-02', (-2, -20, 4.5), (-4, -27, 0), 'stores'),
    ('CAM-GT-01', (13, -33, 5), (14, -40, 0), 'gate'), ('CAM-GT-02', (30, -33, 5), (28, -42, 0), 'gate'),
    ('CAM-PM-01', (-20, 37, 6), (-20, 29, 0), 'perim'), ('CAM-PM-02', (66, 0, 6), (54, 0, 0), 'perim'),
]


def zone_pad(z):
    (x0, y0, x1, y1), u = ZN[z]
    with ctx(asset=z, unit=u):
        box(((x0 + x1) / 2, (y0 + y1) / 2, 0.06), (x1 - x0 - 0.6, y1 - y0 - 0.6, 0.03), 'floor2', bevel=0)
        # painted walkway edge lines
        for (c, s) in ((((x0 + x1) / 2, y0 + 0.5), (x1 - x0 - 1.0, 0.15)), (((x0 + x1) / 2, y1 - 0.5), (x1 - x0 - 1.0, 0.15)),
                       ((x0 + 0.5, (y0 + y1) / 2), (0.15, y1 - y0 - 1.0)), ((x1 - 0.5, (y0 + y1) / 2), (0.15, y1 - y0 - 1.0))):
            box((c[0], c[1], 0.09), s + (0.01,), 'yellow', bevel=0)


def press(x, y, a, h=6.0):
    """Straight-side mechanical press: bed, two uprights, crown with flywheel, slide."""
    with ctx(asset=a, unit='press'):
        box((x, y, 0), (3.6, 3.0, 1.2), 'press', bevel=0.06)
        for s in (-1, 1):
            box((x + s * 1.45, y, 1.2), (0.7, 2.4, h - 2.4), 'press', bevel=0.06)
        box((x, y, h - 1.2), (3.8, 3.0, 1.6), 'press', bevel=0.08)
        box((x, y, 2.4), (2.2, 2.0, 0.8), 'steel', bevel=0.04)
        box((x, y, 1.2), (2.4, 2.2, 0.25), 'dark', bevel=0.02)
        cyl((x - 1.9, y + 0.4, h - 0.2), (x - 2.2, y + 0.4, h - 0.2), 0.9, 'dark', seg=24)
        motor((x + 1.0, y + 1.2, h + 0.4), (1, 0, 0), 1.0, 0.35, 'blue', feet=False)
        cabinet((x + 2.6, y - 1.6, 0), (0.8, 0.5, 1.6), face=(0, -1))


def scrap_heap(x, y, h, rot=0.0):
    with ctx(asset='ZN-YARD', unit='yard'):
        lathe((x, y, 0), [(4.2, 0), (3.0, h * 0.45), (0.8, h), (0.0, h)], 'scrap', seg=7, a0=rot, a1=rot + 2 * PI)


def fence(x0, y0, x1, y1, gate=(22, 34), h=2.2, step=6.0):
    """Perimeter fence with a gap for the main gate on the south side (x range gate)."""
    with ctx(unit='perim', asset=None):
        for (a, b) in (((x0, y0), (gate[0], y0)), ((gate[1], y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            n = max(1, round(L / step))
            for k in range(n):
                f = k / n
                px, py = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
                cyl((px, py, 0), (px, py, h), 0.05, 'steel', seg=6)
            for z in (0.15, h - 0.05):
                cyl((a[0], a[1], z), (b[0], b[1], z), 0.03, 'steel', seg=5)
            # mesh panel: a thin see-through sheet
            cx, cy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            sx, sy = (abs(b[0] - a[0]) or 0.02), (abs(b[1] - a[1]) or 0.02)
            box((cx, cy, 0.15), (sx, sy, h - 0.2), 'fov', bevel=0)


def area_plant():
    ground(-54, -54, 74, 44, roads=((21, -60, 35, -46),))
    fence(-50, -50, 70, 40)
    # ---------------- press shop
    shed(-42, 0, -2, 24, 10, 'press', doors=(('s', -30, 5, 5),), crane=True)
    zone_pad('ZN-PRESS')
    for i, x in enumerate((-34, -26, -18, -10)):
        press(x, 13, 'CAM-PS-02' if i == 3 else 'ZN-PRESS')
    with ctx(asset='CAM-PS-02', unit='press'):
        pts = [(-8, 9), (-2.5, 9), (-2.5, 17), (-8, 17), (-8, 9)]
        for p, q in zip(pts, pts[1:]):
            handrail(p, q, 0.0, mat='yellow', h=1.8)
        box((-5, 13, 0), (1.2, 1.2, 0.6), 'orange', bevel=0.05)
        cyl((-5, 13, 0.6), (-5, 13, 1.6), 0.3, 'orange', seg=14)
        cyl((-5, 13, 1.6), (-4.0, 12.4, 2.2), 0.18, 'orange', seg=10)
        cyl((-4.0, 12.4, 2.2), (-3.4, 11.8, 1.4), 0.14, 'orange', seg=10)
        stack_light((-8.2, 8.8, 1.9), 'led_g')
    with ctx(unit='press', asset='ZN-PRESS'):
        person(-26, 9.6, 'orange', 0.4)
        person(-18, 9.4, 'orange', -0.3)
        person(-30, 6.0, 'orange', 1.2)
    # ---------------- fabrication bay
    shed(2, 0, 40, 24, 12, 'fab', doors=(('s', 21, 6, 6),), crane=True)
    zone_pad('ZN-FAB')
    with ctx(asset='ZN-FAB', unit='fab'):
        for x in (8, 14, 20):
            box((x, 10, 0), (4.6, 4, 0.1), 'dark', bevel=0)
            box((x, 10, 0.1), (2.4, 1.2, 0.85), 'steel', bevel=0.03)
            box((x, 8, 0), (4.6, 0.05, 2.2), 'orange', bevel=0)      # welding curtain
            box((x, 12, 0), (1.4, 0.8, 1.0), 'blue', bevel=0.05)        # welding set
        for x in (28, 33):
            box((x, 12, 0), (2.6, 1.4, 1.1), 'machine2', bevel=0.05)
            cyl((x - 0.6, 12, 1.1), (x - 0.6, 12, 1.5), 0.25, 'steel', seg=12)
        person(12, 6.5, 'orange', 0.2)
        person(30, 9.8, 'orange', -0.6)
    with ctx(asset='CAM-FB-03', unit='fab'):
        box((20, 14, 9.8), (1.6, 1.6, 0.7), 'yellow', bevel=0.05)      # hoist trolley on the crane bridge
        cyl((20, 14, 9.8), (20, 14, 3.0), 0.03, 'dark', seg=6)
        box((20, 14, 2.4), (3.2, 1.2, 0.6), 'steel', bevel=0.04)       # load at height
        person(20, 6, 'orange', 0.0)
    # ---------------- stores and paint store
    shed(-42, -32, -12, -8, 9, 'stores', doors=(('e', -20, 5, 5),))
    zone_pad('ZN-STORES')
    with ctx(asset='ZN-STORES', unit='stores'):
        for x in (-38, -32, -22, -16):
            for s in (-1, 1):
                for yy in range(4):
                    box((x + s * 1.35, -28.5 + yy * 5.0, 0), (0.12, 0.12, 5.5), 'blue', bevel=0)
            for z in (1.6, 3.2, 4.8):
                box((x, -20, z), (3.0, 18, 0.12), 'orange', bevel=0)
                for k in range(5):
                    box((x, -27.6 + k * 3.8, z + 0.12), (2.4, 2.8, 1.1), 'carton', bevel=0.03)
    with ctx(asset='CAM-ST-01', unit='stores'):
        forklift((-27, -18), PI / 2)
        person(-28.6, -13, 'orange', 0.0)
    room(-7.5, -30, -0.5, -24, 3.6, 'stores')
    with ctx(asset='CAM-ST-02', unit='stores'):
        for x in (-6, -4, -2):
            cyl((x, -27, 0), (x, -27, 0.9), 0.32, 'red', seg=14)
        box((-1.0, -24.1, 1.4), (0.5, 0.15, 0.6), 'red', bevel=0.02)
    # ---------------- gate complex
    room(8, -43, 16, -37, 3.6, 'gate')
    zone_pad('ZN-GATE')
    with ctx(asset='CAM-GT-01', unit='gate'):
        for k in range(4):
            box((16.5, -37.5 - k * 1.2, 0), (0.3, 0.6, 1.0), 'steel', bevel=0.03)
            cyl((16.5, -37.2 - k * 1.2, 0.95), (17.1, -37.2 - k * 1.2, 0.95), 0.03, 'chrome', seg=6)
        person(17.6, -38.8, 'orange', PI)
    with ctx(asset='CAM-GT-02', unit='gate'):
        box((23.6, -46, 0), (0.6, 0.6, 1.2), 'yellow', bevel=0.04)
        cyl((23.6, -46, 1.0), (33, -46, 1.0), 0.07, 'red', seg=8)
        truck((28, -40), PI / 2, body='red', load='blue')
    # ---------------- transformer yard (north) and scrap yard (east)
    with ctx(unit='perim', asset=None):
        box((-20, 31, -0.05), (16, 7, 0.1), 'concrete', bevel=0)
    for x in (-24, -16):
        transformer((x, 31), None, 'perim', s=1.2)
    zone_pad('ZN-YARD')
    for (x, y, h, r) in ((50, -6, 2.4, 0.2), (56, 4, 3.0, 0.9), (52, 8, 1.8, 1.7)):
        scrap_heap(x, y, h, r)
    with ctx(asset='ZN-YARD', unit='yard'):
        person(58, -8, 'orange', 2.4)
    # ---------------- security control room
    room(41, -37.5, 51, -30.5, 4.0, 'ctrl')
    for k in range(3):
        with ctx(asset='NVR-01' if k else 'EDGE-01', unit='ctrl'):
            with inner():
                box((43 + k * 1.2, -34, 0.08), (0.9, 1.1, 2.3), 'dark', bevel=0.03)
                for j in range(6):
                    box((43 + k * 1.2, -34.56, 0.4 + j * 0.3), (0.7, 0.02, 0.04), 'led_g' if (j + k) % 3 else 'led_a', bevel=0)
    with ctx(unit='ctrl', asset=None):
        with inner():
            box((49, -35.5, 0.08), (3.4, 1.0, 0.75), 'wood', bevel=0.03)
            for dx in (-1.0, 0.0, 1.0):
                box((49 + dx, -35.8, 0.83), (0.9, 0.05, 0.6), 'screen', bevel=0)
            box((49, -33.0, 0.9), (3.6, 0.08, 1.8), 'screen', bevel=0)     # video wall
            person(49, -36.6, 'white', PI / 2)
    with ctx(asset='EDGE-01', unit='ctrl'):
        cyl((46, -34, 4.7), (46, -34, 6.6), 0.05, 'steel', seg=6)        # radio mast for the camera network
    # ---------------- cameras with their fields of view
    for cid, p, look, u in CAMS:
        with ctx(asset=cid, unit=u):
            if p[1] not in (1, 23) and u != 'stores':
                cyl((p[0], p[1], 0), (p[0], p[1], p[2] + 0.1), 0.1, 'struct', seg=8)
                box((p[0], p[1], 0), (0.6, 0.6, 0.15), 'concrete', bevel=0.02)
            camera(p, look, fov=0.7 if 'PM' in cid else 0.55, size=1.2)


VIEWS = {'overview': ((-70, -110, 90), (10, -5, 2), 32, (False, True)), 'gate': ((0, -62, 18), (22, -40, 1), 34, (True,))}

AREAS = {'plant': (area_plant, 'safety.glb', VIEWS)}

if __name__ == '__main__':
    run(AREAS, 'safety')
