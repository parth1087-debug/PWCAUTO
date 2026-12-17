"""Northstar Drive Components (auto demo): five 3D twin models, one GLB per shop, built with Blender (bpy).

    python web/scripts/blender/auto.py --area press --out web/public/models/auto-press.glb [--pack] [--renders DIR]

Areas (same layouts and asset ids as the old procedural twins in auto-twin.jsx, demos/auto.js):
  press     press shop: PR-01 fine-blanking press with its coil line, PR-02 power press, safety camera SCAM-01
  sprocket  sprocket lines: four CNC hobbers HB-01..04, the vision conveyor VI-01
  ht        heat treatment: sealed quench furnace SQF-01, mesh belt furnace MBF-01, induction cells IH-01/02, lab HL-01
  asm       chain assembly: lines CA-01 and CA-02, chain vision VI-02, wear gauge CG-01, kit camera KIT-01
  util      compressor room AC-01/02 with receiver, transformer TR-01 and the LT panel
Cutaway opens the buildings, machine guards, furnace chambers (radiant tubes, hot load, quench oil), induction
guards (coil and quench ring) and the lab.
"""
import math
import os
import sys

import bpy  # noqa: F401  (loads bmesh for lib)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import V, box, cyl, lathe, pipe, emit, ctx, xf, g_box  # noqa: E402
from shop_parts import (PI, pad, shed, aisle, cover, enclosure, obox, motor, pump, stack_light, cabinet, conveyor, camera,  # noqa: E402
                        arch, fence, pallet, vmc, sprocket, press, coil_line, compressor_pkg, receiver, transformer,
                        switchboard, vtank, handrail, run)


# ---------------------------------------------------------------- press shop
def area_press():
    pad(-12, -11, 24, 11)
    shed(-8, -7, 20, 7, 11, 'shop', doors=(('e', 0, 4, 4.5), ('w', 3.5, 3, 3.5)), crane=True)
    with ctx(asset='PR-01', unit='PR-01'):
        with xf((0, 0, 0)):
            press(h=7.5, w=3.6, d=2.8, accent='blue', heat='die', spin_name='PR-01.fly')
        with xf((-6.2, 0, 0)):
            coil_line(0, 4.2, 1.2)
        # fine-blanking hydraulic power pack and oil tank
        box((0, 3.6, 0), (2.6, 1.6, 1.0), 'blue', bevel=0.04)
        with ctx(heat='oil'):
            box((0, 3.6, 1.0), (2.2, 1.2, 0.6), 'machine2', bevel=0.03)
        for k in range(3):
            motor((-0.7 + k * 0.7, 3.2, 1.75), (0, 0, 1), 0.45, 0.16, 'blue')
        with xf((2.2, 3.8, 0)):
            vtank(0.6, 1.2, 'white', roof=0.2)
        pipe([(0.8, 2.9, 1.3), (0.8, 1.6, 1.3), (0.8, 1.6, 5.0)], 0.05, 'steel', seg=8)
        pipe([(-0.8, 2.9, 1.3), (-0.8, 1.6, 1.3), (-0.8, 1.6, 5.0)], 0.05, 'steel', seg=8)
    with ctx(asset='PR-02', unit='PR-02'):
        with xf((11, 0, 0)):
            press(h=6.0, w=3.0, d=2.4, accent='red', heat='die', spin_name='PR-02.fly')
        box((11, 3.4, 0), (2.4, 1.4, 1.2), 'red', bevel=0.04)
        conveyor((13.2, 0, 1.4), (18.5, 0, 0.9), w=0.9)
        box((19.3, 0, 0), (1.2, 1.2, 0.8), 'steel', bevel=0.03)          # part bin
        for k in range(3):
            box((19.3, 0, 0.8 + k * 0.02), (1.0, 1.0, 0.02), 'alu', bevel=0)
    # safety camera over the press aisle and the keep-out zone it watches
    with ctx(asset='SCAM-01', unit='SCAM-01'):
        box((5.5, -6.6, 0), (0.16, 0.16, 6.5), 'struct', bevel=0.01)
        obox((5.5, -6.6, 6.4), (5.5, -5.9, 6.4), 0.1, 0.1, 'struct')
        camera((5.5, -5.9, 6.2), (5.5, -1, 0))
        cabinet((6.6, -6.4, 0), (0.6, 0.35, 1.2), 'machine')
        aisle(-3, -3, 14, 3, 0.14)
    with ctx(unit='shop'):
        for k in range(3):
            pallet((-5 + k * 1.6, -5.2, 0), 0, 2 + k, 'alu')


# ---------------------------------------------------------------- sprocket lines
HOB = [('HB-01', 0.0, -3.2), ('HB-02', 5.0, -3.2), ('HB-03', 0.0, 3.2), ('HB-04', 5.0, 3.2)]


def area_sprocket():
    pad(-7, -10, 24, 10)
    shed(-3, -6.5, 20, 6.5, 7, 'spr', doors=(('e', 0, 3.5, 4),))
    for a, x, y in HOB:
        with ctx(asset=a, unit=a), xf((x, y, 0), 0 if y > 0 else PI):
            vmc(2.6, 2.0, 2.5, 'blue', kind='hob', heat='brg')
        with ctx(asset=a, unit=a):
            box((x - 1.9, y * 0.55, 0), (0.9, 0.7, 0.7), 'blue', bevel=0.03)   # part bin by the aisle
            for k in range(2):
                sprocket((x - 1.9, y * 0.55, 0.7 + k * 0.05), 0.26, 0.04, 16)
    aisle(-2, -1.2, 19, 1.2)
    with ctx(asset='VI-01', unit='VI-01'):
        conveyor((9, 0, 0.9), (18, 0, 0.9), w=0.8)
        for k in range(5):
            sprocket((9.8 + k * 1.7, 0, 0.92), 0.3, 0.05, 18)
        arch(13, 0, 1.6, 2.4)
        camera((13, 0, 2.2), (13.01, 0, 0.95))
        camera((13, -0.75, 1.6), (13.01, 0, 0.95), arm=False)
        lathe((13, 0, 1.65), [(0.3, 0), (0.42, 0.05), (0.3, 0.1)], 'lens', seg=20)   # ring light
        box((14.5, 1.0, 0), (0.6, 0.6, 0.9), 'red', bevel=0.03)        # reject chute and bin
        obox((14.5, 0.45, 0.9), (14.5, 0.9, 0.7), 0.4, 0.04, 'stainless')
        cabinet((15.5, -1.6, 0), (0.8, 0.5, 1.8), 'machine')
        box((18.8, 0, 0), (1.1, 1.0, 0.8), 'steel', bevel=0.03)


# ---------------------------------------------------------------- heat treatment
def sealed_quench():
    """Sealed quench furnace along x, charge end at -x: charge car, front vestibule over the oil quench,
    heating chamber with radiant tubes and the hot load, endo gas generator."""
    with ctx(asset='SQF-01', unit='SQF-01'):
        # charge car and roller table
        box((-6.6, 0, 0), (2.4, 1.8, 0.9), 'machine2', bevel=0.04)
        conveyor((-7.6, 0, 1.0), (-4.4, 0, 1.0), w=1.2, rollers=True, legs=False)
        box((-6.0, 0, 1.0), (1.0, 1.0, 0.55), 'steel', bevel=0.03)       # basket waiting
        # vestibule (quench) section
        box((-2.2, 0, 0), (3.8, 3.0, 0.4), 'dark', bevel=0.02)
        with cover((0, -1, 0)):
            box((-2.2, -1.45, 0.4), (3.8, 0.1, 4.0), 'machine', bevel=0.03)
        with cover((0, 1, 0)):
            box((-2.2, 1.45, 0.4), (3.8, 0.1, 4.0), 'machine', bevel=0.03)
        with cover():
            box((-2.2, 0, 4.4), (3.8, 3.0, 0.12), 'machine', bevel=0.02)
        box((-4.05, 0, 0.4), (0.1, 3.0, 4.0), 'machine', bevel=0.03)        # front wall with the door
        box((-4.15, 0, 0.9), (0.12, 1.8, 2.0), 'navy', bevel=0.03)
        box((-4.25, 0, 3.0), (0.3, 2.4, 0.5), 'steel', bevel=0.03)       # door lift
        cyl((-4.3, -1.0, 3.5), (-4.3, -1.0, 5.2), 0.07, 'chrome', seg=8)
        cyl((-4.3, 1.0, 3.5), (-4.3, 1.0, 5.2), 0.07, 'chrome', seg=8)
        with ctx(cut='inner'):
            with ctx(heat='quench'):
                box((-2.2, 0, 0.4), (3.4, 2.6, 1.3), 'oil', bevel=0)
            box((-2.2, 0, 1.75), (1.2, 1.2, 0.08), 'steel', bevel=0)     # elevator
            for k in range(2):
                with ctx(spin=f'x:3', origin=(-2.2 + (k - 0.5) * 1.6, 0.9, 1.0), name=f'SQF-01.agit{k}'):
                    for b in range(3):
                        th = b * 2 * PI / 3
                        box((-2.2 + (k - 0.5) * 1.6, 0.9 + math.cos(th) * 0.18, 1.0 + math.sin(th) * 0.18), (0.04, 0.3, 0.08), 'steel', bevel=0)
        # heating chamber
        with ctx(heat='sqf'):
            box((2.8, 0, 0), (6.2, 3.4, 0.5), 'dark', bevel=0.02)
            with cover((0, -1, 0)):
                box((2.8, -1.65, 0.5), (6.2, 0.1, 3.6), 'machine', bevel=0.03)
                for k in range(5):
                    box((0.4 + k * 1.2, -1.72, 0.6), (0.08, 0.04, 3.4), 'struct', bevel=0)
            with cover((0, 1, 0)):
                box((2.8, 1.65, 0.5), (6.2, 0.1, 3.6), 'machine', bevel=0.03)
            with cover():
                box((2.8, 0, 4.1), (6.2, 3.4, 0.14), 'machine', bevel=0.02)
            box((5.95, 0, 0.5), (0.1, 3.4, 3.6), 'machine', bevel=0.03)
            box((-0.35, 0, 0.5), (0.1, 3.4, 3.6), 'machine', bevel=0.03)
        with ctx(cut='inner', heat='sqf'):
            box((2.8, 0, 0.5), (6.0, 3.1, 0.02), 'hot', bevel=0)               # refractory hearth
            for k in range(5):
                for sy in (-1, 1):
                    cyl((0.4 + k * 1.2, sy * 1.25, 0.8), (0.4 + k * 1.2, sy * 1.25, 3.6), 0.12, 'glow', seg=10)
            box((2.8, 0, 0.5), (4.0, 1.6, 0.25), 'steel', bevel=0)
            for i in range(3):
                for j in range(2):
                    box((1.6 + i * 1.2, -0.4 + j * 0.8, 0.75), (1.0, 0.7, 0.6), 'glow', bevel=0.02)
        # recirculation fan motors on the roof and burner manifolds
        for k in range(2):
            motor((1.4 + k * 2.8, 0, 4.25), (0, 0, 1), 0.7, 0.25, 'blue')
        for k in range(5):
            obox((0.4 + k * 1.2, -1.75, 3.4), (0.4 + k * 1.2, -2.2, 3.4), 0.18, 0.18, 'steel')
        pipe([(0.0, -2.2, 3.4), (5.6, -2.2, 3.4)], 0.09, 'yellow', seg=10)
        # endo gas generator with its stack
        box((10, 2, 0), (2.2, 1.6, 2.6), 'gearbox', bevel=0.05)
        cyl((10, 2, 2.6), (10, 2, 5.5), 0.18, 'dark', seg=10)
        pipe([(8.9, 2, 1.6), (6.4, 2, 1.6), (6.4, 1.0, 1.6), (5.9, 1.0, 1.6)], 0.07, 'steel', seg=8)
        cabinet((8.0, -2.4, 0), (1.6, 0.6, 2.1), 'machine')
        stack_light((-4.0, -1.6, 4.4), 0.6)


def mesh_belt():
    """Mesh belt hardening line along x at y = -10: loader, hardening furnace, oil quench, washer, temper furnace."""
    y = -10.0
    with ctx(asset='MBF-01', unit='MBF-01'):
        box((-1.6, y, 0), (2.4, 2.4, 0.9), 'machine2', bevel=0.04)                 # vibratory loader
        lathe((-1.6, y, 0.9), [(0.2, 0), (0.9, 0.5), (0.9, 0.9), (0.85, 0.9)], 'stainless', seg=20, cap0=True)
        # the belt over the whole line (moves)
        emit(g_box((10.3, y, 1.18), (24.6, 1.4, 0.04), 0), 'steel', flow='product')
        for x in (-2.0, 22.6):
            cyl((x, y - 0.75, 1.1), (x, y + 0.75, 1.1), 0.15, 'steel', seg=14)
        # hardening furnace with the hot belt
        with ctx(heat='mbf'):
            box((5.0, y, 0), (9.0, 2.6, 0.6), 'dark', bevel=0.02)
            with cover((0, -1, 0)):
                box((5.0, y - 1.25, 0.6), (9.0, 0.1, 2.2), 'machine', bevel=0.03)
            with cover((0, 1, 0)):
                box((5.0, y + 1.25, 0.6), (9.0, 0.1, 2.2), 'machine', bevel=0.03)
            with cover():
                box((5.0, y, 2.8), (9.0, 2.6, 0.14), 'machine', bevel=0.02)
            for x in (0.5, 9.5):
                box((x, y, 0.6), (0.12, 2.6, 2.2), 'machine', bevel=0.03)
        with ctx(cut='inner', heat='mbf'):
            box((5.0, y, 0.6), (8.8, 2.3, 0.02), 'hot', bevel=0)
            box((5.0, y, 1.2), (8.6, 1.4, 0.06), 'glow', bevel=0)
            for k in range(7):
                cyl((1.2 + k * 1.25, y - 1.1, 1.9), (1.2 + k * 1.25, y + 1.1, 1.9), 0.09, 'glow', seg=8)
            for k in range(14):
                box((1.0 + k * 0.6, y, 1.22), (0.35, 0.9, 0.08), 'glow', bevel=0)
        for k in range(3):
            motor((2.0 + k * 3.0, y, 2.95), (0, 0, 1), 0.6, 0.22, 'blue')
        # quench tank, washer, temper furnace
        with ctx(heat='quench'):
            box((11.2, y, 0), (2.2, 2.4, 1.0), 'machine2', bevel=0.03)
        box((14.4, y, 0), (3.0, 2.2, 2.2), 'machine', bevel=0.04)
        box((14.4, y - 1.12, 1.1), (1.6, 0.02, 0.6), 'glass', bevel=0)
        with ctx(heat='temper'):
            box((19.4, y, 0), (5.0, 2.4, 2.4), 'machine', bevel=0.04)
        for k in range(4):
            box((17.6 + k * 1.2, y - 1.22, 0.4), (0.06, 0.04, 1.8), 'struct', bevel=0)
        cyl((19.4, y, 2.4), (19.4, y, 4.2), 0.16, 'dark', seg=10)
        cabinet((7.0, y - 2.4, 0), (2.4, 0.6, 2.1), 'machine')
        stack_light((9.8, y - 1.4, 2.95), 0.6)
        box((23.3, y, 0), (1.2, 1.2, 0.8), 'steel', bevel=0.03)


def induction_cell(a, x, y):
    with ctx(asset=a, unit=a):
        box((x, y, 0), (3.0, 2.4, 0.9), 'machine2', bevel=0.04)
        enclosure((x, y, 0.9), (3.0, 2.4, 1.8), 'machine', glass=('s', 1.8, 0.9, 0.5), band='blue')
        with ctx(cut='inner'):
            with ctx(heat='coil'):
                lathe((x, y, 1.6), [(0.32, 0), (0.32, 0.18), (0.22, 0.18), (0.22, 0)], 'copper', seg=24, cap0=False, cap1=False)
                box((x + 0.55, y, 1.6), (0.6, 0.12, 0.1), 'copper', bevel=0)
            lathe((x, y, 1.35), [(0.36, 0), (0.36, 0.12), (0.26, 0.12)], 'stainless', seg=20)       # quench ring
            with ctx(spin='y:4', origin=(x, y, 1.7), name=f'{a}.part'):
                sprocket((x, y, 1.62), 0.2, 0.04, 16, 'hot')
            cyl((x, y, 0.9), (x, y, 1.58), 0.05, 'chrome', seg=8)
            box((x + 0.95, y, 0.9), (0.4, 0.4, 1.0), 'navy', bevel=0.02)            # transformer
        # power supply cabinet, quench water skid
        cabinet((x + 2.1, y + 0.2, 0), (1.0, 0.8, 2.1), 'machine', rot=0)
        with ctx(heat='qw'):
            with xf((x - 2.0, y + 0.4, 0)):
                vtank(0.4, 0.9, 'stainless', roof=0.1)
        with xf((x - 2.0, y - 0.6, 0)):
            pump(PI / 2, 0.5)
        pipe([(x - 2.0, y + 0.4, 1.0), (x - 2.0, y + 0.9, 1.6), (x - 1.5, y + 0.9, 1.6)], 0.04, 'pipe_w', seg=8, flow='water')
        stack_light((x + 1.3, y - 1.0, 2.75), 0.5)


def hard_lab():
    with ctx(asset='HL-01', unit='HL-01'):
        x, y = 22.0, -6.0
        box((x, y, 0), (6.0, 4.0, 0.08), 'floor', bevel=0)
        for (c, s, n) in (((x, y - 1.97), (6.0, 0.12), (0, -1, 0)), ((x, y + 1.97), (6.0, 0.12), (0, 1, 0)),
                          ((x - 2.97, y), (0.12, 4.0), (-1, 0, 0)), ((x + 2.97, y), (0.12, 4.0), (1, 0, 0))):
            with cover(n):
                box((c[0], c[1], 0), (s[0], s[1], 3.0), 'wall', bevel=0.02)
                if n[1] < 0:
                    box((x - 0.8, y - 2.05, 1.0), (3.2, 0.03, 1.2), 'glass', bevel=0)
                    box((x + 2.0, y - 2.05, 0), (0.9, 0.03, 2.1), 'navy', bevel=0)
        with cover():
            box((x, y, 3.0), (6.2, 4.2, 0.12), 'band', bevel=0.02)
        # benches, hardness tester, microscope, sample cut-off
        box((x - 1.2, y + 1.4, 0), (3.2, 0.8, 0.9), 'machine2', bevel=0.02)
        box((x - 1.9, y + 1.4, 0.9), (0.5, 0.5, 0.2), 'machine', bevel=0.02)          # Rockwell tester
        box((x - 1.9, y + 1.55, 1.1), (0.4, 0.2, 0.7), 'machine', bevel=0.03)
        box((x - 1.9, y + 1.35, 1.6), (0.35, 0.4, 0.25), 'machine', bevel=0.03)
        cyl((x - 1.9, y + 1.3, 1.6), (x - 1.9, y + 1.3, 1.35), 0.03, 'chrome', seg=8)
        box((x - 0.8, y + 1.4, 0.9), (0.4, 0.4, 0.5), 'dark', bevel=0.03)            # microscope
        box((x - 0.1, y + 1.4, 0.9), (0.5, 0.05, 0.35), 'screen', bevel=0)
        box((x + 1.8, y + 1.2, 0), (1.2, 1.0, 1.2), 'blue', bevel=0.04)               # cut-off machine
        box((x + 1.0, y - 0.8, 0), (1.6, 0.8, 0.9), 'machine2', bevel=0.02)


def area_ht():
    pad(-16, -20, 32, 14)
    shed(-12, -16, 28, 10, 9, 'ht', doors=(('w', -10, 4, 4.5), ('e', 4, 4, 4.5)), crane=True)
    with xf((2, 0, 0)):
        sealed_quench()
    mesh_belt()
    induction_cell('IH-01', 18, 4)
    induction_cell('IH-02', 24, 4)
    hard_lab()
    aisle(-10.5, -6.5, 26.5, -4.5)


# ---------------------------------------------------------------- chain assembly
def chain_line(a, y, ln=14.0):
    """Chain assembly line along x: feeder bowls for plates, pins, bushes and rollers, the assembly head, riveting
    stations, the chain running on the bench and the take-up reel."""
    with ctx(asset=a, unit=a):
        box((ln / 2, y, 0), (ln, 1.4, 0.85), 'machine2', bevel=0.04)
        box((ln / 2, y, 0.85), (ln, 1.4, 0.05), 'steel', bevel=0)
        # the chain running along the bench (moves)
        emit(g_box((ln / 2 + 0.6, y, 0.9), (ln - 1.2, 0.12, 0.05), 0), 'dark', flow='product')
        for k in range(4):                                       # vibratory feeder bowls on stands
            x = 0.8 + k * 1.6
            box((x, y + 1.3, 0), (0.6, 0.6, 1.1), 'machine', bevel=0.03)
            lathe((x, y + 1.3, 1.1), [(0.12, 0), (0.45, 0.2), (0.5, 0.35), (0.46, 0.38)], 'stainless', seg=20, cap0=True)
            obox((x, y + 0.95, 1.35), (x + 0.3, y + 0.25, 1.0), 0.08, 0.04, 'stainless')
        box((7.2, y, 0.9), (1.6, 1.2, 1.4), 'blue', bevel=0.04)          # assembly head
        cyl((7.2, y, 2.3), (7.2, y, 2.7), 0.18, 'chrome', seg=12)
        for k in range(2):                                       # riveting stations
            x = 10.2 + k * 1.6
            box((x, y, 0.9), (0.9, 0.9, 1.2), 'navy', bevel=0.04)
            cyl((x, y, 2.1), (x, y, 2.5), 0.12, 'chrome', seg=10)
            with cover((0, -1, 0)):
                box((x, y - 0.6, 0.9), (1.2, 0.04, 1.0), 'glass', bevel=0)
        with ctx(spin='y:0.8', origin=(ln + 0.6, y, 1.0), name=f'{a}.reel'):    # take-up reel
            lathe((ln + 0.6, y - 0.25, 1.0), [(0.15, 0), (0.7, 0), (0.7, 0.04), (0.2, 0.04)], 'steel', ax=(0, 1, 0), seg=24, cap0=True)
            lathe((ln + 0.6, y + 0.25, 1.0), [(0.15, 0), (0.7, 0), (0.7, -0.04), (0.2, -0.04)], 'steel', ax=(0, 1, 0), seg=24, cap0=True)
            lathe((ln + 0.6, y - 0.21, 1.0), [(0.45, 0), (0.45, 0.42)], 'dark', ax=(0, 1, 0), seg=24)
        box((ln + 0.6, y, 0), (0.9, 0.9, 0.3), 'struct', bevel=0.02)
        cabinet((1.2, y - 1.3, 0), (1.2, 0.5, 1.9), 'machine')
        stack_light((7.2, y + 0.45, 2.3), 0.6)


def area_asm():
    pad(-8, -12, 28, 10)
    shed(-4, -8, 24, 6, 7, 'asm', doors=(('w', -1, 3.5, 4),))
    chain_line('CA-01', 1.5)
    chain_line('CA-02', -4.5)
    with ctx(asset='VI-02', unit='VI-02'):
        for y in (-6.0, 3.0):
            box((9, y, 0), (0.14, 0.14, 4.2), 'struct', bevel=0.01)
        obox((9, -6.1, 4.2), (9, 3.1, 4.2), 0.14, 0.14, 'struct')
        for y in (1.5, -4.5):
            camera((9, y, 3.9), (9.01, y, 1.0))
            lathe((9, y, 1.6), [(0.25, 0), (0.35, 0.05), (0.25, 0.1)], 'lens', seg=20)
        cabinet((9, -7.2, 0), (0.8, 0.5, 1.8), 'machine')
    with ctx(asset='CG-01', unit='CG-01'):
        x, y = 18.2, -1.5
        box((x, y, 0), (4.4, 1.2, 0.9), 'machine', bevel=0.04)
        box((x, y, 0.9), (4.4, 1.2, 0.05), 'steel', bevel=0)
        for sx in (-1, 1):
            box((x + sx * 1.9, y, 0.95), (0.4, 0.6, 0.7), 'navy', bevel=0.03)     # stretch heads
        cyl((x - 1.7, y, 1.25), (x + 1.7, y, 1.25), 0.03, 'dark', seg=6)
        cyl((x + 1.6, y, 1.25), (x + 2.4, y, 1.25), 0.06, 'chrome', seg=8)
        box((x, y + 0.3, 0.95), (0.6, 0.3, 0.9), 'machine2', bevel=0.02)
        camera((x, y, 1.9), (x + 0.01, y, 1.25))
        box((x - 0.8, y - 0.7, 0.9), (0.6, 0.05, 0.4), 'screen', bevel=0)
    with ctx(asset='KIT-01', unit='KIT-01'):
        box((21, 3.5, 0), (3, 1.4, 0.95), 'wood', bevel=0.02)
        for k in range(4):
            box((20.0 + k * 0.65, 3.5, 0.95), (0.5, 0.35, 0.12), 'carton', bevel=0.01)
        box((22.6, 3.5, 0), (0.12, 0.12, 3.4), 'struct', bevel=0.01)
        obox((22.6, 3.5, 3.4), (21, 3.5, 3.4), 0.1, 0.1, 'struct')
        camera((21, 3.5, 3.2), (21.01, 3.5, 1.0))
        box((19.4, 2.6, 0), (0.6, 0.6, 1.4), 'machine', bevel=0.03)           # label printer
    with ctx(unit='asm'):
        for k in range(3):
            pallet((-2 + k * 1.5, -6.8, 0), 0, 2, 'carton')
    aisle(-3, -1.8, 16, -0.2)


# ---------------------------------------------------------------- compressor room and power
def area_util():
    pad(-8, -7, 20, 9)
    shed(-5, -5.5, 8.5, 5.5, 5.5, 'util', doors=(('e', -2, 3, 3.5),), windows=False)
    for a, y in (('AC-01', -1.8), ('AC-02', 2.0)):
        with ctx(asset=a, unit=a), xf((-1.0, y, 0), 0, 1.3):
            compressor_pkg(1.0, 'teal')
        with ctx(asset=a, unit=a):
            pipe([(0.9, y + 0.4, 2.0), (2.2, y + 0.4, 3.2), (4.2, 0, 3.2)], 0.08, 'pipe_a', seg=10, flow='air')
            stack_light((-2.5, y - 0.9, 2.6), 0.5)
    with ctx(asset='AC-01', unit='AC-01'):
        with xf((6, -2.6, 0)):
            receiver(0.85, 3.0)
        box((4.4, 2.4, 0), (1.6, 1.2, 1.6), 'machine', bevel=0.04)                 # air dryer
        pipe([(4.2, 0, 3.2), (6, -2.6, 3.8), (6, -2.6, 4.3)], 0.1, 'pipe_a', seg=10, flow='air')
        pipe([(6.85, -2.6, 1.4), (7.4, -2.6, 1.4), (7.4, -2.6, 4.6), (16, -2.6, 4.6)], 0.1, 'pipe_a', seg=10, flow='air')
        for x in (10.0, 13.0):
            box((x, -2.6, 0), (0.15, 0.15, 4.5), 'struct', bevel=0)
    with ctx(asset='TR-01', unit='TR-01'):
        with xf((12.5, 4.5, 0), 0, 1.3), ctx(heat='xfmr'):
            transformer(1.0)
        fence([(9.6, 2.2), (15.6, 2.2), (15.6, 7.6), (9.6, 7.6), (9.6, 2.2)], 2.0, 'struct')
        with xf((15.0, -0.2, 0), PI / 2):
            switchboard(4, 0.8, 0.8, 2.2, 'machine')
        cabinet((10.0, -1.0, 0), (1.4, 0.6, 2.0), 'machine')
        pipe([(12.5, 2.2, 0.15), (12.5, 0.8, 0.15), (15.0, 0.8, 0.15)], 0.12, 'dark', seg=8, flow='power')


AREAS = {'press': area_press, 'sprocket': area_sprocket, 'ht': area_ht, 'asm': area_asm, 'util': area_util}
VIEWS = {
    'press': {'a': ((-14, -22, 15), (5, 0, 3), 30), 'b': ((10, -9, 6), (4, 0, 3), 32)},
    'sprocket': {'a': ((-10, -18, 12), (8, 0, 1), 30), 'b': ((10, -6, 4), (13, 0, 1), 32)},
    'ht': {'a': ((-22, -38, 26), (8, -3, 1), 30), 'b': ((-8, -9, 7), (2, 0, 2), 30)},
    'asm': {'a': ((-8, -20, 14), (10, -1, 1), 30), 'b': ((4, -9, 5), (9, -2, 1), 32)},
    'util': {'a': ((-10, -16, 12), (5, 1, 1), 30), 'b': ((4, -9, 6), (0, 0, 1), 32)},
}


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    area = argv[argv.index('--area') + 1] if '--area' in argv else 'press'
    run(lambda args: AREAS[area](), VIEWS[area], f'auto-{area}.glb')
