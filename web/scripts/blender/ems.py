"""EMS (energy management) utility twins: four 3D models built with Blender (bpy), one GLB per board.

    python web/scripts/blender/ems.py --board chillers --out web/public/models/ems-chillers.glb [--pack] [--renders DIR]

Boards (same layouts and asset ids as the old procedural twins in ems-twin.jsx and demos/ems.js):
  chillers      chiller plant room (three water-cooled chillers, primary pumps, VFD secondary pump), two cooling
                towers of two cells, the AHUs, chilled and condenser water pipes
  compressors   compressor house (two fixed-speed, one VSD, one standby), dryer, receiver, the ring header through
                the production hall with its drops
  substation    33 kV incoming bay, two 3.15 MVA transformers, bus ducts to the LT PCC (two sections, bus coupler,
                APFC, harmonic filter, MCCs; busbar chambers open in cutaway), the DG house and the UPS room
  transformers  TR-01 and TR-02 in detail (cutaway: core and windings), bus ducts to the LT panel room, filter
Cutaway opens the buildings and the equipment casings; `heat` keys are resolved by the board's heat table.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, xf, beam, g_box  # noqa: E402
from energy_parts import (mats, run, ground, pad, road, transformer, transformer_core, hv_bay, gantry, lattice_post,  # noqa: E402
                          line_tower, control_room, cabinet, chiller, tower_cell, pump_h, motor, tank_v, shed, dg_set,
                          hut_cover, fence, bushing)


# ================================================================ chiller circuit
def ahu(asset, x, y):
    """Air handling unit on a plinth: mixing box, filters, cooling coil, fan section, supply duct up into the hall."""
    with ctx(asset=asset, unit='ahu'):
        box((x, y, 0), (6.6, 3.0, 0.3), 'concrete', bevel=0.03)
        box((x, y, 0.3), (6.0, 2.6, 0.2), 'dark', bevel=0.02)
        for k, w in enumerate((1.4, 1.0, 1.6, 2.0)):
            x0 = x - 3.0 + sum((1.4, 1.0, 1.6, 2.0)[:k])
            box((x0 + w / 2, y, 0.5), (w - 0.04, 2.6, 2.4), 'cabinet', bevel=0.03)
            for s in (-1, 1):
                box((x0 + w - 0.1, y + s * 1.31, 0.6), (0.05, 0.04, 2.2), 'dark', bevel=0)
        box((x - 2.3, y - 1.33, 0.9), (1.0, 0.05, 1.6), 'louvre', bevel=0)          # fresh air intake
        cyl((x + 0.3, y - 1.4, 1.0), (x + 0.3, y - 1.4, 1.6), 0.08, 'blue', seg=8)  # coil connections
        lathe((x + 2.0, y - 1.31, 1.7), [(0.0, 0), (0.55, 0), (0.55, -0.04)], 'dark', ax=(0, -1, 0), seg=20)
        box((x + 3.0, y, 2.9), (1.2, 1.4, 0.4), 'galv', bevel=0.02)
        emit(g_box((x + 3.0, y, 2.9), (1.0, 1.2, 2.6), 0.0), 'galv')                 # supply duct up
        cabinet((x - 1.0, y + 2.1, 0.0), (0.9, 0.5, 1.8), face=(0, 1))


def build_chillers():
    mats()
    ground(-16, -22, 50, 36, 'lawn')
    with ctx(unit='plant'):
        pad(-6, -12, 26, 12, 'paving', 0.04)
        shed(-4, -10, 24, 10, 8.0, ridge=1.0, bay=7.0, door=(20, 3.5, 4.0))
    for (a, y, s) in (('CH-01', -6, 1.0), ('CH-02', 0, 1.15), ('CH-03', 6, 1.0)):
        with ctx(unit='plant'):
            chiller(a, 0.0, y, s=s * 0.92)
    with ctx(unit='plant'):
        for a, y in (('PCHP-01', -3.0), ('PCHP-02', 3.0)):
            with ctx(asset=a):
                pump_h((9.4, y, 0.15), rot=0.0, s=1.0, mat='blue')
        with ctx(asset='VFD-03'):
            pump_h((15.4, 0.0, 0.15), rot=0.0, s=1.15, mat='teal')
            cabinet((16.2, -3.2, 0.0), (1.2, 0.6, 2.0), face=(0, -1))
        # chilled water: evaporators to the primary pumps, header to the secondary pump and out to the AHUs
        with ctx(asset=None):
            for y in (-6.0, 0.0, 6.0):
                pipe([(2.7, y - 0.65, 1.0), (4.2, y - 0.65, 1.0), (4.2, y - 0.65, 5.6)], 0.16, 'blue', seg=12, bend=0.4, flow='chw')
            pipe([(4.2, -7.0, 5.6), (4.2, 7.0, 5.6)], 0.22, 'blue', seg=14, bend=0, flow='chw')
            pipe([(4.2, -3.0, 5.6), (8.7, -3.0, 5.6), (8.7, -3.0, 1.4)], 0.16, 'blue', seg=12, bend=0.4, flow='chw')
            pipe([(4.2, 3.0, 5.6), (8.7, 3.0, 5.6), (8.7, 3.0, 1.4)], 0.16, 'blue', seg=12, bend=0.4, flow='chw')
            pipe([(9.4, -3.0, 1.4), (9.4, -3.0, 2.4), (12.5, -3.0, 2.4), (12.5, 0.0, 2.4), (14.6, 0.0, 2.4), (14.6, 0.0, 1.4)], 0.16, 'blue', seg=12, bend=0.4, flow='chw')
            pipe([(9.4, 3.0, 1.4), (9.4, 3.0, 2.4), (12.5, 3.0, 2.4), (12.5, 0.0, 2.4)], 0.16, 'blue', seg=12, bend=0.4, flow='chw')
            # condenser water to and from the towers
            for y in (-6.0, 0.0, 6.0):
                pipe([(-2.7, y + 0.7, 1.1), (-3.2, y + 0.7, 1.1), (-3.2, y + 0.7, 6.4)], 0.16, 'teal', seg=12, bend=0.4, flow='water')
            pipe([(-3.2, -6.0, 6.4), (-3.2, 9.0, 6.4), (-3.2, 14.0, 6.4), (6.5, 14.0, 6.4), (6.5, 22.5, 6.4), (5.6, 22.5, 7.0)], 0.24, 'teal', seg=14, bend=0.6, flow='water')
            pipe([(1.5, 20.5, 0.6), (1.5, 12.0, 0.6), (-2.2, 12.0, 0.6), (-2.2, 9.6, 0.6)], 0.24, 'teal', seg=14, bend=0.6, flow='cwr')
    with ctx(unit='plant', asset='VFD-02'):
        pipe([(16.2, 0.0, 1.4), (16.2, 0.0, 5.6), (22.0, 0.0, 5.6), (22.0, 8.0, 5.6), (34.0, 8.0, 5.6), (34.0, 8.0, 3.0)], 0.2, 'blue', seg=12, bend=0.6, flow='chw')
    with ctx(unit='plant', asset='VFD-01'):
        pipe([(22.0, 0.0, 5.6), (22.0, -8.0, 5.6), (34.0, -8.0, 5.6), (34.0, -8.0, 3.0)], 0.2, 'blue', seg=12, bend=0.6, flow='chw')
    with ctx(unit='plant', asset=None):
        pipe([(32.5, -8.6, 1.5), (27.0, -8.6, 1.5), (27.0, -11.4, 1.5), (-5.0, -11.4, 1.5), (-5.0, -6.6, 1.5), (-3.0, -6.6, 1.0)], 0.18, 'blue', seg=12, bend=0.6, flow='chwr')
        for x in (24.0, 28.0, 32.0):
            for y in (-8.0, 8.0):
                box((x, y, 0), (0.25, 0.25, 5.4), 'struct', bevel=0)
    # cooling towers: two of two cells
    with ctx(unit='towers'):
        for a, xs in (('CT-01', (-2.6, 2.6)), ('CT-02', (8.4, 13.6))):
            for x in xs:
                tower_cell(a, x, 24.0, w=5.0, d=5.0, h=4.6, heat='ct', cover=(x == xs[0]))
        for a, x in (('VFD-04', -6.5), ('VFD-05', 17.5)):
            with ctx(asset=a):
                box((x, 21.0, 0), (1.6, 1.0, 0.2), 'concrete', bevel=0.02)
                cabinet((x, 21.0, 0.2), (1.2, 0.6, 2.0), face=(0, -1))
                box((x, 21.0, 2.2), (1.5, 0.9, 0.08), 'coping', bevel=0)
    ahu('VFD-01', 36.0, -8.0)
    ahu('VFD-02', 36.0, 8.0)


# ================================================================ compressor circuit
def compressor_pkg(asset, x, y, vsd=False):
    """Packaged oil-injected screw compressor: enclosure with cooler grille (cutaway cover), airend, motor,
    separator tank and the control panel inside."""
    with ctx(asset=asset, unit='house'):
        box((x, y, 0), (3.4, 2.1, 0.15), 'dark', bevel=0.02)
        with ctx(cut='cover', heat='comp'):
            box((x, y, 0.15), (3.2, 1.9, 2.1), 'cabinet' if not vsd else 'white', bevel=0.05)
            box((x, y, 2.25), (3.0, 1.7, 0.12), 'louvre', bevel=0.02)
            box((x, y, 0.15), (3.22, 1.92, 0.3), 'blue', bevel=0)
            for s in (-1, 1):
                box((x - 0.9, y + s * 0.96, 0.6), (1.0, 0.04, 1.2), 'louvre', bevel=0)
            box((x + 1.2, y - 0.96, 1.2), (0.4, 0.05, 0.3), 'glass', bevel=0)
        with ctx(cut='inner'):
            motor((x + 0.2, y, 0.75), (1, 0, 0), 1.1, 0.36, 'blue')
            lathe((x - 0.6, y, 0.75), [(0.0, -0.4), (0.42, -0.35), (0.44, 0.3), (0.3, 0.42), (0.0, 0.45)], 'teal', ax=(1, 0, 0), seg=18, heat='comp')
            tank_v((x - 1.0, y + 0.5, 0.15), 0.35, 1.3, mat='steel', roof=0.2, heat='comp', seg=16)
            box((x - 0.2, y + 0.45, 1.5), (1.6, 0.7, 0.5), 'louvre', bevel=0.02)          # oil and after cooler
            box((x + 1.25, y - 0.5, 0.15), (0.5, 0.6, 1.6), 'cabdark', bevel=0.02)
        pipe([(x - 1.0, y + 0.5, 1.6), (x - 1.0, y + 1.3, 2.6), (x - 1.0, 1.6, 2.6)], 0.08, 'steel', seg=10, bend=0.3)


def build_compressors():
    mats()
    ground(-12, -18, 76, 18, 'lawn')
    with ctx(unit='house'):
        shed(-3, -5, 26, 5, 6.0, ridge=0.8, bay=6.0, door=(22, 3.0, 3.5))
    for k, (a, x) in enumerate((('AC-01', 0.0), ('AC-02', 4.0), ('AC-03', 8.0), ('AC-04', 12.0))):
        compressor_pkg(a, x, -1.5, vsd=(a == 'AC-03'))
    with ctx(unit='house', asset='AC-01'):
        pipe([(-1.0, 1.6, 2.6), (16.6, 1.6, 2.6), (16.6, 0.6, 2.4)], 0.13, 'steel', seg=12, bend=0.5, flow='air')
    with ctx(unit='treat', asset='ADR-01'):
        box((18.0, 0.0, 0), (2.4, 1.6, 0.15), 'dark', bevel=0.02)
        box((18.0, 0.0, 0.15), (2.2, 1.4, 1.8), 'cabinet', bevel=0.05)
        box((18.0, 0.0, 1.95), (2.2, 1.4, 0.45), 'blue', bevel=0.04)
        box((18.0, -0.71, 0.6), (1.2, 0.04, 0.8), 'louvre', bevel=0)
        pipe([(19.1, 0.0, 1.6), (21.6, 0.0, 1.6)], 0.13, 'steel', seg=12, bend=0.3, flow='air')
    with ctx(unit='treat', asset='AR-01'):
        box((23.0, 0.0, 0), (3.0, 3.0, 0.2), 'concrete', bevel=0.03)
        tank_v((23.0, 0.0, 0.2), 1.3, 4.6, mat='white', roof=0.6, legs=0.6, cone=0.0)
        lathe((24.3, 0.0, 3.0), [(0.25, 0), (0.25, 0.12)], 'steel', ax=(1, 0, 0), seg=12, cap1=True)
        # ring header round the production hall with drops to the users
        pipe([(23.0, 0.0, 6.0), (23.0, 0.0, 6.4), (30.0, 0.0, 6.4), (30.0, 0.0, 4.2)], 0.15, 'steel', seg=12, bend=0.5, flow='air')
        pipe([(30.0, 0.0, 4.2), (30.0, -6.0, 4.2), (66.0, -6.0, 4.2), (66.0, 6.0, 4.2), (30.0, 6.0, 4.2), (30.0, 0.0, 4.2)], 0.15, 'steel', seg=12, bend=0.6, flow='air')
        for x in (36.0, 44.0, 52.0, 60.0):
            for y in (-6.0, 6.0):
                pipe([(x, y, 4.2), (x, y, 1.4), (x, y + (0.8 if y < 0 else -0.8), 1.4)], 0.05, 'steel', seg=8, bend=0.2)
                box((x, y, 1.0), (0.22, 0.22, 0.4), 'blue', bevel=0.02)                    # FRL unit
    with ctx(unit='header'):
        shed(32, -10, 66, 10, 7.0, ridge=1.0, bay=8.5, door=(49, 4.0, 4.5))
        with ctx(asset=None):
            for x in (36.0, 44.0, 52.0, 60.0):
                for y in (-6.0, 6.0):
                    yy = y + (1.6 if y < 0 else -1.6)
                    box((x, yy, 0), (2.8, 1.8, 0.9), 'struct', bevel=0.03)
                    box((x - 0.3, yy, 0.9), (1.8, 1.4, 1.1), 'white', bevel=0.05)
                    box((x + 0.9, yy, 0.9), (0.6, 1.0, 1.4), 'blue', bevel=0.03)


# ================================================================ substation and PCC
def panel_row(x0, y, n, ids, unit, face=-1, w=0.9, d=1.2, h=2.3, chamber=True, heat_bars=None):
    """Row of LT panels (cubicles) along x; the busbar chamber on top opens in cutaway to show the three bars."""
    for i in range(n):
        a = ids[min(len(ids) - 1, i * len(ids) // n)]
        x = x0 + i * w
        with ctx(asset=a, unit=unit):
            box((x, y, 0.1), (w - 0.02, d, 0.1), 'dark', bevel=0)
            box((x, y, 0.2), (w - 0.02, d, h - 0.5), 'cabinet', bevel=0.02)
            yy = y + face * (d / 2 + 0.005)
            box((x, yy, 0.3), (0.02, 0.02, h - 0.8), 'dark', bevel=0)
            box((x + w * 0.25, yy + face * 0.02, 1.2), (0.03, 0.03, 0.2), 'dark', bevel=0)
            box((x - w * 0.2, yy, 1.5), (0.22, 0.02, 0.16), 'glass', bevel=0)
            for k in range(3):
                box((x - w * 0.2 + k * 0.08, yy + face * 0.01, 1.85), (0.04, 0.02, 0.04), 'led' if k == 0 else 'redband', bevel=0)
            if chamber:
                box((x, y, h - 0.3), (w - 0.02, d, 0.3), 'cabinet', bevel=0.01)
                box((x, y, h), (w - 0.02, d, 0.4), 'cabinet', bevel=0.01, cut='cover')
            else:
                box((x, y, h - 0.3), (w - 0.02, d, 0.7), 'cabinet', bevel=0.01)
    if heat_bars:
        a, keys = heat_bars
        with ctx(asset=a, unit=unit, cut='inner'):
            for k, hk in enumerate(keys):
                box((x0 + (n - 1) * w / 2, y - 0.3 + k * 0.3, h + 0.12), (n * w - 0.1, 0.06, 0.16), 'copper', bevel=0, heat=hk)
            for i in range(0, n, 2):
                box((x0 + i * w, y, h + 0.05), (0.08, 0.8, 0.05), 'dark', bevel=0)


def build_substation():
    mats()
    ground(-24, -18, 50, 28, 'lawn')
    # 33 kV incoming bay
    with ctx(unit='ht', asset='GRID-01'):
        pad(-16, -7, 0, 7, 'gravel', 0.08)
        fence(-16, -7, 0, 7)
        gantry(-14.0, -3.2, 3.2, 8.0)
        hv_bay(-12.5, 0.0, flow='power', xlen=10.0)
        for o in (-2.4, 0.0, 2.4):
            pipe([(-22.0, o * 1.4, 10.0), (-14.0, o, 7.6), (-13.5, o, 4.0)], 0.04, 'dark', seg=6, bend=0.2, flow='power' if o == 0 else None)
        box((-3.0, 0.0, 0.0), (2.2, 1.2, 2.2), 'cabinet', bevel=0.03)                     # 33 kV metering / ABT panel
        for dy in (-4.0, 4.0):
            pipe([(-2.5, 0.0, 4.6), (2.0, dy * 0.5, 5.2), (6.0, dy, 5.4)], 0.04, 'dark', seg=6, bend=0.3, flow='power')
    with ctx(unit='site', asset=None):
        lattice_post((-22.0, 0.0), 11.0)
        beam((-22.0, -3.6, 10.6), (-22.0, 3.6, 10.6), 0.3, 'galv')
    for a, y in (('TR-01', -4.0), ('TR-02', 4.0)):
        with ctx(unit='tr', asset=a):
            pad(4.0, y - 3.4, 12.0, y + 3.4, 'gravel', 0.06)
            transformer((8.0, y, 0.06), s=0.62, heat='oil', fans=True)
            # LT bus duct to the PCC incomer
            pipe([(9.8, y, 1.6), (11.0, y, 3.6), (19.0 if a == 'TR-01' else 28.0, y, 3.6), (19.0 if a == 'TR-01' else 28.0, -4.0 if y < 0 else 2.0, 3.6),
                  (19.0 if a == 'TR-01' else 28.0, -4.0 if y < 0 else 2.0, 2.8)], 0.28, 'steel', seg=4, bend=0.4, flow='power')
    with ctx(unit='pcc'):
        shed(14, -8, 36, 8, 5.0, ridge=0.5, bay=5.5, door=(16.5, 2.4, 3.0))
    panel_row(16.0, -4.0, 8, ['BB-01'], 'pcc', heat_bars=('BB-01', ['jr', 'jy', 'jb']))
    panel_row(23.6, -4.0, 1, ['BC-01'], 'pcc', heat_bars=('BC-01', ['bc', 'bc', 'bc']))
    panel_row(24.5, -4.0, 8, ['BB-02'], 'pcc', heat_bars=('BB-02', ['jr', 'jy', 'jb']))
    panel_row(16.0, 3.0, 4, ['APFC-01'], 'pcc', face=1)
    panel_row(20.0, 3.0, 2, ['HF-01'], 'pcc', face=1)
    panel_row(23.0, 3.0, 9, ['MCC-01', 'MCC-02', 'MCC-03'], 'mcc', face=1)
    with ctx(unit='pcc', asset=None):
        for y in (-6.6, 5.6):
            box((25.0, y, 0.0), (20.0, 0.6, 0.06), 'louvre', bevel=0)                    # cable trench covers
    # DG house
    with ctx(unit='dg'):
        pad(21, 10, 39, 22, 'concrete2', 0.06)
        for a, x in (('DG-01', 26.0), ('DG-02', 34.0)):
            dg_set(a, x, 16.0, s=0.9)
        with ctx(asset='DG-01'):
            pipe([(26.0, 11.8, 0.5), (26.0, 9.0, 0.5), (32.0, 9.0, 0.5), (32.0, 8.3, 0.5)], 0.16, 'black', seg=8, bend=0.4, flow='power')
    # UPS room
    with ctx(unit='pcc'):
        hut_cover(38.5, -5.0, 44.0, 0.5, 2.8)
    with ctx(unit='pcc', asset='UPS-01'):
        for k in range(2):
            cabinet((39.8 + k * 1.1, -2.2, 0.2), (1.0, 0.8, 1.9), face=(0, -1))
        for k in range(3):
            box((42.8, -4.0 + k * 1.3, 0.2), (1.2, 0.7, 1.6), 'struct', bevel=0.02, heat='batt')
            for z in (0.5, 1.0, 1.45):
                box((42.8, -4.0 + k * 1.3, z), (1.1, 0.6, 0.25), 'black', bevel=0, heat='batt')


# ================================================================ transformers in detail
def build_transformers():
    mats()
    ground(-24, -16, 22, 20, 'lawn')
    with ctx(unit='yard', asset=None):
        pad(-15, -8, 15, 8, 'gravel', 0.1)
        fence(-15, -8, 15, 8)
        for x in (-5.5, 5.5):
            box((x, -1.0, 0.1), (0.4, 8.0, 6.0), 'concrete2', bevel=0.04)                 # fire walls
        shed(-14, 8.5, 14, 14.5, 4.5, ridge=0.4, bay=7.0, door=(10, 2.4, 3.0))
    with ctx(unit='yard', asset=None):
        for i in range(12):
            x = -12 + i * 1.0
            box((x, 11.0, 0.1), (0.96, 1.2, 0.1), 'dark', bevel=0)
            box((x, 11.0, 0.2), (0.96, 1.2, 2.1), 'cabinet', bevel=0.02)
            box((x, 10.39, 1.4), (0.2, 0.02, 0.15), 'glass', bevel=0)
    for a, x in (('TR-01', -11.0), ('TR-02', 0.0)):
        with ctx(unit=a, asset=a):
            transformer((x, -1.0, 0.1), s=0.95, heat='oil', fans=True, cover=True)
            transformer_core((x, -1.0, 0.1), s=0.95, heat_oil='oil', heat_wind='wind')
            # on-load tap changer
            box((x - 2.6, 0.2, 1.0), (0.5, 1.0, 2.0), 'xfmr', bevel=0.04)
            # LT bus duct to the panel room, HT cable up the termination structure
            pipe([(x + 2.6, -1.0, 2.2), (x + 3.4, -1.0, 2.2), (x + 3.4, -1.0, 6.4), (x + 3.4, 9.6, 6.4), (x + 3.4, 9.6, 2.6)], 0.32, 'steel', seg=4, bend=0.5, flow='power')
            for k in range(3):
                pipe([(x - 1.14 + k * 1.14, -1.57, 5.6), (x - 1.14 + k * 1.14, -4.0, 7.2), (x - 1.14 + k * 1.14, -7.0, 7.2)], 0.04, 'dark', seg=6, bend=0.3, flow='power' if k == 1 else None)
            for dx in (-1.5, 1.5):
                box((x + dx, -7.0, 0.1), (0.3, 0.3, 7.2), 'galv', bevel=0)
            beam((x - 1.8, -7.0, 7.2), (x + 1.8, -7.0, 7.2), 0.3, 'galv')
    with ctx(unit='TR-02', asset='HF-01'):
        box((8.5, -1.0, 0.1), (1.8, 1.4, 0.15), 'concrete', bevel=0.02)
        cabinet((8.5, -1.0, 0.25), (1.4, 1.0, 2.1), face=(0, -1), heat='filt')
        pipe([(8.5, -0.4, 2.35), (8.5, 2.0, 3.4), (3.4, 2.0, 3.4), (3.4, 2.0, 6.0)], 0.1, 'black', seg=8, bend=0.4)


BOARDS = {'chillers': build_chillers, 'compressors': build_compressors, 'substation': build_substation, 'transformers': build_transformers}
VIEWS = {
    'chillers': {'overview': ((-30, -40, 34), (12, 6, 2), 32), 'plant': ((-14, -22, 14), (4, 0, 1.5), 34)},
    'compressors': {'overview': ((-12, -44, 34), (30, 0, 2), 32), 'house': ((-6, -16, 9), (6, -1, 1), 34)},
    'substation': {'overview': ((-30, -42, 32), (12, 2, 2), 32), 'pcc': ((12, -22, 12), (24, 0, 1.5), 34)},
    'transformers': {'overview': ((-30, -30, 20), (-4, 2, 3), 32), 'tx': ((-6, -16, 9), (0, -1, 2.5), 34)},
}

if __name__ == '__main__':
    args = sys.argv[1:]
    b = args[args.index('--board') + 1] if '--board' in args else 'chillers'
    run(BOARDS[b], VIEWS[b], f'ems-{b}.glb')
