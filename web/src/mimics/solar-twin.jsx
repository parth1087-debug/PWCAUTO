/* Solar: one 3D twin per plant (Bhadla, Pavagada, Kurnool), each a real model made in Blender
   (web/scripts/blender/solar.py) and drawn with three.js (twin-gltf.jsx). Each shows the whole plant: the two module
   blocks (single-axis trackers or fixed tilt), the inverter stations with their inverters and IDTs, the tracker row
   controller, the weather and soiling stations and the 33/220 kV pooling substation, with export flowing to the grid.
   Cutaway opens the central inverters (IGBT stacks) and the pooling transformer (core and windings). */
import { gltfBoards } from './twin-gltf.jsx';

const BW = 44, GAP = 10, Y0 = -18;
const bx = i => -40 + i * (BW + GAP);
const sh = id => id.replace(/^[A-Z]+-/, '');
const invTiles = id => [[id, 'ac_power', sh(id) + ' AC power'], [id, 'efficiency', sh(id) + ' efficiency'], [id, 'igbt_temp', sh(id) + ' IGBT temp']];
const flowCol = { power: '#f2c14e' };

function solarBoard(P) {
  const nb = P.blocks.length; const sx = bx(nb) + 6;
  P.blocks.forEach((b, i) => { b.i = i; });
  /* station layout as in solar.py: inverters along x, then the IDT */
  const station = b => { const n = b.invs.length; const step = b.string ? 5.0 : 3.6; const L = n * step + 9; const x0 = bx(b.i) + BW / 2 - L / 2; return { x0, xt: x0 + n * step + 3.2, step }; };
  const heat = {
    pv: V => V.r(P.wms, 'module_temp', 38), igbt: (V, a) => V.r(a, 'igbt_temp', 54), idt: (V, a) => V.r(a, 'oil_temp', 52),
    ptr: V => V.r(P.ptr, 'oil_temp', 56), ptr_w: V => V.r(P.ptr, 'winding_temp', 64),
  };
  const labels = [];
  P.blocks.forEach(b => {
    const s = station(b); const y = Y0 - 5.5;
    labels.push([[bx(b.i) + BW / 2, 0, 3.4], b.label, b.invs[0]]);
    b.invs.forEach((id, k) => labels.push([[s.x0 + 2.0 + k * s.step, y, 3.6], sh(id), id, 1]));
    if (b.idt) labels.push([[s.xt, y, 4.4], 'IDT', b.idt, 1]);
    if (b.trk) labels.push([[bx(b.i) + BW - 3, Y0 + 37.6, 2.6], 'Tracker controller', b.trk, 1]);
  });
  labels.push([[sx + 10, -1.5, 9], 'Power transformer', P.ptr], [[sx + 19, -1.5, 7], '220 kV bay', P.ptr, 1], [[sx + 4.5, 6, 5.4], '33 kV switch room', P.ptr, 1],
    [[sx + 40, -1.5, 22], '220 kV line', P.ptr, 1], [[bx(0) - 8, 6, 11], 'Weather station', P.wms], [[bx(0) - 8, -4, 2.6], 'Soiling station', P.sms, 1]);

  const views = { all: { label: 'Whole plant', distK: 0.78 } }; const tags = {}; const calls = { all: P.callsAll }; const info = { all: P.info };
  P.blocks.forEach(b => {
    const ids = [...b.invs, b.idt, b.trk].filter(Boolean); views[b.key] = { label: b.label, assets: ids, distK: 0.7 }; tags[b.key] = b.tag;
    calls[b.key] = [...b.invs.slice(0, 3).map(id => [id, 'ac_power', sh(id) + ' AC power']), b.idt && [b.idt, 'oil_temp', 'IDT oil'], b.trk ? [b.trk, 'tracking_error', 'Tracking error'] : [b.invs[0], 'igbt_temp', 'IGBT temp']].filter(Boolean);
    info[b.key] = [b.tag, b.desc, [...b.invs.slice(0, 2).flatMap(id => invTiles(id).slice(0, 2)), b.idt && [b.idt, 'load', 'IDT load'], b.trk ? [b.trk, 'angle', 'Tracker angle'] : b.idt && [b.idt, 'oil_temp', 'IDT oil'], b.trk && [b.trk, 'tracking_error', 'Tracking error']].filter(Boolean)];
  });
  views.pss = { label: 'Substation', assets: [P.ptr], distK: 1.1, yaw: -0.8, pitch: 0.42 }; tags.pss = P.pssTag;
  calls.pss = [[P.ptr, 'export_mw', 'Export'], [P.ptr, 'oil_temp', 'Oil temp'], [P.ptr, 'winding_temp', 'Winding temp'], [P.ptr, 'pf', 'Power factor']];
  info.pss = [P.pssTag, 'Each block feeds a 33 kV line to the pooling substation; the power transformer steps up to 220 kV for the grid line. Cutaway shows its core and windings.', [[P.ptr, 'export_mw', 'Export'], [P.ptr, 'pf', 'Power factor'], [P.ptr, 'oil_temp', 'Oil temp'], [P.ptr, 'winding_temp', 'Winding temp']]];
  views.wms = { label: 'Weather', assets: [P.wms, P.sms], distK: 2.2, pitch: 0.35 }; tags.wms = 'Weather and soiling stations';
  calls.wms = [[P.wms, 'ghi', 'GHI'], [P.wms, 'poa', 'Plane of array'], [P.wms, 'module_temp', 'Module temp'], [P.sms, 'soiling_ratio', 'Soiling ratio']];
  info.wms = ['Weather and soiling stations', 'Class A pyranometers measure the irradiance used for PR; the soiling station compares a cleaned and an uncleaned reference panel.', [[P.wms, 'ghi', 'GHI'], [P.wms, 'poa', 'Plane of array'], [P.wms, 'module_temp', 'Module temp'], [P.wms, 'wind_speed', 'Wind speed'], [P.sms, 'soiling_ratio', 'Soiling ratio'], [P.sms, 'pyr_deviation', 'Pyranometer deviation']]];
  return {
    model: `models/solar-${P.slug}.glb`,
    title: `3D twin · ${P.name} · whole plant · live`,
    note: '3D model from the plant layout (Blender; a representative part of each block is drawn); values from the SCADA, inverters, WMS and substation meters. Cutaway opens the central inverters and the pooling transformer; Thermal colours the modules by back-sheet temperature, the inverters by IGBT temperature and the transformers by oil temperature.',
    views, labels, heat, flowCol, tags, calls, info, yaw: -0.5, pitch: 0.55, tmax: 120,
    flows: [['33 kV and 220 kV export', 'power']],
    watch: { all: 'A block with lower AC power than its neighbours at the same irradiance points to soiling, string faults or an inverter derate. IGBT temperature above 85 °C makes the inverter derate. Thermal mode colours the inverters and transformers by temperature.' },
  };
}

const bhadla = solarBoard({
  slug: 'bhadla', name: 'Bhadla Solar Park 300 MWp', ptr: 'BH-PTR-01', wms: 'BH-WMS-01', sms: 'BH-SMS-01', pssTag: '33/220 kV pooling substation · 315 MVA',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 150 MWp', invs: ['BH-INV-01', 'BH-INV-02', 'BH-INV-03'], idt: 'BH-IDT-03', tracker: true, desc: 'Single-axis trackers feeding three 3.3 MW central inverters and a 6.6 MVA inverter-duty transformer.' },
    { key: 'b', label: 'Block B', tag: 'Block B · 150 MWp', invs: ['BH-INV-04'], trk: 'BH-TRK-07', tracker: true, desc: 'Tracker rows under row controller TRK-07; the angle and tracking error are live.' },
  ],
  callsAll: [['BH-INV-03', 'igbt_temp', 'INV-03 IGBT temp'], ['BH-INV-03', 'efficiency', 'INV-03 efficiency'], ['BH-PTR-01', 'export_mw', 'Export'], ['BH-PTR-01', 'oil_temp', 'PTR oil temp'], ['BH-WMS-01', 'poa', 'Plane of array'], ['BH-TRK-07', 'angle', 'Tracker angle']],
  info: ['Bhadla Solar Park · 300 MWp', 'Two 150 MWp tracker blocks feed 33 kV to the pooling substation, where a 315 MVA transformer exports at 220 kV. The weather station measures the irradiance for PR.',
    [['BH-PTR-01', 'export_mw', 'Export'], ['BH-WMS-01', 'poa', 'Plane of array'], ['BH-INV-03', 'igbt_temp', 'INV-03 IGBT temp'], ['BH-INV-03', 'efficiency', 'INV-03 efficiency'], ['BH-PTR-01', 'oil_temp', 'PTR oil temp'], ['BH-TRK-07', 'angle', 'Tracker angle']]],
});
const pavagada = solarBoard({
  slug: 'pavagada', name: 'Pavagada 200 MWp', ptr: 'PV-PTR-01', wms: 'PV-WMS-01', sms: 'PV-SMS-01', pssTag: '33/220 kV pooling substation · 200 MVA',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 100 MWp fixed tilt', invs: ['PV-INV-01', 'PV-INV-02'], string: true, desc: 'Fixed-tilt rows with two string inverter groups of 20 × 225 kW.', idt: null },
    { key: 'b', label: 'Block B', tag: 'Block B · 100 MWp fixed tilt', invs: ['PV-INV-05', 'PV-INV-06'], string: true, idt: 'PV-IDT-02', desc: 'Fixed-tilt rows with two string inverter groups and a 6.6 MVA IDT. The soiling station sits next to this block.' },
  ],
  callsAll: [['PV-SMS-01', 'soiling_ratio', 'Soiling ratio'], ['PV-INV-05', 'string_current', 'B1 string current'], ['PV-PTR-01', 'export_mw', 'Export'], ['PV-WMS-01', 'poa', 'Plane of array'], ['PV-IDT-02', 'oil_temp', 'IDT oil temp']],
  info: ['Pavagada · 200 MWp', 'Two 100 MWp fixed-tilt blocks with string inverters feed the pooling substation. Soiling is the main loss here: the soiling station tracks it every day.',
    [['PV-PTR-01', 'export_mw', 'Export'], ['PV-WMS-01', 'poa', 'Plane of array'], ['PV-SMS-01', 'soiling_ratio', 'Soiling ratio'], ['PV-INV-05', 'string_current', 'B1 string current'], ['PV-INV-01', 'ac_power', 'A1 AC power'], ['PV-IDT-02', 'oil_temp', 'IDT oil temp']]],
});
const kurnool = solarBoard({
  slug: 'kurnool', name: 'Kurnool 150 MWp', ptr: 'KN-PTR-01', wms: 'KN-WMS-01', sms: 'KN-SMS-01', pssTag: '33/220 kV pooling substation · 160 MVA',
  blocks: [
    { key: 'a', label: 'Block A', tag: 'Block A · 75 MWp tracker', invs: ['KN-INV-01', 'KN-INV-02'], trk: 'KN-TRK-12', tracker: true, desc: 'Tracker rows under controllers TRK-11 and TRK-12 feeding two 2.5 MW central inverters.' },
    { key: 'b', label: 'Block B', tag: 'Block B · 75 MWp tracker', invs: ['KN-INV-03'], idt: 'KN-IDT-02', tracker: true, desc: 'Tracker rows feeding central inverter 3 and the 5 MVA IDT of ICR-02.' },
  ],
  callsAll: [['KN-TRK-12', 'tracking_error', 'TRK-12 tracking error'], ['KN-SMS-01', 'pyr_deviation', 'Pyranometer deviation'], ['KN-PTR-01', 'export_mw', 'Export'], ['KN-WMS-01', 'poa', 'Plane of array'], ['KN-INV-01', 'ac_power', 'INV-01 AC power']],
  info: ['Kurnool · 150 MWp', 'Two 75 MWp tracker blocks feed the pooling substation. Row TRK-12 is watched for tracking error; the reference cell checks the pyranometers.',
    [['KN-PTR-01', 'export_mw', 'Export'], ['KN-WMS-01', 'poa', 'Plane of array'], ['KN-TRK-12', 'tracking_error', 'TRK-12 tracking error'], ['KN-TRK-12', 'angle', 'TRK-12 angle'], ['KN-SMS-01', 'pyr_deviation', 'Pyranometer deviation'], ['KN-INV-01', 'ac_power', 'INV-01 AC power']]],
});
export default gltfBoards({ 'twin-bhadla': bhadla, 'twin-pavagada': pavagada, 'twin-kurnool': kurnool });
