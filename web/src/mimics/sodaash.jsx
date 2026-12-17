/* Smart Soda Ash (Sagarkhar Alkalis, Jafrabad): carbonation tower bank with the wash plan, plant and unit flows, cameras, limestone inspection and boards. */
import React from 'react';
import { Mimic, Title, Zone, Equip, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, LiveTile, nf, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats } from '../shared/analytics/gen.js';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');

/* ---------------- carbonation tower bank: 7 making, 1 washing; scale on the cooling section; the wash plan for 72 h ---------------- */
const TOWERS = ['CAR-01', 'CAR-02', 'CAR-03', 'CAR-04', 'CAR-05', 'CAR-06', 'CAR-07', 'CAR-08'];
/** Hours in making now (CAR-08: washed and ready). */
const HRS = { 'CAR-01': 80, 'CAR-02': 8, 'CAR-03': 32, 'CAR-04': 58, 'CAR-05': 20, 'CAR-06': 44, 'CAR-07': 68, 'CAR-08': null };
/** Wash windows in the next 72 h, from the agent's plan: [start h, end h, proposed]. Wash takes 12 h; the plant washes one tower at a time. */
const PLAN = { 'CAR-04': [[0, 12, true]], 'CAR-01': [[12, 24, false]], 'CAR-07': [[24, 36, false]], 'CAR-06': [[40, 52, false]], 'CAR-03': [[52, 64, false]], 'CAR-08': [], 'CAR-02': [], 'CAR-05': [[64, 76, false]] };

function BankBody({ c }) {
  const m = useMimic();
  const GX = 130, GW = 780, hx = h => GX + h / 72 * GW;
  return <g>
    <Title x={16} y={28}>Carbonation towers · scale, making hours and the wash plan</Title>
    <Zone x={12} y={40} w={916} h={350} label="TOWER BANK · 7 MAKING, 1 WASHED AND READY · BROWN = SCALE ON THE COOLING SECTION" />
    {TOWERS.map((a, i) => { const cx = 72 + i * 112; const dp = m.read(a, 'dp').v ?? 212; const st = m.assetState(a); const ready = HRS[a] == null;
      const scale = ready ? 0 : Math.max(0, Math.min(1, (dp - 200) / 70)); const sw = 3 + scale * 14;
      return <g key={a}>
        <Equip a={a} x={cx - 26} y={84} w={52} h={250}>
          <rect x={cx - 26} y={84} width={52} height={250} rx="14" className="m-body" />
          <rect x={cx - 24} y={ready ? 300 : 150} width={48} height={ready ? 32 : 182} rx="10" style={{ fill: 'url(#m-liquid)', opacity: 0.45 }} />
          {Array.from({ length: 9 }, (_, k) => <line key={k} x1={cx - 20} x2={cx + 20} y1={236 + k * 10} y2={236 + k * 10} className="m-glyph" />)}
          {!ready && <g><rect x={cx - 24} y={230} width={sw} height={98} style={{ fill: '#a07850', opacity: 0.85 }} /><rect x={cx + 24 - sw} y={230} width={sw} height={98} style={{ fill: '#a07850', opacity: 0.85 }} /></g>}
          <rect x={cx - 26} y={84} width={52} height={250} rx="14" className="m-edge" />
        </Equip>
        <text x={cx} y={353} textAnchor="middle" style={T(10, 650, ready ? 'var(--brand)' : st === 'bad' ? BAD : 'var(--m-text)')}>{ready ? 'washed · ready' : `making ${HRS[a]} h`}</text>
        <text x={cx} y={368} textAnchor="middle" style={{ ...T(10, 700, stc(m.read(a, 'dp').st)), ...NUM }}>{ready ? '—' : `${nf(dp, 0)} kPa`}</text>
        <text x={cx} y={382} textAnchor="middle" style={{ ...T(9.5, 400, stc(m.read(a, 'out_t').st)), ...NUM }}>{ready ? '' : `${nf(m.read(a, 'out_t').v, 1)} °C · ${nf(m.read(a, 'util').v, 1)} %`}</text>
      </g>; })}

    <Panel x={12} y={402} w={916} h={346} title="Wash plan · next 72 hours" sub="agent plan after the early wash of tower 4 · one tower washes at a time" />
    {[0, 12, 24, 36, 48, 60, 72].map(h => <g key={h}><line x1={hx(h)} x2={hx(h)} y1={432} y2={702} style={{ stroke: 'var(--m-eq-2)' }} /><text x={hx(h)} y={716} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{h === 0 ? 'now' : `+${h} h`}</text></g>)}
    {TOWERS.map((a, i) => { const y = 438 + i * 33; const segs = PLAN[a]; const ready = HRS[a] == null;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={24} y={y + 15} style={T(10.5, 650)}>{a}</text>
        <text x={120} y={y + 15} textAnchor="end" style={{ ...T(9.5, 400, MUT), ...NUM }}>{ready ? 'ready' : `${HRS[a]} h`}</text>
        <rect x={GX} y={y + 4} width={GW} height={16} rx="3" style={{ fill: 'var(--brand)', opacity: ready ? 0.12 : 0.22 }} />
        {ready && <rect x={GX} y={y + 4} width={GW} height={16} rx="3" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 1.4 }} />}
        {segs.map(([s, e, prop], k) => <g key={k}><rect x={hx(s)} y={y + 2} width={hx(Math.min(e, 72)) - hx(s)} height={20} rx="3" style={{ fill: prop ? 'var(--bad-soft)' : 'var(--m-eq-3)', stroke: prop ? BAD : 'var(--m-muted)', strokeWidth: prop ? 1.6 : 1 }} />
          <text x={hx(s) + 6} y={y + 16} style={T(9, 650, prop ? BAD : 'var(--m-text)')}>{prop ? 'wash now · 26 h early' : 'wash'}</text></g>)}
        {ready && <text x={GX + 8} y={y + 16} style={T(9, 650, 'var(--brand)')}>to making now (replaces tower 4)</text>}
      </g>; })}
    <text x={24} y={738} style={T(9.5, 400, MUT)}>Towers 1 and 7 run 8 h longer than the 84 h plan (to 92 h); both are below 235 kPa. After +40 h the bank is back on its normal 12 h rhythm.</text>

    <Panel x={942} y={40} w={326} h={226} title="Tower 4 · now" sub="58 h in making" />
    <LiveTile a="CAR-04" t="dp" x={952} y={66} w={150} h={60} label="Pressure drop" sub="limit 255 kPa" />
    <LiveTile a="CAR-04" t="out_t" x={1108} y={66} w={150} h={60} label="Slurry outlet" sub="limit 32 °C" />
    <LiveTile a="CAR-04" t="util" x={952} y={134} w={150} h={60} label="NaCl utilisation" sub="others 74–75 %" />
    <LiveTile a="CTW-02" t="cold" x={1108} y={134} w={150} h={60} label="Cooling water" sub="normal 30.6 °C" />
    <text x={954} y={222} style={T(10.5, 650, BAD)}>About 30 t a day less soda ash</text>
    <text x={954} y={240} style={T(10.5, 400)}>₹8.7 lakh a day at ₹29,000 a tonne</text>
    <text x={954} y={256} style={T(9.5, 400, MUT)}>scale grows 2× faster than on the other towers</text>
    <EventCard c={c} a="CAR-04" x={942} y={278} w={326} h={470} n={46} />
  </g>;
}
function TowerBank({ c }) { return <Mimic c={c} w={1280} h={760} note="tower values from the DCS every second; utilisation from the 4-hourly titres in the LIMS"><BankBody c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Soda ash works · brine to light and dense ash, with lime, CO₂ and ammonia recovery', note: 'DCS values over OPC UA; titres and product analysis from the LIMS',
  zones: [
    { label: 'BRINE → AMMONIA → CARBONATION → FILTER → CALCINER → DENSIFICATION', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'BP-01', kind: 'tank', label: 'Purified brine', vals: [['nacl', 'NaCl'], ['camg', 'Ca + Mg']] }, { a: 'ABS-01', kind: 'column', label: 'Absorber 1', vals: [['nh3', 'NH₃ in brine'], ['temp', 'Outlet']] },
      { a: 'CAR-04', kind: 'column', label: 'Tower 4', vals: [['dp', 'Pressure drop'], ['out_t', 'Outlet'], ['util', 'Utilisation']] }, { a: 'VF-02', kind: 'drum', label: 'Vacuum filter 2', vals: [['moist', 'Cake moisture'], ['vac', 'Vacuum']] },
      { a: 'CAL-02', kind: 'drum', label: 'Calciner 2', vals: [['steam_sp', 'Steam / t'], ['out', 'Light ash']] }, { a: 'DN-01', kind: 'reactor', label: 'Densification 1', vals: [['bd', 'Bulk density'], ['hyd_t', 'Hydrator']] }] },
    { label: 'LIME AND CO₂', x: 12, y: 356, w: 450, h: 300, link: 'gas', units: [{ a: 'LK-02', kind: 'furnace', label: 'Lime kiln 2', vals: [['co2', 'CO₂ in gas'], ['coke', 'Coke rate']] }, { a: 'CC-01', kind: 'compressor', label: 'CO₂ compressor 1', vals: [['flow', 'Gas'], ['kw', 'Power']] }, { a: 'SL-01', kind: 'reactor', label: 'Slaker', vals: [['ml', 'Milk of lime'], ['cao', 'Active CaO']] }] },
    { label: 'AMMONIA RECOVERY AND COOLING', x: 474, y: 356, w: 454, h: 300, link: false, units: [{ a: 'DS-03', kind: 'column', label: 'Distiller 3', vals: [['nh3_waste', 'NH₃ in waste'], ['ml', 'Milk of lime']] }, { a: 'DW-01', kind: 'tank', label: 'Settling and outfall', vals: [['nh3n', 'Ammoniacal N'], ['tss', 'TSS']] }, { a: 'CTW-02', kind: 'fan', label: 'Cooling tower 2', vals: [['approach', 'Approach'], ['cold', 'Cold water']] }] }],
  side: { title: 'Plant today', tiles: [['CAR-04', 'dp', 'Tower 4 pressure drop', 'limit 255 kPa'], ['LK-02', 'co2', 'Kiln 2 CO₂', 'normal 40.5 %'], ['DW-01', 'nh3n', 'Outfall ammoniacal N', 'consent 50 mg/L'], ['DN-01', 'bd', 'Dense ash bulk density', 'min 980']], event: 'CAR-04', eventH: 250,
    notes: ['Steam is a third of the cash cost: calciners and distillers use most of it.'] } });

const KilnFlow = makeFlow({ title: 'Lime kilns · four shaft kilns, kiln gas to the CO₂ compressors and the slaker', note: 'kiln values from the DCS; CO₂ from the kiln gas analysers; lime analysis from the LIMS',
  zones: [
    { label: 'SHAFT LIME KILNS · LIMESTONE AND COKE', x: 12, y: 44, w: 916, h: 300, link: false, units: ['LK-01', 'LK-02', 'LK-03', 'LK-04'].map((a, i) => ({ a, kind: 'furnace', label: `Lime kiln ${i + 1}`, vals: [['co2', 'CO₂ in gas'], ['coke', 'Coke rate'], ['top_t', 'Top gas']] })) },
    { label: 'KILN GAS AND LIME', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'CC-01', kind: 'compressor', label: 'CO₂ compressor 1', vals: [['flow', 'Gas flow'], ['p_out', 'Discharge'], ['kw', 'Power']] }, { a: 'CC-02', kind: 'compressor', label: 'CO₂ compressor 2', vals: [['flow', 'Gas flow'], ['p_out', 'Discharge'], ['kw', 'Power']] }, { a: 'SL-01', kind: 'reactor', label: 'Lime slaker', vals: [['ml', 'Milk of lime'], ['cao', 'Active CaO'], ['grit', 'Grit']] }] }],
  side: { title: 'Lime kiln 2', tiles: [['LK-02', 'co2', 'CO₂ in kiln gas', 'normal 40.5 %'], ['LK-02', 'coke', 'Coke rate', 'normal 86 kg/t'], ['LK-02', 'top_t', 'Top gas', 'normal 138 °C'], ['LK-02', 'unburnt', 'Unburnt CaCO₃', 'limit 7 %']], event: 'LK-02', eventH: 250,
    notes: ['Low CO₂ means more gas to compress for the same carbon: compressor power rises too.'] } });

const AmmoniaFlow = makeFlow({ title: 'Ammonia recovery · distillers, absorbers and the distiller waste outfall', note: 'distiller values from the DCS; ammonia in waste from the online analyser; outfall values from the effluent CEMS',
  zones: [
    { label: 'DISTILLERS · FILTER LIQUOR + MILK OF LIME + STEAM', x: 12, y: 44, w: 916, h: 300, link: false, units: ['DS-01', 'DS-02', 'DS-03'].map((a, i) => ({ a, kind: 'column', label: `Distiller ${i + 1}`, vals: [['ml', 'Milk of lime'], ['nh3_waste', 'NH₃ in waste'], ['steam', 'LP steam']] })) },
    { label: 'ABSORBERS AND OUTFALL', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'ABS-01', kind: 'column', label: 'Absorber 1', vals: [['nh3', 'NH₃ in brine'], ['vent', 'Vent NH₃']] }, { a: 'ABS-02', kind: 'column', label: 'Absorber 2', vals: [['nh3', 'NH₃ in brine'], ['vent', 'Vent NH₃']] }, { a: 'DW-01', kind: 'tank', label: 'Settling ponds and outfall', vals: [['nh3n', 'Ammoniacal N'], ['tss', 'TSS'], ['ph', 'pH']] }] }],
  side: { title: 'Distiller 3', tiles: [['DS-03', 'nh3_waste', 'NH₃ in waste', 'normal 34 mg/L'], ['DS-03', 'ml', 'Milk of lime', 'set 48 m³/h'], ['DW-01', 'nh3n', 'Outfall ammoniacal N', 'consent 50 mg/L'], ['ABS-02', 'vent', 'Absorber 2 vent', 'limit 120 ppm']], event: 'DS-03', eventH: 250,
    notes: ['Every tonne of ammonia lost costs about ₹52,000 in make-up and shows up at the outfall.'] } });

const FilterCalcFlow = makeFlow({ title: 'Filtration and calcining · rotary vacuum filters and steam calciners', note: 'filter values from the PLCs; calciner values from the DCS; cake moisture from the LIMS',
  zones: [
    { label: 'ROTARY VACUUM FILTERS', x: 12, y: 44, w: 916, h: 300, link: false, units: ['VF-01', 'VF-02', 'VF-03', 'VF-04'].map((a, i) => ({ a, kind: 'drum', label: `Vacuum filter ${i + 1}`, vals: [['vac', 'Vacuum'], ['moist', 'Cake moisture'], ['wash', 'Wash water']] })) },
    { label: 'STEAM CALCINERS · LIGHT ASH', x: 12, y: 356, w: 916, h: 300, link: false, units: ['CAL-01', 'CAL-02', 'CAL-03'].map((a, i) => ({ a, kind: 'drum', label: `Calciner ${i + 1}`, vals: [['steam_sp', 'Steam / t'], ['out', 'Light ash'], ['nacl', 'NaCl in ash']] })) }],
  side: { title: 'Filter 2 and calciner 2', tiles: [['VF-02', 'moist', 'Cake moisture, VF-02', 'normal 15.5 %'], ['VF-02', 'vac', 'Vacuum, VF-02', 'normal −0.62'], ['CAL-02', 'steam_sp', 'Steam / t, CAL-02', 'normal 1.22'], ['CAL-03', 'steam_sp', 'Steam / t, CAL-03', 'normal 1.22']], event: 'CAL-02', eventH: 250,
    notes: ['Each point of cake moisture costs about 0.05 t of HP steam per tonne of light ash.'] } });

const DenseFlow = makeFlow({ title: 'Densification and dispatch · monohydrate units, silos and packing', note: 'unit values from the DCS; bulk density and fines from the 2-hourly lot check',
  zones: [
    { label: 'DENSE ASH · HYDRATOR AND DRYER', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'DN-01', kind: 'reactor', label: 'Densification 1', vals: [['hyd_t', 'Hydrator'], ['bd', 'Bulk density'], ['fines', 'Fines']] }, { a: 'DN-02', kind: 'reactor', label: 'Densification 2', vals: [['hyd_t', 'Hydrator'], ['bd', 'Bulk density'], ['fines', 'Fines']] }, { a: 'SIL-D', kind: 'silo', label: 'Dense ash silo', vals: [['level', 'Level'], ['bulk', 'Bulk loading']] }] },
    { label: 'LIGHT ASH AND PACKING', x: 12, y: 356, w: 916, h: 300, link: 'material', units: [{ a: 'CAL-01', kind: 'drum', label: 'Calciner 1', vals: [['out', 'Light ash'], ['nacl', 'NaCl']] }, { a: 'SIL-L', kind: 'silo', label: 'Light ash silo', vals: [['level', 'Level'], ['bags', 'Bags / h']] }] }],
  links: [['DN-01', 'SIL-D', 'material']],
  side: { title: 'Dense ash unit 1', tiles: [['DN-01', 'bd', 'Bulk density', 'min 980 kg/m³'], ['DN-01', 'hyd_t', 'Hydrator temperature', 'band 94–104 °C'], ['DN-01', 'fines', 'Fines below 75 µm', 'limit 8 %'], ['DN-02', 'bd', 'Bulk density, unit 2', 'min 980 kg/m³']], event: 'DN-01', eventH: 250,
    notes: ['Glass makers buy dense ash at 1,000 kg/m³ or more; lighter lots go to detergent grade.'] } });

const UtilityFlow = makeFlow({ title: 'Utilities · coal-fired cogeneration, cooling towers and CO₂ compression', note: 'cogeneration and cooling water values from the utility DCS; power from the energy meters',
  zones: [
    { label: 'COGENERATION · 2 BOILERS AND A 40 MW BACK-PRESSURE TURBINE', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'BLR-01', kind: 'boiler', label: 'Boiler 1', vals: [['steam', 'Steam'], ['eff', 'Efficiency'], ['pm', 'Stack PM']] }, { a: 'BLR-02', kind: 'boiler', label: 'Boiler 2', vals: [['steam', 'Steam'], ['eff', 'Efficiency'], ['pm', 'Stack PM']] },
      { a: 'STG-01', kind: 'compressor', label: 'Turbine generator', vals: [['mw', 'Output'], ['lp_p', 'LP header']] }, { a: 'GRID-01', kind: 'transformer', label: '132 kV incomer', vals: [['load', 'Plant load'], ['pf', 'Power factor']] }] },
    { label: 'COOLING TOWERS AND CALCINER GAS COMPRESSOR', x: 12, y: 356, w: 916, h: 300, link: false, units: [...['CTW-01', 'CTW-02', 'CTW-03'].map((a, i) => ({ a, kind: 'fan', label: `Cooling tower ${i + 1}`, vals: [['approach', 'Approach'], ['cold', 'Cold water'], ['fan_kw', 'Fan power']] })), { a: 'CC-03', kind: 'compressor', label: 'CO₂ compressor 3', vals: [['flow', 'Gas'], ['vib', 'Vibration'], ['kw', 'Power']] }] }],
  side: { title: 'Cooling tower 2', tiles: [['CTW-02', 'approach', 'Approach', 'normal 4.3 °C'], ['CTW-02', 'cold', 'Cold water', 'limit 32.5 °C'], ['BLR-01', 'eff', 'Boiler 1 efficiency', 'min 84 %'], ['STG-01', 'mw', 'Turbine output', 'MW']], event: 'CTW-02', eventH: 250,
    notes: ['In May the wet bulb rises about 4 °C: fix the fill and fan before summer.'] } });

/* ---------------- cameras ---------------- */
const PlantCams = makeWall({ title: 'Plant cameras · limestone belt, kiln top, dense ash, outfall, ammonia area and weighbridge',
  cams: [
    { id: 'CAM-LS-02', a: 'LK-02', t: 'co2', scene: 'belt', o: { colour: '#cfc6b4' }, title: 'Limestone belt to kiln 2', loc: 'Kiln 2 skip feed belt', good: 'Size OK', bad: 'Too many fines', det: ['Fines 17 % below 40 mm', 'Size 40–120 mm'], status: () => 'Lot Q-2611 · 17 % below 40 mm (limit 10 %)', force: 'warn' },
    { id: 'CAM-KT-02', a: 'LK-02', t: 'top_t', scene: 'level', o: { colour: '#b9ad98' }, title: 'Kiln 2 top · charge level', loc: 'Kiln 2 charging floor', good: 'Level OK', bad: 'Low charge', det: ['Charge low and uneven', 'Charge level normal'], status: r => `Top gas ${nf(r.v, 0)} °C · charge settles unevenly` },
    { id: 'CAM-DA-01', a: 'DN-01', t: 'bd', scene: 'parts', o: { shape: 'bag', colour: '#eef0f2', mark: '50 kg' }, title: 'Dense ash bagging · unit 1 lots', loc: 'Packing hall line 2', good: 'Bags OK', bad: 'Lot on hold', det: ['Lot DA-1217 on hold', 'Bags sealed and labelled'], status: r => `Bulk density ${nf(r.v, 0)} kg/m³ · lot DA-1217 held` },
    { id: 'CAM-OF-01', a: 'DW-01', t: 'nh3n', scene: 'leak', o: { fluid: '#d8dfe3' }, title: 'Outfall sampling point', loc: 'Settling pond 3 weir', good: 'Clear', bad: 'High ammonia', det: ['Foam at the weir', 'Weir clear'], status: r => `Ammoniacal N ${nf(r.v, 0)} mg/L (consent 50) · TSS in band` },
    { id: 'CAM-AM-01', scene: 'ppe', o: { zone: true }, title: 'Ammonia area · people in the zone', loc: 'Absorber floor', good: 'Zone clear', bad: 'Person in zone', det: ['Person without respirator', 'PPE OK'], status: () => 'Two operators · respirators on · wind from the sea' },
    { id: 'CAM-WB-01', scene: 'vehicle', title: 'Weighbridge · trucks and covers', loc: 'Main gate weighbridge', good: 'Covered', bad: 'Not covered', det: ['Tarpaulin missing', 'GJ14 · covered'], status: () => 'Dense ash truck · 30.2 t · covered' },
  ] });
const LimestoneInspection = makeInspect({ title: 'Limestone inspection · size of every charge to the kilns measured on the belt',
  cam: { id: 'CAM-LS-02', a: 'LK-02', t: 'co2', scene: 'belt', o: { colour: '#cfc6b4' }, title: 'Limestone belt camera · kiln 2', loc: 'Kiln 2 skip feed belt · 52 t/h', good: 'Size OK', bad: 'Too many fines', det: ['Fines 17 % below 40 mm', 'Size 40–120 mm'], force: 'warn' },
  tiles: [['LK-02', 'co2', 'CO₂ in kiln gas', 'normal 40.5 %'], ['LK-02', 'coke', 'Coke rate', 'normal 86 kg/t'], ['LK-02', 'unburnt', 'Unburnt CaCO₃', 'limit 7 %'], ['LK-02', 'top_t', 'Top gas', 'normal 138 °C']],
  defTitle: 'Stone size today', defSub: '% of mass by class',
  defects: [['Below 40 mm (fines)', 17, 10], ['40–80 mm', 46], ['80–120 mm', 31], ['Above 120 mm', 4], ['Clay and dirt lumps', 2]],
  decision: ['Charge OK · kiln 2', 'Screen first · too many fines'],
  stats: [['Stone measured today', ['1,240', 't', 'kiln 2']], ['Fines, lot Q-2611', ['17', '%', 'old lot 8 %', 'bad']], ['Extra coke', ['7.8', 't / day', 'kiln 2', 'warn']], ['Model', ['96.1', '%', 'agreement with sieve test']], ['Image to decision', ['120', 'ms', 'per frame']]],
  how: ['A camera above the kiln feed belt images the stone every second.', 'The model finds the edge of each stone and estimates its size and mass.', 'The size curve of each skip is joined with the kiln CO₂ and coke rate.', 'Fines above 10 % send the agent to the screen and the quarry lot.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'tower-performance': now => ({
    tiles: [{ label: 'NaCl utilisation, plant', value: '74.1', unit: '%', sub: 'target 76 % · was 72.5' }, { label: 'Tower 4 pressure drop', value: '262', unit: 'kPa', sub: 'limit 255', st: 'bad' }, { label: 'Tower 4 utilisation', value: '70.6', unit: '%', sub: 'others 74–75 %', st: 'warn' }, { label: 'Output lost, tower 4', value: '30', unit: 't / day', sub: 'scale on the cooling section' }, { label: 'Value lost', value: '₹8.7', unit: 'lakh / day', sub: '₹29,000 a tonne' }],
    main: { title: 'Pressure drop · tower 4 against the other making towers', sub: 'kPa · 48 h', legend: [['Tower 4', 'bad', 1], ['Other towers, average', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 212, ramp: [0.38, 50], noise: 2, dec: 0 }, b: { base: 219, noise: 2, dec: 0 } }, 'tdp'), unit: 'kPa', dec: 0, yDomain: [190, 270], refs: [{ y: 255, label: 'Wash limit 255', color: 'bad' }], series: [{ key: 'a', name: 'Tower 4', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Carbonation Tower Agent', lines: ['Scale on the tower 4 cooling section grows twice as fast as on the other towers. It sits at the end of the cooling water header, and the water is 1.9 °C warmer since cooling tower 2 lost a fan.', 'Wash tower 4 now, 26 hours early, and put tower 8 to making. Towers 1 and 7 run 8 h longer; both are below 235 kPa.'], facts: [['Tower 4', '58 h · 262 kPa', 'bad'], ['Tower 8', 'washed and ready'], ['Cooling water', '+1.9 °C', 'warn']], actions: ['Tower 8 to making', 'Wash tower 4', 'Balance cooling water'] },
    rows: [[
      { title: 'Utilisation by tower', sub: '% · last titre', kind: 'chart', data: cats(['CAR-01', 'CAR-02', 'CAR-03', 'CAR-04', 'CAR-05', 'CAR-06', 'CAR-07'], [73.9, 75.3, 74.9, 70.6, 75.1, 74.6, 74.2]).map(d => ({ ...d, st: d.v < 72 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [66, 78], refs: [{ y: 76, label: 'Target 76', color: 'bad' }] },
      { title: 'Hours in making at wash', sub: 'last 30 washes · plan 84 h', kind: 'chart', data: cats(['< 60', '60–72', '72–84', '84–90', '> 90'], [3, 4, 9, 12, 2]), unit: 'washes', dec: 0 },
      { title: 'NaCl utilisation by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 72.4, drift: 1.8, noise: 0.15, dec: 1 } }, 'nu'), unit: '%', yDomain: [70, 77] }],
      [{ title: 'Slurry outlet temperature · tower 4 and cooling water', sub: '°C · 5 days', legend: [['Tower 4 outlet', 'bad', 1], ['Cooling water supply', 'main', 1]], kind: 'trend', data: hours(now, 120, { a: { base: 29, ramp: [0.75, 4.6], noise: 0.2, dec: 1 }, b: { base: 30.6, ramp: [0.0, 1.9], noise: 0.15, dec: 1 } }, 'tot'), unit: '°C', dec: 1, yDomain: [27, 35], refs: [{ y: 32, label: 'Outlet limit 32', color: 'bad' }], series: [{ key: 'a', name: 'Tower 4 outlet', color: 'bad' }, { key: 'b', name: 'Cooling water' }] }]],
  }),
  'kiln-performance': now => ({
    tiles: [{ label: 'CO₂, kiln 2', value: '34.8', unit: '%', sub: 'others 40–41 %', st: 'warn' }, { label: 'Coke rate, kiln 2', value: '99', unit: 'kg/t lime', sub: 'normal 86', st: 'bad' }, { label: 'Unburnt CaCO₃, kiln 2', value: '8.6', unit: '%', sub: 'limit 7 %', st: 'bad' }, { label: 'Extra coke', value: '7.8', unit: 't / day', sub: '₹2.1 lakh a day' }, { label: 'Coke per tonne ash', value: '72', unit: 'kg/t', sub: 'target 68' }],
    main: { title: 'CO₂ in kiln gas', sub: '% · 5 days', legend: [['Kiln 2', 'bad', 1], ['Kilns 1, 3, 4 average', 'base', 1]], kind: 'trend', data: hours(now, 120, { a: { base: 40.5, ramp: [0.57, -5.7], noise: 0.3, dec: 1 }, b: { base: 40.6, noise: 0.25, dec: 1 } }, 'kco'), unit: '%', dec: 1, yDomain: [32, 43], refs: [{ y: 37, label: 'Check below 37', color: 'bad' }], series: [{ key: 'a', name: 'Kiln 2', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Lime Kiln Agent', lines: ['Kiln 2 took most of limestone lot Q-2611, with 17 % fines below 40 mm. The charge packs, air channels at the wall and coke burns high in the shaft.', 'Screen the lot at 40 mm before the kiln 2 skip and take 6 % off the kiln 2 air until the charge is coarse again.'], facts: [['Fines, lot Q-2611', '17 % · limit 10', 'bad'], ['Top gas', '171 °C · normal 138'], ['Coke', '+13 kg per tonne lime']], actions: ['Screen at 40 mm', 'Kiln 2 air −6 %', 'Change quarry crusher setting'] },
    rows: [[
      { title: 'CO₂ against fines in the charge', sub: 'kiln 2 · daily, 1 year', kind: 'chart', data: cats(['< 6 %', '6–9 %', '9–12 %', '12–15 %', '> 15 %'], [41.0, 40.4, 39.1, 37.2, 35.0]).map(d => ({ ...d, st: d.v < 37 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [30, 43] },
      { title: 'Coke rate by kiln', sub: 'kg per tonne lime · today', kind: 'chart', data: cats(['LK-01', 'LK-02', 'LK-03', 'LK-04'], [86, 99, 85, 87]).map(d => ({ ...d, st: d.v > 95 ? 'bad' : undefined })), colorBy: true, unit: 'kg/t', dec: 0, yDomain: [70, 105] },
      { title: 'Lime quality · kiln 2', sub: '% · last 10 samples', kind: 'chart', data: cats(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'], { u: [4.1, 4.3, 4.0, 4.6, 5.2, 6.1, 6.9, 7.6, 8.2, 8.6] }), unit: '% CaCO₃', series: [{ key: 'u', name: 'Unburnt CaCO₃', type: 'line' }], refs: [{ y: 7, label: 'Limit 7', color: 'bad' }] }]],
  }),
  'ammonia-balance': now => ({
    tiles: [{ label: 'Ammonia loss today', value: '2.9', unit: 'kg/t', sub: 'month 2.3 · target 1.8', st: 'warn' }, { label: 'NH₃ in waste, DS-03', value: '120', unit: 'mg/L', sub: 'others 32–36', st: 'bad' }, { label: 'Outfall ammoniacal N', value: '52', unit: 'mg/L', sub: 'consent 50', st: 'bad' }, { label: 'Ammonia lost', value: '0.6', unit: 't / day', sub: 'distiller 3' }, { label: 'Cost', value: '₹3.1', unit: 'lakh / day', sub: '₹52,000 a tonne' }],
    main: { title: 'Ammonia in distiller waste', sub: 'mg/L · 48 h', legend: [['Distiller 3', 'bad', 1], ['Distillers 1 and 2', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 34, ramp: [0.63, 86], noise: 2.5, dec: 0 }, b: { base: 34, noise: 2, dec: 0 } }, 'nhw'), unit: 'mg/L', dec: 0, refs: [{ y: 60, label: 'Control limit 60', color: 'bad' }], series: [{ key: 'a', name: 'Distiller 3', color: 'bad' }, { key: 'b', name: 'Distillers 1, 2', color: 'base' }] },
    finding: { agent: 'Ammonia Recovery Agent', lines: ['Milk of lime to the distiller 3 prelimer fell from 48 to 41 m³/h with the valve fully open: grit chokes the valve. Ammonium chloride is not fully split.', 'Flush the line, run the bypass at 48 m³/h and add 2 t/h steam for 4 hours. The outfall is over the consent: tell the environment head.'], facts: [['Milk of lime, DS-03', '41 m³/h · set 48', 'bad'], ['Outfall', '52 mg/L · consent 50', 'bad'], ['Distillers 1, 2', 'normal']], actions: ['Flush the lime line', 'Bypass to 48 m³/h', '+2 t/h steam for 4 h'] },
    rows: [[
      { title: 'Where ammonia is lost', sub: 'kg per tonne soda ash · today', kind: 'rows', data: cats(['Distiller waste', 'Absorber vents', 'Filter washing', 'Leaks and sampling'], [1.6, 0.6, 0.4, 0.3]), unit: 'kg/t', dec: 1 },
      { title: 'Outfall against consent', sub: '% of limit · today', kind: 'rows', data: cats(['Ammoniacal nitrogen', 'Total suspended solids', 'pH (upper)'], [104, 62, 91]).map(d => ({ ...d, st: d.v > 100 ? 'bad' : d.v > 85 ? 'warn' : undefined })), colorBy: true, unit: '%' },
      { title: 'Ammonia loss by month', sub: 'kg/t', kind: 'chart', data: months(now, { v: { base: 2.8, drift: -0.5, noise: 0.06, dec: 1 } }, 'al'), unit: 'kg/t', yDomain: [1.5, 3.2], refs: [{ y: 1.8, label: 'Target 1.8', color: 'bad' }] }]],
  }),
  'steam-energy': now => ({
    tiles: [{ label: 'Steam per tonne ash', value: '3.95', unit: 't/t', sub: 'target 3.7 · was 4.15' }, { label: 'Calciner 2 steam', value: '1.46', unit: 't/t', sub: 'normal 1.22', st: 'bad' }, { label: 'Cake moisture, VF-02', value: '19.8', unit: '%', sub: 'limit 17.5 %', st: 'bad' }, { label: 'Extra steam', value: '240', unit: 't / day', sub: '₹5 lakh a day' }, { label: 'Cooling tower 2 approach', value: '7.4', unit: '°C', sub: 'normal 4.3', st: 'warn' }],
    main: { title: 'Calciner 2 steam per tonne and filter 2 cake moisture', sub: '5 days', legend: [['Steam × 10, t/t', 'main', 1], ['Cake moisture, %', 'bad', 1]], kind: 'trend', data: hours(now, 120, { s: { base: 12.2, ramp: [0.4, 2.4], noise: 0.08, dec: 1 }, m: { base: 15.5, ramp: [0.4, 4.3], noise: 0.25, dec: 1 } }, 'stm'), unit: '', dec: 1, yDomain: [11, 21], series: [{ key: 's', name: 'Steam × 10' }, { key: 'm', name: 'Cake moisture', color: 'bad' }] },
    finding: { agent: 'Steam & Energy Agent', lines: ['The cloth on vacuum filter 2 is blinded: vacuum is down to −0.49 bar(g) and cake moisture is 19.8 %. Calciner 2 boils off the extra water.', 'Wash the cloth with hot water and dilute acid at the shift change and change it in the weekly stop. Move part of the cake to calciner 3 until then.'], facts: [['Vacuum, VF-02', '−0.49 · normal −0.62', 'bad'], ['Extra HP steam', '240 t a day'], ['Steam cost', '₹2,100 a tonne']], actions: ['Wash filter 2 cloth', 'Move cake to calciner 3', 'Cloth change in weekly stop'] },
    rows: [[
      { title: 'Steam use by area', sub: 't per tonne ash · today', kind: 'rows', data: cats(['Distillers', 'Calciners', 'Densification', 'Brine and absorbers', 'Other'], [1.72, 1.31, 0.46, 0.28, 0.18]), unit: 't/t', dec: 2 },
      { title: 'Cooling tower approach', sub: '°C · now', kind: 'chart', data: cats(['CTW-01', 'CTW-02', 'CTW-03'], [4.4, 7.4, 4.9]).map(d => ({ ...d, st: d.v > 6 ? 'bad' : undefined })), colorBy: true, unit: '°C', refs: [{ y: 6, label: 'Limit 6', color: 'bad' }] },
      { title: 'Power per tonne by month', sub: 'kWh/t', kind: 'chart', data: months(now, { v: { base: 128, drift: -7, noise: 1, dec: 0 } }, 'pw'), unit: 'kWh/t', dec: 0, yDomain: [105, 135], refs: [{ y: 115, label: 'Target 115', color: 'bad' }] }]],
  }),
  'product-quality': now => ({
    tiles: [{ label: 'Dense ash bulk density, unit 1', value: '946', unit: 'kg/m³', sub: 'min 980 · glass 1,000', st: 'bad' }, { label: 'Hydrator, unit 1', value: '88', unit: '°C', sub: 'band 94–104', st: 'warn' }, { label: 'Dense ash on hold', value: '380', unit: 't', sub: 'silo bay 2' }, { label: 'Na₂CO₃ purity', value: '99.45', unit: '%', sub: 'min 99.2 %' }, { label: 'Bulk density in spec', value: '95.8', unit: '%', sub: 'target 98.5 %' }],
    main: { title: 'Bulk density by unit', sub: 'kg/m³ · 2-hourly lots · 48 h', legend: [['Unit 1', 'bad', 1], ['Unit 2', 'base', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 1040, ramp: [0.54, -94], noise: 5, dec: 0 }, b: { base: 1040, noise: 5, dec: 0 } }, 'bdn').map((d, i) => ({ ...d, t: now - (23 - i) * 2 * 3600e3 })), unit: 'kg/m³', dec: 0, yDomain: [900, 1080], refs: [{ y: 980, label: 'Min 980', color: 'bad' }, { y: 1000, label: 'Glass 1,000', color: 'warn' }], series: [{ key: 'a', name: 'Unit 1', color: 'bad' }, { key: 'b', name: 'Unit 2', color: 'base' }] },
    finding: { agent: 'Product Quality Agent', lines: ['The unit 1 hydrator runs at 88 °C because jacket steam trap ST-114 failed. The monohydrate crystals grow fine and pack loosely.', 'Change the trap and bring the hydrator back to 98 °C. Re-work the 380 t on hold through unit 2 or sell it as detergent grade.'], facts: [['Hydrator', '88 °C · set 98', 'bad'], ['Fines below 75 µm', '11 % · normal 4'], ['Unit 2', '1,030–1,050 kg/m³']], actions: ['Change trap ST-114', 'Hold lot DA-1217', 'Release after two checks'] },
    rows: [[
      { title: 'Bulk density against hydrator temperature', sub: 'unit 1 · 1 year', kind: 'chart', data: cats(['86–90', '90–94', '94–98', '98–102'], [948, 985, 1028, 1046]).map(d => ({ ...d, st: d.v < 980 ? 'bad' : undefined })), colorBy: true, unit: 'kg/m³', dec: 0, yDomain: [900, 1080] },
      { title: 'Customer complaints by cause', sub: '12 months', kind: 'rows', data: cats(['Low bulk density', 'Dust and fines', 'NaCl high', 'Lumps', 'Bag damage'], [9, 6, 3, 3, 2]), unit: 'count' },
      { title: 'Light and dense ash made', sub: 't per day · 14 days', legend: [['Dense', 'main'], ['Light', 'soft']], kind: 'chart', data: days(now, 14, { d: { base: 1720, noise: 40, dec: 0 }, l: { base: 1180, noise: 40, dec: 0 } }, 'ld').map(r => ({ ...r, name: new Date(r.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })), unit: 't', dec: 0, series: [{ key: 'd', name: 'Dense' }, { key: 'l', name: 'Light', color: 'soft' }] }]],
  }),
  'production-cost': now => ({
    tiles: [{ label: 'Soda ash today', value: '2,905', unit: 't', sub: 'plan 3,000' }, { label: 'Cash cost', value: '₹18,250', unit: 'per t', sub: 'budget ₹17,800', st: 'warn' }, { label: 'Lost today', value: '95', unit: 't', sub: 'tower 4 and filter 2' }, { label: 'Open issues value', value: '₹21', unit: 'lakh / day', sub: '6 open alerts' }, { label: 'Availability', value: '95.0', unit: '%', sub: 'target 96.5 %' }],
    main: { title: 'Soda ash production against plan', sub: 't per day · 30 days', legend: [['Production', 'main'], ['Plan', 'bad', 1]], kind: 'trend', hours: false, data: days(now, 30, { v: { base: 2930, noise: 45, step: [0.9, -40], dec: 0 }, p: { base: 3000, dec: 0 } }, 'pr'), unit: 't', dec: 0, yDomain: [2700, 3100], series: [{ key: 'v', name: 'Production', type: 'bar' }, { key: 'p', name: 'Plan', color: 'bad', type: 'line' }] },
    finding: { agent: 'Steam & Energy Agent', lines: ['Six open issues cost about ₹21 lakh a day: tower 4 scale ₹8.7 lakh, calciner 2 steam ₹5 lakh, distiller 3 ammonia ₹3.1 lakh, kiln 2 coke ₹2.1 lakh and the dense ash re-work.', 'The tower 4 wash and the filter 2 cloth wash give back most of it within a day.'], facts: [['Tower 4 scale', '₹8.7 lakh a day', 'bad'], ['Calciner 2 steam', '₹5 lakh a day', 'warn'], ['Distiller 3 ammonia', '₹3.1 lakh a day', 'warn']], actions: ['Approve tower 4 wash', 'Wash filter 2 cloth', 'Flush distiller 3 lime line'] },
    rows: [[
      { title: 'Cash cost by element', sub: '₹ per tonne · this month', kind: 'rows', data: cats(['Steam and power (coal)', 'Limestone and coke', 'Salt and brine', 'Labour', 'Maintenance', 'Packing and other', 'Overheads', 'Ammonia make-up'], [6400, 3100, 2900, 1300, 1250, 1100, 900, 650]), unit: '₹/t' },
      { title: 'Loss by cause', sub: '₹ lakh · this month', kind: 'rows', data: cats(['Steam above norm', 'Tower scaling and washes', 'Ammonia make-up', 'Coke above norm', 'Dense ash re-work', 'Cooling water limits'], [148, 112, 66, 48, 36, 30]), unit: '₹ lakh' },
      { title: 'Production by month', sub: 'thousand t', kind: 'chart', data: months(now, { v: { base: 84, drift: 4, noise: 1, dec: 1 } }, 'pm'), unit: 'kt', dec: 1, yDomain: [75, 95] }]],
  }),
});

export default {
  'tower-bank': TowerBank, 'plant-flow': PlantFlow, 'lime-kilns': KilnFlow, 'ammonia-recovery': AmmoniaFlow, 'filtration-calcining': FilterCalcFlow, densification: DenseFlow, utilities: UtilityFlow,
  'plant-cameras': PlantCams, 'limestone-inspection': LimestoneInspection, ...boards,
};
