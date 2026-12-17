"""Small modelling kit for the plant twins, built on bpy + bmesh (Blender 5 as a Python module).

Geometry is collected into buckets. A bucket is one exported mesh object: same asset, material, cutaway role,
flow, heat key and (for cutaway covers) panel. Each primitive is emitted through the current transform stack and
the current asset context, so the plant code reads like the old JS twin: box(), cyl(), lathe(), pipe(), duct().

Coordinates are the twin's: metres, x along the plant, y across, z up. The glTF exporter turns them to y-up.
Custom properties on each object (asset, unit, cutaway, flow, heat, n, spin) go to glTF extras for the viewer.
"""
import math
from contextlib import contextmanager

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

V = Vector

# ---------------------------------------------------------------- materials
MATS = {}


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def material(name, hex_col, metal=0.0, rough=0.6, emit=None, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*srgb(hex_col), 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit[0]), 1)
        b.inputs['Emission Strength'].default_value = emit[1]
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    MATS[name] = m
    return m


# ---------------------------------------------------------------- buckets and context
BUCKETS = {}
_stack = [Matrix.Identity(4)]
_ctx = [dict(asset=None, unit=None)]
_panel_id = [0]


class Bucket:
    def __init__(self, key, props):
        self.key, self.props = key, props
        self.v, self.f, self.uv = [], [], []
        self.origin = props.pop('_origin', None)


@contextmanager
def xf(at=(0, 0, 0), rot=0.0, s=1.0):
    """Push a transform: translate to at, rotate about z by rot, uniform scale s."""
    m = Matrix.Translation(V(at)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(s, 4)
    _stack.append(_stack[-1] @ m)
    try:
        yield
    finally:
        _stack.pop()


@contextmanager
def ctx(**kw):
    """Set asset / unit (and any default bucket props) for everything emitted inside."""
    d = dict(_ctx[-1]); d.update(kw)
    _ctx.append(d)
    try:
        yield
    finally:
        _ctx.pop()


def new_panel():
    _panel_id[0] += 1
    return _panel_id[0]


def emit(geom, mat, **kw):
    """Add a geometry (verts, faces, uvs) to its bucket. kw: asset, unit, cut ('cover'|'inner'), flow, heat,
    panel (cover panel id), n (outward normal of a cover panel, twin coords), spin ('z:0.5'), origin, name."""
    verts, faces, uvs = geom
    props = dict(_ctx[-1]); props.update(kw)
    M = _stack[-1]
    origin = props.pop('origin', None)
    if origin is not None:
        origin = M @ V(origin)
    nrm = props.pop('n', None)
    if nrm is not None:
        nrm = (M.to_3x3() @ V(nrm)).normalized()
    key = (props.get('asset'), props.get('unit'), mat, props.get('cut'), props.get('flow'), props.get('heat'),
           props.get('panel'), props.get('spin'), props.get('name'))
    b = BUCKETS.get(key)
    if b is None:
        p = {k: v for k, v in props.items() if v is not None}
        p['_mat'] = mat
        if origin is not None:
            p['_origin'] = origin
        if nrm is not None:
            p['n'] = nrm
        b = BUCKETS[key] = Bucket(key, p)
    o = len(b.v)
    b.v.extend(M @ V(x) for x in verts)
    b.f.extend(tuple(i + o for i in f) for f in faces)
    if uvs is None:
        b.uv.extend([[(0.0, 0.0)] * len(f) for f in faces])
    else:
        b.uv.extend(uvs)


# ---------------------------------------------------------------- geometry builders (return verts, faces, uvs)
def _bm_geom(bm):
    bm.verts.index_update()
    verts = [v.co.copy() for v in bm.verts]
    faces = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return verts, faces, None


def g_box(c, s, bevel=0.0, rotz=0.0, segs=1):
    """Box with its base centred on c (x, y, z bottom), size s, optional chamfer."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=V(s), verts=bm.verts)
    if bevel > 0:
        bw = min(bevel, min(s) * 0.45)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bw, offset_type='OFFSET', profile_type='SUPERELLIPSE',
                        segments=segs, profile=0.5, affect='EDGES', clamp_overlap=True)
    m = Matrix.Translation(V((c[0], c[1], c[2] + s[2] / 2))) @ Matrix.Rotation(rotz, 4, 'Z')
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    return _bm_geom(bm)


def _frame(ax):
    ax = V(ax).normalized()
    ref = V((0, 0, 1)) if abs(ax.z) < 0.9 else V((1, 0, 0))
    u = ax.cross(ref).normalized()
    w = ax.cross(u).normalized()
    return ax, u, w


def g_lathe(o, prof, ax=(0, 0, 1), seg=24, cap0=False, cap1=False, a0=0.0, a1=2 * math.pi, phase=0.0):
    """Surface of revolution. prof: [(r, h)] along the axis from o. a0..a1: partial sweep (open)."""
    ax, u, w = _frame(ax)
    o = V(o)
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    n = seg if full else max(2, int(round(seg * (a1 - a0) / (2 * math.pi)))) + 1
    verts, faces, uvs = [], [], []
    for (r, h) in prof:
        for j in range(n):
            t = phase + a0 + (a1 - a0) * j / (seg if full else n - 1)
            verts.append(o + ax * h + (u * math.cos(t) + w * math.sin(t)) * r)
    m = len(prof)
    cols = n if full else n - 1
    for i in range(m - 1):
        for j in range(cols):
            j2 = (j + 1) % n
            faces.append((i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j))
            uvs.append([(j / cols, i), ((j + 1) / cols, i), ((j + 1) / cols, i + 1), (j / cols, i + 1)])
    if full:
        if cap0 and prof[0][0] > 1e-4:
            faces.append(tuple(reversed(range(0, n)))); uvs.append([(0, 0)] * n)
        if cap1 and prof[-1][0] > 1e-4:
            faces.append(tuple(range((m - 1) * n, m * n))); uvs.append([(0, 0)] * n)
    return verts, faces, uvs


def g_cyl(p0, p1, r, seg=16, caps=True, phase=0.0):
    p0, p1 = V(p0), V(p1)
    d = p1 - p0
    return g_lathe(p0, [(r, 0), (r, d.length)], ax=d, seg=seg, cap0=caps, cap1=caps, phase=phase)


def _fillet(path, rad, steps=6):
    pts = [V(p) for p in path]
    if len(pts) < 3 or rad <= 0:
        return pts
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        p0, p1, p2 = out[-1], pts[i], pts[i + 1]
        a, b = (p1 - p0), (p2 - p1)
        la, lb = a.length, b.length
        if la < 1e-6 or lb < 1e-6:
            continue
        d0, d1 = a / la, b / lb
        cosang = max(-1.0, min(1.0, d0.dot(d1)))
        theta = math.acos(cosang)
        if theta < 1e-3:
            out.append(p1); continue
        t = min(rad * math.tan(theta / 2), la * 0.48, lb * 0.48)
        s, e = p1 - d0 * t, p1 + d1 * t
        k = max(2, int(steps * theta / (math.pi / 2)) + 1)
        for j in range(k + 1):
            q = j / k
            out.append(s * (1 - q) ** 2 + p1 * 2 * q * (1 - q) + e * q * q)
    out.append(pts[-1])
    # drop duplicates
    res = [out[0]]
    for p in out[1:]:
        if (p - res[-1]).length > 1e-4:
            res.append(p)
    return res


def g_sweep(path, r, seg=12, bend=None, phase=0.0, caps=True, uv_len=3.0, square=False, hw=None):
    """Tube (or square duct when square=True / rectangular with hw=(half_w, half_h)) along a polyline with
    rounded corners. u of the UV runs along the length (one unit per uv_len metres) for the flow stripes."""
    pts = _fillet(path, bend if bend is not None else r * 2.2)
    n = len(pts)
    tang = []
    for i in range(n):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = (pts[i + 1] - pts[i]).normalized() + (pts[i] - pts[i - 1]).normalized()
        tang.append(t.normalized())
    up = V((0, 0, 1)) if abs(tang[0].z) < 0.9 else V((1, 0, 0))
    nrm = tang[0].cross(up).normalized()
    frames = []
    for i in range(n):
        if i > 0:
            q = tang[i - 1].rotation_difference(tang[i])
            nrm = (q @ nrm)
            nrm = (nrm - tang[i] * nrm.dot(tang[i])).normalized()
        frames.append((nrm, tang[i].cross(nrm).normalized()))
    if square or hw:
        seg = 4
        phase = math.pi / 4
    verts, faces, uvs = [], [], []
    s = 0.0
    for i, p in enumerate(pts):
        if i:
            s += (p - pts[i - 1]).length
        a, b = frames[i]
        # mitre scale at corners
        sc = 1.0
        if 0 < i < n - 1:
            d0 = (pts[i] - pts[i - 1]).normalized()
            cs = d0.dot(tang[i])
            sc = 1.0 / max(0.5, cs)
        for j in range(seg):
            t = phase + 2 * math.pi * j / seg
            if hw:
                ca, sb = math.cos(t), math.sin(t)
                off = a * (hw[0] * math.copysign(1, ca)) + b * (hw[1] * math.copysign(1, sb))
            else:
                off = (a * math.cos(t) + b * math.sin(t)) * r
            verts.append(p + off * sc)
        if i:
            for j in range(seg):
                j2 = (j + 1) % seg
                i0, i1 = (i - 1) * seg, i * seg
                faces.append((i0 + j, i0 + j2, i1 + j2, i1 + j))
                u0, u1 = (s - (p - pts[i - 1]).length) / uv_len, s / uv_len
                uvs.append([(u0, j / seg), (u0, (j + 1) / seg), (u1, (j + 1) / seg), (u1, j / seg)])
    if caps:
        faces.append(tuple(reversed(range(seg)))); uvs.append([(0, 0)] * seg)
        faces.append(tuple(range((n - 1) * seg, n * seg))); uvs.append([(0, 0)] * seg)
    return verts, faces, uvs


def g_poly(pts):
    """One flat polygon (n-gon), counter-clockwise seen from its front."""
    return [V(p) for p in pts], [tuple(range(len(pts)))], None


def g_prism(base, h):
    """Extrude a ground polygon (ccw from above) by h."""
    n = len(base)
    verts = [V((x, y, z)) for x, y, z in base] + [V((x, y, z + h)) for x, y, z in base]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return verts, faces, None


def g_frustum_rect(c, s0, s1, h):
    """Rectangular hopper / transition: bottom size s0 (x, y) at c.z, top size s1 at c.z + h."""
    x, y, z = c
    b = [(x - s0[0] / 2, y - s0[1] / 2, z), (x + s0[0] / 2, y - s0[1] / 2, z), (x + s0[0] / 2, y + s0[1] / 2, z), (x - s0[0] / 2, y + s0[1] / 2, z)]
    t = [(x - s1[0] / 2, y - s1[1] / 2, z + h), (x + s1[0] / 2, y - s1[1] / 2, z + h), (x + s1[0] / 2, y + s1[1] / 2, z + h), (x - s1[0] / 2, y + s1[1] / 2, z + h)]
    verts = [V(p) for p in b + t]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return verts, faces, None


def g_icosphere(c, r, sub=1, squash=1.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=V((1, 1, squash)), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(c), verts=bm.verts)
    return _bm_geom(bm)


# ---------------------------------------------------------------- convenience emitters
def box(c, s, mat, bevel=0.05, rotz=0.0, segs=1, **kw):
    emit(g_box(c, s, bevel, rotz, segs), mat, **kw)


def cyl(p0, p1, r, mat, seg=16, caps=True, **kw):
    emit(g_cyl(p0, p1, r, seg, caps), mat, **kw)


def lathe(o, prof, mat, ax=(0, 0, 1), seg=24, cap0=False, cap1=False, **kw):
    a0, a1 = kw.pop('a0', 0.0), kw.pop('a1', 2 * math.pi)
    phase = kw.pop('phase', 0.0)
    emit(g_lathe(o, prof, ax, seg, cap0, cap1, a0, a1, phase), mat, **kw)


def pipe(path, r, mat, seg=12, bend=None, **kw):
    emit(g_sweep(path, r, seg, bend), mat, **kw)


def duct(path, w, h, mat, bend=None, **kw):
    emit(g_sweep(path, max(w, h) / 2, bend=bend if bend is not None else max(w, h) * 0.9, hw=(w / 2, h / 2)), mat, **kw)


def poly(pts, mat, **kw):
    emit(g_poly(pts), mat, **kw)


def ibeam_col(x, y, z0, z1, mat, w=0.5, **kw):
    box((x, y, z0), (w, w, z1 - z0), mat, bevel=0.03, **kw)


def beam(p0, p1, w, mat, **kw):
    """Straight square member between two points."""
    emit(g_sweep([p0, p1], w / 2, square=True, caps=True), mat, **kw)


# ---------------------------------------------------------------- build objects
def build_objects(collection):
    objs = []
    for i, b in enumerate(BUCKETS.values()):
        if not b.f:
            continue
        p = b.props
        mat = p.pop('_mat')
        name = p.get('name') or (p.get('asset') or p.get('unit') or 'site')
        tag = '.'.join(str(x) for x in (p.get('cut'), p.get('panel'), mat) if x)
        me = bpy.data.meshes.new(f'{name}.{tag}.{i}')
        verts = b.v
        if b.origin is not None:
            verts = [v - b.origin for v in verts]
        me.from_pydata([tuple(v) for v in verts], [], b.f)
        if p.get('flow'):
            # UVs only where the viewer runs flow stripes (u = metres along the pipe)
            uvl = me.uv_layers.new(name='UVMap')
            for poly_, uv in zip(me.polygons, b.uv):
                for li, c in zip(poly_.loop_indices, uv):
                    uvl.data[li].uv = c
        me.validate(clean_customdata=False)
        me.materials.append(MATS[mat])
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(38))
        ob = bpy.data.objects.new(me.name, me)
        if b.origin is not None:
            ob.location = b.origin
        for k2, v in p.items():
            if k2 in ('name',):
                continue
            if k2 == 'cut':
                k2 = 'cutaway'
            if isinstance(v, Vector):
                # twin (z-up) -> glTF / three (y-up): (x, z, -y)
                v = [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
            ob[k2] = v
        collection.objects.link(ob)
        objs.append(ob)
    return objs
