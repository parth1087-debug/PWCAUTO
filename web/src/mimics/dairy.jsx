/* Smart Dairy (Tapiganga Milk Union, Vyara): HTST pasteuriser with FDV, plant and unit flows, camera wall, pouch inspection and boards. */
import React, { useMemo } from 'react';
import { Mimic, Title, useMimic, Equip, Zone, Pipe, Tank, Pump, Valve, Val } from './kit.jsx';
import { T, MUT, BAD, NUM, MONO, Panel, LiveTile, nf, EventCard, R, clock } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, weeks, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- HTST pasteuriser 2: balance tank, PHE sections, holding tube, FDV and the shift trace ---------------- */
const SHIFT_MIN = 420; /* 7 hours of the shift so far, one point a minute */
/** Diversions of this shift: minute and lowest temperature, spread over the shift. */
const divsOf = n => Array.from({ length: n }, (_, k) => ({ at: Math.round(((k + 0.5) / n) * (SHIFT_MIN - 20) + 10 + 14 * (R(`dv${k}`) - 0.5)), min: 74.1 + 0.7 * R(`dm${k}`) }));

function HtstBody({ c }) {
  const m = useMimic(); const n = Math.max(0, Math.round(m.read('PAST-2', 'fdv').v ?? 0)); const divs = divsOf(n);
  const trace = useMemo(() => Array.from({ length: SHIFT_MIN }, (_, i) => {
    let v = 77.9 + 0.25 * Math.sin(i / 2.3) + 0.15 * (R(`tr${i}`) - 0.5);
    for (const d of divs) v -= (78 - d.min) * Math.exp(-((i - d.at) ** 2) / 6);
    return v;
  }), [n]); // eslint-disable-line
  const X0 = 40, W = 860, Y = (v) => 560 - (v - 73) * 30; const now = c.db.now;
  const live = m.read('PAST-2', 'temp'); const fwd = (live.v ?? 78) >= 75;
  return <g>
    <Title x={16} y={28}>HTST pasteuriser 2 · regeneration, heating, holding tube, flow diversion valve and the shift trace</Title>
    <Zone x={12} y={40} w={916} h={330} label="PAST-2 · 30 kL/h · 78 °C for 16 s · FDV diverts below 75 °C" />
    {/* balance tank and feed pump */}
    <Equip a="PAST-2" x={30} y={86} w={60} h={96} label="Balance tank" noId><Tank x={30} y={86} w={60} h={96} level={0.58} /></Equip>
    <Pipe pts={[[90, 170], [108, 170], [108, 214], [124, 214]]} kind="process" arrow />
    <Pump x={140} y={214} r={15} />
    <text x={140} y={248} textAnchor="middle" style={T(9.5, 400, MUT)}>feed pump</text>
    {/* plate heat exchanger with three sections */}
    {[['REGENERATION', 196, 132, 'regen'], ['HEATING', 332, 96, 'hw'], ['COOLING', 432, 88, null]].map(([l, x, w, t]) => <g key={l}>
      <rect x={x} y={92} width={w} height={150} rx="4" className="m-body" /><rect x={x} y={92} width={w} height={150} rx="4" className="m-edge" />
      {Array.from({ length: Math.floor(w / 7) }, (_, k) => <line key={k} x1={x + 5 + k * 7} x2={x + 5 + k * 7} y1={100} y2={234} style={{ stroke: MUT, strokeOpacity: 0.45, strokeWidth: 1.2 }} />)}
      <text x={x + w / 2} y={86} textAnchor="middle" style={T(9.5, 700, MUT, { letterSpacing: '.06em' })}>{l}</text></g>)}
    <Equip a="PAST-2" x={196} y={92} w={324} h={150} noId />
    <Pipe pts={[[155, 214], [196, 214]]} kind="process" arrow />
    <Pipe pts={[[520, 130], [560, 130]]} kind="hot" arrow />
    {/* hot water set and steam valve */}
    <Pipe pts={[[336, 340], [380, 340], [380, 242]]} kind="steam" arrow />
    <Valve x={352} y={340} s={12} control />
    <text x={352} y={362} textAnchor="middle" style={T(9.5, 400, MUT)}>steam valve (hunting)</text>
    <Pipe pts={[[480, 300], [480, 242]]} kind="chw" arrow />
    <text x={486} y={316} style={T(9.5, 400, MUT)}>chilled water 1.5 °C</text>
    <Val a="PAST-2" t="hw" x={206} y={256} w={112} label="Hot water set" />
    <Val a="PAST-2" t="regen" x={206} y={300} w={112} label="Regeneration" />
    {/* holding tube */}
    <path d="M560 130 H740 a12 12 0 0 1 0 24 H580 a12 12 0 0 0 0 24 H740 a12 12 0 0 1 0 24 H580 a12 12 0 0 0 0 24 H770" style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeWidth: 9, strokeLinecap: 'round' }} />
    <path d="M560 130 H740 a12 12 0 0 1 0 24 H580 a12 12 0 0 0 0 24 H740 a12 12 0 0 1 0 24 H580 a12 12 0 0 0 0 24 H770" className="m-flow" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 3 }} />
    <text x={660} y={122} textAnchor="middle" style={T(9.5, 700, MUT, { letterSpacing: '.06em' })}>HOLDING TUBE · 16 s</text>
    <Val a="PAST-2" t="temp" x={600} y={236} w={128} label="Holding tube outlet" big />
    <Val a="PAST-2" t="hold" x={600} y={290} w={128} label="Holding time" />
    {/* FDV */}
    <Valve x={796} y={226} s={16} open={fwd} control />
    <text x={796} y={256} textAnchor="middle" style={T(10, 700, fwd ? 'var(--m-text)' : BAD)}>FDV · {fwd ? 'forward' : 'divert'}</text>
    <Pipe pts={[[770, 226], [782, 226]]} kind="process" />
    <Pipe pts={[[810, 226], [912, 226]]} kind="process" arrow />
    <text x={912} y={204} textAnchor="end" style={T(9.5, 400, MUT)}>to separator and pouch</text>
    <Pipe pts={[[796, 212], [796, 64], [60, 64], [60, 86]]} kind="process" w={3} dashed arrow flow={!fwd} />
    <text x={700} y={80} textAnchor="middle" style={T(9.5, 400, BAD)}>divert line back to the balance tank</text>
    <Val a="PAST-2" t="fdv" x={780} y={290} w={132} label="Diversions this shift" />

    {/* shift trace */}
    <Panel x={12} y={382} w={916} h={200} title="Holding tube outlet temperature · this shift" sub="°C · one point a minute · dips under 75 °C are diversions" />
    {[74, 76, 78].map(v => <g key={v}><line x1={X0 + 10} x2={X0 + W} y1={Y(v)} y2={Y(v)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={X0 + 4} y={Y(v) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text></g>)}
    <line x1={X0 + 10} x2={X0 + W} y1={Y(75)} y2={Y(75)} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={X0 + W} y={Y(75) - 4} textAnchor="end" style={T(9, 600, BAD)}>FDV set 75 °C</text>
    <polyline points={trace.map((v, i) => `${X0 + 10 + (i / (SHIFT_MIN - 1)) * (W - 10)},${Y(Math.max(73.2, Math.min(78.8, v)))}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 1.6 }} />
    {divs.map((d, i) => <circle key={i} cx={X0 + 10 + (d.at / (SHIFT_MIN - 1)) * (W - 10)} cy={Y(d.min)} r="4" style={{ fill: BAD }} />)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map(h => <text key={h} x={X0 + 10 + (h * 60 / (SHIFT_MIN - 1)) * (W - 10)} y={576} textAnchor="middle" style={{ ...T(9, 400, MUT), ...MONO }}>{clock(now - (7 - h) * 3600e3).slice(0, 5)}</text>)}

    <LiveTile a="PAST-2" t="temp" x={940} y={40} w={160} h={62} label="Holding tube outlet" sub="set 78 · FDV 75 °C" />
    <LiveTile a="PAST-2" t="fdv" x={1108} y={40} w={160} h={62} label="Diversions this shift" sub="PAST-1 and PAST-3: 0" />
    <LiveTile a="PAST-2" t="hw" x={940} y={110} w={160} h={62} label="Hot water set" sub="normal 81 °C" />
    <LiveTile a="PAST-1" t="temp" x={1108} y={110} w={160} h={62} label="PAST-1 holding outlet" sub="for comparison" />
    <Panel x={940} y={182} w={328} h={400} title="Diversions this shift" sub="time · lowest °C · milk back" />
    {divs.slice(0, 12).map((d, i) => <g key={i} onClick={() => m.select('PAST-2')} style={{ cursor: 'pointer' }}>
      <text x={952} y={222 + i * 26} style={{ ...T(11, 600), ...MONO }}>{clock(now - (SHIFT_MIN - d.at) * 60e3)}</text>
      <text x={1060} y={222 + i * 26} style={{ ...T(11, 700, BAD), ...NUM }}>{nf(d.min, 1)} °C</text>
      <text x={1256} y={222 + i * 26} textAnchor="end" style={{ ...T(11, 400, MUT), ...NUM }}>1.2 kL</text></g>)}
    {!divs.length && <text x={952} y={222} style={T(11, 400, MUT)}>No diversion this shift.</text>}
    <text x={952} y={566} style={T(9.5, 400, MUT)}>valve output swings 20–80 % every 40 s · positioner air 3.1 bar</text>
    <EventCard c={c} a="PAST-2" x={12} y={594} w={1256} h={150} n={150} />
  </g>;
}
function HtstPasteuriser({ c }) { return <Mimic c={c} w={1280} h={760} note="pasteuriser values each second from the process SCADA; the FDV state is a hard-wired signal; every diversion keeps its trace"><HtstBody c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Milk to products · reception, silos, pasteurisation, separation, pouch packing, products and cold chain', note: 'process SCADA over OPC UA; fat, SNF and micro from the QA lab; BMC values over 4G',
  zones: [
    { label: 'RECEPTION → PASTEURISATION → POUCH MILK', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'RMRD-01', kind: 'vessel', label: 'Reception dock', vals: [['rate', 'Milk received'], ['fat', 'Fat'], ['snf', 'SNF']] },
      { a: 'RMS-01', kind: 'silo', label: 'Raw milk silo 1', vals: [['level', 'Level'], ['temp', 'Temperature']] }, { a: 'PAST-2', kind: 'hx', label: 'Pasteuriser 2', vals: [['temp', 'Holding outlet'], ['fdv', 'Diversions']] },
      { a: 'SEP-1', kind: 'cyclone', label: 'Separator 1', vals: [['skim', 'Fat in skim'], ['flow', 'Flow']] }, { a: 'HOM-1', kind: 'pump', label: 'Homogeniser', vals: [['p1', 'Pressure']] }, { a: 'PKG-1', kind: 'filler', label: 'Pouch machine 1', vals: [['ppm', 'Pouches / min'], ['leak', 'Leaking']] }] },
    { label: 'PRODUCTS', x: 12, y: 356, w: 450, h: 300, units: [{ a: 'GHE-1', kind: 'pot', label: 'Ghee kettles', vals: [['residue', 'Residue'], ['yield', 'Yield']] }, { a: 'SPD-1', kind: 'silo', label: 'Spray dryer', vals: [['moist', 'Moisture'], ['outlet', 'Outlet air']] },
      { a: 'UHT-1', kind: 'hx', label: 'UHT and aseptic', vals: [['temp', 'UHT temp'], ['packs', 'Packs / h']] }] },
    { label: 'COLD CHAIN', x: 474, y: 356, w: 454, h: 300, units: [{ a: 'NH3-2', kind: 'compressor', label: 'Ammonia comp. 2', vals: [['kwtr', 'kW/TR'], ['disc', 'Discharge']] }, { a: 'CS-2', kind: 'cold room', label: 'Cold room 2', vals: [['temp', 'Room'], ['door', 'Door open']] },
      { a: 'DSP-1', kind: 'conveyor', label: 'Dispatch bay', vals: [['load_temp', 'Milk at loading'], ['late', 'Late routes']] }] }],
  side: { title: 'Plant today', tiles: [['PAST-2', 'fdv', 'PAST-2 diversions', 'limit 2 a shift'], ['CIP-3', 'ret', 'CIP 3 final rinse', 'standard 85 °C'], ['NH3-2', 'kwtr', 'Comp. 2 specific power', 'design 0.92'], ['SPD-1', 'moist', 'Powder moisture', 'spec 4.0 %']], event: 'CIP-3', eventH: 250,
    notes: ['A CIP cycle that misses its temperature shows up two days later as complaints from the market.'] } });

const ReceptionChilling = makeFlow({ title: 'Procurement and reception · milk routes and BMCs, tanker dock, chilling and raw milk silos', note: 'BMC telemetry over 4G every 5 minutes; platform tests at the dock; silo values from the SCADA',
  zones: [
    { label: 'MILK ROUTES · BULK MILK COOLERS AT SOCIETIES', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'RT-07', kind: 'vessel', label: 'Route 7 · Valod', vals: [['temp', 'BMC milk temp'], ['acid', 'Acidity'], ['sour', 'Sour loads']] },
      { a: 'RT-14', kind: 'vessel', label: 'Route 14 · Songadh', vals: [['temp', 'BMC milk temp'], ['acid', 'Acidity'], ['sour', 'Sour loads']] }, { a: 'RT-22', kind: 'vessel', label: 'Route 22 · Uchchhal', vals: [['temp', 'BMC milk temp'], ['acid', 'Acidity'], ['sour', 'Sour loads']] }] },
    { label: 'RECEPTION DOCK, CHILLING AND SILOS', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'RMRD-01', kind: 'vessel', label: 'Tanker dock · 6 bays', vals: [['tankers', 'Tankers waiting'], ['fat', 'Fat'], ['snf', 'SNF']] },
      { a: 'IBT-1', kind: 'hx', label: 'Milk chiller', vals: [['chw', 'Chilled water'], ['ice', 'Ice bank']] }, { a: 'RMS-01', kind: 'silo', label: 'Raw milk silo 1', vals: [['level', 'Level'], ['temp', 'Temperature'], ['age', 'Age']] },
      { a: 'RMS-02', kind: 'silo', label: 'Raw milk silo 2', vals: [['level', 'Level'], ['temp', 'Temperature'], ['age', 'Age']] }] }],
  side: { title: 'Route 14 · Songadh', tiles: [['RT-14', 'temp', 'BMC milk temperature', 'limit 5.5 °C'], ['RT-14', 'acid', 'Acidity on arrival', 'limit 0.150'], ['RT-14', 'sour', 'Sour loads today', 'limit 3'], ['RT-14', 'milk', 'Milk collected', 'kL/day']], event: 'RT-14', eventH: 250,
    notes: ['A BMC must bring milk to 4 °C within 3.5 hours; a night power cut with no DG start sours the morning milk.'] } });

const Products = makeFlow({ title: 'Dairy products · butter, ghee, cheese and curd, falling film evaporator and spray dryer', note: 'process SCADA; moisture, yield and FFA from the QA lab',
  zones: [
    { label: 'BUTTER, GHEE, CHEESE AND CURD', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'BUT-1', kind: 'drum', label: 'Butter maker', vals: [['moist', 'Moisture'], ['bm_fat', 'Fat in buttermilk'], ['rate', 'Output']] },
      { a: 'GHE-1', kind: 'pot', label: 'Ghee kettles', vals: [['temp', 'End temperature'], ['residue', 'Residue'], ['yield', 'Yield']] }, { a: 'CHZ-1', kind: 'vessel', label: 'Cheese vats', vals: [['yield', 'Yield'], ['moist', 'Moisture'], ['ph', 'pH']] },
      { a: 'CRD-1', kind: 'filler', label: 'Curd cups', vals: [['ph', 'End pH'], ['time', 'Incubation'], ['cups', 'Cups / h']] }] },
    { label: 'MILK POWDER', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'SEP-2', kind: 'cyclone', label: 'Separator 2 (skim)', vals: [['skim', 'Fat in skim'], ['flow', 'Flow']] },
      { a: 'FFE-1', kind: 'column', label: 'Falling film evaporator', vals: [['ts', 'Concentrate solids'], ['steam', 'TVR steam'], ['evap', 'Evaporation']] }, { a: 'SPD-1', kind: 'silo', label: 'Spray dryer', vals: [['moist', 'Moisture'], ['outlet', 'Outlet air'], ['inlet', 'Inlet air']] }] }],
  side: { title: 'Ghee and powder', tiles: [['GHE-1', 'residue', 'Ghee residue', 'normal 2.6 %'], ['GHE-1', 'yield', 'Ghee yield', 'normal 81.2 %'], ['SPD-1', 'moist', 'Powder moisture', 'spec 4.0 %'], ['FFE-1', 'ts', 'Concentrate solids', 'normal 48 %']], event: 'GHE-1', eventH: 250,
    notes: ['Ghee that leaves the kettle before 113 °C keeps fat in the residue cake.'] } });

const Utilities = makeFlow({ title: 'Utilities · ammonia refrigeration, ice bank, cold rooms, boiler, ETP, power and dispatch', note: 'refrigeration controller over Modbus; energy meters; ETP values to the GPCB server',
  zones: [
    { label: 'AMMONIA REFRIGERATION AND COLD ROOMS', x: 12, y: 44, w: 916, h: 300, link: false, units: [...['NH3-1', 'NH3-2', 'NH3-3'].map((a, i) => ({ a, kind: 'compressor', label: `Compressor ${i + 1}`, vals: [['kwtr', 'kW/TR'], ['disc', 'Discharge'], ['kw', 'Power']] })),
      { a: 'IBT-1', kind: 'tank', label: 'Ice bank tank', vals: [['chw', 'Chilled water'], ['ice', 'Ice']] }, { a: 'CS-1', kind: 'cold room', label: 'Cold room 1', vals: [['temp', 'Room'], ['door', 'Door open']] }, { a: 'CS-2', kind: 'cold room', label: 'Cold room 2', vals: [['temp', 'Room'], ['door', 'Door open']] }] },
    { label: 'BOILER, ETP, POWER AND DISPATCH', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'BLR-1', kind: 'boiler', label: 'FBC boiler', vals: [['steam', 'Steam'], ['eff', 'Efficiency']] }, { a: 'ETP-1', kind: 'tank', label: 'ETP', vals: [['cod', 'Treated COD'], ['bod', 'Treated BOD'], ['ph', 'pH']] },
      { a: 'GRID-01', kind: 'transformer', label: '66 kV incomer', vals: [['load', 'Load'], ['pf', 'Power factor']] }, { a: 'DSP-1', kind: 'conveyor', label: 'Dispatch bay', vals: [['load_temp', 'Milk at loading'], ['crates', 'Crates / h']] }] }],
  side: { title: 'Compressor 2 and cold room 2', tiles: [['NH3-2', 'kwtr', 'Specific power', 'design 0.92 kW/TR'], ['NH3-2', 'disc', 'Discharge pressure', 'NH3-1: 12.8 bar'], ['CS-2', 'temp', 'Cold room 2', 'limit 6 °C'], ['IBT-1', 'chw', 'Chilled water', 'limit 3 °C']], event: 'NH3-2', eventH: 250,
    notes: ['Each bar of extra head pressure costs about 7 % compressor power.'] } });

const CipPacking = makeFlow({ title: 'CIP and packing · three CIP stations, pouch machines, homogeniser and UHT', note: 'CIP step values from the SCADA at the return line; packing values from the machine PLCs',
  zones: [
    { label: 'CIP STATIONS · VALUES AT THE RETURN', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'CIP-1', kind: 'tank', label: 'CIP 1 · reception', vals: [['ret', 'Final rinse return'], ['lye', 'Lye'], ['time', 'Cycle time']] },
      { a: 'CIP-2', kind: 'tank', label: 'CIP 2 · pasteurisers', vals: [['ret', 'Final rinse return'], ['lye', 'Lye'], ['time', 'Cycle time']] }, { a: 'CIP-3', kind: 'tank', label: 'CIP 3 · fillers, curd', vals: [['ret', 'Final rinse return'], ['lye', 'Lye'], ['chem', 'Chemical']] }] },
    { label: 'LIQUID MILK PACKING', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'HOM-1', kind: 'pump', label: 'Homogeniser', vals: [['p1', 'Pressure'], ['vib', 'Vibration']] }, { a: 'PKG-1', kind: 'filler', label: 'Pouch machine 1', vals: [['ppm', 'Pouches / min'], ['leak', 'Leaking'], ['seal', 'Jaw temp']] },
      { a: 'PKG-2', kind: 'filler', label: 'Pouch machine 2', vals: [['ppm', 'Pouches / min'], ['leak', 'Leaking'], ['seal', 'Jaw temp']] }, { a: 'UHT-1', kind: 'hx', label: 'UHT and aseptic', vals: [['temp', 'UHT temp'], ['packs', 'Packs / h'], ['fail', 'Incubation fails']] }] }],
  side: { title: 'CIP 3', tiles: [['CIP-3', 'ret', 'Final rinse return', 'standard 85 °C'], ['CIP-3', 'time', 'Cycle time', 'standard 62 min'], ['CIP-3', 'lye', 'Lye strength', 'band 1.2–2.0 %'], ['PKG-1', 'leak', 'Leaking pouches', 'limit 0.4 %']], event: 'CIP-3', eventH: 250,
    notes: ['A step must end on temperature at the return, not on the timer alone.'] } });

/* ---------------- cameras ---------------- */
const DairyCams = makeWall({ title: 'Dairy cameras · pouch seal, tanker bay, cold room 2 door, condenser gauges, floor spills and crate labels',
  cams: [
    { id: 'CAM-PS-01', a: 'PKG-1', t: 'leak', scene: 'parts', o: { shape: 'bag', colour: '#f3f1ea', mark: '500 mL' }, title: 'Pouch seal · machine 1', loc: 'PKG-1 outfeed, before the crate', good: 'Seal OK', bad: 'Leak', det: ['Seal leak 0.84', 'Seal OK 0.98'], status: r => `Leaking pouches ${nf(r.v, 2)} % (limit 0.4) · 4 heads checked` },
    { id: 'CAM-TB-01', a: 'RMRD-01', t: 'tankers', scene: 'vehicle', title: 'Tanker bay · seal and number', loc: 'Reception bay 3', good: 'Seal intact', bad: 'Seal fault', det: ['Seal missing', 'GJ-26 · seal 41872 OK'], status: r => `${nf(r.v, 0)} tankers waiting · seals read on arrival` },
    { id: 'CAM-CR-02', a: 'CS-2', t: 'temp', scene: 'ppe', o: { zone: true, forklift: true }, title: 'Cold room 2 · door and loading', loc: 'Curd and butter store', good: 'Door closed', bad: 'Room warm', det: ['Room warm, door closed', 'Door closed'], status: (r, read) => `Room ${nf(r.v, 1)} °C · door open ${nf(read('CS-2', 'door').v, 0)} min this hour` },
    { id: 'CAM-CD-02', a: 'NH3-2', t: 'disc', scene: 'gauge', o: { names: ['Suction', 'Discharge', 'Oil'], vals: [0.35, 0.82, 0.5] }, title: 'Compressor 2 gauge panel', loc: 'Ammonia plant room', good: 'In band', bad: 'High head', det: ['Discharge high', 'All gauges in band'], status: r => `Discharge ${nf(r.v, 1)} bar · NH3-1 at 12.8 bar` },
    { id: 'CAM-SP-01', scene: 'leak', o: { fluid: '#f2efe4' }, title: 'Process hall floor · spills', loc: 'Pasteuriser and separator hall', good: 'Floor dry', bad: 'Spill', det: ['Milk on floor', 'Floor dry'], status: () => 'Floor dry · drains clear' },
    { id: 'CAM-DS-01', a: 'DSP-1', t: 'late', scene: 'label', o: { text: 'TAPI GOLD 500 ML', line2: 'USE BY 19/12/2026' }, title: 'Crate label at dispatch', loc: 'Dispatch bay, loading dock 4', good: 'Label OK', bad: 'Label fault', det: ['Wrong date', 'Batch and date OK'], status: r => `${nf(r.v, 0)} routes late · batch code read on every crate` },
  ] });
const PouchInspection = makeInspect({ title: 'Pouch inspection · every pouch from machine 1 checked for leak, seal and print',
  cam: { id: 'CAM-PS-02', a: 'PKG-1', t: 'leak', scene: 'parts', o: { shape: 'bag', colour: '#f3f1ea', mark: '500 mL' }, title: 'Pouch camera at the outfeed', loc: 'PKG-1 · 290 pouches a minute', good: 'Pouch OK', bad: 'Leak', det: ['Seal leak 0.84', 'Pouch OK 0.98'] },
  tiles: [['PKG-1', 'leak', 'Leaking pouches', 'limit 0.4 %'], ['PKG-1', 'seal', 'Jaw temperature', 'band 135–150 °C'], ['PKG-1', 'vol', 'Fill deviation', 'mL'], ['CIP-3', 'ret', 'Last CIP final rinse', 'standard 85 °C']],
  defects: [['Seal leak', 410], ['Low fill', 72], ['Print or date smudged', 38], ['Film splice in pouch', 21], ['Wrinkled seal', 17], ['Foreign matter', 2]],
  decision: ['Pass · to crate', 'Reject · to the leak bin'],
  stats: [['Pouches today', ['3.1', 'lakh', '1.6 lakh L']], ['Rejected', ['0.18', '%', '560 pouches']], ['On hold', ['42,000', '', 'after CIP 3', 'warn']], ['Model', ['98.6', '%', 'agreement with checks']], ['Image to decision', ['25', 'ms', 'per pouch']]],
  how: ['A camera images both seals of each pouch as it drops from the jaw.', 'The model marks seal leaks, low fill, print faults and film splices.', 'Each reject keeps its head number, so a bad jaw is found in minutes.', 'Pouches packed after a failed CIP are held by batch code until the micro tests pass.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'milk-balance': now => ({
    tiles: [{ label: 'Milk handled today', value: '962', unit: 'kL', sub: 'plan 1,000' }, { label: 'Fat recovery today', value: '98.9', unit: '%', sub: '30 days 99.35 %', st: 'warn' }, { label: 'SNF recovery today', value: '99.2', unit: '%', sub: 'target 99.5 %' }, { label: 'Milk loss', value: '0.48', unit: '%', sub: 'target 0.35 %' }, { label: 'Fat lost in ghee residue', value: '₹1.6', unit: 'lakh / day', sub: 'extra, at ₹560 per kg ghee', st: 'warn' }],
    main: { title: 'Milk handled', sub: 'kL per day · 14 days', kind: 'trend', hours: false, data: days(now, 14, { v: { base: 945, drift: 18, noise: 12, dec: 0 } }, 'mh'), unit: 'kL', dec: 0, yDomain: [880, 1020], refs: [{ y: 1000, label: 'Plan 1,000', color: 'base' }] },
    finding: { agent: 'Fat Balance Agent', lines: ['Fat recovery fell to 98.9 % today. Most of the gap is in ghee: night batches end at 108 °C and the residue keeps 38 % fat.', 'Set the kettle end interlock at 113 °C and press the residue before sale.'], facts: [['Ghee residue', '4.6 % of butter · normal 2.6', 'warn'], ['Fat in residue', '38 % · normal 22 %'], ['Ghee yield', '80.0 % · normal 81.2 %']], actions: ['Kettle interlock at 113 °C', 'Press the residue', 'Night shift review'] },
    rows: [[
      { title: 'Fat loss by section', sub: 'kg fat per day', kind: 'rows', data: cats(['Ghee residue', 'Separators (fat in skim)', 'Buttermilk', 'CIP first flush', 'Spills and diversions', 'Pouch leaks'], [280, 95, 70, 55, 40, 18]).map(d => ({ ...d, st: d.name === 'Ghee residue' ? 'warn' : undefined })), colorBy: true, unit: 'kg' },
      { title: 'SNF loss by section', sub: 'kg SNF per day', kind: 'rows', data: cats(['CIP first flush', 'Powder fines and stack', 'Spills and diversions', 'Ghee residue', 'Whey from cheese'], [210, 160, 120, 95, 80]), unit: 'kg' },
      { title: 'Fat recovery by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 98.95, drift: 0.42, noise: 0.06, dec: 2 } }, 'fr'), unit: '%', dec: 2, yDomain: [98.6, 99.7], refs: [{ y: 99.6, label: 'Target 99.6', color: 'bad' }] }]],
  }),
  'food-safety': now => ({
    tiles: [{ label: 'FDV diversions, PAST-2', value: '9', unit: 'this shift', sub: 'PAST-1 and PAST-3: 0', st: 'bad' }, { label: 'CIP cycles failed', value: '4', unit: 'of 31', sub: 'all on CIP 3', st: 'bad' }, { label: 'Product on hold', value: '42,000', unit: 'pouches', sub: 'and 9,800 curd cups', st: 'warn' }, { label: 'Shelf-life complaints', value: '11', unit: 'today', sub: 'Surat market · normal 3', st: 'warn' }, { label: 'Milk below 75 °C forward', value: '0', unit: 'L', sub: 'the FDV worked every time' }],
    main: { title: 'CIP 3 final hot rinse return temperature', sub: '°C · last 12 cycles', kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12'], [86.2, 85.8, 86.4, 86.1, 85.6, 86.0, 85.9, 86.3, 71.2, 70.6, 71.8, 70.9]).map(d => ({ ...d, st: d.v < 80 ? 'bad' : undefined })), colorBy: true, unit: '°C', dec: 1, yDomain: [60, 90], refs: [{ y: 85, label: 'Standard 85', color: 'bad' }] },
    finding: { agent: 'CIP Verification Agent', lines: ['The last 4 cycles of CIP 3 ended the final rinse at 71 °C: the heater steam trap failed and the recipe ends the step on the timer.', 'Hold the product packed since the last good cycle, change the trap, re-run CIP 3 and add a return temperature hold to every recipe.'], facts: [['Final rinse return', '71 °C · standard 85', 'bad'], ['Lines affected', 'PKG-1, PKG-2, curd line'], ['Complaints, Surat', '11 a day · normal 3', 'warn']], actions: ['Hold product', 'Change the steam trap', 'Recipe: hold 85 °C 10 min'] },
    rows: [[
      { title: 'FDV diversions by pasteuriser', sub: 'count · last 7 days', legend: [['PAST-2', 'bad', 1], ['PAST-1 and PAST-3', 'base', 1]], kind: 'chart', data: cats(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'], { a: [0, 1, 0, 0, 1, 3, 9], b: [0, 0, 1, 0, 0, 0, 0] }), unit: '', dec: 0, series: [{ key: 'a', name: 'PAST-2', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
      { title: 'Shelf-life complaints by market', sub: 'per day · last 3 days', kind: 'rows', data: cats(['Surat', 'Vyara and Tapi', 'Navsari', 'Bardoli', 'Mumbai (UHT)'], [11, 4, 3, 2, 0]).map(d => ({ ...d, st: d.v > 8 ? 'warn' : undefined })), colorBy: true, unit: '' },
      { title: 'Failed CIP steps by circuit', sub: 'last 30 days', kind: 'rows', data: cats(['CIP 3 · final rinse temperature', 'CIP 2 · lye strength', 'CIP 1 · acid time', 'CIP 3 · flow at return'], [4, 1, 1, 0]), unit: 'steps' }]],
  }),
  'cip-performance': now => ({
    tiles: [{ label: 'CIP time, all circuits', value: '41', unit: 'h / day', sub: 'target 36 · was 46' }, { label: 'Chemical per cycle', value: '47', unit: 'kg', sub: 'target 44' }, { label: 'Water per cycle', value: '18.5', unit: 'kL', sub: 'with rinse recovery' }, { label: 'Cycles today', value: '31', unit: '', sub: '4 to re-run', st: 'warn' }, { label: 'CIP cost', value: '₹4.8', unit: 'lakh / month', sub: 'chemicals, steam, water' }],
    main: { title: 'CIP hours per day', sub: '30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 45, drift: -4.5, noise: 0.8, step: [0.95, 2.5], dec: 1 } }, 'ch'), unit: 'h', dec: 1, yDomain: [34, 50], refs: [{ y: 36, label: 'Target 36', color: 'bad' }] },
    finding: { agent: 'CIP Verification Agent', lines: ['CIP time fell 5 hours a day since go-live through cycle times matched to soil load. Today rises again: CIP 3 must re-run 4 cycles.', 'Once the trap is changed, the return temperature hold adds only 2 minutes per cycle.'], facts: [['Re-runs today', '4 on CIP 3', 'warn'], ['Average cycle', '62 min'], ['Lye recovery', '82 %']], actions: ['Re-run CIP 3', 'Recipe change on all circuits'] },
    rows: [[
      { title: 'Chemical per cycle by circuit', sub: 'kg · 30 days', kind: 'chart', data: cats(['CIP 1', 'CIP 2', 'CIP 3'], { v: [44, 49, 47], t: [42, 46, 44] }), unit: 'kg', dec: 0, series: [{ key: 'v', name: 'Actual' }, { key: 't', name: 'Target', color: 'base' }], legend: [['Actual', 'main'], ['Target', 'base']] },
      { title: 'Cycle time against standard', sub: 'min · this week', kind: 'rows', data: cats(['Tanker CIP', 'Silo CIP', 'Pasteuriser CIP', 'Pouch filler CIP', 'Curd line CIP', 'UHT CIP'], [34, 48, 72, 58, 52, 96]), unit: 'min' },
      { title: 'CIP time by week', sub: 'h per day, average', kind: 'chart', data: weeks(now, 10, { v: { base: 46, drift: -5, noise: 0.6, dec: 1 } }, 'cw'), unit: 'h', dec: 1, yDomain: [30, 50] }]],
  }),
  'refrigeration-energy': now => ({
    tiles: [{ label: 'Compressor 2', value: '1.24', unit: 'kW/TR', sub: 'design 0.92', st: 'warn' }, { label: 'Cold room 2', value: '7.4', unit: '°C', sub: 'limit 6 °C', st: 'bad' }, { label: 'Electricity per kL', value: '44', unit: 'kWh/kL', sub: 'target 40 · was 48' }, { label: 'Refrigeration share', value: '38', unit: '%', sub: 'of plant kWh' }, { label: 'Extra power, NH3-2', value: '₹22,000', unit: '/ day', sub: '115 kW at ₹8 per kWh' }],
    main: { title: 'Specific power by compressor', sub: 'kW/TR · 72 h', legend: [['NH3-2', 'bad', 1], ['NH3-1', 'base', 1]], kind: 'trend', data: hours(now, 72, { a: { base: 0.92, ramp: [0.17, 0.32], noise: 0.012, dec: 2 }, b: { base: 0.92, noise: 0.012, dec: 2 } }, 'kt'), unit: 'kW/TR', dec: 2, yDomain: [0.8, 1.35], refs: [{ y: 1.1, label: 'Limit 1.1', color: 'bad' }], series: [{ key: 'a', name: 'NH3-2', color: 'bad' }, { key: 'b', name: 'NH3-1', color: 'base' }] },
    finding: { agent: 'Refrigeration Agent', lines: ['Condenser 2 is fouled and holds air: NH3-2 runs at 15.6 bar discharge and 1.24 kW/TR. Cold room 2 is at 7.4 °C.', 'Clean the nozzles, run the purger and raise NH3-3 to full load until the head pressure is under 13.5 bar.'], facts: [['Discharge, NH3-2', '15.6 bar · NH3-1 12.8', 'warn'], ['Nozzles with no spray', 'about half'], ['Purger last ran', '6 days ago']], actions: ['NH3-3 to full load', 'Clean condenser 2', 'Move old curd to cold room 1'] },
    rows: [[
      { title: 'Cold room temperatures', sub: '°C · 48 h', legend: [['Cold room 2', 'bad', 1], ['Cold room 1', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 4, ramp: [0.37, 3.4], noise: 0.15, dec: 1 }, b: { base: 4, noise: 0.15, dec: 1 } }, 'cr'), unit: '°C', dec: 1, yDomain: [2, 9], refs: [{ y: 6, label: 'Limit 6', color: 'bad' }], series: [{ key: 'a', name: 'Cold room 2', color: 'bad' }, { key: 'b', name: 'Cold room 1', color: 'base' }] },
      { title: 'Electricity per kL', sub: 'kWh/kL · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 46.5, drift: -3, noise: 0.6, step: [0.93, 1.2], dec: 1 } }, 'ek'), unit: 'kWh/kL', dec: 1, yDomain: [38, 50], refs: [{ y: 40, label: 'Target 40', color: 'bad' }] },
      { title: 'Plant energy split', sub: '% of kWh', kind: 'rows', data: cats(['Ammonia refrigeration', 'Milk powder plant', 'Process', 'Packing', 'Boiler and utilities', 'ETP', 'Air and other'], [38, 16, 12, 10, 8, 6, 10]), unit: '%' }]],
  }),
  'powder-products': now => ({
    tiles: [{ label: 'Powder moisture', value: '4.3', unit: '%', sub: 'spec 4.0 %', st: 'bad' }, { label: 'Powder on hold', value: '26', unit: 't', sub: 'about ₹83 lakh at ₹320 per kg', st: 'warn' }, { label: 'Concentrate solids', value: '45.5', unit: '%', sub: 'normal 48 %', st: 'warn' }, { label: 'Ghee yield', value: '80.0', unit: '%', sub: 'normal 81.2 %', st: 'warn' }, { label: 'Butter moisture', value: '15.6', unit: '%', sub: 'limit 16 %' }],
    main: { title: 'Powder moisture and dryer outlet air', sub: '48 h', legend: [['Moisture %', 'main', 1], ['Outlet air °C ÷ 20', 'soft', 1]], kind: 'trend', data: hours(now, 48, { m: { base: 3.6, ramp: [0.58, 0.7], noise: 0.04, dec: 2 }, o: { base: 4.4, ramp: [0.58, -0.13], noise: 0.02, dec: 2 } }, 'pm'), unit: '', dec: 2, yDomain: [3, 4.8], refs: [{ y: 4, label: 'Spec 4.0', color: 'bad' }], series: [{ key: 'm', name: 'Moisture' }, { key: 'o', name: 'Outlet ÷ 20', color: 'soft' }] },
    finding: { agent: 'Powder Plant Agent', lines: ['Powder moisture rose to 4.3 %: the evaporator gives 45.5 % solids and the outlet temperature loop stayed on manual at 85.5 °C after a nozzle change.', 'Put the loop on auto at 89 °C and change the TVR nozzle at the weekend CIP.'], facts: [['Outlet air', '85.5 °C · manual', 'warn'], ['Concentrate solids', '45.5 % · normal 48'], ['Lots on hold', '26 t']], actions: ['Outlet loop to auto, 89 °C', 'Change TVR nozzle', 'Re-test held lots'] },
    rows: [[
      { title: 'Yield against standard', sub: '% · this week', kind: 'chart', data: cats(['Ghee from butter', 'Butter from cream', 'Cheese (kg/100 kg)', 'SMP from skim solids'], { v: [80.0, 84.8, 10.1, 97.6], s: [81.2, 85.0, 10.1, 98.0] }), unit: '', dec: 1, series: [{ key: 'v', name: 'Actual' }, { key: 's', name: 'Standard', color: 'base' }], legend: [['Actual', 'main'], ['Standard', 'base']] },
      { title: 'Lots on hold', sub: 'by product', kind: 'rows', data: cats(['Skim milk powder (t)', 'Pouch milk (thousand)', 'Curd cups (thousand)', 'Ghee (t)'], [26, 42, 9.8, 0]), unit: '', dec: 1 },
      { title: 'Output by product', sub: 't per day · 7-day average', kind: 'rows', data: cats(['Pouch milk (kL)', 'UHT milk (kL)', 'Skim milk powder', 'Butter', 'Ghee', 'Curd', 'Cheese'], [640, 90, 62, 24, 19, 28, 8]), unit: '' }]],
  }),
  'procurement-quality': now => ({
    tiles: [{ label: 'Sour loads, route 14', value: '7', unit: 'today', sub: 'normal under 1', st: 'bad' }, { label: 'BMC milk temp, route 14', value: '9.4', unit: '°C', sub: 'limit 5.5 °C', st: 'bad' }, { label: 'Milk rejected', value: '9.6', unit: 'kL', sub: 'about ₹4.4 lakh to farmers', st: 'warn' }, { label: 'BMCs online', value: '631', unit: 'of 640', sub: 'telemetry over 4G' }, { label: 'Fat · SNF received', value: '5.6 · 8.72', unit: '%', sub: 'all routes today' }],
    main: { title: 'Average BMC milk temperature at pick-up', sub: '°C · 48 h', legend: [['Route 14', 'bad', 1], ['Routes 7 and 22', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 4.1, ramp: [0.25, 5.3], noise: 0.2, dec: 1 }, b: { base: 4.1, noise: 0.15, dec: 1 } }, 'bm'), unit: '°C', dec: 1, yDomain: [2, 11], refs: [{ y: 5.5, label: 'Limit 5.5', color: 'bad' }], series: [{ key: 'a', name: 'Route 14', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Milk Procurement Agent', lines: ['Three BMCs on route 14 lost power from 23:40 to 04:10 and their DG sets did not start. BMC Ukai 2 also has a compressor fault.', 'Send the BMC technician to Ukai 2 today, ask the societies to test the DG auto start and move the pick-up 30 minutes earlier.'], facts: [['BMCs with warm milk', '3 of 41', 'bad'], ['Acidity on arrival', '0.162 % LA', 'bad'], ['DG auto start', 'failed at 3 societies']], actions: ['Technician to Ukai 2', 'DG test notice', 'Earlier pick-up'] },
    rows: [[
      { title: 'Sour loads by route', sub: 'last 7 days', kind: 'rows', data: cats(['Route 14 · Songadh', 'Route 22 · Uchchhal', 'Route 7 · Valod', 'Route 3 · Vyara', 'Route 11 · Mandvi'], [11, 2, 1, 1, 0]).map(d => ({ ...d, st: d.v > 5 ? 'bad' : undefined })), colorBy: true, unit: 'loads' },
      { title: 'Fat and SNF by route', sub: '% · today', kind: 'chart', data: cats(['Route 7', 'Route 14', 'Route 22', 'Route 3', 'Route 11'], { f: [5.7, 5.4, 5.9, 5.5, 5.6], s: [8.74, 8.68, 8.78, 8.71, 8.73] }), unit: '%', dec: 2, series: [{ key: 'f', name: 'Fat' }, { key: 's', name: 'SNF', color: 'base' }], legend: [['Fat', 'main'], ['SNF', 'base']] },
      { title: 'Power cuts at societies by hour', sub: 'BMCs on DG or off · route 14 · 7 nights', kind: 'heat', rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], cols: ['20', '21', '22', '23', '00', '01', '02', '03', '04', '05'], values: grid(7, 10, { base: 1, noise: 1, hot: [[6, 3, 6], [6, 4, 9], [6, 5, 9], [6, 6, 8], [6, 7, 7], [5, 4, 3], [5, 5, 4]], seed: 'pc' }), max: 10, unit: '', label: 40 }]],
  }),
});

export default {
  'htst-pasteuriser': HtstPasteuriser, 'plant-flow': PlantFlow, 'reception-chilling': ReceptionChilling, products: Products, 'utilities-refrigeration': Utilities, 'cip-packing': CipPacking,
  'dairy-cameras': DairyCams, 'pouch-inspection': PouchInspection, ...boards,
};
