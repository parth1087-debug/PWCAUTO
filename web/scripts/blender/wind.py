"""Wind farms (Suryodaya Renewables): one 3D twin model per farm, built with Blender (bpy), one GLB each.

    python web/scripts/blender/wind.py --farm muppandal --out web/public/models/wind-muppandal.glb [--pack] [--renders DIR]

Same layout as the old procedural twins (wind-twin.jsx), at true scale: five turbines along the ridge, the met mast
at the west end, the 33 kV feeder on poles to the 33 kV / grid pooling substation and the line out. Turbines are
2.1 MW (80 m hub, 88 m rotor) or 3.0 MW (100 m hub, 120 m rotor), facing the prevailing westerly wind.
Each turbine: foundation and crane pad, tapered tubular tower in three sections, pad-mounted transformer, nacelle
(cutaway opens it: main bearing and shaft, gearbox, generator, converter and yaw drives), hub and three blades that
turn (`spin`). Asset ids are those of demos/wind.js.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, beam  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, transformer, transformer_core, hv_bay, gantry,  # noqa: E402
                          line_tower, pole_line, control_room, fence, cabinet)

K = 4.0                                                     # old twin layout scaled to metres
POS = [(-56, 8), (-28, -6), (0, 6), (28, -8), (56, 4)]
SS = (34.0, 150.0)
MET = (-300.0, 70.0)

FARMS = {
    'muppandal': dict(mw=2.1, ground='lawn', wtgs=['MP-WTG-03', 'MP-WTG-05', 'MP-WTG-07', 'MP-WTG-09', 'MP-WTG-12'], ss='MP-SS-01', met='MP-MET-01'),
    'jaisalmer': dict(mw=2.1, ground='sand', wtgs=['JS-WTG-01', 'JS-WTG-03', 'JS-WTG-05', 'JS-WTG-08', 'JS-WTG-10'], ss='JS-SS-01', met='JS-MET-01'),
    'kutch': dict(mw=3.0, ground='soil', wtgs=['KT-WTG-04', 'KT-WTG-06', 'KT-WTG-08', 'KT-WTG-09', 'KT-WTG-11'], ss='KT-SS-01', met='KT-MET-01'),
}


def dims(mw):
    return (80.0, 44.0) if mw < 2.5 else (100.0, 60.0)       # hub height, rotor radius


# ---------------------------------------------------------------- blade
def g_blade(hub, phi, R, r0, pitch=0.12):
    """One blade as a lofted airfoil: root cylinder to a thin twisted tip, in the rotor plane (y, z) at angle phi."""
    hub = V(hub)
    d = V((0, math.cos(phi), math.sin(phi)))                 # along the blade
    t = V((0, -math.sin(phi), math.cos(phi)))                # tangential (chord direction at zero twist)
    ax = V((-1, 0, 0))                                       # upwind
    L = R - r0
    stations = [(0.0, 0.045, 1.0, 0.30), (0.05, 0.05, 0.95, 0.30), (0.12, 0.075, 0.55, 0.26), (0.22, 0.082, 0.38, 0.2),
                (0.35, 0.072, 0.28, 0.14), (0.5, 0.058, 0.22, 0.09), (0.7, 0.042, 0.19, 0.05), (0.88, 0.028, 0.18, 0.02), (1.0, 0.012, 0.18, 0.0)]
    N = 12
    verts, faces = [], []
    for (s, c, th, tw) in stations:
        chord = c * R
        tau = tw + pitch
        tc = t * math.cos(tau) + ax * math.sin(tau)
        nc = -t * math.sin(tau) + ax * math.cos(tau)
        ctr = hub + d * (r0 + s * L)
        for j in range(N):
            a = 2 * math.pi * j / N
            u = 0.5 * chord * math.cos(a) - (0.0 if th > 0.9 else 0.15 * chord)        # leading edge forward of the pitch axis
            v = 0.5 * chord * th * math.sin(a) * (1.0 + (0.25 if math.sin(a) > 0 and th < 0.9 else 0.0))
            if th < 0.9 and math.cos(a) > 0.5:
                v *= 0.55                                                               # thin trailing edge
            verts.append(ctr + tc * u + nc * v)
    m = len(stations)
    for i in range(m - 1):
        for j in range(N):
            j2 = (j + 1) % N
            faces.append((i * N + j, i * N + j2, (i + 1) * N + j2, (i + 1) * N + j))
    faces.append(tuple(range((m - 1) * N, m * N)))
    return verts, faces, None


# ---------------------------------------------------------------- turbine
def turbine(asset, x, y, H, R, mw):
    s = R / 44.0                                             # nacelle scale
    with ctx(asset=asset, unit=asset):
        # foundation, crane pad and the pad-mounted transformer
        lathe((x, y, -0.4), [(8.5 * s, 0), (8.5 * s, 0.5), (3.4 * s, 0.9), (3.0 * s, 1.0), (0.0, 1.0)], 'concrete', seg=32)
        pad(x + 14, y - 16, x + 34, y + 4, 'gravel', 0.05, asset=None, unit='site')
        with ctx(heat=None):
            transformer((x + 9, y + 7, 0), s=0.38, rot=math.pi / 2)
        # tower: three tapered sections with flanges, door and stair
        rb, rt = 2.15 * s, 1.35 * s
        lathe((x, y, 0.6), [(rb, 0), (rb * 0.93 + rt * 0.07, H * 0.36), (rb * 0.8 + rt * 0.2, H * 0.68), (rt, H - 2.0 * s)], 'tower', seg=40, cap1=True)
        for f in (0.36, 0.68):
            r = rb + (rt - rb) * f + 0.03
            lathe((x, y, 0.6 + H * f), [(r + 0.04, -0.12), (r + 0.04, 0.12)], 'tower', seg=40)
        box((x + rb * 0.97, y, 0.6), (0.2, 1.1, 2.3), 'struct', bevel=0.02)
        for k in range(6):
            box((x + rb + 1.0 - k * 0.0, y + 1.2 + k * 0.32, 0.6 + k * 0.22 - 0.2), (1.2, 0.32, 0.12), 'galv', bevel=0)
        box((x + rb + 0.8, y + 0.0, 1.9), (1.6, 1.4, 0.1), 'galv', bevel=0)
        # nacelle: yaw bearing, bedplate, shell (cutaway cover), cooler and met mast on the roof
        zh = 0.6 + H
        xn = x + 1.2 * s
        lathe((x, y, zh - 2.0 * s), [(rt + 0.1, 0), (rt + 0.25, 0.4 * s), (rt + 0.25, 0.7 * s)], 'steel', seg=32)
        Ln, Wn, Hn = 10.5 * s, 3.8 * s, 3.9 * s
        with ctx(heat='nac', cut='cover'):
            box((xn + 0.5 * s, y, zh - 1.3 * s), (Ln, Wn, Hn), 'tower', bevel=0.5 * s, segs=2)
            box((xn + 5.9 * s, y, zh - 0.9 * s), (0.3, Wn * 0.8, Hn * 0.75), 'tower', bevel=0.12 * s)
        with ctx(cut='cover'):
            box((xn + 5.0 * s, y, zh + Hn - 1.3 * s), (2.2 * s, 3.0 * s, 0.9 * s), 'louvre', bevel=0.06)      # cooler
            cyl((xn + 3.0 * s, y, zh + Hn - 1.3 * s), (xn + 3.0 * s, y, zh + Hn + 1.2 * s), 0.05, 'galv', seg=6)
            cyl((xn + 3.0 * s, y - 0.5, zh + Hn + 1.2 * s), (xn + 3.0 * s, y + 0.5, zh + Hn + 1.2 * s), 0.04, 'galv', seg=6)
            lathe((xn + 3.0 * s, y + 0.5, zh + Hn + 1.25 * s), [(0.1, 0), (0.0, 0.15)], 'redband', seg=8, cap0=True)     # aviation light
        # inside the nacelle (cutaway): bedplate, main bearing and shaft, gearbox, brake and coupling, generator,
        # converter cabinets, yaw drives
        with ctx(cut='inner'):
            box((xn + 0.2 * s, y, zh - 1.2 * s), (Ln - 1.2 * s, Wn - 0.6 * s, 0.4 * s), 'struct', bevel=0.05)
            lathe((xn - 4.2 * s, y, zh + 0.6 * s), [(0.55 * s, 0), (0.55 * s, 2.4 * s), (0.4 * s, 2.6 * s)], 'steel', ax=(1, 0, 0), seg=20, cap0=True, cap1=True)
            box((xn - 3.6 * s, y, zh - 0.8 * s), (1.6 * s, 2.0 * s, 2.0 * s), 'blue', bevel=0.1 * s)          # main bearing
            with ctx(heat='gbx'):
                lathe((xn - 1.6 * s, y, zh + 0.5 * s), [(0.0, 0), (1.25 * s, 0.1 * s), (1.35 * s, 0.6 * s), (1.35 * s, 1.6 * s), (1.0 * s, 2.4 * s), (0.6 * s, 2.7 * s), (0.0, 2.8 * s)], 'teal', ax=(1, 0, 0), seg=24)
                for sy in (-1, 1):
                    box((xn - 0.4 * s, y + sy * 1.4 * s, zh - 0.8 * s), (0.8 * s, 0.4 * s, 1.0 * s), 'teal', bevel=0.05)
            cyl((xn + 1.2 * s, y, zh + 0.1 * s), (xn + 2.4 * s, y, zh + 0.1 * s), 0.18 * s, 'steel', seg=12)
            lathe((xn + 1.6 * s, y, zh + 0.1 * s), [(0.5 * s, 0), (0.5 * s, 0.12 * s)], 'redband', ax=(1, 0, 0), seg=20, cap0=True, cap1=True)
            with ctx(heat='gen'):
                lathe((xn + 2.4 * s, y, zh + 0.1 * s), [(0.3 * s, 0), (0.85 * s, 0.1 * s), (0.9 * s, 0.3 * s), (0.9 * s, 2.3 * s), (0.85 * s, 2.5 * s), (0.3 * s, 2.6 * s)], 'green', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
                for k in range(6):
                    lathe((xn + 2.4 * s, y, zh + 0.1 * s), [(0.94 * s, (0.5 + k * 0.32) * s), (0.94 * s, (0.6 + k * 0.32) * s)], 'green', ax=(1, 0, 0), seg=24)
            for k in range(3):
                box((xn + 2.8 * s + k * 0.8 * s, y + 1.35 * s, zh - 0.8 * s), (0.7 * s, 0.6 * s, 2.0 * s), 'cabinet', bevel=0.03)
            for k in range(4):
                a = math.pi / 4 + k * math.pi / 2
                cyl((x + (rt + 0.5) * math.cos(a), y + (rt + 0.5) * math.sin(a), zh - 1.0 * s), (x + (rt + 0.5) * math.cos(a), y + (rt + 0.5) * math.sin(a), zh + 0.2 * s), 0.22 * s, 'blue', seg=10)
        # hub, spinner and blades: one spinning node about the rotor axis (x)
        hx = xn - 5.4 * s
        hub = (hx, y, zh + 0.6 * s)
        with ctx(spin='x:1.4', origin=hub, name=f'{asset}.rotor'):
            lathe(hub, [(1.6 * s, 0.9 * s), (1.65 * s, 0.0), (1.5 * s, -1.2 * s), (1.0 * s, -2.3 * s), (0.4 * s, -2.9 * s), (0.0, -3.05 * s)], 'tower', ax=(1, 0, 0), seg=28, cap0=True)
            for b in range(3):
                phi = math.pi / 2 + b * 2 * math.pi / 3
                emit(g_blade((hx - 0.6 * s, y, zh + 0.6 * s), phi, R, 1.3 * s), 'blade')
                # red tip bands (aviation marking) on the outer blade
                emit(g_blade_band(V((hx - 0.6 * s, y, zh + 0.6 * s)), phi, R), 'redband')


def g_blade_band(hub, phi, R):
    """A short slightly larger shell around the last 8 % of the blade (red aviation band)."""
    v, f, _ = g_blade(tuple(hub), phi, R, 1.3 * R / 44.0)
    N = 12
    keep = [i for i in range(len(v)) if i // N >= 7]                  # the last two stations
    idx = {k: n for n, k in enumerate(keep)}
    ff = [tuple(idx[i] for i in face) for face in f if all(i in idx for i in face)]
    c = V((0, 0, 0))
    for i in keep:
        c += v[i]
    c /= len(keep)
    return [v[i] + (v[i] - c).normalized() * 0.03 for i in keep], ff, None


# ---------------------------------------------------------------- met mast
def met_mast(asset, x, y, H):
    """Triangular lattice met mast to hub height with booms (cup anemometers and vanes at four heights) and guys."""
    with ctx(asset=asset, unit='met'):
        box((x, y, 0), (2.0, 2.0, 0.4), 'concrete', bevel=0.04)
        a = 0.45
        P = [V((x + a * math.cos(t), y + a * math.sin(t), 0)) for t in (0, 2 * math.pi / 3, 4 * math.pi / 3)]
        for p in P:
            beam(tuple(p), tuple(p + V((0, 0, H))), 0.06, 'galv')
        z = 0.4
        k = 0
        while z < H - 1.5:
            for i in range(3):
                p0, p1 = P[i], P[(i + 1) % 3]
                beam(tuple(p0 + V((0, 0, z))), tuple(p1 + V((0, 0, z + 1.5))) if k % 2 == 0 else tuple(p1 + V((0, 0, z))), 0.025, 'galv')
            z += 1.5
            k += 1
        for f in (0.3, 0.5, 0.75, 1.0):
            zz = H * f - (0.6 if f == 1.0 else 0)
            beam((x, y, zz), (x - 3.0, y, zz), 0.06, 'galv')
            beam((x, y, zz), (x, y + 3.0, zz), 0.06, 'galv')
            for (px, py) in ((x - 3.0, y), (x, y + 3.0)):
                cyl((px, py, zz), (px, py, zz + 0.4), 0.02, 'galv', seg=6)
                for kk in range(3):
                    t = kk * 2 * math.pi / 3
                    q = (px + 0.12 * math.cos(t), py + 0.12 * math.sin(t), zz + 0.4)
                    beam((px, py, zz + 0.4), q, 0.012, 'dark')
        cyl((x, y, H), (x, y, H + 1.6), 0.03, 'galv', seg=6)                   # top lightning rod
        box((x + 0.8, y, 1.2), (0.5, 0.3, 0.6), 'cabinet', bevel=0.02)          # logger
        for f, rr in ((0.35, 0.45), (0.7, 0.6)):
            for t in (0.5, 0.5 + 2 * math.pi / 3, 0.5 + 4 * math.pi / 3):
                gx, gy = x + H * rr * math.cos(t), y + H * rr * math.sin(t)
                beam((x, y, H * f), (gx, gy, 0.2), 0.015, 'dark')
                box((gx, gy, 0), (0.8, 0.8, 0.25), 'concrete', bevel=0.02)


# ---------------------------------------------------------------- pooling substation
def substation(F):
    sx, sy = SS
    with ctx(unit='ss', asset=None):
        pad(sx - 14, sy - 10, sx + 16, sy + 12, 'gravel', 0.1)
        fence(sx - 14, sy - 10, sx + 16, sy + 12)
        control_room(sx - 12, sy + 4, sx - 3, sy + 10, h=4.0)
    with ctx(unit='ss', asset=F['ss']):
        for k, dy in enumerate((-5.0, 1.0)):
            transformer((sx, sy + dy - 0.5, 0.1), s=1.15, heat='ptr', fans=True, cover=(k == 0))
        transformer_core((sx, sy - 5.5, 0.1), s=1.15, heat_oil='ptr', heat_wind='ptr')
        hv_bay(sx + 5.0, sy - 2.0, flow='power', xlen=8.0)
        gantry(sx + 13.5, sy - 6.0, sy + 2.0, 10.0)
        # 33 kV cables from the switch room to both transformers
        for dy in (-5.0, 1.0):
            pipe([(sx - 7.5, sy + 3.8, 0.4), (sx - 7.5, sy + dy - 0.5, 0.4), (sx + 2.6, sy + dy - 0.5, 0.4), (sx + 2.6, sy + dy - 0.5, 1.2)], 0.1, 'black', seg=8, bend=0.4, flow='power')
    with ctx(unit='ss', asset=None):
        for o in (-2.4, 0.0, 2.4):
            pipe([(sx + 13.5, sy - 2.0 + o, 9.6), (sx + 40, sy - 2.0 + o * 1.8, 17.0), (sx + 80, sy - 2.0 + o * 1.8, 17.0)], 0.04, 'dark', seg=6, bend=0.5,
                 flow='power' if o == 0 else None)
        line_tower((sx + 40, sy - 2.0), 20.0)
        line_tower((sx + 80, sy - 2.0), 20.0)


# ---------------------------------------------------------------- farm
def build_farm(name):
    F = FARMS[name]
    mats()
    H, R = dims(F['mw'])
    ground(-360, -120, 260, 210, F['ground'])
    T = [(a, POS[i][0] * K, POS[i][1] * K) for i, a in enumerate(F['wtgs'])]
    # crane track along the turbines to the substation
    pts = [(x + 24, y - 6) for _, x, y in T]
    for p0, p1 in zip(pts, pts[1:]):
        road(p0, (p1[0], p0[1]), 5.0, 'gravel')
        road((p1[0], p0[1]), p1, 5.0, 'gravel')
    road((pts[2][0], pts[2][1]), (pts[2][0], SS[1] - 12), 5.0, 'gravel')
    for a, x, y in T:
        turbine(a, x, y, H, R, F['mw'])
    # 33 kV feeder on poles from turbine to turbine and on to the substation
    feeder = []
    for _, x, y in T:
        feeder.append((x + 9, y + 12))
    route = []
    for p0, p1 in zip(feeder, feeder[1:]):
        n = max(1, int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 45))
        for i in range(n):
            route.append((p0[0] + (p1[0] - p0[0]) * i / n, p0[1] + (p1[1] - p0[1]) * i / n))
    route.append(feeder[-1])
    tail = [(feeder[-1][0], SS[1] - 30), (SS[0] + 30, SS[1] - 30), (SS[0] - 7.5, SS[1] - 14), (SS[0] - 7.5, SS[1] - 11)]
    with ctx(asset=None, unit='ss'):
        pole_line(route + tail, h=10.0)
    met_mast(F['met'], MET[0], MET[1], H)
    substation(F)


VIEWS = {
    'overview': ((-420, -420, 230), (-20, 30, 40), 30),
    'turbine': ((-26, -14, 92), (1, 24, 80), 30),
    'ss': ((10, 110, 30), (40, 150, 4), 34),
}

if __name__ == '__main__':
    args = sys.argv[1:]
    farm = args[args.index('--farm') + 1] if '--farm' in args else 'muppandal'
    run(lambda: build_farm(farm), VIEWS, f'wind-{farm}.glb')
