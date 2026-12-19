"""Preview renders of the plant model (Cycles on CPU, low samples). Used while modelling, not by the app."""
import math
import os

import bpy
from mathutils import Vector


def _cam(name, eye, tgt, lens=35):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.clip_end = 2000
    ob = bpy.data.objects.new(name, cam)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = eye
    d = Vector(tgt) - Vector(eye)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


def _setup(samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    sc.render.film_transparent = False
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.78, 0.84, 0.92, 1)
    bg.inputs['Strength'].default_value = 0.9
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3.2
    sun.angle = math.radians(3)
    so = bpy.data.objects.new('sun', sun)
    sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))


VIEWS = {
    'overview': ((-165, -175, 120), (-20, -10, 8), 30),
    'boiler': ((-78, -70, 62), (-22, 0, 30), 28),
    'turbine': ((-52, -92, 42), (-24, -42, 8), 30),
    'flue': ((40, 62, 50), (12, 0, 12), 30),
}


def previews(objs, outdir, args):
    os.makedirs(outdir, exist_ok=True)
    _setup(int(args[args.index('--samples') + 1]) if '--samples' in args else 24)
    only = args[args.index('--views') + 1].split(',') if '--views' in args else list(VIEWS)
    for name in only:
        eye, tgt, lens = VIEWS[name]
        cam = _cam(name, eye, tgt, lens)
        bpy.context.scene.camera = cam
        for cut in (False, True):
            if cut and name == 'overview':
                continue
            for o in objs:
                c = o.get('cutaway')
                hide = False
                if c == 'inner':
                    hide = not cut
                elif c == 'cover' and cut:
                    n = o.get('n')
                    if n is None:
                        hide = True
                    else:
                        nb = Vector((n[0], -n[2], n[1]))  # three -> blender
                        ctr = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
                        hide = nb.dot(Vector(eye) - ctr) > 0
                o.hide_render = hide
            bpy.context.scene.render.filepath = os.path.join(outdir, f'{name}{"-cut" if cut else ""}.png')
            bpy.ops.render.render(write_still=True)
            print('rendered', bpy.context.scene.render.filepath)
