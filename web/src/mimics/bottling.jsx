/* Smart Bottling (Deccan Springs Beverages, Pashamylaram; company and brand invented, demo data): filler valve map, plant and unit flows,
   line cameras, the full bottle inspector and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, Tile, LiveTile, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- filler valve model: 80 valves, valves 23–27 fill low as the underfill event grows ---------------- */
const NV = 80; const LOW = { 23: 12, 24: 15, 25: 18, 26: 16, 27: 13 };
/** Mean fill of a valve (ml) for the live underfill share. */
function valveFill(n, under) {
  const f = Math.max(0, Math.min(1, ((under ?? 2.8) - 0.3) / 2.5));
  return 601.2 + 3.6 * R(`vf${n}`) - (LOW[n] ? LOW[n] * f : 0);
}
const vSt = v => (v < 592 ? 'bad' : v < 597 ? 'warn' : 'good');
const vCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');

function Valves({ c }) {
  const m = useMimic(); const under = m.read('FIL-P1', 'under').v; const fills = Array.from({ length: NV }, (_, i) => valveFill(i + 1, under));
  const CX = 262, CY = 276, RR = 160; const low = fills.map((v, i) => ({ n: i + 1, v })).filter(x => x.v < 597).sort((a, b) => a.v - b.v);
  const pos = i => { const a = -Math.PI / 2 + (i / NV) * Math.PI * 2; return [CX + RR * Math.cos(a), CY + RR * Math.sin(a)]; };
  return <g>
    <Title x={16} y={28}>PET line 1 filler · mean fill of each of the 80 valves from the full bottle inspector</Title>
    <rect x={12} y={40} width={916} height={444} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={62} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>FILL BY VALVE · LAST 30 MINUTES · 600 ML DECLARED</text>
    <g onClick={() => m.select('FIL-P1')} style={{ cursor: 'pointer' }}>
      <circle cx={CX} cy={CY} r={RR + 22} style={{ fill: 'none', stroke: 'var(--m-eq-2)', strokeWidth: 30 }} />
      <circle cx={CX} cy={CY} r={RR - 34} style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
      <text x={CX} y={CY - 18} textAnchor="middle" style={T(13, 700)}>Filler bowl FIL-P1</text>
      <text x={CX} y={CY + 2} textAnchor="middle" style={{ ...T(11, 400, MUT), ...NUM }}>80 valves · {nf(m.read('FIL-P1', 'speed').v, 0)} bph</text>
      <text x={CX} y={CY + 22} textAnchor="middle" style={{ ...T(11, 400, MUT), ...NUM }}>mean fill {nf(m.read('FIL-P1', 'fill').v, 1)} ml</text>
      <text x={CX} y={CY + 42} textAnchor="middle" style={{ ...T(11, 700, under > 1 ? BAD : 'var(--m-text)'), ...NUM }}>underfill rejects {nf(under, 1)} %</text>
      {fills.map((v, i) => { const [x, y] = pos(i); const st = vSt(v); const n = i + 1;
        return <g key={i}><circle cx={x} cy={y} r={st === 'good' ? 6 : 7.5} style={{ fill: vCol(st), stroke: st === 'good' ? 'var(--m-edge)' : 'none', strokeWidth: 0.6 }} />
          {(n % 5 === 0 || LOW[n]) && (() => { const a = -Math.PI / 2 + (i / NV) * Math.PI * 2; return <text x={CX + (RR + 22) * Math.cos(a)} y={CY + (RR + 22) * Math.sin(a) + 3.5} textAnchor="middle" style={{ ...T(8.5, LOW[n] ? 700 : 400, LOW[n] ? BAD : MUT), ...NUM }}>{n}</text>; })()}</g>; })}
    </g>
    <text x={26} y={474} style={T(9.5, 400, MUT)}>infeed star wheel ← · → outfeed to capper</text>
    <circle cx={500} cy={448} r={6} style={{ fill: 'var(--m-eq-3)' }} /><text x={512} y={452} style={T(9.5, 400, MUT)}>601–605 ml</text>
    <circle cx={590} cy={448} r={6} style={{ fill: WARN }} /><text x={602} y={452} style={T(9.5, 400, MUT)}>592–597 ml</text>
    <circle cx={680} cy={448} r={6} style={{ fill: BAD }} /><text x={692} y={452} style={T(9.5, 400, MUT)}>below 592 ml · Legal Metrology limit 585 ml</text>

    <Panel x={478} y={74} w={438} h={348} title="Valves 23–27 · what the agent sees" />
    {[['Fill on these valves', low.length ? `${low.map(x => nf(x.v, 0)).join(', ')} ml` : 'all valves in band'], ['Other 75 valves', '601–605 ml'], ['Snift camera', 'foam at the snift on valves 23–27'], ['Counter-pressure', '2.9 bar on the bowl · normal'],
      ['Tulip seals', 'one kit, fitted in the PM on 14 November'], ['Cause', 'Worn centring tulip seals'], ['Action', 'Change 5 seals at the next CIP stop · 25 min']].map(([k, v], i) =>
      <g key={k}><text x={492} y={110 + i * 44} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={492} y={126 + i * 44} style={T(11.5, i >= 5 ? 650 : 400, i === 5 ? BAD : 'var(--m-text)')}>{v}</text></g>)}

    <LiveTile a="FIL-P1" t="under" x={940} y={40} w={160} h={62} label="Underfill rejects" sub="normal 0.3 %" />
    <LiveTile a="FIL-P1" t="fill" x={1108} y={40} w={160} h={62} label="Mean fill, all valves" sub="band 597–609 ml" />
    <LiveTile a="FIL-P1" t="oee" x={940} y={110} w={160} h={62} label="Line 1 OEE" sub="target 80 %" />
    <Tile x={1108} y={110} w={160} h={62} label="Valves below 597 ml" value={low.length} unit="of 80" sub="valves 23–27" st={low.length ? 'bad' : 'good'} />
    <Panel x={940} y={182} w={328} h={302} title="Lowest valves" sub="mean fill, last 30 minutes" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>VALVE</text><text x={1020} y={222} style={T(9.5, 700, MUT)}>ML</text><text x={1080} y={222} style={T(9.5, 700, MUT)}>REJECTS / 30 MIN</text>
    {fills.map((v, i) => ({ n: i + 1, v })).sort((a, b) => a.v - b.v).slice(0, 9).map((x, i) => { const y = 244 + i * 25; const st = vSt(x.v);
      return <g key={x.n} onClick={() => m.select('FIL-P1')} style={{ cursor: 'pointer' }}>
        <text x={952} y={y} style={{ ...T(11, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>V-{String(x.n).padStart(2, '0')}</text>
        <text x={1020} y={y} style={{ ...T(11, 700), ...NUM }}>{nf(x.v, 1)}</text>
        <text x={1080} y={y} style={{ ...T(11), ...NUM }}>{st === 'good' ? 0 : Math.round(Math.max(0, 597 - x.v) * 7.5)}</text></g>; })}
    <text x={952} y={474} style={T(9.5, 400, MUT)}>225 bottles per valve each 30 minutes</text>

    <Panel x={12} y={496} w={1256} h={98} title="Mean fill by valve" sub="ml · valves 1–80 · bars below 597 ml in colour" />
    {[585, 597].map(v => { const y = 584 - (v - 580) * 2.4; return <g key={v}><line x1={52} x2={1256} y1={y} y2={y} style={{ stroke: v === 585 ? BAD : 'var(--m-eq-3)', strokeDasharray: '4 3' }} /><text x={46} y={y + 3} textAnchor="end" style={{ ...T(9, 400, v === 585 ? BAD : MUT), ...NUM }}>{v}</text></g>; })}
    {fills.map((v, i) => { const st = vSt(v); const h = Math.max(1, (v - 580) * 2.4); return <rect key={i} x={56 + i * 15} y={584 - h} width={11} height={h} style={{ fill: st === 'good' ? 'var(--brand)' : vCol(st), opacity: st === 'good' ? 0.55 : 1 }} />; })}
    <EventCard c={c} a="FIL-P1" x={12} y={606} w={1256} h={140} n={150} />
  </g>;
}
function FillerValves({ c }) { return <Mimic c={c} w={1280} h={760} note="the full bottle inspector reads the fill height of every bottle and tags it with its valve number; values are demo data for an invented bottler"><Valves c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Bottling plant · water and syrup to filled packs (Deccan Springs Beverages is an invented company; all values are demo data)', note: 'SCADA and line PLC values over OPC UA; lab results from the LIMS',
  zones: [
    { label: 'WATER, SYRUP AND CARBONATION', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'RO-01', kind: 'column', label: 'RO unit', vals: [['perm', 'Permeate'], ['tds', 'TDS']] }, { a: 'SDT-01', kind: 'tank', label: 'Sugar dissolver', vals: [['brix', 'Brix'], ['loss', 'Sugar loss']] },
      { a: 'FSP-01', kind: 'hx', label: 'Flash pasteuriser', vals: [['temp', 'Hold temp'], ['hold', 'Hold time']] }, { a: 'SYT-01', kind: 'tank', label: 'Finished syrup', vals: [['brix', 'Brix'], ['yield', 'Yield']] },
      { a: 'CRB-P1', kind: 'vessel', label: 'Carbonator PET 1', vals: [['co2', 'CO₂'], ['brix', 'Brix'], ['temp', 'Product temp']] }] },
    { label: 'PACKING LINES', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'BLW-P1', kind: 'press', label: 'Blow moulder', vals: [['thin', 'Thin-wall rejects'], ['pf_t', 'Preform temp']] }, { a: 'FIL-P1', kind: 'filler', label: 'PET filler', vals: [['under', 'Underfill'], ['oee', 'OEE'], ['speed', 'Speed']] },
      { a: 'BW-R2', kind: 'vessel', label: 'Bottle washer', vals: [['naoh', 'Caustic'], ['temp', 'Bath temp']] }, { a: 'FIL-R2', kind: 'filler', label: 'Glass filler', vals: [['oee', 'OEE'], ['under', 'Underfill']] }, { a: 'FIL-C3', kind: 'filler', label: 'Can filler', vals: [['oee', 'OEE'], ['under', 'Low fill']] }] }],
  side: { title: 'Plant today', tiles: [['FIL-P1', 'under', 'Underfill, PET 1', 'normal 0.3 %'], ['CRB-P1', 'co2', 'CO₂ in drink', 'spec 3.45–3.80'], ['WTR-01', 'wur', 'Water use ratio', 'normal 2.05 L/L'], ['BW-R2', 'naoh', 'Washer caustic', 'min 2.0 %']], event: 'FIL-P1', eventH: 250,
    notes: ['Six open problems: underfill, thin walls, low CO₂, rinser water, HP air leaks and washer caustic.'] } });

const WaterSyrup = makeFlow({ title: 'Water treatment and syrup room · multimedia filter, RO, chlorination, UV, dissolver, pasteuriser and syrup tanks', note: 'water and syrup values from the process SCADA; Brix and TDS confirmed by the lab',
  zones: [
    { label: 'WATER TREATMENT · 90 M³/H', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'WTR-01', kind: 'pump', label: 'Raw water', vals: [['intake', 'Intake'], ['wur', 'Water ratio']] }, { a: 'MMF-01', kind: 'vessel', label: 'Multimedia filter', vals: [['dp', 'ΔP'], ['ntu', 'Turbidity']] },
      { a: 'RO-01', kind: 'column', label: 'RO unit', vals: [['perm', 'Permeate'], ['rec', 'Recovery'], ['tds', 'TDS']] }, { a: 'CHL-01', kind: 'vessel', label: 'Chlorine and carbon', vals: [['cl2_in', 'Cl₂ dosed'], ['cl2_out', 'Cl₂ after carbon']] }, { a: 'UV-01', kind: 'tank', label: 'UV and treated water', vals: [['int', 'UV intensity'], ['hrs', 'Lamp hours']] }] },
    { label: 'SYRUP ROOM', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'SDT-01', kind: 'reactor', label: 'Sugar dissolver', vals: [['brix', 'Brix'], ['temp', 'Temp'], ['loss', 'Sugar loss']] }, { a: 'FSP-01', kind: 'hx', label: 'Flash pasteuriser', vals: [['temp', 'Hold temp'], ['hold', 'Hold time'], ['out', 'Outlet']] },
      { a: 'SYT-01', kind: 'tank', label: 'Syrup tank 1 · cola', vals: [['brix', 'Brix'], ['level', 'Level'], ['yield', 'Yield']] }, { a: 'SYT-02', kind: 'tank', label: 'Syrup tank 2 · orange', vals: [['brix', 'Brix'], ['level', 'Level']] }] }],
  side: { title: 'Water and syrup', tiles: [['WTR-01', 'wur', 'Water use ratio', 'normal 2.05 L/L'], ['RO-01', 'tds', 'Permeate TDS', 'limit 80 ppm'], ['SDT-01', 'loss', 'Sugar loss', 'target 0.5 %'], ['SYT-01', 'yield', 'Syrup yield', 'target 99.3 %']], event: 'WTR-01', eventH: 250,
    notes: ['Treated water is chlorinated, then the carbon filter takes the chlorine out before the syrup room and blenders.'] } });

const PetLine = makeFlow({ title: 'PET line 1 · blow moulder, rinser, filler, capper, labeller, coder, shrink wrapper and palletiser', note: 'line PLC values; fill, cap, label and code faults from the line cameras',
  zones: [
    { label: 'BLOW, RINSE, FILL AND CAP · 36,000 BPH', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'BLW-P1', kind: 'press', label: 'Blow moulder', vals: [['pf_t', 'Preform temp'], ['thin', 'Thin-wall rejects'], ['air', 'HP air']] }, { a: 'RIN-P1', kind: 'machine', label: 'Rinser', vals: [['water', 'Rinse water'], ['press', 'Nozzle pressure']] },
      { a: 'FIL-P1', kind: 'filler', label: 'Filler · 80 valves', vals: [['under', 'Underfill'], ['fill', 'Mean fill'], ['speed', 'Speed']] }, { a: 'CAP-P1', kind: 'machine', label: 'Capper', vals: [['torque', 'Torque'], ['rej', 'Cap rejects']] }] },
    { label: 'LABEL, CODE, PACK AND PALLETISE', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'LAB-P1', kind: 'labeller', label: 'Labeller', vals: [['speed', 'Speed'], ['rej', 'Rejects']] }, { a: 'COD-P1', kind: 'machine', label: 'Laser coder', vals: [['rej', 'Code rejects'], ['stops', 'Stops']] },
      { a: 'SHR-P1', kind: 'packer', label: 'Shrink wrapper', vals: [['speed', 'Speed'], ['stops', 'Stops']] }, { a: 'PAL-P1', kind: 'robot', label: 'Palletiser', vals: [['speed', 'Speed'], ['stops', 'Stops']] }] }],
  side: { title: 'PET line 1', tiles: [['FIL-P1', 'oee', 'Line OEE', 'target 80 %'], ['FIL-P1', 'under', 'Underfill rejects', 'normal 0.3 %'], ['BLW-P1', 'thin', 'Thin-wall rejects', 'normal 0.25 %'], ['RIN-P1', 'water', 'Rinser water', 'normal 4.5 m³/h']], event: 'BLW-P1', eventH: 250,
    notes: ['Thin bottles from a cold oven zone also burst at the filler and add to the filler stops.'] } });

const BlendGlassCan = makeFlow({ title: 'CO₂, blending and carbonation · glass line 2 and can line 3', note: 'Brix and CO₂ meters in line on each blender; washer titrations from the lab every 4 hours',
  zones: [
    { label: 'CO₂ AND BLENDER-CARBONATORS', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'CO2-01', kind: 'tank', label: 'CO₂ tank 30 t', vals: [['level', 'Level'], ['purity', 'Purity'], ['use', 'CO₂ use']] }, { a: 'CRB-P1', kind: 'vessel', label: 'Carbonator PET 1', vals: [['co2', 'CO₂'], ['brix', 'Brix'], ['temp', 'Product temp']] },
      { a: 'CRB-R2', kind: 'vessel', label: 'Carbonator glass 2', vals: [['co2', 'CO₂'], ['brix', 'Brix'], ['temp', 'Product temp']] }, { a: 'CRB-C3', kind: 'vessel', label: 'Carbonator can 3', vals: [['co2', 'CO₂'], ['brix', 'Brix'], ['temp', 'Product temp']] }] },
    { label: 'GLASS LINE 2 · 300 ML RETURNABLE   ·   CAN LINE 3 · 300 ML', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'BW-R2', kind: 'vessel', label: 'Bottle washer', vals: [['naoh', 'Caustic'], ['temp', 'Bath'], ['water', 'Final rinse']] }, { a: 'EBI-R2', kind: 'machine', label: 'Empty inspector', vals: [['rej', 'Rejects'], ['rate', 'Rate']] },
      { a: 'FIL-R2', kind: 'filler', label: 'Glass filler', vals: [['oee', 'OEE'], ['under', 'Underfill']] }, { a: 'CRN-R2', kind: 'machine', label: 'Crowner', vals: [['rej', 'Rejects']] }, { a: 'FIL-C3', kind: 'filler', label: 'Can filler', vals: [['oee', 'OEE'], ['under', 'Low fill']] }, { a: 'SEA-C3', kind: 'machine', label: 'Seamer', vals: [['seam', 'Seam OK'], ['rej', 'Rejects']] }] }],
  side: { title: 'Carbonation and washer', tiles: [['CRB-P1', 'co2', 'CO₂, PET 1', 'spec 3.45–3.80 vol'], ['CRB-P1', 'temp', 'Product temp, PET 1', 'max 6 °C'], ['BW-R2', 'naoh', 'Washer caustic', 'band 2.0–3.0 %'], ['EBI-R2', 'rej', 'Empty bottle rejects', 'normal 1.6 %']], event: 'CRB-P1', eventH: 250,
    notes: ['Warm product takes less CO₂: at 9 °C the drink holds about 0.3 volumes less than at 4 °C.'] } });

const Utilities = makeFlow({ title: 'Utilities · 40 bar and 7 bar air, glycol chillers, CIP and ETP', note: 'energy, air and water meters over Modbus TCP; ETP results from the lab',
  zones: [
    { label: 'COMPRESSED AIR AND REFRIGERATION', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'HPC-01', kind: 'compressor', label: 'HP compressor 1', vals: [['kw', 'Power'], ['leak', 'Leaks'], ['spec', 'Specific power']] }, { a: 'HPC-02', kind: 'compressor', label: 'HP compressor 2', vals: [['kw', 'Power'], ['press', 'Pressure']] },
      { a: 'LPC-01', kind: 'compressor', label: 'LP compressor', vals: [['kw', 'Power'], ['press', 'Header']] }, { a: 'CH-01', kind: 'fan', label: 'Glycol chiller 1', vals: [['sup', 'Glycol supply'], ['kw', 'Power'], ['cop', 'COP']] }, { a: 'CH-02', kind: 'fan', label: 'Glycol chiller 2', vals: [['sup', 'Glycol supply'], ['kw', 'Power'], ['cop', 'COP']] }] },
    { label: 'CIP, ETP AND POWER', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'CIP-01', kind: 'tank', label: 'CIP station', vals: [['ret_t', 'Return temp'], ['cond', 'Conductivity'], ['time', 'Cycle time']] }, { a: 'ETP-01', kind: 'tank', label: 'ETP', vals: [['flow', 'Flow'], ['cod', 'Treated COD'], ['ph', 'pH']] },
      { a: 'GRID-01', kind: 'transformer', label: '33 kV incomer', vals: [['load', 'Load'], ['pf', 'PF']] }] }],
  side: { title: 'Air and cold', tiles: [['HPC-01', 'leak', 'HP air leaks', 'audit 12 %'], ['HPC-01', 'spec', 'Specific power', 'kW per Nm³/min'], ['CH-02', 'sup', 'Glycol supply, CH-02', 'normal 1 °C'], ['ETP-01', 'cod', 'Treated COD', 'consent 250 mg/L']], event: 'HPC-01', eventH: 250,
    notes: ['HP air for the blow moulder is the largest power user in the plant: every leak runs a 290 kW compressor longer.'] } });

/* ---------------- cameras ---------------- */
const LineCams = makeWall({ title: 'Line cameras · full bottle, preform, empty bottle, caps, date code and rinser',
  cams: [
    { id: 'CAM-FBI-P1', a: 'FIL-P1', t: 'under', scene: 'bottles', o: { liquid: '#5a2a14' }, title: 'Full bottle inspector · PET line 1', loc: 'Filler outfeed · every bottle', good: 'Fill OK', bad: 'Underfill', det: ['Low fill · valve 25 · 586 ml', 'Fill height OK'], status: r => `Underfill rejects ${nf(r.v, 1)} % · valves 23–27 low` },
    { id: 'CAM-PF-P1', a: 'BLW-P1', t: 'pf_t', scene: 'thermalShell', o: { at: 0.45 }, title: 'Preform thermal · oven exit', loc: 'Blow moulder oven exit', good: 'Preform even', bad: 'Cold band', det: ['Cold band 40–55 mm · zone 3', 'Preform even'], status: r => `Preform ${nf(r.v, 0)} °C (band 105–112) · 2 lamps out in zone 3`, force: 'warn' },
    { id: 'CAM-EBI-R2', a: 'EBI-R2', t: 'rej', scene: 'parts', o: { shape: 'can', colour: '#3f7a4a' }, title: 'Empty bottle inspector · glass line 2', loc: 'After the bottle washer', good: 'Bottle clean', bad: 'Dirty bottle', det: ['Residue on base 0.91', 'Clean bottle 0.97'], status: r => `Rejects ${nf(r.v, 1)} % (normal 1.6) · base residue up` },
    { id: 'CAM-CAP-P1', a: 'CAP-P1', t: 'rej', scene: 'parts', o: { shape: 'can', colour: '#c8302a' }, title: 'Cap camera · PET line 1', loc: 'Capper outfeed', good: 'Cap OK', bad: 'Cap skew', det: ['Cap skew 0.84', 'Cap seated'], status: r => `Cap rejects ${nf(r.v, 2)} % · torque in band` },
    { id: 'CAM-COD-P1', a: 'COD-P1', t: 'rej', scene: 'label', o: { text: 'BEST BEFORE 06/27 · L1 B4471' }, title: 'Date code reader · PET line 1', loc: 'After the laser coder', good: 'Code read', bad: 'Code missing', det: ['Code missing', 'Code read · L1 B4471'], status: r => `Code rejects ${nf(r.v, 2)} % · all codes read this hour` },
    { id: 'CAM-RIN-P1', a: 'RIN-P1', t: 'water', scene: 'leak', o: { fluid: '#4fa3c7' }, title: 'Rinser floor · water with line stopped', loc: 'Below the PET rinser', good: 'Floor dry', bad: 'Water running', det: ['Spray on with no bottle', 'Floor dry'], status: r => `Rinser water ${nf(r.v, 1)} m³/h (normal 4.5) · sprays during stops` },
  ] });
const FillInspection = makeInspect({ title: 'Full bottle inspector · fill height, cap and burst on every PET bottle',
  cam: { id: 'CAM-FBI-P1', a: 'FIL-P1', t: 'under', scene: 'bottles', o: { liquid: '#5a2a14' }, title: 'Full bottle inspector', loc: 'Filler outfeed · 36,000 bottles an hour', good: 'Fill OK', bad: 'Underfill', det: ['Low fill · valve 25 · 586 ml', 'Fill height OK'] },
  tiles: [['FIL-P1', 'under', 'Underfill rejects', 'normal 0.3 %'], ['FIL-P1', 'fill', 'Mean fill', 'band 597–609 ml'], ['CAP-P1', 'rej', 'Cap rejects', 'limit 0.5 %'], ['BLW-P1', 'thin', 'Thin-wall rejects', 'normal 0.25 %']],
  defects: [['Underfill', 420, 120], ['Thin wall or burst', 240, 90], ['Cap skew or high cap', 64], ['Label faults', 88], ['Date code missing', 31], ['Foreign bottle', 12]],
  decision: ['Pass · fill in band', 'Reject · underfill on valves 23–27'],
  stats: [['Bottles today', ['5.8', 'lakh', '348 kL']], ['Underfill', ['2.8', '%', 'normal 0.3 %', 'bad']], ['Low valves', ['5', 'of 80', '23–27', 'bad']], ['Model', ['99.6', '%', 'agreement with lab check']], ['Image to decision', ['12', 'ms', 'per bottle']]],
  how: ['A light curtain and camera read the fill height of every bottle at the filler outfeed.', 'Each bottle keeps its filler valve and capping head number from the shift register.', 'Bottles below 590 ml are rejected; the fill by valve shows which valves fill low.', 'A group of low valves next to each other points the agent to one seal kit.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'line-oee': now => ({
    tiles: [{ label: 'PET line 1 OEE', value: '69.5', unit: '%', sub: 'target 80 · normal 74', st: 'warn' }, { label: 'Availability', value: '86.0', unit: '%', sub: 'filler stops 14 a shift' }, { label: 'Performance', value: '90.5', unit: '%', sub: 'slowed for low CO₂' }, { label: 'Quality', value: '89.3', unit: '%', sub: 'underfill and thin walls', st: 'bad' }, { label: 'Value lost today', value: '₹2.4', unit: 'lakh', sub: 'rejects and slow running' }],
    main: { title: 'OEE by hour · PET line 1', sub: '% · 48 h', legend: [['PET line 1', 'main', 1], ['Glass line 2', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 75, ramp: [0.38, -6], noise: 1.6, dec: 1 }, b: { base: 71, noise: 1.8, dec: 1 } }, 'oee'), unit: '%', dec: 1, refs: [{ y: 80, label: 'Target 80', color: 'bad' }], series: [{ key: 'a', name: 'PET line 1' }, { key: 'b', name: 'Glass line 2', color: 'soft' }] },
    finding: { agent: 'Filler Performance Agent', lines: ['PET line 1 lost 4.5 points of OEE in 30 hours. Most of it is quality: underfill on valves 23–27 and thin-wall rejects from the blow moulder.', 'Change the five tulip seals at the next CIP stop and the two oven lamps at the same stop.'], facts: [['Underfill rejects', '2.8 % · normal 0.3 %', 'bad'], ['Thin-wall rejects', '1.6 % · normal 0.25 %', 'warn'], ['Next CIP stop', 'in 3 h 20 min']], actions: ['Seal change on valves 23–27', 'Lamp change in zone 3', 'Hourly fill check'] },
    rows: [[
      { title: 'OEE by line', sub: '% · today', kind: 'chart', data: cats(['PET line 1', 'Glass line 2', 'Can line 3'], [69.5, 71.8, 83.1]).map(d => ({ ...d, st: d.v < 72 ? 'warn' : undefined })), colorBy: true, unit: '%', yDomain: [50, 90], refs: [{ y: 80, label: 'Target 80', color: 'bad' }] },
      { title: 'Loss tree · PET line 1', sub: 'minutes · today', kind: 'rows', data: cats(['Filler stops and bursts', 'Underfill rejects', 'Changeover and CIP', 'Blow moulder stops', 'Slow running (low CO₂)', 'Palletiser jams'], [64, 52, 45, 33, 28, 14]), unit: 'min' },
      { title: 'Filler MTBF', sub: 'hours · 12 months', kind: 'chart', data: months(now, { v: { base: 9, drift: 4.5, noise: 0.6, dec: 1 } }, 'mtbf'), unit: 'h', dec: 1 }]],
  }),
  'fill-quality': now => ({
    tiles: [{ label: 'Fill in spec', value: '97.2', unit: '%', sub: 'target 99.7 % · normal 99.2', st: 'bad' }, { label: 'Underfill rejects', value: '2.8', unit: '%', sub: 'normal 0.3 %', st: 'bad' }, { label: 'Lowest valve', value: '585', unit: 'ml', sub: 'valve 25 · legal limit 585', st: 'bad' }, { label: 'Bottles rejected today', value: '16,200', unit: '', sub: '9.7 kL of drink' }, { label: 'Cost today', value: '₹1.6', unit: 'lakh', sub: 'drink, PET, cap and label' }],
    main: { title: 'Underfill rejects by hour', sub: '% · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 0.3, ramp: [0.38, 2.5], noise: 0.08, dec: 2 } }, 'uf'), unit: '%', dec: 2, refs: [{ y: 1, label: 'Limit 1 %', color: 'bad' }] },
    finding: { agent: 'Filler Performance Agent', lines: ['Valves 23 to 27 fill 585–591 ml; the other 75 valves fill 601–605 ml. The five tulip seals came from one kit fitted on 14 November.', 'Change the seals at the next CIP stop. Hold the seal kit lot and check it on the glass and can fillers.'], facts: [['Valves low', '23, 24, 25, 26, 27', 'bad'], ['Seal kit', 'one lot, fitted 14 Nov'], ['Legal Metrology', '−15 ml on 600 ml']], actions: ['Change 5 tulip seals', 'Hold seal kit lot', 'Check 10 bottles per valve each hour'] },
    rows: [wide(
      { title: 'Fill by valve and hour · valves 18–32', sub: 'ml below 600 · last 12 hours · darker is lower', kind: 'heat', rows: Array.from({ length: 15 }, (_, i) => `V-${18 + i}`), cols: Array.from({ length: 12 }, (_, i) => `H${i + 1}`), values: grid(15, 12, { base: 0, noise: 0.8, hot: [[5, 8, 6], [5, 10, 10], [5, 11, 12], [6, 7, 8], [6, 9, 12], [6, 11, 15], [7, 6, 9], [7, 9, 14], [7, 11, 18], [8, 8, 10], [8, 10, 13], [8, 11, 16], [9, 9, 9], [9, 11, 13]], seed: 'fv' }), max: 18, unit: 'ml', label: 50 },
      { title: 'Rejects by reason', sub: 'bottles · today', kind: 'rows', data: cats(['Underfill', 'Thin wall or burst', 'Cap skew or high cap', 'Label', 'Date code', 'Foreign bottle'], [16200, 9300, 2400, 3300, 1200, 400]), unit: 'bottles' }),
      [{ title: 'Mean fill distribution', sub: 'share of bottles by ml · this shift', kind: 'chart', data: cats(['< 585', '585–590', '590–595', '595–600', '600–605', '> 605'], [0.2, 1.4, 1.6, 6.8, 84, 6]).map(d => ({ ...d, st: ['< 585', '585–590', '590–595'].includes(d.name) ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 },
        { title: 'Fill in spec by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 98.6, drift: 0.7, noise: 0.08, dec: 1 } }, 'fis'), unit: '%', yDomain: [97, 100] }]],
  }),
  'carbonation': now => ({
    tiles: [{ label: 'CO₂ in drink, PET 1', value: '3.31', unit: 'vol', sub: 'spec 3.45–3.80', st: 'bad' }, { label: 'Brix, PET 1', value: '10.80', unit: '°Bx', sub: 'spec 10.65–10.95' }, { label: 'Product temperature', value: '9.4', unit: '°C', sub: 'max 6 °C', st: 'bad' }, { label: 'Brix and CO₂ in spec', value: '96.1', unit: '%', sub: 'target 99.5 % · normal 98.4' }, { label: 'Pallets on hold', value: '22', unit: '', sub: 'made since 04:00', st: 'warn' }],
    main: { title: 'CO₂ volumes and product temperature · PET line 1', sub: '24 h', legend: [['CO₂ volumes', 'main', 1], ['Product °C ÷ 10 + 3', 'soft', 1]], kind: 'trend', data: hours(now, 24, { c: { base: 3.62, ramp: [0.5, -0.31], noise: 0.015, dec: 2 }, t: { base: 3.42, ramp: [0.5, 0.52], noise: 0.01, dec: 2 } }, 'cb'), unit: 'vol', dec: 2, yDomain: [3.2, 4.0], refs: [{ y: 3.45, label: 'Min 3.45', color: 'bad' }], series: [{ key: 'c', name: 'CO₂ volumes' }, { key: 't', name: 'Product °C ÷ 10 + 3', color: 'soft' }] },
    finding: { agent: 'Blending & Carbonation Agent', lines: ['Glycol chiller CH-02 tripped at 22:40. With CH-01 alone the product reaches the carbonator at 9.4 °C and takes less CO₂.', 'Restart CH-02 when the cooling tower fan is back. Run PET line 1 at 30,000 bph until the product is below 6 °C and check the held pallets.'], facts: [['Glycol supply', '4.6 °C · normal 1.0', 'bad'], ['CO₂ supply pressure', '7.2 bar · normal'], ['Trade complaints, flat drink', '2 this week']], actions: ['Restart CH-02', 'Line 1 to 30,000 bph', 'CO₂ check on held pallets'] },
    rows: [[
      { title: 'CO₂ by line', sub: 'volumes · now', kind: 'chart', data: cats(['PET line 1', 'Glass line 2', 'Can line 3'], [3.31, 3.64, 3.66]).map(d => ({ ...d, st: d.v < 3.45 ? 'bad' : undefined })), colorBy: true, unit: 'vol', dec: 2, yDomain: [3, 4], refs: [{ y: 3.45, label: 'Min 3.45', color: 'bad' }] },
      { title: 'CO₂ solubility against temperature', sub: 'volumes at 7.2 bar · plant data', kind: 'chart', data: cats(['3 °C', '4 °C', '5 °C', '6 °C', '7 °C', '8 °C', '9 °C', '10 °C'], [3.7, 3.64, 3.58, 3.52, 3.46, 3.4, 3.33, 3.27]), unit: 'vol', dec: 2, yDomain: [3, 3.8] },
      { title: 'Out-of-spec checks by cause', sub: 'count · 30 days', kind: 'rows', data: cats(['Product too warm', 'CO₂ pressure low', 'Brix ratio drift', 'Meter fault'], [18, 6, 5, 2]), unit: 'checks' }]],
  }),
  'water-use': now => ({
    tiles: [{ label: 'Water use ratio', value: '2.32', unit: 'L/L', sub: 'normal 2.05 · target 1.8', st: 'warn' }, { label: 'Rinser water', value: '9.2', unit: 'm³/h', sub: 'normal 4.5', st: 'bad' }, { label: 'Water intake today', value: '1,820', unit: 'm³', sub: 'for 785 kL of drink' }, { label: 'RO recovery', value: '75', unit: '%', sub: 'reject to ETP' }, { label: 'Extra cost', value: '₹10,000', unit: 'a day', sub: 'RO water, energy and ETP' }],
    main: { title: 'Water use ratio by day', sub: 'L of water per L of drink · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 2.1, drift: -0.05, ramp: [0.9, 0.27], noise: 0.02, dec: 2 } }, 'wur'), unit: 'L/L', dec: 2, refs: [{ y: 2.2, label: 'Alarm 2.2', color: 'bad' }] },
    finding: { agent: 'Water & Utilities Agent', lines: ['The PET rinser uses 9.2 m³/h against 4.5 since three days ago, also when the line is stopped. The no-bottle-no-spray valve does not close.', 'Change the valve at the next stop and add a stop alarm for rinser flow above 1 m³/h.'], facts: [['Extra rinse water', '110 m³ a day', 'warn'], ['Valve signal', 'closed, flow still on'], ['Washer final rinse', 'normal 6.2 m³/h']], actions: ['Change rinser spray valve', 'Add stop alarm'] },
    rows: [[
      { title: 'Water by user', sub: 'm³ · today', kind: 'rows', data: cats(['Product water to blenders', 'RO reject', 'PET rinser', 'Bottle washer', 'CIP', 'Cooling towers', 'Domestic and other'], [785, 260, 220, 150, 140, 180, 85]), unit: 'm³' },
      { title: 'Rinser flow, line running and stopped', sub: 'm³/h · 72 h', legend: [['Rinser flow', 'main', 1]], kind: 'trend', data: hours(now, 72, { v: { base: 4.5, step: [0.01, 4.7], noise: 0.2, dec: 1 } }, 'rin'), unit: 'm³/h', dec: 1, refs: [{ y: 6, label: 'High 6', color: 'bad' }] },
      { title: 'Water use ratio by month', sub: 'L/L', kind: 'chart', data: months(now, { v: { base: 2.35, drift: -0.3, noise: 0.02, dec: 2 } }, 'wm'), unit: 'L/L', dec: 2, yDomain: [1.6, 2.5] }]],
  }),
  'energy-air': now => ({
    tiles: [{ label: 'Energy per 1,000 bottles', value: '49', unit: 'kWh', sub: 'PET line 1 · target 42 · normal 46', st: 'warn' }, { label: 'HP air leaks', value: '28', unit: '%', sub: 'audit 12 %', st: 'warn' }, { label: 'HP specific power', value: '13.9', unit: 'kW per Nm³/min', sub: 'normal 11.8' }, { label: 'Wasted power', value: '80', unit: 'kW', sub: 'HP air leaks' }, { label: 'Leak cost', value: '₹4.6', unit: 'lakh / month', sub: 'at ₹8 per kWh' }],
    main: { title: 'HP compressor load and leak share', sub: '30 days', legend: [['Loaded time %', 'main', 1], ['Leak share % (Sunday tests)', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { l: { base: 78, ramp: [0.66, 16], noise: 1.5, dec: 0 }, k: { base: 12, ramp: [0.66, 16], noise: 0.5, dec: 0 } }, 'hp'), unit: '%', dec: 0, series: [{ key: 'l', name: 'Loaded time' }, { key: 'k', name: 'Leak share', color: 'soft' }] },
    finding: { agent: 'Compressed Air Agent', lines: ['HP air leaks are 28 % of the output against 12 % at the last audit. Both compressors run loaded 94 % of the time.', 'Fix the 6 largest leaks in the next 4-hour stop: blowing valve blocks of cavities 3, 8 and 11 and the air recovery line.'], facts: [['Leaks found', '14 · 6 large', 'warn'], ['Extra power', 'about 80 kW'], ['Header pressure', '38.5 bar · need 36.5']], actions: ['Fix 6 large leaks', 'Check air recovery', 'Header to 36.5 bar'] },
    rows: [[
      { title: 'Power split', sub: '% of kWh · this month', kind: 'rows', data: cats(['HP air (blow moulder)', 'Refrigeration', 'PET line drives and oven', 'Water treatment and ETP', 'LP air', 'Glass and can lines', 'Lighting and other'], [28, 21, 17, 11, 8, 9, 6]), unit: '%' },
      { title: 'Leaks by place', sub: 'Nm³/h · ultrasonic round', kind: 'rows', data: cats(['Blowing valve block, cavity 8', 'Air recovery line', 'Blowing valve block, cavity 3', 'Blowing valve block, cavity 11', 'Stretch rod seals', 'Other 9 leaks'], [62, 48, 41, 36, 22, 31]).map(d => ({ ...d, st: d.v > 40 ? 'warn' : undefined })), colorBy: true, unit: 'Nm³/h' },
      { title: 'kWh per 1,000 bottles by month', sub: 'PET line 1', kind: 'chart', data: months(now, { v: { base: 52, drift: -6, noise: 0.6, dec: 0 } }, 'kb'), unit: 'kWh', dec: 0, yDomain: [35, 55] }]],
  }),
  'syrup-washer': now => ({
    tiles: [{ label: 'Syrup yield', value: '98.9', unit: '%', sub: 'target 99.3 %' }, { label: 'Sugar loss', value: '0.7', unit: '%', sub: 'target 0.5 % · was 1.1' }, { label: 'Washer caustic', value: '1.6', unit: '%', sub: 'band 2.0–3.0 %', st: 'bad' }, { label: 'Dirty bottle rejects', value: '2.6', unit: '%', sub: 'normal 1.6 %', st: 'warn' }, { label: 'Sugar used today', value: '86', unit: 't', sub: '₹36 lakh at ₹42 per kg' }],
    main: { title: 'Washer caustic · online and lab titration', sub: '% · 24 h', legend: [['Online probe', 'soft', 1], ['Lab titration', 'bad', 1]], kind: 'trend', data: hours(now, 24, { o: { base: 2.5, step: [0.62, -0.1], noise: 0.02, dec: 2 }, l: { base: 2.5, ramp: [0.62, -0.9], noise: 0.03, dec: 2 } }, 'cs'), unit: '%', dec: 2, yDomain: [1.2, 3.2], refs: [{ y: 2.0, label: 'Min 2.0 %', color: 'bad' }], series: [{ key: 'o', name: 'Online probe', color: 'soft' }, { key: 'l', name: 'Lab titration', color: 'bad' }] },
    finding: { agent: 'Bottle Washer & CIP Agent', lines: ['The online caustic value stays at 2.4 % for 9 hours while the lab finds 1.6 %. The probe is fouled with label pulp and the dosing pump lost prime.', 'Stop glass line 2, restore the bath to 2.5 % and rewash the bottles of the last 2 hours. Release after two titrations in spec.'], facts: [['Lab titration', '1.6 % · min 2.0', 'bad'], ['Dosing pump strokes', 'none since 01:10'], ['Pulp screen', 'not cleaned last shift']], actions: ['Stop glass line 2', 'Re-prime pump, clean probe', 'Rewash 2 hours of bottles'] },
    rows: [[
      { title: 'Sugar balance', sub: 't · this week', kind: 'rows', data: cats(['Sugar received', 'In finished syrup', 'In syrup at batch change', 'Lost at dissolver and drain', 'Stock change'], [602, 589, 6.8, 4.2, 2]), unit: 't' },
      { title: 'Syrup yield by batch', sub: '% · last 12 batches', kind: 'chart', data: cats(['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'B12'], [98.8, 99.0, 98.7, 99.1, 98.9, 98.6, 99.0, 99.2, 98.8, 98.9, 99.1, 98.9]), unit: '%', dec: 1, yDomain: [98, 99.6], refs: [{ y: 99.3, label: 'Target 99.3', color: 'bad' }] },
      { title: 'CIP cycles by circuit', sub: 'count · this week', kind: 'rows', data: cats(['PET line 1', 'Glass line 2', 'Can line 3', 'Syrup room'], [9, 7, 6, 11]), unit: 'cycles' }]],
  }),
});

export default {
  'filler-valves': FillerValves, 'bottling-flow': PlantFlow, 'water-syrup': WaterSyrup, 'pet-line': PetLine, 'blend-glass-can': BlendGlassCan, 'bottling-utilities': Utilities,
  'line-cameras': LineCams, 'fill-inspection': FillInspection, ...boards,
};
