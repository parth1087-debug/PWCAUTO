"""Deccan Springs Beverages, Pashamylaram bottling plant (Toofan Cola): the 3D twin of the plant, built with Blender (bpy)
and exported as one GLB for the web viewer (twin-gltf.jsx).

    python web/scripts/blender/bottling.py --out web/public/models/bottling.glb [--pack] [--renders DIR]

Asset ids from demos/bottling.js. West: water treatment on an open slab (intake meter WTR-01, multimedia filter MMF-01,
chlorination and carbon filter CHL-01, RO-01, UV-01 and the treated water tank). Syrup room: sugar silo, dissolver
SDT-01, flash pasteuriser FSP-01, finished syrup tanks SYT-01/02 and CIP-01; the CO2 tank CO2-01 with its vaporiser
outside. Line hall, three lines running east: PET line 1 (blow moulder BLW-P1, rinser RIN-P1, filler FIL-P1, capper
CAP-P1, labeller LAB-P1, coder COD-P1, shrink wrapper SHR-P1, palletiser PAL-P1, carbonator CRB-P1), returnable glass
line 2 (bottle washer BW-R2, empty bottle inspector EBI-R2, filler FIL-R2, crowner CRN-R2, carbonator CRB-R2) and can
line 3 (filler FIL-C3, seamer SEA-C3, carbonator CRB-C3). East: the finished goods warehouse and the dispatch dock.
North: utility house with HP compressors HPC-01/02, LP compressor LPC-01, glycol chillers CH-01/02 with their cooling
tower cells, ETP-01 and the 33 kV incomer GRID-01.

Cutaway: halls lose the roof and the walls facing the camera; machine guards open on the side facing the camera; the
tanks and vessels open by the quarter facing the camera. Filler carousels, the blow wheel and the cooling tower fans turn.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plant_kit import (V, box, cyl, lathe, pipe, emit, ctx, xf, new_panel, beam, material, g_box, g_prism,  # noqa: E402
                       g_frustum_rect, base_mats, vessel, agitator, motor, pump, valve, hvessel, hvessel_cut, tank,
                       platform, stair, hall, conveyor, ct_cells, transformer, bay, truck, tree, ground, road, obox, run, TAU)

YP, YG, YC = -13.0, 1.0, 14.0          # line axes: PET, glass, can


def mats():
    base_mats()
    material('tubes', '#a7adb2', 0.8, 0.3)
    material('syrup', '#7a3b12', 0.0, 0.15, alpha=0.9)
    material('drink', '#3b1d10', 0.0, 0.1, alpha=0.9)
    material('sugar', '#f3efe6', 0.0, 0.85)
    material('caustic', '#b9c9a6', 0.0, 0.2, alpha=0.85)
    material('lamp', '#ff8a3a', 0.0, 0.4, emit=('#ff7a2a', 2.5))
    material('pet', '#cfe8dc', 0.1, 0.05, alpha=0.55)
    material('preform', '#7fb3a0', 0.1, 0.2)
    material('amber', '#5a3a1c', 0.1, 0.1, alpha=0.8)
    material('can', '#c8102e', 0.7, 0.3)
    material('co2liq', '#dfe8ee', 0.0, 0.1)
    material('frost', '#eef4f7', 0.0, 0.6)
    material('glycol', '#4a9fc8', 0.0, 0.2)
    material('sand', '#c9b48a', 0.0, 0.9)
    material('carbon', '#2b2b2b', 0.0, 0.8)
    material('pack', '#b5121b', 0.1, 0.35)
    material('pack2', '#e08a1e', 0.1, 0.35)
    material('stretch', '#d9e2ea', 0.2, 0.25, alpha=0.6)
    material('pallet', '#b08a5a', 0.0, 0.8)
    material('rack', '#2f6db5', 0.4, 0.45)
    material('effluent', '#7f9a83', 0.05, 0.15)
    material('sludge', '#6e5b44', 0.0, 0.5)


# ---------------------------------------------------------------- machine parts
def guard(c, s, mat='glass', frame='ss', base=0.9):
    """Machine guard: four glass sides and a roof, each its own cover (the side facing the camera opens)."""
    x, y, z = c
    w, d, h = s
    for (cc, n) in ((((x, y - d / 2, z + base), (w, 0.06, h - base)), (0, -1, 0)), (((x, y + d / 2, z + base), (w, 0.06, h - base)), (0, 1, 0)),
                        (((x - w / 2, y, z + base), (0.06, d, h - base)), (-1, 0, 0)), (((x + w / 2, y, z + base), (0.06, d, h - base)), (1, 0, 0)),
                        (((x, y, z + h), (w + 0.1, d + 0.1, 0.12)), (0, 0, 1))):
        with ctx(cut='cover', panel=new_panel(), n=n):
            box(cc[0], cc[1], mat if n[2] == 0 else 'ss', bevel=0.0)
            if n[2] == 0:
                # frame posts at the panel ends
                if n[0] == 0:
                    for xx in (x - w / 2, x + w / 2):
                        box((xx, cc[0][1], z + base), (0.08, 0.08, h - base), frame, bevel=0)
                box((cc[0][0], cc[0][1], z + h - 0.08), (cc[1][0] + 0.02, cc[1][1] + 0.02, 0.08), frame, bevel=0)


def bottles(cx, cy, z, r, n, mat='pet', h=0.34, br=0.05, seg=6):
    for k in range(n):
        t = k * TAU / n
        x, y = cx + math.cos(t) * r, cy + math.sin(t) * r
        lathe((x, y, z), [(br, 0), (br, h * 0.6), (br * 0.45, h * 0.85), (br * 0.4, h)], mat, seg=seg, cap0=True, cap1=True)


def rotary(asset, at, r, valves, name, rate=0.8, h=3.4, cont='pet', bowl=True, guard_mat='glass'):
    """Rotary filler (or capper, seamer, rinser): base, carousel with the ring bowl, valves and containers (turning),
    glass guard around it."""
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (2 * r + 1.4, 2 * r + 1.4, 0.9), 'ss', bevel=0.06)
        box((x + r + 1.2, y - r - 0.3, z), (0.7, 0.45, 1.9), 'panel', bevel=0.03)
        guard((x, y, z), (2 * r + 1.4, 2 * r + 1.4, h), guard_mat)
    with ctx(asset=asset, cut='inner', spin='y:%.2f' % rate, origin=(x, y, z + 1.5), name=f'{asset}.{name}'):
        lathe((x, y, z + 0.9), [(r + 0.15, 0), (r + 0.15, 0.08), (0.3, 0.1)], 'ss_dull', seg=28, cap0=True)
        cyl((x, y, z + 0.9), (x, y, z + h - 0.6), 0.22, 'ss', seg=12)
        if bowl:
            lathe((x, y, z + h - 1.2), [(r * 0.55, 0), (r + 0.1, 0), (r + 0.1, 0.45), (r * 0.55, 0.45)], 'ss', seg=28, cap0=True, cap1=True)
        nv = min(valves, 24)
        for k in range(nv):
            t = k * TAU / nv
            vx, vy = x + math.cos(t) * r, y + math.sin(t) * r
            cyl((vx, vy, z + h - 1.2), (vx, vy, z + h - 1.75), 0.06, 'ss_dull', seg=6)
        if cont == 'can':
            for k in range(nv):
                t = k * TAU / nv
                cyl((x + math.cos(t) * r, y + math.sin(t) * r, z + 1.0), (x + math.cos(t) * r, y + math.sin(t) * r, z + 1.17), 0.04, 'can', seg=6)
        elif cont:
            bottles(x, y, z + 1.0, r, nv, cont, h=0.3 if cont == 'amber' else 0.36)


def blow_moulder(asset, at):
    """Stretch blow moulder: preform hopper and elevator, the infeed rail, the oven (lamp modules, heat), the blow wheel with
    16 moulds (turning) inside a guarded casing, the HP air block."""
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (9.0, 4.6, 0.8), 'white', bevel=0.06)
        for ((cc, ss), n) in ((((x, y - 2.3, z + 0.8), (9.0, 0.08, 2.2)), (0, -1, 0)), (((x, y + 2.3, z + 0.8), (9.0, 0.08, 2.2)), (0, 1, 0)),
                            (((x - 4.5, y, z + 0.8), (0.08, 4.6, 2.2)), (-1, 0, 0)), (((x + 4.5, y, z + 0.8), (0.08, 4.6, 2.2)), (1, 0, 0)),
                            (((x, y, z + 3.0), (9.1, 4.7, 0.3)), (0, 0, 1))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(cc, ss, 'white' if n[2] else 'glass', bevel=0.02)
                if not n[2]:
                    box((cc[0], cc[1], z + 2.85), (ss[0] + 0.02, ss[1] + 0.02, 0.15), 'white', bevel=0)
        # preform hopper, unscrambler and the elevator to the infeed rail
        emit(g_frustum_rect((x - 7.2, y + 2.2, 1.4), (1.0, 1.0), (2.6, 2.6), 2.0), 'steel')
        box((x - 7.2, y + 2.2, 0), (1.2, 1.2, 1.4), 'steel', bevel=0)
        conveyor((x - 7.2, y + 0.9, 1.0), (x - 5.4, y - 0.6, 3.4), w=0.5, mat='belt', legs_step=2.0, flow='preform')
        box((x - 5.0, y - 0.6, 0), (0.8, 0.8, 3.0), 'white', bevel=0.04)
        box((x + 2.6, y - 2.6, 0), (2.0, 0.6, 2.0), 'panel', bevel=0.03)
        # HP air manifold to the wheel
        pipe([(x + 3.0, y + 2.6, 0.4), (x + 3.0, y + 2.6, 3.6), (x + 1.8, y + 1.0, 3.6), (x + 1.8, y + 1.0, 3.1)], 0.08, 'pipe_s', seg=8, bend=0.3, flow='air')
    with ctx(asset=asset, cut='inner'):
        # oven: a U-shaped lamp tunnel; the preforms ride the chain through it
        for yy in (y - 0.9, y + 0.9):
            box((x - 1.9, yy, z + 0.8), (4.6, 0.7, 1.3), 'dark', bevel=0.03)
            for k in range(10):
                box((x - 4.0 + k * 0.46, yy - 0.36 * (1 if yy < y else -1), z + 1.1), (0.34, 0.04, 0.8), 'lamp', bevel=0, heat='oven')
            for k in range(14):
                cyl((x - 4.1 + k * 0.33, yy, z + 2.1), (x - 4.1 + k * 0.33, yy, z + 2.3), 0.035, 'preform', seg=5)
        box((x - 4.2, y, z + 0.8), (0.7, 2.5, 1.3), 'dark', bevel=0.03)
    with ctx(asset=asset, cut='inner', spin='y:0.6', origin=(x + 2.4, y, z + 1.6), name=f'{asset}.wheel'):
        lathe((x + 2.4, y, z + 0.8), [(1.9, 0), (1.9, 0.12), (0.3, 0.15)], 'ss_dull', seg=32, cap0=True)
        cyl((x + 2.4, y, z + 0.8), (x + 2.4, y, z + 2.6), 0.25, 'ss', seg=12)
        for k in range(16):
            t = k * TAU / 16
            mx, my = x + 2.4 + math.cos(t) * 1.6, y + math.sin(t) * 1.6
            obox((mx, my, z + 0.95), (0.36, 0.42, 0.75), 'steel', rz=t)
            cyl((mx, my, z + 1.7), (mx, my, z + 2.2), 0.05, 'ss', seg=6)


def washer(asset, at):
    """Returnable bottle washer: a long casing with five baths (caustic liquid, heat), the carrier chain with bottle
    pockets, the label pulp screen and the steam heater; casing sides and top open in cutaway."""
    x, y, z = at
    L, W, H = 12.0, 5.0, 4.4
    with ctx(asset=asset):
        box((x, y, z), (L, W, 0.4), 'dark', bevel=0.03)
        for ((cc, ss), n) in ((((x, y - W / 2, z + 0.4), (L, 0.08, H - 0.4)), (0, -1, 0)), (((x, y + W / 2, z + 0.4), (L, 0.08, H - 0.4)), (0, 1, 0)),
                            (((x - L / 2, y, z + 0.4), (0.08, W, H - 0.4)), (-1, 0, 0)), (((x + L / 2, y, z + 0.4), (0.08, W, H - 0.4)), (1, 0, 0)),
                            (((x, y, z + H), (L + 0.1, W + 0.1, 0.2)), (0, 0, 1))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(cc, ss, 'ss', bevel=0.02, heat='washer' if not n[2] else None)
                if n[1]:
                    for k in range(6):
                        box((x - L / 2 + 1 + k * 2.0, cc[1] + n[1] * 0.06, z + 1.2), (1.2, 0.04, 0.8), 'ss_dull', bevel=0)
        # vapour stack and the steam heater
        cyl((x - 3.0, y, z + H), (x - 3.0, y, z + H + 2.4), 0.3, 'ss', seg=12)
        hvessel((x + 2.0, y + W / 2 + 0.8, 1.0), 2.4, 0.35, 'ss_dull', heat='steam', saddle=True, floor=0.0)
        pipe([(x + 3.2, y + W / 2 + 0.8, 1.0), (x + 3.2, y + W / 2 + 0.8, 5.2), (x + 3.2, y + 30.0, 5.2)], 0.08, 'pipe_s', seg=8, bend=0.3, flow='steam')
        box((x + L / 2 + 0.6, y - W / 2 + 0.6, 0), (0.6, 1.0, 2.0), 'panel', bevel=0.03)
        # caustic dosing pump and the pulp screen (the story's culprits)
        pump((x - 1.0, y - W / 2 - 1.2, 0), 0.0, 0.5)
        box((x - 4.5, y - W / 2 - 1.2, 0), (1.6, 1.0, 1.3), 'ss_dull', bevel=0.04)
    with ctx(asset=asset, cut='inner'):
        for k in range(5):
            bx = x - L / 2 + 1.3 + k * 2.3
            box((bx, y, z + 0.4), (2.1, W - 0.6, 1.4), 'ss_dull', bevel=0.02)
            box((bx, y, z + 1.4), (1.9, W - 0.8, 0.3), 'caustic' if k in (1, 2) else 'water', bevel=0, heat='washer' if k in (1, 2) else 'rinse')
        for zz in (z + 2.3, z + 3.5):
            box((x, y, zz), (L - 1.0, W - 1.0, 0.12), 'dark', bevel=0)
            for k in range(14):
                for j in range(4):
                    cyl((x - L / 2 + 1 + k * 0.75, y - 1.4 + j * 0.95, zz + 0.12), (x - L / 2 + 1 + k * 0.75, y - 1.4 + j * 0.95, zz + 0.42), 0.05, 'amber', seg=5)


def boxmachine(asset, at, s, mat='white', glass=True, h=2.4, rot=0.0):
    """Generic packaging machine body: base, guarded upper part (cover glass), control panel."""
    x, y, z = at
    with ctx(asset=asset):
        with xf((x, y, z), rot):
            box((0, 0, 0), (s[0], s[1], 0.9), mat, bevel=0.05)
            if glass:
                guard((0, 0, 0), (s[0], s[1], h), 'glass', frame='ss' if mat != 'blue' else 'blue', base=0.9)
            else:
                box((0, 0, 0.9), (s[0], s[1], h - 0.9), mat, bevel=0.05)
            box((s[0] / 2 + 0.4, s[1] / 2 - 0.3, 0), (0.6, 0.4, 1.8), 'panel', bevel=0.03)


def pallet_stack(at, nx=2, ny=2, mat='pack', wrap=True, levels=4):
    x, y, z = at
    box((x, y, z), (1.2, 1.0, 0.15), 'pallet', bevel=0.01)
    box((x, y, z + 0.15), (1.16, 0.96, 0.3 * levels), mat, bevel=0.02)
    for k in range(1, levels):
        box((x, y, z + 0.15 + k * 0.3), (1.18, 0.98, 0.02), 'stretch' if wrap else 'dark', bevel=0)


# ---------------------------------------------------------------- areas
def water_treatment():
    with ctx(unit='water'):
        box((-55.0, -11.0, 0), (34.0, 20.0, 0.25), 'concrete', bevel=0.02)
        with ctx(asset='WTR-01'):
            # borewell head, intake line with the electromagnetic flow meter
            cyl((-74.0, -18.0, 0), (-74.0, -18.0, 1.0), 0.35, 'steel', seg=12)
            pipe([(-74.0, -18.0, 1.0), (-74.0, -18.0, 1.4), (-66.0, -18.0, 1.4)], 0.12, 'pipe_w', seg=10, bend=0.3, flow='water')
            cyl((-70.0, -18.0, 1.4), (-69.4, -18.0, 1.4), 0.2, 'blue', seg=14)
            box((-69.7, -18.0, 1.6), (0.3, 0.3, 0.3), 'blue', bevel=0.03)
            box((-71.5, -19.5, 0), (0.8, 0.4, 1.6), 'panel', bevel=0.03)
        with ctx(asset='MMF-01'):
            for k, xx in enumerate((-64.0, -60.5)):
                g = vessel('MMF-01', (xx, -16.0, 0.8), 1.3, 2.6, d=0.6, shell='blue', liquid='sand', fill=0.65, heat='water', seg=24, legs=0.8)
            pipe([(-66.0, -18.0, 1.4), (-62.3, -18.0, 1.4), (-62.3, -18.0, 4.4), (-62.3, -16.0, 4.4)], 0.1, 'pipe_w', seg=8, bend=0.3, flow='water')
            for xx in (-64.0, -60.5):
                valve((xx, -17.6, 1.6), 0.12)
        with ctx(asset='CHL-01'):
            vessel('CHL-01', (-55.5, -16.0, 0.8), 1.2, 2.6, d=0.55, shell='blue', liquid='carbon', fill=0.65, heat='water', seg=24, legs=0.8)
            vessel('CHL-01', (-52.0, -18.5, 0.0), 0.5, 1.2, d=0.1, shell='white', liquid='water', fill=0.7, heat='water', seg=16)   # hypo dosing tank
            pump((-52.0, -17.0, 0.0), 0.0, 0.4)
            pipe([(-60.5, -18.2, 1.0), (-57.5, -18.2, 1.0), (-55.5, -18.2, 4.2), (-55.5, -16.0, 4.2)], 0.1, 'pipe_w', seg=8, bend=0.3, flow='water')
        with ctx(asset='RO-01'):
            # RO skid: frame with three banks of horizontal pressure tubes, HP pump, cartridge filter, panel
            box((-47.0, -7.0, 0), (8.0, 3.2, 0.2), 'struct', bevel=0)
            for xx in (-50.8, -43.2):
                for yy in (-8.4, -5.6):
                    box((xx, yy, 0.2), (0.15, 0.15, 3.2), 'struct', bevel=0)
            for row in range(4):
                for col in range(3):
                    cyl((-50.6, -8.0 + col * 1.0, 0.8 + row * 0.6), (-43.4, -8.0 + col * 1.0, 0.8 + row * 0.6), 0.2, 'frp', seg=10)
            pump((-49.0, -10.2, 0.0), 0.0, 0.7)
            vessel('RO-01', (-45.0, -10.2, 0.3), 0.35, 1.2, d=0.15, shell='ss', seg=14)
            box((-42.0, -10.0, 0.0), (1.2, 0.5, 2.0), 'panel', bevel=0.03)
            pipe([(-52.0, -18.2, 1.0), (-52.0, -10.2, 1.0), (-50.0, -10.2, 1.0)], 0.1, 'pipe_w', seg=8, bend=0.3, flow='water')
        with ctx(asset='UV-01'):
            hvessel((-40.0, -14.5, 1.2), 1.8, 0.25, 'ss', saddle=True, floor=0.0, heat='water')
            box((-40.0, -15.4, 0), (0.6, 0.4, 1.4), 'panel', bevel=0.03)
            pipe([(-43.4, -7.0, 2.6), (-41.5, -7.0, 2.6), (-41.5, -14.5, 1.2), (-40.9, -14.5, 1.2)], 0.09, 'pipe_w', seg=8, bend=0.3, flow='water')
        # treated water tank
        tank((-60.0, -4.0, 0.0), 3.8, 6.0, mat='white', liquid='water', fill=0.7, heat='water', seg=32, stair=True, bands=2)
        pipe([(-39.1, -14.5, 1.2), (-38.0, -14.5, 1.2), (-38.0, -14.5, 5.4), (-4.0, -14.5, 5.4)], 0.1, 'pipe_w', seg=8, bend=0.3, flow='water')


def syrup_room():
    with ctx(unit='syrup'):
        # sugar silo outside the north wall, screw conveyor into the dissolver
        vessel(None, (-28.0, 27.0, 4.5), 2.6, 7.0, d=0.8, cone=2.2, shell='white', liquid='sugar', fill=0.6, heat='syrupc', seg=28, legs=4.5)
        conveyor((-28.0, 25.0, 3.2), (-28.0, 18.5, 4.2), w=0.5, mat='steel', legs_step=3.0, flow='sugar')
        with ctx(asset='SDT-01'):
            g = vessel('SDT-01', (-28.0, 15.0, 0.9), 1.5, 2.8, d=0.5, cone=0.5, shell='ss', jacket='ss_dull', jfluid='pipe_s', liquid='syrup', fill=0.7,
                       heat='dissolve', jheat='steam', seg=28, legs=0.9)
            agitator('SDT-01', g, rate=1.5)
            pump((-25.5, 12.5, 0.0), 0.0, 0.6)
            box((-30.5, 12.0, 0), (1.6, 1.0, 1.2), 'ss_dull', bevel=0.04)       # bag filter for the syrup
        with ctx(asset='FSP-01'):
            # flash pasteuriser: plate heat exchanger, holding tube coil and the flow diversion valve
            box((-21.5, 8.5, 0), (0.25, 1.0, 2.1), 'steel', bevel=0.03)
            box((-18.5, 8.5, 0), (0.2, 0.5, 2.1), 'steel', bevel=0.03)
            for k in range(30):
                box((-21.3 + k * 0.08, 8.5, 0.3), (0.035, 0.85, 1.6), 'ss', bevel=0, heat='past')
            for k in range(6):
                pipe([(-16.6, 7.6 + k * 0.3, 0.5), (-16.6, 7.6 + k * 0.3, 2.2)], 0.05, 'ss', seg=8, bend=0, heat='past', flow='syrup')
            valve((-16.6, 9.6, 2.5), 0.13)
            box((-19.0, 6.8, 0), (0.8, 0.5, 1.8), 'panel', bevel=0.03)
        for a, xx, liq in (('SYT-01', -12.0, 'syrup'), ('SYT-02', -6.5, 'pack2')):
            with ctx(asset=a):
                g = vessel(a, (xx, 16.0, 0.9), 1.9, 4.2, d=0.45, cone=0.5, shell='ss', liquid=liq, fill=0.62, heat='syrupc', seg=28, legs=0.9)
                agitator(a, g, rate=0.8)
        with ctx(asset='CIP-01'):
            box((-11.0, 6.5, 0), (7.4, 3.0, 0.2), 'concrete', bevel=0.02)
            for k in range(3):
                vessel('CIP-01', (-13.5 + k * 2.2, 7.0, 0.9), 0.8, 2.4, d=0.35, cone=0.4, shell='ss', liquid='caustic' if k == 0 else 'water', fill=0.6,
                       heat='cip', seg=20, legs=0.7)
            pump((-7.5, 5.6, 0.2), 0.0, 0.5)
            box((-14.5, 5.4, 0.2), (1.0, 0.5, 1.9), 'panel', bevel=0.03)
        # syrup header to the line hall
        pipe([(-12.0, 13.6, 1.2), (-12.0, 11.0, 4.6), (-3.0, 11.0, 4.6), (2.0, 11.0, 4.6)], 0.08, 'ss', seg=8, bend=0.3, flow='syrup')
        pipe([(-16.6, 9.6, 2.6), (-12.0, 12.8, 2.6)], 0.06, 'ss', seg=8, bend=0, flow='syrup')
    hall(-32.5, 3.5, -3.0, 20.5, 8.0, unit='syrup', bay=6.0)
    with ctx(unit='syrup', asset='CO2-01'):
        # CO2 storage (vacuum-insulated, on saddles) and the ambient air vaporiser; delivery bay on the road
        box((-22.0, -8.0, 0), (16.0, 6.0, 0.25), 'concrete', bevel=0.02)
        hvessel_cut('CO2-01', (-24.0, -8.0, 2.2), 10.0, 1.6, mat='white', liquid='co2liq', fill=0.64, heat='co2', lheat='co2', seg=28, saddle=True, floor=0.25)
        for k in range(4):
            for j in range(2):
                cx, cy = -16.5 + j * 1.0, -9.5 + k * 1.0
                cyl((cx, cy, 0.25), (cx, cy, 4.2), 0.16, 'frost', seg=8)
                for f in range(4):
                    obox((cx, cy, 0.3), (0.5, 0.03, 3.8), 'frost', rz=f * math.pi / 4)
        pipe([(-16.0, -6.0, 4.0), (-16.0, -6.0, 5.6), (-3.0, -6.0, 5.6)], 0.06, 'pipe_p', seg=8, bend=0.3, flow='co2')
        box((-28.0, -11.6, 0.25), (0.8, 0.5, 1.6), 'panel', bevel=0.03)


def carbonator(asset, at):
    """Blender-carbonator: deaerator, plate cooler (glycol), the carbonation tank with the CO2 sparger and the dosing skid."""
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (4.6, 2.6, 0.2), 'ss_dull', bevel=0.02)
        vessel(asset, (x - 1.4, y, 0.9), 0.55, 1.8, d=0.3, shell='ss', liquid='water', fill=0.5, heat='rinse', seg=18, legs=0.7)
        vessel(asset, (x + 0.9, y, 0.9), 0.85, 2.2, d=0.4, shell='ss', liquid='drink', fill=0.55, heat='carb', seg=24, legs=0.7)
        for k in range(14):
            box((x - 0.2 + k * 0.05, y - 1.0, 0.25), (0.03, 0.6, 1.2), 'ss', bevel=0, heat='glycol')
        box((x - 0.6, y - 1.0, 0.2), (0.15, 0.7, 1.4), 'steel', bevel=0)
        box((x + 2.6, y + 0.7, 0.2), (0.5, 0.4, 1.8), 'panel', bevel=0.03)
        pipe([(x + 0.9, y, 4.0), (x + 0.9, y, 4.6)], 0.06, 'pipe_p', seg=8, bend=0, flow='co2')


def line_hall():
    with ctx(unit='pet'):
        # PET line 1: blow moulder -> air conveyor -> rinser -> filler -> capper -> labeller -> coder -> shrink -> palletiser
        blow_moulder('BLW-P1', (9.0, YP, 0.0))
        conveyor((14.5, YP, 2.6), (17.4, YP, 2.6), w=0.3, mat='ss', legs_step=1.5, flow='bottle', asset='BLW-P1')    # air conveyor
        rotary('RIN-P1', (19.5, YP, 0.0), 1.1, 24, 'turret', rate=1.2, h=2.8, cont='pet', bowl=False)
        rotary('FIL-P1', (24.5, YP, 0.0), 2.3, 80, 'carousel', rate=0.6, h=3.6, cont='pet')
        rotary('CAP-P1', (28.8, YP, 0.0), 0.8, 18, 'turret', rate=1.4, h=3.2, cont='pet', bowl=False)
        with ctx(asset='CAP-P1'):
            emit(g_frustum_rect((28.8, YP + 1.4, 3.3), (0.5, 0.5), (1.4, 1.4), 0.9), 'red')     # cap hopper
        conveyor((30.2, YP, 1.0), (34.4, YP, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        boxmachine('LAB-P1', (36.0, YP, 0.0), (2.6, 2.6), mat='white', h=2.2)
        with ctx(asset='LAB-P1'):
            cyl((36.0, YP + 1.6, 0.9), (36.0, YP + 1.6, 1.5), 0.45, 'red', seg=16)                # label reel
        conveyor((37.4, YP, 1.0), (43.0, YP, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        with ctx(asset='COD-P1'):
            box((40.0, YP - 0.7, 0), (0.5, 0.4, 1.2), 'dark', bevel=0.03)
            box((40.0, YP - 0.45, 1.15), (0.3, 0.3, 0.25), 'yellow', bevel=0.03)
        with ctx(asset='SHR-P1'):
            box((47.0, YP, 0), (5.0, 1.6, 0.9), 'ss', bevel=0.04)
            box((48.5, YP, 0.9), (2.0, 1.8, 1.4), 'steel', bevel=0.08, heat='shrink')             # shrink tunnel
            box((45.3, YP, 0.9), (1.4, 1.6, 1.4), 'glass', bevel=0.02)
            for k in range(3):
                box((44.8 + k * 1.4, YP, 0.92), (1.0, 0.8, 0.36), 'pack', bevel=0.02)
        conveyor((49.6, YP, 1.0), (54.0, YP, 1.0), w=0.9, mat='belt', legs_step=2.0, flow='pack')
        with ctx(asset='PAL-P1'):
            for (px, py) in ((54.5, YP - 1.6), (54.5, YP + 1.6), (59.5, YP - 1.6), (59.5, YP + 1.6)):
                box((px, py, 0), (0.25, 0.25, 4.0), 'yellow', bevel=0)
            box((57.0, YP, 4.0), (5.3, 3.5, 0.3), 'yellow', bevel=0.02)
            box((57.0, YP, 2.4), (1.2, 1.0, 0.25), 'steel', bevel=0.02)
            pallet_stack((57.0, YP, 0.0), levels=4)
            box((57.0, YP + 2.6, 0), (0.6, 0.4, 1.8), 'panel', bevel=0.03)
            conveyor((59.8, YP, 0.4), (64.0, YP, 0.4), w=1.2, mat='steel', legs_step=2.0, flow='pack')
            pallet_stack((62.5, YP, 0.4), levels=4)
            box((66.0, YP, 0), (2.4, 2.4, 0.3), 'dark', bevel=0.02)                             # stretch wrapper turntable
            for (px, py) in ((64.9, YP - 1.2), (67.1, YP + 1.2)):
                box((px, py, 0), (0.25, 0.25, 3.2), 'steel', bevel=0)
            pallet_stack((66.0, YP, 0.3), levels=4)
        carbonator('CRB-P1', (24.0, YP + 5.2, 0.0))
        pipe([(24.9, YP + 5.2, 1.2), (24.9, YP + 2.0, 1.2), (24.5, YP + 0.2, 3.4)], 0.06, 'ss', seg=8, bend=0.3, flow='drink', asset='CRB-P1')
    with ctx(unit='rgb'):
        # returnable glass line 2: crate unpacker -> washer -> EBI -> filler -> crowner -> crate packer
        boxmachine(None, (2.5, YG, 0.0), (2.4, 2.4), mat='steel', h=2.4)
        washer('BW-R2', (10.5, YG, 0.0))
        conveyor((16.6, YG, 1.0), (19.4, YG, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle', asset='BW-R2')
        with ctx(asset='EBI-R2'):
            box((20.4, YG, 0), (1.8, 1.4, 0.9), 'ss', bevel=0.04)
            box((20.4, YG, 0.9), (1.2, 1.4, 1.2), 'dark', bevel=0.05)                             # camera tunnel
            box((20.4, YG - 0.9, 0.9), (0.4, 0.3, 0.3), 'teal', bevel=0.02)
            box((20.4, YG + 1.4, 0), (0.6, 0.6, 0.9), 'amber', bevel=0.02)                        # reject table
        conveyor((21.3, YG, 1.0), (23.0, YG, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle', asset='EBI-R2')
        rotary('FIL-R2', (25.0, YG, 0.0), 1.9, 60, 'carousel', rate=0.6, h=3.4, cont='amber')
        rotary('CRN-R2', (28.8, YG, 0.0), 0.8, 16, 'turret', rate=1.4, h=3.0, cont='amber', bowl=False)
        conveyor((30.2, YG, 1.0), (42.0, YG, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        boxmachine(None, (44.0, YG, 0.0), (3.0, 2.6), mat='steel', h=2.6)                       # crate packer
        conveyor((45.6, YG, 0.6), (54.0, YG, 0.6), w=0.7, mat='belt', legs_step=2.0, flow='pack')
        carbonator('CRB-R2', (25.0, YG + 4.6, 0.0))
        pipe([(25.9, YG + 4.6, 1.2), (25.9, YG + 2.0, 1.2), (25.0, YG + 0.2, 3.2)], 0.06, 'ss', seg=8, bend=0.3, flow='drink', asset='CRB-R2')
    with ctx(unit='can'):
        # can line 3: depalletiser -> rinser -> filler -> seamer -> warmer -> packer
        boxmachine(None, (5.0, YC, 0.0), (3.4, 3.0), mat='steel', h=3.2)
        conveyor((6.8, YC, 1.0), (21.0, YC, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        rotary('FIL-C3', (23.0, YC, 0.0), 1.8, 72, 'carousel', rate=0.7, h=3.2, cont='can')
        rotary('SEA-C3', (26.6, YC, 0.0), 0.7, 12, 'turret', rate=1.6, h=2.8, cont='can', bowl=False)
        with ctx(asset='SEA-C3'):
            emit(g_frustum_rect((26.6, YC + 1.3, 2.9), (0.4, 0.4), (1.0, 1.0), 0.6), 'steel')
        conveyor((27.6, YC, 1.0), (32.0, YC, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        with ctx(asset=None):
            box((35.0, YC, 0), (6.0, 1.8, 2.2), 'ss', bevel=0.06, heat='rinse')                  # can warmer
        conveyor((38.0, YC, 1.0), (42.0, YC, 1.0), w=0.3, mat='ss', legs_step=1.5, flow='bottle')
        boxmachine(None, (44.0, YC, 0.0), (3.0, 2.6), mat='steel', h=2.6)
        conveyor((45.6, YC, 0.6), (54.0, YC, 0.6), w=0.7, mat='belt', legs_step=2.0, flow='pack')
        carbonator('CRB-C3', (16.0, YC + 4.4, 0.0))
        pipe([(16.9, YC + 4.4, 1.2), (20.5, YC + 4.4, 1.2), (23.0, YC + 0.2, 3.0)], 0.06, 'ss', seg=8, bend=0.3, flow='drink', asset='CRB-C3')
    with ctx(unit='pet'):
        # glycol, CO2 and syrup headers along the hall
        for k in range(6):
            box((2.0 + k * 6.0, 8.0, 0), (0.25, 0.25, 4.4), 'struct', bevel=0)
        box((17.0, 8.0, 4.4), (31.0, 1.0, 0.12), 'struct', bevel=0)
        for k, (m, f) in enumerate((('ss', 'syrup'), ('pipe_p', 'co2'), ('pipe_w', 'glycol'), ('pipe_s', 'air'))):
            pipe([(1.0, 7.6 + k * 0.25, 4.65), (33.0, 7.6 + k * 0.25, 4.65)], 0.07, m, seg=8, bend=0, flow=f)
    hall(0.0, -22.0, 70.0, 23.0, 9.0, unit='pet', bay=7.0)


def warehouse():
    with ctx(unit='wh'):
        conveyor((54.0, YG, 0.6), (70.0, YG, 0.6), w=0.7, mat='belt', legs_step=2.0, flow='pack')
        with ctx(cut='inner'):
            for r in range(5):
                yy = -16.0 + r * 7.0
                for side in (-1, 1):
                    y0 = yy + side * 1.0
                    for k in range(8):
                        xx = 76.0 + k * 3.0
                        for lv in range(3):
                            pallet_stack((xx, y0, lv * 2.0), levels=3, mat='pack' if (k + lv + r) % 3 else 'pack2')
                    for k in range(9):
                        box((74.6 + k * 3.0, y0, 0), (0.12, 1.1, 6.2), 'rack', bevel=0)
                    for lv in range(1, 4):
                        box((86.5, y0 + side * 0.5, lv * 2.0 - 0.12), (24.4, 0.1, 0.12), 'orange', bevel=0)
        # dock doors and the trucks at the east wall
        for k in range(3):
            box((100.6, -12.0 + k * 9.0, 0), (0.3, 3.4, 3.6), 'dark', bevel=0.02)
            box((101.0, -12.0 + k * 9.0, 0), (1.4, 3.6, 1.2), 'concrete2', bevel=0.02)
        for k, cab in enumerate(('red', 'white')):
            truck((107.0, -12.0 + k * 9.0), 0.0, body='white', cab=cab)
    hall(71.0, -22.0, 100.5, 23.0, 10.0, unit='wh', bay=7.5, windows=False)


def utilities():
    with ctx(unit='util'):
        for a, xx in (('HPC-01', 4.0), ('HPC-02', 10.0)):
            with ctx(asset=a):
                box((xx, 34.5, 0), (4.2, 2.4, 0.3), 'dark', bevel=0.03)
                with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                    box((xx, 34.5, 0.3), (4.0, 2.2, 2.2), 'blue', bevel=0.06, heat='hpc')
                with ctx(cut='inner'):
                    motor((xx - 1.6, 34.5, 1.1), (1, 0, 0), 1.6, 0.45)
                    for k in range(3):
                        cyl((xx + 0.6 + k * 0.5, 34.5, 0.4), (xx + 0.6 + k * 0.5, 34.5, 2.0), 0.18, 'steel', seg=10, heat='hpc')
                vessel(a, (xx, 39.5, 0.5), 0.7, 2.6, d=0.35, shell='blue', seg=18, legs=0.5)          # 40 bar receiver
                pipe([(xx + 1.6, 34.5, 2.6), (xx + 1.6, 38.2, 2.6), (xx, 38.8, 2.6)], 0.07, 'pipe_s', seg=8, bend=0.3, flow='air')
        with ctx(asset='LPC-01'):
            box((16.0, 34.5, 0), (3.0, 2.0, 0.3), 'dark', bevel=0.03)
            box((16.0, 34.5, 0.3), (2.8, 1.8, 1.8), 'teal', bevel=0.06, heat='hpc')
            vessel('LPC-01', (16.0, 39.5, 0.5), 0.6, 2.2, d=0.3, shell='teal', seg=18, legs=0.5)
        # HP air header to the blow moulder
        pipe([(4.0, 40.5, 4.0), (4.0, 30.0, 4.0), (4.0, 23.0, 6.0), (4.0, YP + 2.6, 6.0), (6.0, YP + 2.6, 4.0)], 0.09, 'pipe_s', seg=8, bend=0.5, flow='air', asset='HPC-01')
        for a, xx in (('CH-01', 24.0), ('CH-02', 32.0)):
            with ctx(asset=a):
                box((xx, 35.5, 0), (5.6, 3.0, 0.3), 'dark', bevel=0.03)
                hvessel((xx, 34.6, 0.9), 4.2, 0.45, 'blue', heat='glycol', saddle=True, floor=0.3)    # evaporator (glycol)
                hvessel((xx, 36.4, 0.9), 4.2, 0.4, 'steel', heat='cwr', saddle=True, floor=0.3)       # condenser
                box((xx - 0.4, 35.5, 1.5), (1.8, 1.4, 1.2), 'blue', bevel=0.08)                         # screw compressor
                motor((xx + 1.2, 35.5, 2.1), (1, 0, 0), 1.2, 0.35)
                box((xx + 2.4, 33.6, 0.3), (0.6, 0.5, 1.8), 'panel', bevel=0.03)
                pipe([(xx - 2.3, 34.6, 0.9), (xx - 3.0, 34.6, 0.9), (xx - 3.0, 30.0, 4.6), (xx - 3.0, 23.0, 5.0)], 0.08, 'pipe_w', seg=8, bend=0.3, flow='glycol')
        ct_cells('CH-01', [(48.0, 36.0)], size=5.0, h=4.5, heat='cwr', spin_rate=2.2)
        ct_cells('CH-02', [(54.5, 36.0)], size=5.0, h=4.5, heat='cwr', spin_rate=2.2)
        for a, xx in (('CH-01', 24.0), ('CH-02', 32.0)):
            pipe([(xx + 2.2, 36.4, 0.9), (xx + 2.2, 41.5, 0.9), (48.0 + (6.5 if a == 'CH-02' else 0.0), 41.5, 0.9), (48.0 + (6.5 if a == 'CH-02' else 0.0), 39.0, 0.9)],
                 0.1, 'pipe_w', seg=8, bend=0.3, flow='cw', asset=a)
    hall(0.0, 30.0, 38.0, 42.5, 6.5, unit='util', bay=6.5, louvre=True)
    with ctx(unit='util', asset='ETP-01'):
        box((80.0, 40.0, 0), (32.0, 16.0, 0.25), 'concrete', bevel=0.02)
        tank((70.0, 40.0, 0.25), 3.6, 9.0, mat='clad', liquid='effluent', fill=0.8, heat='etp', seg=28, stair=True, bands=3)    # anaerobic reactor
        # aeration basin with diffusers and the clarifier
        box((81.5, 40.0, 0.25), (11.0, 9.0, 3.2), 'concrete2', bevel=0.03)
        emit(g_box((81.5, 40.0, 3.0), (10.4, 8.4, 0.1), 0), 'effluent', heat='etp')
        for k in range(4):
            box((77.5 + k * 2.7, 40.0, 3.45), (0.2, 9.0, 0.2), 'grating', bevel=0)
        lathe((92.0, 40.0, 0.25), [(3.4, 0), (3.4, 2.6), (3.6, 2.6), (3.6, 2.8)], 'concrete2', seg=32)
        lathe((92.0, 40.0, 0.25), [(0.0, 2.4), (3.38, 2.4)], 'effluent', seg=32, heat='etp')
        box((92.0, 40.0, 2.9), (7.4, 0.6, 0.15), 'grating', bevel=0)
        box((82.0, 46.0, 0.25), (2.6, 1.6, 2.0), 'wall2', bevel=0.04)                    # blower room
    with ctx(unit='util', asset='GRID-01'):
        bay((-14.0, 40.0), 12.0, 10.0, h=8.0, bays=1)
        transformer((-14.0, 47.5, 0.0), 1.3)
        pipe([(-8.0, 40.0, 6.0), (-2.0, 40.0, 6.0), (0.0, 38.0, 6.0)], 0.07, 'steel', seg=6, bend=0, flow='power')


def site():
    ground((22.0, 10.0), (204.0, 84.0), 'paving2')
    road((101.0, -26.0), (124.0, 22.0), w=24.0)          # dispatch apron for the trucks
    road((-40.0, -24.0), (-4.0, -24.0), w=7.0)           # sugar, CO2 and preform deliveries
    for (x, y, alt) in ((-74.0, 12.0, False), (-70.0, 30.0, True), (-50.0, 40.0, False), (110.0, 40.0, True), (60.0, 46.0, False)):
        tree((x, y), 1.0, alt)


def build():
    mats()
    site()
    water_treatment()
    syrup_room()
    line_hall()
    warehouse()
    utilities()


VIEWS = {
    'overview': ((-90, -110, 80), (20, 6, 2), 30),
    'pet': ((6, -42, 22), (28, -10, 1), 30),
    'syrup': ((-50, -16, 24), (-20, 8, 2), 30),
    'util': ((10, 8, 30), (30, 38, 2), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'bottling.glb')
