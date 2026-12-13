/* Solar: one 3D twin per plant (Bhadla, Pavagada, Kurnool). Each shows the whole plant: the module blocks
   (fixed tilt or single-axis trackers following the live angle), inverter stations with their IDTs, the weather and
   soiling stations and the 33/220 kV pooling substation, with export flowing to the grid. */
import { twinBoards } from './twin3d.jsx';
import { box } from './twin-geo.js';
import { solarRows, solarRowsDyn, inverterStation, weatherMast, soilingStation, switchyard, overheadLine } from './twin-energy.js';

const BW = 44, GAP = 10, Y0 = -18, Y1 = 18;
const bx = i => -40 + i * (BW + GAP);
const sh = id => id.replace(/^[A-Z]+-/, '');
const invTiles = id => [[id, 'ac_power', sh(id) + ' AC power'], [id, 'efficiency', sh(id) + ' efficiency'], [id, 'igbt_temp', sh(id) + ' IGBT temp']];

function solarBoard(P) {
  const nb = P.blocks.length; const sx = bx(nb) + 6; const ptrAt = [sx + 9, 0];
  const groups = b => { const n = b.invs.length || 1; return b.invs.map((id, k) => ({ id, x0: bx(b.i) + k * BW / n, x1: bx(b.i) + (k + 1) * BW / n })); };
  P.blocks.forEach((b, i) => { b.i = i; });
  const build = (F, L) => {
    P.blocks.forEach(b => {
      groups(b).forEach(g => solarRows(F, L, { x0: g.x0 + 0.8, x1: g.x1 - 0.8, y0: Y0, y1: Y1, rows: b.tracker ? Math.round((g.x1 - g.x0) / 3.2) : 10, a: b.trk || g.id, u: b.key, tracker: b.tracker, tilt: P.tilt }));
      inverterStation(F, L, { at: [bx(b.i) + BW / 2, Y0 - 5, 0], invs: b.invs, idt: b.idt, u: b.key });
      if (b.trk) mkBox(F, [bx(b.i) + BW - 3, Y1 + 1.6, 0], b.trk, b.key);
      overheadLine(F, L, { pts: [[bx(b.i) + BW / 2 + 4, Y0 - 9], [bx(b.i) + BW + 2, Y0 - 9], ...(b.i === nb - 1 ? [[sx, Y0 - 9], [sx, -4]] : [])], u: b.key });
    });
    switchyard(F, L, { at: ptrAt, w: 20, d: 14, a: P.ptr, ptr: P.ptr, u: 'pss', s: 1.9 });
    overheadLine(F, L, { pts: [[sx + 20, 0], [sx + 30, 0], [sx + 42, 0]], h: 12, u: 'pss' });
    weatherMast(F, L, { at: [bx(0) - 7, 6, 0], a: P.wms, u: 'wms' });
    soilingStation(F, L, { at: [bx(0) - 7, -4, 0], a: P.sms, u: 'wms' });
  };
  const dyn = (F, L, t, V, motion) => P.blocks.filter(b => b.tracker).forEach(b => {
    const ang = b.trk ? V.r(b.trk, 'angle', 20) : (P.trkRef ? V.r(P.trkRef, 'angle', 20) : 20);
    groups(b).forEach(g => solarRowsDyn(F, L, t, V, { x0: g.x0 + 0.8, x1: g.x1 - 0.8, y0: Y0, y1: Y1, rows: Math.round((g.x1 - g.x0) / 3.2), a: b.trk || g.id, u: b.key, ang }));
  });
  const views = { all: { label: 'Whole plant', distK: 0.78 } }; const tags = {}; const calls = { all: P.callsAll }; const info = { all: P.info };
  P.blocks.forEach(b => {
    const ids = [...b.invs, b.idt, b.trk].filter(Boolean); views[b.key] = { label: b.label, assets: ids, distK: 0.7 }; tags[b.key] = b.tag;
    calls[b.key] = [...b.invs.slice(0, 3).map(id => [id, 'ac_power', id.replace(/^[A-Z]+-/, '') + ' AC power']), b.idt && [b.idt, 'oil_temp', 'IDT oil'], b.trk ? [b.trk, 'tracking_error', 'Tracking error'] : [b.invs[0], 'igbt_temp', 'IGBT temp']].filter(Boolean);
    info[b.key] = [b.tag, b.desc, [...b.invs.slice(0, 2).flatMap(id => invTiles(id).slice(0, 2)), b.idt && [b.idt, 'load', 'IDT load'], b.trk ? [b.trk, 'angle', 'Tracker angle'] : b.idt && [b.idt, 'oil_temp', 'IDT oil'], b.trk && [b.trk, 'tracking_error', 'Tracking error']].filter(Boolean)];
  });
  views.pss = { label: 'Substation', assets: [P.ptr], distK: 1.1 }; tags.pss = P.pssTag;
  calls.pss = [[P.ptr, 'export_mw', 'Export'], [P.ptr, 'oil_temp', 'Oil temp'], [P.ptr, 'winding_temp', 'Winding temp'], [P.ptr, 'pf', 'Power factor']];
  info.pss = [P.pssTag, 'Each block feeds 33 kV cables to the pooling substation; the power transformer steps up to 220 kV for the grid line.', [[P.ptr, 'export_mw', 'Export'], [P.ptr, 'pf', 'Power factor'], [P.ptr, 'oil_temp', 'Oil temp'], [P.ptr, 'winding_temp', 'Winding temp']]];
  views.wms = { label: 'Weather', assets: [P.wms, P.sms], distK: 2.2 }; tags.wms = 'Weather and soiling stations';
  calls.wms = [[P.wms, 'ghi', 'GHI'], [P.wms, 'poa', 'Plane of array'], [P.wms, 'module_temp', 'Module temp'], [P.sms, 'soiling_ratio', 'Soiling ratio']];
  info.wms = ['Weather and soiling stations', 'Class A pyranometers measure the irradiance used for PR; the soiling station compares a cleaned and an uncleaned reference panel.', [[P.wms, 'ghi', 'GHI'], [P.wms, 'poa', 'Plane of array'], [P.wms, 'module_temp', 'Module temp'], [P.wms, 'wind_speed', 'Wind speed'], [P.sms, 'soiling_ratio', 'Soiling ratio'], [P.sms, 'pyr_deviation', 'Pyranometer deviation']]];
  return { title: `3D twin · ${P.name} · whole plant · live`, note: '3D model from the plant layout; values from the SCADA, inverters, WMS and substation meters', build, dyn, yaw: -0.5, pitch: 0.62, tmax: 120,
    views, tags, calls, info, flows: [['33 kV and 220 kV export', 'power']], flowNote: P.flowNote || 'Tracker rows follow the live tracker angle', shadows: false,
    watch: { all: 'A block with lower AC power than its neighbours at the same irradiance points to soiling, string faults or an inverter derate. IGBT temperature above 85 °C makes the inverter derate. Thermal mode colours the inverters and transformers by temperature.' } };
}
/** Tracker row controller box at the end of a row. */
const mkBox = (F, c, a, u) => box(F, { c, s: [0.9, 0.6, 1.3], col: [196, 200, 206], a, u });

const bhadla = solarBoard({
  name: 'Bhadla Solar Park 300 MWp', ptr: 'BH-PTR-01', wms: 'BH-WMS-01', sms: 'BH-SMS-01', pssTag: '33/220 kV pooling substation · 315 MVA',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 150 MWp', invs: ['BH-INV-01', 'BH-INV-02', 'BH-INV-03'], idt: 'BH-IDT-03', tracker: true, desc: 'Single-axis trackers feeding three 3.3 MW central inverters and a 6.6 MVA inverter-duty transformer.' },
    { key: 'b', label: 'Block B', tag: 'Block B · 150 MWp', invs: ['BH-INV-04'], trk: 'BH-TRK-07', tracker: true, desc: 'Tracker rows under row controller TRK-07; the angle and tracking error are live.' },
  ], trkRef: 'BH-TRK-07',
  callsAll: [['BH-INV-03', 'igbt_temp', 'INV-03 IGBT temp'], ['BH-INV-03', 'efficiency', 'INV-03 efficiency'], ['BH-PTR-01', 'export_mw', 'Export'], ['BH-PTR-01', 'oil_temp', 'PTR oil temp'], ['BH-WMS-01', 'poa', 'Plane of array'], ['BH-TRK-07', 'angle', 'Tracker angle']],
  info: ['Bhadla Solar Park · 300 MWp', 'Two 150 MWp tracker blocks feed 33 kV to the pooling substation, where a 315 MVA transformer exports at 220 kV. The weather station measures the irradiance for PR.',
    [['BH-PTR-01', 'export_mw', 'Export'], ['BH-WMS-01', 'poa', 'Plane of array'], ['BH-INV-03', 'igbt_temp', 'INV-03 IGBT temp'], ['BH-INV-03', 'efficiency', 'INV-03 efficiency'], ['BH-PTR-01', 'oil_temp', 'PTR oil temp'], ['BH-TRK-07', 'angle', 'Tracker angle']]],
});
const pavagada = solarBoard({
  name: 'Pavagada 200 MWp', ptr: 'PV-PTR-01', wms: 'PV-WMS-01', sms: 'PV-SMS-01', pssTag: '33/220 kV pooling substation · 200 MVA', tilt: 0.3, flowNote: 'Fixed-tilt rows face south',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 100 MWp fixed tilt', invs: ['PV-INV-01', 'PV-INV-02'], desc: 'Fixed-tilt rows with two string inverter groups of 20 × 225 kW.', idt: null },
    { key: 'b', label: 'Block B', tag: 'Block B · 100 MWp fixed tilt', invs: ['PV-INV-05', 'PV-INV-06'], idt: 'PV-IDT-02', desc: 'Fixed-tilt rows with two string inverter groups and a 6.6 MVA IDT. The soiling station sits next to this block.' },
  ],
  callsAll: [['PV-SMS-01', 'soiling_ratio', 'Soiling ratio'], ['PV-INV-05', 'string_current', 'B1 string current'], ['PV-PTR-01', 'export_mw', 'Export'], ['PV-WMS-01', 'poa', 'Plane of array'], ['PV-IDT-02', 'oil_temp', 'IDT oil temp']],
  info: ['Pavagada · 200 MWp', 'Two 100 MWp fixed-tilt blocks with string inverters feed the pooling substation. Soiling is the main loss here: the soiling station tracks it every day.',
    [['PV-PTR-01', 'export_mw', 'Export'], ['PV-WMS-01', 'poa', 'Plane of array'], ['PV-SMS-01', 'soiling_ratio', 'Soiling ratio'], ['PV-INV-05', 'string_current', 'B1 string current'], ['PV-INV-01', 'ac_power', 'A1 AC power'], ['PV-IDT-02', 'oil_temp', 'IDT oil temp']]],
});
const kurnool = solarBoard({
  name: 'Kurnool 150 MWp', ptr: 'KN-PTR-01', wms: 'KN-WMS-01', sms: 'KN-SMS-01', pssTag: '33/220 kV pooling substation · 160 MVA',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 75 MWp tracker', invs: ['KN-INV-01', 'KN-INV-02'], trk: 'KN-TRK-12', tracker: true, desc: 'Tracker rows under controllers TRK-11 and TRK-12 feeding two 2.5 MW central inverters.' },
    { key: 'b', label: 'Block B', tag: 'Block B · 75 MWp tracker', invs: ['KN-INV-03'], idt: 'KN-IDT-02', tracker: true, desc: 'Tracker rows feeding central inverter 3 and the 5 MVA IDT of ICR-02.' },
  ], trkRef: 'KN-TRK-11',
  callsAll: [['KN-TRK-12', 'tracking_error', 'TRK-12 tracking error'], ['KN-SMS-01', 'pyr_deviation', 'Pyranometer deviation'], ['KN-PTR-01', 'export_mw', 'Export'], ['KN-WMS-01', 'poa', 'Plane of array'], ['KN-INV-01', 'ac_power', 'INV-01 AC power']],
  info: ['Kurnool · 150 MWp', 'Two 75 MWp tracker blocks feed the pooling substation. Row TRK-12 is watched for tracking error; the reference cell checks the pyranometers.',
    [['KN-PTR-01', 'export_mw', 'Export'], ['KN-WMS-01', 'poa', 'Plane of array'], ['KN-TRK-12', 'tracking_error', 'TRK-12 tracking error'], ['KN-TRK-12', 'angle', 'TRK-12 angle'], ['KN-SMS-01', 'pyr_deviation', 'Pyranometer deviation'], ['KN-INV-01', 'ac_power', 'INV-01 AC power']]],
});
export default twinBoards({ 'twin-bhadla': bhadla, 'twin-pavagada': pavagada, 'twin-kurnool': kurnool });
