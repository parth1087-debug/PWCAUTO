"""Speciality chemicals block B: the 3D twin model, built with Blender (bpy) and exported as one GLB for the web viewer.

Run with Blender 5 as a Python module (pip install bpy) or inside Blender:
    python web/scripts/blender/chemicals.py --out web/public/models/chemicals.glb [--pack] [--renders DIR]

Same block and asset ids as the old procedural twin (demos/chemicals.js): CAC dosing vessels DV-201/202 on the top
floor feed the glass-lined reactors R-201/202; the batch goes to the wash and distillation pot R-203 with column DC-201,
condenser, receiver and the vacuum skid VP-201; crystalliser CR-201 drops to the centrifuge CF-201 and the two paddle
dryers RVD-201/202. Brine, cooling water, steam, nitrogen, power and the QC lab sit in the utility yard; the solvent
tank farm is site detail.

Cutaway: each vessel is four quarter covers (outer shell, jacket, lining, the section through wall and jacket, and the
liquid), so the quarters facing the camera open and show the jacket space, the lining, the liquid at its live
temperature and the turning agitator, baffles and dip pipes. Building roofs and walls are covers too.
"""
import math
import os
import sys

import bpy  # noqa: F401  (bpy first: it makes bmesh importable)
import bmesh
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (V, box, cyl, lathe, pipe, duct, poly, emit, ctx, xf, new_panel, beam, material,  # noqa: E402
                 g_box, g_prism, g_frustum_rect, g_icosphere, g_poly, g_lathe, build_objects, _bm_geom)

Z1, Z2, Z3, ZR = 5.0, 10.0, 12.0, 18.0          # first floor, dosing floor, condenser deck, roof
BX0, BX1, BY0, BY1 = -34.0, 30.0, -8.0, 8.0      # process building
GRID = [-34, -26, -18, -10, -2, 6, 14, 22, 30]
GIRD = 2.4                                       # floor girders at y = +-2.4 carry the vessel lugs
RACK_Y0, RACK_Y1 = 9.6, 11.6                     # pipe rack north of the building
RX = [('R-201', 'DV-201', -26.0, 'rx1'), ('R-202', 'DV-202', -18.0, 'rx2')]
DC = (0.0, 4.4)                                  # distillation column
CT_CELLS = [(-12.2, 16.4), (-7.8, 16.4)]
HOLES = []                                       # floor openings (x, y, r) for the vessels


def mats():
    material('white', '#e9eae6', 0.05, 0.5)
    material('casing', '#d6d3cb', 0.1, 0.6)
    material('ss', '#b8bec5', 0.85, 0.28)            # stainless (polished vessels, process lines)
    material('ss_dull', '#9ea5ad', 0.75, 0.42)
    material('clad', '#c5cacf', 0.6, 0.4)            # aluminium insulation cladding
    material('glr', '#294f7a', 0.15, 0.08)           # glass lining (deep blue enamel)
    material('jacket', '#5d7896', 0.3, 0.45)         # GLR jacket paint
    material('steel', '#8e969f', 0.55, 0.45)
    material('struct', '#56616c', 0.35, 0.55)        # structural steel
    material('grating', '#868e96', 0.5, 0.6)
    material('dark', '#353b43', 0.3, 0.6)
    material('blue', '#3b5d8c', 0.25, 0.45)          # motors and pumps
    material('teal', '#3d746d', 0.25, 0.45)
    material('yellow', '#d4a22a', 0.2, 0.5)          # handrails, crane, valves handwheels
    material('red', '#a9473d', 0.1, 0.6)
    material('concrete', '#b7b4ad', 0.0, 0.92)
    material('concrete2', '#a29f98', 0.0, 0.92)
    material('asphalt', '#55585d', 0.0, 0.9)
    material('paving', '#cfccc5', 0.0, 0.88)
    material('lawn', '#97a884', 0.0, 1.0)
    material('gravel', '#aca79d', 0.0, 1.0)
    material('wall', '#dde1e4', 0.2, 0.55)           # building cladding sheets
    material('wall2', '#c9ced3', 0.25, 0.5)
    material('roof', '#909ca8', 0.5, 0.45)
    material('glass', '#33475c', 0.4, 0.12)
    material('frp', '#8fa2ab', 0.1, 0.55)            # cooling tower casing
    material('fill', '#c8cdc4', 0.0, 0.8)
    material('liquor', '#c39a5a', 0.0, 0.18, alpha=0.6)     # reaction mass (see-through, so the agitator shows)
    material('slurry', '#d9d3c2', 0.0, 0.5, alpha=0.7)      # crystal slurry
    material('powder', '#e2dccb', 0.0, 0.8)                 # cake and dry powder
    material('solvent', '#c9b77d', 0.0, 0.15, alpha=0.6)
    material('jfluid', '#6aa3c4', 0.0, 0.25)         # jacket service fluid (brine / hot water)
    material('steamj', '#c98a5b', 0.0, 0.4)          # steam jacket space
    material('cwater', '#4d7f98', 0.1, 0.08)
    material('pipe_w', '#5f8b73', 0.2, 0.5)          # cooling water lines
    material('pipe_n', '#7fa6c0', 0.25, 0.45)        # nitrogen lines
    material('pipe_b', '#8a9a62', 0.25, 0.5)         # brine (insulated, coloured band) not used for bulk
    material('xfmr', '#6f7b75', 0.3, 0.5)
    material('porcelain', '#9c5f3c', 0.0, 0.3)
    material('panel', '#d3d6d0', 0.15, 0.5)          # electrical panels
    material('bench', '#e4e1d8', 0.05, 0.5)
    material('drum', '#2f5f99', 0.3, 0.45)
    material('foliage', '#5f7d4d', 0.0, 0.9)
    material('foliage2', '#748f58', 0.0, 0.9)
    material('trunk', '#6b5443', 0.0, 0.9)
    material('rubber', '#202226', 0.0, 0.8)
    material('lamp', '#ffe2b8', 0.0, 0.5, emit=('#ffd9a0', 2.0))


# ---------------------------------------------------------------- geometry helpers for this plant
def g_obox(c, s, R):
    """Box of size s centred on c, turned by the 3x3 matrix R."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=V(s), verts=bm.verts)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(V(c)) @ R.to_4x4(), verts=bm.verts)
    return _bm_geom(bm)


def g_wedge(o, prof, a0, a1, seg):
    """Closed solid of revolution between angles a0..a1 (a sector of liquid). prof: [(r, h)] from the axis at the
    bottom (r = 0) up to the surface ring; the solid is closed by the surface and the two flat sides."""
    bm = bmesh.new()
    n = max(2, int(round(seg * (a1 - a0) / (2 * math.pi)))) + 1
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
    """Flat section strip in the vertical plane at angle a, from radius r0 to r1 and height z0 to z1."""
    c, s = math.cos(a), math.sin(a)
    x, y, z = o
    return [V((x + r0 * c, y + r0 * s, z + z0)), V((x + r1 * c, y + r1 * s, z + z0)),
            V((x + r1 * c, y + r1 * s, z + z1)), V((x + r0 * c, y + r0 * s, z + z1))], [(0, 1, 2, 3)], None


def head_prof(r, d, h, k=8):
    """Vessel outline: 2:1 dished bottom head, straight shell h, dished top head. [(r, z)] from the bottom centre."""
    out = [(r * math.sin(t), d * (1 - math.cos(t))) for t in (i / k * math.pi / 2 for i in range(k + 1))]
    out += [(r * math.cos(t), d + h + d * math.sin(t)) for t in (i / k * math.pi / 2 for i in range(k + 1))]
    out[0] = (0.0, 0.0)
    out[-1] = (0.0, out[-1][1])
    return out


def quarters(phase=math.pi / 4):
    for q in range(4):
        a0 = phase + q * math.pi / 2
        mid = a0 + math.pi / 4
        yield q, a0, a0 + math.pi / 2, (math.cos(mid), math.sin(mid), 0)


def vessel(asset, at, r, h, d=None, shell='white', lining=None, jacket=None, jfrac=0.78, jgap=0.12, jfluid='jfluid',
           liquid=None, fill=0.6, heat=None, jheat=None, seg=48, lugs=None, nozzles=True, sight=True, hole=True):
    """Jacketed vertical vessel in four quarter covers. Returns geometry facts used for internals."""
    x, y, z0 = at
    d = d if d is not None else r * 0.5
    o = (x, y, z0)
    prof = head_prof(r, d, h)
    ri = r - 0.035
    prof_in = [(max(0.0, pr - 0.035), pz) for pr, pz in prof]
    top = 2 * d + h
    zj = d + h * jfrac
    # jacket outline: from the bottom head (leave the outlet free) up the shell, closed with a ring
    jp = []
    for i in range(3, 9):
        t = i / 8 * math.pi / 2
        jp.append(((r + jgap) * math.sin(t), d * (1 - math.cos(t)) - jgap * math.cos(t)))
    jp += [(r + jgap, zj), (r + 0.02, zj + jgap)]
    zf = d + h * fill
    lprof = [(0.0, 0.035)] + [(ri * math.sin(t), d * (1 - math.cos(t)) + 0.035 * math.cos(t)) for t in (i / 8 * math.pi / 2 for i in range(1, 9))] + [(ri, zf)]
    if hole:
        HOLES.append((x, y, r + (jgap if jacket else 0) + 0.25))
    for q, a0, a1, n in quarters():
        with ctx(asset=asset, cut='cover', panel=new_panel(), n=n):
            lathe(o, prof, shell, seg=seg, a0=a0, a1=a1, heat=heat if not jacket else None)
            if lining:
                lathe(o, prof_in, lining, seg=seg, a0=a0, a1=a1)
            if jacket:
                lathe(o, jp, jacket, seg=seg, a0=a0, a1=a1, heat=jheat)
                # stiffening rings on the jacket and the jacket closure ring
                for zz in (d + h * 0.3, d + h * 0.55):
                    lathe(o, [(r + jgap, zz), (r + jgap + 0.05, zz + 0.02), (r + jgap + 0.05, zz + 0.1), (r + jgap, zz + 0.12)], jacket, seg=seg, a0=a0, a1=a1)
            # section through wall, jacket space and jacket wall at both cut edges
            for a in (a0, a1):
                emit(g_band(o, a, ri, r, d, d + h), lining or shell)
                if jacket:
                    emit(g_band(o, a, r, r + jgap, d, zj), jfluid, heat=jheat)
            if liquid:
                emit(g_wedge(o, lprof, a0, a1, seg), liquid, heat=heat)
            # lugs on the girders (on the +-y quarters), nozzles on the top head
            if lugs is not None and abs(n[1]) > 0.9:
                ly = n[1]
                rr = r + (jgap if jacket else 0)
                for dx in (-0.35, 0.35):
                    box((x + dx, y + ly * (rr + (GIRD - rr) / 2 - 0.05), lugs), (0.08, GIRD - rr + 0.1, 0.5), 'steel', bevel=0.0)
                box((x, y + ly * (GIRD - 0.05), lugs), (0.9, 0.3, 0.05), 'steel', bevel=0.0)
            if nozzles:
                mid = a0 + math.pi / 4
                for k, (rf, rr2, hh) in enumerate(((0.55, 0.11, 0.35), (0.72, 0.08, 0.3))):
                    t = mid + (k - 0.5) * 0.5
                    px, py = x + math.cos(t) * r * rf, y + math.sin(t) * r * rf
                    zz = z0 + d + h + d * math.sqrt(max(0.0, 1 - rf * rf)) - 0.05
                    cyl((px, py, zz), (px, py, zz + hh), rr2, 'ss_dull', seg=12)
                    cyl((px, py, zz + hh), (px, py, zz + hh + 0.06), rr2 + 0.06, 'ss_dull', seg=12)
                if q == 1 and sight:   # manway with hinged cover on the far side
                    px, py = x + math.cos(mid) * r * 0.5, y + math.sin(mid) * r * 0.5
                    zz = z0 + d + h + d * 0.8
                    cyl((px, py, zz), (px, py, zz + 0.3), 0.3, 'ss_dull', seg=20)
                    cyl((px, py, zz + 0.3), (px, py, zz + 0.38), 0.36, 'steel', seg=20)
                if jacket and q in (0, 2):   # jacket inlet (bottom) and outlet (top) nozzles
                    px, py = math.cos(mid), math.sin(mid)
                    cyl((x + px * (r + jgap), y + py * (r + jgap), z0 + d * 0.9), (x + px * (r + jgap + 0.3), y + py * (r + jgap + 0.3), z0 + d * 0.9), 0.07, 'steel', seg=10)
                    cyl((x + px * (r + jgap), y + py * (r + jgap), z0 + zj - 0.25), (x + px * (r + jgap + 0.3), y + py * (r + jgap + 0.3), z0 + zj - 0.25), 0.07, 'steel', seg=10)
    # bottom outlet valve and its actuator (always on)
    with ctx(asset=asset):
        cyl((x, y, z0 - 0.15), (x, y, z0 + 0.05), 0.12, 'ss_dull', seg=12)
        cyl((x, y, z0 - 0.3), (x, y, z0 - 0.15), 0.2, 'steel', seg=14)
        box((x, y, z0 - 0.62), (0.28, 0.28, 0.32), 'steel', bevel=0.03)
        box((x + 0.3, y, z0 - 0.58), (0.36, 0.2, 0.2), 'yellow', bevel=0.03)
    return dict(o=o, r=r, ri=ri, d=d, h=h, top=z0 + top, zf=z0 + zf)


def drive(asset, x, y, ztop, mat='blue'):
    """Agitator drive on the top head: seal housing, lantern, gearbox, motor, lifting lug."""
    with ctx(asset=asset):
        cyl((x, y, ztop - 0.05), (x, y, ztop + 0.2), 0.32, 'steel', seg=20)
        lathe((x, y, ztop + 0.2), [(0.28, 0), (0.28, 0.3), (0.2, 0.32), (0.2, 0.62), (0.3, 0.64), (0.3, 0.68)], 'dark', seg=20, cap1=True)
        box((x, y, ztop + 0.68), (0.62, 0.55, 0.48), mat, bevel=0.06)
        lathe((x, y, ztop + 1.16), [(0.22, 0), (0.25, 0.04), (0.25, 0.6), (0.2, 0.68), (0.06, 0.74)], mat, seg=20, cap1=True)
        for k in range(8):
            lathe((x, y, ztop + 1.24 + k * 0.06), [(0.27, 0), (0.27, 0.02)], mat, seg=20)
        box((x + 0.27, y, ztop + 1.4), (0.14, 0.2, 0.18), mat, bevel=0.02)


def agitator(asset, g, kind, rate):
    """Shaft and impeller inside the vessel (cutaway only), turning about the vessel axis."""
    x, y, z0 = g['o']
    r, ri, d, h = g['r'], g['ri'], g['d'], g['h']
    zt = g['top'] + 0.05
    zb = z0 + d * 0.45
    mat = 'glr' if kind == 'retreat' else 'ss'
    with ctx(asset=asset, cut='inner', spin='y:%.2f' % rate, origin=(x, y, (zt + zb) / 2), name=f'{asset}.agitator'):
        cyl((x, y, zb + 0.08), (x, y, zt), 0.07, mat, seg=12)
        cyl((x, y, zb + 0.0), (x, y, zb + 0.3), 0.13, mat, seg=14)
        if kind == 'retreat':
            # three-blade retreat-curve impeller, swept back, following the bottom head
            for k in range(3):
                ph = k * 2 * math.pi / 3
                path = []
                for i in range(7):
                    s = i / 6
                    rr = 0.12 + s * (ri * 0.66 - 0.12)
                    t = ph - s * 0.7
                    path.append((x + rr * math.cos(t), y + rr * math.sin(t), zb + 0.12 + s * s * 0.18))
                duct(path, 0.06, 0.24, mat, bend=0.0)
            # second, smaller turbine half way up (CBT style)
            zm = z0 + d + h * 0.45
            cyl((x, y, zm - 0.1), (x, y, zm + 0.1), 0.11, mat, seg=12)
            for k in range(3):
                t = k * 2 * math.pi / 3 + 0.5
                R = Matrix.Rotation(t, 3, 'Z') @ Matrix.Rotation(math.radians(40), 3, 'X')
                emit(g_obox((x + math.cos(t) * ri * 0.3, y + math.sin(t) * ri * 0.3, zm), (ri * 0.44, 0.05, 0.22), R), mat)
        elif kind == 'pbt':
            for zm in (zb + 0.25, z0 + d + h * 0.5):
                cyl((x, y, zm - 0.1), (x, y, zm + 0.1), 0.12, mat, seg=12)
                for k in range(4):
                    t = k * math.pi / 2
                    R = Matrix.Rotation(t, 3, 'Z') @ Matrix.Rotation(math.radians(45), 3, 'X')
                    emit(g_obox((x + math.cos(t) * ri * 0.3, y + math.sin(t) * ri * 0.3, zm), (ri * 0.42, 0.04, 0.26), R), mat)
        elif kind == 'anchor':
            # anchor following the dished bottom and the shell, with a cross bar to the shaft
            path = []
            for i in range(9):
                t = -math.pi / 2 + i / 8 * math.pi
                path.append((x + math.sin(t) * (ri - 0.1), y, z0 + 0.14 + d * (1 - math.cos(t)) * 0.92))
            arm = z0 + d + h * 0.62
            path = [(x - (ri - 0.1), y, arm)] + path + [(x + (ri - 0.1), y, arm)]
            duct(path, 0.07, 0.16, mat, bend=0.25)
            beam((x - (ri - 0.1), y, arm), (x + (ri - 0.1), y, arm), 0.1, mat)
            for zm in (z0 + d + h * 0.3,):
                beam((x - (ri - 0.1), y, zm), (x + (ri - 0.1), y, zm), 0.07, mat)


def internals(asset, g, baffles=1, dip=True):
    """Fixed internals: baffles (finger baffle for GLR), dip pipe, thermowell."""
    x, y, z0 = g['o']
    ri, d, h = g['ri'], g['d'], g['h']
    with ctx(asset=asset, cut='inner'):
        if baffles == 1:
            t = math.radians(200)
            bx, by = x + math.cos(t) * ri * 0.72, y + math.sin(t) * ri * 0.72
            cyl((bx, by, z0 + d + h * 0.15), (bx, by, g['top'] - 0.1), 0.09, 'glr', seg=12)
            lathe((bx, by, z0 + d + h * 0.15), [(0.0, -0.09), (0.09, 0)], 'glr', seg=12)
        else:
            for k in range(baffles):
                t = k * 2 * math.pi / baffles + math.pi / 4
                c = (x + math.cos(t) * (ri - 0.12), y + math.sin(t) * (ri - 0.12), z0 + d + 0.05)
                box(c, (0.04, 0.16, h * 0.94), 'ss', bevel=0, rotz=t + math.pi / 2)
        if dip:
            t = math.radians(110)
            px, py = x + math.cos(t) * ri * 0.5, y + math.sin(t) * ri * 0.5
            cyl((px, py, z0 + d + 0.25), (px, py, g['top'] - 0.05), 0.045, 'ss', seg=10)
        t = math.radians(-25)
        px, py = x + math.cos(t) * ri * 0.55, y + math.sin(t) * ri * 0.55
        cyl((px, py, z0 + d + 0.4), (px, py, g['top'] - 0.05), 0.04, 'dark', seg=8)


# ---------------------------------------------------------------- small equipment
def motor(p0, ax, ln, r, mat='blue'):
    a = V(ax).normalized()
    p0 = V(p0)
    lathe(p0, [(r * 0.25, -0.05), (r * 0.9, 0), (r, ln * 0.08), (r, ln * 0.85), (r * 0.92, ln), (r * 0.3, ln + 0.06)], mat, ax=a, seg=20, cap0=True, cap1=True)
    for k in range(7):
        t = 0.16 + k * 0.1
        lathe(p0, [(r * 1.08, ln * t), (r * 1.08, ln * t + ln * 0.03)], mat, ax=a, seg=20)
    cyl(p0 - a * 0.2 * ln, p0, r * 0.2, 'steel', seg=12)


def pump(at, rot=0.0, s=1.0, mat='blue'):
    with xf(at, rot, s):
        box((0.5, 0, 0), (2.0, 0.7, 0.18), 'dark', bevel=0.03)
        lathe((-0.15, 0, 0.42), [(0.15, -0.2), (0.28, -0.16), (0.3, 0.04), (0.25, 0.2)], 'steel', ax=(0, 1, 0), seg=16, cap0=True, cap1=True)
        cyl((-0.15, -0.35, 0.42), (-0.15, -0.7, 0.42), 0.1, 'steel', seg=10)
        cyl((-0.15, 0, 0.68), (-0.15, 0, 1.0), 0.08, 'steel', seg=10)
        cyl((0.15, 0, 0.42), (0.4, 0, 0.42), 0.09, 'steel', seg=10)
        motor((0.45, 0, 0.42), (1, 0, 0), 0.9, 0.25, mat)


def valve(p, ax='z', r=0.12):
    """Inline valve body with a yellow handwheel / actuator."""
    x, y, z = p
    box((x, y, z - r), (r * 2.2, r * 2.2, r * 2), 'steel', bevel=0.02)
    cyl((x, y, z + r), (x, y, z + r + 0.25), 0.03, 'steel', seg=6)
    lathe((x, y, z + r + 0.25), [(0.12, 0), (0.15, 0.02), (0.12, 0.04)], 'yellow', seg=14)


def hvessel(at, ln, r, mat='ss', heat=None, saddle=True, axis='x', floor=0.0):
    x, y, z = at
    ax = (1, 0, 0) if axis == 'x' else (0, 1, 0)
    prof = [(0.0, -r * 0.42), (r * 0.6, -r * 0.34), (r * 0.9, -r * 0.16), (r, 0), (r, ln), (r * 0.9, ln + r * 0.16), (r * 0.6, ln + r * 0.34), (0.0, ln + r * 0.42)]
    o = (x - ln / 2, y, z) if axis == 'x' else (x, y - ln / 2, z)
    lathe(o, prof, mat, ax=ax, seg=28, heat=heat)
    if saddle:
        for sx in (-ln / 3, ln / 3):
            c = (x + sx, y, floor) if axis == 'x' else (x, y + sx, floor)
            hh = z - r * 0.55 - floor
            box(c, (0.3, r * 1.4, hh) if axis == 'x' else (r * 1.4, 0.3, hh), 'dark', bevel=0.03)


def platform(x0, y0, x1, y1, z, holes=(), step=0.6, rails=None, cover=False):
    """Grating floor made of tiles, with round openings for the vessels; edge angle and toe plate. With cover, the
    grating is a cutaway cover facing up (it opens in cutaway, so the vessel bottoms and impellers show)."""
    with ctx(**(dict(cut='cover', panel=new_panel(), n=(0, 0, 1)) if cover else {})):
        _grating(x0, y0, x1, y1, z, holes, step)
    # edge beams
    for yy in (y0, y1):
        box(((x0 + x1) / 2, yy, z - 0.35), (x1 - x0, 0.2, 0.35), 'struct', bevel=0)
    for xx in (x0, x1):
        box((xx, (y0 + y1) / 2, z - 0.35), (0.2, y1 - y0, 0.35), 'struct', bevel=0)
    for (p0, p1) in (rails or []):
        handrail(p0, p1, z)


def _grating(x0, y0, x1, y1, z, holes, step):
    nx, ny = int(round((x1 - x0) / step)), int(round((y1 - y0) / step))
    sx, sy = (x1 - x0) / nx, (y1 - y0) / ny
    rows = []
    for j in range(ny):
        cy = y0 + (j + 0.5) * sy
        run = None
        for i in range(nx + 1):
            cx = x0 + (i + 0.5) * sx
            ok = i < nx and not any(math.hypot(cx - hx, cy - hy) < hr for hx, hy, hr in holes)
            if ok and run is None:
                run = i
            if not ok and run is not None:
                rows.append((x0 + run * sx, x0 + i * sx, cy))
                run = None
    for (a, b, cy) in rows:
        box(((a + b) / 2, cy, z - 0.05), (b - a, sy + 0.01, 0.05), 'grating', bevel=0)
    for (hx, hy, hr) in holes:
        if x0 < hx < x1 and y0 < hy < y1 and hr > 0.5:
            # annular plate fills the jagged edge of the tiles; kick ring at the vessel
            lathe((hx, hy, z - 0.02), [(hr - 0.2, 0), (hr + 0.45, 0)], 'grating', seg=40)
            lathe((hx, hy, z - 0.02), [(hr - 0.2, 0), (hr - 0.2, 0.12)], 'struct', seg=40)


def handrail(p0, p1, z):
    (ax, ay), (bx, by) = p0, p1
    L = math.hypot(bx - ax, by - ay)
    n = max(1, int(L / 1.8))
    for i in range(n + 1):
        t = i / n
        px, py = ax + (bx - ax) * t, ay + (by - ay) * t
        cyl((px, py, z), (px, py, z + 1.1), 0.025, 'yellow', seg=6, caps=False)
    for hh in (0.55, 1.1):
        cyl((ax, ay, z + hh), (bx, by, z + hh), 0.025, 'yellow', seg=6)
    box(((ax + bx) / 2, (ay + by) / 2, z), (abs(bx - ax) + 0.02, abs(by - ay) + 0.02, 0.1), 'yellow', bevel=0)


def stair(x, y0, y1, z0, z1, w=1.0):
    """Straight flight along +y from (x, y0, z0) to (x, y1, z1)."""
    n = int((z1 - z0) / 0.2)
    for sx in (-w / 2, w / 2):
        beam((x + sx, y0, z0), (x + sx, y1, z1), 0.12, 'struct')
        cyl((x + sx * 1.05, y0, z0 + 1.0), (x + sx * 1.05, y1, z1 + 1.0), 0.025, 'yellow', seg=6)
    for i in range(1, n):
        t = i / n
        box((x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - 0.03), (w, 0.26, 0.04), 'grating', bevel=0)


# ---------------------------------------------------------------- process building
def building():
    with ctx(unit='block', asset=None):
        # foundations and ground slab
        box(((BX0 + BX1) / 2, 0, 0), (BX1 - BX0 + 1, BY1 - BY0 + 1, 0.12), 'concrete', bevel=0.03)
        # columns: outer rows and girder rows
        for x in GRID:
            for y in (BY0, BY1):
                box((x, y, 0), (0.45, 0.45, ZR), 'struct', bevel=0.02)
            for y in (-GIRD, GIRD):
                box((x, y, 0), (0.4, 0.4, Z1), 'struct', bevel=0.02)
        # first floor framing: girders along x, cross beams outside the girders
        for y in (-GIRD, GIRD):
            box(((BX0 + BX1) / 2, y, Z1 - 0.55), (BX1 - BX0, 0.3, 0.5), 'struct', bevel=0)
        for x in GRID:
            for (ya, yb) in ((BY0, -GIRD), (GIRD, BY1)):
                box((x, (ya + yb) / 2, Z1 - 0.5), (0.25, yb - ya, 0.45), 'struct', bevel=0)
        # eaves beams and roof trusses
        for y in (BY0, BY1):
            box(((BX0 + BX1) / 2, y, ZR - 0.5), (BX1 - BX0, 0.3, 0.5), 'struct', bevel=0)
            box(((BX0 + BX1) / 2, y, Z1 - 0.5), (BX1 - BX0, 0.3, 0.45), 'struct', bevel=0)
        for x in GRID:
            beam((x, BY0, ZR - 0.2), (x, 0, ZR + 1.4), 0.22, 'struct')
            beam((x, 0, ZR + 1.4), (x, BY1, ZR - 0.2), 0.22, 'struct')
            beam((x, BY0, ZR - 0.4), (x, BY1, ZR - 0.4), 0.16, 'struct')
            for k in range(1, 4):
                yy = BY0 + k * 2
                beam((x, yy, ZR - 0.4), (x, yy, ZR - 0.2 + 1.6 * (yy - BY0) / 8), 0.08, 'struct')
                beam((x, -yy, ZR - 0.4), (x, -yy, ZR - 0.2 + 1.6 * (yy - BY0) / 8), 0.08, 'struct')
        # vertical bracing in the end bays
        for (xa, xb) in ((GRID[0], GRID[1]), (GRID[-2], GRID[-1])):
            for y in (BY0, BY1):
                beam((xa, y, 0.2), (xb, y, Z1 - 0.6), 0.14, 'struct')
                beam((xb, y, 0.2), (xa, y, Z1 - 0.6), 0.14, 'struct')
        # floors
        platform(-33.4, -7.6, 29.4, 7.6, Z1, HOLES + [(DC[0], DC[1], 0.95)],
                 rails=[((-33.4, -7.6), (29.4, -7.6)), ((-33.4, -7.6), (-33.4, 7.6))], cover=True)
        for x in (-34, -26, -18, -12):
            for y in (2.2, 7.6):
                box((x if x != -34 else -33.6, y, Z1), (0.3, 0.3, Z2 - Z1), 'struct', bevel=0)
        platform(-33.4, 2.2, -12.2, 7.6, Z2, [(-28.2, 3.4, 0.25), (-20.2, 3.4, 0.25)], rails=[((-33.4, 2.2), (-12.2, 2.2)), ((-12.2, 2.2), (-12.2, 7.6))])
        for x in (-1.6, 7.4):
            for y in (2.6, 7.6):
                box((x, y, Z1), (0.3, 0.3, Z3 - Z1), 'struct', bevel=0)
        platform(-1.6, 2.6, 7.4, 7.6, Z3, [(DC[0], DC[1], 0.95)], rails=[((-1.6, 2.6), (7.4, 2.6)), ((7.4, 2.6), (7.4, 7.6))])
        # stairs
        stair(31.2, -6.4, 0.8, 0.0, Z1)
        box((30.5, 1.6, Z1 - 0.1), (2.2, 1.8, 0.1), 'grating', bevel=0)
        stair(-11.2, -1.6, 5.4, Z1, Z2)
        # monorail hoist beam over the reactors
        box((-22, 0, ZR - 1.2), (22, 0.3, 0.4), 'struct', bevel=0)
        box((-24, 0, ZR - 1.9), (0.6, 0.5, 0.7), 'yellow', bevel=0.04)
        # cladding: back wall and end walls are cover panels (only the ones facing the camera open)
        for (c, s, n) in ((((BX0 + BX1) / 2, BY1 + 0.15, Z1 + 0.6), (BX1 - BX0, 0.12, ZR - Z1 - 0.6), (0, 1, 0)),
                          ((BX0 - 0.15, 0, Z1 + 0.6), (0.12, BY1 - BY0, ZR - Z1 - 0.6), (-1, 0, 0)),
                          ((BX1 + 0.15, 0, Z1 + 0.6), (0.12, BY1 - BY0, ZR - Z1 - 0.6), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'wall', bevel=0)
                # sheet ribs and a window band
                if abs(n[1]) > 0.5:
                    for k in range(int((BX1 - BX0) / 1.2)):
                        box((BX0 + 0.6 + k * 1.2, c[1] + n[1] * 0.07, c[2]), (0.06, 0.05, s[2]), 'wall2', bevel=0)
                    box((c[0], c[1] + n[1] * 0.1, ZR - 3.0), (BX1 - BX0 - 2, 0.04, 1.2), 'glass', bevel=0)
                else:
                    for k in range(int((BY1 - BY0) / 1.2)):
                        box((c[0] + n[0] * 0.07, BY0 + 0.6 + k * 1.2, c[2]), (0.05, 0.06, s[2]), 'wall2', bevel=0)
                    box((c[0] + n[0] * 0.1, 0, ZR - 3.0), (0.04, BY1 - BY0 - 2, 1.2), 'glass', bevel=0)
        # ground floor: low block wall at the back with doors
        with ctx(cut='cover', panel=new_panel(), n=(0, 1, 0)):
            box(((BX0 + BX1) / 2, BY1 + 0.15, 0), (BX1 - BX0, 0.25, 2.4), 'concrete2', bevel=0.02)
        # roof: one cover facing up (sheets, ridge vent)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            for sgn in (-1, 1):
                yy = sgn * 4
                p = [(BX0 - 0.6, sgn * (BY1 + 0.6), ZR - 0.25), (BX1 + 0.6, sgn * (BY1 + 0.6), ZR - 0.25), (BX1 + 0.6, 0, ZR + 1.55), (BX0 - 0.6, 0, ZR + 1.55)]
                if sgn > 0:
                    p = [p[1], p[0], p[3], p[2]]
                verts = [V(v) for v in p] + [V((v[0], v[1], v[2] + 0.1)) for v in p]
                emit((verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], None), 'roof')
                for k in range(int((BX1 - BX0) / 1.0)):
                    xx = BX0 + 0.5 + k * 1.0
                    beam((xx, sgn * (BY1 + 0.55), ZR - 0.13), (xx, 0, ZR + 1.67), 0.05, 'roof')
            box(((BX0 + BX1) / 2, 0, ZR + 1.6), (BX1 - BX0 - 4, 1.4, 0.6), 'clad', bevel=0.05)


# ---------------------------------------------------------------- reaction train
def reaction():
    for (r_, dv, x, u) in RX:
        with ctx(unit=u):
            g = vessel(r_, (x, 0.0, 3.6), 1.5, 2.6, d=0.68, shell='jacket', lining='glr', jacket='jacket', jfluid='jfluid',
                       liquid='liquor', fill=0.58, heat='mass', jheat='jacket', lugs=Z1 + 0.01)
            drive(r_, x, 0.0, g['top'])
            agitator(r_, g, 'retreat', 2.2)
            internals(r_, g, baffles=1)
            # temperature transmitter and vent line
            with ctx(asset=r_):
                pipe([(x + 0.75, 0.55, g['top'] - 0.25), (x + 0.75, 0.55, Z2 - 0.8), (x + 0.75, 1.9, Z2 - 0.8)], 0.06, 'ss', seg=10, bend=0.2)
                box((x - 0.9, -0.5, g['top'] - 0.1), (0.14, 0.14, 0.25), 'dark', bevel=0.02)
            # dosing vessel on load cells on the dosing floor
            dx, dy = x - 2.2, 3.4
            gd = vessel(dv, (dx, dy, Z2 + 0.95), 0.8, 1.3, d=0.4, shell='ss', liquid='solvent', fill=0.55, heat='dose',
                        seg=36, nozzles=True, sight=False, hole=False)
            with ctx(asset=dv):
                for k in range(3):
                    t = k * 2 * math.pi / 3 + 0.3
                    lx, ly = dx + math.cos(t) * 0.78, dy + math.sin(t) * 0.78
                    cyl((lx, ly, Z2 + 0.25), (lx, ly, Z2 + 1.45), 0.06, 'ss_dull', seg=8)
                    box((lx, ly, Z2), (0.26, 0.26, 0.25), 'blue', bevel=0.02)          # load cell
                cyl((dx, dy, gd['top']), (dx, dy, gd['top'] + 0.4), 0.06, 'ss', seg=10)
                # dosing line with the control valve, down through the floor into the reactor top
                path = [(dx, dy, Z2 + 0.33), (dx, dy, Z2 - 0.4), (x - 0.45, 0.9, Z2 - 0.4), (x - 0.45, 0.9, g['top'] - 0.3)]
                pipe(path, 0.045, 'ss', seg=10, bend=0.25, flow='chem', heat='dose')
                valve((dx + (x - 0.45 - dx) * 0.5, dy + (0.9 - dy) * 0.5, Z2 - 0.4))
    # transfer lines from R-201 / R-202 bottom to the wash pot R-203 (under the first floor)
    with ctx(unit='rx1', asset='R-201'):
        pipe([(-26, 0, 2.95), (-26, 0, 2.6), (-24.2, 0, 2.6), (-24.2, -3.6, 2.6), (-8.6, -3.6, 2.6), (-8.6, -3.6, 9.2), (-6.6, -0.7, 9.2), (-6.6, -0.7, 7.95)], 0.06, 'ss', seg=10, bend=0.3, flow='chem')
    with ctx(unit='rx2', asset='R-202'):
        pipe([(-18, 0, 2.95), (-18, 0, 2.4), (-16.2, 0, 2.4), (-16.2, -3.9, 2.4), (-9.0, -3.9, 2.4), (-9.0, -3.9, 9.5), (-5.5, -1.0, 9.5), (-5.5, -1.0, 7.95)], 0.06, 'ss', seg=10, bend=0.3, flow='chem')


# ---------------------------------------------------------------- wash and distillation
def distillation():
    u = 'dist'
    with ctx(unit=u):
        g = vessel('R-203', (-6.0, 0.0, 3.6), 1.7, 2.8, d=0.78, shell='clad', lining='ss', jacket='clad', jfluid='steamj',
                   liquid='liquor', fill=0.5, heat='pot', jheat='steam_j', lugs=Z1 + 0.01)
        drive('R-203', -6.0, 0.0, g['top'])
        agitator('R-203', g, 'pbt', 1.8)
        internals('R-203', g, baffles=4, dip=False)
        # column on a skirt on the first floor, trays inside, insulation in quarters
        cx, cy = DC
        zc = Z1 + 0.6
        H = 10.2
        with ctx(asset='DC-201'):
            lathe((cx, cy, Z1), [(0.75, 0), (0.75, 0.6)], 'struct', seg=28, cap0=True)
            # platforms and ladders up the column
            for zz in (Z3 + 2.2,):
                lathe((cx, cy, zz), [(0.85, 0), (1.6, 0), (1.6, 0.06), (0.85, 0.06)], 'grating', seg=32, a0=-math.pi / 2, a1=math.pi * 0.6)
            for zz in range(int(zc) + 1, int(zc + H)):
                cyl((cx - 0.92, cy - 0.2, zz), (cx - 0.92, cy + 0.2, zz), 0.02, 'yellow', seg=4)
            for s in (-0.2, 0.2):
                cyl((cx - 0.92, cy + s, zc), (cx - 0.92, cy + s, zc + H + 0.4), 0.03, 'yellow', seg=6)
        prof = [(0.0, 0.0), (0.4, 0.05), (0.62, 0.18), (0.7, 0.35)] + [(0.7, H)] + [(0.62, H + 0.17), (0.4, H + 0.3), (0.0, H + 0.35)]
        for q, a0, a1, n in quarters():
            with ctx(asset='DC-201', cut='cover', panel=new_panel(), n=n, heat='col'):
                lathe((cx, cy, zc), [(p[0] * 1.08, p[1]) for p in prof], 'clad', seg=32, a0=a0, a1=a1)
                for zz in (2.0, 4.6, 7.2, 9.6):
                    lathe((cx, cy, zc + zz), [(0.76, 0), (0.8, 0.03), (0.8, 0.12), (0.76, 0.15)], 'clad', seg=32, a0=a0, a1=a1)
                for a in (a0, a1):
                    emit(g_band((cx, cy, zc), a, 0.66, 0.756, 0.35, H), 'ss_dull')
        with ctx(asset='DC-201', cut='inner'):
            for k in range(1, 9):
                zz = zc + 0.6 + k * (H - 1.4) / 8
                # trays: sieve deck with a downcomer, alternating sides
                emit(g_lathe((cx, cy, zz), [(0.0, 0), (0.66, 0)], seg=32), 'ss', heat='col')
                side = 1 if k % 2 else -1
                box((cx + side * 0.48, cy, zz - 0.55), (0.04, 0.9, 0.55), 'ss', bevel=0)
                box((cx - side * 0.2, cy, zz), (0.04, 1.1, 0.06), 'ss', bevel=0)   # outlet weir
            # packed bed section at the top with a liquid distributor
            lathe((cx, cy, zc + H - 1.3), [(0.0, 0), (0.66, 0), (0.66, 0.8), (0.0, 0.8)], 'fill', seg=32, heat='col')
            cyl((cx - 0.5, cy, zc + H - 0.3), (cx + 0.5, cy, zc + H - 0.3), 0.05, 'ss', seg=8)
            # liquid in the sump
            lathe((cx, cy, zc), [(0.0, 0.05), (0.4, 0.1), (0.62, 0.22), (0.66, 0.4), (0.66, 0.7), (0.0, 0.7)], 'liquor', seg=32, heat='pot')
        # vapour line pot -> column bottom; overhead -> condenser; condenser -> receiver; reflux back
        with ctx(asset='DC-201'):
            pipe([(-5.4, 0.6, g['top'] - 0.15), (-5.4, 0.6, 9.4), (-2.2, 3.2, 9.4), (-1.4, cy, 9.4), (-1.4, cy, zc + 0.9), (cx - 0.75, cy, zc + 0.9)], 0.16, 'clad', seg=14, bend=0.5, flow='vapour', heat='col')
            pipe([(cx, cy, zc + H + 0.35), (cx, cy, 17.0), (3.0, cy, 17.0), (3.0, 6.2, 17.0), (3.0, 6.2, Z3 + 1.9)], 0.13, 'clad', seg=14, bend=0.4, flow='vapour', heat='col')
            # condenser (shell and tube) on the condenser deck, cooling water from the tower
            hx = (4.4, 6.2, Z3 + 1.0)
            hvessel(hx, 3.2, 0.42, 'ss', heat='cond', floor=Z3)
            for sx in (-1.6, 1.6):
                lathe((hx[0] + sx, 6.2, hx[2]), [(0.5, -0.06), (0.5, 0.06)], 'steel', ax=(1, 0, 0), seg=28)
            lathe((hx[0] + 1.75, 6.2, hx[2]), [(0.44, 0), (0.44, 0.35), (0.2, 0.5), (0.0, 0.52)], 'pipe_w', ax=(1, 0, 0), seg=24)
            lathe((hx[0] - 1.75, 6.2, hx[2]), [(0.44, 0), (0.44, 0.35), (0.2, 0.5), (0.0, 0.52)], 'pipe_w', ax=(-1, 0, 0), seg=24)
            # condensate down to the receiver on the first floor, reflux pump and line back to the top
            pipe([(hx[0] + 0.8, 6.2, hx[2] - 0.42), (hx[0] + 0.8, 6.2, Z1 + 2.0), (4.0, 6.0, Z1 + 2.0), (4.0, 6.0, Z1 + 1.55)], 0.06, 'ss', seg=10, bend=0.25, flow='chem')
            hvessel((4.0, 6.0, Z1 + 0.95), 2.6, 0.55, 'ss', heat='rcv', floor=Z1)
            # receiver sight glass and level transmitter
            box((5.4, 6.0, Z1 + 0.6), (0.12, 0.12, 0.7), 'glass', bevel=0)
            pump((1.8, 6.6, Z1), 0.0, 0.8)
            pipe([(1.5, 6.6, Z1 + 1.2), (1.5, 6.6, Z1 + 0.4), (2.6, 6.0, Z1 + 0.4), (2.8, 6.0, Z1 + 0.6)], 0.045, 'ss', seg=8, bend=0.2)
            pipe([(1.68, 6.6, Z1 + 0.8), (1.68, 6.6, 16.2), (cx + 0.3, cy + 0.8, 16.2), (cx + 0.3, cy + 0.8, zc + H - 0.4)], 0.045, 'ss', seg=8, bend=0.25, flow='chem')
            # recovered toluene to the tank farm
            pipe([(4.0, 6.6, Z1 + 0.5), (4.0, 7.4, Z1 + 0.5), (4.0, 7.4, 6.2), (4.0, RACK_Y0 + 0.4, 6.2)], 0.05, 'ss', seg=8, bend=0.25)
        # liquid ring vacuum pump skid on the ground floor
        with ctx(asset='VP-201'):
            box((4.2, -3.6, 0.12), (3.4, 1.8, 0.25), 'dark', bevel=0.03)
            lathe((3.4, -3.6, 0.95), [(0.0, -0.05), (0.45, 0), (0.5, 0.1), (0.5, 0.7), (0.45, 0.8), (0.0, 0.85)], 'blue', ax=(1, 0, 0), seg=24)
            motor((4.35, -3.6, 0.95), (1, 0, 0), 1.0, 0.33)
            hvessel((4.3, -4.2, 1.1), 1.2, 0.32, 'ss', saddle=False)        # seal liquid separator
            lathe((5.3, -3.0, 0.37), [(0.36, 0), (0.36, 1.1), (0.2, 1.3), (0.0, 1.32)], 'ss', seg=20, cap0=True)   # knock-out pot
            box((2.8, -3.0, 0.37), (0.5, 0.8, 0.5), 'steel', bevel=0.03)       # seal cooler
            with ctx(heat='vac'):
                pipe([(5.4, 7.0, Z3 + 1.2), (6.9, 7.0, Z3 + 1.2), (6.9, -4.6, Z3 + 1.2), (6.9, -4.6, 2.2), (5.3, -3.0, 2.2), (5.3, -3.0, 1.7)], 0.07, 'ss', seg=10, bend=0.35, flow='gas')
            cyl((5.9, -4.0, 0.4), (5.9, -4.0, 3.5), 0.05, 'steel', seg=8)      # exhaust to the scrubber
            pipe([(3.0, -4.2, 1.1), (2.2, -4.2, 1.1)], 0.05, 'steel', seg=8)


# ---------------------------------------------------------------- isolation and drying
def isolation():
    u = 'iso'
    with ctx(unit=u):
        g = vessel('CR-201', (10.0, 0.0, 3.6), 1.6, 3.0, d=0.72, shell='ss', lining='ss_dull', jacket='clad', jfluid='jfluid',
                   liquid='slurry', fill=0.62, heat='cryst', jheat='cr_jacket', lugs=Z1 + 0.01)
        drive('CR-201', 10.0, 0.0, g['top'])
        agitator('CR-201', g, 'anchor', 1.2)
        internals('CR-201', g, baffles=0, dip=True)
        # feed from the pot R-203
        with ctx(asset='R-203'):
            pipe([(-6.0, 0.0, 2.9), (-6.0, 3.6, 2.9), (8.4, 3.6, 2.9), (8.4, 3.6, 9.6), (9.4, 0.8, 9.6), (9.4, 0.8, g['top'] - 0.3)], 0.06, 'ss', seg=10, bend=0.3, flow='chem')
        # centrifuge under the crystalliser
        cx, cy = 10.0, 0.0
        with ctx(asset='CF-201'):
            box((cx, cy, 0.12), (3.4, 3.4, 0.4), 'concrete', bevel=0.04)
            for k in range(3):     # pendulum suspension columns
                t = k * 2 * math.pi / 3 + 0.5
                cyl((cx + math.cos(t) * 1.45, cy + math.sin(t) * 1.45, 0.5), (cx + math.cos(t) * 1.45, cy + math.sin(t) * 1.45, 1.1), 0.12, 'dark', seg=10)
            lathe((cx, cy, 0.5), [(0.4, 0), (1.25, 0.2), (1.25, 0.5)], 'steel', seg=40)       # bottom plate / discharge cone
            cyl((cx, cy, 0.0), (cx, cy, 0.55), 0.38, 'ss_dull', seg=20)                      # discharge chute
            # motor and belt guard on the side
            lathe((cx + 1.8, cy - 0.4, 0.5), [(0.0, 0), (0.35, 0), (0.38, 0.05), (0.38, 0.75), (0.3, 0.85), (0.0, 0.88)], 'blue', seg=20)
            box((cx + 1.0, cy - 0.2, 1.0), (1.8, 0.6, 0.18), 'yellow', bevel=0.03)
        for q, a0, a1, n in quarters():
            with ctx(asset='CF-201', cut='cover', panel=new_panel(), n=n):
                lathe((cx, cy, 0.95), [(1.3, 0), (1.3, 0.9), (1.25, 0.95), (0.95, 1.12), (0.5, 1.2)], 'ss', seg=40, a0=a0, a1=a1)
                for a in (a0, a1):
                    emit(g_band((cx, cy, 0.95), a, 1.25, 1.3, 0.0, 0.9), 'ss_dull')
        with ctx(asset='CF-201'):
            cyl((cx, cy, 2.1), (cx, cy, 2.3), 0.5, 'ss', seg=28)
            cyl((cx + 0.3, cy + 0.2, 2.3), (cx + 0.3, cy + 0.2, 2.75), 0.12, 'ss', seg=12)
            box((cx - 0.5, cy + 0.6, 2.3), (0.35, 0.3, 0.35), 'dark', bevel=0.02)    # CIP / wash nozzle
        with ctx(asset='CF-201', cut='inner', spin='y:4.0', origin=(cx, cy, 1.4), name='CF-201.basket'):
            lathe((cx, cy, 1.0), [(0.0, 0.0), (1.05, 0.0), (1.05, 0.75), (0.85, 0.8)], 'ss', seg=40)
            for k in range(12):
                t = k * math.pi / 6
                box((cx + math.cos(t) * 1.07, cy + math.sin(t) * 1.07, 1.0), (0.05, 0.12, 0.75), 'ss_dull', bevel=0, rotz=t)
            lathe((cx, cy, 1.02), [(1.03, 0.0), (0.82, 0.0), (0.82, 0.7), (1.03, 0.72)], 'powder', seg=40, heat='cake')
        with ctx(asset='CR-201'):
            pipe([(10.0, 0.0, 3.3), (10.0, 0.0, 2.75), (10.3, 0.2, 2.75)], 0.07, 'ss', seg=10, bend=0.2, flow='chem')
        # wet cake conveyors from the centrifuge to the two dryers
        with ctx(asset='CF-201'):
            for sy in (-1, 1):
                pipe([(10.0, sy * 0.4, 0.2), (12.0, sy * 1.6, 0.2), (13.4, sy * 2.6, 3.3), (19.3, sy * 2.6, 3.3), (19.3, sy * 2.6, 2.9)], 0.18, 'ss_dull', seg=12, bend=0.5, flow='chem')
        for (a, sy) in (('RVD-201', -1), ('RVD-202', 1)):
            dryer(a, (18.4, sy * 2.6, 1.45))
        # product drums and a drum scale at the dryer discharge
        with ctx(unit='iso', asset=None):
            for (x, y) in ((23.6, -2.6), (24.6, -2.6), (23.6, 2.6), (24.6, 2.6), (25.6, 2.6), (23.6, -4.0), (24.6, -4.0), (23.6, 4.0)):
                lathe((x, y, 0.12), [(0.0, 0), (0.29, 0), (0.29, 0.88), (0.27, 0.9), (0.0, 0.9)], 'drum', seg=20)
                for zz in (0.3, 0.6):
                    lathe((x, y, 0.12 + zz), [(0.3, 0), (0.3, 0.03)], 'drum', seg=20)
            box((24.0, 0.0, 0.12), (1.2, 1.2, 0.12), 'steel', bevel=0.02)
            box((24.0, 0.7, 0.12), (0.12, 0.12, 1.2), 'steel', bevel=0.0)
            box((24.0, 0.7, 1.32), (0.4, 0.1, 0.3), 'dark', bevel=0.02)


def dryer(asset, at):
    """Rotary vacuum paddle dryer: jacketed horizontal shell on saddles, gear motor, vapour dome and dust filter.
    Top half is the cover; the product bed and the turning paddle shaft show in cutaway."""
    x, y, z = at
    L, r = 5.0, 0.9
    with ctx(asset=asset):
        for sx in (-1.8, 1.8):
            box((x + sx, y, 0.12), (0.5, 1.6, z - 0.6), 'dark', bevel=0.03)
            box((x + sx, y, z - 0.75), (0.6, 1.8, 0.3), 'dark', bevel=0.02)
        # bottom half of the shell and jacket
        lathe((x - L / 2, y, z), [(r + 0.1, 0), (r + 0.1, L)], 'clad', ax=(1, 0, 0), seg=40, a0=0, a1=math.pi, heat='dry_j')
        lathe((x - L / 2, y, z), [(r, 0), (r, L)], 'ss_dull', ax=(1, 0, 0), seg=40, a0=0, a1=math.pi, heat='dry_j')
        for ex in (x - L / 2, x + L / 2):
            emit(g_lathe((ex, y, z), [(0.0, 0), (r + 0.1, 0)], (1, 0, 0), 40, a0=0, a1=math.pi), 'clad')
        # discharge valve, gear motor and bearing housings
        cyl((x + 1.6, y, z - r - 0.05), (x + 1.6, y, z - r - 0.5), 0.18, 'ss_dull', seg=14)
        box((x + 1.6, y, z - r - 0.85), (0.4, 0.4, 0.35), 'yellow', bevel=0.03)
        cyl((x - L / 2 - 0.35, y, z), (x - L / 2, y, z), 0.2, 'steel', seg=16)
        cyl((x + L / 2, y, z), (x + L / 2 + 0.35, y, z), 0.2, 'steel', seg=16)
        box((x + L / 2 + 0.75, y, z - 0.55), (0.8, 0.7, 0.85), 'blue', bevel=0.05)
        motor((x + L / 2 + 0.9, y, z + 0.55), (1, 0, 0), 0.9, 0.25)
    with ctx(asset=asset, cut='cover'):
        lathe((x - L / 2, y, z), [(r + 0.1, 0), (r + 0.1, L)], 'clad', ax=(1, 0, 0), seg=40, a0=math.pi, a1=2 * math.pi, heat='dry_j')
        for ex in (x - L / 2, x + L / 2):
            emit(g_lathe((ex, y, z), [(0.0, 0), (r + 0.1, 0)], (1, 0, 0), 40, a0=math.pi, a1=2 * math.pi), 'clad')
        # vapour dome with bag filter and the vapour line, charge nozzle
        lathe((x - 0.8, y, z + r), [(0.45, 0), (0.45, 0.9), (0.38, 1.0), (0.0, 1.05)], 'ss', seg=24)
        lathe((x + 0.9, y, z + r), [(0.22, 0), (0.22, 0.45), (0.3, 0.5)], 'ss', seg=16)
        pipe([(x - 0.8, y, z + r + 1.05), (x - 0.8, y, 4.2), (x - 3.4, y, 4.2)], 0.08, 'ss', seg=10, bend=0.3)
        for sx in (-1.2, 0.0, 1.2):
            lathe((x + sx, y, z), [(r + 0.1, 0), (r + 0.14, 0.02), (r + 0.14, 0.1), (r + 0.1, 0.12)], 'clad', ax=(1, 0, 0), seg=40, a0=math.pi, a1=2 * math.pi)
    with ctx(asset=asset, cut='inner'):
        # product bed (powder) filling the lower part of the shell
        k = 20
        verts, faces = [], []
        span = math.acos(0.25)
        for side in (0, 1):
            xx = x - L / 2 + 0.02 + side * (L - 0.04)
            for i in range(k + 1):
                t = -math.pi / 2 - span + 2 * span * i / k
                verts.append(V((xx, y + math.cos(t) * (r - 0.02), z + math.sin(t) * (r - 0.02))))
        for i in range(k):
            faces.append((i, i + 1, k + 2 + i, k + 1 + i))
        faces.append((0, k + 1, 2 * k + 1, k))           # flat top of the bed
        faces.append(tuple(range(k, -1, -1)))
        faces.append(tuple(range(k + 1, 2 * k + 2)))
        emit((verts, faces, None), 'powder', heat='dry')
    with ctx(asset=asset, cut='inner', spin='x:0.8', origin=(x, y, z), name=f'{asset}.paddles'):
        cyl((x - L / 2 - 0.1, y, z), (x + L / 2 + 0.1, y, z), 0.12, 'ss', seg=14)
        for i in range(9):
            px = x - L / 2 + 0.35 + i * (L - 0.7) / 8
            t = i * 0.7
            for s in (0, math.pi):
                tt = t + s
                c = V((px, y + math.cos(tt) * (r * 0.5), z + math.sin(tt) * (r * 0.5)))
                R = Matrix.Rotation(tt, 3, 'X') @ Matrix.Rotation(math.radians(25), 3, 'Z')
                emit(g_obox(c, (0.06, r * 0.75, 0.04), R), 'ss')
                emit(g_obox(c + V((0, math.cos(tt) * r * 0.36, math.sin(tt) * r * 0.36)), (0.32, 0.05, 0.26), Matrix.Rotation(tt, 3, 'X')), 'ss')


# ---------------------------------------------------------------- pipe rack and utility lines
def rack():
    with ctx(unit='block', asset=None):
        for x in range(-32, 23, 6):
            for y in (RACK_Y0, RACK_Y1):
                box((x, y, 0), (0.35, 0.35, 8.6), 'struct', bevel=0.02)
                box((x, y, 0), (0.7, 0.7, 0.3), 'concrete', bevel=0.03)
            for z in (6.0, 8.2):
                box((x, (RACK_Y0 + RACK_Y1) / 2, z - 0.3), (0.3, RACK_Y1 - RACK_Y0 + 0.6, 0.3), 'struct', bevel=0)
        for z in (6.0, 8.2):
            for y in (RACK_Y0, RACK_Y1):
                box((-5, y, z - 0.25), (56, 0.22, 0.25), 'struct', bevel=0)
        # cable tray on the top tier
        box((-5, RACK_Y1 - 0.2, 8.25), (56, 0.6, 0.1), 'grating', bevel=0)


def drop(x, y_in, zr, zv, path_end, r, mat, **kw):
    """Line from the rack (x, RACK_Y0.., zr) into the building and down to a point."""
    pipe([(x, y_in, zr), (x, BY1 - 0.8, zr), (x, BY1 - 0.8, zv)] + path_end, r, mat, seg=10, bend=0.35, **kw)


def utilities():
    # --- chilled brine plant
    with ctx(unit='util', asset='CHB-01'):
        cx, cy = -24.0, 16.0
        box((cx, cy, 0), (9.0, 4.2, 0.25), 'concrete', bevel=0.04)
        box((cx, cy, 0.25), (8.0, 3.2, 0.3), 'dark', bevel=0.03)
        hvessel((cx, cy - 0.8, 1.3), 5.4, 0.48, 'clad', heat='brine', floor=0.55)          # evaporator (brine)
        hvessel((cx, cy + 0.8, 1.3), 5.4, 0.48, 'steel', heat='cwr', floor=0.55)           # condenser
        for sx in (-1.6, 1.6):
            box((cx + sx, cy, 2.0), (1.8, 0.9, 0.8), 'teal', bevel=0.08)       # screw compressors
            motor((cx + sx + 0.95, cy, 2.4), (1, 0, 0), 1.0, 0.32, 'teal')
        lathe((cx - 3.0, cy, 1.9), [(0.0, 0), (0.42, 0.05), (0.42, 1.6), (0.0, 1.7)], 'steel', seg=20)    # oil separator
        box((cx + 3.6, cy - 1.4, 0.55), (0.9, 0.5, 1.9), 'panel', bevel=0.03)
        lathe((-30.2, 15.8, 0.3), [(0.0, 0), (1.1, 0), (1.1, 2.6), (0.0, 2.7)], 'clad', seg=28, heat='brine')   # brine tank
        for k in range(2):
            pump((-29.0 + k * 1.4, 13.4, 0.2), math.pi / 2, 0.8)
        # canopy
        for (x, y) in ((cx - 4.5, cy - 2.2), (cx + 4.5, cy - 2.2), (cx - 4.5, cy + 2.2), (cx + 4.5, cy + 2.2)):
            box((x, y, 0), (0.25, 0.25, 4.6), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((cx, cy, 4.6), (9.6, 5.0, 0.15), 'roof', bevel=0.02)
        # brine supply / return to the reactors and the crystalliser
        pipe([(-29.0, 13.0, 1.0), (-29.0, 12.6, 1.0), (-29.0, RACK_Y0 + 0.5, 6.25), (-26.6, RACK_Y0 + 0.5, 6.25)], 0.11, 'clad', seg=10, bend=0.5, flow='chw', heat='brine')
        for x in (-26.0, -18.0):
            pipe([(x - 0.6, RACK_Y0 + 0.5, 6.25), (x - 0.6, 7.2, 6.25), (x - 0.6, 7.2, 5.6), (x, 2.3, 5.6), (x, 2.3, 4.2), (x, 1.95, 4.2)], 0.07, 'clad', seg=10, bend=0.35, flow='chw', heat='brine')
        pipe([(-26.6, RACK_Y0 + 0.5, 6.25), (9.4, RACK_Y0 + 0.5, 6.25)], 0.11, 'clad', seg=10, flow='chw', heat='brine')
        pipe([(9.4, RACK_Y0 + 0.5, 6.25), (9.4, 7.2, 6.25), (9.4, 7.2, 6.0), (10.0, 2.5, 6.0), (10.0, 2.5, 4.25), (10.0, 2.05, 4.25)], 0.07, 'clad', seg=10, bend=0.35, flow='chw', heat='brine')
        pipe([(-26.0, RACK_Y0 + 0.9, 6.25), (9.0, RACK_Y0 + 0.9, 6.25)], 0.1, 'clad', seg=10)
    # --- cooling tower, two cells, and the CW pumps
    with ctx(unit='util', asset='CT-01'):
        box((-10.0, 16.4, 0), (9.6, 5.2, 0.9), 'concrete2', bevel=0.04)                    # basin
        box((-10.0, 16.4, 0.85), (9.2, 4.8, 0.05), 'cwater', bevel=0)
        for i, (x, y) in enumerate(CT_CELLS):
            # casing walls as covers (the ones facing the camera open to show the fill)
            for (c, s, n) in (((x, y - 2.2, 2.8), (4.2, 0.1, 2.0), (0, -1, 0)), ((x, y + 2.2, 2.8), (4.2, 0.1, 2.0), (0, 1, 0)),
                              ((x + (2.1 if i else -2.1), y, 2.8), (0.1, 4.4, 2.0), (1 if i else -1, 0, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(c, s, 'frp', bevel=0)
                    for k in range(5):
                        if abs(n[1]) > 0.5:
                            box((x - 1.8 + k * 0.9, c[1] + n[1] * 0.07, 2.8), (0.08, 0.06, 2.0), 'frp', bevel=0)
                        else:
                            box((c[0] + n[0] * 0.07, y - 1.8 + k * 0.9, 2.8), (0.06, 0.08, 2.0), 'frp', bevel=0)
            # air inlet louvres
            for (yy, n) in ((y - 2.2, -1), (y + 2.2, 1)):
                for k in range(6):
                    box((x, yy + n * 0.05, 1.0 + k * 0.3), (4.1, 0.25, 0.04), 'frp', bevel=0)
            box((x, y, 4.8), (4.4, 4.6, 0.15), 'frp', bevel=0.02)                          # fan deck
            lathe((x, y, 4.95), [(1.7, 0), (1.62, 0.3), (1.62, 1.4), (1.8, 1.7)], 'frp', seg=36)   # fan stack
            handrail((x - 2.2, y - 2.3), (x + 2.2, y - 2.3), 4.95)
            with ctx(spin='y:2.6', origin=(x, y, 5.6), name=f'CT-01.fan{i}'):
                cyl((x, y, 5.45), (x, y, 5.75), 0.25, 'dark', seg=14)
                for k in range(6):
                    t = k * math.pi / 3
                    R = Matrix.Rotation(t, 3, 'Z') @ Matrix.Rotation(math.radians(12), 3, 'X')
                    emit(g_obox((x + math.cos(t) * 0.85, y + math.sin(t) * 0.85, 5.6), (1.3, 0.28, 0.03), R), 'dark')
            box((x, y, 4.95), (0.5, 0.5, 0.4), 'blue', bevel=0.03)
            with ctx(cut='inner'):
                box((x, y, 1.8), (4.0, 4.2, 1.6), 'fill', bevel=0, heat='tower')                 # fill pack
                box((x, y, 3.9), (4.0, 4.2, 0.25), 'frp', bevel=0)                               # drift eliminator
                for k in range(4):
                    cyl((x - 1.6 + k * 1.05, y - 2.0, 3.55), (x - 1.6 + k * 1.05, y + 2.0, 3.55), 0.06, 'pipe_w', seg=8)
        for k in range(2):
            pump((-13.4 + k * 2.2, 13.0, 0.2), math.pi / 2, 0.9, 'teal')
        pipe([(-13.4, 13.0, 1.4), (-13.4, RACK_Y0 + 0.3, 1.4), (-13.4, RACK_Y0 + 0.3, 8.45), (6.0, RACK_Y0 + 0.3, 8.45)], 0.13, 'pipe_w', seg=12, bend=0.5, flow='cw', heat='cw')
        drop(6.0, RACK_Y0 + 0.3, 8.45, Z3 + 1.0, [(6.0, 6.8, Z3 + 1.0), (5.4, 6.8, Z3 + 1.0)], 0.09, 'pipe_w', flow='cw', heat='cw')
        pipe([(5.8, RACK_Y0 + 0.75, 8.45), (-8.0, RACK_Y0 + 0.75, 8.45), (-8.0, 14.6, 8.45), (-8.0, 14.6, 3.6), (-9.0, 15.8, 3.6)], 0.13, 'pipe_w', seg=12, bend=0.5, flow='cw', heat='cwr')
    # --- boiler house: packaged fire-tube boiler inside, stack through the roof
    with ctx(unit='util', asset='BLR-01'):
        bx, by = 4.0, 16.6
        box((bx, by, 0), (8.4, 5.4, 0.2), 'concrete', bevel=0.03)
        walls = (((bx, by - 2.6, 0.2), (8.0, 0.2, 4.8), (0, -1, 0)), ((bx, by + 2.6, 0.2), (8.0, 0.2, 4.8), (0, 1, 0)),
                 ((bx - 4.0, by, 0.2), (0.2, 5.4, 4.8), (-1, 0, 0)), ((bx + 4.0, by, 0.2), (0.2, 5.4, 4.8), (1, 0, 0)))
        for (c, s, n) in walls:
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'wall', bevel=0.02)
                if n[1] < 0:
                    box((bx - 2.2, c[1] - 0.12, 0.2), (2.6, 0.06, 3.4), 'wall2', bevel=0)   # roller shutter
                    box((bx + 2.0, c[1] - 0.12, 2.8), (2.4, 0.05, 1.0), 'glass', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((bx, by, 5.0), (8.8, 5.8, 0.3), 'roof', bevel=0.04)
        hvessel((bx - 0.2, by, 1.65), 4.6, 1.05, 'clad', heat='boiler', floor=0.2)
        box((bx - 3.1, by, 0.6), (1.0, 1.4, 2.2), 'red', bevel=0.06)                      # burner and FD fan
        box((bx + 2.5, by, 0.6), (0.7, 2.2, 2.4), 'steel', bevel=0.04)                   # rear smoke box
        lathe((bx + 0.6, by, 2.7), [(0.3, 0), (0.3, 0.5), (0.4, 0.55), (0.4, 0.65)], 'steel', seg=16)   # steam stop valve
        cyl((bx - 1.5, by - 1.25, 0.8), (bx - 1.5, by - 1.25, 2.4), 0.15, 'glass', seg=10)              # level gauge
        lathe((bx - 2.4, by + 1.9, 0.2), [(0.0, 0), (0.55, 0), (0.55, 1.8), (0.0, 1.9)], 'white', seg=20)   # feed water tank
        pipe([(bx + 2.5, by, 3.0), (bx + 2.5, by + 0.6, 3.3), (6.5, 17.4, 4.2)], 0.4, 'steel', seg=16, bend=0.6, heat='flue')
    with ctx(unit='util', asset='BLR-01'):
        lathe((6.5, 17.4, 4.0), [(0.45, 0), (0.42, 10.5), (0.5, 10.6), (0.5, 11.0)], 'steel', seg=20, heat='flue')
        for zz in (8.0, 12.0):
            lathe((6.5, 17.4, zz), [(0.44, 0), (0.48, 0.05), (0.48, 0.2), (0.44, 0.25)], 'red', seg=20)
        # steam main to the rack and the jackets of R-203 and the dryers
        pipe([(bx + 0.6, by, 3.35), (bx + 0.6, by, 4.6), (bx + 0.6, 14.4, 4.6), (bx + 0.6, RACK_Y0 + 1.6, 8.45), (-6.6, RACK_Y0 + 1.6, 8.45)], 0.09, 'clad', seg=10, bend=0.5, flow='steam', heat='steam')
        pipe([(-6.6, RACK_Y0 + 1.6, 8.45), (-6.6, 7.2, 8.45), (-6.6, 7.2, 7.2), (-6.0, 2.6, 7.2), (-6.0, 2.6, 4.3), (-6.0, 2.15, 4.3)], 0.06, 'clad', seg=10, bend=0.35, flow='steam', heat='steam')
        pipe([(bx + 0.6, RACK_Y0 + 1.6, 8.45), (16.6, RACK_Y0 + 1.6, 8.45)], 0.09, 'clad', seg=10, flow='steam', heat='steam')
        drop(16.6, RACK_Y0 + 1.6, 8.45, 4.0, [(16.6, 4.6, 4.0), (16.6, 3.6, 2.6)], 0.05, 'clad', flow='steam', heat='steam')
    # --- nitrogen: PSA towers, air compressor, receiver
    with ctx(unit='util', asset='N2-01'):
        box((16.2, 16.4, 0), (7.4, 4.4, 0.25), 'concrete', bevel=0.03)
        for x in (14.0, 15.6):
            lathe((x, 16.6, 0.25), [(0.0, 0), (0.5, 0.15), (0.55, 0.45), (0.55, 3.0), (0.5, 3.3), (0.0, 3.45)], 'white', seg=24)
            for k in range(3):
                t = k * 2 * math.pi / 3
                box((x + math.cos(t) * 0.5, 16.6 + math.sin(t) * 0.5, 0.25), (0.1, 0.1, 0.5), 'dark', bevel=0)
        pipe([(14.0, 16.6, 3.7), (14.0, 16.6, 4.0), (15.6, 16.6, 4.0), (15.6, 16.6, 3.7)], 0.05, 'steel', seg=8, bend=0.15)
        box((14.8, 17.8, 0.25), (1.6, 0.5, 1.8), 'panel', bevel=0.03)
        lathe((18.4, 16.6, 0.25), [(0.0, 0), (0.75, 0.25), (0.85, 0.55), (0.85, 3.2), (0.75, 3.55), (0.0, 3.8)], 'white', seg=28)   # N2 receiver
        box((16.8, 14.9, 0.25), (2.4, 1.3, 1.6), 'blue', bevel=0.08)            # air compressor package
        box((16.8, 14.9, 1.85), (2.2, 1.1, 0.12), 'dark', bevel=0.02)
        pipe([(18.4, 15.8, 2.4), (18.4, 15.0, 2.4), (18.4, RACK_Y0 + 1.2, 6.25), (-28.0, RACK_Y0 + 1.2, 6.25)], 0.05, 'pipe_n', seg=8, bend=0.5, flow='gas')
        for x in (-28.2, -20.2):
            pipe([(x, RACK_Y0 + 1.2, 6.25), (x, 7.2, 6.25), (x, 7.2, 13.6), (x, 3.9, 13.6), (x, 3.9, 13.0)], 0.035, 'pipe_n', seg=8, bend=0.3, flow='gas')
    # --- power: transformer yard and the switch room with the MCC line-up
    with ctx(unit='power', asset='MDB-01'):
        tx, ty = 26.0, 16.4
        box((tx, ty, 0), (4.6, 3.6, 0.3), 'concrete', bevel=0.04)
        box((tx, ty, 0.3), (2.2, 1.5, 1.9), 'xfmr', bevel=0.06)
        for k in range(6):
            for yy in (ty - 0.85, ty + 0.85):
                box((tx - 0.9 + k * 0.36, yy, 0.45), (0.05, 0.4, 1.6), 'xfmr', bevel=0)
        cyl((tx - 0.9, ty + 0.4, 2.55), (tx + 0.5, ty + 0.4, 2.55), 0.26, 'xfmr', seg=16)
        for x in (-0.5, 0.0, 0.5):
            lathe((tx + x, ty - 0.35, 2.2), [(0.08, 0)] + [(0.13 if k % 2 else 0.09, 0.08 + k * 0.08) for k in range(7)] + [(0.04, 0.66)], 'porcelain', seg=10)
        # fence
        for (p0, p1) in (((tx - 2.6, ty - 2.2), (tx + 2.6, ty - 2.2)), ((tx - 2.6, ty + 2.2), (tx + 2.6, ty + 2.2)), ((tx - 2.6, ty - 2.2), (tx - 2.6, ty + 2.2))):
            n = int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 1.3)
            for i in range(n + 1):
                t = i / n
                cyl((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, 0), (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, 2.0), 0.03, 'steel', seg=6)
            for hh in (1.0, 2.0):
                cyl((p0[0], p0[1], hh), (p1[0], p1[1], hh), 0.02, 'steel', seg=4)
        sx, sy = 32.6, 16.4
        box((sx, sy, 0), (7.6, 4.6, 0.3), 'concrete', bevel=0.03)
        for (c, s, n) in (((sx, sy - 2.15, 0.3), (7.2, 0.15, 3.6), (0, -1, 0)), ((sx, sy + 2.15, 0.3), (7.2, 0.15, 3.6), (0, 1, 0)),
                          ((sx - 3.6, sy, 0.3), (0.15, 4.3, 3.6), (-1, 0, 0)), ((sx + 3.6, sy, 0.3), (0.15, 4.3, 3.6), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'wall', bevel=0.02)
                if n[1] < 0:
                    box((sx + 2.2, c[1] - 0.09, 0.3), (1.6, 0.05, 2.4), 'steel', bevel=0)
                    box((sx - 1.4, c[1] - 0.09, 2.2), (2.6, 0.05, 0.8), 'glass', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((sx, sy, 3.9), (7.8, 4.8, 0.25), 'roof', bevel=0.03)
        for k in range(7):
            box((sx - 2.7 + k * 0.82, sy + 1.2, 0.3), (0.78, 0.8, 2.2), 'panel', bevel=0.02)
            box((sx - 2.7 + k * 0.82, sy + 0.78, 1.6), (0.3, 0.04, 0.2), 'glass', bevel=0)
        box((tx + 1.8, ty, 2.0), (1.6, 0.5, 0.4), 'steel', bevel=0.02)          # bus duct
        box((sx - 4.5, sy, 0.3), (0.8, 0.4, 0.3), 'dark', bevel=0)
        # cable tray up to the rack
        box((22.0, 13.0, 0.2), (0.6, 6.0, 0.1), 'grating', bevel=0)
    # --- QC laboratory
    with ctx(unit='qc', asset='QC-01'):
        qx, qy = 40.0, 0.0
        box((qx, qy, 0), (10.2, 8.2, 0.35), 'concrete', bevel=0.04)
        walls = (((qx, qy - 3.6, 0.35), (9.4, 0.2, 3.7), (0, -1, 0)), ((qx, qy + 3.6, 0.35), (9.4, 0.2, 3.7), (0, 1, 0)),
                 ((qx - 4.6, qy, 0.35), (0.2, 7.2, 3.7), (-1, 0, 0)), ((qx + 4.6, qy, 0.35), (0.2, 7.2, 3.7), (1, 0, 0)))
        for (c, s, n) in walls:
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'white', bevel=0.02)
                if abs(n[1]) > 0.5:
                    for k in range(4):
                        box((qx - 3.3 + k * 2.2, c[1] + n[1] * 0.11, 1.5), (1.5, 0.05, 1.3), 'glass', bevel=0)
                if n[0] < 0:
                    box((c[0] - 0.11, qy - 1.6, 0.35), (0.05, 1.4, 2.4), 'glass', bevel=0)
                    box((c[0] - 1.0, qy - 1.6, 2.9), (1.8, 2.2, 0.12), 'white', bevel=0.02)   # entrance canopy
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((qx, qy, 4.05), (10.0, 7.8, 0.3), 'white', bevel=0.04)
            for k in range(3):
                box((qx - 3 + k * 3, qy + 2.2, 4.35), (1.2, 0.8, 0.7), 'steel', bevel=0.05)   # AHU / AC units
            box((qx + 3.5, qy - 2.0, 4.35), (0.6, 0.6, 1.4), 'steel', bevel=0.03)          # fume hood exhaust
        # inside: benches with instruments, fume hoods along the back wall
        for k in range(2):
            box((qx - 0.6, qy - 1.6 + k * 2.4, 0.35), (6.4, 0.9, 0.9), 'bench', bevel=0.02)
            for j in range(4):
                box((qx - 3.0 + j * 1.6, qy - 1.6 + k * 2.4, 1.25), (0.55, 0.45, 0.45), 'panel' if j % 2 else 'dark', bevel=0.03)
        for j in range(3):
            box((qx - 2.8 + j * 2.0, qy + 3.0, 0.35), (1.6, 0.9, 2.3), 'steel', bevel=0.03)
            box((qx - 2.8 + j * 2.0, qy + 2.54, 1.1), (1.4, 0.03, 0.9), 'glass', bevel=0)


# ---------------------------------------------------------------- site: tank farm, roads, buildings, trees
def tree(at, s=1.0, alt=False):
    x, y = at
    with ctx(unit='site', asset=None):
        cyl((x, y, 0), (x, y, 2.0 * s), 0.2 * s, 'trunk', seg=6)
        emit(g_icosphere((x, y, 3.3 * s), 1.7 * s, 1, 1.15), 'foliage2' if alt else 'foliage')
        emit(g_icosphere((x + 0.5 * s, y - 0.4 * s, 4.4 * s), 1.1 * s, 1, 1.1), 'foliage2' if not alt else 'foliage')


def tree_row(p0, p1, step):
    n = int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / step)
    for i in range(n + 1):
        t = i / max(1, n)
        tree((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t), 0.9 + 0.15 * math.sin(i * 2.1), i % 2 == 1)


def car(at, rot, col):
    with xf((at[0], at[1], 0), rot):
        box((0, 0, 0.25), (4.2, 1.8, 0.75), col, bevel=0.2, segs=2)
        box((-0.2, 0, 1.0), (2.3, 1.6, 0.6), 'glass', bevel=0.15)
        for dx in (-1.35, 1.35):
            for dy in (-0.82, 0.82):
                cyl((dx, dy, 0.33), (dx, dy * 1.12, 0.33), 0.33, 'rubber', seg=10)


def site():
    with ctx(unit='site', asset=None):
        emit(g_box((5, 2, -0.3), (150, 110, 0.3), 0), 'lawn')
        for (p0, p1, w) in (((-62, -28), (72, -28), 7), ((-62, 30), (72, 30), 6), ((-52, -40), (-52, 46), 6), ((62, -40), (62, 46), 6)):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            emit(g_box((cx, cy, 0), (max(w, abs(p1[0] - p0[0]) + w), max(w, abs(p1[1] - p0[1]) + w), 0.06), 0), 'asphalt')
        emit(g_box((5, 1, 0), (100, 48, 0.08), 0), 'paving')
        for x in range(-40, 50, 4):        # centre line on the main road
            box((x, -28, 0.06), (2.0, 0.15, 0.01), 'white', bevel=0)
        # solvent tank farm in a bund: toluene, recovered toluene, CAC, xylidine
        box((42, -16, 0), (24, 13, 0.1), 'concrete2', bevel=0)
        for (c, s) in (((42, -22.5, 0.1), (24, 0.3, 1.0)), ((42, -9.5, 0.1), (24, 0.3, 1.0)), ((30, -16, 0.1), (0.3, 13, 1.0)), ((54, -16, 0.1), (0.3, 13, 1.0))):
            box(c, s, 'concrete', bevel=0.02)
        for i, (x, y, r, h, m) in enumerate(((34.5, -16, 2.2, 7.5, 'white'), (40.5, -16, 2.2, 7.5, 'white'), (46.5, -16, 1.8, 6.0, 'white'), (51.2, -16, 1.6, 5.5, 'clad'))):
            lathe((x, y, 0.1), [(r + 0.2, 0), (r + 0.2, 0.4), (r, 0.4), (r, h), (r * 0.8, h + 0.35), (0.0, h + 0.6)], m, seg=40)
            for k in range(4):
                lathe((x, y, 0.5 + k * h / 4), [(r + 0.02, 0), (r + 0.02, 0.06)], 'steel', seg=40)
            # spiral-ish stair and top handrail
            lathe((x, y, h + 0.1), [(r * 0.95, 0), (r * 0.95, 0.9)], 'yellow', seg=24, a0=-0.5, a1=1.2)
            for k in range(8):
                t = -math.pi / 2 - k * 0.12
                box((x + math.cos(t) * (r + 0.5), y + math.sin(t) * (r + 0.5), k * h / 8), (0.8, 0.3, 0.05), 'grating', bevel=0)
            box((x, y - r - 0.1, 0.8), (0.4, 0.2, 0.6), 'steel', bevel=0.02)                 # level gauge
            cyl((x + 0.6, y, h + 0.4), (x + 0.6, y, h + 1.0), 0.08, 'steel', seg=8)           # breather / flame arrestor
        pipe([(34.5, -13.6, 0.6), (34.5, -10.5, 0.6), (34.5, -10.5, 2.0), (26.0, -10.5, 2.0), (26.0, -8.6, 2.0)], 0.07, 'ss', seg=8, bend=0.3)
        pipe([(40.5, -13.6, 0.8), (40.5, -10.8, 0.8), (40.5, -10.8, 2.3), (27.0, -10.8, 2.3), (27.0, -8.6, 2.3)], 0.07, 'ss', seg=8, bend=0.3)
        for k in range(3):
            pump((36.0 + k * 3.0, -11.3, 0.1), 0.0, 0.7)
        # tanker unloading bay with a road tanker
        box((42, -25.0, 0), (20, 4, 0.07), 'concrete', bevel=0)
        with xf((44, -25.0, 0)):
            box((0, 0, 0.5), (11, 2.4, 0.4), 'dark', bevel=0.04)
            box((4.4, 0, 0.9), (2.2, 2.4, 2.3), 'white', bevel=0.15)
            box((5.4, 0, 2.2), (0.08, 2.0, 0.8), 'glass', bevel=0)
            lathe((-4.6, 0, 2.1), [(0.0, -0.3), (1.1, 0), (1.1, 7.2), (0.0, 7.5)], 'ss', ax=(1, 0, 0), seg=24)
            for dx in (-4, -2.8, 3.8):
                cyl((dx, -1.1, 0.5), (dx, 1.1, 0.5), 0.5, 'rubber', seg=12)
        # scrubber for the vents, next to the building
        lathe((33.0, -5.0, 0.2), [(0.0, 0), (0.7, 0), (0.7, 6.5), (0.4, 7.0), (0.15, 7.2), (0.15, 8.5)], 'frp', seg=24)
        box((33.0, -5.0, 0), (2.2, 2.2, 0.2), 'concrete', bevel=0.02)
        pump((34.6, -5.0, 0.2), math.pi / 2, 0.7)
        # admin block, workshop and warehouse
        for (x0, y0, x1, y1, h, m) in ((-48, -24, -36, -16, 7, 'wall'), (-48, 14, -36, 24, 6, 'wall2'), (36, 8, 56, 22, 9, 'wall')):
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            box((cx, cy, 0), (x1 - x0, y1 - y0, h), m, bevel=0.1)
            box((cx, cy, h), (x1 - x0 + 0.4, y1 - y0 + 0.4, 0.4), 'roof', bevel=0.05)
            z = 1.4
            while z < h - 1:
                box((cx, y0 - 0.03, z), (x1 - x0 - 2, 0.08, 1.2), 'glass', bevel=0)
                z += 3.0
        box((46, 7.96, 0), (5, 0.1, 4.5), 'wall2', bevel=0)               # warehouse dock door
        # parking and gate
        emit(g_box((-28, -24, 0), (20, 6, 0.08), 0), 'asphalt')
        cols = ['white', 'blue', 'steel', 'red', 'white', 'dark', 'steel']
        for k in range(7):
            car((-36 + k * 2.6, -24), math.pi / 2, cols[k])
        box((-58, -26, 0), (2.4, 2.4, 3), 'wall', bevel=0.06)
        box((-58, -26, 3), (3.0, 3.0, 0.3), 'roof', bevel=0.04)
        # lamp posts
        for k in range(7):
            x = -40 + k * 16
            cyl((x, -24.2, 0), (x, -24.2, 8), 0.1, 'steel', seg=6)
            box((x, -24.8, 7.9), (0.35, 1.5, 0.18), 'steel', bevel=0)
        tree_row((-60, -34), (70, -34), 10)
        tree_row((-60, 36), (70, 36), 10)
        tree_row((-58, -20), (-58, 30), 10)
        tree_row((68, -20), (68, 30), 10)
        for at in ((-46, -12), (-44, 4), (-46, 10), (24, -18), (20, -24), (12, -24), (58, 2), (58, -8)):
            tree(at)


def build():
    mats()
    site()
    reaction()
    distillation()
    isolation()
    rack()
    utilities()
    building()     # last: the floors take the vessel openings collected above


VIEWS = {
    'overview': ((-62, -70, 48), (-2, 2, 4), 30),
    'reactors': ((-22.5, -9.5, 9.0), (-18, 0, 5.0), 30),
    'dist': ((-14, -22, 18), (0, 2, 8), 30),
    'iso': ((4, -20, 12), (14, 0, 3), 30),
    'util': ((-16, 44, 26), (-4, 14, 2), 30),
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = args[args.index('--out') + 1] if '--out' in args else 'chemicals.glb'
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
        render.VIEWS = VIEWS
        render.previews(objs, renders, args)


if __name__ == '__main__':
    main()
