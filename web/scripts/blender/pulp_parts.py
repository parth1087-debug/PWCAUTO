"""Pulp, paper and fibre equipment for the pulp-paper and pulp-fibre twins (pulp_paper.py, pulp_fibre.py): the paper
(or pulp drying) machine with its sheet, press and dryer rolls, the continuous digester, bleach towers with drum
washers, the evaporator train, clarifiers with turning rake bridges, chip pile and the recovery boiler.
All parts go through lib / equip in twin coordinates (metres, z up)."""
import math

from lib import V, box, cyl, lathe, pipe, duct, emit, ctx, xf, new_panel, beam, g_box, g_icosphere  # noqa: F401
from equip import quarters, tank, motor, pump, structure, hall, chimney, column, vessel, belt, gallery  # noqa: F401


def roll(x, y, z, r, w, mat='roll', spin=None, name=None, rate=2.0, **kw):
    """Machine roll across the machine (axis along y); spin turns it about its own axis (three z)."""
    sp = dict(spin=f'z:{rate}', origin=(x, y, z), name=name) if spin else {}
    with ctx(**sp, **kw):
        lathe((x, y - w / 2, z), [(r * 0.3, -0.25), (r * 0.3, 0), (r, 0), (r, w), (r * 0.3, w), (r * 0.3, w + 0.25)], mat, ax=(0, 1, 0), seg=20, cap0=True, cap1=True)
        if spin:   # a light stripe so the turning shows
            box((x, y, z + r - 0.02), (0.12, w * 0.98, 0.05), 'steel', bevel=0)


def sheet_path(x0, s):
    return [(x0, 2.4), (x0 + 9 * s, 2.4), (x0 + 12 * s, 3.2), (x0 + 17 * s, 3.2), (x0 + 19 * s, 3.6), (x0 + 49 * s, 3.6),
            (x0 + 52 * s, 4.0), (x0 + 56 * s, 4.0), (x0 + 58 * s, 3.4)]


def paper_machine(at, ln, w, pm, dry, wnd, unit, sheet='paper', building=True, n_dry=8, tag='PM', end='reel'):
    """Paper (or pulp drying) machine along +x: headbox, wire, press section, hooded dryer section with the
    cylinders inside (cutaway), size press, calender, reel and winder. The sheet carries the 'sheet' flow."""
    x0, y0 = at
    s = ln / 60.0
    with ctx(unit=unit):
        with ctx(asset=pm):
            box((x0 + 30 * s, y0, 0), (ln + 8, w + 4, 0.6), 'concrete', bevel=0.04)
            # headbox and approach flow
            box((x0 - 1.4, y0, 0.6), (2.6, w + 0.8, 1.6), 'blue', bevel=0.12)
            lathe((x0 - 1.4, y0 - w / 2 - 0.4, 2.4), [(0.6, 0), (0.6, w + 0.8)], 'steel', ax=(0, 1, 0), seg=20, cap0=True, cap1=True)
            # wire section: forming table on a frame, wire on top, breast and couch rolls
            for s_ in (-1, 1):
                box((x0 + 4.5 * s, y0 + s_ * (w / 2 + 0.35), 0.6), (9 * s, 0.4, 1.7), 'struct', bevel=0.03)
            box((x0 + 4.5 * s, y0, 2.25), (9 * s, w + 0.2, 0.08), 'felt', bevel=0)
            for k in range(6):
                box((x0 + (1.0 + k * 1.4) * s, y0, 1.7), (0.3, w, 0.5), 'steel', bevel=0)
            roll(x0, y0, 2.15, 0.35, w + 0.4, spin=True, name=f'{tag}.breast', rate=3.0)
            roll(x0 + 9 * s, y0, 2.15, 0.45, w + 0.4, spin=True, name=f'{tag}.couch', rate=3.0)
            # press section: frames, four press rolls, felt runs
            for s_ in (-1, 1):
                box((x0 + 14.5 * s, y0 + s_ * (w / 2 + 0.6), 0.6), (6 * s, 0.6, 4.4), 'blue', bevel=0.06)
            for i, (xx, zz) in enumerate(((13, 3.65), (13, 2.75), (16, 3.65), (16, 2.75))):
                roll(x0 + xx * s, y0, zz, 0.42, w + 0.4, mat='roll' if zz > 3 else 'dark', spin=True, name=f'{tag}.press{i}', rate=2.4 if zz > 3 else -2.4)
            box((x0 + 14.5 * s, y0, 4.1), (5 * s, w, 0.06), 'felt', bevel=0)
            box((x0 + 14.5 * s, y0, 2.2), (5 * s, w, 0.06), 'felt', bevel=0)
        # dryer section hood (cover) with the cylinders inside
        with ctx(asset=dry):
            hx0, hx1 = x0 + 19 * s, x0 + 49 * s
            for s_ in (-1, 1):
                box(((hx0 + hx1) / 2, y0 + s_ * (w / 2 + 0.7), 0.6), (hx1 - hx0, 0.4, 1.4), 'struct', bevel=0.03)
            for (c, sz, n) in ((((hx0 + hx1) / 2, y0 - w / 2 - 1.2, 0.6), (hx1 - hx0, 0.25, 6.0), (0, -1, 0)),
                               (((hx0 + hx1) / 2, y0 + w / 2 + 1.2, 0.6), (hx1 - hx0, 0.25, 6.0), (0, 1, 0)),
                               ((hx0, y0, 0.6), (0.25, w + 2.4, 6.0), (-1, 0, 0)), ((hx1, y0, 0.6), (0.25, w + 2.4, 6.0), (1, 0, 0))):
                with ctx(cut='cover', panel=new_panel(), n=n, heat='hood'):
                    box(c, sz, 'casing', bevel=0.05)
                    if abs(n[1]) > 0.5:
                        for k in range(int((hx1 - hx0) / 3.0)):
                            box((hx0 + 1.5 + k * 3.0, c[1] + n[1] * 0.15, 1.0), (2.6, 0.06, 4.8), 'clad', bevel=0)
            with ctx(cut='cover', panel=new_panel(), n=(0, 0, 1), heat='hood'):
                box(((hx0 + hx1) / 2, y0, 6.6), (hx1 - hx0 + 0.2, w + 2.6, 0.3), 'casing', bevel=0.04)
            for k in range(4):
                xx = hx0 + 3 + k * (hx1 - hx0 - 6) / 3
                cyl((xx, y0, 6.9), (xx, y0, 10.0), 0.55, 'clad', seg=14)
                lathe((xx, y0, 10.0), [(0.55, 0), (0.75, 0.3), (0.75, 0.6)], 'clad', seg=14)
            with ctx(cut='inner', heat='dry'):
                pitch = (hx1 - hx0 - 2) / n_dry
                for k in range(n_dry):
                    xb = hx0 + 1.4 + k * pitch
                    roll(xb, y0, 2.8, 0.75, w, mat='roll', spin=True, name=f'{tag}.dry{k}b', rate=1.2)
                    roll(xb + pitch / 2, y0, 4.5, 0.75, w, mat='roll', spin=True, name=f'{tag}.dry{k}t', rate=-1.2)
                box(((hx0 + hx1) / 2, y0, 3.62), (hx1 - hx0 - 1, w - 0.1, 0.05), 'felt', bevel=0)
        with ctx(asset=pm):
            # size press, calender stack
            for s_ in (-1, 1):
                box((x0 + 51 * s, y0 + s_ * (w / 2 + 0.5), 0.6), (2.6, 0.6, 4.4), 'blue', bevel=0.05)
                box((x0 + 55 * s, y0 + s_ * (w / 2 + 0.5), 0.6), (2.0, 0.6, 5.4), 'blue', bevel=0.05)
            roll(x0 + 51 * s, y0, 4.4, 0.4, w + 0.3, spin=True, name=f'{tag}.size0', rate=2.0)
            roll(x0 + 51 * s, y0, 3.6, 0.4, w + 0.3, spin=True, name=f'{tag}.size1', rate=-2.0)
            for i, z in enumerate((3.4, 4.2, 5.0)):
                roll(x0 + 55 * s, y0, z, 0.38, w + 0.3, mat='dark' if i % 2 else 'roll', spin=True, name=f'{tag}.cal{i}', rate=2.0 if i % 2 else -2.0)
        if end == 'bale':     # pulp drying machine: cutter, layboy, bale press and wrapping line
            with ctx(asset=wnd):
                box((x0 + 59.5 * s, y0, 0.6), (3.0, w + 1.2, 3.0), 'blue', bevel=0.08)
                box((x0 + 59.5 * s + 3.2, y0, 0.6), (3.0, w + 0.6, 1.4), 'struct', bevel=0.05)
                for j in range(5):
                    box((x0 + 59.5 * s + 3.2, y0, 2.0 + j * 0.12), (2.0, w * 0.7, 0.1), sheet, bevel=0)
                box((x0 + 59.5 * s + 7.0, y0, 0.6), (2.6, 2.6, 4.2), 'green', bevel=0.08)
                belt([(x0 + 59.5 * s + 8.5, y0, 0.0), (x0 + 59.5 * s + 13.5, y0, 0.0)], 1.6, 'pulp')
                for k in range(3):
                    box((x0 + 59.5 * s + 10.0 + k * 2.2, y0, 0.75), (1.5, 1.5, 1.2), sheet, bevel=0.05)
            P = sheet_path(x0, s)
            with ctx(asset=pm, flow='sheet'):
                duct([(px, y0, pz + 0.04) for (px, pz) in P[:-1]] + [(x0 + 59.5 * s - 1.4, y0, 3.2)], w - 0.2, 0.04, sheet, bend=0.6)
            if building:
                hall(x0 - 7, y0 - w / 2 - 6, x0 + ln + 14, y0 + w / 2 + 6, 13.0, unit, crane=True)
            return
        with ctx(asset=wnd):
            for s_ in (-1, 1):
                box((x0 + 59.5 * s, y0 + s_ * (w / 2 + 0.5), 0.6), (1.6, 0.6, 3.8), 'blue', bevel=0.05)
            roll(x0 + 58.6 * s, y0, 3.8, 0.5, w + 0.3, spin=True, name=f'{tag}.reeldrum', rate=1.5)
            with ctx(spin='z:-0.8', origin=(x0 + 59.8 * s, y0, 3.0), name=f'{tag}.jumbo'):
                lathe((x0 + 59.8 * s, y0 - w / 2, 3.0), [(0.3, 0), (1.3, 0), (1.3, w), (0.3, w)], sheet, ax=(0, 1, 0), seg=28, cap0=True, cap1=True)
                box((x0 + 59.8 * s, y0, 4.27), (0.1, w * 0.98, 0.05), 'steel', bevel=0)
            # winder
            box((x0 + 67 * s, y0, 0.6), (3.6, w + 1.4, 1.8), 'green', bevel=0.08)
            for k in range(3):
                lathe((x0 + 67 * s - 0.9, y0 - w / 2 + k * w / 3 + 0.1, 3.2), [(0.2, 0), (0.85, 0), (0.85, w / 3 - 0.2), (0.2, w / 3 - 0.2)], sheet, ax=(0, 1, 0), seg=20, cap0=True, cap1=True)
            for k in range(3):                                      # finished reels
                lathe((x0 + 72 * s + k * 2.0, y0 + w / 2 + 2.0, 0.6), [(0.2, 0), (0.85, 0), (0.85, 1.4), (0.2, 1.4)], sheet, seg=20, cap1=True)
        # the sheet, moving (flow stripes along the machine)
        P = sheet_path(x0, s)
        with ctx(asset=pm, flow='sheet'):
            duct([(px, y0, pz + 0.04) for (px, pz) in P], w - 0.2, 0.04, sheet, bend=0.6)
            duct([(x0 + 60 * s, y0, 3.9), (x0 + 66 * s, y0, 3.4)], w - 0.2, 0.04, sheet, bend=0)
        if building:
            hall(x0 - 7, y0 - w / 2 - 6, x0 + ln + 14, y0 + w / 2 + 6, 13.0, unit, crane=True)


def digester(at, h, r, asset, unit, heat='dig'):
    """Continuous digester (cover halves, chips and liquor inside), chip bin and steaming vessel, flash tanks."""
    x, y = at
    with ctx(unit=unit, asset=asset):
        box((x, y, 0), (r * 2.6, r * 2.6, 0.6), 'concrete', bevel=0.04)
        prof = [(0.4, 0.6), (r * 0.9, 2.2), (r, 3.6), (r, h * 0.55), (r * 0.85, h * 0.6), (r * 0.85, h), (0.4, h + 1.4)]
        quarters((x, y, 0), prof, 'clad', seg=32, dirs=[(0, -1, 0), (0, 1, 0)], lining=([(r - 0.12, 3.6), (r - 0.12, h * 0.55)], 'steel', heat), heat=heat)
        for z in (8.0, 16.0, 24.0):
            if z < h:
                rr = r if z < h * 0.55 else r * 0.85
                lathe((x, y, z), [(rr + 0.02, 0), (rr + 1.0, 0), (rr + 1.0, 0.12), (rr + 0.02, 0.12)], 'grating', seg=28)
                lathe((x, y, z + 0.12), [(rr + 1.0, 0), (rr + 1.0, 1.0)], 'yellow', seg=28)
        with ctx(cut='inner', heat=heat):
            lathe((x, y, 0), [(0.0, 1.2), (r * 0.85, 2.4), (r - 0.2, 3.8), (r - 0.2, h * 0.5), (0.0, h * 0.5 + 0.4)], 'liquor', seg=20)
            lathe((x, y, 0), [(0.0, h * 0.5 + 0.4), (r * 0.8, h * 0.62), (r * 0.8, h * 0.9), (0.0, h * 0.95)], 'pulp', seg=20)
        # chip bin and steaming vessel on a frame
        structure(x + 3.5, y - 2, x + 7.5, y + 2, 10.0, floors=(), bay=4.0, brace=True, grate=False)
        tank(x + 5.5, y, 1.7, 6.0, mat='clad', roof='cone', legs=10.0, cone=2.0, stair=False)
        pipe([(x + 5.5, y, 18.5), (x + 5.5, y, h + 2.4), (x, y, h + 2.4), (x, y, h + 1.4)], 0.35, 'steel', seg=12, bend=0.8, flow='chips')
        for (dx, dy, rr) in ((-5.0, 2.0, 1.1), (-7.8, 2.0, 0.9)):
            vessel(x + dx, y + dy, 0.6, rr, 3.2, mat='ftank')
        cyl((x - 1.6, y - r, 1.8), (x - 1.6, y - r - 2.5, 1.8), 0.35, 'steel', seg=12)


def bleach_line(at, n, asset, unit, heat='bl'):
    """Bleach towers, each followed by a drum washer with its hood, vat and drive."""
    x0, y0 = at
    with ctx(unit=unit, asset=asset):
        for k in range(n):
            x = x0 + k * 6.0
            tank(x, y0, 2.0, 16.0, mat='ftank' if k % 2 else 'casing', roof='cone', cut=[(0, -1, 0), (0, 1, 0)], heat=heat,
                 fill=('pulp', 13.0), seg=32, stair=k == 0)
            # drum washer on a stand
            box((x, y0 + 4.2, 0), (4.0, 3.0, 1.8), 'struct', bevel=0.04)
            box((x, y0 + 4.2, 1.8), (4.2, 3.0, 1.0), 'teal', bevel=0.08)
            with ctx(spin='z:0.6', origin=(x, y0 + 4.2, 3.1), name=f'{asset}.washer{k}'):
                lathe((x - 1.7, y0 + 4.2, 3.1), [(0.2, 0), (1.2, 0), (1.2, 3.4), (0.2, 3.4)], 'steel', ax=(1, 0, 0), seg=24, cap0=True, cap1=True)
                box((x, y0 + 4.2, 4.27), (3.3, 0.12, 0.05), 'pulp', bevel=0)
            box((x, y0 + 4.2, 4.0), (3.8, 2.8, 0.6), 'clad', bevel=0.1)        # hood
            motor((x + 2.0, y0 + 4.2, 3.1), (1, 0, 0), 1.0, 0.35, 'blue')
            pump((x - 1.0, y0 - 3.2, 0.1), 0.0, 0.7, 'blue')
            if k < n - 1:
                pipe([(x + 1.0, y0 + 4.2, 2.6), (x + 4.0, y0 + 2.6, 2.6), (x + 6.0, y0 + 2.2, 15.0), (x + 6.0, y0, 16.4)], 0.22, 'clad', seg=10, bend=0.8, flow='pulp')


def evap_train(at, n, asset, unit, heat='ev'):
    """Falling-film evaporator effects in a row, vapour header on top, liquor tanks."""
    x0, y0 = at
    with ctx(unit=unit, asset=asset):
        box((x0 + (n - 1) * 1.6, y0, 0), (n * 3.2 + 2, 4.2, 0.5), 'concrete', bevel=0.04)
        for k in range(n):
            x = x0 + k * 3.2
            with ctx(heat=f'{heat}{min(k, 5)}'):
                lathe((x, y0, 0.5), [(0.3, 0), (1.1, 1.0), (1.1, 12.0), (1.4, 12.6), (1.4, 14.6), (0.3, 15.2)], 'clad', seg=24, cap0=True, cap1=True)
                lathe((x, y0, 12.6), [(1.42, 0), (1.6, 0), (1.6, 0.2), (1.42, 0.2)], 'struct', seg=24)
                cyl((x, y0, 15.7), (x + 1.6, y0, 15.7), 0.3, 'clad', seg=10)
        pipe([(x0, y0, 16.0), (x0 + (n - 1) * 3.2 + 1.6, y0, 16.0)], 0.45, 'clad', seg=12, flow='steam')
        structure(x0 - 1.6, y0 + 1.6, x0 + (n - 1) * 3.2 + 1.6, y0 + 4.4, 14.0, floors=(5.0, 10.0), bay=4.0, brace=False)
        for k in range(2):
            pump((x0 + k * 4.0, y0 - 3.2, 0.1), 0.0, 0.7, 'blue')


def clarifier(at, r, asset, unit, water='water', name=None, rate=0.12):
    x, y = at
    with ctx(unit=unit, asset=asset):
        lathe((x, y, 0), [(r, 0), (r, 1.8), (r + 0.35, 1.8), (r + 0.35, 0)], 'concrete', seg=48)
        lathe((x, y, 1.45), [(r, 0), (0, 0)], water, seg=48)
        lathe((x, y, 1.6), [(r - 0.4, 0), (r - 0.4, 0.25)], 'concrete2', seg=48)      # weir trough
        cyl((x, y, 0), (x, y, 2.8), 0.9, 'concrete2', seg=16)
        with ctx(spin='y:%.2f' % rate, origin=(x, y, 2.4), name=name or f'{asset}.rake{at[0]}'):
            box((x + r / 2, y, 2.2), (r + 0.4, 1.2, 0.5), 'yellow', bevel=0.04)
            for k in range(3):
                beam((x + 1 + k * (r - 1.2) / 2, y - 0.6, 2.7), (x + 1 + k * (r - 1.2) / 2, y + 0.6, 2.7), 0.08, 'yellow')
            box((x + r - 0.3, y, 2.0), (0.8, 1.0, 1.2), 'blue', bevel=0.04)
            cyl((x, y, 2.8), (x, y, 3.4), 0.5, 'blue', seg=12)


def chip_pile(at, ln, wd, h, asset, unit):
    x, y = at
    with ctx(unit=unit, asset=asset):
        # elongated pile: a lathe stretched along x by placing two half-cones and a prism between them
        prof = [(wd / 2, 0), (wd * 0.3, h * 0.6), (0.4, h)]
        lathe((x - ln / 2 + wd / 2, y, 0), prof, 'chips', seg=24, a0=math.pi / 2, a1=3 * math.pi / 2)
        lathe((x + ln / 2 - wd / 2, y, 0), prof, 'chips', seg=24, a0=-math.pi / 2, a1=math.pi / 2)
        L = ln - wd
        for i in range(len(prof) - 1):
            (r0, z0), (r1, z1) = prof[i], prof[i + 1]
            for s_ in (-1, 1):
                pts = [V((x - L / 2, y + s_ * r0, z0)), V((x + L / 2, y + s_ * r0, z0)), V((x + L / 2, y + s_ * r1, z1)), V((x - L / 2, y + s_ * r1, z1))]
                emit((pts, [(0, 1, 2, 3) if s_ < 0 else (3, 2, 1, 0)], None), 'chips')
        emit(([V((x - L / 2, y - 0.4, h)), V((x + L / 2, y - 0.4, h)), V((x + L / 2, y + 0.4, h)), V((x - L / 2, y + 0.4, h))], [(0, 1, 2, 3)], None), 'chips')
