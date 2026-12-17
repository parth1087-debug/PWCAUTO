"""Shared parts for the process-plant twins made in one go (sugar, dairy, bottling, glass), on top of lib.py.

Materials, jacketed and plain vessels in four quarter covers (so the quarters facing the camera open in cutaway),
storage tanks, columns, pumps, motors, platforms, stairs, halls with cover walls and roof, conveyors, cyclones,
stacks, cooling tower cells, transformers, switchyard bays, trucks and trees, and run(): build, export, pack, render.
"""
import math
import os
import sys

import bpy  # noqa: F401
import bmesh
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402,F401
                 g_box, g_prism, g_frustum_rect, g_icosphere, g_poly, g_lathe, g_cyl, build_objects, _bm_geom)

TAU = 2 * math.pi


def base_mats():
    material('white', '#e9eae6', 0.05, 0.5)
    material('casing', '#d6d3cb', 0.1, 0.6)
    material('ss', '#bcc2c8', 0.85, 0.26)            # polished stainless
    material('ss_dull', '#9ea5ad', 0.75, 0.42)
    material('clad', '#c5cacf', 0.6, 0.4)            # aluminium insulation cladding
    material('steel', '#8e969f', 0.55, 0.45)
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('grating', '#868e96', 0.5, 0.6)
    material('dark', '#353b43', 0.3, 0.6)
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors and pumps
    material('teal', '#3d746d', 0.25, 0.45)
    material('green', '#4f7a55', 0.25, 0.5)
    material('yellow', '#d4a22a', 0.2, 0.5)          # handrails, crane, handwheels
    material('red', '#a9473d', 0.1, 0.6)
    material('orange', '#c9702e', 0.15, 0.55)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('paving2', '#bcb8ae', 0.0, 0.95)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('wall', '#dde1e4', 0.2, 0.55)
    material('wall2', '#c9ced3', 0.25, 0.5)
    material('roof', '#909ca8', 0.5, 0.45)
    material('glass', '#33475c', 0.4, 0.12)
    material('frp', '#8fa2ab', 0.1, 0.55)
    material('fill', '#c8cdc4', 0.0, 0.8)
    material('water', '#4d7f98', 0.1, 0.08)
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('panel', '#d3d6d0', 0.15, 0.5)
    material('rubber', '#202226', 0.0, 0.8)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('redband', '#b4493f', 0.1, 0.6)
    material('pipe_w', '#5f8b73', 0.2, 0.5)          # water lines
    material('pipe_s', '#b9b2a6', 0.45, 0.45)        # insulated steam lines (cladding)
    material('pipe_p', '#9a7b4f', 0.25, 0.5)         # process lines
    material('belt', '#2b2d31', 0.0, 0.85)


# ---------------------------------------------------------------- geometry helpers
def g_obox(c, s, R):
    """Box of size s centred on c, turned by the 3x3 matrix R."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=V(s), verts=bm.verts)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(V(c)) @ R.to_4x4(), verts=bm.verts)
    return _bm_geom(bm)


def obox(c, s, mat, rz=0.0, rx=0.0, ry=0.0, **kw):
    R = Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')
    emit(g_obox(c, s, R), mat, **kw)


def g_wedge(o, prof, a0, a1, seg):
    """Closed solid of revolution between angles a0..a1 (a sector of liquid). prof: [(r, h)] from the axis."""
    bm = bmesh.new()
    n = max(2, int(round(seg * (a1 - a0) / TAU))) + 1
    ox, oy, oz = o
    bot = bm.verts.new(V((ox, oy, oz + prof[0][1])))
    top = bm.verts.new(V((ox, oy, oz + prof[-1][1])))
    rings = []
    for (r, h) in prof[1:]:
        rings.append([bm.verts.new(V((ox + r * math.cos(a0 + (a1 - a0) * j / (n - 1)), oy + r * math.sin(a0 + (a1 - a0) * j / (n - 1)), oz + h))) for j in range(n)])
    for j in range(n - 1):
        bm.faces.new((bot, rings[0][j + 1], rings[0][j]))
        for i in range(len(rings) - 1):
            bm.faces.new((rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]))
        bm.faces.new((top, rings[-1][j], rings[-1][j + 1]))
    for j in (0, n - 1):
        bm.faces.new([bot] + [rg[j] for rg in rings] + [top])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _bm_geom(bm)


def g_band(o, a, r0, r1, z0, z1):
    c, s = math.cos(a), math.sin(a)
    x, y, z = o
    return [V((x + r0 * c, y + r0 * s, z + z0)), V((x + r1 * c, y + r1 * s, z + z0)),
            V((x + r1 * c, y + r1 * s, z + z1)), V((x + r0 * c, y + r0 * s, z + z1))], [(0, 1, 2, 3)], None


def head_prof(r, d, h, k=8, cone=None):
    """Vessel outline [(r, z)] from the bottom centre: 2:1 dished (or conical, cone=depth) bottom, shell h, dished top."""
    if cone:
        out = [(0.0, 0.0), (r * 0.12, 0.0), (r, cone)]
        d0 = cone
    else:
        out = [(r * math.sin(t), d * (1 - math.cos(t))) for t in (i / k * math.pi / 2 for i in range(k + 1))]
        d0 = d
    out += [(r * math.cos(t), d0 + h + d * math.sin(t)) for t in (i / k * math.pi / 2 for i in range(k + 1))]
    out[0] = (0.0, 0.0)
    out[-1] = (0.0, out[-1][1])
    return out, d0


def quarters(phase=math.pi / 4):
    for q in range(4):
        a0 = phase + q * math.pi / 2
        mid = a0 + math.pi / 4
        yield q, a0, a0 + math.pi / 2, (math.cos(mid), math.sin(mid), 0)


def vessel(asset, at, r, h, d=None, cone=None, shell='ss', jacket=None, jgap=0.12, jfrac=0.8, jfluid=None, liquid=None,
           fill=0.6, heat=None, jheat=None, seg=40, nozzles=True, legs=None, skirt=None, wall=0.04):
    """Vertical vessel in four quarter covers: shell (and jacket), cut section and the liquid sector inside."""
    x, y, z0 = at
    d = d if d is not None else r * 0.5
    o = (x, y, z0)
    prof, d0 = head_prof(r, d, h, cone=cone)
    ri = r - wall
    top = d0 + h + d
    zj = d0 + h * jfrac
    zf = d0 + h * fill
    if cone:
        lprof = [(0.0, wall), (ri * 0.1, wall), (ri, cone + wall * 0.5), (ri, zf)]
    else:
        lprof = [(0.0, wall)] + [(ri * math.sin(t), d * (1 - math.cos(t)) + wall * math.cos(t)) for t in (i / 8 * math.pi / 2 for i in range(1, 9))] + [(ri, zf)]
    for q, a0, a1, n in quarters():
        with ctx(asset=asset, cut='cover', panel=new_panel(), n=n):
            lathe(o, prof, shell, seg=seg, a0=a0, a1=a1, heat=heat if not jacket else None)
            if jacket:
                jp = [(r + jgap, d0 * 0.6), (r + jgap, zj), (r + 0.02, zj + jgap)]
                lathe(o, [(r * 0.7, d0 * 0.2)] + jp, jacket, seg=seg, a0=a0, a1=a1, heat=jheat)
            for a in (a0, a1):
                emit(g_band(o, a, ri, r, d0, d0 + h), shell)
                if jacket and jfluid:
                    emit(g_band(o, a, r, r + jgap, d0 * 0.6, zj), jfluid, heat=jheat)
            if liquid:
                emit(g_wedge(o, lprof, a0, a1, seg), liquid, heat=heat)
            if nozzles:
                mid = a0 + math.pi / 4
                px, py = x + math.cos(mid) * r * 0.55, y + math.sin(mid) * r * 0.55
                zz = z0 + d0 + h + d * math.sqrt(max(0.0, 1 - 0.3)) - 0.05
                cyl((px, py, zz), (px, py, zz + 0.35), max(0.06, r * 0.07), 'ss_dull', seg=12)
                cyl((px, py, zz + 0.35), (px, py, zz + 0.41), max(0.06, r * 0.07) + 0.05, 'ss_dull', seg=12)
    with ctx(asset=asset):
        if legs:
            for k in range(4):
                t = k * math.pi / 2 + math.pi / 4
                lx, ly = x + math.cos(t) * r * 0.85, y + math.sin(t) * r * 0.85
                cyl((lx, ly, z0 - legs), (lx, ly, z0 + d0 + 0.3), max(0.06, r * 0.07), shell, seg=10)
                cyl((lx, ly, z0 - legs), (lx, ly, z0 - legs + 0.05), max(0.06, r * 0.07) + 0.08, shell, seg=10)
        if skirt:
            lathe((x, y, z0 - skirt), [(r * 0.9, 0), (r * 0.9, skirt + d0 * 0.5)], 'concrete2', seg=seg)
    return dict(o=o, r=r, ri=ri, d=d, d0=d0, h=h, top=z0 + top, zf=z0 + zf, z0=z0)


def agitator(asset, g, rate=1.5, kind='pbt', mat='ss'):
    """Top drive and shaft with impellers (inner, spinning about the vessel axis)."""
    x, y, z0 = g['o']
    ri, d0, h, zt = g['ri'], g['d0'], g['h'], g['top']
    with ctx(asset=asset):
        cyl((x, y, zt - 0.05), (x, y, zt + 0.2), 0.28, 'steel', seg=18)
        box((x, y, zt + 0.2), (0.6, 0.5, 0.45), 'blue', bevel=0.06)
        lathe((x, y, zt + 0.65), [(0.2, 0), (0.23, 0.04), (0.23, 0.55), (0.18, 0.62), (0.05, 0.68)], 'blue', seg=18, cap1=True)
    zb = z0 + d0 * 0.6 + 0.1
    with ctx(asset=asset, cut='inner', spin='y:%.2f' % rate, origin=(x, y, (zt + zb) / 2), name=f'{asset}.agitator.{round(x, 1)}'):
        cyl((x, y, zb), (x, y, zt), 0.06, mat, seg=10)
        levels = (zb + 0.2, z0 + d0 + h * 0.5) if h > 2.5 else (zb + 0.2,)
        for zm in levels:
            cyl((x, y, zm - 0.08), (x, y, zm + 0.08), 0.11, mat, seg=12)
            for k in range(4 if kind == 'pbt' else 3):
                t = k * TAU / (4 if kind == 'pbt' else 3)
                obox((x + math.cos(t) * ri * 0.3, y + math.sin(t) * ri * 0.3, zm), (ri * 0.42, 0.04, min(0.3, ri * 0.25)), mat, rz=t, rx=math.radians(40))


def motor(p0, ax, ln, r, mat='blue'):
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=18, cap0=True, cap1=True)
    for k in range(6):
        t = 0.16 + k * 0.11
        lathe(p0, [(r * 1.07, ln * t), (r * 1.07, ln * t + ln * 0.03)], mat, ax=a, seg=18)
    cyl(p0 - a * 0.2 * ln, p0, r * 0.2, 'steel', seg=10)


def pump(at, rot=0.0, s=1.0, mat='blue'):
    """End-suction pump and motor on a base frame, discharge up."""
    with xf(at, rot, s):
        box((0.5, 0, 0), (2.0, 0.7, 0.18), 'dark', bevel=0.03)
        lathe((-0.15, 0, 0.42), [(0.15, -0.2), (0.28, -0.16), (0.3, 0.04), (0.25, 0.2)], 'steel', ax=(0, 1, 0), seg=14, cap0=True, cap1=True)
        cyl((-0.15, -0.35, 0.42), (-0.15, -0.7, 0.42), 0.1, 'steel', seg=10)
        cyl((-0.15, 0, 0.68), (-0.15, 0, 1.0), 0.08, 'steel', seg=10)
        cyl((0.15, 0, 0.42), (0.4, 0, 0.42), 0.09, 'steel', seg=10)
        motor((0.45, 0, 0.42), (1, 0, 0), 0.9, 0.25, mat)


def valve(p, r=0.12):
    x, y, z = p
    box((x, y, z - r), (r * 2.2, r * 2.2, r * 2), 'steel', bevel=0.02)
    cyl((x, y, z + r), (x, y, z + r + 0.25), 0.03, 'steel', seg=6)
    lathe((x, y, z + r + 0.25), [(0.12, 0), (0.15, 0.02), (0.12, 0.04)], 'yellow', seg=12)


def hvessel(at, ln, r, mat='ss', heat=None, saddle=True, axis='x', floor=0.0, seg=28, **kw):
    x, y, z = at
    ax = (1, 0, 0) if axis == 'x' else (0, 1, 0)
    prof = [(0.0, -r * 0.42), (r * 0.6, -r * 0.34), (r * 0.9, -r * 0.16), (r, 0), (r, ln), (r * 0.9, ln + r * 0.16), (r * 0.6, ln + r * 0.34), (0.0, ln + r * 0.42)]
    o = (x - ln / 2, y, z) if axis == 'x' else (x, y - ln / 2, z)
    lathe(o, prof, mat, ax=ax, seg=seg, heat=heat, **kw)
    if saddle:
        for sx in (-ln / 3, ln / 3):
            c = (x + sx, y, floor) if axis == 'x' else (x, y + sx, floor)
            hh = z - r * 0.55 - floor
            box(c, (0.3, r * 1.4, hh) if axis == 'x' else (r * 1.4, 0.3, hh), 'dark', bevel=0.03)


def tank(at, r, h, mat='white', roof='cone', heat=None, liquid=None, fill=0.6, seg=48, stair=True, bands=4, cut=True):
    """Flat-bottom storage tank on a ring wall with a cone roof, wind girders, a spiral stair and a level gauge.
    With cut, the shell is four quarter covers and the liquid shows inside in cutaway."""
    x, y, z0 = at
    rr = r * 0.12 if roof == 'cone' else r * 0.05
    prof = [(r, 0), (r, h), (rr, h + rr * 0 + r * (0.14 if roof == 'cone' else 0.05)), (0.0, h + r * (0.16 if roof == 'cone' else 0.06))]
    lathe((x, y, z0 - 0.4), [(r + 0.4, 0), (r + 0.4, 0.4), (r, 0.4)], 'concrete', seg=seg)
    if cut:
        for q, a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((x, y, z0), prof, mat, seg=seg, a0=a0, a1=a1, heat=heat if not liquid else None)
                for a in (a0, a1):
                    emit(g_band((x, y, z0), a, r - 0.06, r, 0, h), mat)
                if liquid:
                    emit(g_wedge((x, y, z0), [(0.0, 0.05), (r - 0.07, 0.05), (r - 0.07, h * fill)], a0, a1, seg), liquid, heat=heat)
    else:
        lathe((x, y, z0), prof, mat, seg=seg, heat=heat)
    for k in range(bands):
        lathe((x, y, z0 + h * (k + 1) / (bands + 1)), [(r + 0.03, 0), (r + 0.03, 0.08)], 'steel', seg=seg)
    lathe((x, y, z0 + h), [(r - 0.05, 0), (r + 0.05, 0), (r + 0.05, 0.9)], 'yellow', seg=seg, a0=-0.6, a1=0.6)
    if stair:
        nst = max(6, int(h / 0.9))
        for k in range(nst):
            t = -math.pi / 2 - 0.9 * k / nst
            box((x + math.cos(t) * (r + 0.5), y + math.sin(t) * (r + 0.5), z0 + (k + 1) * h / nst - 0.05), (0.9, 0.35, 0.05), 'grating', bevel=0, rotz=t + math.pi / 2)
    box((x, y - r - 0.12, z0 + 0.6), (0.35, 0.2, h * 0.7), 'steel', bevel=0.02)
    cyl((x + r * 0.4, y, z0 + h + r * 0.1), (x + r * 0.4, y, z0 + h + r * 0.1 + 0.8), 0.1, 'steel', seg=8)


def column(at, r, h, mat='clad', heat=None, skirt=2.5, decks=(), trays=0, tray_mat='steel', ladder=True, seg=28, cut=True, liquid=None):
    """Tall column on a skirt: dished heads, ring decks, caged ladder; trays inside in cutaway."""
    x, y, z0 = at
    d = r * 0.5
    prof, _ = head_prof(r, d, h)
    lathe((x, y, z0), [(r * 0.98, 0), (r * 0.98, skirt)], 'concrete2', seg=seg)
    o = (x, y, z0 + skirt)
    if cut:
        for q, a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe(o, prof, mat, seg=seg, a0=a0, a1=a1, heat=heat)
                for a in (a0, a1):
                    emit(g_band(o, a, r - 0.05, r, d, d + h), mat)
        with ctx(cut='inner'):
            for k in range(trays):
                zz = z0 + skirt + d + (k + 0.5) * h / trays
                side = 1 if k % 2 else -1
                lathe((x, y, zz), [(0.0, 0), (r - 0.06, 0)], tray_mat, seg=seg, a0=0, a1=TAU)
                box((x + side * (r - 0.06) * 0.75, y, zz), (0.05, r * 1.2, h / trays * 0.6), tray_mat, bevel=0)
            if liquid:
                emit(g_lathe(o, [(0.0, d * 0.3), (r - 0.06, d * 0.8), (r - 0.06, d + 0.4), (0.0, d + 0.4)], seg=seg, cap1=True), liquid, heat=heat)
    else:
        lathe(o, prof, mat, seg=seg, heat=heat)
    for zz in decks:
        lathe((x, y, z0 + zz), [(r + 0.05, 0), (r + 1.1, 0), (r + 1.1, 0.1), (r + 0.05, 0.1)], 'grating', seg=seg, a0=-math.pi * 0.9, a1=math.pi * 0.1)
        lathe((x, y, z0 + zz + 0.1), [(r + 1.1, 0), (r + 1.1, 1.0)], 'yellow', seg=seg, a0=-math.pi * 0.9, a1=math.pi * 0.1)
    if ladder:
        t = -math.pi * 0.4
        lx, ly = x + math.cos(t) * (r + 0.35), y + math.sin(t) * (r + 0.35)
        box((lx, ly, z0 + 0.5), (0.5, 0.08, skirt + h + d - 0.5), 'steel', bevel=0, rotz=t + math.pi / 2)
    return z0 + skirt + h + 2 * d


def platform(x0, y0, x1, y1, z, rails=None, cover=False, mat='grating'):
    """Grating deck with edge beams; rails on the listed edges."""
    with ctx(**(dict(cut='cover', panel=new_panel(), n=(0, 0, 1)) if cover else {})):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.06), (x1 - x0, y1 - y0, 0.06), mat, bevel=0)
    for yy in (y0, y1):
        box(((x0 + x1) / 2, yy, z - 0.35), (x1 - x0, 0.2, 0.3), 'struct', bevel=0)
    for xx in (x0, x1):
        box((xx, (y0 + y1) / 2, z - 0.35), (0.2, y1 - y0, 0.3), 'struct', bevel=0)
    for (p0, p1) in (rails or []):
        handrail(p0, p1, z)


def legs(x0, y0, x1, y1, z, step=4.0, w=0.3):
    nx, ny = max(1, int(round((x1 - x0) / step))), max(1, int(round((y1 - y0) / step)))
    for i in range(nx + 1):
        for j in (0, ny):
            box((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0), (w, w, z - 0.35), 'struct', bevel=0.02)


def handrail(p0, p1, z):
    (ax, ay), (bx, by) = p0, p1
    L = math.hypot(bx - ax, by - ay)
    n = max(1, int(L / 2.0))
    for i in range(n + 1):
        t = i / n
        px, py = ax + (bx - ax) * t, ay + (by - ay) * t
        cyl((px, py, z), (px, py, z + 1.1), 0.025, 'yellow', seg=5, caps=False)
    cyl((ax, ay, z + 1.1), (bx, by, z + 1.1), 0.03, 'yellow', seg=6)
    cyl((ax, ay, z + 0.55), (bx, by, z + 0.55), 0.025, 'yellow', seg=5)


def stair(x, y0, y1, z0, z1, w=1.0):
    """Straight flight along +y from (x, y0, z0) to (x, y1, z1)."""
    n = max(2, int((z1 - z0) / 0.22))
    for sx in (-w / 2, w / 2):
        beam((x + sx, y0, z0), (x + sx, y1, z1), 0.12, 'struct')
        cyl((x + sx * 1.05, y0, z0 + 1.0), (x + sx * 1.05, y1, z1 + 1.0), 0.025, 'yellow', seg=5)
    for i in range(1, n):
        t = i / n
        box((x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - 0.03), (w, 0.26, 0.04), 'grating', bevel=0)


def hall(x0, y0, x1, y1, h, unit=None, ridge=1.8, open_sides=(), wall_mat='wall', base=1.2, bay=6.0, frame=True, windows=True, louvre=False):
    """Portal frame building: wall panels are cover panels with outward normals (only the ones facing the camera open),
    the roof is one cover facing up. open_sides: any of 'n', 's', 'e', 'w' left open (no cladding)."""
    kw = {'unit': unit} if unit else {}
    with ctx(asset=None, **kw):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D = x1 - x0, y1 - y0
        box((cx, cy, -0.05), (W + 0.6, D + 0.6, 0.12), 'concrete', bevel=0.02)
        sides = (('s', (cx, y0, 0), (W, 0.25), (0, -1, 0)), ('n', (cx, y1, 0), (W, 0.25), (0, 1, 0)),
                 ('w', (x0, cy, 0), (0.25, D), (-1, 0, 0)), ('e', (x1, cy, 0), (0.25, D), (1, 0, 0)))
        for (nm, c, s, n) in sides:
            if nm in open_sides:
                continue
            with ctx(cut='cover', panel=new_panel(), n=n):
                box((c[0], c[1], 0), (s[0], s[1], base), 'concrete2', bevel=0.02)
                box((c[0], c[1], base), (s[0], s[1], h - base), wall_mat, bevel=0.02)
                long = abs(n[1]) > 0.5
                L = W if long else D
                for k in range(int(L / bay) + 1):
                    p = (x0 + k * W / max(1, int(L / bay)), c[1] + n[1] * 0.16) if long else (c[0] + n[0] * 0.16, y0 + k * D / max(1, int(L / bay)))
                    box((p[0], p[1], 0), (0.35, 0.25, h) if long else (0.25, 0.35, h), 'struct', bevel=0.01)
                if windows and h > 6:
                    if long:
                        box((c[0], c[1] + n[1] * 0.15, h - 2.6), (W - 2, 0.05, 1.3), 'glass', bevel=0)
                    else:
                        box((c[0] + n[0] * 0.15, c[1], h - 2.6), (0.05, D - 2, 1.3), 'glass', bevel=0)
                if louvre and long:
                    for k in range(int(W / 4)):
                        box((x0 + 2 + k * 4, c[1] + n[1] * 0.15, h * 0.45), (2.2, 0.06, 1.4), 'wall2', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            for sgn in (-1, 1):
                p = [(x0 - 0.5, cy + sgn * (D / 2 + 0.5), h), (x1 + 0.5, cy + sgn * (D / 2 + 0.5), h), (x1 + 0.5, cy, h + ridge), (x0 - 0.5, cy, h + ridge)]
                if sgn > 0:
                    p = [p[1], p[0], p[3], p[2]]
                verts = [V(v) for v in p] + [V((v[0], v[1], v[2] + 0.12)) for v in p]
                emit((verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], None), 'roof')
                nrib = int(W / 1.2)
                for k in range(nrib):
                    xx = x0 + 0.6 + k * W / nrib
                    beam((xx, cy + sgn * (D / 2 + 0.45), h + 0.12), (xx, cy, h + ridge + 0.12), 0.05, 'roof')
            emit(([V((x0 - 0.5, y0 - 0.5, h)), V((x0 - 0.5, cy, h + ridge)), V((x0 - 0.5, y1 + 0.5, h))], [(0, 1, 2)], None), wall_mat)
            emit(([V((x1 + 0.5, y1 + 0.5, h)), V((x1 + 0.5, cy, h + ridge)), V((x1 + 0.5, y0 - 0.5, h))], [(0, 1, 2)], None), wall_mat)
            box((cx, cy, h + ridge - 0.1), (W - 3, 1.2, 0.55), 'clad', bevel=0.04)
        if frame:
            # columns go with their wall (the far row stays in cutaway as the frame); trusses go with the roof
            nb = max(1, int(W / bay))
            for yy, ny in ((y0 + 0.4, -1), (y1 - 0.4, 1)):
                with ctx(cut='cover', panel=new_panel(), n=(0, ny, 0)):
                    for k in range(nb + 1):
                        box((x0 + k * W / nb, yy, 0), (0.4, 0.4, h), 'struct', bevel=0.01)
                    box((cx, yy, h - 0.5), (W, 0.3, 0.45), 'struct', bevel=0)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                for k in range(nb + 1):
                    xx = x0 + k * W / nb
                    beam((xx, y0 + 0.3, h - 0.2), (xx, cy, h + ridge - 0.2), 0.2, 'struct')
                    beam((xx, cy, h + ridge - 0.2), (xx, y1 - 0.3, h - 0.2), 0.2, 'struct')
                    beam((xx, y0 + 0.3, h - 0.35), (xx, y1 - 0.3, h - 0.35), 0.14, 'struct')


def shed(x0, y0, x1, y1, h, mat='wall', unit=None, windows=True, roof='roof'):
    kw = {'unit': unit} if unit else {}
    with ctx(asset=None, **kw):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, 0), (x1 - x0, y1 - y0, h), mat, bevel=0.08)
        box((cx, cy, h), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.35), roof, bevel=0.05)
        if windows:
            z = 1.3
            while z < h - 1:
                box((cx, y0 - 0.03, z), (x1 - x0 - 1.6, 0.06, 1.1), 'glass', bevel=0)
                z += 3.4


def conveyor(p0, p1, w=1.2, mat='belt', frame='struct', hood=False, legs_step=4.0, flow=None, gallery=False, solid=True, **kw):
    """Belt conveyor between two points (z = belt height): stringers, idlers, belt (flow stripes), trestles.
    solid=False: only the belt carries the asset (long transfer conveyors would stretch the asset's view box)."""
    kwb = dict(kw)
    if not solid:
        kw = dict(kw, asset=None)
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    L = d.length
    hd = V((d.x, d.y, 0))
    rz = math.atan2(d.y, d.x)
    side = V((-math.sin(rz), math.cos(rz), 0))
    for s in (-1, 1):
        beam(p0 + side * s * (w / 2 + 0.1) - V((0, 0, 0.25)), p1 + side * s * (w / 2 + 0.1) - V((0, 0, 0.25)), 0.18, frame, **kw)
    emit(g_sweep_flat(p0, p1, w), mat, flow=flow, **kwb)
    n = max(1, int(L / 1.5))
    for i in range(n + 1):
        q = p0 + d * (i / n) - V((0, 0, 0.12))
        cyl(q - side * w / 2, q + side * w / 2, 0.06, 'steel', seg=6, **kw)
    if hood:
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            emit(g_lathe(p0 + V((0, 0, 0.1)), [(w * 0.62, 0), (w * 0.62, L)], ax=d, seg=12, a0=-0.1, a1=math.pi + 0.1, phase=0), 'wall2', **kw)
    if gallery:
        with ctx(cut='cover', panel=new_panel()):
            c0, c1 = p0 + V((0, 0, -0.6)), p1 + V((0, 0, -0.6))
            emit(_gallery_geom(c0, c1, w + 1.8, 2.6), 'wall', **kw)
    nl = max(1, int(hd.length / legs_step))
    for i in range(nl + 1):
        q = p0 + d * (i / nl)
        if q.z > 1.2:
            for s in (-1, 1):
                b = q + side * s * (w / 2 + 0.2)
                box((b.x, b.y, 0), (0.22, 0.22, q.z - 0.4), frame, bevel=0, **kw)
            beam(q - side * (w / 2 + 0.2) - V((0, 0, 0.4)), q + side * (w / 2 + 0.2) - V((0, 0, 0.4)), 0.16, frame, **kw)


def g_sweep_flat(p0, p1, w, t=0.04):
    """Flat strip (belt) from p0 to p1 with width w; u runs along the length for the flow stripes."""
    d = (p1 - p0)
    L = d.length
    side = V((-d.y, d.x, 0)).normalized() * (w / 2)
    up = V((0, 0, t))
    n = max(1, int(L / 2.0))
    verts, faces, uvs = [], [], []
    for i in range(n + 1):
        q = p0 + d * (i / n)
        verts += [q - side + up, q + side + up]
    for i in range(n):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2))
        u0, u1 = L * i / n / 3.0, L * (i + 1) / n / 3.0
        uvs.append([(u0, 0), (u0, 1), (u1, 1), (u1, 0)])
    return verts, faces, uvs


def _gallery_geom(c0, c1, w, h):
    d = c1 - c0
    side = V((-d.y, d.x, 0)).normalized() * (w / 2)
    up = V((0, 0, h))
    pts = [c0 - side, c0 + side, c0 + side + up, c0 - side + up, c1 - side, c1 + side, c1 + side + up, c1 - side + up]
    faces = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return pts, faces, None


def cyclone(at, r, h, mat='steel', heat=None, legs_h=None, **kw):
    x, y, z0 = at
    cone = h * 0.55
    lathe((x, y, z0), [(r * 0.18, 0), (r * 0.18, 0.3), (r, cone), (r, h), (r * 0.5, h + 0.05), (r * 0.5, h + r * 0.8), (0.0, h + r * 0.8)], mat, seg=24, heat=heat, **kw)
    box((x + r * 0.8, y - r * 0.4, z0 + h - r * 1.1), (r * 1.2, r * 0.7, r * 1.0), mat, bevel=0.03, heat=heat, **kw)
    if legs_h:
        for k in range(4):
            t = k * math.pi / 2 + math.pi / 4
            box((x + math.cos(t) * r * 0.9, y + math.sin(t) * r * 0.9, 0), (0.2, 0.2, z0 + cone), 'struct', bevel=0, **kw)


def stack(at, h, r, mat='steel', heat=None, bands=True, platform_z=None):
    x, y, z0 = at
    lathe((x, y, z0), [(r * 1.25, 0), (r * 1.2, 0.8), (r * 1.02, h * 0.15), (r, h), (r * 1.06, h + 0.05), (r * 1.06, h + 0.6), (r * 0.94, h + 0.6), (r * 0.94, h - 1)], mat, seg=32, heat=heat)
    if bands:
        for zz in (h - 3.2, h - 1.6):
            lathe((x, y, z0 + zz), [(r + 0.04, 0), (r + 0.04, 0.8)], 'redband', seg=32)
    pz = platform_z or h * 0.6
    lathe((x, y, z0 + pz), [(r + 0.05, 0), (r + 1.0, 0), (r + 1.0, 0.1), (r + 0.05, 0.1)], 'grating', seg=28)
    lathe((x, y, z0 + pz + 0.1), [(r + 1.0, 0), (r + 1.0, 1.0)], 'yellow', seg=28)
    box((x - r - 0.3, y, z0), (0.2, 0.6, pz), 'steel', bevel=0)


def _fanblade(c, t, r0, r1, w):
    verts, faces = [], []
    cx, cy, cz = c
    for i, r in enumerate((r0, r1)):
        tw = 0.45 - 0.2 * i
        for s in (-1, 1):
            a = t + s * (w / 2) / max(r, 0.1) * (0.6 if i else 1.0)
            verts.append(V((cx + r * math.cos(a), cy + r * math.sin(a), cz + s * tw * w * 0.4)))
    faces = [(0, 1, 3, 2)]
    return verts, faces, None


def ct_cells(asset, cells, size=7.0, h=6.5, heat=None, spin_rate=2.0):
    """Induced-draft cooling tower cells on a basin: casing, louvres, fan deck, fan stack and turning fan."""
    xs = [c[0] for c in cells]
    ys = [c[1] for c in cells]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    with ctx(asset=asset, heat=heat):
        box((cx, cy, 0), (max(xs) - min(xs) + size + 1, max(ys) - min(ys) + size + 1, 0.9), 'concrete', bevel=0.06)
        emit(g_box((cx, cy, 0.85), (max(xs) - min(xs) + size + 0.4, max(ys) - min(ys) + size + 0.4, 0.06), 0), 'water')
        for (x, y) in cells:
            box((x, y, 0.9), (size, size, h), 'frp', bevel=0.06)
            for sgn in (-1, 1):
                for k in range(5):
                    box((x, y + sgn * (size / 2 + 0.02), 1.4 + k * 0.4), (size - 0.8, 0.08, 0.18), 'dark', bevel=0)
            box((x, y, h + 0.9), (size + 0.1, size + 0.1, 0.3), 'frp', bevel=0.04)
            lathe((x, y, h + 1.2), [(size * 0.4, 0), (size * 0.4, 0.3), (size * 0.38, 0.6), (size * 0.39, 1.8), (size * 0.42, 2.4)], 'frp', seg=28)
    for i, (x, y) in enumerate(cells):
        with ctx(asset=asset):
            box((x + size * 0.25, y, h + 1.2), (0.7, 0.5, 0.6), 'blue', bevel=0.03)
            with ctx(spin='y:%.2f' % spin_rate, origin=(x, y, h + 2.0), name=f'{asset}.fan{i}'):
                cyl((x, y, h + 1.8), (x, y, h + 2.2), 0.35, 'dark', seg=12)
                for b in range(6):
                    emit(_fanblade((x, y, h + 2.0), b * math.pi / 3, 0.35, size * 0.37, 0.5), 'steel')


def transformer(at, s=1.0, mat='xfmr', rot=0.0):
    with xf(at, rot, s):
        box((0, 0, 0), (3.2, 2.0, 0.3), 'concrete', bevel=0.04)
        box((0, 0, 0.3), (2.3, 1.4, 2.1), mat, bevel=0.06)
        for k in range(7):
            x = -1.05 + k * 0.35
            for y in (-1.0, 1.0):
                box((x, y, 0.5), (0.05, 0.5, 1.7), mat, bevel=0.0)
        cyl((-1.0, 0.45, 2.75), (0.6, 0.45, 2.75), 0.3, mat, seg=14)
        for x in (-0.6, 0.0, 0.6):
            lathe((x, -0.35, 2.4), [(0.09, 0)] + [(0.15 if k % 2 else 0.1, 0.1 + k * 0.1) for k in range(9)] + [(0.05, 1.05)], 'porcelain', seg=8)
        box((1.25, 0, 0.3), (0.3, 0.8, 1.2), 'steel', bevel=0.03)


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


def bay(at, w, d, h=9.0, bays=2):
    """Switchyard bays on gravel: lattice gantries, breakers, isolators and the line out."""
    x, y = at
    emit(g_box((x, y, 0), (w, d, 0.12), 0), 'gravel')
    for b in range(bays):
        bx = x - w / 2 + 4 + b * (w - 8) / max(1, bays - 1)
        for yy in (y - d / 2 + 1.5, y + d / 2 - 1.5):
            lattice_post((bx, yy), h)
        beam((bx, y - d / 2 + 1.5, h), (bx, y + d / 2 - 1.5, h), 0.4, 'steel')
        for o in (-2.0, 0, 2.0):
            box((bx + 1.8, y + o, 0.12), (0.5, 0.5, 2.0), 'steel', bevel=0.02)
            lathe((bx + 1.8, y + o, 2.1), [(0.15, 0)] + [(0.26 if k % 2 else 0.17, 0.12 + k * 0.14) for k in range(9)] + [(0.1, 1.5)], 'porcelain', seg=8)
    for o in (-2.0, 0, 2.0):
        pipe([(x - w / 2 + 2, y + o, h - 2), (x + w / 2 - 2, y + o, h - 2)], 0.07, 'steel', seg=6, bend=0)
    for (p0, p1) in (((x - w / 2, y - d / 2), (x + w / 2, y - d / 2)), ((x + w / 2, y - d / 2), (x + w / 2, y + d / 2)), ((x + w / 2, y + d / 2), (x - w / 2, y + d / 2)), ((x - w / 2, y + d / 2), (x - w / 2, y - d / 2))):
        box(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0), (max(0.05, abs(p1[0] - p0[0])), max(0.05, abs(p1[1] - p0[1])), 2.0), 'struct', bevel=0)


def truck(at, rot=0.0, body='white', load=None, tanker=False, cab='blue'):
    """Rigid truck: cab, chassis, body (box, open tipper with load, or tank)."""
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.6), (9.0, 2.3, 0.35), 'dark', bevel=0.04)
        box((3.8, 0, 0.95), (1.9, 2.4, 2.2), cab, bevel=0.15, segs=2)
        box((4.76, 0, 2.0), (0.06, 2.1, 0.9), 'glass', bevel=0)
        if tanker:
            lathe((-4.2, 0, 2.15), [(0.0, -0.3), (1.15, 0), (1.15, 6.8), (0.0, 7.1)], body, ax=(1, 0, 0), seg=24)
        else:
            box((-1.0, 0, 0.95), (6.0, 2.4, 0.15), 'dark', bevel=0)
            for sy in (-1, 1):
                box((-1.0, sy * 1.15, 1.1), (6.0, 0.1, 1.6 if load else 2.4), body, bevel=0.02)
            box((-4.0, 0, 1.1), (0.1, 2.4, 1.6 if load else 2.4), body, bevel=0.02)
            box((2.0, 0, 1.1), (0.1, 2.4, 1.6 if load else 2.4), body, bevel=0.02)
            if load:
                emit(g_prism([(-3.9, -1.05, 2.4), (1.9, -1.05, 2.4), (1.9, 1.05, 2.4), (-3.9, 1.05, 2.4)], 0.6), load)
            else:
                box((-1.0, 0, 3.5), (6.0, 2.4, 0.1), body, bevel=0.02)
        for dx in (-3.2, -2.0, 3.6):
            for sy in (-1, 1):
                cyl((dx, sy * 0.95, 0.5), (dx, sy * 1.2, 0.5), 0.5, 'rubber', seg=12)


def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.0 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.3 * s), 1.7 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.5 * s, y - 0.4 * s, 4.4 * s), 1.1 * s, 1, 1.1), 'foliage2' if not alt else 'foliage')


def ground(c, size, mat='paving'):
    with ctx(unit='site', asset=None):
        emit(g_box((c[0], c[1], -0.3), (size[0], size[1], 0.3), 0), mat)


def road(p0, p1, w=7.0):
    """Straight road stub on the pad (axis aligned)."""
    with ctx(unit='site', asset=None):
        cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
        emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0])), max(w, abs(p1[1] - p0[1])), 0.05), 0), 'asphalt')


def g_xprism(pts, x0, x1):
    """Prism along x of a (y, z) polygon, from x0 to x1."""
    n = len(pts)
    verts = [V((x0, y, z)) for y, z in pts] + [V((x1, y, z)) for y, z in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return verts, faces, None


def hvessel_cut(asset, at, ln, r, mat='ss', liquid=None, fill=0.5, heat=None, lheat=None, seg=32, saddle=True, floor=0.0):
    """Horizontal vessel along x in four quarter covers; the liquid (inner) shows in cutaway."""
    x, y, z = at
    prof = [(0.0, -r * 0.42), (r * 0.6, -r * 0.34), (r * 0.9, -r * 0.16), (r, 0), (r, ln), (r * 0.9, ln + r * 0.16), (r * 0.6, ln + r * 0.34), (0.0, ln + r * 0.42)]
    o = (x - ln / 2, y, z)
    for q, a0, a1, _ in quarters():
        mid = a0 + math.pi / 4
        with ctx(asset=asset, cut='cover', panel=new_panel(), n=(0, -math.cos(mid), -math.sin(mid))):
            lathe(o, prof, mat, ax=(1, 0, 0), seg=seg, a0=a0, a1=a1, heat=heat)
    if liquid:
        zl = -r + 2 * r * fill
        rr = r - 0.05
        f0 = math.asin(max(-1.0, min(1.0, zl / rr)))
        pts = []
        for i in range(13):
            ph = math.pi - f0 + (2 * math.pi + 2 * f0 - math.pi) * 0 + i / 12 * (math.pi + 2 * f0)
            pts.append((y + rr * math.cos(ph), z + rr * math.sin(ph)))
        with ctx(asset=asset, cut='inner'):
            emit(g_xprism(pts, x - ln / 2 + 0.05, x + ln / 2 - 0.05), liquid, heat=lheat or heat)
    if saddle:
        with ctx(asset=asset):
            for sx in (-ln / 3, ln / 3):
                hh = z - r * 0.55 - floor
                box((x + sx, y, floor), (0.35, r * 1.4, hh), 'dark', bevel=0.03)


# ---------------------------------------------------------------- run: build, export, pack, preview renders
def run(build, views, default_out):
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
        setup0 = render._setup

        def small(samples):
            setup0(samples)
            sc = bpy.context.scene
            sc.render.resolution_x, sc.render.resolution_y = 640, 400
            sc.render.threads_mode = 'FIXED'
            sc.render.threads = 2
        render._setup = small
        render.previews(objs, renders, args)
