"""Shared equipment kit for the metals, fertiliser and pulp twins (aluminium.py, copper.py, fertilizers.py,
pulp_paper.py, pulp_fibre.py). Started as a copy of cement_parts.py (so the cement trim cannot break these twins)
with process parts added at the end: ground pad, tanks, columns, pumps, steel structures, rotary drums, exchangers,
switchyard and the shared export / preview main().

All parts are emitted through lib (box, cyl, lathe, pipe, duct ...) in twin coordinates (metres, z up).
"""
import math

from lib import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material,  # noqa: F401
                 g_box, g_prism, g_frustum_rect, g_icosphere, g_poly, g_lathe, _frame)

TAU = 2 * math.pi


def mats():
    material('clad', '#c9cdd2', 0.55, 0.42)          # aluminium cladding: cyclones, ducts, insulated vessels
    material('casing', '#d4d1c9', 0.1, 0.62)         # painted light warm grey casings
    material('steel', '#8e969f', 0.55, 0.45)         # machinery steel
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('dark', '#353b43', 0.3, 0.6)            # bases, frames, belts
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors and drives (muted brand blue)
    material('green', '#4d7a69', 0.25, 0.45)         # mill bodies and gearboxes
    material('shell', '#50565d', 0.55, 0.5)          # kiln and mill shells (bare steel)
    material('tyre', '#2e3338', 0.75, 0.35)          # kiln tyres, girth gears
    material('concrete', '#bcb9b2', 0.0, 0.92)
    material('concrete2', '#a4a19a', 0.0, 0.92)
    material('refractory', '#9b5c40', 0.0, 0.9)      # firebrick lining
    material('coating', '#6e4a33', 0.0, 0.95)        # kiln coating and rings
    material('clinker', '#3d3a37', 0.0, 0.95)
    material('meal', '#cbbb9c', 0.0, 0.95)           # raw meal
    material('limestone', '#d6cfbd', 0.0, 0.98)
    material('coal', '#1f1f21', 0.0, 0.95)
    material('gypsum', '#e8e6df', 0.0, 0.95)
    material('cementp', '#aaa9a4', 0.0, 0.95)        # cement powder / bags inside
    material('balls', '#70757c', 0.85, 0.3)          # grinding media
    material('liner', '#4f545b', 0.7, 0.45)          # mill liners, grate plates
    material('bags', '#e7e1cf', 0.0, 0.85)           # filter bags
    material('sack', '#d9c9a3', 0.0, 0.8)            # cement bags (paper)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#9aa886', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('quarry', '#c9bfa8', 0.0, 1.0)
    material('yellow', '#d4a22a', 0.2, 0.5)
    material('redband', '#a9473d', 0.1, 0.6)
    material('white', '#ebebe7', 0.05, 0.55)
    material('glass', '#33475c', 0.4, 0.12)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('roof', '#909ca8', 0.5, 0.45)
    material('wall', '#dde1e4', 0.2, 0.55)           # building cladding sheets
    material('solar', '#24324a', 0.6, 0.2)
    material('water', '#4d7f98', 0.1, 0.08)
    material('lamp', '#ffb48a', 0.0, 0.5, emit=('#ff9a5c', 4.0))
    material('camera', '#f2f2ee', 0.1, 0.4)


# ---------------------------------------------------------------- cutaway helpers
def ang_for(ax, d):
    """Lathe angle (lib frame) that points along direction d, for a lathe about ax."""
    a, u, w = _frame(ax)
    d = V(d)
    return math.atan2(d.dot(w), d.dot(u))


def quarters(o, prof, mat, ax=(0, 0, 1), seg=32, dirs=None, lining=None, edge=None, **kw):
    """Round shell as cover panels around ax, one per outward direction in dirs. lining: (prof, mat, heat) for the
    inner face of the same panel; edge: (r_out, r_in, h0, h1, mat) closes the cut edges with a section strip."""
    if dirs is None:
        dirs = [(0, -1, 0), (0, 1, 0)]
    k = len(dirs)
    for d in dirs:
        t = ang_for(ax, d)
        a0, a1 = t - math.pi / k, t + math.pi / k
        pid = new_panel()
        with ctx(cut='cover', panel=pid, n=d):
            lathe(o, prof, mat, ax=ax, seg=seg, a0=a0, a1=a1, **kw)
            if lining:
                lp, lm, lh = lining
                lkw = {'heat': lh}
                if 'asset' in kw:
                    lkw['asset'] = kw['asset']
                lathe(o, lp, lm, ax=ax, seg=seg, a0=a0, a1=a1, **lkw)
            if edge:
                r0, r1, h0, h1, em = edge
                axn, u, w = _frame(ax)
                oo = V(o)
                for a in (a0, a1):
                    dv = u * math.cos(a) + w * math.sin(a)
                    pts = [oo + axn * h0 + dv * r0, oo + axn * h1 + dv * r0, oo + axn * h1 + dv * r1, oo + axn * h0 + dv * r1]
                    emit((pts, [(0, 1, 2, 3)], None), em, **({'heat': lining[2]} if lining else {}))


def g_bed(x0, x1, cy, cz, R, h0):
    """Material bed in a horizontal drum along x: circle segment below z = cz + h0, extruded x0..x1."""
    s = max(-0.99, min(0.99, h0 / R))
    t0, t1 = math.pi - math.asin(s), 2 * math.pi + math.asin(s)
    n = 10
    sec = [(cy + R * math.cos(t0 + (t1 - t0) * i / n), cz + R * math.sin(t0 + (t1 - t0) * i / n)) for i in range(n + 1)]
    m = len(sec)
    verts = [V((x0, y, z)) for y, z in sec] + [V((x1, y, z)) for y, z in sec]
    faces = [tuple(range(m)), tuple(reversed(range(m, 2 * m)))]
    for i in range(m):
        j = (i + 1) % m
        faces.append((i, m + i, m + j, j))
    return verts, faces, None


def g_gear(x0, w, cy, cz, r_in, r_root, r_tip, teeth):
    """Spur gear ring about the x axis: toothed outside, plain bore. 4 points per tooth."""
    outer, inner = [], []
    n = teeth * 4
    for i in range(n):
        t = TAU * i / n
        r = r_tip if (i % 4) in (1, 2) else r_root
        outer.append((math.cos(t) * r, math.sin(t) * r))
        inner.append((math.cos(t) * r_in, math.sin(t) * r_in))
    verts = []
    for x in (x0, x0 + w):
        verts += [V((x, cy + a, cz + b)) for a, b in outer]
        verts += [V((x, cy + a, cz + b)) for a, b in inner]
    faces = []
    O0, I0, O1, I1 = 0, n, 2 * n, 3 * n
    for i in range(n):
        j = (i + 1) % n
        faces.append((O0 + i, O0 + j, I0 + j, I0 + i))     # face x0
        faces.append((O1 + j, O1 + i, I1 + i, I1 + j))     # face x1
        faces.append((O0 + j, O0 + i, O1 + i, O1 + j))     # tips
        faces.append((I0 + i, I0 + j, I1 + j, I1 + i))     # bore
    return verts, faces, None


# ---------------------------------------------------------------- machines
def motor(p0, ax, ln, r, mat='blue'):
    """TEFC motor: finned body, end bells, terminal box."""
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=18, cap0=True, cap1=True)
    for k in range(5):
        t = 0.18 + k * 0.14
        lathe(p0, [(r * 1.07, ln * t), (r * 1.07, ln * t + ln * 0.04)], mat, ax=a, seg=18)
    cyl(p0 - a * 0.22 * ln, p0, r * 0.2, 'steel', seg=10)
    box(tuple(p0 + a * ln * 0.5 + V((0, 0, r * 0.85))), (r * 0.7, r * 0.6, r * 0.45), mat, bevel=0.03)


def fan_centrifugal(at, rot, s, mat='steel'):
    """Process fan: volute casing, inlet box on -y, discharge up, motor on +y."""
    with xf(at, rot, s):
        box((0.4, 0.4, 0), (4.4, 4.8, 0.3), 'concrete', bevel=0.05)
        lathe((0, -0.55, 1.75), [(1.5, 0), (1.62, 0.08), (1.62, 1.02), (1.5, 1.1)], mat, ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
        box((0.85, 0, 1.75), (1.4, 1.1, 1.7), mat, bevel=0.05)
        emit(g_frustum_rect((0.0, -1.35, 1.0), (1.3, 0.6), (1.6, 0.6), 1.6), mat)
        cyl((0, 0.55, 1.75), (0, 1.3, 1.75), 0.18, 'steel', seg=12)
        box((0, 1.0, 0.3), (0.6, 0.5, 1.3), 'dark', bevel=0.04)
        motor((0, 1.45, 1.75), (0, 1, 0), 1.7, 0.6, 'blue')


def cyclone(x, y, zb, r, heat, inlet=1, name=None):
    """Preheater cyclone: cylinder over a cone, tangential inlet scroll on the +x (inlet=1) or -x side, vortex finder.
    Shell in two cover halves (front / back); inside (cutaway): the vortex finder (dip tube) and the meal on the cone."""
    D = 2 * r
    hc, hk = 0.9 * D, 1.3 * D
    z0 = zb - hk
    prof = [(0.17 * D, z0 - 0.4), (0.17 * D, z0), (r, zb), (r, zb + hc), (r * 0.98, zb + hc + 0.25), (r * 0.46, zb + hc + 0.75)]
    lin = [(0.17 * D - 0.12, z0), (r - 0.18, zb), (r - 0.18, zb + hc)]
    quarters((x, y, 0), prof, 'clad', seg=28, dirs=[(0, -1, 0), (0, 1, 0)], lining=(lin, 'refractory', heat), heat=heat)
    with ctx(heat=heat):
        # stiffener rings and the cone flange
        for zz in (zb - 0.1, zb + hc * 0.5, zb + hc - 0.1):
            lathe((x, y, 0), [(r + 0.02, zz), (r + 0.12, zz), (r + 0.12, zz + 0.22), (r + 0.02, zz + 0.22)], 'struct', seg=28)
        # inlet scroll (rectangular duct entering tangentially)
        box((x + inlet * r * 0.72, y - r * 0.38, zb + hc * 0.32), (r * 0.95, r * 0.95, hc * 0.62), 'clad', bevel=0.08)
        # vortex finder outlet stub
        cyl((x, y, zb + hc + 0.7), (x, y, zb + hc + 1.6), r * 0.48, 'clad', seg=20)
        # flap valve and air cannons on the cone
        box((x, y, z0 - 1.4), (0.9, 0.9, 1.0), 'steel', bevel=0.05)
        for t in (0.6, 2.6, 4.4):
            p = V((x + math.cos(t) * r * 0.62, y + math.sin(t) * r * 0.62, z0 + hk * 0.45))
            cyl(tuple(p), tuple(p + V((math.cos(t), math.sin(t), 0.35)) * 0.9), 0.16, 'yellow', seg=8)
    with ctx(cut='inner', heat=heat):
        cyl((x, y, zb + hc * 0.35), (x, y, zb + hc + 0.7), r * 0.46, 'steel', seg=20, caps=False)
        lathe((x, y, 0), [(0.17 * D - 0.2, z0 + 0.1), (r * 0.55, zb - hk * 0.35), (r - 0.25, zb - 0.05)], 'meal', seg=24)


def vrm(at, s, asset, heat, unit, tag):
    """Vertical roller mill: plinth, gearbox and motor, housing (cover halves), table and rollers inside, separator."""
    x, y, _ = at
    with ctx(asset=asset, unit=unit):
        with xf((x, y, 0), 0, s):
            box((0, 0, 0), (11, 11, 1.6), 'concrete', bevel=0.08)
            box((0, 0, 1.6), (5.2, 5.2, 2.2), 'green', bevel=0.12)                     # gearbox
            motor((5.2, 0, 2.7), (1, 0, 0), 3.0, 0.9, 'blue')
            cyl((2.6, 0, 2.7), (5.2, 0, 2.7), 0.25, 'steel', seg=10)
            prof = [(4.3, 3.8), (4.3, 8.6), (4.9, 9.4), (4.9, 11.0), (3.6, 13.8), (3.6, 17.0), (3.0, 18.2)]
            lin = [(4.1, 3.9), (4.1, 8.6), (4.7, 9.4), (4.7, 11.0), (3.4, 13.8), (3.4, 17.0)]
            quarters((0, 0, 0), prof, 'casing', seg=32, dirs=[(0, -1, 0), (0, 1, 0)], lining=(lin, 'liner', heat), heat=heat)
            lathe((0, 0, 3.8), [(4.3, 0), (4.3, 0.12), (0, 0.12)], 'casing', seg=32)
            # separator housing, drive and outlet
            lathe((0, 0, 18.2), [(3.0, 0), (3.0, 2.6), (1.4, 3.8)], 'casing', seg=32, cap1=True, heat=heat)
            box((0, 0, 22.0), (1.6, 1.6, 1.0), 'green', bevel=0.06)
            motor((0, 0, 23.0), (0, 0, 1), 1.6, 0.55, 'blue')
            # hydraulic roller arms outside (three)
            for k in range(3):
                t = k * TAU / 3 + 0.5
                c, sn = math.cos(t), math.sin(t)
                box((c * 5.6, sn * 5.6, 1.6), (1.0, 1.0, 1.8), 'steel', bevel=0.05, rotz=t)
                beam((c * 5.6, sn * 5.6, 3.4), (c * 5.2, sn * 5.2, 7.6), 0.55, 'yellow')
                beam((c * 5.2, sn * 5.2, 7.6), (c * 4.3, sn * 4.3, 8.2), 0.7, 'green')
            # platform and stairs
            box((0, -6.4, 9.2), (9, 1.6, 0.15), 'struct', bevel=0)
            for dx in (-4.2, 4.2):
                beam((dx, -7.0, 0), (dx, -7.0, 9.2), 0.25, 'struct')
            # inside: grinding table (turns), rollers, separator cage (turns)
            with ctx(cut='inner'):
                with ctx(spin='y:1.4', origin=(x, y, 5), name=f'{asset}.table'):
                    lathe((0, 0, 4.2), [(0.6, 0), (3.7, 0), (3.9, 0.6), (3.9, 0.9), (3.4, 0.9), (1.0, 0.7)], 'liner', seg=32, cap1=True)
                lathe((0, 0, 5.05), [(1.0, 0), (3.4, 0), (3.4, 0.1), (1.0, 0.25)], 'meal', seg=28, heat=heat)
                for k in range(3):
                    t = k * TAU / 3 + 0.5
                    c, sn = math.cos(t), math.sin(t)
                    o = V((c * 2.1, sn * 2.1, 6.4))
                    ax = V((c, sn, 0.55)).normalized()
                    lathe(tuple(o - ax * 0.9), [(1.25, 0), (1.45, 0.5), (1.45, 1.4), (1.2, 1.8)], 'liner', ax=tuple(ax), seg=20, cap0=True, cap1=True)
                    beam(tuple(o + ax * 0.9), (c * 4.3, sn * 4.3, 8.2), 0.5, 'green')
                with ctx(spin='y:2.0', origin=(x, y, 16), name=f'{asset}.sep'):
                    for k in range(16):
                        t = k * TAU / 16
                        box((math.cos(t) * 2.2, math.sin(t) * 2.2, 13.6), (0.12, 0.5, 4.6), 'steel', bevel=0, rotz=t)
                    lathe((0, 0, 13.6), [(2.4, 0), (2.4, 0.15), (0.3, 0.15)], 'steel', seg=24)
                    lathe((0, 0, 18.1), [(2.4, 0), (2.4, 0.15), (0.3, 0.15)], 'steel', seg=24)
                    cyl((0, 0, 13.6), (0, 0, 21.0), 0.3, 'steel', seg=10)
                lathe((0, 0, 10.2), [(0.7, 0), (2.0, 2.8), (2.0, 3.4)], 'meal', seg=24, heat=heat)   # reject cone


def chimney(at, h, r, heat='stack', asset=None):
    x, y, _ = at
    prof = [(r * 1.3, 0), (r * 1.25, 1.2), (r * 1.08, h * 0.3), (r * 0.86, h * 0.85), (r * 0.82, h)]

    def rad(z):
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            if z0 <= z <= z1:
                return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
        return prof[-1][0]
    with ctx(asset=asset, heat=heat):
        lathe((x, y, 0), prof, 'concrete', seg=36)
        lathe((x, y, h - 0.3), [(r * 0.84, 0), (r * 0.9, 0.3), (r * 0.9, 1.2), (r * 0.66, 1.4), (r * 0.66, 0.9)], 'dark', seg=36)
        for z0, z1 in ((h - 12, h - 9.6), (h - 7.2, h - 4.8)):
            lathe((x, y, 0), [(rad(z0) + 0.04, z0), (rad(z1) + 0.04, z1)], 'redband', seg=36)
        for z in (h * 0.42, h - 4.0):
            rr = rad(z) + 0.05
            lathe((x, y, z), [(rr, 0), (rr + 1.1, 0), (rr + 1.1, 0.14), (rr, 0.14)], 'struct', seg=32)
            lathe((x, y, z), [(rr + 1.1, 0.14), (rr + 1.1, 1.1)], 'struct', seg=32)
        for k in range(4):
            t = k * math.pi / 2 + 0.4
            emit(g_icosphere((x + math.cos(t) * r * 0.86, y + math.sin(t) * r * 0.86, h + 1.1), 0.22, 1), 'lamp')
        box((x - rad(1.0) - 0.3, y, 0), (0.2, 0.7, h * 0.42), 'struct', bevel=0)


def silo(x, y, r, h, mat='concrete', roof_house=True, cut=None, fill=None, heat=None, asset=None, cone=False):
    """Concrete silo with a ring beam, a shallow roof and a roof house. cut: cover halves (dirs) with fill inside."""
    prof = [(r, 0), (r, h)]
    with ctx(asset=asset):
        if cut:
            quarters((x, y, 0), prof, mat, seg=40, dirs=cut, lining=([(r - 0.35, 0.3), (r - 0.35, h)], 'concrete2', heat), heat=heat)
        else:
            lathe((x, y, 0), prof, mat, seg=40, heat=heat)
        lathe((x, y, 0), [(r + 0.25, h - 0.9), (r + 0.25, h)], 'concrete2', seg=40)
        lathe((x, y, h), [(r + 0.3, 0), (r + 0.3, 0.3), (r * 0.15, 1.6), (0, 1.7)], 'roof', seg=40)
        lathe((x, y, 0), [(r + 0.3, 0), (r + 0.3, 1.2)], 'concrete2', seg=40)
        if roof_house:
            box((x, y, h + 1.0), (r * 0.9, r * 0.6, 3.0), 'wall', bevel=0.06)
            box((x, y, h + 4.0), (r * 0.95, r * 0.65, 0.25), 'roof', bevel=0.04)
            # rail around the roof
            lathe((x, y, h), [(r + 0.2, 0.3), (r + 0.2, 1.4)], 'struct', seg=40)
        if fill:
            fm, fh = fill
            with ctx(cut='inner', heat=heat):
                lathe((x, y, 0), [(r - 0.4, 0.4), (r - 0.4, fh), (r * 0.25, fh + r * 0.55), (0, fh + r * 0.6)], fm, seg=32, cap1=True)
                if cone:
                    lathe((x, y, 0), [(r - 0.4, 3.0), (1.2, 0.8)], 'concrete2', seg=32)


def bag_filter(x0, y0, x1, y1, z0, h, asset=None, heat=None, n_mod=4, bags_cut=True, unit=None):
    """Pulse-jet bag house: modules on legs with hoppers, clean-gas plenum on top, bags inside (cutaway)."""
    W, D = x1 - x0, y1 - y0
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    with ctx(asset=asset, heat=heat, unit=unit):
        mw = W / n_mod
        for i in range(n_mod):
            mx = x0 + mw * (i + 0.5)
            emit(g_frustum_rect((mx, cy, z0 - 3.2), (0.8, 0.8), (mw - 0.3, D - 0.3), 3.2), 'casing')
            cyl((mx, cy, z0 - 3.2), (mx, cy, z0 - 4.0), 0.3, 'steel', seg=10)
        for (c, s, n) in (((cx, y0, z0), (W, 0.25, h), (0, -1, 0)), ((cx, y1, z0), (W, 0.25, h), (0, 1, 0))):
            with ctx(cut='cover' if bags_cut else None, panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.04)
                for k in range(n_mod * 2 + 1):
                    box((x0 + k * W / (n_mod * 2), c[1] + n[1] * 0.12, z0), (0.18, 0.12, h), 'struct', bevel=0)
        box((x0, cy, z0), (0.25, D, h), 'casing', bevel=0.04)
        box((x1, cy, z0), (0.25, D, h), 'casing', bevel=0.04)
        with ctx(cut='cover' if bags_cut else None, panel=new_panel(), n=(0, 0, 1)):
            box((cx, cy, z0 + h), (W + 0.3, D + 0.3, 1.6), 'casing', bevel=0.06)
            for i in range(n_mod):
                box((x0 + mw * (i + 0.5), cy, z0 + h + 1.6), (mw - 1.2, D * 0.6, 0.35), 'struct', bevel=0.03)
        # legs and walkway
        for xx in (x0 + 0.3, x1 - 0.3):
            for yy in (y0 + 0.3, y1 - 0.3):
                box((xx, yy, 0), (0.5, 0.5, z0 - 3.2), 'struct', bevel=0.02)
        box((cx, y0 - 0.9, z0 + h * 0.5), (W, 1.4, 0.12), 'struct', bevel=0)
        if bags_cut:
            with ctx(cut='inner'):
                nb_x, nb_y = int(W / 1.0), max(2, int(D / 1.0))
                for i in range(nb_x):
                    for j in range(nb_y):
                        bx = x0 + (i + 0.5) * W / nb_x
                        by = y0 + (j + 0.5) * D / nb_y
                        cyl((bx, by, z0 + h - 0.1), (bx, by, z0 + 1.0), 0.16, 'bags', seg=6, caps=False)
                box((cx, cy, z0 + h - 0.2), (W - 0.3, D - 0.3, 0.12), 'steel', bevel=0)    # tube sheet


def belt(path, w, flow, mat='dark', legs=True, hood=False, asset=None, unit=None, cut=None):
    """Open belt conveyor: stringers, the moving belt (flow stripes), idler frames and trestle legs."""
    pts = [V(p) for p in path]
    with ctx(asset=asset, unit=unit):
        duct([tuple(p + V((0, 0, 0.7))) for p in pts], w, 0.1, mat, bend=0.5, flow=flow, cut=cut)
        for i in range(len(pts) - 1):
            p0, p1 = pts[i], pts[i + 1]
            d = p1 - p0
            dh = V((d.x, d.y, 0))
            if dh.length < 1e-3:
                continue
            side = V((-dh.y, dh.x, 0)).normalized()
            for s_ in (-1, 1):
                o = side * (w / 2 + 0.15) * s_
                beam(tuple(p0 + o + V((0, 0, 0.5))), tuple(p1 + o + V((0, 0, 0.5))), 0.22, 'struct')
            if hood:
                duct([tuple(p0 + V((0, 0, 1.05))), tuple(p1 + V((0, 0, 1.05)))], w + 0.3, 0.5, 'roof', bend=0)
            n = max(1, int(d.length / 7))
            if legs:
                for k in range(n + 1):
                    q = p0 + d * (k / n)
                    if q.z < 0.6:
                        box((q.x, q.y, 0), (0.5, w + 0.6, 0.6), 'concrete2', bevel=0.02)
                        continue
                    for s_ in (-1, 1):
                        o = side * (w / 2 + 0.15) * s_
                        beam((q.x + o.x, q.y + o.y, 0), (q.x + o.x, q.y + o.y, q.z + 0.5), 0.22, 'struct')
                    beam(tuple(q - side * (w / 2 + 0.15) + V((0, 0, 0.5))), tuple(q + side * (w / 2 + 0.15) + V((0, 0, 0.5))), 0.16, 'struct')


def gallery(p0, p1, w=3.0, h=2.6, flow=None, asset=None, unit=None):
    """Covered conveyor gallery on trestles; the belt inside shows in cutaway."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    dh = V((d.x, d.y, 0)).normalized()
    side = V((-dh.y, dh.x, 0))
    with ctx(asset=asset, unit=unit):
        duct([tuple(p0 + V((0, 0, h / 2))), tuple(p1 + V((0, 0, h / 2)))], w, h, 'wall', bend=0)
        duct([tuple(p0 + V((0, 0, h + 0.12))), tuple(p1 + V((0, 0, h + 0.12)))], w + 0.3, 0.22, 'roof', bend=0)
        n = max(1, int(d.length / 11))
        for i in range(1, n + 1):
            q = p0 + d * (i / (n + 0.4))
            if q.z < 1.5:
                continue
            for s_ in (-1, 1):
                o = side * (w / 2 - 0.2) * s_
                beam((q.x + o.x, q.y + o.y, 0), (q.x + o.x, q.y + o.y, q.z), 0.4, 'struct')
            beam(tuple(q - side * (w / 2)), tuple(q + side * (w / 2)), 0.3, 'struct')
            # cross bracing on tall trestles
            if q.z > 8:
                beam(tuple(q - side * (w / 2 - 0.2) - V((0, 0, q.z))), tuple(q + side * (w / 2 - 0.2) - V((0, 0, q.z * 0.45))), 0.14, 'struct')
        if flow:
            duct([tuple(p0 + V((0, 0, 0.7))), tuple(p1 + V((0, 0, 0.7)))], w * 0.45, 0.1, 'dark', bend=0, flow=flow, cut='inner')


def bucket_elevator(x, y, z1, w=1.6, d=2.6, asset=None, unit=None):
    with ctx(asset=asset, unit=unit):
        box((x, y, 0), (w, d, z1), 'casing', bevel=0.05)
        box((x, y, z1), (w + 0.6, d + 0.8, 1.8), 'casing', bevel=0.06)
        box((x, y + d / 2 + 0.9, z1 + 0.6), (1.2, 1.0, 1.0), 'blue', bevel=0.04)
        for z in range(6, int(z1), 12):
            box((x, y, z), (w + 0.3, d + 0.3, 0.25), 'struct', bevel=0)


def hall(x0, y0, x1, y1, h, unit, n_cols=None, door=None, crane=True):
    """Steel portal-frame building: wall panels and roof are covers (the near ones hide in cutaway), columns stay."""
    with ctx(unit=unit, asset=None):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        for (c, s, n) in (((cx, y0, 0), (W, 0.3, h), (0, -1, 0)), ((cx, y1, 0), (W, 0.3, h), (0, 1, 0)),
                          ((x0, cy, 0), (0.3, D, h), (-1, 0, 0)), ((x1, cy, 0), (0.3, D, h), (1, 0, 0))):
            box((c[0] + n[0] * 0.1, c[1] + n[1] * 0.1, 0), (s[0] + 0.1 if s[0] > 1 else 0.5, s[1] + 0.1 if s[1] > 1 else 0.5, 1.2), 'concrete2', bevel=0.03)
            with ctx(cut='cover', panel=new_panel(), n=n):
                box((c[0], c[1], 1.2), (s[0], s[1], h - 1.2), 'wall', bevel=0.05)
                if abs(n[1]) > 0.5:
                    box((c[0], c[1] + n[1] * 0.18, h * 0.66), (W - 2, 0.06, 2.2), 'glass', bevel=0)
                    for k in range(int(W / 6) + 1):
                        box((x0 + k * W / int(W / 6), c[1] + n[1] * 0.2, 1.2), (0.35, 0.25, h - 1.2), 'roof', bevel=0)
                    if door and n[1] < 0:
                        box((door[0], c[1] - 0.2, 0), (door[1], 0.1, door[2]), 'roof', bevel=0)
                else:
                    box((c[0] + n[0] * 0.18, c[1], h * 0.66), (0.06, D - 2, 2.2), 'glass', bevel=0)
                    for k in range(int(D / 6) + 1):
                        box((c[0] + n[0] * 0.2, y0 + k * D / int(D / 6), 1.2), (0.25, 0.35, h - 1.2), 'roof', bevel=0)
        with ctx(cut='cover', panel=new_panel()):
            ridge = h + 1.8
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x1 + 0.5, y0 - 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x0 - 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x0 - 0.5, y1 + 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x1 + 0.5, cy, ridge))], [(0, 1, 2, 3)], None), 'roof')
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x0 - 0.5, cy, ridge)), V((x0 - 0.5, y1 + 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x1 + 0.5, cy, ridge)), V((x1 + 0.5, y0 - 0.5, h))], [(0, 1, 2)], None), 'wall')
            emit(([V((x0 - 0.5, y0 - 0.5, h - 0.01)), V((x0 - 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y1 + 0.5, h - 0.01)), V((x1 + 0.5, y0 - 0.5, h - 0.01))], [(0, 1, 2, 3)], None), 'roof')
            nv = max(2, int(W / 9))
            for k in range(nv):
                box((x0 + 4 + k * (W - 8) / max(1, nv - 1), cy, ridge - 0.2), (2.0, 2.0, 0.9), 'clad', bevel=0.05)
        for yy, ny in ((y0, -1), (y1, 1)):
            with ctx(cut='cover', panel=new_panel(), n=(0, ny, 0)):
                nc = n_cols or max(2, int(W / 10))
                for k in range(nc + 1):
                    xx = x0 + 0.6 + k * (W - 1.2) / nc
                    box((xx, yy - ny * 0.6, 0), (0.7, 0.7, h - 0.2), 'struct', bevel=0.02)
                box((cx, yy - ny * 1.2, h - 4.5), (W - 1, 0.5, 0.7), 'struct', bevel=0.02)
        if crane:
            with ctx(cut='cover'):
                box((x0 + 3, cy, h - 3.8), (2.2, D - 2.4, 1.1), 'yellow', bevel=0.06)


def building(x0, y0, x1, y1, h, unit, mat='wall', windows=True, asset=None):
    with ctx(unit=unit, asset=asset):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0, y1 - y0, h), mat, bevel=0.1)
        box((cx, cy, h), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.45), 'roof', bevel=0.05)
        if windows:
            z = 1.4
            while z < h - 1:
                box((cx, y0 - 0.03, z), (x1 - x0 - 2, 0.08, 1.2), 'glass', bevel=0)
                box((cx, y1 + 0.03, z), (x1 - x0 - 2, 0.08, 1.2), 'glass', bevel=0)
                z += 3.4


def transformer(at, s=1.0, rot=0.0):
    with xf(at, rot, s):
        box((0, 0, 0), (3.2, 2.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.3, 1.4, 2.1), 'xfmr', bevel=0.06)
        for k in range(6):
            x = -1.0 + k * 0.4
            for y in (-0.95, 0.95):
                box((x, y, 0.5), (0.05, 0.5, 1.7), 'xfmr', bevel=0.0)
        cyl((-1.0, 0.45, 2.75), (0.6, 0.45, 2.75), 0.3, 'xfmr', seg=14)
        for x in (-0.6, 0.0, 0.6):
            lathe((x, -0.35, 2.4), [(0.09, 0)] + [(0.15 if k % 2 else 0.1, 0.1 + k * 0.1) for k in range(9)] + [(0.05, 1.05)], 'porcelain', seg=8)


def camera(p, look, size=1.0):
    """Industrial camera in a housing with a sun shield, on a short bracket."""
    p, look = V(p), V(look)
    d = (look - p).normalized()
    lathe(tuple(p - d * 0.35 * size), [(0.0, 0), (0.17 * size, 0), (0.17 * size, 0.75 * size), (0.13 * size, 0.8 * size)], 'camera', ax=tuple(d), seg=12, cap1=True)
    box(tuple(p + V((0, 0, 0.12 * size))), (0.5 * size, 0.42 * size, 0.06 * size), 'camera', bevel=0)
    emit(g_icosphere(tuple(p + d * 0.47 * size), 0.1 * size, 1), 'glass')
    cyl(tuple(p), tuple(p - V((0, 0, 0.5 * size))), 0.06 * size, 'steel', seg=6)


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


def truck(at, rot, body='bulker', cab='white', load=None):
    """Truck: 'bulker' (cement tanker), 'tipper' (dumper with a load) or 'flat' (bagged cement)."""
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.55), (11, 2.3, 0.35), 'dark', bevel=0.04)
        box((4.4, 0, 0.9), (2.2, 2.4, 2.4), cab, bevel=0.16)
        box((5.52, 0, 2.0), (0.04, 2.0, 0.9), 'glass', bevel=0)
        for dx in (-4.0, -2.8, 4.0):
            cyl((dx, -1.15, 0.5), (dx, 1.15, 0.5), 0.5, 'dark', seg=12)
        if body == 'bulker':
            lathe((-4.6, 0, 2.15), [(0.0, -0.3), (1.15, 0), (1.15, 7.2), (0.0, 7.5)], 'white', ax=(1, 0, 0), seg=18)
            for k in range(3):
                cyl((-3.2 + k * 2.4, 0, 3.2), (-3.2 + k * 2.4, 0, 3.6), 0.3, 'steel', seg=10)
        elif body == 'tipper':
            emit(g_frustum_rect((-1.4, 0, 0.9), (6.4, 2.2), (7.0, 2.5), 1.6), 'yellow')
            if load:
                emit(g_icosphere((-1.4, 0, 2.3), 1.3, 1, 0.45), load)
        else:
            box((-1.4, 0, 0.9), (7.0, 2.4, 0.2), 'dark', bevel=0)
            for i in range(4):
                for j in range(2):
                    box((-4.0 + i * 1.75, -0.6 + j * 1.2, 1.1), (1.6, 1.1, 1.1), 'sack', bevel=0.08)


# ================================================================ process parts added for the metals / fertiliser / pulp twins
def mats_extra():
    material('copper', '#b8734a', 0.85, 0.32)        # busbars, cathodes, rod
    material('alu', '#c4c9cf', 0.8, 0.3)             # aluminium (busbars, ingots, billets)
    material('carbon', '#2b2b2d', 0.1, 0.8)          # anodes, coke
    material('bath', '#e8873a', 0.0, 0.4, emit=('#ff7a2a', 1.6))   # molten bath / metal
    material('melt', '#f0a040', 0.0, 0.35, emit=('#ffa040', 2.4))
    material('slag', '#7a4a2e', 0.0, 0.7)
    material('matte', '#5a4030', 0.2, 0.6)
    material('ftank', '#e3e3de', 0.1, 0.5)           # white tank paint
    material('acidtank', '#d0b88a', 0.1, 0.55)
    material('liquor', '#c39a5a', 0.0, 0.18, alpha=0.7)
    material('pulp', '#e9e2cc', 0.0, 0.8)
    material('paper', '#f2efe6', 0.0, 0.6)
    material('felt', '#3e4650', 0.0, 0.9)
    material('roll', '#a3aab2', 0.85, 0.25)
    material('urea', '#f1efe8', 0.0, 0.85)
    material('npk', '#8e8a70', 0.0, 0.9)
    material('catalyst', '#6d6152', 0.0, 0.9)
    material('tube', '#9a5a44', 0.4, 0.5)            # reformer tubes
    material('electrolyte', '#5f9aa6', 0.1, 0.15, alpha=0.75)
    material('fibre', '#f6f5ef', 0.0, 0.7)
    material('grating', '#868e96', 0.5, 0.6)
    material('teal', '#3d746d', 0.25, 0.45)
    material('orange', '#c9783a', 0.2, 0.5)
    material('frp', '#8fa2ab', 0.1, 0.55)
    material('rubber', '#202226', 0.0, 0.8)
    material('panel', '#d3d6d0', 0.15, 0.5)
    material('chips', '#b08a5a', 0.0, 0.95)


def pad(x0, y0, x1, y1, mat='paving'):
    """Ground: one pad under the plant (unit 'site', not clickable)."""
    with ctx(unit='site', asset=None):
        emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, -0.3), (x1 - x0, y1 - y0, 0.3), 0), mat)


def road(p0, p1, w=6.0):
    with ctx(unit='site', asset=None):
        cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
        emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.05), 0), 'asphalt')


def slab(x0, y0, x1, y1, h=0.25, mat='concrete'):
    box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, h), mat, bevel=0.04)


def tank(x, y, r, h, mat='ftank', roof='cone', cut=None, fill=None, heat=None, legs=0.0, cone=0.0, seg=40, stair=True):
    """Vertical tank: shell (cover halves when cut is a list of directions), roof ('cone', 'dome', 'flat'), wind
    girder, ladder; legs > 0 lifts it on legs with a bottom cone of height cone. fill: (mat, level) inside."""
    z0 = legs
    prof = [(r, z0), (r, z0 + h)]
    if cone > 0:
        prof = [(0.25, z0 - cone), (r, z0)] + prof[1:]
    if cut:
        lin = [(r - 0.08, z0), (r - 0.08, z0 + h)]
        quarters((x, y, 0), prof, mat, seg=seg, dirs=cut, lining=(lin, 'concrete2', heat), heat=heat)
    else:
        lathe((x, y, 0), prof, mat, seg=seg, heat=heat, cap0=cone == 0)
    top = z0 + h
    if roof == 'cone':
        lathe((x, y, top), [(r + 0.08, 0), (r + 0.08, 0.15), (0.3, 0.15 + r * 0.18), (0, 0.2 + r * 0.18)], mat, seg=seg)
    elif roof == 'dome':
        lathe((x, y, top), [(r + 0.06, 0)] + [(r * math.cos(t), r * 0.35 * math.sin(t)) for t in (k * math.pi / 12 for k in range(1, 7))], mat, seg=seg)
    else:
        lathe((x, y, top), [(r + 0.1, 0), (r + 0.1, 0.2), (0, 0.2)], mat, seg=seg)
    lathe((x, y, top - 0.2), [(r + 0.02, 0), (r + 0.25, 0), (r + 0.25, 0.1), (r + 0.02, 0.1)], 'struct', seg=seg)
    if r > 1.5:
        lathe((x, y, top + 0.15), [(r - 0.05, 0), (r - 0.05, 1.0)], 'yellow', seg=seg, a0=-0.6, a1=0.6)
    if stair and h > 3:
        box((x + r + 0.25, y, z0), (0.08, 0.5, h), 'struct', bevel=0)
    if legs > 0:
        for k in range(4):
            t = k * math.pi / 2 + math.pi / 4
            box((x + math.cos(t) * r * 0.85, y + math.sin(t) * r * 0.85, 0), (0.35, 0.35, z0 + 0.6), 'struct', bevel=0.02)
    if fill:
        fm, lvl = fill
        with ctx(cut='inner', heat=heat):
            lathe((x, y, z0), [(r - 0.12, 0.05), (r - 0.12, lvl), (0, lvl)], fm, seg=seg // 2 if seg > 16 else seg)


def vessel(x, y, z, r, h, mat='clad', ax=(0, 0, 1), heads=0.5, seg=28, **kw):
    """Pressure vessel: straight shell h with 2:1 heads on both ends, along ax from (x, y, z)."""
    d = r * heads
    k = 6
    prof = [(r * math.sin(t), d * (1 - math.cos(t))) for t in (i / k * math.pi / 2 for i in range(k + 1))]
    prof += [(r * math.cos(t), d + h + d * math.sin(t)) for t in (i / k * math.pi / 2 for i in range(k + 1))]
    prof[0] = (0.0, 0.0)
    prof[-1] = (0.0, prof[-1][1])
    lathe((x, y, z), prof, mat, ax=ax, seg=seg, **kw)
    return 2 * d + h


def column(x, y, r, h, mat='clad', z0=0.0, platforms=3, heat=None, skirt=2.0, cut=None, trays=0):
    """Tower on a skirt: shell, platforms with handrails, ladder, top davit. cut: cover halves with trays inside."""
    with ctx(heat=heat):
        lathe((x, y, z0), [(r, 0), (r, skirt)], 'struct', seg=28)
        prof = [(r, skirt), (r, skirt + h), (r * 0.6, skirt + h + r * 0.4), (0.0, skirt + h + r * 0.5)]
        if cut:
            quarters((x, y, z0), prof, mat, seg=32, dirs=cut, lining=([(r - 0.06, skirt), (r - 0.06, skirt + h)], 'steel', heat))
        else:
            lathe((x, y, z0), prof, mat, seg=32)
        for k in range(platforms):
            z = z0 + skirt + (k + 1) * h / (platforms + 1)
            lathe((x, y, z), [(r + 0.05, 0), (r + 1.1, 0), (r + 1.1, 0.1), (r + 0.05, 0.1)], 'grating', seg=28, a0=-1.8, a1=1.2)
            lathe((x, y, z + 0.1), [(r + 1.1, 0), (r + 1.1, 1.0)], 'yellow', seg=28, a0=-1.8, a1=1.2)
        box((x + r * math.cos(-2.2) + 0.2, y + r * math.sin(-2.2) - 0.2, z0), (0.5, 0.12, skirt + h), 'struct', bevel=0)
        cyl((x, y, z0 + skirt + h + r * 0.5), (x, y, z0 + skirt + h + r * 0.5 + 1.0), 0.15, 'steel', seg=8)
        if trays and cut:
            with ctx(cut='inner'):
                for k in range(trays):
                    z = z0 + skirt + (k + 0.7) * h / trays
                    lathe((x, y, z), [(r - 0.1, 0), (r - 0.1, 0.08), (0, 0.08)], 'steel', seg=20)


def pump(at, rot=0.0, s=1.0, mat='blue'):
    """End-suction process pump on its base with the motor."""
    with xf(at, rot, s):
        box((0.4, 0, 0), (2.2, 0.8, 0.25), 'dark', bevel=0.03)
        lathe((-0.35, 0, 0.62), [(0.0, -0.18), (0.36, -0.12), (0.4, 0.0), (0.36, 0.12), (0.0, 0.16)], 'steel', ax=(0, 1, 0), seg=16)
        cyl((-0.35, 0, 0.62), (-0.35, 0, 1.2), 0.12, 'steel', seg=10)
        cyl((-0.75, 0, 0.62), (-0.35, 0, 0.62), 0.13, 'steel', seg=10)
        motor((0.15, 0, 0.62), (1, 0, 0), 1.1, 0.33, mat)


def structure(x0, y0, x1, y1, h, floors=(), mat='struct', bay=6.0, brace=True, grate=True):
    """Open steel frame: columns on a grid, beams at each floor, grating floors, X bracing on the two long faces."""
    nx = max(1, int(round((x1 - x0) / bay)))
    ny = max(1, int(round((y1 - y0) / bay)))
    xs = [x0 + i * (x1 - x0) / nx for i in range(nx + 1)]
    ys = [y0 + j * (y1 - y0) / ny for j in range(ny + 1)]
    for xx in xs:
        for yy in ys:
            box((xx, yy, 0), (0.9, 0.9, 0.5), 'concrete', bevel=0.03)
            box((xx, yy, 0.5), (0.45, 0.45, h - 0.5), mat, bevel=0.02)
    for z in list(floors) + [h]:
        for yy in ys:
            beam((x0, yy, z), (x1, yy, z), 0.35, mat)
        for xx in xs:
            beam((xx, y0, z), (xx, y1, z), 0.35, mat)
        if grate and z < h:
            box(((x0 + x1) / 2, (y0 + y1) / 2, z + 0.15), (x1 - x0, y1 - y0, 0.08), 'grating', bevel=0)
            for yy in (y0, y1):
                beam((x0, yy, z + 1.1), (x1, yy, z + 1.1), 0.06, 'yellow')
    if brace:
        lv = [0.5] + list(floors) + [h]
        for yy in (y0, y1):
            for i in range(nx):
                if i % 2:
                    continue
                for za, zb in zip(lv, lv[1:]):
                    beam((xs[i], yy, za), (xs[i + 1], yy, zb), 0.18, mat)
                    beam((xs[i + 1], yy, za), (xs[i], yy, zb), 0.18, mat)


def stair_tower(x, y, h, w=3.0):
    with ctx():
        for dx in (-w / 2, w / 2):
            for dy in (-w / 2, w / 2):
                box((x + dx, y + dy, 0), (0.25, 0.25, h), 'struct', bevel=0)
        z = 0.0
        k = 0
        while z < h - 0.5:
            box((x, y, z + 3.0), (w, w, 0.1), 'grating', bevel=0)
            s = -1 if k % 2 else 1
            beam((x - w / 2 + 0.4, y + s * w * 0.25, z), (x + w / 2 - 0.4, y + s * w * 0.25, z + 3.0), 0.5, 'grating')
            z += 3.0
            k += 1


def drum(p0, p1, r, mat='shell', tyres=2, heat=None, spin=None, name=None, gear=True, rate=0.3, piers=True, cut_inside=None):
    """Rotary drum (kiln, dryer, granulator) between p0 and p1 (along x), riding rings on rollers, girth gear and
    drive; spin turns the shell and tyres. cut_inside: (mat, heat) bed shown in cutaway (shell halves as covers)."""
    p0, p1 = V(p0), V(p1)
    L = (p1 - p0).length
    ax = (p1 - p0).normalized()
    o = (p0 + p1) / 2
    sp = dict(spin=f'x:{rate}', origin=tuple(o), name=name) if spin else {}
    with ctx(heat=heat):
        if cut_inside:       # shell halves stay still (they open towards the camera); the lifters inside turn
            quarters(tuple(p0), [(r, 0), (r, L)], mat, ax=tuple(ax), seg=36, dirs=[(0, -1, 0), (0, 1, 0)], lining=([(r - 0.15, 0), (r - 0.15, L)], 'refractory', heat))
            with ctx(cut='inner', **sp):
                for k in range(8):
                    t = k * math.pi / 4
                    off = V((0, math.cos(t), math.sin(t))) * (r - 0.45)
                    beam(tuple(p0 + ax * 0.4 + off), tuple(p1 - ax * 0.4 + off), 0.3, 'steel')
        with ctx(**sp):
            if not cut_inside:
                lathe(tuple(p0), [(r * 0.55, -0.4), (r, 0), (r, L), (r * 0.55, L + 0.4)], mat, ax=tuple(ax), seg=36, cap0=True, cap1=True)
            for k in range(tyres):
                t = (k + 0.5) / tyres
                c = p0 + ax * (L * t)
                lathe(tuple(c - ax * 0.4), [(r + 0.25, 0), (r + 0.25, 0.8)], 'tyre', ax=tuple(ax), seg=36, cap0=True, cap1=True)
            if gear:
                c = p0 + ax * (L * 0.62)
                lathe(tuple(c - ax * 0.3), [(r + 0.4, 0), (r + 0.4, 0.6)], 'tyre', ax=tuple(ax), seg=48, cap0=True, cap1=True)
        if cut_inside:
            bm, bh = cut_inside
            with ctx(cut='inner', heat=bh):
                emit(g_bed(p0.x + 0.2, p1.x - 0.2, p0.y, (p0.z + p1.z) / 2, r - 0.2, -r * 0.45), bm)
        for k in range(tyres):
            t = (k + 0.5) / tyres
            c = p0 + ax * (L * t)
            if piers:
                box((c.x, c.y, 0), (1.6, r * 2.2 + 1.4, max(0.5, c.z - r - 0.6)), 'concrete', bevel=0.06)
            for s_ in (-1, 1):
                cyl((c.x - 0.5, c.y + s_ * r * 0.72, c.z - r * 0.75), (c.x + 0.5, c.y + s_ * r * 0.72, c.z - r * 0.75), 0.35, 'steel', seg=14)
        if gear:
            c = p0 + ax * (L * 0.62)
            box((c.x, c.y - r - 1.8, 0), (2.2, 2.6, max(0.6, c.z - r)), 'concrete', bevel=0.05)
            box((c.x, c.y - r - 1.4, max(0.6, c.z - r)), (1.2, 1.2, 1.0), 'green', bevel=0.05)
            motor((c.x, c.y - r - 2.3, max(0.6, c.z - r) + 0.5), (0, -1, 0), 1.6, 0.5, 'blue')


def hx(x, y, z, ln, r, ax=(1, 0, 0), mat='clad', saddles=True, heat=None):
    """Shell and tube exchanger on saddles, channel head at the start, nozzles on top."""
    a = V(ax).normalized()
    p = V((x, y, z))
    with ctx(heat=heat):
        lathe(tuple(p), [(r * 0.4, -0.1), (r, 0), (r, ln), (r * 0.6, ln + r * 0.4), (0, ln + r * 0.5)], mat, ax=tuple(a), seg=24, cap0=True)
        lathe(tuple(p - a * r * 0.9), [(0, -0.1), (r * 1.05, 0), (r * 1.05, r * 0.9), (r * 1.15, r * 0.9), (r * 1.15, r * 1.0)], 'steel', ax=tuple(a), seg=24)
        for t in (0.2, 0.8):
            q = p + a * ln * t
            cyl(tuple(q + V((0, 0, r * 0.8))), tuple(q + V((0, 0, r + 0.5))), r * 0.25, 'steel', seg=10)
            if saddles:
                box((q.x, q.y, 0), (0.5, r * 1.6, max(0.2, q.z - r * 0.6)), 'concrete', bevel=0.03)


def cabinet(at, s=(1.2, 0.8, 2.2), mat='panel', rot=0.0):
    with xf(at, rot):
        box((0, 0, 0), s, mat, bevel=0.04)
        box((0, -s[1] / 2 - 0.02, s[2] * 0.55), (s[0] * 0.8, 0.04, s[2] * 0.35), 'dark', bevel=0)


def switchyard(x0, y0, x1, y1, bays=3):
    """Outdoor switchyard: gravel, gantries, breakers, isolators and the line entry."""
    emit(g_box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, 0.08), 0), 'gravel')
    W = y1 - y0
    for k in range(bays):
        y = y0 + (k + 0.5) * W / bays
        for x in (x0 + 2, x1 - 2):
            for dy in (-1.6, 1.6):
                box((x, y + dy, 0), (0.3, 0.3, 10), 'steel', bevel=0)
            beam((x, y - 1.8, 9.8), (x, y + 1.8, 9.8), 0.35, 'steel')
        for i, x in enumerate((x0 + 6, x0 + 9.5, x0 + 13)):
            if x > x1 - 3:
                continue
            for dy in (-1.0, 0.0, 1.0):
                box((x, y + dy, 0), (0.4, 0.4, 2.2), 'steel', bevel=0)
                lathe((x, y + dy, 2.2), [(0.12, 0)] + [(0.2 if j % 2 else 0.13, 0.1 + j * 0.12) for j in range(12)] + [(0.08, 1.6)], 'porcelain', seg=8)
        pipe([(x0 + 2, y - 1, 9.6), (x0 + 6, y - 1, 3.8), (x1 - 2, y - 1, 3.8), (x1 - 2, y - 1, 9.6)], 0.06, 'alu', seg=6, bend=0.6)
        pipe([(x0 + 2, y + 1, 9.6), (x0 + 6, y + 1, 3.8), (x1 - 2, y + 1, 3.8), (x1 - 2, y + 1, 9.6)], 0.06, 'alu', seg=6, bend=0.6)


def rack(p0, p1, w=4.0, h=6.0, tiers=1, step=6.0, lines=()):
    """Pipe rack along a straight run: portal bents every step, longitudinal beams; lines: [(dy, r, mat, flow)]."""
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    L = d.length
    t = d.normalized()
    side = V((-t.y, t.x, 0))
    n = max(1, int(L / step))
    for i in range(n + 1):
        q = p0 + d * (i / n)
        for s_ in (-1, 1):
            o = q + side * (w / 2) * s_
            box((o.x, o.y, 0), (0.4, 0.4, h + (tiers - 1) * 2.0), 'struct', bevel=0.02)
        for k in range(tiers):
            beam(tuple(q - side * (w / 2) + V((0, 0, h + k * 2.0))), tuple(q + side * (w / 2) + V((0, 0, h + k * 2.0))), 0.35, 'struct')
    for k in range(tiers):
        for s_ in (-1, 1):
            beam(tuple(p0 + side * (w / 2) * s_ + V((0, 0, h + k * 2.0))), tuple(p1 + side * (w / 2) * s_ + V((0, 0, h + k * 2.0))), 0.3, 'struct')
    for (dy, r, m, fl) in lines:
        tier = 0
        if isinstance(dy, tuple):
            dy, tier = dy
        z = h + tier * 2.0 + 0.18 + r
        pipe([tuple(p0 + side * dy + V((0, 0, z))), tuple(p1 + side * dy + V((0, 0, z)))], r, m, seg=10, flow=fl)


# ---------------------------------------------------------------- export and previews
def run(build, views, default_out):
    import os
    import sys
    import bpy
    from lib import build_objects
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else default_out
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
        render.VIEWS = views
        setup = render._setup

        def small(samples):
            setup(samples)
            sc = bpy.context.scene
            sc.render.resolution_x, sc.render.resolution_y = 640, 400
            sc.cycles.max_bounces = 4
        render._setup = small
        render.previews(objs, renders, args)
