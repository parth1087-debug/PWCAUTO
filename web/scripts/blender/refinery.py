"""Dahej refinery site: the 3D twin model, built with Blender (bpy) and exported as one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/refinery.py --out web/public/models/refinery.glb [--pack] [--renders DIR]

Same plant and plot plan as the old procedural twin (refinery-twin.jsx): tank farm, desalter, preheat train, crude
heater, crude and vacuum columns, FCC, diesel hydrotreater, sulphur recovery, flare and captive power, with the main
pipe rack along y = 6. Every mesh of an asset carries the asset id from demos/refinery.js in its `asset` property.
Cutaway: vessel shells are split in quarters (`cutaway: "cover"` with an outward `n`), so the quarters that face the
camera drop and the far ones stay as the inside of the vessel; horizontal vessels drop their top half. Inside:
the heater radiant coils, burners and convection bank, column trays and packed beds, the FCC regenerator (air grid,
dense bed, cyclones) and reactor (riser, termination, cyclones, stripper baffles), the DHDT catalyst beds, the
exchanger bundles, the desalter grids, the Claus furnace and the gas turbine. `heat` names the thermal value (HEAT
table in the board config), `flow` the medium of the animated flow stripes, `spin` the air-cooler fans.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_prism, g_frustum_rect, g_icosphere, build_objects)
import power_plant as pp  # noqa: E402  (shared palette and small equipment: motors, pumps, transformers, trees, cars)

PI = math.pi
TAU = 2 * math.pi

# ---------------------------------------------------------------- plot plan (same as the old twin)
EX = [('E-101', -54), ('E-104', -48), ('E-107', -42), ('E-110', -36)]
HTR, CDU, VDU, FCC, DHDT, SRU, FLR, CPP = (-22, 12), (-10, -2), (2, -2), (22, -4), (16, 20), (34, 20), (64, -26), (52, 14)
RACK_Y, RACK_W, RACK_X0, RACK_X1 = 6.0, 5.0, -62.0, 60.0
R1, R2 = 5.6, 7.8                       # rack tier elevations (top of steel)
HX0, HX1, HY0, HY1, HZ0, HZ1 = -26.8, -17.2, 9.0, 15.0, 2.6, 13.2   # crude heater radiant box


def mats():
    pp.mats()
    material('tray', '#9aa3ab', 0.7, 0.38)
    material('catalyst', '#b9a582', 0.0, 0.95)
    material('packing', '#8f8b80', 0.6, 0.6)
    material('crude', '#2a2622', 0.2, 0.15)
    material('sulphur', '#d9b93a', 0.0, 0.7)
    material('flame', '#ffb25c', 0.0, 0.6, emit=('#ff8a2a', 9.0))
    material('flame_c', '#fff0c0', 0.0, 0.5, emit=('#ffd27a', 14.0))
    material('firebrick', '#a8684c', 0.0, 0.92)
    material('insul', '#d4d7d9', 0.45, 0.5)         # aluminium jacket on hot vessels
    material('tank', '#e4e3de', 0.15, 0.55)
    material('tank2', '#d3d8d2', 0.15, 0.55)
    material('green', '#5b7d6a', 0.25, 0.5)
    material('orange', '#c9763a', 0.2, 0.5)
    material('grating', '#6d7780', 0.6, 0.6)
    material('finbank', '#a7adb3', 0.8, 0.45)


# ---------------------------------------------------------------- profiles and small parts
def ell(r, z0, z1, k=0.5, n=6, bot=True, top=True):
    """Vertical vessel profile (r, z) with 2:1 elliptical heads below z0 and above z1."""
    p = []
    if bot:
        for i in range(n + 1):
            t = i / n * PI / 2
            p.append((r * math.sin(t), z0 - r * k * math.cos(t)))
    else:
        p.append((r, z0))
    if top:
        for i in range(n + 1):
            t = i / n * PI / 2
            p.append((r * math.cos(t), z1 + r * k * math.sin(t)))
    else:
        p.append((r, z1))
    return p


def shell(o, prof, mat, seg=32, cut=False, phase=0.25, **kw):
    """Surface of revolution about z. cut=True: four quarter covers with outward normals (cutaway opens the
    quarters facing the camera)."""
    if not cut:
        lathe(o, prof, mat, seg=seg, cap0=True, cap1=True, **kw)
        return
    for q in range(4):
        a0 = phase + q * PI / 2
        mid = a0 + PI / 4
        lathe(o, prof, mat, seg=seg, a0=a0, a1=a0 + PI / 2, cut='cover', panel=new_panel(),
              n=(math.cos(mid), math.sin(mid), 0), **kw)


def hshell(c, ln, r, mat, seg=28, cut=False, k=0.5, **kw):
    """Horizontal vessel along local x, centred on c, with elliptical heads. cut=True: the top half is a cover."""
    x, y, z = c
    prof = [(0.0, -r * k)] + [(r * math.sin(t), -r * k * math.cos(t)) for t in [i / 5 * PI / 2 for i in range(1, 6)]]
    prof += [(r * math.cos(t), ln + r * k * math.sin(t)) for t in [i / 5 * PI / 2 for i in range(0, 6)]]
    o = (x - ln / 2, y, z)
    if not cut:
        lathe(o, prof, mat, ax=(1, 0, 0), seg=seg, **kw)
    else:
        lathe(o, prof, mat, ax=(1, 0, 0), seg=seg, a0=0, a1=PI, **kw)
        lathe(o, prof, mat, ax=(1, 0, 0), seg=seg, a0=PI, a1=TAU, cut='cover', **kw)


def saddles(x, y, z, ln, r, mat='concrete'):
    for sx in (-ln * 0.32, ln * 0.32):
        box((x + sx, y, z - r - 0.05), (0.35, r * 1.3, 0.3), 'dark', bevel=0.03)
        box((x + sx, y, 0), (0.55, r * 1.45, max(0.1, z - r - 0.05)), mat, bevel=0.05)


def nozzle(p0, p1, r, mat='steel'):
    cyl(p0, p1, r, mat, seg=10)
    d = V(p1) - V(p0)
    cyl(tuple(V(p1) - d.normalized() * 0.08), p1, r * 1.55, mat, seg=12)


def handrail(pts, z, closed=False):
    """Top rail and mid rail along a polyline at deck level z, posts about every 2 m."""
    P = [V((p[0], p[1], z)) for p in pts] + ([V((pts[0][0], pts[0][1], z))] if closed else [])
    for a, b in zip(P, P[1:]):
        beam(tuple(a + V((0, 0, 1.05))), tuple(b + V((0, 0, 1.05))), 0.05, 'yellow')
        beam(tuple(a + V((0, 0, 0.55))), tuple(b + V((0, 0, 0.55))), 0.04, 'yellow')
        n = max(1, int((b - a).length / 2.0))
        for i in range(n + (0 if closed else 1)):
            q = a + (b - a) * (i / n)
            beam(tuple(q), tuple(q + V((0, 0, 1.05))), 0.05, 'yellow')


def deck(x0, y0, x1, y1, z, rail=True, mat='grating'):
    box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.1), (x1 - x0, y1 - y0, 0.1), mat, bevel=0)
    if rail:
        handrail([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, closed=True)


def ring_deck(cx, cy, r, z, w=1.1, a0=0.0, a1=TAU):
    """Circular platform round a vessel at z: grating annulus with handrail."""
    lathe((cx, cy, z - 0.1), [(r + 0.05, 0), (r + w, 0), (r + w, 0.1), (r + 0.05, 0.1), (r + 0.05, 0)], 'grating', seg=28, a0=a0, a1=a1)
    lathe((cx, cy, z), [(r + w, 1.0), (r + w, 1.07)], 'yellow', seg=28, a0=a0, a1=a1)
    lathe((cx, cy, z), [(r + w, 0.52), (r + w, 0.56)], 'yellow', seg=28, a0=a0, a1=a1)
    full = abs(a1 - a0 - TAU) < 1e-6
    n = max(3, int((a1 - a0) * (r + w) / 2.2))
    for i in range(n + (0 if full else 1)):
        t = a0 + (a1 - a0) * i / n
        x, y = cx + math.cos(t) * (r + w), cy + math.sin(t) * (r + w)
        beam((x, y, z), (x, y, z + 1.05), 0.05, 'yellow')


def ladder(cx, cy, r, th, z0, z1, cage=True):
    """Caged ladder on the outside of a vessel (or against a flat face when r is its half-depth)."""
    ux, uy = math.cos(th), math.sin(th)
    px, py = -uy, ux
    d = r + 0.32
    ax, ay = cx + ux * d, cy + uy * d
    for s in (-0.23, 0.23):
        beam((ax + px * s, ay + py * s, z0), (ax + px * s, ay + py * s, z1 + 1.0), 0.06, 'struct')
    if not cage or z1 - z0 < 4:
        return
    z = z0 + 2.4
    hc = (ax + ux * 0.3, ay + uy * 0.3)
    while z < z1 + 0.8:
        lathe((hc[0], hc[1], z), [(0.42, 0), (0.42, 0.05)], 'struct', seg=10, a0=th - PI * 0.55, a1=th + PI * 0.55)
        z += 1.3
    for k in (-1, 0, 1):
        t = th + k * PI * 0.45
        q = (hc[0] + math.cos(t) * 0.42, hc[1] + math.sin(t) * 0.42)
        beam((q[0], q[1], z0 + 2.4), (q[0], q[1], z1 + 0.8), 0.04, 'struct')


def skirt(cx, cy, r, h, mat='concrete2'):
    """Skirt on a ring foundation, with an access opening suggested by a darker panel."""
    lathe((cx, cy, 0), [(r + 0.6, 0), (r + 0.6, 0.45), (r + 0.05, 0.45)], 'concrete', seg=28, cap1=False)
    lathe((cx, cy, 0.45), [(r, 0), (r, h - 0.45)], 'insul' if mat == 'insul' else 'struct', seg=28)
    box((cx + r - 0.05, cy, 0.6), (0.12, 0.9, 1.5), 'dark', bevel=0)


def tray(cx, cy, r, z, side, mat='tray', heat=None, asset=None):
    """Single-pass tray: deck to a chord, outlet weir and downcomer plate; side flips the downcomer."""
    c = 0.62 * r
    pts = []
    n = 22
    a = math.acos(c / r)
    for i in range(n + 1):
        t = a + (TAU - 2 * a) * i / n
        pts.append((math.cos(t) * r * side, math.sin(t) * r))
    pts.append((c * side, -math.sqrt(r * r - c * c)))
    if side < 0:
        pts = list(reversed(pts))
    base = [(cx + x, cy + y, z) for x, y in pts]
    emit(g_prism(base, 0.06), mat, cut='inner', heat=heat, asset=asset)
    hw = math.sqrt(r * r - c * c)
    box((cx + c * side, cy, z - 0.55), (0.05, 2 * hw * 0.98, 0.65), mat, bevel=0, cut='inner', heat=heat, asset=asset)


def column(c, r, h, asset, unit, trays, heats, seg=32, skirt_h=3.0, decks=(), ladder_th=PI * 0.75, insul=True):
    """Distillation column: skirt, shell with elliptical heads (cutaway quarters), insulation rings, trays inside,
    platforms with ladders. heats: list of (z_top, heat key) bands, top down."""
    cx, cy = c
    z0, z1 = skirt_h + r * 0.5, h - r * 0.5
    with ctx(asset=asset, unit=unit):
        skirt(cx, cy, r, skirt_h + 0.2)
        hk = heats[len(heats) // 2][1]
        shell((cx, cy, 0), ell(r, z0, z1), 'insul' if insul else 'white', seg=seg, cut=True, heat=hk)
        # insulation bands
        z = z0 + 2.5
        while z < z1 - 0.5:
            lathe((cx, cy, z), [(r + 0.035, 0), (r + 0.035, 0.12)], 'steel', seg=seg)
            z += 3.0
        # trays (inside, cutaway)
        for i in range(trays):
            zt = z1 - 1.0 - i * (z1 - z0 - 2.0) / max(1, trays - 1)
            hkey = heats[-1][1]
            for top, key in heats:
                if zt <= top:
                    hkey = key
            tray(cx, cy, r * 0.97, zt, 1 if i % 2 else -1, heat=hkey)
        # nozzles: top vapour, bottom, feed, reflux, side draws
        for zz in decks:
            ring_deck(cx, cy, r, zz, a0=ladder_th - PI * 0.9, a1=ladder_th + PI * 0.9)
        zz = [0.4] + list(decks)
        for a, b in zip(zz, zz[1:]):
            ladder(cx, cy, r, ladder_th + (0.35 if decks.index(b) % 2 else -0.35), a, b)
        # top davit
        beam((cx + r * 0.3, cy, z1 + r * 0.5), (cx + r * 0.3, cy, z1 + r * 0.5 + 2.6), 0.18, 'struct')
        beam((cx + r * 0.3, cy, z1 + r * 0.5 + 2.6), (cx + r * 0.3 + 1.8, cy, z1 + r * 0.5 + 2.6), 0.14, 'struct')


# ---------------------------------------------------------------- shared equipment
def exchanger(at, ln, r, asset, unit, heat=None, rot=0.0, stacked=True):
    """Shell-and-tube pair (two shells in series, stacked), channel heads, floating-head covers, support frame.
    Cutaway lifts the top half of each shell and shows the tube bundle with its baffles."""
    with xf(at, rot), ctx(asset=asset, unit=unit):
        zs = (1.35, 3.15) if stacked else (1.35,)
        for z in zs:
            hshell((0, 0, z), ln, r, 'white', seg=24, cut=True, heat=heat)
            # channel head and girth flanges at -x
            cyl((-ln / 2 - 0.05, 0, z), (-ln / 2 - 0.9, 0, z), r * 1.02, 'steel', seg=24)
            lathe((-ln / 2 - 0.9, 0, z), [(0.0, -0.25), (r * 0.7, -0.2), (r * 1.02, 0)], 'steel', ax=(1, 0, 0), seg=24)
            for xx in (-ln / 2, -ln / 2 - 0.9):
                cyl((xx - 0.07, 0, z), (xx + 0.07, 0, z), r * 1.16, 'dark', seg=24)
            cyl((ln / 2 - 0.1, 0, z), (ln / 2 + 0.05, 0, z), r * 1.14, 'dark', seg=24)
            # nozzles
            nozzle((-ln / 2 - 0.45, 0, z + r * 0.9), (-ln / 2 - 0.45, 0, z + r + 0.35), r * 0.28)
            nozzle((ln / 2 - 0.8, 0, z + r * 0.9), (ln / 2 - 0.8, 0, z + r + 0.3), r * 0.25)
            nozzle((-ln / 2 + 0.8, -r * 0.9, z), (-ln / 2 + 0.8, -r - 0.3, z), r * 0.25)
            # tube bundle and baffles (inside)
            cyl((-ln / 2 + 0.05, 0, z), (ln / 2 + 0.1, 0, z), r * 0.8, 'copper', seg=20, cut='inner', heat=heat)
            for k in range(1, 6):
                xx = -ln / 2 + k * ln / 6
                cyl((xx - 0.03, 0, z + (0.1 if k % 2 else -0.1)), (xx + 0.03, 0, z + (0.1 if k % 2 else -0.1)), r * 0.9, 'tray', seg=20, cut='inner', heat=heat)
        # support frame
        for sx in (-ln * 0.3, ln * 0.3):
            box((sx, 0, 0), (0.6, r * 2.1, 0.35), 'concrete', bevel=0.04)
            box((sx, 0, 0.35), (0.3, r * 1.7, 0.4), 'dark', bevel=0.02)
            if stacked:
                for sy in (-r * 0.9, r * 0.9):
                    box((sx, sy, 0.35), (0.22, 0.22, 2.4), 'struct', bevel=0.01)
                box((sx, 0, 2.15), (0.3, r * 2.0, 0.22), 'struct', bevel=0.01)


def air_cooler(x0, x1, y, z, bays, asset, unit, fans=2):
    """Fin-fan air cooler on top of the rack: bundles with headers, plenums, fan rings, spinning fans."""
    with ctx(asset=asset, unit=unit):
        L = (x1 - x0) / bays
        for b in range(bays):
            bx = x0 + L * (b + 0.5)
            box((bx, y, z + 2.6), (L - 0.3, RACK_W - 0.6, 0.55), 'finbank', bevel=0.03)        # tube bundle
            for s in (-1, 1):
                box((bx, y + s * (RACK_W / 2 - 0.45), z + 2.5), (L - 0.3, 0.5, 0.8), 'steel', bevel=0.04)  # headers
            emit(g_frustum_rect((bx, y, z + 1.0), (L - 0.6, RACK_W - 1.2), (L - 0.3, RACK_W - 0.6), 1.6), 'casing')   # plenum
            for k in range(fans):
                fx = bx - L / 2 + L * (k + 0.5) / fans
                lathe((fx, y, z + 0.3), [(1.35, 0), (1.35, 0.8), (1.5, 0.95)], 'casing', seg=24)
                with ctx(spin='y:3.2', origin=(fx, y, z + 0.7), name=f'{asset}.fan.{b}.{k}'):
                    cyl((fx, y, z + 0.55), (fx, y, z + 0.85), 0.22, 'dark', seg=10)
                    for j in range(4):
                        t = j * PI / 2 + b * 0.4 + k
                        box((fx + math.cos(t) * 0.7, y + math.sin(t) * 0.7, z + 0.66), (1.2, 0.26, 0.05), 'steel', bevel=0, rotz=t)
                motor((fx, y, z - 0.9), (0, 0, 1), 0.9, 0.28)
        # walkway along the headers
        deck(x0, y + RACK_W / 2 - 0.1, x1, y + RACK_W / 2 + 0.9, z + 3.3, rail=False)
        handrail([(x0, y + RACK_W / 2 + 0.9), (x1, y + RACK_W / 2 + 0.9)], z + 3.3)


motor = pp.motor


def pump(at, rot=0.0, s=1.0, mat='blue', asset=None, unit=None):
    with ctx(asset=asset, unit=unit):
        pp.pump_h(at, rot, s, mat)


def compressor(at, rot, s, asset, unit, shelter=True):
    """Centrifugal compressor train on a raised skid: barrel casing, gearbox, motor, lube console, suction line."""
    with xf(at, rot, s), ctx(asset=asset, unit=unit):
        box((0, 0, 0), (9.0, 3.2, 1.2), 'concrete', bevel=0.06)
        box((0, 0, 1.2), (8.4, 2.6, 0.3), 'dark', bevel=0.03)
        lathe((-2.4, 0, 2.6), [(0.6, -0.2), (1.05, 0), (1.05, 2.6), (0.6, 2.8)], 'green', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
        for xx in (-2.2, -0.2):
            cyl((xx, 0, 2.6), (xx + 0.15, 0, 2.6), 1.15, 'dark', seg=24)
        cyl((-1.6, 0, 3.6), (-1.6, 0, 5.2), 0.38, 'steel', seg=12)
        cyl((-0.5, 0, 3.6), (-0.5, 0, 4.8), 0.3, 'steel', seg=12)
        box((0.9, 0, 1.5), (1.2, 1.4, 1.5), 'green', bevel=0.08)                # gearbox
        motor((1.6, 0, 2.3), (1, 0, 0), 2.6, 0.8, 'blue')
        box((2.9, 0, 1.5), (2.2, 1.4, 0.5), 'dark', bevel=0.04)
        box((-3.5, 2.6, 0), (2.0, 1.2, 1.8), 'steel', bevel=0.05)              # lube oil console
        if shelter:
            for sx in (-4.6, 4.6):
                for sy in (-2.2, 2.2):
                    box((sx, sy, 0), (0.3, 0.3, 7.5), 'struct', bevel=0.01)
            box((0, 0, 7.5), (9.8, 5.0, 0.25), 'roof', bevel=0.04)
            box((0, 0, 6.6), (9.4, 0.4, 0.5), 'yellow', bevel=0.02)         # crane beam


def stack(x, y, z0, h, r, mat='steel', heat=None, decks=(), lamps=True):
    """Steel stack with a base flare, stiffening rings, sample-port platforms, aviation lights."""
    lathe((x, y, z0), [(r * 1.5, 0), (r * 1.2, 1.4), (r, 3.0), (r, h), (r * 1.08, h), (r * 1.08, h + 0.5), (r * 0.9, h + 0.5)], mat, seg=28, heat=heat)
    z = z0 + 6
    while z < z0 + h - 2:
        lathe((x, y, z), [(r + 0.03, 0), (r + 0.03, 0.18)], 'dark', seg=28)
        z += 6
    lathe((x, y, z0 + h - 3), [(r + 0.02, 0), (r + 0.02, 1.4)], 'redband', seg=28)
    lathe((x, y, z0 + h - 7), [(r + 0.02, 0), (r + 0.02, 1.4)], 'redband', seg=28)
    for zz in decks:
        ring_deck(x, y, r, zz, w=1.0, a0=-PI * 0.6, a1=PI * 0.6)
    zz = [z0 + 0.3] + list(decks)
    for a, b in zip(zz, zz[1:]):
        ladder(x, y, r, 0.0, a, b)
    if lamps:
        for k in range(3):
            t = k * TAU / 3
            emit(g_icosphere((x + math.cos(t) * r * 1.1, y + math.sin(t) * r * 1.1, z0 + h + 0.6), 0.2, 1), 'lamp')


# ---------------------------------------------------------------- pipe rack and lines
def rack():
    """Main pipe rack along y = 6: two-tier steel bents every 6 m, longitudinal ties, the line bundle on both tiers."""
    y0, y1 = RACK_Y - RACK_W / 2, RACK_Y + RACK_W / 2
    with ctx(unit='site', asset=None):
        x = RACK_X0
        while x <= RACK_X1 + 0.1:
            for yy in (y0, y1):
                box((x, yy, 0), (0.9, 0.9, 0.4), 'concrete', bevel=0.04)
                box((x, yy, 0.4), (0.4, 0.4, R2 - 0.4), 'struct', bevel=0.02)
            for zz in (R1, R2):
                box((x, RACK_Y, zz - 0.45), (0.36, RACK_W + 0.4, 0.45), 'struct', bevel=0.02)
            x += 6
        for zz in (R1 - 0.45, R2 - 0.45):
            for yy in (y0, y1):
                box(((RACK_X0 + RACK_X1) / 2, yy, zz + 0.1), (RACK_X1 - RACK_X0, 0.22, 0.3), 'struct', bevel=0.01)
        # knee braces at every other bent
        x = RACK_X0 + 6
        while x < RACK_X1:
            for yy in (y0, y1):
                beam((x - 2.2, yy, R1 - 0.3), (x, yy, R1 - 2.4), 0.16, 'struct')
            x += 12
    # the line bundle (utility and product headers), flows on the process ones
    lines_low = [(-2.0, 0.32, 'steel', 'oil', 'CDU-01'), (-1.25, 0.26, 'insul', 'hot', None), (-0.55, 0.2, 'pipe_w', None, None),
                 (0.1, 0.24, 'steel', 'oil', None), (0.75, 0.18, 'orange', None, None), (1.3, 0.22, 'steel', 'gas', None), (1.9, 0.16, 'insul', 'steam', None)]
    lines_high = [(-1.9, 0.28, 'insul', 'steam', None), (-1.1, 0.4, 'steel', 'gas', 'FLR-01'), (-0.1, 0.22, 'steel', 'gas', None),
                  (0.6, 0.18, 'pipe_w', None, None), (1.2, 0.2, 'yellow', None, None), (1.8, 0.14, 'steel', None, None)]
    for lines, zz in ((lines_low, R1), (lines_high, R2)):
        for dy, r, m, fl, a in lines:
            with ctx(unit='site', asset=a):
                pipe([(RACK_X0 - 0.6, RACK_Y + dy, zz + r), (RACK_X1 + 0.6, RACK_Y + dy, zz + r)], r, m, seg=10, flow=fl)
    # expansion loop on the steam header near the middle
    with ctx(unit='site'):
        pipe([(-3, RACK_Y + 1.9, R1 + 0.16), (-2, RACK_Y + 1.9, R1 + 0.16), (-2, RACK_Y + 1.9, R2 + 2.2), (2, RACK_Y + 1.9, R2 + 2.2), (2, RACK_Y + 1.9, R1 + 0.16), (3, RACK_Y + 1.9, R1 + 0.16)], 0.16, 'insul', bend=0.6)


def line(path, r, mat, flow=None, asset=None, unit=None, bend=None, seg=12, **kw):
    with ctx(asset=asset, unit=unit):
        pipe(path, r, mat, seg=seg, bend=bend, flow=flow, **kw)


# ---------------------------------------------------------------- tank farm
def bund(x0, y0, x1, y1):
    with ctx(unit='tanks', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.08), 0), 'gravel')
        for (c, s) in ((((x0 + x1) / 2, y0, 0), (x1 - x0 + 0.5, 0.5, 1.3)), (((x0 + x1) / 2, y1, 0), (x1 - x0 + 0.5, 0.5, 1.3)),
                       ((x0, (y0 + y1) / 2, 0), (0.5, y1 - y0 + 0.5, 1.3)), ((x1, (y0 + y1) / 2, 0), (0.5, y1 - y0 + 0.5, 1.3))):
            box(c, s, 'concrete', bevel=0.05)
        # stair over the bund wall
        box((x1, (y0 + y1) / 2 + 3, 0), (2.4, 1.2, 1.5), 'grating', bevel=0.02)


def storage_tank(at, r, h, asset, unit, mat='tank', floating=True, level=0.62, cut=False):
    """Atmospheric tank: ring wall, shell courses, wind girder, spiral stair, roof (floating with a rolling ladder
    and seal rim, or fixed cone), nozzles and foam pourers. Cutaway opens the shell to the product and the roof."""
    x, y = at
    with ctx(asset=asset, unit=unit):
        lathe((x, y, 0), [(r + 0.8, 0), (r + 0.8, 0.35), (r + 0.05, 0.35)], 'concrete', seg=40)
        heat = 'tank' if asset else None
        prof = [(r, 0.35), (r, h)]
        if not floating:
            prof += [(r + 0.15, h), (r * 0.2, h + r * 0.18), (0.0, h + r * 0.2)]
        shell((x, y, 0), prof, mat, seg=44, cut=cut, heat=heat)
        for k in range(1, 5):
            lathe((x, y, 0.35 + k * (h - 0.35) / 5), [(r + 0.025, 0), (r + 0.025, 0.05)], 'steel', seg=44)
        lathe((x, y, h - 1.0), [(r, 0), (r + 0.7, 0), (r + 0.7, 0.12), (r, 0.12)], 'steel', seg=44)    # wind girder / walkway
        lathe((x, y, h - 0.88), [(r + 0.7, 1.0), (r + 0.7, 1.06)], 'yellow', seg=44)
        # spiral stair along the shell
        th0, th1 = -PI * 0.15, -PI * 0.15 + (h - 0.6) / math.tan(math.radians(38)) / (r + 0.55)
        n = 16
        pts = [(x + math.cos(th0 + (th1 - th0) * i / n) * (r + 0.55), y + math.sin(th0 + (th1 - th0) * i / n) * (r + 0.55), 0.35 + (h - 0.65) * i / n) for i in range(n + 1)]
        pipe(pts, 0.07, 'struct', seg=6, bend=0)
        pipe([(px + (px - x) / (r + 0.55) * 0.45, py + (py - y) / (r + 0.55) * 0.45, pz + 1.0) for px, py, pz in pts], 0.04, 'yellow', seg=6, bend=0)
        for i in range(n):
            t = th0 + (th1 - th0) * (i + 0.5) / n
            box((x + math.cos(t) * (r + 0.55), y + math.sin(t) * (r + 0.55), 0.35 + (h - 0.65) * (i + 0.5) / n), (0.25, 0.85, 0.05), 'grating', bevel=0, rotz=t)
        # nozzles and a mixer
        nozzle((x + r * 0.97, y, 0.9), (x + r + 0.7, y, 0.9), 0.3)
        nozzle((x, y - r * 0.97, 0.9), (x, y - r - 0.6, 0.9), 0.25)
        motor((x - r - 0.25, y + 1.5, 1.0), (-1, 0, 0), 1.0, 0.3)
        for k in range(3):
            t = PI * 0.3 + k * TAU / 3
            box((x + math.cos(t) * (r + 0.15), y + math.sin(t) * (r + 0.15), h - 0.6), (0.4, 0.4, 0.8), 'redband', bevel=0.03)   # foam pourers
        if floating:
            zr = 0.35 + (h - 0.35) * level
            # floating roof deck with pontoon rim and rolling ladder (inner: seen over the shell rim and in cutaway)
            lathe((x, y, zr), [(0.0, 0.55), (r - 0.25, 0.5), (r - 0.25, 0.9), (r - 0.05, 0.9), (r - 0.05, 0.3), (r - 0.25, 0.3), (r - 0.25, 0.5)], 'steel', seg=40)
            beam((x + r - 0.2, y + 0.6, h - 0.1), (x + 1.0, y + 0.6, zr + 0.9), 0.12, 'struct')
            beam((x + r - 0.2, y - 0.6, h - 0.1), (x + 1.0, y - 0.6, zr + 0.9), 0.12, 'struct')
            for k in range(6):
                t = k * TAU / 6 + 0.3
                cyl((x + math.cos(t) * r * 0.5, y + math.sin(t) * r * 0.5, zr + 0.5), (x + math.cos(t) * r * 0.5, y + math.sin(t) * r * 0.5, zr + 0.75), 0.3, 'dark', seg=8)
        if cut:
            # the product inside: liquid column to the level
            zl = 0.35 + (h - 0.35) * level
            lathe((x, y, 0.36), [(0.0, 0), (r - 0.06, 0), (r - 0.06, zl - 0.4), (0.0, zl - 0.4)], 'crude' if floating else 'yellow', seg=40, cut='inner', heat=heat)


# ---------------------------------------------------------------- crude unit
def desalter():
    x, y, z, L, r = -50, -8, 2.6, 12, 1.8
    with ctx(asset='DES-01', unit='crude'):
        hshell((x, y, z), L, r, 'white', seg=32, cut=True, heat='des')
        saddles(x, y, z, L, r)
        # electrode grids, emulsion and water layers inside
        for zz in (z + 0.35, z + 0.85):
            box((x, y, zz), (L - 0.6, 2 * r * 0.82, 0.05), 'tray', bevel=0, cut='inner', heat='des')
            for k in range(9):
                box((x - L / 2 + 0.6 + k * (L - 1.2) / 8, y, zz - 0.25), (0.06, 2 * r * 0.8, 0.3), 'copper', bevel=0, cut='inner', heat='des')
        emit(g_box((x, y, z - r * 0.92), (L - 0.2, 2 * r * 0.55, r * 0.7), 0), 'water', cut='inner')
        cyl((x - L / 2 + 0.5, y, z - 0.6), (x + L / 2 - 0.5, y, z - 0.6), 0.16, 'steel', seg=8, cut='inner')    # inlet distributor
        # transformers on top, with bushings into the vessel
        for k in (-3.5, 0, 3.5):
            box((x + k, y, z + r + 0.05), (1.4, 1.2, 0.35), 'struct', bevel=0.02)
            box((x + k, y, z + r + 0.4), (1.1, 0.9, 1.1), 'xfmr', bevel=0.05)
            for j in range(4):
                box((x + k - 0.45 + j * 0.3, y + 0.5, z + r + 0.5), (0.04, 0.2, 0.9), 'xfmr', bevel=0)
            lathe((x + k, y - 0.25, z + r + 1.5), [(0.07, 0), (0.12, 0.1), (0.08, 0.2), (0.12, 0.3), (0.05, 0.5)], 'porcelain', seg=8)
        # platform on top with a ladder
        deck(x - L / 2 + 0.5, y + r + 0.1, x + L / 2 - 0.5, y + r + 1.3, z + r * 0.5)
        ladder(x - 2, y + r + 0.4, 0.4, PI / 2, 0.2, z + r * 0.5, cage=False)
        # mix valve and wash water on the inlet
        nozzle((x - L / 2 - r * 0.45, y, z), (x - L / 2 - r * 0.5 - 0.7, y, z), 0.3)
        box((x - L / 2 - 2.2, y, z - 0.45), (0.8, 0.7, 0.9), 'blue', bevel=0.05)
        cyl((x - L / 2 - 2.2, y, z + 0.45), (x - L / 2 - 2.2, y, z + 1.4), 0.12, 'steel', seg=8)
        box((x - L / 2 - 2.2, y, z + 1.4), (0.45, 0.45, 0.4), 'yellow', bevel=0.04)
        nozzle((x + L / 2 - 1.5, y, z + r * 0.95), (x + L / 2 - 1.5, y, z + r + 0.5), 0.3)
        nozzle((x, y, z - r * 0.95), (x, y, z - r - 0.3), 0.2)
    pump((-60.5, -12, 0), 0.0, 1.2, asset='TK-201', unit='tanks')
    pump((-60.5, -15, 0), 0.0, 1.2, asset='TK-201', unit='tanks')


def preheat_train():
    for aid, x in EX:
        exchanger((x, 12.5, 0), 4.6, 0.72, aid, 'train', heat=aid)
    # train header above the shells, drops into each channel, crude in at E-101, out of E-110 to the heater
    with ctx(unit='train'):
        line([(-43.6, -8, 4.5), (-41, -8, 4.5), (-41, 1.2, 4.5), (-41, 1.2, R2 + 1.6), (-41, 10.4, R2 + 1.6), (-41, 10.4, 0.45), (-58.4, 10.4, 0.45), (-58.4, 12.5, 0.45), (-58.4, 12.5, 4.45), (-56.3, 12.5, 4.45)],
             0.3, 'steel', flow='oil', asset='DES-01', bend=0.8)
        for k, (aid, x) in enumerate(EX):
            # jumper between the two shells and to the next exchanger
            line([(x - 2.75, 12.5, 4.45), (x - 2.75, 12.5, 5.1), (x + 2.2, 12.5, 5.1), (x + 2.2, 12.5, 4.15)], 0.22, 'steel', flow='oil', asset=aid, bend=0.4)
            line([(x + 2.2, 12.5, 1.95), (x + 2.2, 12.5, 2.4), (x - 2.75, 12.5, 2.4), (x - 2.75, 12.5, 2.55)], 0.18, 'steel', asset=aid, bend=0.2)
            if k < len(EX) - 1:
                nx = EX[k + 1][1]
                line([(x - 2.75, 12.5, 0.75), (x - 2.75, 14.0, 0.45), (nx - 2.75 - 0.0, 14.0, 0.45), (nx - 2.75, 14.0, 4.9), (nx - 2.75, 12.5, 4.9)], 0.22, 'steel', flow='oil', asset=aid, bend=0.5)
            # hot side (pumparound / product) supply from the rack
            line([(x - 0.5, RACK_Y - 1.25, R1 + 0.26), (x - 0.5, 9.0, R1 + 0.26), (x - 0.5, 11.0, 2.5), (x - 0.5, 11.6, 2.5)], 0.18, 'insul', asset=aid, bend=0.6)
        line([(-36 - 2.75, 12.5, 0.75), (-36 - 2.75, 15.8, 0.45), (-28.4, 15.8, 0.45), (-28.4, 15.8, 10.6), (HX0 - 0.2, 14.0, 10.6)], 0.28, 'steel', flow='oil', asset='E-110', bend=0.8)
        deck(-57.5, 13.6, -32.5, 14.8, 4.4, rail=False)
        handrail([(-57.5, 14.8), (-32.5, 14.8)], 4.4)
        for xx in (-57.5, -32.5):
            box((xx, 14.2, 0), (0.25, 0.25, 4.4), 'struct', bevel=0.01)


def wall_panel(c, s, n, asset, heat, outer='casing', inner='firebrick', stays=2.2):
    """One heater wall: steel casing with buckstays outside and refractory inside, one cover panel."""
    pid = new_panel()
    with ctx(asset=asset, cut='cover', panel=pid, n=n, heat=heat):
        box(c, s, outer, bevel=0.04)
        nx, ny = n[0], n[1]
        ins = (c[0] - nx * (s[0] / 2 + 0.05), c[1] - ny * (s[1] / 2 + 0.05), c[2] + 0.02)
        box(ins, (s[0] if abs(ny) > 0.5 else 0.12, s[1] if abs(nx) > 0.5 else 0.12, s[2] - 0.04), inner, bevel=0)
        z = c[2] + 1.6
        while z < c[2] + s[2] - 0.6:
            if abs(nx) > 0.5:
                box((c[0] + nx * (s[0] / 2 + 0.12), c[1], z), (0.24, s[1] + 0.3, 0.3), 'struct', bevel=0.02)
            elif abs(ny) > 0.5:
                box((c[0], c[1] + ny * (s[1] / 2 + 0.12), z), (s[0] + 0.3, 0.24, 0.3), 'struct', bevel=0.02)
            z += stays
        # vertical stiffeners
        L = s[0] if abs(ny) > 0.5 else s[1]
        k = max(2, int(L / 2.4))
        for i in range(k + 1):
            t = -L / 2 + L * i / k
            if abs(ny) > 0.5:
                box((c[0] + t, c[1] + ny * (s[1] / 2 + 0.1), c[2]), (0.18, 0.2, s[2]), 'struct', bevel=0.01)
            elif abs(nx) > 0.5:
                box((c[0] + nx * (s[0] / 2 + 0.1), c[1] + t, c[2]), (0.2, 0.18, s[2]), 'struct', bevel=0.01)


def heater():
    """Crude charge heater: cabin radiant box on legs with four serpentine passes on the side walls, six floor
    burners, convection section with finned banks, breeching and stack. Walls and roof are cutaway covers."""
    cx, cy = HTR
    W, D = HX1 - HX0, HY1 - HY0
    with ctx(asset='HTR-01', unit='heat'):
        # legs, floor and burner plenum
        for x in (HX0 + 0.4, cx, HX1 - 0.4):
            for y in (HY0 + 0.4, HY1 - 0.4):
                box((x, y, 0), (1.0, 1.0, 0.3), 'concrete', bevel=0.04)
                box((x, y, 0.3), (0.45, 0.45, HZ0 - 0.3), 'struct', bevel=0.02)
        box((cx, cy, HZ0 - 0.45), (W + 0.3, D + 0.3, 0.45), 'casing', bevel=0.04)
        box((cx, cy, HZ0), (W - 0.3, D - 0.3, 0.2), 'firebrick', bevel=0, heat='floor')
        # radiant walls (covers)
        wall_panel((cx, HY0, HZ0), (W + 0.2, 0.3, HZ1 - HZ0), (0, -1, 0), 'HTR-01', 'rad')
        wall_panel((cx, HY1, HZ0), (W + 0.2, 0.3, HZ1 - HZ0), (0, 1, 0), 'HTR-01', 'rad')
        wall_panel((HX0, cy, HZ0), (0.3, D - 0.2, HZ1 - HZ0), (-1, 0, 0), 'HTR-01', 'rad')
        wall_panel((HX1, cy, HZ0), (0.3, D - 0.2, HZ1 - HZ0), (1, 0, 0), 'HTR-01', 'rad')
        # roof: hip from the radiant box to the convection section (cover, faces up)
        pid = new_panel()
        CW, CD = W - 2.0, 3.4
        with ctx(cut='cover', panel=pid, n=(0, 0, 1), heat='rad'):
            emit(g_frustum_rect((cx, cy, HZ1), (W + 0.3, D + 0.3), (CW + 0.3, CD + 0.3), 1.4), 'casing')
        # peep doors on the long walls at two levels
        for y, s in ((HY0, -1), (HY1, 1)):
            for zz in (4.4, 9.6):
                for k in range(4):
                    box((HX0 + 1.4 + k * (W - 2.8) / 3, y + s * 0.2, zz), (0.4, 0.12, 0.4), 'dark', bevel=0.02)
            deck(HX0, y + s * 0.4 if s > 0 else y - 1.6, HX1, y + 1.6 if s > 0 else y - 0.4, 8.8)
        ladder(HX0 - 0.9, HY0 - 0.8, 0.0, PI, 0.0, 8.8)

        # ---- inside: four serpentine passes along the side walls (pass 3 on the north wall, lower half)
        def coil(y, z0, rows, heat):
            pts = []
            xa, xb = HX0 + 0.55, HX1 - 0.55
            for i in range(rows):
                z = z0 + i * 0.46
                pts += [(xa, y, z), (xb, y, z)] if i % 2 == 0 else [(xb, y, z), (xa, y, z)]
            pipe(pts, 0.13, 'tube_hot', seg=8, bend=0.23, cut='inner', heat=heat)
            # terminals through the end walls
            cyl(pts[0], (pts[0][0] - 0.9, y, pts[0][2]), 0.13, 'tube_hot', seg=8, cut='inner', heat=heat)
            cyl(pts[-1], (pts[-1][0] + (0.9 if pts[-1][0] > cx else -0.9), y, pts[-1][2]), 0.13, 'tube_hot', seg=8, cut='inner', heat=heat)
        coil(HY0 + 0.5, HZ0 + 0.7, 11, 'skin')        # pass 1
        coil(HY0 + 0.5, HZ0 + 5.9, 10, 'skin')        # pass 2
        coil(HY1 - 0.5, HZ0 + 0.7, 11, 'skin3')       # pass 3 (the hot one)
        coil(HY1 - 0.5, HZ0 + 5.9, 10, 'skin')        # pass 4
        # tube hangers / guides on the walls
        for y in (HY0 + 0.5, HY1 - 0.5):
            for x in (HX0 + 2.6, cx, HX1 - 2.6):
                box((x, y, HZ0 + 0.4), (0.12, 0.35, HZ1 - HZ0 - 0.8), 'steel', bevel=0, cut='inner', heat='rad')
        # floor burners: tile, gun, air register below the floor; flames inside
        for k in range(6):
            bx = HX0 + 1.2 + k * (W - 2.4) / 5
            lathe((bx, cy, HZ0 + 0.2), [(0.62, 0), (0.62, 0.3), (0.42, 0.35), (0.42, 0.0)], 'firebrick', seg=16, heat='floor')
            lathe((bx, cy, HZ0 - 1.6), [(0.0, -0.1), (0.5, 0), (0.55, 0.3), (0.55, 1.1), (0.45, 1.2)], 'steel', seg=16)
            cyl((bx, cy, HZ0 - 1.75), (bx, cy, HZ0 - 2.3), 0.08, 'steel', seg=8)
            box((bx, cy - 0.65, HZ0 - 1.4), (0.5, 0.4, 0.6), 'dark', bevel=0.03)
            lathe((bx, cy, HZ0 + 0.35), [(0.32, 0), (0.42, 0.6), (0.34, 1.6), (0.18, 2.6), (0.0, 3.3)], 'flame', seg=12, cut='inner', heat='flame')
            lathe((bx, cy, HZ0 + 0.35), [(0.18, 0.1), (0.22, 0.7), (0.12, 1.6), (0.0, 2.2)], 'flame_c', seg=10, cut='inner', heat='flame')
        # fuel gas and pilot headers under the heater
        pipe([(HX0 - 0.6, cy + 0.9, HZ0 - 2.2), (HX1 + 0.4, cy + 0.9, HZ0 - 2.2)], 0.1, 'yellow', seg=8)
        for k in range(6):
            bx = HX0 + 1.2 + k * (W - 2.4) / 5
            pipe([(bx, cy + 0.9, HZ0 - 2.2), (bx, cy + 0.2, HZ0 - 2.2), (bx, cy, HZ0 - 1.9)], 0.05, 'yellow', seg=6, bend=0.15)

        # ---- convection section
        z0c, z1c = HZ1 + 1.4, HZ1 + 6.0
        wall_panel((cx, cy - CD / 2, z0c), (CW + 0.2, 0.25, z1c - z0c), (0, -1, 0), 'HTR-01', 'conv', inner='refractory', stays=1.5)
        wall_panel((cx, cy + CD / 2, z0c), (CW + 0.2, 0.25, z1c - z0c), (0, 1, 0), 'HTR-01', 'conv', inner='refractory', stays=1.5)
        wall_panel((cx - CW / 2, cy, z0c), (0.25, CD, z1c - z0c), (-1, 0, 0), 'HTR-01', 'conv', inner='refractory', stays=1.5)
        wall_panel((cx + CW / 2, cy, z0c), (0.25, CD, z1c - z0c), (1, 0, 0), 'HTR-01', 'conv', inner='refractory', stays=1.5)
        # header boxes at both ends
        for s in (-1, 1):
            box((cx + s * (CW / 2 + 0.55), cy, z0c + 0.3), (0.8, CD - 0.2, z1c - z0c - 0.6), 'casing', bevel=0.05, heat='conv')
        # convection tube banks (finned, inside): rows across the gas path
        for j in range(8):
            zz = z0c + 0.45 + j * 0.5
            heat = 'shock' if j < 2 else 'conv'
            for i in range(6):
                yy = cy - CD / 2 + 0.45 + i * (CD - 0.9) / 5 + (0.12 if j % 2 else -0.12)
                cyl((cx - CW / 2 + 0.2, yy, zz), (cx + CW / 2 - 0.2, yy, zz), 0.17 if j >= 2 else 0.13, 'tube_eco' if j >= 2 else 'tube_hot', seg=8, caps=False, cut='inner', heat=heat)
        deck(cx - CW / 2 - 1.0, cy - CD / 2 - 1.2, cx + CW / 2 + 1.0, cy + CD / 2 + 1.2, HZ1 + 1.5)
        ladder(HX1 + 0.2, HY0 - 0.8, 0.0, 0.0, 8.8, HZ1 + 1.5)
        # breeching, damper and stack
        emit(g_frustum_rect((cx, cy, z1c), (CW + 0.3, CD + 0.3), (2.4, 2.4), 2.0), 'casing', heat='flue')
        box((cx, cy, z1c + 2.0), (2.6, 2.6, 0.9), 'struct', bevel=0.04, heat='flue')
        cyl((cx + 1.3, cy, z1c + 2.45), (cx + 2.0, cy, z1c + 2.45), 0.08, 'steel', seg=6)
        box((cx + 2.1, cy, z1c + 2.2), (0.4, 0.3, 0.5), 'yellow', bevel=0.03)
        stack(cx, cy, z1c + 2.9, 22.5, 1.05, mat='steel', heat='flue', decks=(z1c + 14.0,))
        # instrument: IR camera on a post looking at the east peep row
        box((HX1 + 3.0, HY1 + 1.5, 0), (0.25, 0.25, 7.5), 'struct', bevel=0.01)
        box((HX1 + 2.6, HY1 + 1.3, 7.5), (0.7, 0.4, 0.4), 'white', bevel=0.05)
    # transfer line to the crude column flash zone (east end, under the rack)
    line([(HX1 - 0.6, 12.0, HZ0 + 5.3), (HX1 + 1.4, 12.0, HZ0 + 5.3), (HX1 + 2.6, 12.0, 4.2), (-14.6, 9.4, 4.2), (-14.6, -2.0, 4.2), (-14.6, -2.0, 6.0), (CDU[0] - 2.7, CDU[1], 6.0)],
         0.42, 'insul', flow='hot', asset='HTR-01', unit='heat', bend=1.2)


def crude_column():
    cx, cy = CDU
    column(CDU, 2.6, 41.0, 'CDU-01', 'crude', 15, [(42, 'cdu_top'), (28, 'cdu_mid'), (16, 'cdu_low'), (8, 'cdu_bot')],
           skirt_h=3.6, decks=(8.0, 16.0, 24.0, 32.0, 40.2), ladder_th=PI * 1.25)
    with ctx(asset='CDU-01', unit='crude'):
        # side strippers on their own skirts
        for k in range(3):
            sx, sy = cx - 6.0, cy - 6.0 + k * 3.0
            shell((sx, sy, 0), [(0.95, 0.6), (0.95, 1.0)] + ell(0.85, 1.4, 9.4, bot=False)[1:], 'insul', seg=20, heat='cdu_mid')
            lathe((sx, sy, 0), [(1.3, 0), (1.3, 0.6), (0.9, 0.6)], 'concrete', seg=20)
            line([(sx + 0.85, sy, 7.6), (cx - 2.65, sy, 7.6 + k * 4.0)], 0.12, 'insul', asset='CDU-01', unit='crude', bend=0)
        deck(cx - 7.3, cy - 7.4, cx - 4.7, cy + 1.4, 9.6)
        # overhead line to the fin-fan condensers on the rack, reflux drum, reflux return
        line([(cx, cy, 42.4), (cx, cy, 44.0), (cx + 5.0, cy, 44.0), (cx + 5.0, cy, R2 + 2.2), (cx + 5.0, RACK_Y - 1.5, R2 + 2.2), (cx + 5.0, RACK_Y - 1.5, R2 + 3.3)],
             0.55, 'insul', flow='gas', asset='CDU-01', unit='crude', bend=1.4)
    # corrosion probe on the overhead line (just below the top bend)
    with ctx(asset='COR-01', unit='crude'):
        cyl((cx + 5.0, cy - 0.5, 39.2), (cx + 5.0, cy - 1.2, 39.2), 0.09, 'steel', seg=8)
        box((cx + 5.0, cy - 1.45, 38.9), (0.7, 0.5, 0.6), 'orange', bevel=0.06)
        box((cx + 5.0, cy - 1.2, 38.0), (0.4, 0.3, 0.35), 'yellow', bevel=0.04)
        lathe((cx + 5.0, cy, 39.2), [(0.66, -0.15), (0.66, 0.15)], 'orange', seg=16)
        deck(cx + 3.6, cy - 2.4, cx + 6.4, cy - 0.7, 37.8)
    air_cooler(-14.5, -2.5, RACK_Y, R2 + 2.2, 2, 'CDU-01', 'crude', fans=2)
    with ctx(asset='CDU-01', unit='crude'):
        # reflux drum on legs beside the rack, reflux pumps
        hshell((-6.0, 12.8, 4.2), 5.6, 1.2, 'white', seg=24)
        for sx in (-8.0, -4.0):
            box((sx, 12.8, 0), (0.6, 1.6, 2.9), 'concrete', bevel=0.04)
        cyl((-6.0, 12.8, 3.0), (-6.0, 12.8, 2.0), 0.45, 'white', seg=14)        # water boot
        line([(-8.5, RACK_Y + 2.0, R2 + 2.4), (-8.5, 11.0, R2 + 2.4), (-8.5, 12.8, 5.5)], 0.32, 'steel', flow='oil', asset='CDU-01', unit='crude', bend=0.8)
        pump((-3.0, 15.6, 0), PI, 1.0)
        pump((-6.6, 15.6, 0), PI, 1.0)
        line([(-3.2, 15.6, 1.2), (-3.2, 15.6, 3.0), (-1.0, 15.6, 3.0), (-1.0, RACK_Y + 1.3, R1 + 0.6), (-1.0, 1.4, R1 + 0.6), (-1.0, 1.4, 38.5), (cx + 2.65, cy, 38.5)],
             0.15, 'steel', asset='CDU-01', unit='crude', bend=0.6)
    # bottoms to the vacuum column, diesel draw to the hydrotreater
    line([(cx, cy, 0.9), (cx, cy - 4.2, 0.9), (VDU[0], VDU[1] - 4.2, 0.9), (VDU[0], VDU[1] - 4.2, 4.6), (VDU[0], VDU[1] - 2.0, 4.6)], 0.32, 'insul', flow='oil', asset='CDU-01', unit='crude', bend=0.8)
    for k, xx in enumerate((cx - 1.6, cx + 1.6)):
        pump((xx, cy - 6.4, 0), -PI / 2, 1.1, asset='CDU-01', unit='crude')
    line([(cx + 2.65, cy, 20.0), (cx + 6.0, cy, 20.0), (cx + 6.0, cy, R2 + 0.8), (cx + 6.0, RACK_Y - 0.1, R2 + 0.8), (13.0, RACK_Y - 0.1, R2 + 0.8), (13.0, RACK_Y + 2.0, R2 + 0.8), (13.0, 17.4, R2 + 0.8), (13.0, 17.4, 4.8), (DHDT[0] + 4.4, 17.4, 4.8)],
         0.22, 'insul', flow='oil', asset='CDU-01', unit='crude', bend=0.9)


# ---------------------------------------------------------------- vacuum unit
def vacuum_column():
    cx, cy = VDU
    r1, r2 = 1.8, 3.4
    prof = ell(r1, 3.2, 3.2, top=False)[:-1] + [(r1, 3.2), (r1, 10.0), (r2, 12.4), (r2, 24.0), (2.2, 25.6)] + [(2.2 * math.cos(t), 25.6 + 1.1 * math.sin(t)) for t in [i / 6 * PI / 2 for i in range(1, 7)]]
    with ctx(asset='VDU-01', unit='vac'):
        skirt(cx, cy, r1, 2.4)
        shell((cx, cy, 0), prof, 'insul', seg=36, cut=True, heat='vdu_mid')
        for z in (5.5, 8.0, 14.0, 17.0, 20.0, 23.0):
            rr = r1 if z < 10 else r2
            lathe((cx, cy, z), [(rr + 0.035, 0), (rr + 0.035, 0.12)], 'steel', seg=36)
        # inside: stripping trays, flash zone vapour horn, wash bed, HVGO and LVGO packed beds with distributors
        for i, z in enumerate((4.6, 6.0, 7.4, 8.8)):
            tray(cx, cy, r1 * 0.96, z, 1 if i % 2 else -1, heat='vdu_bot')
        lathe((cx, cy, 11.6), [(r2 * 0.93, 0), (r2 * 0.93, 0.9)], 'tray', seg=32, cut='inner', heat='vdu_bot')   # vapour horn
        for (z0, z1, key) in ((13.2, 14.6, 'vdu_wash'), (16.0, 19.4, 'vdu_mid'), (20.8, 23.4, 'vdu_top')):
            lathe((cx, cy, z0), [(0.0, 0), (r2 * 0.96, 0), (r2 * 0.96, z1 - z0), (0.0, z1 - z0)], 'packing', seg=32, cut='inner', heat=key)
            emit(g_box((cx, cy, z1 + 0.35), (r2 * 1.5, 0.12, 0.08), 0), 'tray', cut='inner', heat=key)
            for k in range(-2, 3):
                cyl((cx - r2 * 0.85, cy + k * 0.9, z1 + 0.4), (cx + r2 * 0.85, cy + k * 0.9, z1 + 0.4), 0.06, 'tray', seg=6, cut='inner', heat=key)
            lathe((cx, cy, z0 - 0.15), [(0.0, 0), (r2 * 0.95, 0), (r2 * 0.95, 0.08), (0.0, 0.08)], 'tray', seg=32, cut='inner', heat=key)
        ring_deck(cx, cy, r1, 9.0, a0=PI * 0.2, a1=PI * 1.6)
        for zz in (15.2, 21.8):
            ring_deck(cx, cy, r2, zz, a0=PI * 0.3, a1=PI * 1.7)
        ring_deck(cx, cy, 2.2, 26.6, w=1.4)
        ladder(cx, cy, r1, PI, 0.4, 9.0)
        ladder(cx, cy, r2, PI * 1.05, 9.0, 15.2)
        ladder(cx, cy, r2, PI * 0.95, 15.2, 21.8)
        ladder(cx, cy, 2.2, PI, 21.8, 26.6)
        # feed nozzle (transfer line from the vacuum heater side) and side draws
        nozzle((cx - r2 * 0.9, cy, 11.6), (cx - r2 - 0.9, cy, 11.6), 0.55, mat='insul')
        nozzle((cx + r2 * 0.9, cy, 16.0), (cx + r2 + 0.5, cy, 16.0), 0.3)
        nozzle((cx + r2 * 0.9, cy - 1.2, 20.6), (cx + r2 + 0.5, cy - 1.2, 20.6), 0.24)
        # ejector set: overhead to three ejector stages and the inter-condensers on a small structure, barometric legs
        sx = cx + 6.2
        for (x, y) in ((sx - 1.2, cy - 2.0), (sx + 1.6, cy - 2.0), (sx - 1.2, cy + 2.2), (sx + 1.6, cy + 2.2)):
            box((x, y, 0), (0.35, 0.35, 21.0), 'struct', bevel=0.01)
        for zz in (8.0, 14.0, 21.0):
            deck(sx - 1.5, cy - 2.3, sx + 1.9, cy + 2.5, zz, rail=zz == 21.0)
        line([(cx, cy, 27.0), (cx, cy, 28.8), (sx, cy, 28.8), (sx, cy, 25.8)], 0.5, 'steel', asset='VDU-01', unit='vac', bend=1.0)
        for k, zz in enumerate((24.8, 23.2)):
            cyl((sx - 1.6, cy + 0.0 + k * 0.0, zz), (sx + 1.9, cy, zz), 0.22 - 0.04 * k, 'steel', seg=12)
            lathe((sx - 1.6, cy, zz), [(0.0, -0.4), (0.32, 0), (0.22, 0.4)], 'steel', ax=(1, 0, 0), seg=12)
        hshell((sx, cy - 1.0, 22.0), 3.2, 0.55, 'white', seg=18)
        hshell((sx, cy + 1.2, 22.0), 2.6, 0.45, 'white', seg=18)
        for y in (cy - 1.0, cy + 1.2):
            pipe([(sx - 0.2, y, 21.5), (sx - 0.2, y, 1.6)], 0.14, 'steel', seg=8)
        box((sx, cy + 0.1, 0), (3.2, 3.6, 1.6), 'concrete2', bevel=0.05)          # hotwell
    # HVGO to the FCC over the rack (to the riser feed nozzles)
    line([(cx + r2 + 0.5, cy, 16.0), (cx + 4.6, cy, 16.0), (cx + 4.6, cy, R2 + 0.75), (cx + 4.6, RACK_Y + 0.6, R2 + 0.75), (29.0, RACK_Y + 0.6, R2 + 0.75), (29.0, RACK_Y - 2.0, R2 + 0.75),
          (29.0, -0.8, 4.0), (29.0, -2.8, 3.0), (FCC[0] + 8.4, FCC[1] + 0.0, 3.0)],
         0.3, 'insul', flow='oil', asset='VDU-01', unit='vac', bend=1.0)


# ---------------------------------------------------------------- FCC
def fcc():
    rx, ry = FCC                      # regenerator
    ax_, ay = FCC[0] + 9.0, FCC[1]    # reactor / riser axis
    fx, fy = FCC[0] + 18.0, FCC[1]    # main fractionator
    with ctx(asset='FCC-01', unit='fcc'):
        # ---- regenerator: refractory-lined shell on a skirt, cone to the plenum
        lathe((rx, ry, 0), [(5.0, 0), (5.0, 0.5), (4.0, 0.5)], 'concrete', seg=36)
        lathe((rx, ry, 0.5), [(4.0, 0), (4.0, 2.5)], 'struct', seg=36)
        rprof = [(0.0, 2.2), (2.6, 2.4), (3.8, 2.9), (4.4, 3.6), (4.4, 15.5), (3.4, 17.6), (2.4, 19.0), (2.4, 20.2), (1.6, 21.0), (0.0, 21.2)]
        shell((rx, ry, 0), rprof, 'casing', seg=40, cut=True, heat='regen_sh')
        for z in (6.0, 10.0, 14.0):
            lathe((rx, ry, z), [(4.44, 0), (4.44, 0.18)], 'struct', seg=40)
        # inside: air grid, dense bed, spent catalyst distributor, two-stage cyclones, plenum
        lathe((rx, ry, 3.3), [(0.0, 0), (4.25, 0), (4.25, 5.4), (0.0, 5.4)], 'catalyst', seg=36, cut='inner', heat='regen')
        for rr in (1.4, 2.8, 3.8):
            lathe((rx, ry, 3.1), [(rr - 0.12, 0), (rr + 0.12, 0), (rr + 0.12, 0.2), (rr - 0.12, 0.2), (rr - 0.12, 0)], 'tray', seg=28, cut='inner', heat='regen')
        for k in range(2):
            t = k * PI + PI / 2
            for st, (dr, z0, rc) in enumerate(((2.1, 11.6, 0.75), (2.1, 13.0, 0.6))):
                tt = t + (0.6 if st else -0.6)
                cxx, cyy = rx + math.cos(tt) * dr, ry + math.sin(tt) * dr
                lathe((cxx, cyy, z0), [(0.0, -2.6 + st * 0.6), (0.25, -2.3 + st * 0.6), (rc, 0), (rc, 2.4 - st * 0.4), (0.5, 2.8 - st * 0.4)], 'tray', seg=14, cut='inner', heat='regen_dil')
                cyl((cxx, cyy, z0 - 2.4 + st * 0.6), (cxx, cyy, 8.2), 0.16, 'tray', seg=8, cut='inner', heat='regen')
                cyl((cxx, cyy, z0 + 2.6), (rx + math.cos(tt) * 1.0, ry + math.sin(tt) * 1.0, 19.2), 0.22, 'tray', seg=8, cut='inner', heat='regen_dil')
        lathe((rx, ry, 19.0), [(0.0, 0), (1.6, 0), (1.6, 0.6), (0.0, 0.8)], 'tray', seg=20, cut='inner', heat='regen_dil')
        ring_deck(rx, ry, 4.4, 7.0, w=1.2, a0=PI * 0.6, a1=PI * 1.4)
        ring_deck(rx, ry, 4.4, 15.0, w=1.2, a0=PI * 0.55, a1=PI * 1.45)
        ring_deck(rx, ry, 2.4, 20.4, w=1.3)
        # ---- riser, wye and feed nozzles, reactor with stripper
        cyl((ax_, ay, 0.0), (ax_, ay, 1.0), 1.2, 'concrete', seg=20)
        lathe((ax_, ay, 1.0), [(0.0, 0), (0.95, 0.1), (0.95, 1.6), (0.65, 2.6)], 'casing', seg=20, cap1=False, heat='riser')
        cyl((ax_, ay, 3.6), (ax_, ay, 13.2), 0.65, 'insul', seg=20, heat='riser', flow='hot')
        for k in range(4):
            t = k * PI / 2 + PI / 4
            cyl((ax_ + math.cos(t) * 0.6, ay + math.sin(t) * 0.6, 4.4), (ax_ + math.cos(t) * 1.4, ay + math.sin(t) * 1.4, 3.7), 0.12, 'steel', seg=8)
        lathe((ax_, ay, 4.4), [(1.45, -0.05), (1.45, 0.05)], 'steel', seg=20)   # feed ring header
        sprof = [(0.0, 11.8), (1.0, 12.2), (1.7, 13.0), (1.7, 18.6), (2.7, 20.2), (2.7, 26.6)] + [(2.7 * math.cos(t), 26.6 + 1.35 * math.sin(t)) for t in [i / 6 * PI / 2 for i in range(1, 7)]]
        shell((ax_, ay, 0), sprof, 'casing', seg=36, cut=True, heat='rx_sh')
        for z in (15.0, 17.5, 22.5, 25.0):
            rr = 1.7 if z < 18 else 2.7
            lathe((ax_, ay, z), [(rr + 0.04, 0), (rr + 0.04, 0.16)], 'struct', seg=36)
        # inside: internal riser, termination arms, two cyclones with diplegs, stripper sheds, dense catalyst
        cyl((ax_, ay, 12.0), (ax_, ay, 23.4), 0.6, 'tray', seg=16, cut='inner', heat='riser')
        for k in range(2):
            t = k * PI
            pipe([(ax_, ay, 23.0), (ax_ + math.cos(t) * 0.9, ay + math.sin(t) * 0.9, 23.6), (ax_ + math.cos(t) * 1.5, ay + math.sin(t) * 1.5, 22.6), (ax_ + math.cos(t) * 1.5, ay + math.sin(t) * 1.5, 21.6)], 0.4, 'tray', seg=10, bend=0.5, cut='inner', heat='riser')
            tt = t + PI / 2
            ccx, ccy = ax_ + math.cos(tt) * 1.55, ay + math.sin(tt) * 1.55
            lathe((ccx, ccy, 23.6), [(0.0, -3.6), (0.2, -3.2), (0.7, -0.6), (0.7, 1.6), (0.4, 2.0)], 'tray', seg=14, cut='inner', heat='riser')
            cyl((ccx, ccy, 20.0), (ccx * 0.6 + ax_ * 0.4, ccy * 0.6 + ay * 0.4, 16.0), 0.14, 'tray', seg=8, cut='inner', heat='riser')
            cyl((ccx, ccy, 25.6), (ax_, ay, 27.4), 0.25, 'tray', seg=8, cut='inner', heat='riser')
        lathe((ax_, ay, 12.3), [(0.0, 0), (1.62, 0), (1.62, 6.4), (0.0, 6.4)], 'catalyst', seg=28, cut='inner', heat='riser')
        for i, z in enumerate((13.4, 14.6, 15.8, 17.0, 18.2)):
            prof = [(0.7, 0.35), (1.6, -0.2)] if i % 2 == 0 else [(0.66, -0.2), (1.62, 0.35)]
            lathe((ax_, ay, z), prof, 'tray', seg=24, cut='inner', heat='riser')
        # standpipes with slide valves: regenerated catalyst down to the wye, spent catalyst down to the regenerator
        pipe([(rx + 3.2, ry - 1.4, 4.6), (rx + 5.0, ry - 1.4, 3.6), (ax_ - 1.1, ay - 0.5, 2.0), (ax_ - 0.7, ay, 2.0)], 0.5, 'insul', seg=16, bend=0.9, flow='hot')
        box((rx + 5.6, ry - 1.4, 2.8), (1.0, 1.3, 1.3), 'steel', bevel=0.06)
        cyl((rx + 5.6, ry - 2.1, 3.45), (rx + 5.6, ry - 3.4, 3.45), 0.12, 'steel', seg=8)
        box((rx + 5.6, ry - 3.6, 3.0), (0.6, 0.5, 0.9), 'yellow', bevel=0.04)
        pipe([(ax_, ay, 11.8), (ax_, ay, 10.8), (ax_ - 2.4, ay + 1.2, 8.6), (rx + 4.4, ry + 1.2, 8.0), (rx + 3.9, ry + 1.2, 8.0)], 0.5, 'insul', seg=16, bend=0.9, flow='hot')
        box((ax_ - 2.0, ay + 1.0, 8.4), (1.0, 1.3, 1.3), 'steel', bevel=0.06)
        box((ax_ - 2.0, ay + 2.2, 8.6), (0.6, 0.6, 0.9), 'yellow', bevel=0.04)
        # ---- structure round the converter
        xs, ys = (FCC[0] - 6.5, FCC[0] + 5.5, FCC[0] + 12.6), (FCC[1] - 6.5, FCC[1] + 5.4)
        for x in xs:
            for y in ys:
                box((x, y, 0), (1.0, 1.0, 0.4), 'concrete', bevel=0.04)
                box((x, y, 0.4), (0.5, 0.5, 28.6), 'struct', bevel=0.02)
        for z in (7.0, 14.0, 21.0, 28.0):
            for y in ys:
                beam((xs[0], y, z), (xs[-1], y, z), 0.42, 'struct')
            for x in xs:
                beam((x, ys[0], z), (x, ys[1], z), 0.42, 'struct')
            for y, s in ((ys[0], 1), (ys[1], -1)):
                deck(xs[0], min(y, y + s * 1.6), xs[-1], max(y, y + s * 1.6), z + 0.3, rail=False)
            handrail([(xs[0], ys[0]), (xs[-1], ys[0])], z + 0.3)
            handrail([(xs[0], ys[1]), (xs[-1], ys[1])], z + 0.3)
        for x0, x1 in zip(xs, xs[1:]):
            for y in ys:
                beam((x0, y, 7.0), (x1, y, 14.0), 0.22, 'struct')
                beam((x1, y, 14.0), (x0, y, 21.0), 0.22, 'struct')
        # stair tower on the west side
        sx, sy = xs[0] - 2.4, FCC[1]
        for dx in (-1.4, 1.4):
            for dy in (-2.2, 2.2):
                box((sx + dx, sy + dy, 0), (0.3, 0.3, 28.6), 'struct', bevel=0.01)
        z = 0.0
        k = 0
        while z < 28.0:
            s = 1 if k % 2 == 0 else -1
            beam((sx - 0.5, sy - s * 2.0, z), (sx - 0.5, sy + s * 2.0, z + 3.5), 0.14, 'grating')
            beam((sx + 0.5, sy - s * 2.0, z), (sx + 0.5, sy + s * 2.0, z + 3.5), 0.14, 'grating')
            z += 3.5
            k += 1
            box((sx, sy + s * 2.0, z - 0.1), (2.8, 0.9, 0.1), 'grating', bevel=0)
        # reactor overhead vapour line into the main fractionator, flue gas line from the regenerator to the stack
        line([(ax_, ay, 27.9), (ax_, ay, 30.6), (ax_ + 4.6, ay, 30.6), (ax_ + 4.6, ay, 6.4), (fx - 2.5, fy, 6.4)], 0.75, 'insul', flow='hot', asset='FCC-01', unit='fcc', bend=1.6)
        line([(rx, ry, 21.1), (rx, ry, 23.6), (13.0, ry, 23.6), (13.0, ry + 1.6, 23.6), (13.0, -0.3, 23.6)], 0.8, 'casing', flow='gas', asset='FCC-01', unit='fcc', bend=1.6)
        # orifice chamber / third stage separator on the flue line
        lathe((17.2, ry, 23.6), [(0.0, 1.4), (0.95, 1.2), (0.95, -0.9), (0.4, -1.8), (0.3, -2.6)], 'casing', seg=18)
        stack(13.0, 1.0, 0.0, 44.0, 1.25, mat='concrete2', heat='flue_fcc', decks=(24.6, 38.0))
        # main air blower with the air line to the regenerator air grid
        compressor((12.5, -13.0, 0), 0.0, 1.0, 'FCC-01', 'fcc', shelter=True)
        line([(10.6, -13.0, 4.8), (10.6, -13.0, 6.4), (rx - 1.4, ry - 6.0, 6.4), (rx - 1.4, ry - 6.0, 1.6), (rx - 1.4, ry - 4.0, 1.6), (rx - 1.4, ry - 2.6, 2.6)], 0.55, 'steel', flow='air', asset='FCC-01', unit='fcc', bend=1.0)
    # ---- main fractionator
    column((fx, fy), 2.4, 31.0, 'FCC-01', 'fcc', 11, [(32, 'mf_top'), (18, 'mf_mid'), (9, 'mf_bot')], skirt_h=3.4, decks=(9.0, 18.0, 25.0, 30.2), ladder_th=PI * 0.25)
    air_cooler(34.5, 44.5, RACK_Y, R2 + 2.2, 2, 'FCC-01', 'fcc', fans=2)
    line([(fx, fy, 31.6), (fx, fy, 33.0), (fx + 3.6, fy, 33.0), (fx + 3.6, fy, R2 + 2.2), (fx + 3.6, RACK_Y - 1.4, R2 + 2.2), (fx + 3.6, RACK_Y - 1.4, R2 + 3.3)], 0.5, 'insul', flow='gas', asset='FCC-01', unit='fcc', bend=1.3)


# ---------------------------------------------------------------- DHDT
def dhdt():
    x, y = DHDT
    with ctx(asset='DHDT-01', unit='dhdt'):
        skirt(x, y, 2.0, 2.0)
        shell((x, y, 0), ell(2.0, 3.2, 17.0, k=0.5), 'casing', seg=36, cut=True, heat='hdt_sh')
        for z in (5.5, 10.0, 14.5):
            lathe((x, y, z), [(2.06, 0), (2.06, 0.25)], 'struct', seg=36)
        # inside: inlet distributor, three catalyst beds on support grids, quench rings between
        for i, (z0, z1) in enumerate(((3.6, 7.4), (8.6, 12.2), (13.4, 16.0))):
            lathe((x, y, z0), [(0.0, 0), (1.94, 0), (1.94, z1 - z0), (0.0, z1 - z0)], 'catalyst', seg=32, cut='inner', heat=f'bed{3 - i}')
            lathe((x, y, z0 - 0.2), [(0.0, 0), (1.95, 0), (1.95, 0.12), (0.0, 0.12)], 'tray', seg=32, cut='inner', heat=f'bed{3 - i}')
            for k in range(6):
                t = k * PI / 6
                beam((x + math.cos(t) * 1.9, y + math.sin(t) * 1.9, z0 - 0.25), (x - math.cos(t) * 1.9, y - math.sin(t) * 1.9, z0 - 0.25), 0.1, 'tray', cut='inner', heat=f'bed{3 - i}')
        for z in (8.1, 13.0):
            lathe((x, y, z), [(1.15, -0.08), (1.3, 0), (1.15, 0.08), (1.0, 0)], 'steel', seg=24, cut='inner', heat='bed2')
            nozzle((x + 2.0, y, z), (x + 2.7, y, z), 0.14)
        lathe((x, y, 17.0), [(0.0, 0), (1.9, 0), (1.9, 0.1), (0.0, 0.1)], 'tray', seg=32, cut='inner', heat='bed1')
        for zz in (8.0, 17.2):
            ring_deck(x, y, 2.0, zz, a0=PI * 0.25, a1=PI * 1.75)
        ring_deck(x, y, 0.9, 18.3, w=2.1)
        ladder(x, y, 2.0, PI, 0.4, 8.0)
        ladder(x, y, 2.0, PI * 1.1, 8.0, 17.2)
        nozzle((x, y, 18.0), (x, y, 18.8), 0.38)
        # feed / effluent exchangers, effluent air cooler, HP separator, recycle compressor
    exchanger((x + 7.4, y - 2.4, 0), 5.6, 0.75, 'DHDT-01', 'dhdt', heat='hdt_ex')
    exchanger((x + 7.4, y + 2.0, 0), 5.6, 0.75, 'DHDT-01', 'dhdt', heat='hdt_ex')
    with ctx(asset='DHDT-01', unit='dhdt'):
        hshell((x + 7.4, y + 7.4, 2.6), 7.0, 1.4, 'white', seg=28)
        saddles(x + 7.4, y + 7.4, 2.6, 7.0, 1.4)
        nozzle((x + 9.6, y + 7.4, 3.9), (x + 9.6, y + 7.4, 4.6), 0.3)
        line([(x, y, 18.8), (x, y, 20.0), (x + 4.4, y, 20.0), (x + 4.4, y, 5.0), (x + 4.4, y - 2.4, 5.0), (x + 4.7, y - 2.4, 4.5)], 0.32, 'insul', flow='oil', asset='DHDT-01', unit='dhdt', bend=1.0)
        line([(x + 10.2, y - 2.4, 1.0), (x + 10.9, y - 2.4, 1.0), (x + 10.9, y + 6.0, 1.0), (x + 10.9, y + 7.4, 1.8)], 0.26, 'steel', flow='oil', asset='DHDT-01', unit='dhdt', bend=0.6)
        line([(x + 7.4, y + 2.0, 4.0), (x + 4.0, y + 2.0, 4.0), (x + 4.0, y + 1.2, 1.2), (x + 2.4, y + 0.0, 1.2), (x + 2.0, y, 1.2)], 0.26, 'insul', flow='oil', asset='DHDT-01', unit='dhdt', bend=0.6)
    compressor((x - 6.5, y + 7.0, 0), PI / 2, 0.9, 'DHDT-01', 'dhdt', shelter=True)
    line([(x + 4.0, y + 7.4, 4.0), (x + 1.0, y + 7.4, 4.0), (x + 1.0, y + 9.6, 4.0), (x - 6.5, y + 9.6, 4.0), (x - 6.5, y + 9.6, 3.6)], 0.22, 'steel', flow='gas', asset='DHDT-01', unit='dhdt', bend=0.6)
    pump((x + 3.0, y - 5.5, 0), 0.0, 1.0, asset='DHDT-01', unit='dhdt')
    pump((x + 6.0, y - 5.5, 0), 0.0, 1.0, asset='DHDT-01', unit='dhdt')


# ---------------------------------------------------------------- SRU
def sru():
    x, y = SRU
    with ctx(asset='SRU-01', unit='sru'):
        # reaction furnace and waste heat boiler (one horizontal train, top half opens in cutaway)
        hshell((x - 1.6, y, 2.6), 5.6, 1.8, 'casing', seg=32, cut=True, heat='claus_f')
        hshell((x + 3.6, y, 2.6), 4.4, 1.4, 'white', seg=28, cut=True, heat='claus_w')
        cyl((x + 1.1, y, 2.6), (x + 1.5, y, 2.6), 1.85, 'dark', seg=32)
        saddles(x - 1.6, y, 2.6, 5.6, 1.8)
        saddles(x + 3.6, y, 2.6, 4.4, 1.4)
        # inside: refractory lining, choke ring / checker wall, flame, boiler tubes
        lathe((x - 4.4, y, 2.6), [(1.6, 0), (1.6, 5.4)], 'firebrick', ax=(1, 0, 0), seg=28, a0=0, a1=PI, cut='inner', heat='claus_f')
        lathe((x - 1.0, y, 2.6), [(0.6, 0), (1.58, 0), (1.58, 0.4), (0.6, 0.4), (0.6, 0)], 'firebrick', ax=(1, 0, 0), seg=24, cut='inner', heat='claus_f')
        lathe((x - 4.6, y, 2.6), [(0.4, 0), (0.75, 1.0), (0.6, 2.6), (0.0, 3.6)], 'flame', ax=(1, 0, 0), seg=14, cut='inner', heat='flame')
        for k in range(9):
            t = k / 9 * TAU
            rr = 0.85 if k % 2 else 0.45
            cyl((x + 1.6, y + math.cos(t) * rr, 2.6 + math.sin(t) * rr), (x + 5.6, y + math.cos(t) * rr, 2.6 + math.sin(t) * rr), 0.1, 'tube_eco', seg=6, caps=False, cut='inner', heat='claus_w')
        # burner and acid gas / air inlet
        lathe((x - 4.8, y, 2.6), [(0.9, 0), (0.9, -0.5), (0.5, -1.2), (0.3, -1.8)], 'steel', ax=(1, 0, 0), seg=16)
        box((x - 6.6, y + 0.0, 1.8), (0.8, 0.8, 1.6), 'dark', bevel=0.05)
        # steam drum over the WHB
        hshell((x + 3.6, y, 5.4), 3.6, 0.6, 'insul', seg=18)
        for sx in (x + 2.4, x + 4.8):
            cyl((sx, y, 4.0), (sx, y, 4.9), 0.14, 'steel', seg=8)
        # three converters with their condensers, sulphur rundown to the pit
        for k in range(3):
            cx, cy = x - 4 + k * 4, y + 6.0
            skirt(cx, cy, 1.4, 1.2)
            shell((cx, cy, 0), ell(1.4, 1.9, 5.6, k=0.45), 'insul', seg=28, cut=True, heat=f'conv{k + 1}')
            lathe((cx, cy, 2.6), [(0.0, 0), (1.34, 0), (1.34, 1.6), (0.0, 1.6)], 'catalyst', seg=24, cut='inner', heat=f'conv{k + 1}')
            ring_deck(cx, cy, 1.4, 6.4, w=0.9, a0=PI * 0.1, a1=PI * 0.9)
            exchanger((cx, y + 10.2, 0), 3.0, 0.5, 'SRU-01', 'sru', heat=f'cond{k + 1}', stacked=False)
            line([(cx, cy, 6.2), (cx, cy, 7.2), (cx - 1.5, cy, 7.2), (cx - 1.5, y + 10.2, 7.2), (cx - 1.5, y + 10.2, 2.0)], 0.22, 'insul', asset='SRU-01', unit='sru', bend=0.5)
            line([(cx + 1.0, y + 10.2, 0.6), (cx + 1.0, y + 12.4, 0.3)], 0.08, 'sulphur', asset='SRU-01', unit='sru', bend=0.2)
        line([(x + 5.8, y, 2.6), (x + 6.6, y, 2.6), (x + 6.6, y + 3.4, 2.6), (x - 4.0, y + 3.4, 2.6), (x - 4.0, y + 4.2, 7.2), (x - 4.0, y + 6.0, 7.2), (x - 4.0, y + 6.0, 6.4)], 0.32, 'insul', flow='gas', asset='SRU-01', unit='sru', bend=0.6)
        # sulphur pit with its roof slab and loading
        box((x + 9.0, y - 2.0, 0), (5.0, 3.4, 1.2), 'concrete2', bevel=0.05)
        emit(g_box((x + 9.0, y - 2.0, 1.2), (4.4, 2.8, 0.05), 0), 'sulphur')
        for k in range(3):
            box((x + 7.6 + k * 1.4, y - 2.0, 1.25), (0.5, 0.5, 0.6), 'steel', bevel=0.04)
        pump((x + 9.0, y - 4.6, 0), 0.0, 0.9, mat='orange')
        line([(x + 1.0, y + 12.4, 0.3), (x + 9.0, y + 12.4, 0.3), (x + 9.0, y - 0.3, 0.3)], 0.1, 'sulphur', asset='SRU-01', unit='sru', bend=0.6)
        # tail gas incinerator and stack
        hshell((x + 9.0, y + 4.0, 2.2), 4.4, 1.3, 'casing', seg=24)
        saddles(x + 9.0, y + 4.0, 2.2, 4.4, 1.3)
        line([(x + 7.0, y + 4.0, 2.2), (x + 6.4, y + 4.0, 2.2), (x + 6.4, y + 8.6, 2.2), (x + 1.2, y + 8.6, 2.2)], 0.3, 'insul', flow='gas', asset='SRU-01', unit='sru', bend=0.5)
        stack(x + 9.0, y + 4.0, 3.4, 33.0, 0.85, mat='steel', heat='srus', decks=(22.0,))


# ---------------------------------------------------------------- flare
def flare():
    x, y = FLR
    h = 52.0
    with ctx(asset='FLR-01', unit='flare'):
        lathe((x, y, 0), [(2.4, 0), (2.4, 1.0), (1.2, 1.0)], 'concrete', seg=24)
        lathe((x, y, 1.0), [(1.1, 0), (0.85, 4.0), (0.62, 10.0), (0.62, h)], 'steel', seg=20)
        for z in range(6, int(h), 6):
            lathe((x, y, z), [(0.66, 0), (0.66, 0.15)], 'dark', seg=20)
        for z in (h * 0.33, h * 0.66, h - 2):
            ring_deck(x, y, 0.62, z, w=1.0, a0=-PI * 0.5, a1=PI * 0.5)
        ladder(x, y, 0.62, 0.0, 1.0, h - 2)
        # guy wires to three deadmen
        for k in range(3):
            t = k * TAU / 3 + PI / 6
            gx, gy = x + 14.0 * math.cos(t), y + 14.0 * math.sin(t)
            box((gx, gy, 0), (1.4, 1.4, 0.8), 'concrete', bevel=0.05)
            for z in (h * 0.45, h * 0.8):
                beam((x + 0.6 * math.cos(t), y + 0.6 * math.sin(t), z), (gx, gy, 0.8), 0.05, 'dark')
        # tip with steam ring, pilots and the flame
        lathe((x, y, h), [(0.62, 0), (0.85, 0.4), (0.85, 2.4), (0.9, 2.6), (0.9, 2.8)], 'steel', seg=20)
        lathe((x, y, h + 2.2), [(1.05, 0), (1.05, 0.25)], 'dark', seg=20)
        for k in range(3):
            t = k * TAU / 3
            pipe([(x + 0.75 * math.cos(t), y + 0.75 * math.sin(t), h * 0.7), (x + 0.75 * math.cos(t), y + 0.75 * math.sin(t), h + 2.9)], 0.06, 'steel', seg=6)
        pipe([(x - 0.75, y, 2.0), (x - 0.75, y, h + 2.2)], 0.11, 'insul', seg=8)
        with ctx(heat='flame'):
            lathe((x, y, h + 2.8), [(0.9, 0), (1.5, 1.6), (1.7, 3.6), (1.2, 6.2), (0.5, 8.4), (0.0, 9.6)], 'flame', seg=16)
            lathe((x + 0.2, y, h + 2.8), [(0.6, 0), (0.9, 1.2), (0.8, 3.0), (0.0, 4.8)], 'flame_c', seg=12)
        # knockout drum and water seal drum
        hshell((x - 12.0, y + 2.0, 2.6), 8.0, 1.6, 'white', seg=28)
        saddles(x - 12.0, y + 2.0, 2.6, 8.0, 1.6)
        shell((x - 5.0, y + 2.0, 0), [(1.2, 0.3)] + ell(1.2, 0.6, 4.2, bot=False)[1:], 'white', seg=24)
        lathe((x - 5.0, y + 2.0, 0), [(1.6, 0), (1.6, 0.3), (1.2, 0.3)], 'concrete', seg=24)
        pump((x - 12.0, y - 1.5, 0), 0.0, 0.9)
    line([(RACK_X1 + 0.6, RACK_Y - 1.1, R2 + 0.4), (FLR[0] - 12.0 + 6.0, RACK_Y - 1.1, R2 + 0.4), (FLR[0] - 12.0 + 6.0, RACK_Y - 1.1, 6.5), (FLR[0] - 12.0 - 3.0, FLR[1] + 2.0 + 0.0, 6.5), (FLR[0] - 12.0 - 3.0, FLR[1] + 2.0, 4.2)],
         0.42, 'steel', flow='gas', asset='FLR-01', unit='flare', bend=2.0)
    line([(FLR[0] - 7.9, FLR[1] + 2.0, 2.6), (FLR[0] - 6.2, FLR[1] + 2.0, 2.6)], 0.4, 'steel', flow='gas', asset='FLR-01', unit='flare', bend=0.4)
    line([(FLR[0] - 3.8, FLR[1] + 2.0, 3.2), (FLR[0] - 1.6, FLR[1] + 1.0, 3.2), (FLR[0] - 0.9, FLR[1], 3.2)], 0.4, 'steel', flow='gas', asset='FLR-01', unit='flare', bend=0.6)


# ---------------------------------------------------------------- captive power
def cpp():
    x, y = CPP
    with ctx(asset='CPP-01', unit='power'):
        box((x + 2.0, y, 0), (22.0, 8.0, 0.5), 'concrete', bevel=0.05)
        # GT enclosure (cover panels) with the gas turbine and generator inside
        ex0, ex1, ey0, ey1, eh = x - 6.0, x + 6.0, y - 2.6, y + 2.6, 4.6
        for (c, s, n) in ((((ex0 + ex1) / 2, ey0, 0.5), (ex1 - ex0, 0.2, eh), (0, -1, 0)), (((ex0 + ex1) / 2, ey1, 0.5), (ex1 - ex0, 0.2, eh), (0, 1, 0)),
                          ((ex0, y, 0.5), (0.2, ey1 - ey0, eh), (-1, 0, 0)), ((ex1, y, 0.5), (0.2, ey1 - ey0, eh), (1, 0, 0)), ((x, y, 0.5 + eh), (ex1 - ex0 + 0.3, ey1 - ey0 + 0.3, 0.25), (0, 0, 1))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'wall', bevel=0.04)
                if abs(n[1]) > 0.5:
                    for k in range(7):
                        box((ex0 + 0.8 + k * 1.75, c[1] + n[1] * 0.12, 0.5), (0.12, 0.08, eh), 'roof', bevel=0)
        lathe((x - 2.6, y, 2.6), [(0.0, -0.2), (0.8, 0), (0.95, 1.2), (0.9, 2.4), (1.1, 3.2), (1.35, 5.0), (1.5, 6.6)], 'turb', ax=(1, 0, 0), seg=28, cap1=False, cut='inner', heat='gt')
        lathe((x - 2.6, y, 2.6), [(0.0, 3.2), (0.7, 3.2), (0.7, 3.4), (0.0, 3.4)], 'tube_hot', ax=(1, 0, 0), seg=20, cut='inner', heat='gt')
        for k in range(8):
            t = k * TAU / 8
            cyl((x - 0.6, y + math.cos(t) * 1.05, 2.6 + math.sin(t) * 1.05), (x + 0.2, y + math.cos(t) * 1.15, 2.6 + math.sin(t) * 1.15), 0.18, 'steel', seg=8, cut='inner', heat='gt')
        lathe((x - 5.6, y, 2.6), [(0.0, 0), (1.05, 0), (1.05, 2.6), (0.0, 2.6)], 'gen', ax=(1, 0, 0), seg=24, cut='inner')
        cyl((x - 3.0, y, 2.6), (x - 2.6, y, 2.6), 0.25, 'steel', seg=10, cut='inner')
        box((x - 0.8, y, 0.5), (8.4, 2.4, 0.9), 'dark', bevel=0.04, cut='inner')
        # inlet filter house over the generator end, inlet duct down into the enclosure
        for sx in (x - 7.6, x - 3.4):
            for sy in (y - 2.4, y + 2.4):
                box((sx, sy, 0.5), (0.35, 0.35, 6.2), 'struct', bevel=0.01)
        box((x - 5.5, y, 6.7), (5.0, 5.6, 3.6), 'casing', bevel=0.08)
        for k in range(5):
            box((x - 8.05, y - 2.2 + k * 1.1, 6.9), (0.12, 0.9, 3.2), 'roof', bevel=0)
        duct([(x - 3.2, y, 7.6), (x - 2.0, y, 7.6), (x - 2.0, y, 5.2)], 2.0, 2.0, 'casing', bend=0.8)
        # exhaust diffuser into the HRSG
        duct([(ex1, y, 2.6), (x + 9.0, y, 2.6)], 2.6, 2.4, 'clad', bend=0, heat='hrsg_in')
        # HRSG casing (cover panels) with tube banks inside, drums on top, stack
        hx0, hx1, hy0, hy1, hh = x + 9.0, x + 16.0, y - 3.0, y + 3.0, 15.0
        for (c, s, n) in ((((hx0 + hx1) / 2, hy0, 0.5), (hx1 - hx0, 0.25, hh), (0, -1, 0)), (((hx0 + hx1) / 2, hy1, 0.5), (hx1 - hx0, 0.25, hh), (0, 1, 0)),
                          ((hx0, y, 0.5), (0.25, hy1 - hy0, hh), (-1, 0, 0)), ((hx1, y, 0.5), (0.25, hy1 - hy0, hh), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n, heat='hrsg'):
                box(c, s, 'clad', bevel=0.05)
                z = 2.5
                while z < hh:
                    if abs(n[1]) > 0.5:
                        box((c[0], c[1] + n[1] * 0.18, z), (s[0] + 0.3, 0.2, 0.3), 'struct', bevel=0.02)
                    else:
                        box((c[0] + n[0] * 0.18, c[1], z), (0.2, s[1] + 0.3, 0.3), 'struct', bevel=0.02)
                    z += 3.0
        box(((hx0 + hx1) / 2, y, hh + 0.5), (hx1 - hx0 + 0.4, hy1 - hy0 + 0.4, 0.4), 'clad', bevel=0.05, heat='hrsg')
        for k, key in enumerate(('hrsg_sh', 'hrsg', 'hrsg', 'hrsg_eco', 'hrsg_eco')):
            xx = hx0 + 0.9 + k * 1.3
            for j in range(9):
                yy = hy0 + 0.6 + j * (hy1 - hy0 - 1.2) / 8
                cyl((xx, yy, 1.4), (xx, yy, hh - 0.6), 0.12, 'tube_hot' if k == 0 else 'tube_eco', seg=6, caps=False, cut='inner', heat=key)
            box((xx, y, hh - 0.8), (0.3, hy1 - hy0 - 0.8, 0.35), 'steel', bevel=0.03, cut='inner', heat=key)
            box((xx, y, 1.0), (0.3, hy1 - hy0 - 0.8, 0.35), 'steel', bevel=0.03, cut='inner', heat=key)
        hshell((x + 11.2, y, hh + 2.0), 5.4, 0.9, 'insul', seg=20)
        hshell((x + 14.2, y + 1.8, hh + 1.6), 3.0, 0.6, 'insul', seg=16)
        for sx in (x + 10.0, x + 12.4):
            cyl((sx, y, hh + 0.9), (sx, y, hh + 1.2), 0.25, 'steel', seg=8)
        deck(hx0 - 0.3, hy0 - 1.4, hx1 + 0.3, hy0, hh + 0.9)
        ladder(hx1 + 0.3, hy0 - 0.8, 0.0, 0.0, 0.5, hh + 0.9)
        stack(x + 13.2, y - 0.4, hh + 0.9, 15.5, 1.15, mat='steel', heat='cpps', decks=())
        # step-up transformer and the switchyard bay
        pp.transformer((x - 4.0, y + 6.4, 0), 1.3, rot=0.0)
        pp.transformer((x + 1.0, y + 6.4, 0), 1.0, rot=0.0)
        for k in range(4):
            box((x + 5.0 + k * 2.6, y + 7.0, 0), (0.35, 0.35, 8.0), 'struct', bevel=0.01)
        box((x + 8.9, y + 7.0, 8.0), (8.6, 0.3, 0.3), 'struct', bevel=0.01)
        for k in range(3):
            lathe((x + 6.3 + k * 2.6, y + 7.0, 5.0), [(0.07, 0)] + [(0.14 if j % 2 else 0.09, 0.1 + j * 0.12) for j in range(8)] + [(0.05, 1.1)], 'porcelain', seg=8)


# ---------------------------------------------------------------- site
def site():
    with ctx(unit='site', asset=None):
        emit(g_box((-8, -2, -0.3), (204, 104, 0.3), 0), 'lawn')
        # plant paving and roads
        for (x0, y0, x1, y1) in ((-62, -18, 72, 36), (-24, -40, 74, -18)):
            emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.07), 0), 'paving')
        for (p0, p1, w) in (((-104, -46), (88, -46), 7), ((-104, 44), (88, 44), 6), ((-104, -46), (-104, 44), 6), ((88, -46), (88, 44), 6),
                            ((-62, -21), (74, -21), 6), ((-62, 38.5), (74, 38.5), 5), ((-60, -46), (-60, 44), 6), ((76, -46), (76, 44), 5)):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.09), 0), 'asphalt')
        # road markings on the main road
        for k in range(36):
            box((-100 + k * 5.2, -46, 0.09), (2.4, 0.15, 0.01), 'white', bevel=0)
    # buildings: control room (blast resistant), substation, lab, fire station, admin
    pp.building(-43, 24.5, -29, 32.5, 4.8, 'site', mat='casing')
    with ctx(unit='site'):
        box((-36, 28.5, 4.8 + 0.5), (6, 4, 1.2), 'steel', bevel=0.05)
        for k in range(4):
            box((-41 + k * 3.4, 24.1, 1.4), (2.0, 0.08, 1.0), 'glass', bevel=0)
    pp.building(-24, 26, -12, 34, 6.0, 'site', mat='wall')
    pp.building(-58, 26.5, -48, 33.5, 5.0, 'site', mat='wall')
    pp.building(54, -42, 70, -33, 7.0, 'site', mat='wall')
    with ctx(unit='site'):
        for k in range(3):
            box((56 + k * 4.6, -42.2, 0), (3.6, 0.1, 4.6), 'redband', bevel=0)
    pp.building(-90, 36, -70, 42, 6.0, 'site', mat='wall')
    # cooling water tower (utility) south of the FCC
    with ctx(unit='site'):
        for k in range(3):
            cx = 4.0 + k * 9.0
            box((cx, -32, 0), (8.6, 9.0, 1.2), 'concrete2', bevel=0.05)
            box((cx, -32, 1.2), (8.4, 8.8, 7.0), 'tank2', bevel=0.08)
            for j in range(6):
                box((cx - 4.25, -32 - 3.6 + j * 1.45, 1.6), (0.1, 1.0, 4.6), 'roof', bevel=0)
            box((cx, -32, 8.2), (8.6, 9.0, 0.3), 'roof', bevel=0.04)
            lathe((cx, -32, 8.5), [(3.0, 0), (3.0, 1.8), (3.25, 2.4)], 'tank2', seg=28)
            with ctx(spin='y:1.6', origin=(cx, -32, 9.4), name=f'cwt.fan.{k}'):
                for j in range(4):
                    t = j * PI / 2 + k
                    box((cx + math.cos(t) * 1.35, -32 + math.sin(t) * 1.35, 9.3), (2.5, 0.4, 0.06), 'steel', bevel=0, rotz=t)
                cyl((cx, -32, 9.1), (cx, -32, 9.6), 0.35, 'dark', seg=10)
        box((13, -38.4, 0), (27, 3.2, 1.0), 'concrete2', bevel=0.04)
        for k in range(4):
            pp.pump_v((2 + k * 4.0, -38.4, 1.0), s=0.8)
    # parking and cars by the admin gate
    with ctx(unit='site'):
        emit(g_box((-80, -38, 0), (24, 8, 0.1), 0), 'asphalt')
    cols = ['white', 'blue', 'steel', 'redband', 'white', 'dark', 'steel', 'white']
    for k in range(8):
        pp.car((-89 + k * 2.6, -38), PI / 2, cols[k])
    # sleeper pipeway along y = 30 (product to the diesel tank) and the tank farm feed line
    with ctx(unit='site'):
        for x in range(-62, 26, 6):
            box((x, 30.6, 0), (0.5, 3.4, 0.5), 'concrete', bevel=0.03)
    # trees
    pp.tree_row((-100, -42), (84, -42), 10)
    pp.tree_row((-100, 40.5), (84, 40.5), 10)
    pp.tree_row((-101, -36), (-101, 36), 10)
    pp.tree_row((85, -36), (85, 36), 10)
    for at in ((-84, -32), (-74, -32), (-46, 36), (-28, 36), (40, -38), (46, -38), (-56, -36), (-48, -36), (-40, -36), (-32, -36)):
        pp.tree(at)


def tank_farm():
    bund(-94, -34, -64, 4)
    bund(-94, 8, -64, 32)
    storage_tank((-86, -24), 6.0, 9.6, 'TK-201', 'tanks', 'tank', floating=True, level=0.62, cut=True)
    storage_tank((-72, -24), 6.0, 9.6, None, 'tanks', 'tank', floating=True, level=0.48)
    storage_tank((-86, -8), 6.0, 9.6, None, 'tanks', 'tank', floating=True, level=0.71)
    storage_tank((-72, -8), 6.0, 9.6, None, 'tanks', 'tank', floating=True, level=0.35)
    storage_tank((-86, 20), 5.0, 10.0, 'TK-305', 'tanks', 'tank2', floating=False, level=0.58, cut=True)
    storage_tank((-72, 20), 5.0, 10.0, None, 'tanks', 'tank2', floating=False)
    # tank lines to the manifold and the crude pumps, crude to the desalter
    with ctx(unit='tanks'):
        for (tx, ty) in ((-86, -24), (-72, -24), (-86, -8), (-72, -8)):
            line([(tx + 6.7, ty, 0.9), (tx + 7.6, ty, 0.9), (tx + 7.6, ty, 0.5), (-63.2, ty, 0.5), (-63.2, -13.5, 0.5)], 0.22, 'steel', flow='oil' if (tx, ty) == (-86, -24) else None, asset='TK-201' if (tx, ty) == (-86, -24) else None, unit='tanks', bend=0.5)
        line([(-63.2, -13.5, 0.5), (-62.0, -13.5, 0.5)], 0.3, 'steel', asset='TK-201', unit='tanks')
    line([(-59.6, -12, 1.2), (-59.6, -12, 2.4), (-58.0, -10.0, 2.4), (-58.0, -8.0, 2.6), (-57.0, -8.0, 2.6)], 0.28, 'steel', flow='oil', asset='TK-201', unit='tanks', bend=0.6)
    # diesel from the hydrotreater along the sleeper way into TK-305
    line([(DHDT[0] + 10.9, DHDT[1] + 2.0, 0.5), (DHDT[0] + 12.0, DHDT[1] + 2.0, 0.5), (DHDT[0] + 12.0, 30.6, 0.8), (-62.0, 30.6, 0.8), (-80.3, 22.0, 0.8), (-80.3, 20.0, 0.9)],
         0.25, 'steel', flow='oil', asset='TK-305', unit='tanks', bend=1.4)


def build():
    mats()
    site()
    rack()
    tank_farm()
    desalter()
    preheat_train()
    heater()
    crude_column()
    vacuum_column()
    fcc()
    dhdt()
    sru()
    flare()
    cpp()


# ---------------------------------------------------------------- export and preview renders
def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'refinery.glb'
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
        render.VIEWS.clear()
        render.VIEWS.update({
            'overview': ((-150, -165, 115), (-8, 0, 8), 30),
            'crude': ((-62, -46, 44), (-20, 4, 12), 30),
            'fcc': ((62, -52, 48), (26, -4, 14), 30),
            'heater': ((-36, -16, 22), (-22, 12, 8), 28),
        })
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
