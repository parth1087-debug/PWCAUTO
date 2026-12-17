"""Krishnamai Sugars & Bioenergy, Kurundwad: the 3D twin of the integrated complex, built with Blender (bpy) and
exported as one GLB for the web viewer (twin-gltf.jsx).

    python web/scripts/blender/sugar.py --out web/public/models/sugar.glb [--pack] [--renders DIR]

Asset ids from demos/sugar.js. South row, west to east, as the cane goes: cane yard with weighbridges and two
unloaders (YARD-01), feeder table and cane carrier (CC-01), shredder SHR-01 and fibrizer FIB-01, the six-mill tandem
MILL-1..6 with intermediate carriers and imbibition (MT-01), the boiling house (juice heaters, sulphitation and
clarifier CLR-01, quintuple evaporator EVAP-01, continuous pans PAN-A/B, crystalliser CRY-B, centrifugals CEN-A/B)
and the sugar house (dryer DRY-01, bagging BAG-01). North row: bagasse boilers BLR-01/02 with air heaters, ESPs and
the stack, the 30 MW turbine hall TG-01 with its cooling tower, and the 132 kV export bay GRID-01. East: molasses
tank MOL-01, fermenters FER-1..4, distillation DIST-01 and molecular sieve DEH-01, spent wash MEE-01 and the
incineration boiler IB-01.

Cutaway: halls lose the roof and the walls facing the camera; vessels open by the quarter facing the camera and show
juice, massecuite, wash and spirit inside; the shredder rotor, centrifugal baskets, turbine rotor and agitators turn.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plant_kit import *  # noqa: F401,F403,E402
from plant_kit import (V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, material, g_box, g_prism,  # noqa: E402
                       g_frustum_rect, g_lathe, base_mats, vessel, agitator, motor, pump, valve, hvessel, hvessel_cut, tank,
                       column, platform, legs, handrail, stair, hall, shed, conveyor, cyclone, stack, ct_cells,
                       transformer, bay, truck, tree, ground, road, obox, quarters, g_band, run, TAU)

MILLS = [('MILL-%d' % (i + 1), -44.0 + 7.6 * i) for i in range(6)]
MY = 0.0
ZT = 4.2                     # top roller axis
EVX = [24.0, 30.5, 37.0, 43.5, 50.0]
FER = [('FER-1', 76.0), ('FER-2', 87.0), ('FER-3', 98.0), ('FER-4', 109.0)]
BLR = [('BLR-01', -42.0), ('BLR-02', -18.0)]
BY0, BY1 = 34.0, 43.0        # boiler furnace front and back


def mats():
    base_mats()
    material('cane', '#7d8a45', 0.0, 0.85)
    material('bagasse', '#c9b27a', 0.0, 0.95)
    material('sugar', '#f1efe8', 0.0, 0.6)
    material('juice', '#b98d3c', 0.0, 0.2, alpha=0.75)
    material('syrup', '#8a5a24', 0.0, 0.15, alpha=0.8)
    material('mass', '#6b4a26', 0.0, 0.4)
    material('molasses', '#3a2614', 0.0, 0.2)
    material('wash', '#c7a36a', 0.0, 0.25, alpha=0.7)
    material('spirit', '#cfe0e8', 0.0, 0.08, alpha=0.6)
    material('spentwash', '#4a3524', 0.0, 0.3)
    material('roller', '#4b4f55', 0.7, 0.35)
    material('mill', '#3f5e7d', 0.3, 0.45)      # mill housings
    material('gear', '#5a6670', 0.5, 0.45)
    material('tubes', '#a7adb2', 0.8, 0.3)
    material('grate', '#5c4a3a', 0.4, 0.6)
    material('flame', '#ff9a3a', 0.0, 0.5, emit=('#ff8a2a', 3.0))
    material('refract', '#a8694c', 0.0, 0.8)
    material('bag', '#e4ddc8', 0.0, 0.85)
    material('genset', '#3f6a58', 0.3, 0.45)


# ---------------------------------------------------------------- cane yard, carrier, preparation
def cane_yard():
    with ctx(unit='cane', asset='YARD-01'):
        box((-100, -10, 0), (34, 34, 0.1), 'concrete2', bevel=0)
        # four weighbridges on the way in, with the weighbridge cabin
        for k in range(4):
            yy = -24.5 + k * 4.2
            box((-118, yy, 0.08), (16, 3.2, 0.14), 'steel', bevel=0.02)
            box((-118, yy, 0.22), (15.6, 3.0, 0.04), 'dark', bevel=0)
            for sx in (-7.6, 7.6):
                box((-118 + sx, yy, 0.08), (0.3, 3.4, 0.3), 'yellow', bevel=0)
        box((-118, -30.5, 0), (5, 3.2, 3.0), 'wall', bevel=0.06)
        box((-118, -30.5, 3.0), (5.6, 3.8, 0.3), 'roof', bevel=0.04)
        box((-115.6, -30.5, 1.2), (0.06, 2.4, 1.1), 'glass', bevel=0)
        # two overhead cane unloaders (gantry cranes with grabs) over the feeder table
        for k, gx in enumerate((-101.0, -91.0)):
            for yy in (-18.0, 8.0):
                for dx in (-2.2, 2.2):
                    box((gx + dx, yy, 0), (0.6, 0.6, 13.5), 'yellow', bevel=0.03)
                box((gx, yy, 13.5), (5.2, 1.0, 0.9), 'yellow', bevel=0.04)
                beam((gx - 2.2, yy, 2.0), (gx + 2.2, yy, 12.6), 0.18, 'yellow')
            for dx in (-2.2, 2.2):
                box((gx + dx, -5, 14.4), (0.7, 27, 1.2), 'yellow', bevel=0.04)
            ty = -9.0 + k * 8
            box((gx, ty, 15.6), (5.6, 3.2, 1.4), 'yellow', bevel=0.06)
            box((gx + 1.2, ty, 17.0), (2.0, 2.0, 1.6), 'wall', bevel=0.06)
            for dx in (-0.6, 0.6):
                cyl((gx + dx, ty, 15.6), (gx + dx, ty, 9.5), 0.04, 'dark', seg=6)
            # grab: two jaws, closed, with cane in it
            obox((gx, ty - 0.9, 8.4), (2.6, 0.8, 1.8), 'yellow', rx=0.35)
            obox((gx, ty + 0.9, 8.4), (2.6, 0.8, 1.8), 'yellow', rx=-0.35)
            box((gx, ty, 9.3), (2.4, 1.2, 0.6), 'dark', bevel=0.05)
        # cane trucks: two at the feeder table, one in the queue, a tractor trailer on the weighbridge
        truck((-92, -16.0), 0.0, body='green', load='cane', cab='blue')
        truck((-104, -16.0), 0.0, body='orange', load='cane', cab='red')
        truck((-118, -20.3), 0.0, body='green', load='cane', cab='white')
        # cane piled on the yard next to the table
        for (cx, cy, s) in ((-110, -2, 1.0), (-110, 6, 0.8)):
            emit(g_frustum_rect((cx, cy, 0.1), (8 * s, 6 * s), (5 * s, 3 * s), 2.2 * s), 'cane')


def carrier():
    with ctx(unit='cane', asset='CC-01'):
        # feeder table: wide slat conveyor across the yard into the carrier pit
        box((-96, -3, 0), (16, 10, 1.4), 'concrete2', bevel=0.04)
        for k in range(14):
            box((-103.5 + k * 1.15, -3, 1.4), (0.9, 9.4, 0.12), 'steel', bevel=0)
        emit(g_frustum_rect((-96, -3, 1.52), (14, 8.4), (11, 6.0), 1.0), 'cane')
        for sy in (-1, 1):
            box((-96, -3 + sy * 5.0, 1.4), (16, 0.2, 1.6), 'steel', bevel=0)
        # main cane carrier: level in the pit, then the incline up to the shredder and fibrizer
        pts = [(-88.0, 0.0, 1.0), (-74.0, 0.0, 1.0), (-52.0, 0.0, 9.6)]
        for a, b in zip(pts[:-1], pts[1:]):
            conveyor(a, b, w=2.4, mat='belt', flow='cane', legs_step=3.5)
            for sy in (-1, 1):
                beam((a[0], sy * 1.5, a[2] + 0.4), (b[0], sy * 1.5, b[2] + 0.4), 0.9, 'steel')
        # cane blanket on the carrier
        emit(g_frustum_rect((-82, 0, 1.1), (11, 2.2), (11, 1.6), 0.6), 'cane')
        # kicker and leveller drums, carrier drive at the head
        for (kx, kz) in ((-80.0, 2.6), (-70.0, 4.3)):
            cyl((kx, -1.6, kz), (kx, 1.6, kz), 0.55, 'steel', seg=16)
            box((kx, -2.4, kz - 0.6), (1.2, 0.8, 1.2), 'blue', bevel=0.05)
        box((-51, 2.4, 8.6), (1.4, 1.2, 1.2), 'gear', bevel=0.05)
        motor((-51, 3.0, 9.2), (0, 1, 0), 1.0, 0.35)
        box((-51, 0, 0), (2.0, 3.6, 8.8), 'struct', bevel=0.02)


def preparator(asset, x, z, ln=2.6, r=1.0, hood='green', rate=6.0):
    """Shredder / fibrizer over the carrier: rotor of hammers along y inside a hood, big motor on the side."""
    with ctx(unit='cane', asset=asset):
        # hood (cover: the upper half opens in cutaway, the rotor shows)
        for q, a0, a1, _ in quarters(0.0):
            mid = a0 + math.pi / 4
            if math.sin(mid) < 0:
                continue
            with ctx(cut='cover', panel=new_panel(), n=(math.cos(mid), 0, math.sin(mid))):
                lathe((x, -ln / 2 - 0.15, z), [(r + 0.35, 0), (r + 0.35, ln + 0.3)], hood, ax=(0, 1, 0), seg=28, a0=a0, a1=a1, phase=0.0)
                for yy in (-ln / 2 - 0.15, ln / 2 + 0.15):
                    lathe((x, yy, z), [(0.25, 0), (r + 0.35, 0)], hood, ax=(0, 1, 0), seg=28, a0=a0, a1=a1, phase=0.0)
        box((x, 0, z - r - 0.6), (2 * r + 0.9, ln + 0.4, r + 0.6), hood, bevel=0.06)
        # pedestals and bearing blocks
        for yy in (-ln / 2 - 0.6, ln / 2 + 0.6):
            box((x, yy, 0), (1.6, 0.8, z - 0.4), 'concrete2', bevel=0.04)
            box((x, yy, z - 0.45), (1.0, 0.7, 0.9), 'dark', bevel=0.04)
        cyl((x, -ln / 2 - 1.2, z), (x, ln / 2 + 1.0, z), 0.22, 'steel', seg=14)
        # drive: coupling and the 2.5 MW motor on the south side
        cyl((x, -ln / 2 - 1.2, z), (x, -ln / 2 - 1.9, z), 0.45, 'yellow', seg=18)
        box((x, -ln / 2 - 4.4, 0), (2.4, 3.6, z - 1.2), 'concrete2', bevel=0.04)
        motor((x, -ln / 2 - 2.1, z), (0, -1, 0), 2.6, 1.05, 'blue')
        box((x, -ln / 2 - 3.4, z + 1.0), (1.2, 1.0, 0.7), 'blue', bevel=0.04)
    with ctx(unit='cane', asset=asset, cut='inner', spin='z:-%.1f' % rate, origin=(x, 0, z), name=f'{asset}.rotor'):
        cyl((x, -ln / 2, z), (x, ln / 2, z), r * 0.45, 'steel', seg=16)
        for k in range(8):
            t = k * TAU / 8
            for j in range(5):
                yy = -ln / 2 + 0.25 + j * (ln - 0.5) / 4 + (0.12 if k % 2 else 0)
                obox((x + math.cos(t) * r * 0.72, yy, z + math.sin(t) * r * 0.72), (r * 0.55, 0.1, 0.2), 'roller', ry=-t)


def preparation():
    preparator('SHR-01', -66.0, 6.3, rate=7.0)
    preparator('FIB-01', -58.5, 8.4, hood='teal', rate=8.0)


# ---------------------------------------------------------------- mill tandem
def mill(asset, x):
    """Three-roller mill with a two-roller pressure feeder and Donnelly chute, hydraulic caps, gearing and drive."""
    with ctx(unit='mill', asset=asset):
        box((x, MY, 0), (4.6, 6.0, 1.2), 'concrete2', bevel=0.05)
        # side housings (cheeks) with the roller bearings and the hydraulic caps on the top roller
        for sy in (-1, 1):
            yy = MY + sy * 1.45
            box((x, yy, 1.2), (3.4, 0.55, 2.0), 'mill', bevel=0.08)
            emit(g_frustum_rect((x, yy, 3.2), (3.4, 0.55), (2.2, 0.55), 2.2), 'mill')
            box((x, yy, 5.4), (2.2, 0.55, 0.7), 'mill', bevel=0.06)
            cyl((x, yy, 6.1), (x, yy, 6.9), 0.32, 'steel', seg=14)
            cyl((x, yy, 6.9), (x, yy, 7.05), 0.4, 'dark', seg=14)
            for (bx, bz) in ((-0.78, 3.25), (0.78, 3.25), (0.0, ZT)):
                cyl((x + bx, yy - 0.3, bz), (x + bx, yy + 0.3, bz), 0.42, 'dark', seg=16)
        # hydraulic accumulator by the mill
        cyl((x + 1.9, MY + 2.6, 1.2), (x + 1.9, MY + 2.6, 3.6), 0.22, 'red', seg=12)
        # juice tray and trash plate under the rollers
        emit(g_frustum_rect((x, MY, 1.3), (2.4, 2.2), (3.2, 2.4), 0.9), 'steel')
        # pressure feeder rollers and the Donnelly chute (fed by the intermediate carrier)
        for (bx, bz) in ((-1.55, 4.9), (-0.85, 5.75)):
            cyl((x + bx, MY - 1.2, bz), (x + bx, MY + 1.2, bz), 0.42, 'roller', seg=18)
        emit(g_frustum_rect((x - 1.6, MY, 6.4), (1.0, 2.2), (1.6, 2.3), 4.0), 'steel')
        for zz in (7.4, 8.6, 9.8):
            box((x - 1.6, MY, zz), (1.6, 2.4, 0.12), 'struct', bevel=0)
        # gearing: open spur gears on the drive side, planetary gearbox and the motor (VFD drive)
        for (bx, bz, rr) in ((-0.78, 3.25, 0.7), (0.78, 3.25, 0.7), (0.0, ZT, 0.72)):
            cyl((x + bx, MY - 1.75, bz), (x + bx, MY - 2.05, bz), rr, 'gear', seg=24)
        cyl((x, MY - 1.75, ZT), (x, MY - 3.4, ZT), 0.16, 'steel', seg=10)
        box((x, MY - 4.3, 1.2), (2.2, 1.8, 2.2), 'gear', bevel=0.08)
        lathe((x, MY - 3.4, ZT - 0.6), [(0.5, 0), (0.75, 0.2), (0.75, 1.0), (0.5, 1.2)], 'gear', ax=(0, -1, 0), seg=20, cap0=True, cap1=True)
        box((x, MY - 6.8, 0.0), (1.8, 2.6, 1.2), 'concrete2', bevel=0.04)
        motor((x, MY - 5.6, 2.0), (0, -1, 0), 2.0, 0.75, 'blue')
    # rollers turn (top roller over, feed and discharge under): grooved shells, always visible between the cheeks
    for k, (bx, bz, d) in enumerate(((0.0, ZT, -1), (-0.78, 3.25, 1), (0.78, 3.25, 1))):
        with ctx(unit='mill', asset=asset, spin='z:%.2f' % (0.5 * d), origin=(x + bx, MY, bz), name=f'{asset}.roll{k}'):
            cyl((x + bx, MY - 1.18, bz), (x + bx, MY + 1.18, bz), 0.53, 'roller', seg=24)
            for j in range(9):
                yy = MY - 1.0 + j * 0.25
                lathe((x + bx, yy, bz), [(0.55, 0), (0.55, 0.08)], 'steel', ax=(0, 1, 0), seg=24)
            cyl((x + bx, MY - 1.75, bz), (x + bx, MY + 1.75, bz), 0.22, 'steel', seg=12)


def tandem():
    for a, x in MILLS:
        mill(a, x)
    with ctx(unit='mill', asset='MT-01'):
        # intermediate rake carriers: from each mill's discharge up to the next chute
        for (a, x), (b, x2) in zip(MILLS[:-1], MILLS[1:]):
            conveyor((x + 1.2, MY, 2.6), (x2 - 1.6, MY, 10.4), w=1.9, flow='bagasse', legs_step=99)
            for sy in (-1, 1):
                beam((x + 1.2, MY + sy * 1.15, 2.9), (x2 - 1.6, MY + sy * 1.15, 10.7), 0.5, 'steel')
            box((x2 - 1.7, MY + 1.6, 10.4), (0.9, 0.7, 0.7), 'gear', bevel=0.04)
        # feed from the fibrizer to mill 1
        conveyor((-52.0, MY, 9.6), (-45.6, MY, 10.4), w=2.0, flow='cane', legs_step=99)
        # imbibition: hot water header over mill 6 and juice to the mills before; mixed juice tank and screen
        x6 = MILLS[-1][1]
        pipe([(x6 + 5, MY + 4.5, 0.6), (x6 + 5, MY + 4.5, 8.0), (x6 - 0.5, MY + 4.5, 8.0), (x6 - 0.5, MY + 1.3, 8.0), (x6 - 0.5, MY + 1.3, 7.0)], 0.09, 'pipe_w', flow='water', bend=0.4)
        for (a, x) in MILLS[1:-1]:
            pipe([(x + 1.6, MY + 3.2, 1.2), (x + 1.6, MY + 3.2, 7.4), (x - 0.9, MY + 3.2, 7.4), (x - 0.9, MY + 1.3, 7.4)], 0.08, 'pipe_p', flow='juice', bend=0.3)
        hvessel((-25, MY + 6.5, 1.4), 16, 0.9, mat='steel')
        box((-36.0, MY + 6.5, 0), (3.2, 2.4, 3.4), 'steel', bevel=0.05)    # rotary screen house
        cyl((-37.4, MY + 6.5, 2.8), (-34.6, MY + 6.5, 2.8), 0.8, 'tubes', seg=20)
        # final bagasse: from mill 6 to the boiler bagasse carrier (north), and the bagasse elevator
        conveyor((x6 + 1.2, MY, 2.6), (x6 + 7.0, MY, 4.0), w=1.9, flow='bagasse', legs_step=99)
    hall(-50, -12, 2, 12, 15.0, unit='mill', bay=7.6)
    with ctx(unit='mill', asset=None):
        # EOT crane over the tandem
        box((-24, 0, 12.6), (3.0, 23.2, 1.2), 'yellow', bevel=0.06)
        box((-24, -3, 13.8), (2.6, 3.0, 1.0), 'yellow', bevel=0.06)
        for yy in (-11.3, 11.3):
            box((-24, yy, 12.0), (50, 0.5, 0.6), 'struct', bevel=0)
        # operating floor along the drive side
        platform(-49, -10.5, 1, -8.0, 3.6, rails=[((-49, -8.0), (1, -8.0))])
        legs(-49, -10.5, 1, -8.0, 3.6, step=7.6, w=0.25)


def mixed_juice():
    with ctx(unit='mill', asset='MT-01'):
        pipe([(-16.6, 6.5, 1.4), (-4, 6.5, 1.4), (-4, 6.5, 9.5), (4, 6.5, 9.5), (8, -6, 9.5), (9.5, -9.0, 9.5)], 0.16, 'pipe_p', flow='juice', bend=1.0, asset='CLR-01')


# ---------------------------------------------------------------- boiling house
def clarification():
    with ctx(unit='boil', asset='CLR-01'):
        # juice heaters: vertical shell-and-tube on a stand
        platform(6.5, -15, 15.5, -9.5, 4.0, rails=[((6.5, -15), (15.5, -15))])
        legs(6.5, -15, 15.5, -9.5, 4.0, step=4.5)
        for k in range(4):
            hx = 7.6 + k * 2.2
            lathe((hx, -12.2, 4.0), [(0.0, 0), (0.55, 0.15), (0.62, 0.3), (0.62, 4.6), (0.55, 4.8), (0.0, 5.0)], 'steel', seg=20, heat='clar')
            for zz in (4.7, 8.3):
                cyl((hx, -12.2, zz), (hx, -12.9, zz), 0.12, 'steel', seg=8)
        pipe([(7.6, -12.9, 4.7), (7.6, -14.0, 4.7), (14.2, -14.0, 4.7), (14.2, -12.9, 4.7)], 0.1, 'pipe_p', flow='juice', bend=0.3)
        # sulphur burner and sulphitation tower
        column((18.0, -13.2, 0.0), 0.8, 7.5, mat='steel', heat='clar', skirt=1.0, trays=4, ladder=False)
        box((18.0, -10.6, 0), (2.0, 1.4, 1.4), 'orange', bevel=0.05)
        cyl((18.0, -10.6, 1.4), (18.0, -12.4, 6.0), 0.12, 'steel', seg=8)
        # SRI clarifier (multi-tray): juice inside, trays and the scraper shaft in cutaway
        g = vessel('CLR-01', (12.5, -2.5, 0.4), 4.0, 5.6, d=0.9, shell='steel', liquid='juice', fill=0.85, heat='clar', seg=48)
        with ctx(cut='inner'):
            for k in range(4):
                zz = 0.4 + 0.9 + 0.6 + k * 1.25
                lathe((12.5, -2.5, zz), [(0.4, 0.5), (3.9, 0.0)], 'steel', seg=40)
        agitator('CLR-01', g, rate=0.3, kind='blade', mat='steel')
        box((12.5, 1.8, 0), (2.4, 1.6, 2.0), 'steel', bevel=0.05)      # mud filter feed
        pump((16.5, 2.5, 0.0), 0.0, 0.8)


def evaporators():
    """Quintuple effect: Robert bodies with calandria tubes, juice level and the vapour line to the next body."""
    with ctx(unit='boil'):
        platform(21, -14.5, 53, -4.0, 4.5, rails=[((21, -14.5), (53, -14.5))])
        legs(21, -14.5, 53, -4.0, 4.5, step=6.5)
        for i, x in enumerate(EVX):
            r = 2.1 - i * 0.1
            g = vessel('EVAP-01', (x, -9.3, 4.6), r, 6.6, d=1.0, shell='clad', liquid='juice' if i < 3 else 'syrup', fill=0.34, heat='e%d' % (i + 1), seg=40)
            with ctx(asset='EVAP-01', cut='inner'):
                # calandria: tube plates and the tube bundle around the downtake
                for zz in (g['z0'] + g['d0'] + 0.5, g['z0'] + g['d0'] + 2.4):
                    lathe((x, -9.3, zz), [(0.5, 0), (r - 0.06, 0), (r - 0.06, 0.08), (0.5, 0.08)], 'tubes', seg=36)
                for k in range(18):
                    t = k * TAU / 18
                    for rr in (r * 0.45, r * 0.75):
                        cyl((x + math.cos(t + rr) * rr, -9.3 + math.sin(t + rr) * rr, g['z0'] + g['d0'] + 0.5), (x + math.cos(t + rr) * rr, -9.3 + math.sin(t + rr) * rr, g['z0'] + g['d0'] + 2.48), 0.06, 'tubes', seg=5, caps=False)
                cyl((x, -9.3, g['z0'] + g['d0'] + 0.3), (x, -9.3, g['z0'] + g['d0'] + 2.6), 0.45, 'tubes', seg=16, caps=False)
            with ctx(asset='EVAP-01'):
                # level glass, juice transfer to the next body
                box((x - r - 0.1, -9.3, g['z0'] + 1.4), (0.12, 0.2, 2.0), 'glass', bevel=0)
                if i < 4:
                    pipe([(x + 0.8, -9.3 - r * 0.7, 4.8), (x + 0.8, -9.3 - r - 0.6, 4.8), (EVX[i + 1] - 0.8, -9.3 - r - 0.6, 4.8), (EVX[i + 1] - 0.8, -9.3 - r * 0.7, 4.8)], 0.08, 'pipe_p', flow='juice', bend=0.3)
                    # vapour from this body's top into the next body's calandria
                    top = g['top']
                    nx = EVX[i + 1]
                    pipe([(x, -9.3, top - 0.1), (x, -9.3, top + 0.8), (x + 1.6, -9.3, top + 0.8), (nx - r * 0.9 - 0.4, -9.3, top - 2.2), (nx - r * 0.9 - 0.4, -9.3, 7.0), (nx - r + 0.05, -9.3, 7.0)], 0.32 - i * 0.03, 'pipe_s', flow='vapour', bend=0.8, heat='e%d' % (i + 1))
        # exhaust steam from the turbine into body 1 and the last vapour to the condenser
        with ctx(asset='EVAP-01'):
            pipe([(16.0, 14.0, 15.0), (16.0, -2.0, 15.0), (21.0, -9.3, 13.0), (21.0, -9.3, 7.0), (EVX[0] - 2.1, -9.3, 7.0)], 0.4, 'pipe_s', flow='steam', bend=1.5, heat='exh')
            column((55.6, -12.0, 4.5), 0.7, 6.0, mat='steel', skirt=0.2, ladder=False, cut=False)   # condenser
            pipe([(EVX[-1], -9.3, 12.2), (EVX[-1], -9.3, 13.0), (55.6, -11.0, 13.0), (55.6, -12.0, 12.2)], 0.3, 'pipe_s', flow='vapour', bend=0.8)
            cyl((55.6, -12.0, 4.5), (55.6, -12.0, 0.4), 0.18, 'steel', seg=10)      # barometric leg
            for k in range(5):
                pump((22 + k * 6.5, -5.5, 0.0), 0.0, 0.7)


def pans_and_centrifugals():
    with ctx(unit='boil'):
        # pan floor at 7.5 m on the north side
        platform(6.5, 2.5, 46, 14.5, 7.5, rails=[((6.5, 2.5), (46, 2.5))], cover=True)
        legs(6.5, 2.5, 46, 14.5, 7.5, step=6.5)
        stair(47.0, -3.5, 3.0, 0.0, 7.5)
        for a, x0 in (('PAN-A', 16.5), ('PAN-B', 34.5)):
            with ctx(asset=a):
                hvessel_cut(a, (x0, 9.0, 10.4), 11.0, 2.3, mat='clad', liquid='mass', fill=0.55, heat='pan', floor=7.5)
                # vapour domes, catchalls and the vapour line to the condenser
                for dx in (-3.0, 0.0, 3.0):
                    lathe((x0 + dx, 9.0, 12.4), [(0.9, 0), (0.9, 1.2), (0.6, 1.7), (0.3, 1.9)], 'clad', seg=24)
                pipe([(x0 + 3.0, 9.0, 14.2), (x0 + 3.0, 9.0, 16.0), (x0 + 6.2, 9.0, 16.0)], 0.35, 'pipe_s', flow='vapour', bend=0.6)
                column((x0 + 6.2, 11.8, 7.5), 0.6, 7.0, mat='steel', skirt=0.3, ladder=False, cut=False)
                pipe([(x0 + 6.2, 9.0, 16.0), (x0 + 6.2, 11.8, 16.0), (x0 + 6.2, 11.8, 15.4)], 0.35, 'pipe_s', bend=0.4)
                # massecuite out to the receiver and crystalliser
                pipe([(x0 + 5.0, 9.0, 8.6), (x0 + 6.2, 6.0, 7.8), (x0 + 6.2, 4.4, 7.8)], 0.15, 'pipe_p', flow='mass', bend=0.6)
        # syrup to the pans from the last evaporator body
        with ctx(asset='EVAP-01'):
            pipe([(EVX[-1] + 1.4, -9.3, 4.8), (EVX[-1] + 2.5, -9.3, 8.6), (EVX[-1] + 2.5, 5.0, 8.6), (40.0, 6.6, 8.6)], 0.1, 'pipe_p', flow='syrup', bend=0.6)
        # batch centrifugals (A): four machines on the station floor at 3.5 m with the mixer over them
        with ctx(asset='CEN-A'):
            platform(8.0, 1.0, 26.0, 6.0, 3.5, rails=[((8.0, 1.0), (26.0, 1.0))])
            legs(8.0, 1.0, 26.0, 6.0, 3.5, step=4.5)
            hvessel((17.0, 4.6, 6.4), 15.0, 0.85, mat='steel', saddle=False)          # massecuite mixer
            for k in range(4):
                cx = 10.5 + k * 4.4
                for q, a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((cx, 3.0, 3.5), [(0.4, -0.6), (1.15, -0.4), (1.15, 1.1), (0.9, 1.3), (0.5, 1.35)], 'ss', seg=32, a0=a0, a1=a1)
                motor((cx, 3.0, 4.95), (0, 0, 1), 1.6, 0.55, 'blue')
                cyl((cx, 3.0, 6.6), (cx, 4.0, 6.0), 0.14, 'ss', seg=8)
                box((cx + 1.3, 1.6, 3.5), (0.5, 0.4, 1.3), 'panel', bevel=0.03)
                with ctx(cut='inner', spin='y:9', origin=(cx, 3.0, 3.9), name=f'CEN-A.basket{k}'):
                    lathe((cx, 3.0, 3.0), [(0.15, 0.0), (0.95, 0.15), (0.95, 1.05), (0.7, 1.1)], 'tubes', seg=28)
                    for j in range(6):
                        t = j * TAU / 6
                        obox((cx + math.cos(t) * 0.75, 3.0 + math.sin(t) * 0.75, 3.6), (0.12, 0.1, 0.9), 'sugar', rz=t)
            # sugar out on the grasshopper conveyor to the sugar house
            conveyor((9.0, 1.6, 2.6), (58.0, 1.6, 2.6), w=0.7, flow='sugar', legs_step=99, solid=False)
        # continuous centrifugals (B): conical baskets
        with ctx(asset='CEN-B'):
            platform(28.0, 1.0, 40.0, 6.0, 3.5, rails=[((28.0, 1.0), (40.0, 1.0))])
            legs(28.0, 1.0, 40.0, 6.0, 3.5, step=4.0)
            for k in range(2):
                cx = 31.5 + k * 5.0
                for q, a0, a1, n in quarters():
                    with ctx(cut='cover', panel=new_panel(), n=n):
                        lathe((cx, 3.0, 3.5), [(0.5, -0.4), (1.2, 0.0), (1.4, 1.1), (0.6, 1.4)], 'ss', seg=32, a0=a0, a1=a1)
                motor((cx, 3.0, 4.9), (0, 0, 1), 1.4, 0.5, 'blue')
                with ctx(cut='inner', spin='y:12', origin=(cx, 3.0, 4.0), name=f'CEN-B.basket{k}'):
                    lathe((cx, 3.0, 3.6), [(0.25, 0.0), (1.15, 1.0), (1.2, 1.05)], 'tubes', seg=28)
            # B-heavy molasses to the distillery tank
            pipe([(36.5, 3.0, 2.8), (36.5, -2.5, 1.2), (60.0, -2.5, 1.2), (60.0, -19.0, 1.2), (60.0, -19.0, 5.5), (99.0, -19.0, 5.5), (99.0, -4.0, 5.5), (101.0, -1.0, 2.0)], 0.12, 'pipe_p', flow='molasses', bend=1.0, asset='MOL-01')
        # vertical crystalliser for B massecuite (cooling elements inside)
        g = vessel('CRY-B', (53.0, 8.5, 0.6), 2.4, 11.0, d=0.8, shell='clad', liquid='mass', fill=0.86, heat='cryst', seg=40, skirt=0.6)
        with ctx(asset='CRY-B', cut='inner'):
            for k in range(6):
                zz = g['z0'] + g['d0'] + 0.9 + k * 1.6
                cyl((53.0 - 2.1, 8.5, zz), (53.0 + 2.1, 8.5, zz), 0.1, 'tubes', seg=6)
                cyl((53.0, 8.5 - 2.1, zz + 0.4), (53.0, 8.5 + 2.1, zz + 0.4), 0.1, 'tubes', seg=6)
        agitator('CRY-B', g, rate=0.4, kind='blade', mat='steel')
        with ctx(asset='CRY-B'):
            pipe([(42.4, 6.0, 7.8), (48.0, 6.0, 7.8), (51.0, 8.5, 14.0), (53.0, 8.5, 14.0)], 0.15, 'pipe_p', flow='mass', bend=0.8)
    hall(4, -17, 60, 16, 19.0, unit='boil', bay=7.0)


# ---------------------------------------------------------------- sugar house
def sugar_house():
    with ctx(unit='sugarh', asset='DRY-01'):
        # fluid bed dryer and cooler: long hooded bed on legs, hot air heater, cyclone and exhaust fan
        box((72.0, -3.0, 2.2), (14.0, 2.8, 1.6), 'ss', bevel=0.08, heat='dryer')
        emit(g_frustum_rect((72.0, -3.0, 3.8), (14.0, 2.8), (13.0, 1.6), 1.0), 'ss', heat='dryer')
        for k in range(5):
            box((66.0 + k * 3.0, -3.0, 0), (0.25, 2.6, 2.2), 'struct', bevel=0)
        duct([(72.0, -3.0, 4.6), (72.0, -3.0, 7.5), (72.0, 3.5, 7.5), (72.0, 5.0, 7.5)], 0.8, 0.8, 'steel', flow='air')
        cyclone((72.0, 6.5, 3.5), 1.1, 4.2, mat='steel', legs_h=True)
        box((64.0, -3.0, 0), (2.4, 2.4, 3.0), 'orange', bevel=0.06, heat='dryer')        # steam air heater
        box((64.0, -6.0, 0), (1.6, 2.0, 1.6), 'blue', bevel=0.05)                         # FD fan
        # vibro grader and bucket elevator
        box((80.5, -3.0, 2.4), (3.0, 2.4, 1.0), 'steel', bevel=0.05)
    with ctx(unit='sugarh', asset='BAG-01'):
        box((83.2, -3.0, 0), (1.4, 1.4, 12.0), 'steel', bevel=0.04)
        platform(78.0, 0.0, 90.0, 8.0, 7.0, rails=[((78, 0), (90, 0))])
        legs(78.0, 0.0, 90.0, 8.0, 7.0, step=4.0)
        conveyor((83.2, -2.0, 11.4), (83.2, 4.0, 11.4), w=0.6, flow='sugar', legs_step=99)
        for k in range(3):
            bx = 80.0 + k * 4.0
            emit(g_frustum_rect((bx, 4.0, 7.0), (0.6, 0.6), (3.0, 3.0), 1.8), 'ss')
            box((bx, 4.0, 8.8), (3.0, 3.0, 2.6), 'ss', bevel=0.05)
            # weigher and bagging spout, bag on the scale
            box((bx, 4.0, 4.6), (1.2, 1.0, 2.0), 'panel', bevel=0.04)
            cyl((bx, 4.0, 4.6), (bx, 4.0, 3.6), 0.2, 'ss', seg=12)
            box((bx, 4.0, 2.1), (0.6, 0.45, 1.0), 'bag', bevel=0.12)
            box((bx + 0.9, 2.8, 0), (0.7, 0.5, 1.6), 'panel', bevel=0.03)
        # bag conveyor with the sewing head and check weigher, out to the loading bay
        conveyor((78.0, 4.0, 1.6), (92.0, 4.0, 1.6), w=0.8, flow='bags', legs_step=3.0)
        conveyor((92.0, 4.0, 1.6), (92.0, -14.0, 1.6), w=0.8, flow='bags', legs_step=3.0)
        for k in range(6):
            box((79.0 + k * 2.3, 4.0, 1.7), (0.6, 0.45, 0.3), 'bag', bevel=0.08)
        box((88.0, 4.0, 1.6), (0.8, 1.4, 1.0), 'blue', bevel=0.05)
        box((92.0, -6.0, 1.6), (1.4, 1.4, 0.8), 'panel', bevel=0.04)
        # stacked bags at the dock and a truck loading
        for (sx, sy) in ((86.0, -14.0), (86.0, -11.0)):
            for k in range(5):
                box((sx, sy, k * 0.32), (3.6, 2.4, 0.3), 'bag', bevel=0.08)
        truck((94.0, -24.0), math.pi / 2, body='blue', cab='white')
    hall(60, -16, 96, 12, 13.0, unit='sugarh', bay=6.0)


# ---------------------------------------------------------------- cogeneration
def boiler(asset, x0):
    """Bagasse-fired travelling grate boiler: furnace casing (cover walls), drum, SH, back pass, air heater, ESP, ID fan."""
    W, H = 10.0, 26.0
    cx = x0
    with ctx(unit='cogen', asset=asset):
        box((cx, (BY0 + BY1) / 2, 0), (W + 2, BY1 - BY0 + 2, 0.3), 'concrete', bevel=0.03)
        # furnace casing in panels: front, back, the two sides and the roof
        for (c, s, n) in (((cx, BY0, 0.3), (W, 0.3, H), (0, -1, 0)), ((cx, BY1, 0.3), (W, 0.3, H), (0, 1, 0)),
                          ((cx - W / 2, (BY0 + BY1) / 2, 0.3), (0.3, BY1 - BY0, H), (-1, 0, 0)), ((cx + W / 2, (BY0 + BY1) / 2, 0.3), (0.3, BY1 - BY0, H), (1, 0, 0))):
            with ctx(cut='cover', panel=new_panel(), n=n):
                box(c, s, 'casing', bevel=0.05, heat='casing')
                # buckstays
                for k in range(6):
                    zz = 2.5 + k * 4.2
                    if abs(n[1]) > 0.5:
                        box((c[0], c[1] + n[1] * 0.25, zz), (W + 0.4, 0.25, 0.45), 'struct', bevel=0)
                    else:
                        box((c[0] + n[0] * 0.25, c[1], zz), (0.25, BY1 - BY0 + 0.4, 0.45), 'struct', bevel=0)
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            box((cx, (BY0 + BY1) / 2, H + 0.3), (W + 0.6, BY1 - BY0 + 0.6, 0.5), 'casing', bevel=0.05)
        # steam drum and its saddles on the roof, safety valves, risers
        hvessel((cx, BY0 + 3.0, H + 2.6), W - 1.0, 0.85, mat='casing', heat='drum', floor=H + 0.8)
        for dx in (-2.5, -1.0, 1.5):
            cyl((cx + dx, BY0 + 3.0, H + 3.4), (cx + dx, BY0 + 3.0, H + 4.6), 0.12, 'steel', seg=8)
            cyl((cx + dx, BY0 + 3.0, H + 4.6), (cx + dx, BY0 + 3.0, H + 7.0), 0.18, 'steel', seg=8)
        # bagasse feeders and chutes on the front wall, under the boiler bagasse carrier
        for k in range(4):
            fx = cx - 3.6 + k * 2.4
            box((fx, BY0 - 1.0, 8.0), (1.4, 1.6, 1.4), 'steel', bevel=0.05)
            duct([(fx, BY0 - 1.6, 21.6), (fx, BY0 - 1.6, 9.5)], 0.9, 0.9, 'steel', bend=0)
            box((fx + 0.9, BY0 - 1.2, 8.2), (0.5, 0.6, 0.6), 'blue', bevel=0.04)
        # FD fan and the secondary air duct
        box((cx + W / 2 + 2.0, BY0 + 1.0, 0.3), (2.4, 3.0, 2.6), 'blue', bevel=0.08)
        duct([(cx + W / 2 + 2.0, BY0 + 1.0, 2.9), (cx + W / 2 + 2.0, BY0 + 1.0, 5.0), (cx + W / 2 + 2.0, BY1 + 4.0, 5.0)], 1.2, 1.2, 'steel', flow='air')
        # back pass with economiser and air heater, gas duct to the ESP and ID fan
        box((cx, BY1 + 4.0, 3.0), (W - 2, 5.2, 19.0), 'casing', bevel=0.05, heat='flue')
        box((cx, BY1 + 4.0, 0.3), (W - 2.2, 5.0, 2.7), 'struct', bevel=0)
        duct([(cx, BY1 + 6.6, 6.0), (cx, BY1 + 9.0, 6.0), (cx, BY1 + 10.5, 6.0)], 2.6, 2.6, 'steel', flow='gas', heat='flue')
        box((cx, BY1 + 14.0, 4.0), (8.0, 7.0, 10.0), 'casing', bevel=0.06, heat='esp')        # ESP casing
        for k in range(3):
            emit(g_frustum_rect((cx - 2.6 + k * 2.6, BY1 + 14.0, 1.4), (0.6, 0.6), (2.6, 6.8), 2.6), 'casing')
        box((cx, BY1 + 14.0, 14.0), (8.6, 7.6, 1.2), 'clad', bevel=0.05)
        box((cx, BY1 + 14.0, 0), (7.0, 6.0, 1.4), 'struct', bevel=0)
        duct([(cx, BY1 + 17.5, 6.0), (cx, BY1 + 20.0, 6.0), (cx, BY1 + 20.0, 3.2)], 2.0, 2.0, 'steel', flow='gas', heat='flue')
        box((cx, BY1 + 21.5, 0.3), (3.4, 3.4, 3.4), 'blue', bevel=0.12)                       # ID fan
        motor((cx + 1.7, BY1 + 21.5, 2.0), (1, 0, 0), 2.0, 0.6, 'blue')
        # platforms and a stair tower on the free side
        sx = cx - W / 2 - 1.6 if asset == 'BLR-01' else cx + W / 2 + 1.6
        for zz in (8.0, 14.0, 20.0, 26.3):
            box((sx, (BY0 + BY1) / 2, zz), (2.6, BY1 - BY0, 0.1), 'grating', bevel=0)
            handrail((sx - 1.3 if asset == 'BLR-01' else sx + 1.3, BY0), (sx - 1.3 if asset == 'BLR-01' else sx + 1.3, BY1), zz)
        for yy in (BY0, BY1):
            box((sx, yy, 0), (0.3, 0.3, 26.3), 'struct', bevel=0)
    # inside, in cutaway: travelling grate with burning bagasse, water walls, superheater pendants, flame
    with ctx(unit='cogen', asset=asset, cut='inner'):
        box((cx, (BY0 + BY1) / 2, 1.2), (W - 1.0, BY1 - BY0 - 1.2, 0.6), 'grate', bevel=0.04, heat='grate')
        emit(g_frustum_rect((cx, (BY0 + BY1) / 2, 1.8), (W - 1.4, BY1 - BY0 - 1.8), (W - 2.4, BY1 - BY0 - 3.2), 0.5), 'flame', heat='fur')
        for k in range(20):
            xx = cx - W / 2 + 0.45 + k * (W - 0.9) / 19
            cyl((xx, BY1 - 0.4, 1.5), (xx, BY1 - 0.4, H), 0.09, 'tubes', seg=6, caps=False, heat='ww')
        for k in range(14):
            yy = BY0 + 0.6 + k * (BY1 - BY0 - 1.2) / 13
            for sx2 in (-1, 1):
                cyl((cx + sx2 * (W / 2 - 0.4), yy, 1.5), (cx + sx2 * (W / 2 - 0.4), yy, H), 0.09, 'tubes', seg=6, caps=False, heat='ww')
        for k in range(8):
            xx = cx - 3.5 + k * 1.0
            box((xx, BY1 - 2.6, H - 8.0), (0.18, 2.6, 7.4), 'tubes', bevel=0, heat='sh')


def cogen():
    for a, x in BLR:
        boiler(a, x)
    with ctx(unit='cogen', asset=None):
        stack((-30.0, 68.0, 0.0), 62.0, 2.0, mat='concrete', heat='stack')
        for a, x in BLR:
            duct([(x, BY1 + 23.2, 2.0), (x, BY1 + 25.0, 2.0), (-30.0 + (x + 30) * 0.12, 68.0 - 2.4, 2.0)], 1.6, 1.6, 'steel', flow='gas', asset=a, heat='flue')
    # boiler bagasse carrier: from the mill house up north, then along the boiler fronts; bagasse yard (surplus)
    with ctx(unit='cogen', asset='MT-01'):
        conveyor((5.0, 0.0, 4.0), (5.0, 20.0, 21.4), w=1.4, flow='bagasse', gallery=True, solid=False, legs_step=5.0)
        conveyor((5.0, 20.0, 21.4), (5.0, 30.0, 21.4), w=1.4, flow='bagasse', solid=False, legs_step=5.0)
        conveyor((5.0, 30.0, 21.4), (-50.0, 30.0, 21.4), w=1.4, flow='bagasse', solid=False, legs_step=6.0)
        emit(g_frustum_rect((-62.0, 30.0, 0.0), (18.0, 12.0), (6.0, 3.0), 7.0), 'bagasse', asset=None)
        conveyor((-50.0, 30.0, 21.4), (-58.0, 30.0, 9.0), w=1.2, flow='bagasse', solid=False, legs_step=4.0)
    # main steam and exhaust steam headers on the rack to the turbine and the boiling house
    with ctx(unit='cogen'):
        for a, x in BLR:
            pipe([(x + 2.0, BY0 + 3.0, H_DRUM + 0.8), (x + 2.0, BY0 - 2.2, H_DRUM + 0.8), (x + 2.0, BY0 - 2.2, 16.0), (8.0, BY0 - 2.2, 16.0), (8.0, 37.0, 16.0), (10.0, 37.0, 9.0)], 0.22, 'pipe_s', flow='steam', heat='steam', asset=a, bend=1.2)
        for k in range(12):
            xx = -48.0 + k * 5.0
            if -2 < xx < 2:
                continue
            box((xx, BY0 - 2.2, 0), (0.35, 0.35, 15.6), 'struct', bevel=0)
            box((xx, BY0 - 2.2, 15.3), (0.4, 2.2, 0.3), 'struct', bevel=0)
    turbine_hall()
    with ctx(unit='cogen'):
        ct_cells(None, [(36.0, 58.0), (44.0, 58.0), (52.0, 58.0)], size=7.2, h=6.0, heat='tower')
        with ctx(asset='TG-01'):
            pipe([(30.0, 40.0, 1.2), (34.0, 40.0, 1.2), (34.0, 52.0, 1.2), (36.0, 53.6, 1.2)], 0.45, 'pipe_w', flow='water', bend=1.6, heat='cwr')
            pipe([(30.0, 36.0, 0.8), (58.0, 36.0, 0.8), (58.0, 58.0, 0.8), (56.0, 58.0, 0.8)], 0.45, 'pipe_w', flow='water', bend=1.6, heat='cw')
    # export: generator transformer and the 132 kV MSEDCL bay
    with ctx(unit='grid', asset='GRID-01'):
        transformer((44.0, 24.0, 0.0), 2.2, rot=0.0)
        box((44.0, 27.4, 0), (8.0, 0.4, 5.6), 'concrete2', bevel=0.03)
        bay((60.0, 30.0), 22.0, 14.0, h=10.0, bays=2)
        box((50.0, 40.5, 0), (6.0, 4.0, 3.6), 'wall', bevel=0.06)          # ABT meter and relay room
        box((50.0, 40.5, 3.6), (6.6, 4.6, 0.3), 'roof', bevel=0.04)
        pipe([(28.0, 26.0, 4.0), (40.0, 24.0, 4.0), (41.6, 24.0, 4.0)], 0.3, 'steel', flow='power', bend=1.0)
        for o in (-2.0, 0, 2.0):
            pipe([(46.6, 24.0 + o * 0.25, 6.2), (52.0, 30.0 + o, 8.0)], 0.05, 'dark', seg=6, bend=0, flow='power' if o == 0 else None)
            pipe([(68.0, 30.0 + o, 8.0), (74.0, 30.0 + o, 10.5)], 0.05, 'dark', seg=6, bend=0)


H_DRUM = 26.0 + 2.6


def turbine_hall():
    hx0, hx1, hy0, hy1 = 6.0, 30.0, 30.0, 44.0
    with ctx(unit='cogen', asset='TG-01'):
        # TG pedestal (table top at 6 m), turbine, generator, exciter; condenser underneath
        box((17.0, 37.0, 0), (18.0, 5.0, 0.6), 'concrete', bevel=0.03)
        for xx in (10.0, 16.0, 22.0, 26.0):
            for yy in (35.0, 39.0):
                box((xx, yy, 0.6), (1.0, 1.0, 5.4), 'concrete2', bevel=0.03)
        box((18.0, 37.0, 6.0), (18.0, 5.0, 0.9), 'concrete2', bevel=0.04)
        # turbine casing: lower half solid, upper half a cover (opens in cutaway to the rotor)
        prof = [(0.55, 0), (1.0, 0.3), (1.2, 1.2), (1.5, 2.8), (1.9, 4.6), (2.2, 6.2), (1.2, 7.0)]
        o = (9.6, 37.0, 8.6)
        lathe(o, prof, 'clad', ax=(1, 0, 0), seg=36, a0=0, a1=math.pi, heat='tg')
        with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
            lathe(o, prof, 'clad', ax=(1, 0, 0), seg=36, a0=math.pi, a1=TAU, heat='tg')
            box((10.4, 37.0, 9.8), (1.6, 1.4, 1.4), 'steel', bevel=0.05)     # governing valve chest
        for xx in (9.0, 16.6):
            box((xx, 37.0, 6.9), (0.9, 2.6, 1.6), 'steel', bevel=0.05)        # bearing pedestals
        # generator and exciter
        box((21.0, 37.0, 6.9), (6.0, 3.6, 3.4), 'genset', bevel=0.2, segs=2)
        lathe((24.0, 37.0, 8.6), [(1.6, 0), (1.6, 0.4), (1.0, 0.8), (0.0, 0.8)], 'genset', ax=(1, 0, 0), seg=28)
        box((26.2, 37.0, 6.9), (1.6, 1.6, 1.6), 'genset', bevel=0.08)
        # condenser below, CW in and out
        box((13.0, 37.0, 0.6), (5.0, 4.0, 4.6), 'steel', bevel=0.08, heat='cond')
        cyl((13.0, 37.0, 5.2), (13.0, 37.0, 6.0), 1.2, 'steel', seg=20)
        # extraction to process (exhaust header to the boiling house)
        pipe([(12.6, 37.0, 10.6), (12.6, 37.0, 12.4), (16.0, 37.0, 14.2), (16.0, 30.0, 15.0), (16.0, 14.0, 15.0)], 0.4, 'pipe_s', flow='steam', heat='exh', bend=1.5)
        box((28.4, 32.0, 0.0), (2.0, 3.0, 2.4), 'panel', bevel=0.04)
    with ctx(unit='cogen', asset='TG-01', cut='inner', spin='x:6', origin=(14.0, 37.0, 8.6), name='TG-01.rotor'):
        cyl((8.8, 37.0, 8.6), (17.4, 37.0, 8.6), 0.3, 'steel', seg=14)
        for k in range(12):
            xx = 10.0 + k * 0.5
            rr = 0.8 + k * 0.11
            lathe((xx, 37.0, 8.6), [(0.3, 0), (rr, 0), (rr, 0.16), (0.3, 0.16)], 'tubes', ax=(1, 0, 0), seg=28)
    hall(hx0, hy0, hx1, hy1, 15.0, unit='cogen', bay=6.0)


# ---------------------------------------------------------------- distillery and ZLD
def distillery():
    with ctx(unit='dist'):
        # molasses tank (12,000 t) with the molasses in it
        with ctx(asset='MOL-01'):
            tank((110.0, 3.0, 0.4), 9.5, 12.0, mat='white', heat='mol', liquid='molasses', fill=0.72, seg=56)
            pump((101.0, 14.5, 0.0), 0.0, 0.9)
            pipe([(102.6, 14.5, 0.5), (102.6, 18.0, 1.2), (92.0, 18.0, 1.2), (76.0, 18.0, 1.2), (76.0, 22.0, 1.2)], 0.12, 'pipe_p', flow='molasses', bend=1.0)
        # four continuous fermenters with their plate coolers and circulation pumps
        for a, x in FER:
            with ctx(asset=a):
                g = vessel(a, (x, 30.0, 0.6), 4.6, 9.0, d=1.0, cone=1.2, shell='ss', liquid='wash', fill=0.86, heat='ferm', seg=48, skirt=0.6, nozzles=True)
                box((x, 30.0 - 6.4, 0), (1.8, 1.0, 2.6), 'ss_dull', bevel=0.05)          # plate cooler
                for k in range(10):
                    box((x - 0.8 + k * 0.18, 30.0 - 6.4, 0.2), (0.06, 1.1, 2.2), 'ss', bevel=0)
                pump((x - 2.6, 30.0 - 6.6, 0.0), 0.0, 0.8)
                pipe([(x - 2.2, 30.0 - 6.6, 0.5), (x - 2.2, 30.0 - 4.6, 0.5), (x - 2.2, 30.0 - 4.0, 1.4)], 0.12, 'ss', flow='wash', bend=0.4)
                pipe([(x + 0.9, 30.0 - 5.9, 2.4), (x + 0.9, 30.0 - 3.8, 6.4), (x + 0.9, 30.0 - 3.0, 9.0)], 0.12, 'ss', flow='wash', bend=0.6)
                # top platform and CO₂ vent
                cyl((x, 30.0, g['top'] - 0.2), (x, 30.0, g['top'] + 2.0), 0.25, 'ss', seg=12)
            with ctx(asset=a, cut='inner', spin='y:0.8', origin=(x, 30.0, 4.0), name=f'{a}.mixer'):
                cyl((x, 30.0, 1.4), (x, 30.0, 6.0), 0.08, 'ss', seg=8)
                for k in range(3):
                    obox((x + math.cos(k * TAU / 3) * 0.9, 30.0 + math.sin(k * TAU / 3) * 0.9, 1.8), (1.6, 0.06, 0.4), 'ss', rz=k * TAU / 3, rx=0.6)
        platform(72.0, 35.5, 113.0, 37.5, 11.6, rails=[((72.0, 37.5), (113.0, 37.5))])
        legs(72.0, 35.5, 113.0, 37.5, 11.6, step=5.5, w=0.25)
        pipe([(76.0, 36.5, 12.6), (112.0, 36.5, 12.6)], 0.2, 'ss', flow='co2', bend=0)
        # wash to the distillation
        with ctx(asset='DIST-01'):
            pipe([(110.0, 24.0, 0.8), (114.0, 24.0, 0.8), (114.0, 44.0, 0.8), (98.0, 44.0, 0.8), (90.0, 47.0, 2.0)], 0.14, 'ss', flow='wash', bend=1.0)
        # multi-pressure distillation: analyser, degasser, pre-rectifier, rectifier and ENA columns on a structure
        with ctx(asset='DIST-01'):
            box((88.0, 50.0, 0), (24.0, 10.0, 0.3), 'concrete', bevel=0.02)
            for zz in (6.0, 12.0, 18.0, 24.0):
                platform(76.5, 46.0, 99.5, 54.0, zz, rails=[((76.5, 46.0), (99.5, 46.0))])
            legs(76.5, 46.0, 99.5, 54.0, 24.0, step=5.8, w=0.4)
            for (cx, cy, r, h, tr) in ((80.0, 50.0, 1.4, 22.0, 10), (85.0, 50.0, 0.9, 12.0, 6), (90.0, 50.0, 1.2, 27.0, 12), (95.5, 50.0, 1.0, 25.0, 11)):
                column((cx, cy, 0.3), r, h, mat='ss', heat='col', skirt=1.5, trays=tr, decks=(), ladder=False)
            for (cx, zz) in ((80.0, 25.5), (90.0, 30.0), (95.5, 28.0)):
                hvessel((cx + 2.2, 53.0, zz), 3.6, 0.55, mat='ss_dull', saddle=False)          # overhead condensers
            for cx in (80.0, 90.0):
                hvessel((cx, 44.6, 2.2), 3.4, 0.6, mat='ss_dull', heat='steam_dist', saddle=True)  # reboilers
            pipe([(80.0, 50.0, 25.8), (80.0, 50.0, 26.6), (82.0, 53.0, 26.6), (82.0, 53.0, 26.1)], 0.25, 'ss', flow='vapour', bend=0.5)
            pipe([(90.0, 50.0, 30.9), (90.0, 50.0, 31.6), (92.2, 53.0, 31.6), (92.2, 53.0, 30.6)], 0.22, 'ss', flow='vapour', bend=0.5)
            pipe([(95.5, 50.0, 28.7), (95.5, 50.0, 29.5), (97.7, 53.0, 29.5), (97.7, 53.0, 28.6)], 0.2, 'ss', flow='vapour', bend=0.5)
        # molecular sieve dehydration: two beds, superheater, condenser; fuel ethanol tanks
        with ctx(asset='DEH-01'):
            box((107.0, 50.0, 0), (10.0, 8.0, 0.3), 'concrete', bevel=0.02)
            for k in range(2):
                g2 = vessel('DEH-01', (104.5 + k * 3.2, 51.5, 2.2), 1.1, 5.0, d=0.5, shell='ss', liquid='spirit', fill=0.9, heat='dehyd', seg=32, legs=1.9)
            hvessel((108.0, 47.0, 1.4), 3.6, 0.5, mat='orange', heat='dehyd')
            hvessel((110.6, 52.0, 1.4), 3.0, 0.45, mat='ss_dull')
            pipe([(97.7, 53.0, 3.0), (101.0, 53.0, 3.0), (104.5, 53.0, 8.4), (104.5, 51.5, 8.4)], 0.12, 'ss', flow='spirit', bend=0.6)
        with ctx(asset=None):
            for k, ty in enumerate((24.0, 30.0)):
                tank((119.5, ty + 18.0, 0.4), 2.6, 8.0, mat='white', stair=False, bands=2, cut=False, seg=36)
            pipe([(111.6, 52.0, 1.0), (116.0, 52.0, 1.0), (116.0, 45.0, 1.0), (117.0, 43.0, 1.0)], 0.1, 'ss', flow='spirit', bend=0.6, asset='DEH-01')


def zld():
    with ctx(unit='zld'):
        with ctx(asset='MEE-01'):
            box((79.0, 67.0, 0), (20.0, 10.0, 0.3), 'concrete', bevel=0.02)
            platform(70.0, 63.0, 88.0, 71.0, 14.5, rails=[((70.0, 63.0), (88.0, 63.0))])
            legs(70.0, 63.0, 88.0, 71.0, 14.5, step=6.0, w=0.35)
            for k in range(5):
                cx = 72.0 + k * 3.6
                # falling film calandria (tubes in cutaway) and the vapour separator beside it
                g = vessel('MEE-01', (cx, 65.5, 0.3), 0.95, 12.0, d=0.45, shell='ss', heat='mee', seg=28, nozzles=False)
                with ctx(cut='inner'):
                    for j in range(8):
                        t = j * TAU / 8
                        cyl((cx + math.cos(t) * 0.5, 65.5 + math.sin(t) * 0.5, 1.4), (cx + math.cos(t) * 0.5, 65.5 + math.sin(t) * 0.5, 12.0), 0.07, 'tubes', seg=5, caps=False)
                    lathe((cx, 65.5, 1.0), [(0.0, 0), (0.88, 0.0), (0.88, 0.5), (0.0, 0.5)], 'spentwash', seg=24, heat='mee')
                lathe((cx, 69.0, 1.2), [(0.0, 0), (1.2, 0.6), (1.2, 4.6), (0.0, 5.4)], 'ss_dull', seg=24, heat='mee')
                pipe([(cx, 65.5, 12.7), (cx, 65.5, 13.6), (cx, 69.0, 13.6), (cx, 69.0, 6.6)], 0.25, 'ss', flow='vapour', bend=0.6)
                if k < 4:
                    pipe([(cx + 0.6, 69.0, 1.6), (cx + 1.8, 69.0, 1.6), (cx + 3.0, 65.5, 12.6)], 0.08, 'pipe_p', flow='spentwash', bend=0.4)
            hvessel((88.0, 69.0, 2.0), 4.0, 0.7, mat='steel')          # surface condenser
            # spent wash from the distillation bottoms
            pipe([(80.0, 47.5, 1.0), (70.0, 47.5, 1.0), (70.0, 63.6, 1.0), (72.0, 63.6, 1.0)], 0.12, 'pipe_p', flow='spentwash', bend=1.0)
        with ctx(asset='IB-01'):
            # spent wash buffer tank
            tank((93.0, 73.0, 0.4), 3.8, 7.0, mat='steel', liquid='spentwash', fill=0.38, stair=False, bands=2, seg=40)
            pipe([(88.0, 71.0, 1.0), (89.2, 73.0, 1.0)], 0.1, 'pipe_p', flow='spentwash', bend=0.3)
            # incineration boiler: furnace (cover walls), drum, back pass, ESP, stack
            bx, by0, by1 = 106.0, 62.0, 70.0
            box((bx, (by0 + by1) / 2, 0), (10.0, by1 - by0 + 2, 0.3), 'concrete', bevel=0.03)
            for (c, s, n) in (((bx, by0, 0.3), (8.0, 0.3, 20.0), (0, -1, 0)), ((bx, by1, 0.3), (8.0, 0.3, 20.0), (0, 1, 0)),
                              ((bx - 4.0, (by0 + by1) / 2, 0.3), (0.3, by1 - by0, 20.0), (-1, 0, 0)), ((bx + 4.0, (by0 + by1) / 2, 0.3), (0.3, by1 - by0, 20.0), (1, 0, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n):
                    box(c, s, 'casing', bevel=0.05, heat='casing')
                    for k in range(5):
                        zz = 2.5 + k * 3.8
                        if abs(n[1]) > 0.5:
                            box((c[0], c[1] + n[1] * 0.25, zz), (8.4, 0.25, 0.4), 'struct', bevel=0)
                        else:
                            box((c[0] + n[0] * 0.25, c[1], zz), (0.25, by1 - by0 + 0.4, 0.4), 'struct', bevel=0)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1)):
                box((bx, (by0 + by1) / 2, 20.3), (8.6, by1 - by0 + 0.6, 0.5), 'casing', bevel=0.05)
            hvessel((bx, by0 + 2.5, 22.2), 7.0, 0.7, mat='casing', heat='drum', floor=20.8)
            with ctx(cut='inner'):
                box((bx, (by0 + by1) / 2, 1.0), (7.0, by1 - by0 - 1.2, 0.6), 'grate', bevel=0.04, heat='ib')
                emit(g_frustum_rect((bx, (by0 + by1) / 2, 1.6), (6.6, by1 - by0 - 1.8), (5.0, by1 - by0 - 3.2), 0.5), 'flame', heat='ib')
                for k in range(14):
                    xx = bx - 3.6 + k * 0.55
                    cyl((xx, by1 - 0.4, 1.4), (xx, by1 - 0.4, 20.0), 0.08, 'tubes', seg=6, caps=False, heat='ww')
            # concentrate firing guns on the front
            for k in range(3):
                cyl((bx - 2.0 + k * 2.0, by0 - 0.1, 6.0), (bx - 2.0 + k * 2.0, by0 - 1.4, 6.0), 0.15, 'steel', seg=8)
            pipe([(88.0, 70.0, 5.2), (96.0, 60.0, 6.0), (104.0, 60.6, 6.0), (104.0, 61.0, 6.0)], 0.08, 'pipe_p', flow='spentwash', bend=0.8)
            box((bx, by1 + 3.6, 2.0), (6.0, 4.2, 12.0), 'casing', bevel=0.05, heat='flue')
            box((bx, by1 + 9.2, 3.0), (6.0, 5.0, 8.0), 'casing', bevel=0.05)
            for k in range(2):
                emit(g_frustum_rect((bx - 1.5 + k * 3.0, by1 + 9.2, 0.8), (0.6, 0.6), (2.8, 4.8), 2.2), 'casing')
            duct([(bx, by1 + 11.8, 6.0), (bx, by1 + 13.5, 6.0), (bx - 4.0, by1 + 13.5, 6.0), (bx - 6.0, by1 + 13.5, 6.0)], 1.4, 1.4, 'steel', flow='gas', heat='flue')
            stack((bx - 8.0, by1 + 13.5, 0.0), 45.0, 1.2, mat='steel', heat='stack')


# ---------------------------------------------------------------- site
def site():
    ground((-12.0, 18.0), (276.0, 132.0), 'paving2')
    # roads only where trucks run: the cane road into the weighbridges, the sugar dispatch road
    road((-150.0, -22.0), (-110.0, -22.0), w=7.0)
    road((-110.0, -22.0), (-84.0, -22.0), w=9.0)
    road((94.0, -16.0), (94.0, -46.0), w=7.0)
    for (x, y, alt) in ((-128.0, 6.0, False), (-126.0, 14.0, True), (118.0, -22.0, False), (-70.0, -30.0, True), (40.0, -30.0, False)):
        tree((x, y), 1.0, alt)


def build():
    mats()
    site()
    cane_yard()
    carrier()
    preparation()
    tandem()
    mixed_juice()
    clarification()
    evaporators()
    pans_and_centrifugals()
    sugar_house()
    cogen()
    distillery()
    zld()


VIEWS = {
    'overview': ((-150, -190, 135), (-5, 15, 6), 30),
    'mill': ((-60, -45, 26), (-26, 0, 5), 30),
    'boil': ((10, -58, 40), (32, 0, 6), 30),
    'cogen': ((-80, -10, 50), (-20, 45, 14), 30),
    'dist': ((50, -10, 45), (92, 40, 8), 30),
}


if __name__ == '__main__':
    run(build, VIEWS, 'sugar.glb')
