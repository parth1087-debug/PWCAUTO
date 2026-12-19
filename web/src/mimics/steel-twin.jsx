/* Steel (Konark Steel): the integrated works as one 3D twin, a real model made in Blender (web/scripts/blender/steel.py)
   and drawn with three.js (twin-gltf.jsx). One site, laid out as the iron and steel flow:
     north   coke oven battery, quench tower and by-product plant
     middle  raw material yard, pellet plant (balling disc, travelling grate, process fans), coal-based DRI kiln with the
             rotary cooler and waste heat boiler, the mini blast furnace with three stoves, gas cleaning and cast house
     south   EAF melt shop (EAF, LF, ladles, scrap yard, fume extraction), induction furnace bay, the casting bay with the
             4-strand billet caster, the bar mill (walking beam furnace, 18 stands, QTB, cooling bed, bundling), utilities
   Boards (same ids as before):
     iron-twin-3d        the whole works, ironmaking to the bar mill
     twin-pellet-dri     pellet plant and DRI kiln
     twin-coke-oven      coke oven battery and by-product plant
     twin-blast-furnace  blast furnace, stoves, top gas, cast house
     twin-eaf            EAF melt shop, induction furnace and the billet caster
   Cutaway is on by default: it opens the hall walls and roofs, the kiln (lining and charge bed), the induration hoods,
   the oven chambers, the BF (burden layers, cohesive zone, raceways, hearth), the stove checkers, the EAF (bath and
   scrap), ladles, the IF coils, the caster spray chambers, the reheating furnace (billets on the walking beams) and the
   finishing stand gearboxes. */
import React from 'react';
import { gltfBoards } from './twin-gltf.jsx';
import { T, MUT, BAD, WARN, WARN_T, MONO, NUM, LINE, BRAND, Panel, HBar, nf } from './cables-ui.jsx';
import { iron, rgb } from './twin-geo.js';

const TMAX = 1600;
const CK = [-8, 98];                                   // coke battery block origin on the site
const ck = (x, y, z) => [x + CK[0], y + CK[1], z];
const BF = [26, -6], EAF = [-24, -22], LADLE = [-18.5, -27.5], LFC = [-10.5, -27.5], BUCKET = [-31, -13];
const KF = [-6, 28, 9.6], KD = [-56, 28, 7.6];
const kAt = s => KF.map((v, i) => v + (KD[i] - v) * s);
const GX0 = -24, GY = 56;
const ZONES = [['UDD', 4, 'IND-01', 'udd', 'udd_temp'], ['DDD', 5, 'IND-01', 'ddd', 'ddd_temp'], ['PH', 6, 'IND-01', 'ph', 'ph_temp'], ['Firing', 9, 'IND-02', 'fire', 'firing_temp'],
  ['AF', 5, 'IND-02', 'af', 'af_temp'], ['C1', 5, 'IND-02', 'c1', 'c1_temp'], ['C2', 4, 'IND-02', 'c2', null]];
const ZX = (() => { let x = GX0; return ZONES.map(([, l]) => { const a = x; x += l; return [a, x]; }); })();
const zMid = i => (ZX[i][0] + ZX[i][1]) / 2;
const STOVES = ['STV-01', 'STV-02', 'STV-03'];
const NOV = 48;

/* ---------------- thermal values per heat key (°C), from the live tags where there is one ---------------- */
const r = (a, t, d) => V => V.r(a, t, d);
const kz = (t, d) => V => V.r('DRT-01', t, d);
const ind = { udd: r('IND-01', 'udd_temp', 330), ddd: r('IND-01', 'ddd_temp', 410), ph: r('IND-01', 'ph_temp', 1040), fire: r('IND-02', 'firing_temp', 1320), af: r('IND-02', 'af_temp', 1190), c1: r('IND-02', 'c1_temp', 980), c2: () => 420 };
const hm = r('BFH-01', 'hm_temp', 1490);
const heat = {
  kz1: kz('z1', 820), kz3: kz('z3', 930), kz5: kz('z5', 1010), kz7: kz('z7', 1040), kz9: kz('z9', 1030), kiln_out: r('DRK-01', 'outlet_temp', 960),
  cool_hot: V => V.r('DRT-01', 'z9', 1030) - 300, cool_cold: V => V.r('RC-01', 'product_temp', 95) + 40,
  whb_in: r('WHB-01', 'gas_in_temp', 930), whb: () => 420, whb_stack: () => 160,
  ...ind, pf_gas: () => 130, stack: () => 130,
  coke_wall: V => V.r('COB-01', 'flue_temp', 1250) * 0.35, coke_flue: r('COB-01', 'flue_temp', 1250), coke_charge: () => 1000, cm: () => 80, coke_stack: () => 240, coke_car: () => 1050, bpp: r('BPP-01', 'pc_out', 32),
  bf_hearth: V => hm(V) + 25, bf_bosh: () => 1560, bf_cz: () => 1380, bf_stack: () => 980, bf_upper: () => 620, bf_top: V => V.r('BFT-01', 'top_temp', 145) + 60,
  hm, raceway: () => 2100, hb: r('BF-01', 'hb_temp', 1150), topgas: r('BFT-01', 'top_temp', 145), hmcar: () => 260,
  stv_dome: (V, a) => V.r(a, 'dome_temp', 1300), stv_low: (V, a) => V.r(a, 'waste_gas_temp', 290), stv_mid: (V, a) => (V.r(a, 'dome_temp', 1300) + V.r(a, 'waste_gas_temp', 290)) / 2,
  bath: () => 1600, eaf_low: () => 1450, eaf_upper: () => 1250, eaf_roof: () => 900, ladle_shell: r('LIR-01', 'shell_max', 290), lf: r('LF-01', 'temp', 1595), lf_roof: () => 700, fes: () => 120,
  if_shell: () => 60, if_melt: r('IF-01', 'melt_temp', 1610), if_coil: V => V.r('IFC-01', 'cw_in_temp', 32) + V.r('IFC-01', 'cw_dt', 8), if_cw: V => V.r('IFC-01', 'cw_in_temp', 32) + V.r('IFC-01', 'cw_dt', 8) / 2,
  cast_ladle: () => 1570, tundish: () => 1540, mould: () => 1500, strand: () => 1050, billet_bed: () => 620,
  rhf_pre: () => 850, rhf_heat: () => 1100, rhf_soak: r('RHF-01', 'zone3_temp', 1180), rhf_flue: () => 450,
  bar_r: V => V.r('RHF-01', 'discharge_temp', 1105) - 30, bar_i: V => V.r('RHF-01', 'discharge_temp', 1105) - 100, bar_f: V => V.r('RHF-01', 'discharge_temp', 1105) - 150, bed: () => 450,
  tower: () => 36, cw: () => 32, cwh: V => 32 + V.r('CT-01', 'approach', 4.2) * 2,
};

/* ---------------- asset groups ---------------- */
const PEL = ['BD-01', 'IND-01', 'IND-02', 'PF-01', 'PF-02', 'PF-03'];
const DRI = ['DRK-01', 'DRT-01', 'RC-01', 'WHB-01'];
const COKE = ['COB-01', 'PM-01', 'QT-01', 'BPP-01'];
const BFA = ['BF-01', 'BFT-01', 'BFH-01', 'STV-01', 'STV-02', 'STV-03', 'PCI-01'];
const EAFA = ['EAF-01', 'LF-01', 'LIR-01', 'FES-01', 'SCAM-01'];
const IFA = ['IF-01', 'IFC-01'];
const CAST = ['CCM-01', 'BCAM-01'];
const MILL = ['RHF-01', 'RS-01', 'IS-01', 'FS-01', 'MCAM-01', 'TMT-01'];
const UTIL = ['CT-01', 'AC-21'];

/* ---------------- name tags: [point, label, asset, near (only when close), cutaway only] ---------------- */
const LABELS = [
  [kAt(0.5).map((v, i) => v + (i === 2 ? 3.4 : 0)), 'DRI kiln', 'DRK-01', 1], [kAt(0.27).map((v, i) => v + (i === 2 ? 2.4 : 0)), 'Zone 3', 'DRT-01', 1], [kAt(0.73).map((v, i) => v + (i === 2 ? 2.4 : 0)), 'Zone 7', 'DRT-01', 1],
  [[-43, 19, 6.6], 'Rotary cooler', 'RC-01', 1], [[11, 28, 22.5], 'WHRB', 'WHB-01', 1], [[19, 31, 43], 'WHRB stack', 'WHB-01', 1],
  [[-36, 58.5, 7.6], 'Balling disc', 'BD-01', 1], [[zMid(1), GY, 8.2], 'Drying', 'IND-01', 1], [[zMid(3), GY, 9.6], 'Firing', 'IND-02', 1], [[zMid(5), GY, 7.6], 'Cooling', 'IND-02', 1],
  [[-4, 45.6, 6], 'Process fans', 'PF-02', 1], [[21, 57, 5.2], 'Pellets', 'IND-02', 1],
  [ck(0, 0, 14), 'Coke oven battery', 'COB-01', 1], [ck(-11.4, -11, 11.4), 'Pusher', 'PM-01', 1], [ck(42, 10.5, 27), 'Quench tower', 'QT-01', 1], [ck(66, -14, 22.5), 'Gas holder', 'BPP-01', 1], [ck(48, -14, 17.5), 'Primary coolers', 'BPP-01', 1],
  [ck(0, 0, 6), 'Oven chambers', 'COB-01', 1, 1],
  [[BF[0], BF[1], 41.5], 'Blast furnace', 'BF-01', 1], [[BF[0], BF[1], 22], 'Burden', 'BF-01', 1, 1], [[BF[0], BF[1], 11.5], 'Cohesive zone', 'BF-01', 1, 1], [[BF[0] + 3.4, BF[1], 9.4], 'Raceway', 'BF-01', 1, 1],
  [[BF[0], BF[1], 2.8], 'Hearth', 'BFH-01', 1, 1], [[14.5, -21, 28.5], 'Stoves', 'STV-02', 1], [[38, -20, 20.6], 'Dust catcher', 'BFT-01', 1], [[33.5, -6, 14.4], 'Cast house', 'BFH-01', 1], [[13, -4, 18.4], 'PCI', 'PCI-01', 1],
  [[14, -14, 6.4], 'Hot metal car', 'BF-01', 1],
  [[EAF[0], EAF[1], 15.4], 'EAF', 'EAF-01', 1], [[EAF[0], EAF[1], 5.2], 'Bath', 'EAF-01', 1, 1], [[LFC[0], LFC[1], 13], 'LF', 'LF-01', 1], [[LADLE[0], LADLE[1], 5.4], 'Ladle L-07', 'LIR-01', 1], [[BUCKET[0], BUCKET[1], 4.6], 'Scrap bucket', 'SCAM-01', 1],
  [[-49, -24, 12.4], 'Bag house', 'FES-01', 1], [[-67, -41.5, 7.4], 'Induction furnaces', 'IF-01', 1], [[-66, -57, 4], 'IF cooling skid', 'IFC-01', 1],
  [[-14, -44.5, 13.6], 'Ladle turret', 'CCM-01', 1], [[-14, -44.5, 9.6], 'Tundish', 'CCM-01', 1, 1], [[-14, -52, 2.6], 'Strands', 'CCM-01', 1], [[-27, -58, 5.8], 'Billet camera', 'BCAM-01', 1],
  [[-29, -73, 8.4], 'Reheating furnace', 'RHF-01', 1], [[-4.5, -73, 5.2], 'Roughing', 'RS-01', 1], [[17.5, -73, 5.2], 'Intermediate', 'IS-01', 1], [[39.5, -73, 5.2], 'Finishing', 'FS-01', 1],
  [[39.5, -67.8, 3.2], 'Gearboxes', 'FS-01', 1, 1], [[41, -73, 6.2], 'Mill camera', 'MCAM-01', 1], [[74, -70, 2.4], 'Cooling bed', 'TMT-01', 1], [[83, -68.2, 5.4], 'Bundle tags', 'TMT-01', 1],
  [[46.4, -96, 12.2], 'Cooling tower', 'CT-01', 1], [[12, -96, 7.4], 'Compressors', 'AC-21', 1],
];
const labelsFor = ids => LABELS.filter(l => ids.includes(l[2]));

/* ---------------- side panel extras (ported from the old boards) ---------------- */
const SXW = 324;
function KilnProfile({ m, V, y, SX }) {
  return <g>
    <Panel x={SX} y={y} w={SXW} h={190} title="Kiln axial temperature" sub="thermocouples · °C" />
    {['z1', 'z3', 'z5', 'z7', 'z9'].map((tg, i) => { const v = V.r('DRT-01', tg, 0); const yy = y + 32 + i * 30; const st = m.read('DRT-01', tg).st;
      return <g key={tg} onClick={() => m.select('DRT-01')} style={{ cursor: 'pointer' }}>
        <text x={SX + 12} y={yy + 9} style={T(10, 400, MUT)}>Zone {2 * i + 1}{i === 0 ? ' · feed' : i === 4 ? ' · discharge' : ''}</text>
        <rect x={SX + 110} y={yy} width={150 * Math.max(0, Math.min(1, (v - 600) / 600))} height={12} rx="2" style={{ fill: rgb(iron(v / TMAX)) }} />
        <rect x={SX + 110} y={yy} width={150} height={12} rx="2" style={{ fill: 'none', stroke: LINE }} />
        <text x={SX + SXW - 12} y={yy + 10} textAnchor="end" style={{ ...T(11, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
      </g>; })}
    <text x={SX + 12} y={y + 182} style={T(9.5, 400, MUT)}>Scale 600–1,200 °C. Reduction needs 960–1,120 °C in zone 7.</text>
  </g>;
}
function HoodProfile({ m, V, y, SX }) {
  return <g>
    <Panel x={SX} y={y} w={SXW} h={190} title="Induration hoods" sub="drying → cooling · °C" />
    {ZONES.map(([name, , a, key, tag], i) => { const v = ind[key](V); const xx = SX + 14 + i * 43; const hgt = 110 * Math.max(0.04, v / 1450); const st = tag ? m.read(a, tag).st : 'good';
      return <g key={name} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={xx} y={y + 150 - hgt} width={32} height={hgt} rx="3" style={{ fill: rgb(iron(v / TMAX)), stroke: st === 'good' ? 'none' : st === 'bad' ? BAD : WARN, strokeWidth: 2 }} />
        <text x={xx + 16} y={y + 144 - hgt} textAnchor="middle" style={{ ...T(9, 700, 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
        <text x={xx + 16} y={y + 166} textAnchor="middle" style={T(9.5, 600, MUT)}>{name}</text>
      </g>; })}
    <text x={SX + 12} y={y + 182} style={T(9.5, 400, MUT)}>C2 from the cooling air balance; others from hood thermocouples.</text>
  </g>;
}
/** Oven pushing order (a 5-2 style series) and coking progress 0…1 of each oven now. */
const ORDER = Array.from({ length: NOV }, (_, i) => ((i % 5) * 10 + Math.floor(i / 5)) % NOV);
const frac = x => x - Math.floor(x);
function OvenGrid({ m, V, y, SX }) {
  const ct = V.r('COB-01', 'coking_time', 19.5); const T0 = Date.now() / 3.6e6; const prog = ORDER.map(o => frac(T0 / ct + o / NOV));
  let next = 0; prog.forEach((p, i) => { if (p > prog[next]) next = i; }); const cw = 25, chh = 22;
  return <g>
    <Panel x={SX} y={y} w={SXW} h={176} title="Ovens · coking progress" sub={`${nf(ct, 1)} h cycle`} />
    {prog.map((p, i) => { const xx = SX + 12 + (i % 12) * cw, yy = y + 30 + Math.floor(i / 12) * (chh + 4); const nx = i === next;
      return <g key={i} onClick={() => m.select('COB-01')} style={{ cursor: 'pointer' }}>
        <rect x={xx} y={yy} width={cw - 3} height={chh} rx="3" style={{ fill: rgb(iron(0.25 + 0.6 * p)), stroke: nx ? BRAND : 'none', strokeWidth: 2.2 }} />
        <text x={xx + (cw - 3) / 2} y={yy + 15} textAnchor="middle" style={{ ...T(8.5, 650, p > 0.55 ? '#2a2a2a' : '#fff'), ...NUM }}>{i + 1}</text>
      </g>; })}
    <text x={SX + 12} y={y + 150} style={T(10.5, 650)}>Next to push: oven {next + 1} · {nf(prog[next] * ct, 1)} h in the oven</text>
    <text x={SX + 12} y={y + 166} style={T(9.5, 400, MUT)}>Dark: just charged · bright: ready to push</text>
  </g>;
}
function StovePanel({ m, V, y, SX }) {
  const co = V.r('BFT-01', 'co', null), co2 = V.r('BFT-01', 'co2', null); const eta = co != null && co2 != null ? co2 / (co + co2) * 100 : null;
  return <g>
    <Panel x={SX} y={y} w={SXW} h={150} title="Stoves" sub="dome · waste gas · °C" />
    {STOVES.map((a, i) => { const d = m.read(a, 'dome_temp'), w = m.read(a, 'waste_gas_temp'); const yy = y + 32 + i * 36;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={SX + 12} y={yy + 10} style={{ ...T(10.5, 700), ...MONO }}>{a}</text>
        <HBar x={SX + 80} y={yy + 2} w={130} h={8} f={((d.v || 1300) - 900) / 520} col={rgb(iron((d.v || 1300) / TMAX))} />
        <text x={SX + 250} y={yy + 10} textAnchor="end" style={{ ...T(11, 700, d.st === 'good' ? 'var(--m-text)' : WARN_T), ...NUM }}>{nf(d.v, 0)}</text>
        <text x={SX + SXW - 12} y={yy + 10} textAnchor="end" style={{ ...T(10.5, 400, MUT), ...NUM }}>{nf(w.v, 0)}</text>
      </g>; })}
    <text x={SX + 12} y={y + 140} style={T(10.5, 400, MUT)}>Top gas CO {nf(co, 1)} % · CO₂ {nf(co2, 1)} % · η CO {nf(eta, 1)} %</text>
  </g>;
}
function ChargePanel({ m, V, y, SX }) {
  return <g>
    <Panel x={SX} y={y} w={SXW} h={150} title="Charge of the running heat" sub="share of the iron units" />
    {[['Scrap (3 buckets)', 58, 'SCAM-01', '#9a7b63'], ['Sponge iron from the DRI kiln', 26, 'DRK-01', '#9fb3c8'], ['Hot metal from the BF', 16, 'BF-01', '#f08a3c']].map(([l, v, a, cc], i) => { const yy = y + 30 + i * 36;
      return <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={SX + 12} y={yy + 4} style={T(10.5, 400)}>{l}</text><text x={SX + SXW - 12} y={yy + 4} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{v} %</text><HBar x={SX + 12} y={yy + 10} w={SXW - 24} h={7} f={v / 100} col={cc} /></g>; })}
    <text x={SX + 12} y={y + 140} style={T(9.5, 400, MUT)}>Heavy melting scrap in the bucket: {nf(V.r('SCAM-01', 'hms_share', null), 0)} % (min 35 %)</text>
  </g>;
}
const panel = (C, h) => ({ m, V, y, SX }) => ({ el: <C m={m} V={V} y={y} SX={SX} />, y: y + h + 8 });

/* ---------------- shared board settings ---------------- */
const flowCol = { ore: '#c8a26e', coal: '#2e2f33', coke: '#55585e', dri: '#9fb3c8', green: '#a89a7a', pellet: '#8f8a86', gas: '#9aa3ab', hotair: '#e59a6c', air: '#a9cbe8',
  steel: '#ff8a3a', water: '#3f93d6', power: '#f2c14e', hot: '#e8834a' };
const base = {
  model: 'models/steel.glb', heat, tmax: TMAX, cutaway: true, flowCol,
  spinOn: (a, V) => (a === 'DRK-01' ? V.r('DRK-01', 'speed', 0.52) > 0.05 : a === 'RC-01' ? V.r('RC-01', 'speed', 1.6) > 0.05 : a === 'BD-01' ? V.r('BD-01', 'speed', 7.2) > 0.5 : true),
};
const ROUTE_INFO = {
  dri: ['DRI kiln · coal-based sponge iron', 'Ore and coal enter at the feed end; air tubes burn the coal along the kiln, and the charge is reduced in zones 5 to 9. The rotary cooler takes the sponge iron below 140 °C; the off-gas raises steam in the WHRB.',
    [['DRK-01', 'feed', 'Ore + coal feed', 't/h'], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', 'limit 1,060 °C'], ['DRT-01', 'z7', 'Zone 7 · reduction', 'band 960–1,120 °C'], ['RC-01', 'product_temp', 'DRI discharge', 'limit 140 °C'], ['WHB-01', 'steam', 'WHRB steam', 't/h at 64 bar'], ['WHB-01', 'power', 'Power from waste heat', 'MW']]],
  pellet: ['Pellet plant · travelling grate', 'The balling disc rolls the green mix into 9–16 mm balls. On the grate they dry (UDD, DDD), preheat, fire at about 1,320 °C and cool; the recuperation duct returns hot air from cooling to drying.',
    [['BD-01', 'moisture', 'Green ball moisture', 'band 8.2–10.2 %'], ['BD-01', 'size_9_16', 'Balls 9–16 mm', 'min 75 %'], ['IND-01', 'grate_speed', 'Grate speed', 'm/min'], ['IND-01', 'bed_height', 'Bed height', 'mm'], ['IND-02', 'firing_temp', 'Firing hood', 'band 1,240–1,420 °C'], ['IND-02', 'fuel', 'Burner fuel', 'Nm³/h']]],
  coke: ['Coke oven battery · 48 ovens', 'Coal is charged from the top, carbonised for about 19 hours between heated walls, pushed by the pusher machine into the quench car and wet-quenched. The gas goes by the collecting main to the by-product plant.',
    [['COB-01', 'flue_temp', 'Heating flue temp', 'band 1,200–1,320 °C'], ['COB-01', 'coking_time', 'Gross coking time', 'h'], ['COB-01', 'cm_press', 'Collecting main', 'band 5–15 mmWC'], ['PM-01', 'push_force', 'Peak pushing force', 'limit 55 t'], ['QT-01', 'coke_moist', 'Coke moisture', 'limit 6 %'], ['BPP-01', 'cog_flow', 'Coke oven gas make', 'Nm³/h']]],
  bf: ['Mini blast furnace · 450 m³', 'Three stoves heat the blast to about 1,150 °C; it enters through the bustle main and 12 tuyeres with coal injection. Top gas goes down the downcomer to the dust catcher; hot metal leaves the cast house by car to the melt shop.',
    [['BF-01', 'hm_rate', 'Hot metal rate', 't/h'], ['BF-01', 'hb_temp', 'Hot blast temp', 'band 1,050–1,240 °C'], ['BF-01', 'hb_press', 'Hot blast pressure', 'limit 2.95 bar'], ['BFT-01', 'top_temp', 'Top gas temp', 'limit 260 °C'], ['BFH-01', 'hearth_temp', 'Hearth wall TC', 'limit 500 °C'], ['PCI-01', 'pci_rate', 'PCI rate', 'kg/thm']]],
  eaf: ['EAF 60 t · ladle furnace and fume extraction', 'Scrap buckets, sponge iron from the bunker over the roof and hot metal by car feed the EAF. Steel is tapped into the ladle, trimmed at the LF and cast; the fume goes by the 4th-hole duct to the bag house.',
    [['EAF-01', 'power', 'Arc power', 'MW'], ['EAF-01', 'kwh_per_t', 'Energy per tonne', 'target 400 kWh/t'], ['EAF-01', 'tap_to_tap', 'Tap-to-tap', 'target 50 min'], ['EAF-01', 'electrode_current', 'Electrode current dev.', 'limit 8 %'], ['LF-01', 'temp', 'LF steel temp', '°C'], ['FES-01', 'dp', 'Bag house ΔP', 'limit 200 mmWC']]],
  cast: ['Billet caster · 4 strands', 'The ladle on the turret feeds the tundish; four stopper rods meter the steel into the copper moulds. The strands bend down through the spray chambers, are straightened, cut by the torches and cooled on the bed under the billet camera.',
    [['CCM-01', 'cast_speed', 'Casting speed', 'm/min'], ['CCM-01', 'mould_level', 'Mould level deviation', 'limit 6 mm'], ['CCM-01', 'mould_flow', 'Mould water flow', 'm³/h'], ['BCAM-01', 'crack_rate', 'Billets with cracks', 'limit 2 %'], ['BCAM-01', 'rhomb', 'Rhomboidity', 'limit 6 mm'], ['LIR-01', 'shell_max', 'Hottest ladle shell', 'limit 380 °C']]],
  if: ['Induction furnace bay · 20 t', 'Two crucible furnaces melt scrap and sponge iron with medium-frequency power. The water-cooled copper coil sits behind the lining; the cooling skid outside takes the coil heat to the dry cooler.',
    [['IF-01', 'power', 'Power', 'kW'], ['IF-01', 'melt_temp', 'Melt temperature', '°C'], ['IF-01', 'lining_wear', 'Lining wear', 'limit 85 %'], ['IF-01', 'earth_leak', 'Earth leakage', 'limit 30 mA'], ['IFC-01', 'cw_dt', 'Coil water ΔT', 'limit 12 °C'], ['IFC-01', 'cw_flow', 'Coil water flow', 'min 160 m³/h']]],
  mill: ['Bar mill · walking beam furnace to bundles', 'Billets are reheated to about 1,100 °C in the walking beam furnace, then rolled through 6 roughing, 6 intermediate and 6 finishing stands. The QTB quenches the TMT bars; the cooling bed, shears and bundling follow.',
    [['RHF-01', 'zone3_temp', 'Soak zone', 'band 1,150–1,200 °C'], ['RHF-01', 'fuel', 'Reheating fuel', 'GJ/t'], ['RHF-01', 'discharge_temp', 'Billet discharge', '°C'], ['FS-01', 'gearbox_vibration', 'FS gearbox vibration', 'limit 7.1 mm/s'], ['MCAM-01', 'front_dev', 'Bar front deviation', 'limit 25 mm'], ['TMT-01', 'tag_ok', 'Bundle tags read', 'min 99 %']]],
};
const WATCH = {
  dri: V => `Kiln speed ${nf(V.r('DRK-01', 'speed', null), 2)} rpm and air tube flow ${nf(V.r('DRK-01', 'air_flow', null), 0)} Nm³/h set where the coal burns. A hot spot that moves to the feed end, or zone 7 falling while the outlet gas rises, is the early sign of an accretion ring. Thermal or Cutaway shows the profile on the shell and inside the kiln.`,
  pellet: V => `Green ball moisture ${nf(V.r('BD-01', 'moisture', null), 1)} % and bed height ${nf(V.r('IND-01', 'bed_height', null), 0)} mm set how the bed dries. Wet balls that reach preheat too fast spall and choke the bed; a low firing hood or a high grate speed gives weak pellets (CCS ${nf(V.r('IND-02', 'ccs', null), 0)} kg/p now). Cutaway lifts the hoods to show the bed.`,
  coke: V => `The heating flue is at ${nf(V.r('COB-01', 'flue_temp', null), 0)} °C and the collecting main at ${nf(V.r('COB-01', 'cm_press', null), 1)} mmWC. A pushing force rising towards 55 t means a green or sticky oven: check the flue temperatures of that oven before pushing. The gas holder is at ${nf(V.r('BPP-01', 'holder', null), 0)} %.`,
  bf: V => `Hot metal Si ${nf(V.r('BFH-01', 'hm_si', null), 2)} % and ${nf(V.r('BFH-01', 'hm_temp', null), 0)} °C at the cast show the thermal state of the hearth. A rising top gas temperature with a falling η CO means channelling; a hearth thermocouple above 500 °C means the lining is thinning. Cutaway shows the burden layers, cohesive zone and raceways.`,
  mill: V => `The finishing stand gearbox is at ${nf(V.r('FS-01', 'gearbox_vibration', null), 1)} mm/s (limit 7.1). Cutaway opens the finishing gearboxes and the reheating furnace roof; reheating fuel is ${nf(V.r('RHF-01', 'fuel', null), 2)} GJ/t against a 1.25 target.`,
};

/* ================================================================ boards ================================================================ */
const works = {
  ...base,
  title: '3D twin · Konark steel works · ironmaking to the bar mill · live',
  note: '3D model of the works (Blender); values from PLC, L2, EMS, LIMS and the cameras. Cutaway (on) opens the halls, kiln, BF, stoves, coke ovens, EAF, ladles, caster, reheating furnace and gearboxes; turn it off for the closed plant.',
  yaw: -0.55, pitch: 0.5,
  views: {
    all: { label: 'Works', distK: 0.72, pitch: 0.55 },
    dri: { label: 'Pellet · DRI', assets: [...PEL, ...DRI], distK: 1.0, yaw: -0.5, pitch: 0.5 },
    coke: { label: 'Coke', assets: COKE, distK: 1.0, yaw: -0.3, pitch: 0.45 },
    bf: { label: 'BF', assets: BFA, distK: 1.15, yaw: 2.3, pitch: 0.34 },
    eaf: { label: 'Melt shop', assets: [...EAFA, ...IFA], distK: 1.0, yaw: -0.5, pitch: 0.6 },
    cast: { label: 'Caster', assets: CAST, distK: 0.95, yaw: 1.8, pitch: 0.45 },
    mill: { label: 'Mill', assets: [...MILL, ...UTIL], distK: 0.95, yaw: -0.2, pitch: 0.6 },
  },
  labels: labelsFor([...PEL, ...DRI, ...COKE, ...BFA, ...EAFA, ...IFA, ...CAST, ...MILL, ...UTIL]),
  tags: { dri: 'Pellet plant and DRI kiln', coke: 'Coke ovens · 48', bf: 'Blast furnace · 450 m³', eaf: 'EAF · 60 t', cast: 'Billet caster', mill: 'Bar mill' },
  glows: [[-24, -22, 4.9], [-23, -21.4, 4.6], [-24.8, -22.6, 4.6], [26, -6, 8.6], [-55, 28, 7.6], [zMid(3), GY, 3.6]], glowSize: 7,
  plumes: [[ck(42, 10.5, 27), 5, 4], [[38, -96, 11], 3, 2.6], [[46.4, -96, 11], 3, 2.6], [[54.8, -96, 11], 3, 2.6], [[-49, -11.6, 30.5], 3, 1.8]],
  calls: {
    all: [['DRT-01', 'z7', 'DRI kiln · zone 7'], ['BF-01', 'hm_rate', 'Hot metal'], ['EAF-01', 'power', 'EAF power'], ['CCM-01', 'mould_level', 'Strand 3 mould level'], ['FS-01', 'gearbox_vibration', 'FS gearbox vibration'], ['COB-01', 'flue_temp', 'Coke oven flue']],
    dri: [['DRK-01', 'feed', 'Ore + coal feed'], ['DRT-01', 'z7', 'Zone 7 · reduction', kAt(0.73)], ['RC-01', 'product_temp', 'DRI discharge'], ['WHB-01', 'steam', 'WHRB steam'], ['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6]], ['BD-01', 'feed', 'Green mix feed']],
    coke: [['COB-01', 'flue_temp', 'Heating flue temp', ck(-8, -6, 8)], ['COB-01', 'cm_press', 'Collecting main', ck(10, 4.6, 13.3)], ['PM-01', 'push_force', 'Pushing force'], ['QT-01', 'coke_moist', 'Coke moisture'], ['BPP-01', 'cog_flow', 'COG make', ck(66, -14, 12)]],
    bf: [['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 9.6]], ['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 36]], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.4]], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2]], ['BF-01', 'hm_rate', 'Hot metal', [33.5, -6, 4.3]], ['PCI-01', 'pci_rate', 'PCI rate']],
    eaf: [['EAF-01', 'power', 'Arc power'], ['EAF-01', 'kwh_per_t', 'Energy per tonne'], ['LF-01', 'temp', 'LF steel temp'], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR'], ['FES-01', 'dp', 'Bag house ΔP'], ['IFC-01', 'cw_dt', 'IF coil water ΔT']],
    cast: [['CCM-01', 'mould_level', 'Strand 3 mould level'], ['CCM-01', 'cast_speed', 'Casting speed'], ['CCM-01', 'mould_flow', 'Mould water'], ['BCAM-01', 'crack_rate', 'Billets with cracks'], ['LIR-01', 'shell_max', 'Ladle shell IR']],
    mill: [['RHF-01', 'zone3_temp', 'Soak zone'], ['RHF-01', 'fuel', 'Reheating fuel'], ['RS-01', 'motor_current', 'Roughing current'], ['FS-01', 'gearbox_vibration', 'FS gearbox vibration'], ['MCAM-01', 'front_dev', 'Bar front deviation'], ['CT-01', 'approach', 'Tower approach']],
  },
  info: {
    all: ['Konark steel works · ironmaking to TMT bars', 'Pellets and coal go to the DRI kiln; coke and sinter feed the mini blast furnace. Sponge iron, hot metal and scrap are melted in the 60 t EAF, trimmed at the LF, cast into billets on the 4-strand caster and rolled into TMT bars.',
      [['BF-01', 'hm_rate', 'Hot metal', 'mini BF 450 m³'], ['DRK-01', 'feed', 'DRI kiln feed', 'ore + coal'], ['EAF-01', 'kwh_per_t', 'EAF energy', 'target 400 kWh/t'], ['CCM-01', 'cast_speed', 'Casting speed', 'm/min'], ['RHF-01', 'fuel', 'Reheating fuel', 'GJ/t'], ['FS-01', 'gearbox_vibration', 'FS gearbox', 'limit 7.1 mm/s']]],
    ...ROUTE_INFO,
  },
  watch: { all: 'Every part of the model is bound to its asset: click a part for its live values, or double-click an area to fly to it. Thermal colours the furnaces, ladles and the hot bar by process temperature.', ...WATCH },
  side: ({ m, V, view, y, SX }) => (view === 'dri' ? panel(KilnProfile, 190)({ m, V, y, SX }) : view === 'bf' ? panel(StovePanel, 150)({ m, V, y, SX }) : view === 'coke' ? panel(OvenGrid, 176)({ m, V, y, SX }) : view === 'eaf' ? panel(ChargePanel, 150)({ m, V, y, SX }) : null),
};

const pelletDri = {
  ...base,
  title: '3D twin · pellet plant and DRI kiln · live',
  note: '3D model of the pellet plant and DRI kiln (Blender); values from PLC, L2 and LIMS. Cutaway lifts the induration hoods and opens the kiln to the lining and the charge bed.',
  yaw: -0.45, pitch: 0.5,
  views: {
    all: { label: 'Overview', assets: [...PEL, ...DRI], distK: 0.95 },
    pellet: { label: 'Pellet plant', assets: PEL, distK: 1.05, yaw: -0.35, pitch: 0.72 },
    grate: { label: 'Induration', assets: ['IND-01', 'IND-02'], distK: 1.3, yaw: -0.25, pitch: 0.82 },
    dri: { label: 'DRI kiln', assets: DRI, distK: 1.05, yaw: -0.32, pitch: 0.36 },
  },
  labels: labelsFor([...PEL, ...DRI]),
  tags: { pellet: 'Pellet plant · travelling grate', dri: 'DRI kiln · 500 tpd' },
  glows: [[-55.4, 28, 7.6], ...[0, 1, 2, 3, 4].map(k => [ZX[3][0] + 1 + k * 1.75, GY, 3.8])], glowSize: 5,
  plumes: [[[19, 31, 42.5], 3, 2], [[-35, 46, 48.5], 3, 2]],
  calls: {
    all: [['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6]], ['BD-01', 'feed', 'Green mix feed'], ['DRT-01', 'z7', 'DRI kiln · zone 7', kAt(0.73)], ['WHB-01', 'power', 'Waste heat power'], ['IND-02', 'ccs', 'Fired pellet CCS', [21, 57, 4.5]]],
    pellet: [['BD-01', 'feed', 'Green mix feed', [-36, 58.5, 9.5]], ['BD-01', 'moisture', 'Green ball moisture'], ['IND-01', 'grate_speed', 'Grate speed', [GX0 + 1, GY - 2.4, 3.5]], ['IND-01', 'ph_temp', 'Preheat hood', [zMid(2), GY, 8]], ['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6]], ['IND-02', 'c1_temp', 'Cooling zone 1 air', [zMid(5), GY, 7.2]], ['IND-02', 'ccs', 'Fired pellet CCS', [21, 57, 4.5]]],
    grate: [['IND-01', 'grate_speed', 'Grate speed', [GX0 + 1, GY - 2.4, 3.5]], ['IND-01', 'ph_temp', 'Preheat hood', [zMid(2), GY, 8]], ['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6]], ['IND-02', 'c1_temp', 'Cooling zone 1 air', [zMid(5), GY, 7.2]], ['IND-01', 'bed_height', 'Bed height', [zMid(0), GY, 4]]],
    dri: [['DRK-01', 'feed', 'Ore + coal feed', [-3.5, 28, 13]], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', kAt(0.02)], ['DRK-01', 'speed', 'Kiln speed', kAt(0.55)], ['DRT-01', 'z7', 'Zone 7 · reduction', kAt(0.73)], ['RC-01', 'product_temp', 'DRI discharge'], ['RC-01', 'water_flow', 'Cooler spray water'], ['WHB-01', 'steam', 'WHRB steam'], ['WHB-01', 'gas_in_temp', 'Gas into the WHRB', [-3.5, 28, 23]]],
  },
  info: {
    all: ['Pellet plant and DRI kiln', 'The travelling grate fires green balls into pellets; the pellets feed the coal-based DRI kiln, which makes sponge iron for the EAF. Every part is bound to its asset in the UNS.',
      [['BD-01', 'feed', 'Green mix feed', 't/h'], ['IND-02', 'firing_temp', 'Firing hood', 'band 1,240–1,420 °C'], ['IND-02', 'ccs', 'Fired pellet CCS', 'min 220 kg/p'], ['DRK-01', 'feed', 'DRI kiln feed', 'ore + coal'], ['DRT-01', 'z7', 'Kiln zone 7', 'band 960–1,120 °C'], ['RC-01', 'product_temp', 'DRI discharge', 'limit 140 °C']]],
    pellet: ROUTE_INFO.pellet, grate: ROUTE_INFO.pellet, dri: ROUTE_INFO.dri,
  },
  watch: { all: WATCH.dri, pellet: WATCH.pellet, grate: WATCH.pellet, dri: WATCH.dri },
  side: ({ m, V, view, y, SX }) => (view === 'pellet' || view === 'grate' ? panel(HoodProfile, 190)({ m, V, y, SX }) : panel(KilnProfile, 190)({ m, V, y, SX })),
};

const cokeOven = {
  ...base,
  title: '3D twin · coke oven battery and by-product plant · live',
  note: '3D model of the battery (Blender); values from PLC, L2 and LIMS. Cutaway drops the battery masonry to show the 48 oven chambers between the heating walls.',
  yaw: -0.45, pitch: 0.48,
  views: {
    all: { label: 'Overview', assets: COKE, distK: 0.9 },
    battery: { label: 'Battery', assets: ['COB-01', 'PM-01'], distK: 0.85, yaw: 0.1, pitch: 0.32 },
    quench: { label: 'Quench', assets: ['QT-01'], distK: 1.6, yaw: 2.55, pitch: 0.32 },
    bpp: { label: 'By-product', assets: ['BPP-01'], distK: 1.1, yaw: -0.7, pitch: 0.36 },
  },
  labels: labelsFor(COKE),
  tags: { battery: 'Coke oven battery · 48 ovens', quench: 'Quench tower', bpp: 'By-product plant' },
  glows: [ck(-11.4, 10.5, 3.2), ck(-11.4, 0, 6)], glowSize: 6,
  plumes: [[ck(42, 10.5, 27), 6, 4.2], [ck(-41, 13, 48.5), 3, 2]],
  calls: {
    all: [['COB-01', 'flue_temp', 'Heating flue temp', ck(0, -6, 8)], ['COB-01', 'cm_press', 'Collecting main', ck(10, 4.6, 13.3)], ['PM-01', 'push_force', 'Pushing force'], ['QT-01', 'coke_moist', 'Coke moisture'], ['BPP-01', 'cog_flow', 'COG make', ck(66, -14, 12)]],
    battery: [['COB-01', 'flue_temp', 'Heating flue temp', ck(-8, -6, 8)], ['COB-01', 'coking_time', 'Coking time', ck(4, -6, 6)], ['COB-01', 'cm_press', 'Collecting main', ck(10, 4.6, 13.3)], ['COB-01', 'ug_gas', 'Underfiring gas', ck(-30, 7, 1)], ['PM-01', 'push_force', 'Pushing force'], ['PM-01', 'ram_current', 'Ram current']],
    quench: [['QT-01', 'coke_moist', 'Coke moisture', ck(42, 10.5, 22)], ['QT-01', 'quench_water', 'Quench water / push', ck(42, 10.5, 10)], ['QT-01', 'wharf_temp', 'Coke on the wharf', ck(51, 15, 2.4)], ['COB-01', 'pushes', 'Pushes today', ck(20, 6.2, 8)]],
    bpp: [['BPP-01', 'cog_flow', 'COG make', ck(66, -14, 21.5)], ['BPP-01', 'pc_out', 'Primary cooler outlet', ck(48, -14, 15.5)], ['BPP-01', 'cog_cv', 'COG calorific value', ck(57, -9, 4)], ['BPP-01', 'holder', 'Gas holder level', ck(66, -14, 10)]],
  },
  info: { all: ROUTE_INFO.coke },
  watch: { all: WATCH.coke },
  side: panel(OvenGrid, 176),
};

const blastFurnace = {
  ...base,
  title: '3D twin · mini blast furnace · live',
  note: '3D model of the blast furnace (Blender); values from PLC, L2 and LIMS. Cutaway opens the furnace (burden layers, cohesive zone, raceways, hearth) and the stoves (checkers, combustion chamber).',
  yaw: 2.1, pitch: 0.4,
  views: {
    all: { label: 'Overview', assets: BFA, distK: 0.95 },
    furnace: { label: 'Furnace', assets: ['BF-01', 'BFH-01'], distK: 1.0, yaw: 2.3, pitch: 0.28 },
    stoves: { label: 'Stoves', assets: ['STV-01', 'STV-02', 'STV-03'], distK: 1.2, yaw: -0.1, pitch: 0.3 },
    top: { label: 'Top and gas', assets: ['BFT-01'], distK: 1.3, yaw: 2.0, pitch: 0.3 },
  },
  labels: labelsFor(BFA),
  tags: { furnace: 'Blast furnace · 450 m³', stoves: 'Hot blast stoves', top: 'Gas cleaning' },
  glows: [[26, -6, 8.6], [29.2, -6, 8.6], [22.8, -6, 8.6], [26, -2.8, 8.6], [26, -9.2, 8.6], [26, -6, 2]], glowSize: 6,
  plumes: [[[52, -8, 22.5], 3, 1.6]],
  calls: {
    all: [['BF-01', 'hm_rate', 'Hot metal', [33.5, -6, 4.3]], ['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 9.6]], ['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 34]], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.4]], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2]]],
    furnace: [['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 35]], ['BFT-01', 'stockline', 'Stockline (radar)', [BF[0], BF[1], 28]], ['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 9.6]], ['BF-01', 'hb_flow', 'Hot blast flow', [16, -17.2, 11.5]], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2]], ['BF-01', 'hm_rate', 'Hot metal', [33.5, -6, 4.3]], ['PCI-01', 'pci_rate', 'PCI rate']],
    stoves: [['STV-01', 'dome_temp', 'Stove 1 dome', [8, -21, 26.4]], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.4]], ['STV-03', 'dome_temp', 'Stove 3 dome', [21, -21, 26.4]], ['STV-02', 'waste_gas_temp', 'Stove 2 waste gas', [14.5, -23.9, 2]], ['BF-01', 'hb_flow', 'Hot blast flow', [20, -17.2, 11.5]], ['BF-01', 'hb_press', 'Hot blast pressure', [BF[0], -12.4, 9.6]]],
    top: [['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 35]], ['BFT-01', 'top_press', 'Top pressure', [BF[0], BF[1], 30]], ['BFT-01', 'co', 'Top gas CO', [34, -15, 30]], ['BFT-01', 'co2', 'Top gas CO₂', [38, -20, 18]], ['BFT-01', 'stockline', 'Stockline (radar)', [BF[0], BF[1], 27]]],
  },
  info: { all: ROUTE_INFO.bf },
  watch: { all: WATCH.bf },
  side: panel(StovePanel, 150),
};

const eaf = {
  ...base,
  title: '3D twin · EAF melt shop and billet caster · live',
  note: '3D model of the melt shop (Blender); values from PLC, L2, EMS and the cameras. Cutaway opens the hall, the EAF (bath and scrap), the LF and ladles, the induction furnace coils and the caster spray chambers.',
  yaw: -0.5, pitch: 0.55,
  views: {
    all: { label: 'Overview', assets: [...EAFA, ...CAST, ...IFA], distK: 0.95 },
    eaf: { label: 'EAF', assets: ['EAF-01', 'SCAM-01'], distK: 1.0, yaw: -0.42, pitch: 0.5 },
    ladles: { label: 'LF and ladles', assets: ['LF-01', 'LIR-01'], distK: 1.6, yaw: 0.35, pitch: 0.48 },
    fume: { label: 'Fume extraction', assets: ['FES-01'], distK: 1.2, yaw: -0.95, pitch: 0.35 },
    cast: { label: 'Caster', assets: CAST, distK: 0.95, yaw: 1.8, pitch: 0.45 },
    if: { label: 'Induction', assets: IFA, distK: 1.2, yaw: -0.6, pitch: 0.55 },
  },
  labels: labelsFor([...EAFA, ...CAST, ...IFA]),
  tags: { eaf: 'EAF · 60 t', ladles: 'Ladle furnace', fume: 'Bag house', cast: 'Billet caster', if: 'Induction furnaces' },
  glows: [[-24, -22, 4.9], [-23, -21.4, 4.6], [-24.8, -22.6, 4.6], [-10.5, -27.5, 4.6]], glowSize: 7,
  plumes: [[[-49, -11.6, 30.5], 3, 1.8]],
  calls: {
    all: [['EAF-01', 'power', 'Arc power'], ['EAF-01', 'kwh_per_t', 'Energy per tonne'], ['LF-01', 'temp', 'LF steel temp'], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR'], ['CCM-01', 'mould_level', 'Strand 3 mould level'], ['IFC-01', 'cw_dt', 'IF coil water ΔT']],
    eaf: [['EAF-01', 'power', 'Arc power'], ['EAF-01', 'electrode_current', 'Electrode current dev.', [EAF[0], EAF[1], 14]], ['EAF-01', 'kwh_per_t', 'Energy per tonne'], ['EAF-01', 'tap_to_tap', 'Tap-to-tap'], ['SCAM-01', 'hms_share', 'Heavy melt in bucket']],
    ladles: [['LF-01', 'temp', 'LF steel temp'], ['LF-01', 'power', 'LF power'], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR'], ['LIR-01', 'heats', 'Heats on the lining']],
    fume: [['FES-01', 'dp', 'Bag house ΔP'], ['FES-01', 'stack_dust', 'Stack dust', [-49, -11.6, 28]], ['FES-01', 'fan_power', 'ID fan power', [-49, -16, 3]]],
    cast: [['CCM-01', 'mould_level', 'Strand 3 mould level', [-12.5, -44.5, 7]], ['CCM-01', 'cast_speed', 'Casting speed'], ['CCM-01', 'mould_flow', 'Mould water'], ['BCAM-01', 'crack_rate', 'Billets with cracks'], ['BCAM-01', 'pinhole', 'Pinholes']],
    if: [['IF-01', 'power', 'IF power'], ['IF-01', 'melt_temp', 'Melt temperature'], ['IF-01', 'lining_wear', 'Lining wear'], ['IFC-01', 'cw_dt', 'Coil water ΔT'], ['IFC-01', 'cw_flow', 'Coil water flow']],
  },
  info: { all: ROUTE_INFO.eaf, eaf: ROUTE_INFO.eaf, ladles: ROUTE_INFO.eaf, fume: ROUTE_INFO.eaf, cast: ROUTE_INFO.cast, if: ROUTE_INFO.if },
  watch: { all: 'The ladle shell IR scanner and the scrap camera feed the agents; the caster mould level and the IF coil water are the two fastest risks. Cutaway opens the furnaces and the strands.' },
  side: ({ m, V, view, y, SX }) => (view === 'cast' || view === 'if' ? null : panel(ChargePanel, 150)({ m, V, y, SX })),
};

const flows = [['Ore and coal', 'ore'], ['Pellets', 'pellet'], ['Sponge iron', 'dri'], ['Coke', 'coke'], ['Gas', 'gas'], ['Hot blast', 'hotair'], ['Steel', 'steel'], ['Water', 'water']];
works.flows = flows;
pelletDri.flows = [['Ore and coal', 'ore'], ['Green balls', 'green'], ['Pellets', 'pellet'], ['Sponge iron', 'dri'], ['Process gas', 'gas'], ['Hot air', 'hotair']];
cokeOven.flows = [['Coal', 'coal'], ['Coke to the BF', 'coke'], ['Coke oven gas', 'gas']];
blastFurnace.flows = [['Burden', 'ore'], ['Hot blast', 'hotair'], ['Cold blast', 'air'], ['BF gas', 'gas'], ['Coal injection', 'coal']];
eaf.flows = [['Sponge iron', 'dri'], ['Fume', 'gas'], ['Steel', 'steel'], ['Water', 'water'], ['Power', 'power']];

export default gltfBoards({ 'iron-twin-3d': works, 'twin-pellet-dri': pelletDri, 'twin-coke-oven': cokeOven, 'twin-blast-furnace': blastFurnace, 'twin-eaf': eaf });
