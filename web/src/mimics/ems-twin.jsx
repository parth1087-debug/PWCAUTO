/* EMS: four utility twins. Chiller circuit (chillers, primary and secondary pumps, AHUs, cooling towers),
   compressor circuit (compressors, dryer, receiver, header with leak points), HT substation and LT PCC,
   and the two power transformers in detail (cutaway shows core and windings coloured by winding temperature). */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, place } from './twin-geo.js';
import { shed, chiller, pump, coolingTower, coolingTowerDyn, compressor, tank, transformer, dgSet, cabinet } from './twin-kit.js';
import { switchyard } from './twin-energy.js';

const pipe = (L, pts, r, col, flow, a, u) => mkLine(L)(pts, r * 2, col, { flow, a, u });
const ahu = (F, L, { at, a, u }) => { box(F, { c: at, s: [6, 2.6, 2.6], col: [200, 204, 208], a, u }); box(F, { c: [at[0] - 2.2, at[1] - 1.31, at[2] + 0.4], s: [1.2, 0.02, 1.8], col: C.dark, a, u }); cyl(F, [at[0] + 3, at[1], at[2] + 1.3], [at[0] + 4.2, at[1], at[2] + 1.3], 0.9, { col: [170, 176, 184], a, u }, 12); };

/* ---------------- chiller circuit ---------------- */
const CH = [['CH-01', -6, 1], ['CH-02', 0, 1.2], ['CH-03', 6, 1]];
function sceneChw(F, L) {
  shed(F, L, { x0: -4, y0: -10, x1: 24, y1: 10, h: 8, ridge: 1, bay: 7, u: 'plant' });
  CH.forEach(([id, y, s]) => chiller(F, L, { at: [0, y, 0], a: id, u: 'plant', s }));
  pump(F, L, { at: [10, -3, 0], a: 'PCHP-01', u: 'plant', s: 1.4 }); pump(F, L, { at: [10, 3, 0], a: 'PCHP-02', u: 'plant', s: 1.4 });
  pump(F, L, { at: [16, 0, 0], a: 'VFD-03', u: 'plant', s: 1.6, col: C.teal }); cabinet(F, { at: [16, -3.2, 0], s: [1.2, 0.6, 2], a: 'VFD-03', u: 'plant' });
  /* chilled water headers to AHUs, condenser water to towers */
  pipe(L, [[-0.6, -6, 0.75], [-1.6, -6, 0.75], [-1.6, -6, 5.6], [8, -6, 5.6], [8, 8, 5.6]], 0.22, [80, 170, 210], 'chw');
  pipe(L, [[8, 8, 5.6], [22, 8, 5.6], [36, 8, 5.6], [36, 8, 3]], 0.22, [80, 170, 210], 'chw', 'VFD-02');
  pipe(L, [[22, 8, 5.6], [22, -8, 5.6], [36, -8, 5.6], [36, -8, 3]], 0.22, [80, 170, 210], 'chw', 'VFD-01');
  pipe(L, [[33, -8, 1.3], [26, -8, 4.6], [-2.4, -8, 4.6], [-2.4, 0, 4.6], [-0.6, 0, 0.75]], 0.2, [120, 190, 220], 'chw');
  pipe(L, [[5.6, 0.6, 0.8], [6.5, 0.6, 0.8], [6.5, 0.6, 6.6], [6.5, 26, 6.6], [4, 26, 6]], 0.26, C.water, 'water', 'CT-01');
  pipe(L, [[16, 26, 6.6], [6.5, 26, 6.6]], 0.26, C.water, 'water', 'CT-02');
  pipe(L, [[2, 21, 0.6], [2, 12, 0.6], [-3, 12, 0.6], [-3, 6.6, 0.8], [-0.6, 6.6, 0.8]], 0.26, C.water, 'water');
  coolingTower(F, L, { at: [0, 24, 0], cells: 2, a: 'CT-01', u: 'towers' }); coolingTower(F, L, { at: [11, 24, 0], cells: 2, a: 'CT-02', u: 'towers' });
  cabinet(F, { at: [-4.5, 21, 0], s: [1.2, 0.6, 2], a: 'VFD-04', u: 'towers' }); cabinet(F, { at: [21, 21, 0], s: [1.2, 0.6, 2], a: 'VFD-05', u: 'towers' });
  ahu(F, L, { at: [36, -8, 0], a: 'VFD-01', u: 'ahu' }); ahu(F, L, { at: [36, 8, 0], a: 'VFD-02', u: 'ahu' });
}
const dynChw = (F, L, t, V, motion) => { coolingTowerDyn(F, L, motion ? t : 0, { at: [0, 24, 0], cells: 2, a: 'CT-01', u: 'towers', rpm: 3 * V.r('CT-01', 'fan_speed', 70) / 100 }); coolingTowerDyn(F, L, motion ? t : 0, { at: [11, 24, 0], cells: 2, a: 'CT-02', u: 'towers', rpm: 3 * V.r('CT-02', 'fan_speed', 70) / 100 }); };
const chw = {
  title: '3D twin · chiller circuit · chillers, pumps, AHUs and cooling towers · live', note: '3D model from the utility layout; values from the chiller controllers, BMS and EMS meters',
  build: sceneChw, dyn: dynChw, yaw: -0.6, pitch: 0.55, tmax: 60,
  views: { all: { label: 'Overview', distK: 1.0 }, plant: { label: 'Chiller plant', assets: ['CH-01', 'CH-02', 'CH-03', 'PCHP-01', 'PCHP-02', 'VFD-03'] }, towers: { label: 'Cooling towers', assets: ['CT-01', 'CT-02', 'VFD-04', 'VFD-05'] }, ahu: { label: 'AHUs', assets: ['VFD-01', 'VFD-02'] } },
  tags: { plant: 'Chiller plant · 1,400 TR', towers: 'Cooling towers', ahu: 'AHUs' },
  calls: { all: [['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-02', 'cond_approach', 'CH-02 condenser approach'], ['CH-01', 'chws', 'Chilled water supply'], ['CT-01', 'approach', 'CT-01 approach'], ['VFD-01', 'freq', 'AHU-1 fan']],
    plant: [['CH-01', 'kw_tr', 'CH-01 kW/TR'], ['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-02', 'cond_approach', 'CH-02 approach'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['PCHP-01', 'flow', 'Primary flow'], ['VFD-03', 'freq', 'Secondary pump']],
    towers: [['CT-01', 'approach', 'CT-01 approach'], ['CT-01', 'cw_out', 'CT-01 cold water'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-02', 'fan_speed', 'CT-02 fan speed']],
    ahu: [['VFD-01', 'freq', 'AHU-1 fan'], ['VFD-01', 'kw', 'AHU-1 kW'], ['VFD-02', 'freq', 'AHU-2 fan'], ['VFD-02', 'kw', 'AHU-2 kW']] },
  info: { all: ['Chiller circuit', 'Three water-cooled chillers (400, 600 and 400 TR standby) on primary pumps, a VFD secondary pump to the AHUs and two cooling towers on the condenser water. Fans turn at the live speed.',
    [['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-01', 'kw_tr', 'CH-01 kW/TR'], ['CH-01', 'chws', 'Chilled water supply'], ['CH-02', 'cond_approach', 'CH-02 condenser approach'], ['CT-01', 'approach', 'CT-01 approach'], ['CT-02', 'approach', 'CT-02 approach']]] },
  flows: [['Chilled water', 'chw'], ['Condenser water', 'water']],
  watch: { all: 'kW/TR above 0.65 with a condenser approach above 3 °C means fouled condenser tubes or towers not cooling. A low chilled water ΔT means too much flow: the secondary pump runs faster than it needs to.' },
};

/* ---------------- compressor circuit ---------------- */
const AC = [['AC-01', 0], ['AC-02', 4], ['AC-03', 8], ['AC-04', 12]];
const LEAKS = [[34, -6, 4.2], [48, 6, 4.2], [60, -6, 4.2]];
function sceneAir(F, L) {
  shed(F, L, { x0: -3, y0: -5, x1: 26, y1: 5, h: 6, ridge: 0.8, bay: 6, u: 'house' });
  AC.forEach(([id, x]) => compressor(F, L, { at: [x, -1.5, 0], rot: Math.PI / 2, a: id, u: 'house' }));
  box(F, { c: [18, 0, 0], s: [2.4, 1.6, 2.0], col: C.steel, a: 'ADR-01', u: 'treat' }); box(F, { c: [18, 0, 2.0], s: [2.0, 1.2, 0.5], col: C.blue, a: 'ADR-01', u: 'treat' });
  tank(F, L, { at: [23, 0, 0], r: 1.4, h: 5.2, roof: 0.6, col: C.white, a: 'AR-01', u: 'treat' });
  pipe(L, [[0, 1.6, 2.6], [12, 1.6, 2.6], [16.6, 1.6, 2.6], [16.6, 0, 2.4]], 0.14, C.steel, 'air', 'AC-01');
  pipe(L, [[19.4, 0, 1.6], [21.6, 0, 1.6]], 0.14, C.steel, 'air', 'ADR-01');
  pipe(L, [[24.4, 0, 4.2], [30, 0, 4.2], [30, -6, 4.2], [66, -6, 4.2], [66, 6, 4.2], [30, 6, 4.2], [30, 0, 4.2]], 0.16, C.steel, 'air', 'AR-01');
  /* plant users: production halls (frames) with drops */
  shed(F, L, { x0: 32, y0: -10, x1: 66, y1: 10, h: 7, ridge: 1, bay: 8.5, u: 'header' });
  [36, 44, 52, 60].forEach(x => [-6, 6].forEach(y => { mkLine(L)([[x, y, 4.2], [x, y, 1.2]], 0.08, C.steel, { a: 'AR-01', u: 'header' }); box(F, { c: [x, y + (y < 0 ? 1.4 : -1.4), 0], s: [2.6, 1.6, 1.4], col: [200, 204, 208], u: 'header' }); }));
}
const marksAir = (V, t, cut, motion) => { const lk = V.r('AR-01', 'leak_pct', 15); const n = Math.round(2 + lk / 4); return LEAKS.flatMap(([x, y, z], i) => Array.from({ length: n }, (_, k) => { const f = frac((motion ? t * 0.8 : 0) + k / n + i * 0.37); return { p: [x + f * 0.8, y + (y < 0 ? -1 : 1) * f * 1.4, z + f * 0.8], kind: 'steam', r: 0.25 + f * 0.6, o: 0.75 * (1 - f) }; })); };
const air = {
  title: '3D twin · compressor circuit · compressors, dryer, receiver and header · live', note: '3D model from the compressor house layout; values from the compressor controllers and the air flow meters',
  build: sceneAir, marks: marksAir, yaw: -0.5, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview', distK: 0.95 }, house: { label: 'Compressor house', assets: ['AC-01', 'AC-02', 'AC-03', 'AC-04'] }, treat: { label: 'Dryer and receiver', assets: ['ADR-01', 'AR-01'] }, header: { label: 'Plant header', assets: ['AR-01'], tgt: [48, 0, 3], dist: 46 } },
  tags: { house: 'Compressor house · 612 kW', treat: 'Dryer and receiver', header: 'Plant header and users' },
  calls: { all: [['AR-01', 'leak_pct', 'Leak load'], ['AR-01', 'plant_sp', 'Plant specific power'], ['AC-03', 'kw', 'AC-03 VSD kW'], ['AR-01', 'header_pressure', 'Header pressure'], ['ADR-01', 'dew_point', 'Dew point']],
    house: [['AC-01', 'load_pct', 'AC-01 load'], ['AC-02', 'load_pct', 'AC-02 load'], ['AC-03', 'speed', 'AC-03 speed'], ['AC-03', 'spec_power', 'AC-03 specific power'], ['AC-04', 'kw', 'AC-04 (standby) kW']],
    treat: [['ADR-01', 'dew_point', 'Dew point'], ['ADR-01', 'dp', 'Dryer ΔP'], ['AR-01', 'recv_pressure', 'Receiver pressure'], ['AR-01', 'flow', 'Flow to plant']] },
  info: { all: ['Compressor circuit', 'Two fixed-speed 160 kW compressors on base load, a 132 kW VSD on trim and one on standby, through the refrigerated dryer and the 10 m³ receiver to the plant header. Puffs on the header grow with the measured leak load.',
    [['AR-01', 'leak_pct', 'Leak load'], ['AR-01', 'plant_sp', 'Plant specific power'], ['AR-01', 'header_pressure', 'Header pressure'], ['AR-01', 'flow', 'Flow to plant'], ['AC-03', 'kw', 'AC-03 VSD kW'], ['ADR-01', 'dew_point', 'Dew point']]] },
  flows: [['Compressed air', 'air']], flowNote: 'Leak puffs scale with the live leak load',
  watch: { all: 'Flow on a Sunday with production stopped is all leaks. Specific power above 6.5 kW per m³/min means the trim machine is fighting a fixed one or the pressure is set higher than the plant needs.' },
};

/* ---------------- substation ---------------- */
function pccRow(F, L, { x0, y, ids, u, n }) {
  for (let i = 0; i < n; i++) { const a = ids[Math.min(ids.length - 1, Math.floor(i * ids.length / n))]; box(F, { c: [x0 + i * 0.9, y, 0], s: [0.86, 1.4, 2.3], col: [196, 200, 204], a, u, cut: true }); quad(F, [[x0 + i * 0.9 - 0.25, y - 0.71, 1.4], [x0 + i * 0.9 + 0.25, y - 0.71, 1.4], [x0 + i * 0.9 + 0.25, y - 0.71, 1.9], [x0 + i * 0.9 - 0.25, y - 0.71, 1.9]], { col: C.dark, a, u }); }
}
const bars = (F, { x0, x1, y, a, u }) => ['joint_r', 'joint_y', 'joint_b'].forEach((tg, k) => box(F, { c: [(x0 + x1) / 2, y - 0.3 + k * 0.3, 2.0], s: [x1 - x0, 0.1, 0.12], col: C.copper, a, u, onlyCut: true, heat: V => V.r(a, tg, 60) }));
function sceneSub(F, L) {
  switchyard(F, L, { at: [-8, 0], w: 16, d: 14, bays: 2, a: 'GRID-01', ptr: null, u: 'ht' });
  transformer(F, L, { at: [8, -4, 0], a: 'TR-01', u: 'tr', s: 1.4 }); transformer(F, L, { at: [8, 4, 0], a: 'TR-02', u: 'tr', s: 1.4 });
  mkLine(L)([[-1, -1.6, 6.5], [4, -1.6, 6.5], [8, -4, 4.6]], 0.08, [90, 90, 96], { a: 'GRID-01', u: 'ht', flow: 'power' });
  mkLine(L)([[-1, 1.6, 6.5], [4, 1.6, 6.5], [8, 4, 4.6]], 0.08, [90, 90, 96], { a: 'GRID-01', u: 'ht', flow: 'power' });
  shed(F, L, { x0: 14, y0: -8, x1: 36, y1: 8, h: 5, ridge: 0.5, bay: 5.5, u: 'pcc' });
  pccRow(F, L, { x0: 16, y: -4, ids: ['BB-01'], u: 'pcc', n: 8 }); bars(F, { x0: 15.6, x1: 22.7, y: -4, a: 'BB-01', u: 'pcc' });
  pccRow(F, L, { x0: 23.6, y: -4, ids: ['BC-01'], u: 'pcc', n: 1 });
  pccRow(F, L, { x0: 24.5, y: -4, ids: ['BB-02'], u: 'pcc', n: 8 }); bars(F, { x0: 24.1, x1: 31.2, y: -4, a: 'BB-02', u: 'pcc' });
  pccRow(F, L, { x0: 16, y: 3, ids: ['APFC-01'], u: 'pcc', n: 4 }); pccRow(F, L, { x0: 20, y: 3, ids: ['HF-01'], u: 'pcc', n: 2 });
  pccRow(F, L, { x0: 23, y: 3, ids: ['MCC-01', 'MCC-02', 'MCC-03'], u: 'mcc', n: 9 });
  [[8, -4, 'TR-01', 19], [8, 4, 'TR-02', 28]].forEach(([x, y, a, px]) => mkLine(L)([[x + 1.2, y, 2.4], [x + 3, y, 3.6], [px, y, 3.6], [px, -4, 2.6]], 0.3, [170, 150, 110], { a, u: 'tr', flow: 'power' }));
  dgSet(F, L, { at: [26, 16, 0], a: 'DG-01', u: 'dg' }); dgSet(F, L, { at: [34, 16, 0], a: 'DG-02', u: 'dg' });
  box(F, { c: [40, -2, 0], s: [3, 4, 2.4], col: [200, 204, 208], a: 'UPS-01', u: 'pcc' });
}
const sub = {
  title: '3D twin · HT substation and LT PCC · live', note: '3D model from the electrical layout; values from the ABT meter, relays, busbar joint sensors and EMS meters. Cutaway shows the busbars coloured by joint temperature.',
  build: sceneSub, yaw: -0.55, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview', distK: 0.85 }, ht: { label: '33 kV yard', assets: ['GRID-01'] }, tr: { label: 'Transformers', assets: ['TR-01', 'TR-02'] }, pcc: { label: 'PCC', assets: ['BB-01', 'BB-02', 'BC-01', 'APFC-01', 'HF-01'] }, mcc: { label: 'MCCs', assets: ['MCC-01', 'MCC-02', 'MCC-03'] }, dg: { label: 'DG sets', assets: ['DG-01', 'DG-02'] } },
  tags: { ht: '33 kV incomer', tr: 'Transformers 2 × 3.15 MVA', pcc: 'Main LT PCC', dg: 'DG house' },
  calls: { all: [['BB-01', 'joint_y', 'BB-01 Y joint'], ['GRID-01', 'kva', 'Grid demand'], ['GRID-01', 'pf', 'Power factor'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['APFC-01', 'pf_bus', 'Bus power factor'], ['DG-01', 'kw', 'DG-01 load']],
    ht: [['GRID-01', 'kva', 'Demand'], ['GRID-01', 'pf', 'Power factor'], ['GRID-01', 'voltage', 'Voltage'], ['GRID-01', 'thd_v', 'Voltage THD']],
    tr: [['TR-01', 'load_pct', 'TR-01 load'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['TR-02', 'load_pct', 'TR-02 load'], ['TR-02', 'wind_temp', 'TR-02 winding']],
    pcc: [['BB-01', 'joint_r', 'BB-01 R joint'], ['BB-01', 'joint_y', 'BB-01 Y joint'], ['BB-02', 'joint_y', 'BB-02 Y joint'], ['BC-01', 'contact_temp', 'Bus coupler contacts'], ['APFC-01', 'kvar', 'APFC kVAr'], ['HF-01', 'comp_current', 'Filter current']],
    mcc: [['MCC-01', 'kw', 'Process MCC'], ['MCC-02', 'kw', 'Utility MCC'], ['MCC-03', 'kw', 'HVAC MCC']], dg: [['DG-01', 'kw', 'DG-01 load'], ['DG-01', 'sfc', 'DG-01 kWh/L'], ['DG-02', 'kw', 'DG-02 load'], ['DG-02', 'batt_v', 'DG-02 battery']] },
  info: { all: ['HT substation and LT PCC', 'The 33 kV grid incomer feeds two 3.15 MVA transformers. Bus ducts take the LT side to the two PCC sections joined by a bus coupler, with the APFC, the harmonic filter and the MCCs. Two 1,500 kVA DG sets back up the plant.',
    [['GRID-01', 'kva', 'Grid demand'], ['GRID-01', 'pf', 'Power factor'], ['BB-01', 'joint_y', 'BB-01 Y joint'], ['BB-01', 'joint_r', 'BB-01 R joint'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['APFC-01', 'pf_bus', 'Bus power factor']]] },
  flows: [['Power', 'power']],
  watch: { all: 'A busbar joint 15 °C hotter than the other phases at the same current is a loose or oxidised joint: it gets worse until it fails. Use Cutaway with Thermal to see the joints.' },
};

/* ---------------- transformers in detail ---------------- */
function bigTx(F, L, { at, a, u }) {
  place(F, L, { at }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [5.4, 3.6, 0.4], col: C.dark, a, u });
    box(f, { c: [0, 0, 0.4], s: [4.6, 2.6, 4.2], col: [120, 134, 120], a, u, cut: true, heat: V => V.r(a, 'oil_temp', 60) });
    [-1.5, 0, 1.5].forEach(x => { box(f, { c: [x, 0, 0.6], s: [0.5, 0.5, 3.6], col: [90, 90, 96], a, u, onlyCut: true });
      lathe(f, { o: [x, 0, 1.0], prof: [[0.45, 0], [0.62, 0], [0.62, 2.8], [0.45, 2.8]], seg: 14, col: C.copper, a, u, onlyCut: true, heat: V => V.r(a, 'wind_temp', 80) }); });
    [0.6, 4.0].forEach(z => box(f, { c: [0, 0, z], s: [3.6, 0.5, 0.5], col: [90, 90, 96], a, u, onlyCut: true }));
    for (let k = 0; k < 7; k++) [-1.75, 1.75].forEach(y => box(f, { c: [-1.8 + k * 0.6, y + (y > 0 ? 0.45 : -0.45), 0.8], s: [0.08, 0.9, 3.2], col: [110, 124, 110], a, u, heat: V => V.r(a, 'oil_temp', 60) - 8 }));
    [-1.2, 1.2].forEach(x => cyl(f, [x, -2.9, 2.2], [x, -3.1, 2.2], 0.5, { col: C.dark, a, u }, 12));
    [-1, 0, 1].forEach(x => cyl(f, [x, -0.6, 4.6], [x, -0.6, 5.8], 0.12, { col: [200, 170, 140], a, u }, 8));
    cyl(f, [-1.8, 0.9, 5.3], [1.0, 0.9, 5.3], 0.4, { col: [120, 134, 120], a, u }); mkLine(l)([[-1.4, 0.9, 4.9], [-1.4, 0.9, 4.6]], 0.1, C.dark, { a, u });
    box(f, { c: [2.6, 0, 1.0], s: [0.6, 1.4, 2.4], col: [110, 120, 110], a, u });
    box(f, { c: [0, 1.6, 4.6], s: [3.2, 0.6, 0.6], col: [170, 150, 110], a, u });
  });
}
function sceneTx(F, L) {
  box(F, { c: [0, 0, 0], s: [30, 16, 0.12], col: [176, 172, 162], u: 'yard' });
  [-6, 6].forEach(x => { box(F, { c: [x, 2.6, 0], s: [0.4, 9, 6.5], col: C.concrete, u: 'yard' }); });
  bigTx(F, L, { at: [-11, -1, 0.12], a: 'TR-01', u: 'TR-01' }); bigTx(F, L, { at: [0, -1, 0.12], a: 'TR-02', u: 'TR-02' });
  [[-11, 'TR-01'], [0, 'TR-02']].forEach(([x, a]) => { mkLine(L)([[x, 0.6, 4.9], [x, 0.6, 7], [x + 2, 8, 7], [x + 2, 8, 2.4]], 0.4, [170, 150, 110], { a, u: a, flow: 'power' }); mkLine(L)([[x, -1.6, 6], [x, -1.6, 9], [x, -9, 9]], 0.08, [90, 90, 96], { a, u: a, flow: 'power' }); });
  shed(F, L, { x0: -14, y0: 7, x1: 14, y1: 13, h: 4.5, ridge: 0.4, bay: 7, u: 'yard' });
  for (let i = 0; i < 12; i++) box(F, { c: [-12 + i * 1.0, 9.5, 0], s: [0.95, 1.4, 2.3], col: [196, 200, 204], u: 'yard' });
  box(F, { c: [8, -1, 0.12], s: [1.4, 1.0, 2.1], col: [196, 200, 204], a: 'HF-01', u: 'TR-02' }); mkLine(L)([[8, -0.4, 2.1], [8, 2, 3.4], [2, 2, 3.4]], 0.12, [170, 150, 110], { a: 'HF-01', u: 'TR-02' });
}
const tx = {
  title: '3D twin · power transformers TR-01 and TR-02 · live', note: 'Cutaway shows the core and windings; Thermal colours the oil, radiators and windings by the live oil and winding temperatures',
  build: sceneTx, yaw: -0.5, pitch: 0.42, tmax: 150,
  views: { all: { label: 'Both transformers', distK: 0.85 }, 'TR-01': { label: 'TR-01', assets: ['TR-01'] }, 'TR-02': { label: 'TR-02', assets: ['TR-02', 'HF-01'] } },
  tags: { 'TR-01': 'TR-01 · 3.15 MVA', 'TR-02': 'TR-02 · 3.15 MVA' },
  calls: { all: [['TR-02', 'wind_temp', 'TR-02 winding'], ['TR-02', 'thd_i', 'TR-02 current THD'], ['TR-02', 'oil_temp', 'TR-02 oil'], ['TR-01', 'load_pct', 'TR-01 load'], ['HF-01', 'comp_current', 'Harmonic filter']],
    'TR-01': [['TR-01', 'load_pct', 'Load'], ['TR-01', 'oil_temp', 'Oil'], ['TR-01', 'wind_temp', 'Winding'], ['TR-01', 'tap', 'Tap'], ['TR-01', 'thd_i', 'Current THD']],
    'TR-02': [['TR-02', 'load_pct', 'Load'], ['TR-02', 'oil_temp', 'Oil'], ['TR-02', 'wind_temp', 'Winding'], ['TR-02', 'thd_i', 'Current THD'], ['HF-01', 'comp_current', 'Filter current'], ['HF-01', 'thd_i_out', 'THD after filter']] },
  info: { all: ['Power transformers · 2 × 3.15 MVA, 33/0.433 kV', 'ONAN transformers with radiators and cooling fans, on-load tap changers and LT bus ducts to the PCC. The active harmonic filter on BB-02 takes harmonic current off TR-02.',
    [['TR-01', 'load_pct', 'TR-01 load'], ['TR-02', 'load_pct', 'TR-02 load'], ['TR-01', 'wind_temp', 'TR-01 winding'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['TR-02', 'thd_i', 'TR-02 current THD'], ['HF-01', 'comp_current', 'Harmonic filter']]] },
  flows: [['Power', 'power']],
  watch: { all: 'Harmonic current heats the windings more than the load shows: a winding 15 °C above its twin at the same load, with current THD above 10 %, means the filter is not keeping up. Each 6 °C above rated halves insulation life.' },
};

export default twinBoards({ 'twin-chillers': chw, 'twin-compressors': air, 'twin-substation': sub, 'twin-transformers': tx });
