/* Smart Sugar (Krishnamai Sugars & Bioenergy, Kurundwad): mill house tandem, plant and unit flows, camera wall, bag inspection and boards. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend, Equip, Zone, Pipe, Conveyor } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, Tile, LiveTile, HBar, TVal, nf, EventCard, Roll } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, weeks, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- mill house: carrier, shredder, fibrizer and the six-mill tandem ---------------- */
const MILLS = ['MILL-1', 'MILL-2', 'MILL-3', 'MILL-4', 'MILL-5', 'MILL-6'];
/** Share of cane pol extracted by each mill (%). Mill 4 follows its live groove wear. */
const extOf = (i, wear4) => (i === 3 ? Math.max(0.8, 2.6 - (wear4 - 1.6) * 0.33) : [70.5, 14.8, 5.9, 2.6, 1.5, 0.8][i]);

function MillBody({ c }) {
  const m = useMimic(); const wear4 = m.read('MILL-4', 'wear').v ?? 1.6;
  const ext = MILLS.map((_, i) => extOf(i, wear4)); const cum = ext.reduce((a, v, i) => [...a, (a[i - 1] || 0) + v], []);
  const X0 = 352, DX = 96;
  return <g>
    <Title x={16} y={28}>Mill house · cane preparation and six-mill tandem, extraction by mill and bagasse</Title>
    <Zone x={12} y={40} w={916} h={300} label="CANE PREPARATION AND MILLING TANDEM · 10,000 TCD" />
    {/* imbibition water, bagasse and juice */}
    <Pipe pts={[[X0 + 5 * DX + 50, 76], [X0 + 5 * DX, 76], [X0 + 5 * DX, 112]]} kind="water" arrow />
    <text x={X0 + 5 * DX + 46} y={70} textAnchor="end" style={T(9.5, 400, MUT)}>hot imbibition water</text>
    <Pipe pts={[[160, 186], [X0 + 5 * DX + 70, 186], [912, 186], [912, 296]]} kind="material" w={8} arrow />
    <text x={924} y={314} textAnchor="end" style={T(9.5, 400, MUT)}>bagasse to boilers</text>
    <Pipe pts={[[X0 + 5 * DX + 30, 322], [120, 322]]} kind="process" arrow />
    <text x={180} y={314} style={T(9.5, 400, MUT)}>mixed juice to clarification · thin juice back as imbibition</text>
    {/* carrier, shredder, fibrizer */}
    <Equip a="CC-01" x={24} y={150} w={120} h={50} label="Cane carrier"><Conveyor x={24} y={196} len={120} angle={-8} /></Equip>
    <TVal a="CC-01" t="rate" x={84} y={236} anchor="middle" unit />
    {[['SHR-01', 'Shredder', 176], ['FIB-01', 'Fibrizer', 258]].map(([a, l, x]) => <g key={a}>
      <Equip a={a} x={x} y={146} w={58} h={58} label={l}><rect x={x} y={146} width={58} height={58} rx="6" className="m-body" /><rect x={x} y={146} width={58} height={58} rx="6" className="m-edge" /><Roll x={x + 29} y={175} r={18} dur={0.6} /></Equip>
      <TVal a={a} t="kw" x={x + 29} y={236} anchor="middle" unit /></g>)}
    <TVal a="FIB-01" t="pi" x={287} y={252} anchor="middle" unit />
    {MILLS.map((a, i) => { const cx = X0 + i * DX;
      return <g key={a}>
        <Equip a={a} x={cx - 38} y={118} w={76} h={96} label={`Mill ${i + 1}`}>
          <rect x={cx - 38} y={118} width={76} height={96} rx="6" className="m-body" /><rect x={cx - 38} y={118} width={76} height={96} rx="6" className="m-edge" />
          <Roll x={cx} y={150} r={17} dur={2.4} /><Roll x={cx - 20} y={188} r={15} dur={2.4} /><Roll x={cx + 20} y={188} r={15} dur={2.4} />
        </Equip>
        {[['load', 'Load', 0, '%'], ['float', 'Lift', 0, 'mm'], ['wear', 'Wear', 1, 'mm']].map(([t, l, d, u], k) => { const q = m.read(a, t);
          return <text key={t} x={cx} y={252 + k * 17} textAnchor="middle" onClick={() => m.select(a)} style={{ ...T(10.5, 600, q.st === 'bad' ? BAD : q.st === 'warn' ? WARN_T : 'var(--m-text)'), cursor: 'pointer', ...NUM }}>
            <tspan style={T(9.5, 400, MUT)}>{l} </tspan>{nf(q.v, d)}<tspan style={T(9.5, 400, MUT)}> {u}</tspan></text>; })}
      </g>; })}

    {/* extraction by mill */}
    <Panel x={12} y={352} w={600} h={230} title="Extraction by mill" sub="% of cane pol · cumulative on the right" />
    {MILLS.map((a, i) => { const y = 388 + i * 30; const low = i === 3 && ext[3] < 2.2;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={24} y={y + 9} style={T(11, 600)}>Mill {i + 1}</text>
        <HBar x={84} y={y} w={380} h={11} f={Math.sqrt(ext[i] / 72)} col={low ? BAD : 'var(--brand)'} />
        <text x={474} y={y + 10} style={{ ...T(11, 700, low ? BAD : 'var(--m-text)'), ...NUM }}>{nf(ext[i], 1)} %</text>
        <text x={600} y={y + 10} textAnchor="end" style={{ ...T(11, 400, MUT), ...NUM }}>{nf(cum[i], 1)} %</text></g>; })}
    <text x={24} y={572} style={T(9.5, 400, MUT)}>bar length on a square-root scale so the last mills stay visible · mill 4 normal 2.6 %</text>

    <Panel x={624} y={352} w={304} h={230} title="Roller groove wear" sub="mm · limit 4" />
    {MILLS.map((a, i) => { const r = m.read(a, 'wear'); const y = 388 + i * 30; const col = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : 'var(--brand)';
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={636} y={y + 9} style={T(11, 600)}>Mill {i + 1}</text>
        <HBar x={696} y={y} w={160} h={11} f={(r.v ?? 0) / 6} col={col} />
        <line x1={696 + 160 * 4 / 6} x2={696 + 160 * 4 / 6} y1={y - 4} y2={y + 15} style={{ stroke: BAD, strokeDasharray: '3 2' }} />
        <text x={916} y={y + 10} textAnchor="end" style={{ ...T(11, 700, r.st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(r.v, 1)}</text></g>; })}
    <text x={636} y={572} style={T(9.5, 400, MUT)}>laser gauge each weekly stop · arcing every 14 days</text>

    <LiveTile a="MT-01" t="pol_bag" x={940} y={40} w={160} h={62} label="Pol in bagasse" sub="normal 1.95 %" />
    <LiveTile a="MT-01" t="rme" x={1108} y={40} w={160} h={62} label="Reduced mill extraction" sub="target 96.5 %" />
    <LiveTile a="MT-01" t="moist" x={940} y={110} w={160} h={62} label="Bagasse moisture" sub="limit 52 %" />
    <LiveTile a="MT-01" t="imb" x={1108} y={110} w={160} h={62} label="Imbibition" sub="proposed 250 % fibre" />
    <Panel x={940} y={182} w={328} h={400} title="Mill 4 · what the agent sees" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>MILL 4 DRIVE LOAD · 24 H</text>
    <MiniTrend a="MILL-4" t="load" x={952} y={228} w={304} h={44} />
    <text x={952} y={292} style={T(9.5, 700, MUT)}>POL IN BAGASSE · 24 H</text>
    <MiniTrend a="MT-01" t="pol_bag" x={952} y={298} w={304} h={44} />
    {[['Groove wear', `${nf(wear4, 1)} mm against 1.6 mm on mills 3 and 5`], ['Grip', 'load 78 → 64 %, lift 16 → 10 mm'], ['Last arcing', '23 days ago, plan every 14 days'], ['Sugar lost', 'about 10 t a day, ₹3.8 lakh'], ['Action', 'imbibition 250 %, arc in Sunday stop']].map(([k, v], i) =>
      <g key={k}><text x={952} y={368 + i * 42} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={952} y={384 + i * 42} style={T(11, i === 4 ? 650 : 400, i === 3 ? BAD : 'var(--m-text)')}>{v}</text></g>)}
    <EventCard c={c} a="MILL-4" x={12} y={594} w={1256} h={150} n={150} />
  </g>;
}
function MillTandem({ c }) { return <Mimic c={c} w={1280} h={760} note="mill DCS values each second; bagasse pol and moisture from the lab every 2 hours; groove wear from the laser gauge"><MillBody c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Cane to sugar, power and ethanol · mill, boiling house, cogeneration, distillery and ZLD', note: 'DCS and PLC values over OPC UA; lab results from the LIMS; export from the ABT meter',
  zones: [
    { label: 'CANE TO SUGAR · YARD → MILLS → BOILING HOUSE → BAGGING', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'YARD-01', kind: 'conveyor', label: 'Cane yard', vals: [['arrivals', 'Arrivals'], ['queue', 'Vehicles waiting'], ['age', 'Cane age']] },
      { a: 'MT-01', kind: 'roll', label: 'Milling tandem', vals: [['pol_bag', 'Pol in bagasse'], ['rme', 'Mill extraction'], ['imb', 'Imbibition']] }, { a: 'EVAP-01', kind: 'column', label: 'Evaporators', vals: [['steam_cane', 'Steam % cane'], ['brix', 'Syrup brix']] },
      { a: 'PAN-A', kind: 'vessel', label: 'Pans and centrifugals', vals: [['brix', 'A massecuite brix'], ['vac', 'Vacuum']] }, { a: 'BAG-01', kind: 'packer', label: 'Bagging', vals: [['bags', 'Bags / h'], ['wt', 'Bag weight']] }] },
    { label: 'COGENERATION · 30 MW', x: 12, y: 356, w: 450, h: 300, units: [{ a: 'BLR-02', kind: 'boiler', label: 'Boiler 2', vals: [['eff', 'Efficiency'], ['fg', 'Flue gas'], ['steam', 'Steam']] }, { a: 'TG-01', kind: 'compressor', label: 'Turbine generator', vals: [['mw', 'Generation'], ['extr', 'Extraction']] },
      { a: 'GRID-01', kind: 'transformer', label: 'Export · 132 kV', vals: [['export', 'Export'], ['aux', 'Auxiliary']] }] },
    { label: 'DISTILLERY · 120 KLPD AND ZLD', x: 474, y: 356, w: 454, h: 300, units: [{ a: 'FER-3', kind: 'reactor', label: 'Fermenter 3', vals: [['alc', 'Alcohol'], ['va', 'Acidity'], ['temp', 'Temperature']] }, { a: 'DIST-01', kind: 'column', label: 'Distillation', vals: [['prod', 'Spirit'], ['steam', 'Steam / L']] },
      { a: 'IB-01', kind: 'boiler', label: 'Incineration boiler', vals: [['csw', 'Spent wash fired'], ['stock', 'Buffer tank']] }] }],
  side: { title: 'Plant today', tiles: [['MT-01', 'pol_bag', 'Pol in bagasse', 'normal 1.95 %'], ['EVAP-01', 'steam_cane', 'Steam % cane', 'target 41 %'], ['GRID-01', 'export', 'Export', 'PPA 19.5 MW'], ['FER-3', 'alc', 'Fermenter 3 alcohol', 'normal 9.6 %']], event: 'MILL-4', eventH: 250,
    notes: ['Mill 4 wear, evaporator scale and boiler 2 all take power from the export: fix them in the same Sunday stop.'] } });

const BoilingHouse = makeFlow({ title: 'Boiling house · juice clarification, evaporators, pans, crystalliser, centrifugals and sugar house', note: 'DCS values; brix and purity from the lab every 2 hours',
  zones: [
    { label: 'JUICE · HEATING, CLARIFICATION AND EVAPORATION', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MT-01', kind: 'tank', label: 'Mixed juice', vals: [['mj', 'Mixed juice'], ['imb', 'Imbibition']] },
      { a: 'CLR-01', kind: 'vessel', label: 'Heaters and clarifier', vals: [['temp', 'Juice to clarifier'], ['ph', 'Clear juice pH'], ['turb', 'Turbidity']] }, { a: 'EVAP-01', kind: 'column', label: 'Evaporator set (5 bodies)', vals: [['htc', 'Body 1 heat transfer'], ['brix', 'Syrup brix'], ['exh', 'Exhaust steam']] }] },
    { label: 'PANS, CENTRIFUGALS AND SUGAR HOUSE', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'PAN-A', kind: 'vessel', label: 'A pan', vals: [['brix', 'Brix'], ['vac', 'Vacuum']] }, { a: 'PAN-B', kind: 'vessel', label: 'B pan', vals: [['brix', 'Brix'], ['vapour', 'Vapour']] },
      { a: 'CRY-B', kind: 'tank', label: 'B crystalliser', vals: [['temp', 'Exit temp'], ['drop', 'Purity drop']] }, { a: 'CEN-A', kind: 'pot', label: 'A centrifugals', vals: [['cycles', 'Cycles / h'], ['colour', 'Colour']] },
      { a: 'CEN-B', kind: 'pot', label: 'B centrifugals', vals: [['kw', 'Power'], ['purity', 'Molasses purity']] }, { a: 'DRY-01', kind: 'dryer', label: 'Dryer', vals: [['moist', 'Moisture'], ['air', 'Hot air']] }, { a: 'BAG-01', kind: 'packer', label: 'Bagging', vals: [['bags', 'Bags / h'], ['wt', 'Bag weight']] }] }],
  side: { title: 'Evaporator set EVAP-01', tiles: [['EVAP-01', 'htc', 'Body 1 heat transfer', 'clean 1,350'], ['EVAP-01', 'steam_cane', 'Steam % cane', 'target 41 %'], ['EVAP-01', 'brix', 'Syrup brix', 'normal 62 °Bx'], ['EVAP-01', 'exh', 'Exhaust steam', 't/h']], event: 'EVAP-01', eventH: 250,
    notes: ['Thin syrup means the pans boil off more water: steam % cane rises twice.'] } });

const Cogen = makeFlow({ title: 'Cogeneration · bagasse boilers, 30 MW turbine, export to MSEDCL and the incineration boiler', note: 'boiler and turbine DCS; export and import from the ABT meter every 15 minutes',
  zones: [
    { label: 'BAGASSE AND BOILERS', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MT-01', kind: 'conveyor', label: 'Bagasse from mills', vals: [['moist', 'Moisture'], ['pol_bag', 'Pol']] }, { a: 'BLR-01', kind: 'boiler', label: 'Boiler 1', vals: [['eff', 'Efficiency'], ['fg', 'Flue gas'], ['o2', 'O₂ at ID fan']] },
      { a: 'BLR-02', kind: 'boiler', label: 'Boiler 2', vals: [['eff', 'Efficiency'], ['fg', 'Flue gas'], ['o2', 'O₂ at ID fan']] }] },
    { label: 'TURBINE, EXPORT AND DISTILLERY STEAM', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'TG-01', kind: 'compressor', label: 'Turbine generator', vals: [['mw', 'Generation'], ['extr', 'Extraction'], ['vac', 'Condenser']] },
      { a: 'GRID-01', kind: 'transformer', label: 'ABT meter · 132 kV', vals: [['export', 'Export'], ['aux', 'Auxiliary'], ['pf', 'Power factor']] }, { a: 'IB-01', kind: 'boiler', label: 'Incineration boiler', vals: [['steam', 'Steam'], ['pm', 'Stack dust']] }] }],
  side: { title: 'Export against the PPA', tiles: [['GRID-01', 'export', 'Export now', 'PPA 19.5 MW'], ['TG-01', 'mw', 'Generation', 'normal 28.6 MW'], ['BLR-02', 'eff', 'Boiler 2 efficiency', 'normal 68.5 %'], ['BLR-02', 'fg', 'Boiler 2 flue gas', 'limit 180 °C']], event: 'GRID-01', eventH: 250,
    notes: ['Every t/h of steam saved in process gives about 0.15 MW more from the condensing stage.'] } });

const DistilleryZld = makeFlow({ title: 'Distillery and ZLD · molasses, fermentation, distillation, dehydration, MEE and incineration', note: 'distillery DCS; alcohol, acidity and bacteria from the lab every 4 hours; OCEMS to the CPCB server',
  zones: [
    { label: 'MOLASSES AND CONTINUOUS FERMENTATION', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MOL-01', kind: 'tank', label: 'Molasses tank', vals: [['stock', 'Stock'], ['trs', 'TRS']] },
      ...['FER-1', 'FER-2', 'FER-3', 'FER-4'].map((a, i) => ({ a, kind: 'reactor', label: `Fermenter ${i + 1}`, vals: [['alc', 'Alcohol'], ['va', 'Acidity'], ['temp', 'Temperature']] }))] },
    { label: 'DISTILLATION, DEHYDRATION AND SPENT WASH ZLD', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'DIST-01', kind: 'column', label: 'Distillation', vals: [['prod', 'Spirit'], ['strength', 'Strength'], ['ena', 'ENA']] },
      { a: 'DEH-01', kind: 'column', label: 'Molecular sieve', vals: [['flow', 'Fuel ethanol'], ['purity', 'Purity']] }, { a: 'MEE-01', kind: 'hx', label: 'Spent wash MEE', vals: [['feed', 'Feed'], ['solids', 'Solids'], ['econ', 'Steam economy']] },
      { a: 'IB-01', kind: 'boiler', label: 'Incineration boiler', vals: [['csw', 'Fired'], ['stock', 'Buffer tank'], ['pm', 'Stack dust']] }] }],
  side: { title: 'Fermenter 3', tiles: [['FER-3', 'alc', 'Alcohol in wash', 'normal 9.6 %'], ['FER-3', 'va', 'Volatile acidity', 'limit 2,400 ppm'], ['FER-3', 'bact', 'Bacteria', 'limit 10 million/mL'], ['FER-3', 'temp', 'Temperature', 'limit 34 °C']], event: 'FER-3', eventH: 250,
    notes: ['Above 34 °C lactic bacteria grow faster than yeast and eat the sugar.'] } });

/* ---------------- cameras ---------------- */
const SugarCams = makeWall({ title: 'Plant cameras · cane yard, trash at the unloader, mill feed chute, boiler 2 flame, bag print and stack',
  cams: [
    { id: 'CAM-YD-01', a: 'YARD-01', t: 'queue', scene: 'vehicle', title: 'Cane yard · vehicle queue', loc: 'Yard gate 2 · tractors and trucks', good: 'Queue normal', bad: 'Long queue', det: ['Queue above 180', 'Truck MH-09 · 14.2 t'], status: r => `${nf(r.v, 0)} vehicles waiting · about ${nf((r.v ?? 0) * 0.12, 1)} h of cane` },
    { id: 'CAM-UL-01', a: 'YARD-01', t: 'trash', scene: 'belt', o: { colour: '#7b8a3a' }, title: 'Unloader · trash and soil in cane', loc: 'Unloader 1 over the feeder table', good: 'Clean cane', bad: 'Trash high', det: ['Tops and soil 0.81', 'Clean cane 0.93'], status: r => `Trash ${nf(r.v, 1)} % (limit 6) · harvester deduction by slip` },
    { id: 'CAM-CH-01', a: 'CC-01', t: 'rate', scene: 'level', o: { colour: '#9c8a55' }, title: 'Mill 1 feed chute level', loc: 'Donnelly chute, mill 1', good: 'Chute fed', bad: 'Chute low', det: ['Chute low', 'Chute level 68 %'], status: r => `Crush rate ${nf(r.v, 0)} t/h · chute level steady` },
    { id: 'CAM-BF-02', a: 'BLR-02', t: 'eff', scene: 'flame', title: 'Boiler 2 furnace flame', loc: 'Boiler 2 peep hole, grate end', good: 'Flame bright', bad: 'Dark patches', det: ['Dark patches on grate', 'Flame bright and even'], status: r => `Efficiency ${nf(r.v, 1)} % · bagasse wet, dark patches at the grate end` },
    { id: 'CAM-BG-01', a: 'BAG-01', t: 'reject', scene: 'label', o: { text: 'KSB · S-30 · 50 KG', line2: 'SEASON 2026-27' }, title: 'Bag print and stitch', loc: 'Bagging line after the weigher', good: 'Print OK', bad: 'Print fault', det: ['Print smudged', 'Print and stitch OK'], status: r => `Rejects ${nf(r.v, 1)} % · grade and season mark read on each bag` },
    { id: 'CAM-SK-01', a: 'IB-01', t: 'pm', scene: 'smoke', o: { kind: 'stack' }, title: 'Incineration boiler stack', loc: 'Stack camera · 72 m', good: 'No plume', bad: 'Visible plume', det: ['Plume visible', 'No plume'], status: r => `Stack dust ${nf(r.v, 0)} mg/Nm³ (limit 50) · OCEMS online` },
  ] });
const BagInspection = makeInspect({ title: 'Sugar bag inspection · every 50 kg bag checked for seal, print and weight',
  cam: { id: 'CAM-BG-02', a: 'BAG-01', t: 'reject', scene: 'parts', o: { shape: 'bag', colour: '#e9e3d2', mark: '50 kg' }, title: 'Bag camera after the check weigher', loc: 'Bagging line · 930 bags an hour', good: 'Bag OK', bad: 'Reject', det: ['Open stitch 0.86', 'Bag OK 0.97'] },
  tiles: [['BAG-01', 'reject', 'Bags rejected', 'limit 1.5 %'], ['BAG-01', 'wt', 'Bag gross weight', 'band 50.0–50.2 kg'], ['DRY-01', 'moist', 'Sugar moisture', 'limit 0.05 %'], ['CEN-A', 'colour', 'Sugar colour', 'limit 150 IU']],
  defects: [['Open or loose stitch', 41], ['Bag weight under 50 kg', 31], ['Print smudged or missing', 27], ['Torn bag', 12], ['Black particles seen', 6], ['Wet patch', 4]],
  decision: ['Pass · to godown', 'Reject · back to re-bagging'],
  stats: [['Bags today', ['22,300', '', '1,115 t']], ['Rejected', ['0.6', '%', '134 bags']], ['Give-away', ['80', 'g', 'per bag on average']], ['Model', ['98.1', '%', 'agreement with checks']], ['Image to decision', ['45', 'ms', 'per bag']]],
  how: ['A camera images the top and the stitch of each bag after the check weigher.', 'The model marks open stitches, torn bags, print faults and wet patches.', 'The check weigher adds the weight; under 50.0 kg is a reject by law.', 'Each reject keeps its image and the bag time, so the shift can trace the sewing head.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'extraction-recovery': now => ({
    tiles: [{ label: 'Sugar recovery', value: '11.15', unit: '% cane', sub: 'target 11.40' }, { label: 'Pol in bagasse', value: '2.32', unit: '%', sub: 'normal 1.95 %', st: 'bad' }, { label: 'Reduced mill extraction', value: '95.4', unit: '%', sub: 'target 96.5 %', st: 'warn' }, { label: 'Sugar lost to bagasse', value: '10', unit: 't / day', sub: 'extra, from mill 4', st: 'warn' }, { label: 'Value lost', value: '₹3.8', unit: 'lakh / day', sub: 'at ₹3,800 per quintal' }],
    main: { title: 'Pol in final bagasse', sub: '% · 4 days', legend: [['Pol in bagasse', 'main', 1]], kind: 'trend', data: hours(now, 96, { v: { base: 1.95, ramp: [0.02, 0.37], noise: 0.03, dec: 2 } }, 'pb'), unit: '%', dec: 2, yDomain: [1.7, 2.5], refs: [{ y: 2.2, label: 'Limit 2.2', color: 'bad' }] },
    finding: { agent: 'Milling Extraction Agent', lines: ['Mill 4 has lost its grip: groove wear is 5.2 mm and its extraction fell from 2.6 to 1.4 % of cane pol. Pol in bagasse rose from 1.95 to 2.32 %.', 'Raise imbibition to 250 % fibre now and arc mill 4 in the Sunday stop.'], facts: [['Groove wear, mill 4', '5.2 mm · limit 4', 'bad'], ['Mill 4 load', '64 % · normal 78 %'], ['Last arcing', '23 days ago']], actions: ['Imbibition to 250 %', 'Arc mill 4 on Sunday', 'Raise mill 4 hydraulic load 5 %'] },
    rows: [[
      { title: 'Extraction by mills 2 to 6', sub: '% of cane pol · mill 1 gives 70.5 %', kind: 'chart', data: cats(['Mill 2', 'Mill 3', 'Mill 4', 'Mill 5', 'Mill 6'], { v: [14.8, 5.9, 1.4, 1.5, 0.8], n: [14.8, 5.9, 2.6, 1.5, 0.8] }), unit: '%', series: [{ key: 'v', name: 'Now' }, { key: 'n', name: 'Normal', color: 'base' }], legend: [['Now', 'main'], ['Normal', 'base']] },
      { title: 'Groove wear by mill', sub: 'mm · laser gauge', kind: 'rows', data: cats(['Mill 1', 'Mill 2', 'Mill 3', 'Mill 4', 'Mill 5', 'Mill 6'], [1.4, 1.9, 1.6, 5.2, 1.6, 2.1]).map(d => ({ ...d, st: d.v > 4 ? 'bad' : undefined })), colorBy: true, unit: 'mm', dec: 1, refs: [{ y: 4, label: 'Limit 4', color: 'bad' }] },
      { title: 'Sugar losses by stream', sub: '% cane · season to date', kind: 'rows', data: cats(['Bagasse', 'Filter cake', 'B-heavy molasses (to distillery)', 'Undetermined'], [0.62, 0.05, 1.32, 0.18]), unit: '% cane', dec: 2 }],
      [{ title: 'Recovery by week', sub: '% cane · this season', kind: 'chart', data: weeks(now, 10, { v: { base: 10.95, drift: 0.28, noise: 0.05, dec: 2 } }, 'rw'), unit: '%', dec: 2, yDomain: [10.6, 11.5], refs: [{ y: 11.4, label: 'Target 11.40', color: 'bad' }] }]],
  }),
  'steam-economy': now => ({
    tiles: [{ label: 'Steam % cane', value: '43.8', unit: '%', sub: 'target 41 · limit 42.5', st: 'warn' }, { label: 'Body 1 heat transfer', value: '880', unit: 'W/m²K', sub: 'clean 1,350', st: 'warn' }, { label: 'Syrup brix', value: '56.5', unit: '°Bx', sub: 'normal 62' }, { label: 'Extra steam', value: '11', unit: 't/h', sub: 'about 1.6 MW of export' }, { label: 'Cost of extra steam', value: '₹2.1', unit: 'lakh / day', sub: 'at ₹5.40 per kWh' }],
    main: { title: 'Steam % cane', sub: '10 days · since the last cleaning', kind: 'trend', hours: false, data: days(now, 10, { v: { base: 40.8, ramp: [0.4, 3], noise: 0.25, dec: 1 } }, 'sc'), unit: '%', dec: 1, yDomain: [38, 46], refs: [{ y: 42.5, label: 'Limit 42.5', color: 'bad' }, { y: 41, label: 'Target 41', color: 'base' }] },
    finding: { agent: 'Boiling House Steam Agent', lines: ['Scale on bodies 1 and 2 cut heat transfer by a third in 9 days. The set needs 11 t/h more exhaust steam and the syrup leaves at 56.5 °Bx.', 'Clean bodies 1 and 2 in the Sunday stop; raise the body 1 vapour bleed to design until then.'], facts: [['Body 1 heat transfer', '880 W/m²K · clean 1,350', 'warn'], ['Days since cleaning', '9 · plan 10'], ['Exhaust steam', '183 t/h · normal 172']], actions: ['Clean bodies 1–2 on Sunday', 'Vapour bleed to design'] },
    rows: [[
      { title: 'Heat transfer by body', sub: 'W/m²K · now against clean', kind: 'chart', data: cats(['Body 1', 'Body 2', 'Body 3', 'Body 4', 'Body 5'], { v: [880, 760, 720, 540, 310], n: [1350, 1120, 860, 620, 340] }), unit: 'W/m²K', dec: 0, series: [{ key: 'v', name: 'Now' }, { key: 'n', name: 'Clean', color: 'base' }], legend: [['Now', 'main'], ['Clean', 'base']] },
      { title: 'Syrup brix', sub: '°Bx · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 58.4, ramp: [0.1, -2], noise: 0.4, dec: 1 } }, 'sb'), unit: '°Bx', dec: 1, yDomain: [52, 64], refs: [{ y: 58, label: 'Min 58', color: 'bad' }] },
      { title: 'Process steam split', sub: '% of exhaust steam', kind: 'rows', data: cats(['Evaporator body 1', 'Pans (vapour)', 'Juice heaters (vapour)', 'Distillery', 'Deaerator and losses'], [52, 22, 14, 8, 4]), unit: '%' }]],
  }),
  'cogen-export': now => ({
    tiles: [{ label: 'Export now', value: '16.4', unit: 'MW', sub: 'PPA schedule 19.5 MW', st: 'bad' }, { label: 'Month to date', value: '88', unit: '% of contract', sub: 'review below 90 %', st: 'warn' }, { label: 'Generation', value: '25.6', unit: 'MW', sub: 'normal 28.6 MW' }, { label: 'Boiler 2 efficiency', value: '64.3', unit: '%', sub: 'boiler 1 at 67.4 %', st: 'warn' }, { label: 'Export lost', value: '₹4.0', unit: 'lakh / day', sub: 'at ₹5.40 per kWh' }],
    main: { title: 'Export against the PPA schedule', sub: 'MW · 72 h', legend: [['Export', 'main', 1], ['PPA schedule', 'base', 1]], kind: 'trend', data: hours(now, 72, { v: { base: 19.4, ramp: [0.02, -3], noise: 0.25, dec: 1 }, s: { base: 19.5, noise: 0, dec: 1 } }, 'ex'), unit: 'MW', dec: 1, yDomain: [14, 21], series: [{ key: 'v', name: 'Export' }, { key: 's', name: 'PPA schedule', color: 'base' }] },
    finding: { agent: 'Boiler & Cogen Agent', lines: ['Export is 3.1 MW short. Evaporator scale takes 1.6 MW, boiler 2 and wet bagasse take 1.5 MW.', 'The Sunday stop with evaporator cleaning, air heater sealing and mill 4 arcing brings export back above 19 MW.'], facts: [['Gap', '3.1 MW · 74 MWh a day', 'bad'], ['Tariff', '₹5.40 per kWh'], ['Auxiliary load', '9.2 MW · normal']], actions: ['Approve the Sunday stop plan', 'Boiler 2 O₂ to 5.5 %'] },
    rows: [[
      { title: 'Export gap by cause', sub: 'MW', kind: 'rows', data: cats(['Evaporator scaling (process steam)', 'Boiler 2 air heater leak', 'Wet bagasse from mill 4', 'Other'], [1.6, 0.9, 0.5, 0.1]), unit: 'MW', dec: 1 },
      { title: 'Boiler efficiency', sub: '% · 7 days', legend: [['Boiler 1', 'base', 1], ['Boiler 2', 'bad', 1]], kind: 'trend', hours: false, data: days(now, 7, { a: { base: 67.6, noise: 0.25, dec: 1 }, b: { base: 68.5, ramp: [0.55, -4.2], noise: 0.25, dec: 1 } }, 'be'), unit: '%', dec: 1, yDomain: [62, 70], series: [{ key: 'a', name: 'Boiler 1', color: 'base' }, { key: 'b', name: 'Boiler 2', color: 'bad' }] },
      { title: 'Export by month', sub: 'MWh · season and off-season', kind: 'chart', data: months(now, { v: { base: 9800, drift: 2600, noise: 600, dec: 0 } }, 'em', 6), unit: 'MWh', dec: 0 }]],
  }),
  'distillery-performance': now => ({
    tiles: [{ label: 'Spirit production', value: '108', unit: 'KL/day', sub: 'capacity 120', st: 'warn' }, { label: 'Fermentation efficiency', value: '84.6', unit: '%', sub: 'normal 89.2 %', st: 'bad' }, { label: 'Ethanol yield', value: '298', unit: 'L/t', sub: 'normal 312 L/t B-heavy', st: 'warn' }, { label: 'Fermenter 3 alcohol', value: '8.1', unit: '% v/v', sub: 'others 9.5–9.7', st: 'bad' }, { label: 'Ethanol lost', value: '₹6.1', unit: 'lakh / day', sub: 'OMC price ₹60.73 per L' }],
    main: { title: 'Alcohol in wash by fermenter', sub: '% v/v · 48 h', legend: [['Fermenter 3', 'bad', 1], ['Fermenters 1, 2, 4 (average)', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 9.6, ramp: [0.37, -1.5], noise: 0.06, dec: 2 }, b: { base: 9.6, noise: 0.05, dec: 2 } }, 'al'), unit: '% v/v', dec: 2, yDomain: [7.5, 10.2], refs: [{ y: 9, label: 'Min 9', color: 'bad' }], series: [{ key: 'a', name: 'Fermenter 3', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Fermentation Agent', lines: ['Fermenter 3 is contaminated: acidity 3,150 ppm and 21 million bacteria per mL. Its plate cooler is fouled and the wash runs at 34.8 °C.', 'Dose bactericide, drop the pH to 4.2 and change to the standby cooler. Production returns in 24–36 hours.'], facts: [['Volatile acidity', '3,150 ppm · limit 2,400', 'bad'], ['Temperature', '34.8 °C · limit 34', 'bad'], ['Cooler approach', '6 °C · normal 3 °C']], actions: ['Bactericide and pH 4.2', 'Standby cooler on line', 'CIP the fouled cooler'] },
    rows: [[
      { title: 'Fermenter 3 acidity and bacteria', sub: '48 h', legend: [['Acidity (ppm ÷ 100)', 'main', 1], ['Bacteria (million/mL)', 'bad', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 15, ramp: [0.37, 16.5], noise: 0.4, dec: 1 }, b: { base: 3, ramp: [0.37, 18], noise: 0.4, dec: 1 } }, 'ab'), unit: '', dec: 1, series: [{ key: 'a', name: 'Acidity ÷ 100' }, { key: 'b', name: 'Bacteria', color: 'bad' }] },
      { title: 'Ethanol yield by week', sub: 'L per tonne B-heavy molasses', kind: 'chart', data: weeks(now, 10, { v: { base: 308, drift: 6, noise: 1.5, dec: 0 } }, 'ey').map((d, i, a) => (i === a.length - 1 ? { ...d, v: 298, st: 'warn' } : d)), colorBy: true, unit: 'L/t', dec: 0, yDomain: [290, 320], refs: [{ y: 320, label: 'Target 320', color: 'bad' }] },
      { title: 'OMC and ENA supply plan', sub: 'KL · this month', kind: 'rows', data: cats(['Fuel ethanol, OMC allocation', 'Fuel ethanol, lifted', 'ENA, orders', 'ENA, made'], [3200, 2650, 420, 380]), unit: 'KL' }]],
  }),
  'zld-compliance': now => ({
    tiles: [{ label: 'Spent wash fired (ZLD)', value: '99.4', unit: '%', sub: 'target 100 %' }, { label: 'Buffer tank', value: '38', unit: '%', sub: '1.9 days · limit 5 days' }, { label: 'MEE steam economy', value: '4.1', unit: 'kg/kg', sub: 'min 3.6' }, { label: 'Stack dust', value: '38', unit: 'mg/Nm³', sub: 'limit 50' }, { label: 'OCEMS uptime', value: '99.6', unit: '%', sub: 'CPCB server, this month' }],
    main: { title: 'Spent wash made, evaporated and fired', sub: 'm³ per day · 14 days', legend: [['Made', 'main', 1], ['Evaporated in MEE', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 900, step: [0.86, -70], noise: 15, dec: 0 }, b: { base: 895, step: [0.86, -60], noise: 12, dec: 0 } }, 'sw'), unit: 'm³', dec: 0, yDomain: [760, 960], series: [{ key: 'a', name: 'Made' }, { key: 'b', name: 'Evaporated', color: 'soft' }] },
    finding: { agent: 'ZLD & Compliance Agent', lines: ['ZLD holds: the MEE keeps pace with spent wash made and the buffer is at 1.9 days of storage, far from the 5-day limit.', 'Less spent wash comes now because fermenter 3 makes less spirit. No action needed on the ZLD side.'], facts: [['Buffer tank', '38 % · 1.9 days'], ['MEE feed', '37.5 m³/h'], ['Stack dust', '38 mg/Nm³ · limit 50']], actions: ['Keep the weekly MEE tube check'] },
    rows: [[
      { title: 'Buffer tank level', sub: '% · 7 days', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 41, drift: -3, noise: 2, dec: 0 } }, 'bt'), unit: '%', dec: 0, yDomain: [0, 100], refs: [{ y: 80, label: 'Limit 80 %', color: 'bad' }] },
      { title: 'Stack and effluent against consent', sub: '% of limit · this month', kind: 'rows', data: cats(['Incineration boiler dust', 'Bagasse boiler 1 dust', 'Bagasse boiler 2 dust', 'Condensate polishing COD'], [76, 58, 64, 42]).map(d => ({ ...d, st: d.v > 70 ? 'warn' : undefined })), colorBy: true, unit: '%' },
      { title: 'MEE steam economy by week', sub: 'kg water per kg steam', kind: 'chart', data: weeks(now, 8, { v: { base: 4.0, drift: 0.12, noise: 0.05, dec: 2 } }, 'me'), unit: '', dec: 2, yDomain: [3.4, 4.4], refs: [{ y: 3.6, label: 'Min 3.6', color: 'bad' }] }]],
  }),
  'cane-supply': now => ({
    tiles: [{ label: 'Cane crushed today', value: '9,840', unit: 't', sub: 'plan 10,000' }, { label: 'Cane age', value: '26', unit: 'h', sub: 'cut to crush · target under 24' }, { label: 'Trash in cane', value: '4.2', unit: '%', sub: 'limit 6 %' }, { label: 'Vehicles in yard', value: '85', unit: '', sub: 'about 10 h of cane' }, { label: 'Season to date', value: '7.4', unit: 'lakh t', sub: 'day 74 of about 150' }],
    main: { title: 'Cane arrivals and crush rate', sub: 't/h · 48 h', legend: [['Arrivals', 'soft', 1], ['Crush', 'main', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 420, noise: 30, cycle: 40, dec: 0 }, c: { base: 412, noise: 6, dec: 0 } }, 'ca'), unit: 't/h', dec: 0, yDomain: [320, 500], series: [{ key: 'a', name: 'Arrivals', color: 'soft' }, { key: 'c', name: 'Crush' }] },
    finding: { agent: 'Cane & Recovery Agent', lines: ['Cane that waits more than 36 hours after cutting loses about 0.2 points of recovery. Today 14 % of the cane is older than 30 hours.', 'Hold harvest slips at the present rate; the yard has about 10 hours of cane.'], facts: [['Cane older than 30 h', '14 %', 'warn'], ['Yard stock', 'about 10 h'], ['Trash, circle 7', '6.4 %', 'warn']], actions: ['Keep the slip rate', 'Notice to circle 7 harvesters'] },
    rows: [[
      { title: 'Recovery against cane age', sub: '% cane · this season', kind: 'chart', data: cats(['< 18 h', '18–24 h', '24–30 h', '30–36 h', '> 36 h'], [11.42, 11.31, 11.16, 10.98, 10.74]).map(d => ({ ...d, st: d.v < 11 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 2, yDomain: [10.4, 11.6] },
      { title: 'Trash by cane circle', sub: '% · last 7 days', kind: 'rows', data: cats(['Circle 7 · Jaysingpur', 'Circle 3 · Shirol', 'Circle 5 · Kurundwad', 'Circle 2 · Nandani', 'Circle 9 · Udgaon'], [6.4, 4.8, 4.1, 3.6, 3.2]).map(d => ({ ...d, st: d.v > 6 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 },
      { title: 'Vehicles waiting by hour of day', sub: 'average · 7 days', kind: 'heat', rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], cols: Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, '0')}`), values: grid(7, 12, { base: 80, noise: 25, hot: [[1, 5, 60], [2, 5, 55], [4, 6, 70], [5, 4, 40]], seed: 'yq' }), max: 180, unit: '', label: 40 }]],
  }),
});

export default {
  'mill-tandem': MillTandem, 'plant-flow': PlantFlow, 'boiling-house': BoilingHouse, cogen: Cogen, 'distillery-zld': DistilleryZld,
  'sugar-cameras': SugarCams, 'bag-inspection': BagInspection, ...boards,
};
