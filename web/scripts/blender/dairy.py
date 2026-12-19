"""Tapiganga Milk Producers' Co-operative Union, Vyara dairy: the 3D twin of the plant, built with Blender (bpy) and
exported as one GLB for the web viewer (twin-gltf.jsx).

    python web/scripts/blender/dairy.py --out web/public/models/dairy.glb [--pack] [--renders DIR]

Asset ids from demos/dairy.js. West: the raw milk reception dock with six tanker bays (RMRD-01), CIP-1 and the two
150 kL raw milk silos (RMS-01/02). Process hall: HTST pasteurisers PAST-1..3 (balance tank, plate heat exchanger,
holding tube, flow diversion valve), cream separators SEP-1/2, homogeniser HOM-1 and CIP-2. Packing hall: pouch
machines PKG-1/2, UHT-1 with the aseptic filler, the curd cup line CRD-1 and CIP-3; cold rooms CS-1/2 and the dispatch
bay DSP-1. Products hall: butter maker BUT-1, ghee kettles GHE-1, cheese vats CHZ-1. Powder plant: falling film
evaporator FFE-1 and spray dryer SPD-1. Utilities: ammonia compressors NH3-1..3 with evaporative condensers, ice bank
tank IBT-1, FBC boiler BLR-1, ETP-1 and the 66 kV incomer GRID-01. The milk routes (RT-07/14/22) are off site.

Cutaway: halls lose the roof and the walls facing the camera; silos, balance tanks, kettles, vats, the evaporator and
the dryer chamber open by the quarter facing the camera; separator bowls, the atomiser and condenser fans turn.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plant_kit import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material, g_box, g_prism,  # noqa: E402
                       g_frustum_rect, g_lathe, g_icosphere, base_mats, vessel, agitator, motor, pump, valve, hvessel,
                       hvessel_cut, tank, column, platform, legs, handrail, stair, hall, shed, conveyor, cyclone, stack,
                       transformer, bay, truck, tree, ground, road, obox, quarters, g_band, run, TAU, _fanblade)

PAST = [('PAST-1', -30.0), ('PAST-2', -21.0), ('PAST-3', -12.0)]


def mats():
    base_mats()
    material('milk', '#f4f1e8', 0.0, 0.3)
    material('cream', '#efe2b8', 0.0, 0.3)
    material('butter', '#f0d36a', 0.0, 0.45)
    material('ghee', '#d9a531', 0.0, 0.15, alpha=0.85)
    material('curd', '#f3efe2', 0.0, 0.6)
    material('powder', '#f1ede0', 0.0, 0.85)
    material('conc', '#e8dcc0', 0.0, 0.3)
    material('chw', '#6aa3c4', 0.0, 0.2)
    material('ice', '#d7e9f2', 0.0, 0.15)
    material('insul', '#f0f2f3', 0.1, 0.5)          # cold room PUF panels
    material('crate', '#3b6fb6', 0.0, 0.6)
    material('crate2', '#d9a13a', 0.0, 0.6)
    material('film', '#c9d6e4', 0.2, 0.3)
    material('brick', '#a65b42', 0.0, 0.85)
    material('sludge', '#6e5b44', 0.0, 0.5)
    material('effluent', '#7f9a83', 0.05, 0.15)
    material('flame', '#ff9a3a', 0.0, 0.5, emit=('#ff8a2a', 3.0))
    material('bed', '#5c4a3a', 0.4, 0.6)
    material('nh3', '#6d8f3a', 0.3, 0.45)          # ammonia lines (green band)
    material('tubes', '#a7adb2', 0.8, 0.3)


# ---------------------------------------------------------------- small equipment
def phe(at, ln=2.4, h=1.9, w=0.9, plates=34, mat='ss', heat=None, rot=0.0):
    """Plate heat exchanger: fixed and pressure frame, carrying bars, the plate pack and tie bolts."""
    with xf(at, rot):
        box((0, 0, 0), (0.25, w + 0.2, h + 0.3), 'steel', bevel=0.03)
        box((ln, 0, 0), (0.2, w * 0.5, h + 0.3), 'steel', bevel=0.03)
        for zz in (0.25, h + 0.15):
            box((ln / 2, 0, zz), (ln, 0.12, 0.12), 'steel', bevel=0)
        for k in range(plates):
            box((0.25 + k * (ln * 0.55) / plates, 0, 0.3), (0.035, w, h - 0.2), mat, bevel=0, heat=heat)
        box((0.25 + ln * 0.55 + 0.12, 0, 0.2), (0.24, w + 0.15, h), 'ss_dull', bevel=0.03)
        for (yy, zz) in ((-w / 2 - 0.05, 0.4), (w / 2 + 0.05, 0.4), (-w / 2 - 0.05, h - 0.1), (w / 2 + 0.05, h - 0.1)):
            cyl((0, yy, zz), (ln * 0.75, yy, zz), 0.03, 'steel', seg=6)
        for (yy, zz) in ((-0.25, 0.55), (0.25, h - 0.3)):
            cyl((-0.1, yy, zz), (-0.45, yy, zz), 0.07, 'ss', seg=10)


def separator(asset, at, rate=10.0):
    """Disc-stack cream separator: frame with the motor, bowl hood (cover) and the turning bowl (inner)."""
    x, y, z = at
    with ctx(asset=asset):
        lathe((x, y, z), [(0.75, 0), (0.75, 0.15), (0.55, 0.25), (0.5, 1.0), (0.62, 1.1)], 'ss', seg=28, cap0=True)
        motor((x + 0.4, y - 0.9, z + 0.5), (0, -1, 0), 0.9, 0.3)
        box((x + 0.4, y - 0.6, z + 0.2), (0.5, 0.4, 0.6), 'ss_dull', bevel=0.03)
        for q, a0, a1, n in quarters():
            with ctx(cut='cover', panel=new_panel(), n=n):
                lathe((x, y, z + 1.1), [(0.62, 0), (0.66, 0.1), (0.66, 0.5), (0.45, 0.9), (0.18, 1.05), (0.18, 1.2)], 'ss', seg=28, a0=a0, a1=a1)
        cyl((x, y, z + 2.3), (x, y, z + 2.6), 0.1, 'ss', seg=10)
        pipe([(x, y, z + 2.4), (x + 0.8, y, z + 2.4), (x + 0.8, y, z + 1.6)], 0.05, 'ss', seg=8, bend=0.15, flow='cream')
    with ctx(asset=asset, cut='inner', spin='y:%.1f' % rate, origin=(x, y, z + 1.6), name=f'{asset}.bowl'):
        lathe((x, y, z + 1.15), [(0.1, 0), (0.55, 0.08), (0.55, 0.4), (0.3, 0.8), (0.1, 0.9)], 'steel', seg=24, cap0=True)
        for k in range(8):
            lathe((x, y, z + 1.3 + k * 0.06), [(0.12, 0.12), (0.48, 0)], 'tubes', seg=20)


def homogeniser(asset, at):
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (2.6, 1.4, 0.25), 'dark', bevel=0.03)
        box((x - 0.2, y, z + 0.25), (1.6, 1.2, 1.1), 'ss', bevel=0.08)              # crankcase
        box((x + 0.9, y, z + 0.8), (0.6, 1.1, 0.7), 'ss_dull', bevel=0.05)         # pump block
        for k in range(3):
            cyl((x + 0.6, y - 0.35 + k * 0.35, z + 1.15), (x + 1.25, y - 0.35 + k * 0.35, z + 1.15), 0.07, 'ss', seg=10)
        cyl((x + 1.3, y, z + 1.5), (x + 1.3, y, z + 2.1), 0.12, 'ss', seg=12)       # homogenising valves
        lathe((x + 1.3, y + 0.35, z + 1.5), [(0.12, 0), (0.12, 0.35), (0.2, 0.4), (0.0, 0.42)], 'red', seg=12)
        motor((x - 1.0, y, z + 0.9), (0, 0, 1), 1.0, 0.36)
        box((x - 0.9, y - 0.9, z), (0.6, 0.3, 1.8), 'panel', bevel=0.03)


def cip_skid(asset, at, rot=0.0):
    """CIP station: lye, acid and hot water tanks, supply pump, plate heater, return pump and the panel."""
    with ctx(asset=asset):
        with xf(at, rot):
            box((1.8, 0, 0), (6.4, 3.0, 0.2), 'concrete', bevel=0.02)
            for k, m in enumerate(('ss', 'ss', 'ss')):
                vessel(asset, (k * 2.0, 0.4, 0.9), 0.75, 2.4, d=0.35, cone=0.4, shell='ss', liquid='milk' if k == 2 else 'chw', fill=0.6, heat='cip', seg=24, legs=0.7)
            phe((4.2, -0.7, 0.2), ln=1.2, h=1.3, w=0.6, plates=18, heat='cip')
            pump((5.0, 0.9, 0.2), 0.0, 0.6)
            box((-0.8, -1.3, 0.2), (1.2, 0.5, 2.0), 'panel', bevel=0.03)
            pipe([(0.0, -0.6, 0.6), (4.0, -0.6, 0.6), (4.0, -0.6, 2.4), (6.6, -0.6, 2.4)], 0.06, 'ss', seg=8, bend=0.2, flow='cip')


def pouch_machine(asset, at):
    """FFS pouch machine: film reel on top, forming tube, four heads, jaw block, pouch outfeed conveyor."""
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (2.6, 1.8, 1.0), 'ss', bevel=0.06)
        box((x, y, z + 1.0), (2.6, 1.6, 2.2), 'film', bevel=0.04)                   # guarded head section
        for k in range(4):
            cyl((x - 0.9 + k * 0.6, y, z + 3.2), (x - 0.9 + k * 0.6, y, z + 1.6), 0.07, 'ss', seg=10)
        box((x, y, z + 3.2), (2.8, 1.8, 0.6), 'ss', bevel=0.05)
        cyl((x, y - 0.6, z + 4.3), (x, y + 0.6, z + 4.3), 0.45, 'film', seg=20)     # film reel
        box((x, y, z + 3.8), (0.3, 0.3, 0.5), 'steel', bevel=0)
        cyl((x - 0.6, y, z + 4.0), (x + 0.6, y, z + 4.0), 0.05, 'steel', seg=8)
        box((x + 1.5, y + 0.9, z), (0.6, 0.4, 1.8), 'panel', bevel=0.03)
        conveyor((x, y - 1.0, 0.9), (x, y - 5.0, 0.9), w=0.5, flow='pouch', legs_step=2.0)
        for k in range(5):
            box((x, y - 1.6 - k * 0.7, 0.95), (0.25, 0.35, 0.06), 'milk', bevel=0.02)
        box((x, y - 5.8, 0), (1.4, 1.0, 0.8), 'crate', bevel=0.04)


def evap_condenser(asset, at, fan_rate=2.5):
    """Evaporative condenser for the ammonia plant: casing, coil, drift eliminator, two axial fans on top."""
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (3.0, 6.0, 3.6), 'frp', bevel=0.05)
        box((x, y, z + 3.6), (3.2, 6.2, 0.3), 'steel', bevel=0.03)
        for k in range(2):
            lathe((x, y - 1.5 + k * 3.0, z + 3.9), [(1.25, 0), (1.25, 0.7)], 'steel', seg=24)
            with ctx(spin='y:%.1f' % fan_rate, origin=(x, y - 1.5 + k * 3.0, z + 4.3), name=f'{asset}.fan{k}'):
                for b in range(5):
                    emit(_fanblade((x, y - 1.5 + k * 3.0, z + 4.3), b * TAU / 5, 0.2, 1.15, 0.45), 'dark')
        box((x + 1.6, y, z), (0.3, 5.0, 0.8), 'teal', bevel=0.02)                  # spray pump


def nh3_compressor(asset, at):
    x, y, z = at
    with ctx(asset=asset):
        box((x, y, z), (4.4, 1.6, 0.3), 'dark', bevel=0.03)
        lathe((x - 1.2, y, z + 1.0), [(0.0, 0), (0.45, 0.1), (0.55, 0.3), (0.55, 1.4), (0.45, 1.6), (0.0, 1.7)], 'green', ax=(1, 0, 0), seg=24)
        motor((x + 0.7, y, z + 1.0), (1, 0, 0), 1.4, 0.55, 'blue')
        hvessel((x - 0.4, y + 1.4, z + 0.9), 2.4, 0.4, mat='steel', floor=z)        # oil separator
        box((x - 2.0, y - 0.9, z + 0.3), (0.6, 0.4, 1.6), 'panel', bevel=0.03)
        pipe([(x - 1.2, y, z + 1.6), (x - 1.2, y, z + 3.2), (x + 2.2, y, z + 3.2)], 0.1, 'nh3', seg=10, bend=0.3, flow='nh3', heat='disc')


def crates(at, nx, ny, nz, mat='crate'):
    x, y, z = at
    for i in range(nx):
        for j in range(ny):
            box((x + i * 0.62, y + j * 0.42, z), (0.58, 0.38, 0.3 * nz), mat, bevel=0.02)


# ---------------------------------------------------------------- areas
def reception():
    with ctx(unit='recv', asset='RMRD-01'):
        # dock canopy over six tanker bays, the dock wall, milk analysers and the unloading pumps
        box((-58.0, -6.0, 0), (22.0, 26.0, 0.15), 'concrete', bevel=0.02)
        for k in range(4):
            for yy in (-18.0, 6.0):
                box((-68.0 + k * 6.6, yy, 0), (0.4, 0.4, 7.0), 'struct', bevel=0.01)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((-58.0, -6.0, 7.0), (22.0, 26.0, 0.3), 'roof', bevel=0.04)
        box((-47.0, -6.0, 0), (0.8, 26.0, 1.4), 'concrete2', bevel=0.03)
        for k in range(6):
            yy = -16.0 + k * 4.0
            box((-48.0, yy, 1.4), (1.2, 0.6, 1.1), 'ss', bevel=0.04)                 # unloading pump and air eliminator
            cyl((-48.6, yy, 2.0), (-51.0, yy, 2.0), 0.06, 'ss', seg=8)
        for (yy, c) in ((-14.0, 'white'), (-6.0, 'white'), (2.0, 'ss')):
            truck((-56.0, yy), 0.0, body='ss', tanker=True, cab='white' if c == 'ss' else 'blue')
        box((-44.0, -16.0, 0), (5.0, 5.0, 3.6), 'wall', bevel=0.06)                   # QA dock lab
        box((-44.0, -16.0, 3.6), (5.4, 5.4, 0.3), 'roof', bevel=0.04)
        for k in range(6):
            pipe([(-47.6, -16.0 + k * 4.0, 2.2), (-45.5, -16.0 + k * 4.0, 2.2), (-45.5, -16.0 + k * 4.0, 4.6), (-40.0, 0.0, 4.6)], 0.06, 'ss', seg=8, bend=0.4, flow='milk')
        phe((-46.0, 8.5, 0.15), ln=2.0, h=1.6, w=0.7, plates=26, heat='chill')       # raw milk chiller
    with ctx(unit='recv'):
        cip_skid('CIP-1', (-46.0, -26.0, 0.0))
        for a, yy in (('RMS-01', 4.0), ('RMS-02', 11.0)):
            with ctx(asset=a):
                g = vessel(a, (-38.0, yy, 0.9), 2.3, 9.0, d=0.6, cone=0.5, shell='ss', liquid='milk', fill=0.62, heat='silo', seg=40, legs=0.9)
                agitator(a, g, rate=1.0)
                box((-38.0, yy, g['top']), (1.4, 1.4, 0.08), 'grating', bevel=0)
                pipe([(-38.0, yy, 0.5), (-38.0, yy - 3.0, 0.5), (-36.0, yy - 3.0, 0.5)], 0.07, 'ss', seg=8, bend=0.3, flow='milk')
        platform(-41.0, 2.0, -35.0, 13.0, 11.3, rails=[((-41.0, 2.0), (-35.0, 2.0))])
        stair(-34.0, -3.0, 2.0, 0.0, 11.3)


def process_hall():
    with ctx(unit='proc'):
        for a, x in PAST:
            # balance tank, feed pump, PHE (regeneration, heating, cooling), holding tube, FDV, hot water set
            with ctx(asset=a), xf((x, -9.5, 0.0), 0.0, 1.35):
                vessel(a, (-2.6, 0.0, 0.9), 0.65, 1.0, d=0.3, cone=0.3, shell='ss', liquid='milk', fill=0.6, heat='past', seg=24, legs=0.8)
                pump((-2.6, 2.0, 0.0), 0.0, 0.6)
                phe((-1.0, 0.0, 0.0), ln=3.2, h=2.0, w=0.9, plates=46, heat='past')
                path = []
                for k in range(6):
                    yy = -2.4 + k * 0.32
                    path += [(3.0, yy, 0.6), (3.0, yy, 2.4)] if k % 2 == 0 else [(3.0, yy, 2.4), (3.0, yy, 0.6)]
                pipe(path, 0.05, 'ss', seg=8, bend=0.12, flow='milk', heat='past')
                box((3.0, -1.6, 0), (0.15, 2.2, 2.7), 'steel', bevel=0)
                valve((3.0, -0.4, 2.8), 0.13)                                        # FDV
                box((1.4, -3.0, 0.0), (1.4, 0.9, 1.4), 'ss_dull', bevel=0.05, heat='hw')    # hot water set
                box((-0.4, -3.0, 0.0), (0.8, 0.5, 1.9), 'panel', bevel=0.03)
                pipe([(-2.6, 0.0, 2.6), (-2.6, 2.8, 2.6), (1.0, 2.8, 2.6)], 0.06, 'ss', seg=8, bend=0.3, flow='milk')
        for a, x in (('SEP-1', -29.0), ('SEP-2', -21.0)):
            with xf((x, 0.0, 0.0), 0.0, 1.5):
                separator(a, (0.0, 0.0, 0.0), rate=12.0)
                with ctx(asset=a):
                    pipe([(0.7, 0.0, 0.8), (2.0, 0.0, 0.8), (2.0, -2.0, 2.6)], 0.06, 'ss', seg=8, bend=0.3, flow='milk')
        with xf((-12.5, 0.0, 0.0), 0.0, 1.4):
            homogeniser('HOM-1', (0.0, 0.0, 0.0))
        # pasteurised milk tanks along the north wall
        for k in range(4):
            vessel(None, (-31.0 + k * 5.4, 8.6, 0.8), 2.0, 6.0, d=0.45, cone=0.45, shell='ss', liquid='milk', fill=0.7, heat='milk', seg=32, legs=0.8)
        cip_skid('CIP-2', (-4.0, 9.5, 0.0), rot=-math.pi / 2)
        # pipe bridge along the hall
        for k in range(7):
            box((-34.0 + k * 6.2, 4.2, 0), (0.25, 0.25, 4.6), 'struct', bevel=0)
        box((-15.4, 4.5, 4.6), (38.0, 0.9, 0.12), 'struct', bevel=0)
        for k, m in enumerate(('ss', 'ss', 'pipe_s', 'pipe_w', 'nh3')):
            pipe([(-35.0, 4.1 + k * 0.2, 4.85), (9.5, 4.1 + k * 0.2, 4.85)], 0.07, m, seg=8, bend=0, flow=('milk', 'cream', 'steam', 'chw', 'nh3')[k])
    hall(-36.0, -15.0, 6.0, 14.0, 9.0, unit='proc', bay=6.0)


def packing_and_cold():
    with ctx(unit='pack'):
        pouch_machine('PKG-1', (15.0, -4.0, 0.0))
        pouch_machine('PKG-2', (20.0, -4.0, 0.0))
        with ctx(asset='UHT-1'):
            # UHT skid: tubular heaters, holding tube and the aseptic tank, then the aseptic filler
            box((28.0, -4.0, 0), (5.0, 2.4, 0.2), 'concrete', bevel=0.02)
            for k in range(4):
                cyl((25.8, -4.8 + k * 0.5, 1.2), (30.2, -4.8 + k * 0.5, 1.2), 0.14, 'ss', seg=12)
                cyl((25.8, -4.8 + k * 0.5, 1.6), (30.2, -4.8 + k * 0.5, 1.6), 0.14, 'ss', seg=12)
            box((28.0, -4.0, 0.2), (4.6, 0.12, 1.8), 'steel', bevel=0)
            vessel('UHT-1', (33.0, -6.0, 0.8), 0.9, 2.2, d=0.4, shell='ss', liquid='milk', fill=0.6, heat='uht', seg=28, legs=0.7)
            box((33.0, -1.5, 0), (3.2, 2.0, 2.6), 'white', bevel=0.08)
            box((33.0, -2.55, 1.0), (2.6, 0.06, 1.2), 'glass', bevel=0)
            conveyor((33.0, 0.0, 0.9), (33.0, 2.6, 0.9), w=0.5, flow='pack', legs_step=2.0)
        with ctx(asset='CRD-1'):
            # cup filler and the incubation room (warm, then blast chill)
            box((16.0, 4.5, 0), (5.0, 1.6, 1.2), 'ss', bevel=0.05)
            box((16.0, 4.5, 1.2), (5.0, 1.4, 0.9), 'film', bevel=0.04)
            vessel('CRD-1', (12.3, 4.5, 0.8), 0.8, 1.6, d=0.35, shell='ss', liquid='milk', fill=0.6, heat='curd', seg=24, legs=0.7)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box((24.5, 5.5, 0), (8.0, 4.0, 3.2), 'insul', bevel=0.05, heat='curd')
            with ctx(cut='inner'):
                crates((21.2, 4.0, 0.1), 10, 5, 5, 'crate2')
            conveyor((18.6, 4.5, 0.9), (20.5, 4.5, 0.9), w=0.5, flow='pack', legs_step=2.0)
        cip_skid('CIP-3', (36.0, 2.5, 0.0), rot=math.pi / 2)
    hall(10.0, -16.0, 44.0, 9.0, 8.0, unit='pack', bay=6.0)
    # cold rooms (insulated boxes, roof cover) and the dispatch dock with reefer trucks
    for a, x0, x1 in (('CS-1', 44.5, 57.0), ('CS-2', 57.5, 70.0)):
        with ctx(unit='cold', asset=a):
            box(((x0 + x1) / 2, -6.0, 0), (x1 - x0, 20.0, 0.3), 'concrete', bevel=0.02)
            for (c, s, n) in ((((x0 + x1) / 2, -16.0, 0.3), (x1 - x0, 0.3, 6.0), (0, -1, 0)), (((x0 + x1) / 2, 4.0, 0.3), (x1 - x0, 0.3, 6.0), (0, 1, 0)),
                              ((x0, -6.0, 0.3), (0.3, 20.0, 6.0), (-1, 0, 0)), ((x1, -6.0, 0.3), (0.3, 20.0, 6.0), (1, 0, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(c, s, 'insul', bevel=0.04, heat='cold')
                    if abs(n[1]) > 0.5:
                        for k in range(int((x1 - x0) / 1.2)):
                            box((x0 + 0.6 + k * 1.2, c[1] + n[1] * 0.16, 0.3), (0.05, 0.04, 6.0), 'wall2', bevel=0)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box(((x0 + x1) / 2, -6.0, 6.3), (x1 - x0 + 0.3, 20.3, 0.35), 'insul', bevel=0.04)
                for k in range(2):
                    box((x0 + 3.0 + k * 6.0, -2.0, 6.65), (2.4, 1.6, 1.0), 'steel', bevel=0.05)     # unit coolers' roof boxes
            with ctx(cut='inner'):
                for k in range(3):
                    crates((x0 + 1.0 + k * 3.8, -14.5, 0.3), 4, 14, 6, 'crate' if a == 'CS-1' else 'crate2')
                for k in range(2):
                    box((x0 + 3.0 + k * 6.0, 3.0, 4.6), (2.4, 1.0, 1.1), 'steel', bevel=0.05, heat='cold')     # unit coolers
    with ctx(unit='cold', asset='DSP-1'):
        box((57.0, -20.0, 0), (26.0, 8.0, 1.2), 'concrete2', bevel=0.03)
        for k in range(5):
            box((46.0 + k * 5.5, -20.0, 1.2), (2.6, 0.2, 2.8), 'insul', bevel=0.02)      # dock doors with seals
            box((46.0 + k * 5.5, -24.2, 0.6), (2.4, 0.3, 0.6), 'dark', bevel=0.02)        # dock shelters
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((57.0, -21.5, 4.6), (27.0, 5.0, 0.25), 'roof', bevel=0.03)
        for k in range(3):
            truck((46.0 + k * 11.0, -29.5), -math.pi / 2, body='insul', cab=('blue', 'white', 'red')[k])
        crates((47.0, -19.5, 1.2), 6, 4, 4)


def products_hall():
    with ctx(unit='prod'):
        with ctx(asset='BUT-1'):
            # cream ripening tank, continuous butter maker (churn and working sections) and the butter silo / packer
            vessel('BUT-1', (14.0, 15.5, 0.8), 1.4, 3.0, d=0.5, shell='ss', liquid='cream', fill=0.65, heat='cream', seg=32, legs=0.8)
            hvessel_cut('BUT-1', (20.5, 15.5, 1.4), 3.0, 0.7, mat='ss', liquid='cream', fill=0.4, heat='cream', floor=0.0)
            box((24.0, 15.5, 0.0), (3.0, 1.1, 1.2), 'ss', bevel=0.08)
            cyl((22.6, 15.5, 1.2), (25.4, 15.5, 1.2), 0.42, 'ss', seg=20)
            motor((20.5, 16.7, 1.4), (0, 1, 0), 0.8, 0.3)
            box((27.5, 15.5, 0), (1.6, 1.6, 2.6), 'ss', bevel=0.06)
            emit(g_box((24.0, 15.5, 1.65), (2.6, 0.6, 0.12), 0), 'butter', cut='inner')
        with ctx(asset='GHE-1'):
            # three jacketed ghee kettles with stirrers, clarifier and the residue press
            for k in range(3):
                g = vessel('GHE-1', (13.0 + k * 3.6, 21.0, 1.1), 1.2, 1.6, d=0.5, shell='ss', jacket='ss_dull', jfluid='pipe_s', liquid='ghee', fill=0.75, heat='ghee', jheat='steamj', seg=32, legs=1.1)
                agitator('GHE-1', g, rate=1.2, kind='blade')
            box((24.0, 21.0, 0), (1.6, 1.4, 1.8), 'ss', bevel=0.06)
            lathe((26.6, 21.0, 0.0), [(0.5, 0), (0.5, 0.8), (0.65, 0.9), (0.65, 1.5), (0.2, 1.8)], 'ss', seg=24)
        with ctx(asset='CHZ-1'):
            # four 10 kL double-O cheese vats and the block former tower
            for k in range(4):
                hvessel_cut('CHZ-1', (32.5 + (k % 2) * 7.0, 13.5 + (k // 2) * 5.0, 1.8), 5.0, 1.4, mat='ss', liquid='curd', fill=0.65, heat='cheese', floor=0.0)
            for k in range(2):
                column((44.5, 13.0 + k * 3.0, 0.0), 0.45, 6.0, mat='ss', skirt=0.6, ladder=False, cut=False)
    hall(10.0, 10.0, 47.0, 26.0, 8.0, unit='prod', bay=6.0)


def powder_plant():
    with ctx(unit='powder'):
        with ctx(asset='FFE-1'):
            # falling film evaporator: two calandrias with the separators, TVR on top, condenser
            box((-20.0, 33.0, 0), (14.0, 8.0, 0.3), 'concrete', bevel=0.02)
            for k in range(2):
                cx = -25.0 + k * 4.0
                g = vessel('FFE-1', (cx, 31.5, 1.5), 1.0, 14.0, d=0.5, cone=0.8, shell='ss', heat='ffe', seg=28, nozzles=False, legs=1.4)
                with ctx(cut='inner'):
                    for j in range(10):
                        t = j * TAU / 10
                        cyl((cx + math.cos(t) * 0.55, 31.5 + math.sin(t) * 0.55, 3.0), (cx + math.cos(t) * 0.55, 31.5 + math.sin(t) * 0.55, 15.0), 0.07, 'tubes', seg=5, caps=False)
                    lathe((cx, 31.5, 1.6), [(0.0, 0.2), (0.85, 0.9), (0.85, 1.3), (0.0, 1.3)], 'conc', seg=24, heat='ffe')
                lathe((cx, 35.5, 1.0), [(0.0, 0), (1.3, 0.8), (1.3, 6.0), (0.4, 6.8), (0.3, 7.6)], 'ss', seg=28, heat='ffe')
                pipe([(cx, 31.5, g['top']), (cx, 31.5, g['top'] + 0.6), (cx, 35.5, g['top'] + 0.6), (cx, 35.5, 8.6)], 0.3, 'ss', flow='vapour', bend=0.6)
            cyl((-19.5, 31.5, 17.0), (-15.0, 31.5, 17.0), 0.35, 'steel', seg=16)        # TVR
            lathe((-15.0, 31.5, 17.0), [(0.35, 0), (0.6, 1.0), (0.6, 1.3)], 'steel', ax=(1, 0, 0), seg=16)
            column((-15.0, 35.5, 0.3), 0.8, 8.0, mat='steel', skirt=0.5, ladder=False, cut=False)
            pipe([(-19.5, 31.5, 17.0), (-26.0, 31.5, 17.0), (-26.0, 31.5, 16.0)], 0.2, 'pipe_s', flow='steam', bend=0.4, heat='steam')
            platform(-28.0, 29.0, -13.0, 37.5, 9.0, rails=[((-28.0, 29.0), (-13.0, 29.0))])
            legs(-28.0, 29.0, -13.0, 37.5, 9.0, step=5.0, w=0.3)
            # concentrate to the dryer
            pipe([(-21.0, 35.5, 1.2), (-8.0, 35.5, 1.2), (-8.0, 34.0, 17.0), (-1.5, 34.0, 23.4)], 0.07, 'ss', seg=8, flow='conc', bend=0.8)
        with ctx(asset='SPD-1'):
            # spray dryer: tall chamber with the rotary atomiser, air disperser, hot air duct, fluid bed, cyclones and bag filter
            cx, cy = 2.0, 34.0
            box((cx, cy, 0), (14.0, 12.0, 0.3), 'concrete', bevel=0.02)
            for zz in (6.0, 13.0, 22.5):
                platform(cx - 6.0, cy - 5.5, cx + 6.0, cy + 5.5, zz, rails=[((cx - 6.0, cy - 5.5), (cx + 6.0, cy - 5.5))])
            legs(cx - 6.0, cy - 5.5, cx + 6.0, cy + 5.5, 22.5, step=6.0, w=0.45)
            prof = [(0.4, 0.0), (0.6, 0.0), (4.2, 7.0), (4.2, 15.0), (3.9, 15.6), (1.0, 16.0), (0.0, 16.0)]
            o = (cx, cy, 6.0)
            for q, a0, a1, n in quarters():
                with ctx(cut='cover', panel=new_panel(), n=n):
                    lathe(o, prof, 'ss', seg=48, a0=a0, a1=a1, heat='dryer')
                    for zz in (8.0, 11.0, 14.0, 17.0):
                        lathe(o, [(4.22, zz + 2.0), (4.3, zz + 2.0), (4.3, zz + 2.2), (4.22, zz + 2.2)], 'steel', seg=48, a0=a0, a1=a1)
            with ctx(cut='inner'):
                # spray cone and the powder falling in the cone
                emit(g_lathe((cx, cy, 6.6), [(0.0, 3.0), (2.8, 9.0), (0.6, 14.6), (0.0, 14.6)], seg=32), 'powder', heat='outlet')
            with ctx(cut='inner', spin='y:14', origin=(cx, cy, 21.0), name='SPD-1.atomiser'):
                cyl((cx, cy, 20.4), (cx, cy, 21.4), 0.12, 'steel', seg=12)
                lathe((cx, cy, 20.2), [(0.0, 0), (0.45, 0), (0.45, 0.25), (0.0, 0.25)], 'steel', seg=20)
            box((cx - 1.0, cy - 1.0, 22.0), (2.0, 2.0, 1.6), 'ss', bevel=0.08)            # atomiser drive housing
            duct([(cx - 12.0, cy + 2.0, 3.0), (cx - 9.0, cy + 2.0, 3.0), (cx - 9.0, cy + 2.0, 23.5), (cx - 2.0, cy + 2.0, 23.5), (cx - 1.4, cy + 1.6, 22.6)], 1.2, 1.2, 'clad', flow='hotair', heat='inlet', bend=1.2)
            box((cx - 13.5, cy + 2.0, 0.3), (3.0, 3.0, 4.0), 'orange', bevel=0.08, heat='inlet')      # air heater
            box((cx - 13.5, cy - 2.0, 0.3), (2.4, 2.4, 2.4), 'blue', bevel=0.06)                      # supply fan
            # vibro fluid bed under the cone and the powder conveying to the silo
            box((cx + 2.0, cy - 3.5, 1.6), (7.0, 1.6, 1.2), 'ss', bevel=0.06, heat='outlet')
            for k in range(2):
                cyclone((cx + 7.5 + k * 2.6, cy + 3.0, 10.0), 1.1, 5.4, mat='ss', heat='outlet', legs_h=True)
            box((cx + 9.0, cy - 2.5, 6.0), (4.0, 3.4, 6.0), 'ss_dull', bevel=0.06)                  # bag filter
            emit(g_frustum_rect((cx + 9.0, cy - 2.5, 3.6), (1.0, 1.0), (4.0, 3.4), 2.4), 'ss_dull')
            duct([(cx + 3.8, cy, 8.0), (cx + 6.4, cy + 3.0, 14.0), (cx + 7.5, cy + 3.0, 14.4)], 0.9, 0.9, 'ss', flow='air', bend=0.8)
            duct([(cx + 9.0, cy - 2.5, 12.0), (cx + 9.0, cy - 2.5, 16.5), (cx + 9.0, cy + 6.5, 16.5), (cx + 9.0, cy + 8.0, 4.0)], 0.9, 0.9, 'steel', flow='air', bend=0.8)
            box((cx + 9.0, cy + 8.0, 0.3), (2.4, 2.4, 2.6), 'blue', bevel=0.06)                      # exhaust fan
            stack((cx + 12.5, cy + 8.0, 0.0), 26.0, 0.6, mat='ss', bands=False)
            # powder silo and the 25 kg bag packer
            lathe((cx + 2.0, cy - 9.0, 0.3), [(0.3, 2.0), (1.6, 4.0), (1.6, 10.0), (0.0, 10.6)], 'ss', seg=32)
            for k in range(4):
                t = k * math.pi / 2 + math.pi / 4
                box((cx + 2.0 + math.cos(t) * 1.3, cy - 9.0 + math.sin(t) * 1.3, 0.3), (0.2, 0.2, 4.0), 'struct', bevel=0)
            box((cx + 2.0, cy - 12.0, 0.3), (2.2, 1.6, 2.0), 'panel', bevel=0.05)
            for k in range(4):
                box((cx - 1.0 + k * 0.9, cy - 13.6, 0.3 + (k % 2) * 0.0), (0.7, 0.45, 0.25), 'powder', bevel=0.06)


def utilities():
    with ctx(unit='util'):
        # ammonia engine room (cover hall) with three screw compressors; evaporative condensers outside
        nh3_compressor('NH3-1', (53.0, 15.0, 0.0))
        nh3_compressor('NH3-2', (53.0, 19.5, 0.0))
        nh3_compressor('NH3-3', (53.0, 24.0, 0.0))
        with ctx(asset=None):
            hvessel((61.0, 19.5, 1.6), 6.0, 0.9, mat='steel', floor=0.0)              # HP receiver
        for k, a in enumerate(('NH3-1', 'NH3-2', 'NH3-3')):
            evap_condenser(a, (68.0 + k * 0.0, 13.0 + k * 6.5, 0.0), fan_rate=2.8 if a != 'NH3-2' else 1.2)
            with ctx(asset=a):
                pipe([(55.2, 15.0 + k * 4.5, 3.2), (66.0, 15.0 + k * 4.5, 3.2), (66.0, 13.0 + k * 6.5, 3.6)], 0.1, 'nh3', seg=10, flow='nh3', bend=0.5, heat='disc')
        hall(48.0, 11.5, 64.0, 27.5, 6.5, unit='util', bay=5.4)
        with ctx(asset='IBT-1'):
            # ice bank tank: concrete basin with the ice coils, agitators and chilled water pumps
            box((57.0, 34.0, 0), (18.0, 6.0, 2.6), 'concrete', bevel=0.05)
            emit(g_box((57.0, 34.0, 2.3), (17.4, 5.4, 0.1), 0), 'chw', heat='ibt')
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                for k in range(9):
                    box((49.0 + k * 2.0, 34.0, 2.6), (1.8, 5.8, 0.08), 'grating', bevel=0)
            with ctx(cut='inner'):
                for k in range(14):
                    box((49.0 + k * 1.2, 34.0, 0.6), (0.35, 5.0, 1.6), 'ice', bevel=0.08, heat='ibt')
            for k in range(3):
                motor((50.0 + k * 7.0, 36.2, 2.7), (0, 0, 1), 0.9, 0.3)
            for k in range(3):
                pump((50.0 + k * 3.0, 38.6, 0.0), math.pi / 2, 0.7, mat='teal')
            pipe([(50.0, 40.0, 1.0), (50.0, 42.0, 1.0), (40.0, 42.0, 4.2), (40.0, 4.6, 4.2)], 0.15, 'pipe_w', flow='chw', bend=1.0, heat='ibt')
        with ctx(asset='BLR-1'):
            # FBC boiler (briquette): furnace casing, bed, drum, multicyclone, bag filter, ID fan and stack
            bx, by = 78.0, 20.0
            box((bx, by, 0), (8.0, 8.0, 0.3), 'concrete', bevel=0.02)
            for (c, s, n) in (((bx, by - 2.5, 0.3), (5.0, 0.25, 9.0), (0, -1, 0)), ((bx, by + 2.5, 0.3), (5.0, 0.25, 9.0), (0, 1, 0)),
                              ((bx - 2.5, by, 0.3), (0.25, 5.0, 9.0), (-1, 0, 0)), ((bx + 2.5, by, 0.3), (0.25, 5.0, 9.0), (1, 0, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(c, s, 'casing', bevel=0.04, heat='casing')
                    for k in range(3):
                        zz = 2.0 + k * 2.8
                        box((c[0] + n[0] * 0.2, c[1] + n[1] * 0.2, zz), (s[0] + 0.3 if s[0] > 1 else 0.2, s[1] + 0.3 if s[1] > 1 else 0.2, 0.3), 'struct', bevel=0)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box((bx, by, 9.3), (5.4, 5.4, 0.3), 'casing', bevel=0.03)
            hvessel((bx, by, 10.6), 4.4, 0.6, mat='casing', floor=9.6, heat='steam')
            with ctx(cut='inner'):
                box((bx, by, 0.6), (4.4, 4.4, 0.6), 'bed', bevel=0.04, heat='bed')
                emit(g_frustum_rect((bx, by, 1.2), (4.2, 4.2), (3.0, 3.0), 0.8), 'flame', heat='bed')
            box((bx + 5.0, by, 0.3), (2.0, 3.0, 6.0), 'casing', bevel=0.05, heat='flue')
            box((bx + 5.0, by + 5.0, 0.3), (2.6, 2.6, 5.0), 'ss_dull', bevel=0.05)
            stack((bx + 5.0, by + 9.0, 0.0), 30.0, 0.7, mat='steel', heat='flue')
            box((bx - 6.0, by, 0), (5.0, 7.0, 4.5), 'wall2', bevel=0.06)                   # briquette shed
            box((bx - 6.0, by, 4.5), (5.6, 7.6, 0.3), 'roof', bevel=0.04)
            conveyor((bx - 4.0, by - 1.0, 1.2), (bx - 2.6, by - 1.0, 6.5), w=0.6, flow='fuel', legs_step=99)
            pipe([(bx, by - 0.6, 11.2), (bx, 9.6, 11.2), (40.0, 9.6, 11.2), (40.0, 9.6, 6.0), (40.0, 4.8, 4.9)], 0.15, 'pipe_s', flow='steam', bend=1.5, heat='steam')
        with ctx(asset='ETP-1'):
            # ETP: equalisation tank, DAF, two aeration basins with diffusers, secondary clarifier, sludge dewatering
            ex, ey = 84.0, 46.0
            box((ex, ey, 0), (32.0, 22.0, 0.15), 'concrete2', bevel=0.02)
            for (cx2, cy2, sx, sy, m) in ((ex - 10.0, ey - 6.0, 8.0, 6.0, 'effluent'), (ex, ey - 6.0, 9.0, 6.0, 'effluent'), (ex, ey + 2.0, 9.0, 6.0, 'effluent')):
                box((cx2, cy2, 0), (sx, sy, 3.0), 'concrete', bevel=0.05)
                emit(g_box((cx2, cy2, 2.7), (sx - 0.6, sy - 0.6, 0.06), 0), m)
                handrail((cx2 - sx / 2, cy2 - sy / 2), (cx2 + sx / 2, cy2 - sy / 2), 3.0)
            for k in range(6):
                lathe((ex - 3.0 + (k % 3) * 3.0, ey - 6.0 + (k // 3) * 8.0, 2.78), [(0.6, 0), (0.0, 0.05)], 'white', seg=12)     # diffuser boil
            tank((ex - 10.0, ey + 3.0, 0.4), 3.4, 4.0, mat='steel', liquid='effluent', fill=0.8, stair=False, bands=1, seg=36)   # DAF
            # round clarifier with the bridge
            lathe((ex + 10.0, ey - 2.0, 0.0), [(6.0, 0), (6.0, 3.0), (6.3, 3.0), (6.3, 0)], 'concrete', seg=48)
            emit(g_lathe((ex + 10.0, ey - 2.0, 2.7), [(0.0, 0.0), (5.95, 0.0)], seg=48), 'effluent')
            beam((ex + 4.0, ey - 2.0, 3.6), (ex + 16.0, ey - 2.0, 3.6), 0.5, 'struct')
            cyl((ex + 10.0, ey - 2.0, 3.0), (ex + 10.0, ey - 2.0, 4.0), 0.5, 'steel', seg=14)
            box((ex + 10.0, ey + 8.0, 0), (6.0, 4.0, 4.0), 'wall2', bevel=0.05)              # sludge dewatering house
            box((ex + 10.0, ey + 8.0, 4.0), (6.4, 4.4, 0.3), 'roof', bevel=0.04)
            box((ex - 10.0, ey + 8.5, 0), (5.0, 3.6, 3.0), 'panel', bevel=0.05)               # blower room / OCEMS
            pipe([(40.0, -10.0, 0.4), (72.0, -10.0, 0.4), (72.0, 40.0, 0.4), (ex - 14.0, ey - 6.0, 0.4)], 0.12, 'pipe_p', flow='effluent', bend=1.5)
        with ctx(asset='GRID-01'):
            transformer((92.0, 14.0, 0.0), 1.6)
            bay((92.0, 24.0), 16.0, 10.0, h=8.0, bays=2)
            box((84.0, 8.0, 0), (5.0, 3.0, 3.2), 'wall', bevel=0.05)
            box((84.0, 8.0, 3.2), (5.4, 3.4, 0.25), 'roof', bevel=0.03)
            pipe([(92.0, 15.0, 3.0), (84.0, 9.0, 1.0), (70.0, 9.0, 1.0)], 0.12, 'dark', flow='power', bend=1.0)


def site():
    ground((14.0, 12.0), (196.0, 96.0), 'paving2')
    road((-96.0, -6.0), (-70.0, -6.0), w=8.0)          # milk tanker road to the reception dock
    road((-70.0, -14.0), (-70.0, 4.0), w=7.0)
    road((57.0, -30.0), (57.0, -36.0), w=30.0)          # dispatch apron for the reefer trucks
    for (x, y, alt) in ((-80.0, 20.0, False), (-74.0, 30.0, True), (-60.0, 36.0, False), (100.0, -20.0, True), (-20.0, -30.0, False)):
        tree((x, y), 1.0, alt)


def build():
    mats()
    site()
    reception()
    process_hall()
    packing_and_cold()
    products_hall()
    powder_plant()
    utilities()


VIEWS = {
    'overview': ((-120, -120, 90), (8, 12, 2), 30),
    'proc': ((-40, -42, 22), (-18, -3, 2), 30),
    'powder': ((-34, 0, 30), (-6, 34, 10), 30),
    'util': ((40, -8, 30), (70, 28, 2), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'dairy.glb')
