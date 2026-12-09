/* FMCG biscuits: process views.
   dough-room      flour silos, sifter and sieve camera, three mixers on chilled water, dough temperature against the band
   oven-line       line 2: sheeter → five-zone tunnel oven → oven-exit vision → cooler → cream sandwiching
   packing-hall    three packing lines with checkweighers, give-away in g and ₹, X-ray, code reader and hygiene camera
   bake-utilities  chiller, compressed air, the 22 kV incomer and the gas trains of the three ovens
   The vision screens live in biscuits-vision.jsx and the agent boards in biscuits-agents.jsx. */
import React from 'react';
import { Mimic, Equip, Val, Pipe, Lbl, Title, Zone, MiniTrend, Tank, Pump, Fan, Motor, Valve, Transformer, Bus, Breaker, useMimic, stateOf } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Panel, LiveTile, TVal, EventCard, Tile, R, nf, clamp, Camera, HBar, Chip,
  RangeRow, Mixer, Sheeter, Moulder, TunnelOven, Sandwicher, Packer, Checkweigher, XrayBox, Biscuit } from './biscuits-ui.jsx';
import { OVEN_ZONES, DEAD_BURNER, PACK_LINES, giveaway } from '../shared/analytics/biscuits.js';
import { BakeVision, FoodSafetyWall } from './biscuits-vision.jsx';
import agents from './biscuits-agents.jsx';

const zoneVal = (m, a, z) => { const src = z.tag || z.follow; const r = m.read(a, src); if (r.v == null) return { v: null, st: 'good' };
  const v = z.tag ? r.v : r.v + z.off + (R(a + z.z) - 0.5) * 1.2; const dv = v - z.set; return { v, st: Math.abs(dv) > 10 ? 'bad' : Math.abs(dv) > 5 ? 'warn' : 'good', dv }; };

/* ======================= 1. dough room ======================= */
function DoughBand({ x, y, w, h }) {
  const m = useMimic(); const lo = 22, hi = 34; const X = v => x + w * clamp((v - lo) / (hi - lo), 0, 1);
  const rows = ['MIX-01', 'MIX-02', 'MIX-03'];
  return <g key={m.tick}>
    <rect x={X(27)} y={y} width={X(29) - X(27)} height={h} style={{ fill: GOOD, opacity: 0.14 }} />
    <line x1={X(31)} y1={y} x2={X(31)} y2={y + h} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '4 3' }} />
    <text x={X(31) + 4} y={y + 10} style={T(9, 600, BAD)}>limit 31 °C</text>
    <text x={X(28)} y={y + h + 14} textAnchor="middle" style={T(9, 400, MUT)}>target 27–29 °C</text>
    {[22, 25, 28, 31, 34].map(v => <text key={v} x={X(v)} y={y + h + 28} textAnchor="middle" style={T(9, 400, MUT)}>{v}</text>)}
    {rows.map((a, i) => { const r = m.read(a, 'dough_temp'); const cy = y + 18 + i * ((h - 24) / 2.2);
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
        <text x={x - 8} y={cy + 4} textAnchor="end" style={T(10.5, 650)}>{a}</text>
        <line x1={x} y1={cy} x2={x + w} y2={cy} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
        {Array.from({ length: 10 }).map((_, k) => { const v = (r.v ?? 28) - (9 - k) * (((r.v ?? 28) - 28) / 9) + (R(a + k) - 0.5) * 0.5; return <circle key={k} cx={X(v)} cy={cy} r={k === 9 ? 6 : 3} style={{ fill: k === 9 ? (r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : 'var(--m-text)') : 'var(--m-edge)', opacity: k === 9 ? 1 : 0.25 + k * 0.06 }} />; })}
        <text x={x + w + 8} y={cy + 4} style={{ ...T(11, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : r.v.toFixed(1)} °C</text>
      </g>; })}
  </g>;
}
function DoughRoom({ c }) {
  return <Mimic c={c} w={1280} h={720} note="dots show the last ten batches of each mixer against the 27–29 °C dough band">
    <Title x={16} y={30}>Dough room · flour intake, sieving and mixing for the three lines</Title>
    <Zone x={12} y={44} w={420} h={340} label="Flour intake and sieving" />
    <Zone x={444} y={44} w={824} h={340} label="Mixing · 600 kg horizontal mixers on a chilled-water jacket" />

    {[['SIL-01', 40, 'maida'], ['SIL-02', 140, 'atta blend']].map(([a, x, s]) => { return <g key={a}>
      <Equip a={a} x={x} y={74} w={70} h={150} label={a} sub={s} noId><Tank x={x} y={74} w={70} h={150} level={0.64} cone /></Equip>
      <Pipe pts={[[x + 35, 240], [x + 35, 268], [262, 268]]} kind="material" />
    </g>; })}
    <Equip a="SIV-01" x={262} y={236} w={84} h={60} label="Rotary sifter" sub="SIV-01 sieve camera" noId>
      <g className="m-shape on"><rect x={262} y={244} width={84} height={44} rx="6" fill="url(#m-metal)" /><rect x={262} y={244} width={84} height={44} rx="6" className="m-edge" />
        {[0, 1, 2, 3, 4].map(i => <line key={i} x1={272} y1={256 + i * 6} x2={336} y2={256 + i * 6} className="m-edge" style={{ opacity: 0.5, strokeDasharray: '2 2' }} />)}</g></Equip>
    <Camera x={292} y={222} />
    <Val a="SIL-01" t="level" x={30} y={300} w={92} label="Silo 1 level" />
    <Val a="SIL-02" t="level" x={130} y={300} w={92} label="Silo 2 level" />
    <Val a="SIL-01" t="flour_temp" x={30} y={340} w={92} label="Flour temp" />
    <Val a="SIL-01" t="sifter_dp" x={130} y={340} w={92} label="Sifter ΔP" />
    <Val a="SIV-01" t="finds" x={236} y={316} w={92} label="Sieve finds" />
    <Val a="SIV-01" t="screen_ok" x={336} y={316} w={84} label="Screen intact" />
    <Pipe pts={[[346, 266], [400, 266], [400, 130], [470, 130]]} kind="material" arrow />
    <Lbl x={410} y={190} size={10} muted>Sieved flour</Lbl>

    {[['MIX-01', 500, 'Glucose · line 1'], ['MIX-02', 760, 'Cream · line 2'], ['MIX-03', 1020, 'Cracker · line 3']].map(([a, x, s]) => <g key={a}>
      <Pipe pts={[[x - 30, 130], [x + 60, 130], [x + 60, 150]]} kind="material" />
      <Equip a={a} x={x} y={150} w={160} h={86} label={`${a} · ${s}`} noId><Mixer x={x + 4} y={156} w={128} h={70} /></Equip>
      <Pipe pts={[[x + 4, 214], [x - 20, 214], [x - 20, 300]]} kind="chw" w={3} />
      <Val a={a} t="dough_temp" x={x} y={270} w={120} label="Dough temperature" />
      <Val a={a} t="jacket_temp" x={x + 124} y={270} w={100} label="Jacket CHW in" />
      <Val a={a} t="batch_cycle" x={x} y={312} w={120} label="Batch cycle" />
      <Val a={a} t="mix_energy" x={x + 124} y={312} w={100} label="Mix energy" />
    </g>)}
    <Pipe pts={[[440, 360], [1260, 360]]} kind="chw" w={4} /><Lbl x={1256} y={354} size={9.5} anchor="end" muted>Chilled water from CH-01 · 7 °C supply</Lbl>

    <Panel x={12} y={396} w={560} h={312} title="Dough temperature · last ten batches" sub="°C at discharge" />
    <DoughBand x={92} y={430} w={380} h={170} />
    <text x={28} y={664} style={T(10.2, 400, MUT)}>Warm dough sticks to the gauge rolls, spreads in the oven and gives broken and</text>
    <text x={28} y={678} style={T(10.2, 400, MUT)}>misshapen biscuits. Above 31 °C the batch goes back for a rest or into rework.</text>
    <text x={28} y={696} style={T(10.2, 400, MUT)}>Mixer 2 follows the jacket water: when CH-01 supply rises, the dough follows in two batches.</text>

    <Panel x={584} y={396} w={356} h={312} title="Mixer 2 · dough and jacket water" sub="last 24 h" />
    <text x={600} y={436} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Dough temperature</text>
    <MiniTrend a="MIX-02" t="dough_temp" x={600} y={444} w={324} h={64} />
    <text x={600} y={534} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Jacket chilled water inlet</text>
    <MiniTrend a="MIX-02" t="jacket_temp" x={600} y={542} w={324} h={64} />
    <LiveTile a="CH-01" t="supply_temp" x={600} y={630} w={158} h={62} label="CH-01 supply" sub="limit 10 °C" dec={1} />
    <LiveTile a="SHT-L2" t="roll_load" x={766} y={630} w={158} h={62} label="Gauge roll 3 load, L2" sub="limit 18 kN" dec={1} />

    <EventCard c={c} a="MIX-02" x={952} y={396} w={316} h={312} n={44} />
  </Mimic>;
}

/* ======================= 2. oven line (line 2) ======================= */
function ZoneTable({ x, y, w }) {
  const m = useMimic(); const cols = [x + 150, x + 230, x + 310, x + w];
  return <g key={m.tick}>
    {['Set', 'Actual', 'Deviation', 'Burners'].map((h, i) => <text key={h} x={cols[i]} y={y} textAnchor="end" style={T(10, 700, MUT)}>{h}</text>)}
    {OVEN_ZONES.map((z, i) => { const r = zoneVal(m, 'OVN-L2', z); const yy = y + 24 + i * 30; const dead = DEAD_BURNER.zone === z.z && m.read('OVN-L2', 'z2_temp').st !== 'good';
      const col = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)';
      return <g key={z.z} onClick={() => m.select('OVN-L2')} style={{ cursor: 'pointer' }} role="button">
        <line x1={x} y1={yy - 16} x2={x + w} y2={yy - 16} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
        <text x={x} y={yy} style={T(10.8, 400)}>{z.name}</text>
        <text x={cols[0]} y={yy} textAnchor="end" style={{ ...T(11, 400, MUT), ...NUM }}>{z.set}</text>
        <text x={cols[1]} y={yy} textAnchor="end" style={{ ...T(11.5, 700, col), ...NUM }}>{r.v == null ? '—' : r.v.toFixed(0)}</text>
        <text x={cols[2]} y={yy} textAnchor="end" style={{ ...T(11, 600, col), ...NUM }}>{r.dv == null ? '—' : (r.dv > 0 ? '+' : '') + r.dv.toFixed(1)}</text>
        <text x={cols[3]} y={yy} textAnchor="end" style={T(11, dead ? 700 : 400, dead ? BAD : MUT)}>{dead ? `${z.burners - 1} of ${z.burners} · B${DEAD_BURNER.n} off` : `${z.burners} of ${z.burners}`}</text>
      </g>; })}
  </g>;
}
function OvenLine({ c }) {
  return <Mimic c={c} w={1280} h={720} note="zone colours show each oven zone against its set point; the open alert is on OVN-L2"><OvenLineBody c={c} /></Mimic>;
}
function OvenLineBody({ c }) {
  const m = useMimic();
  const zc = OVEN_ZONES.map(z => { const r = zoneVal(m, 'OVN-L2', z); return r.st === 'bad' ? '#f2b8b5' : r.st === 'warn' ? '#f7d58b' : null; });
  const dead = m.read('OVN-L2', 'z2_temp').st !== 'good' ? [DEAD_BURNER.zone, DEAD_BURNER.n] : null;
  return <g>
    <Title x={16} y={30}>Line 2 · cream sandwich biscuit · sheeter → 70 m tunnel oven → vision → cooler → sandwicher</Title>
    <Zone x={12} y={44} w={1256} h={330} label="Dough sheet → baking → inspection → cooling → cream sandwiching" />

    <Pipe pts={[[14, 160], [34, 160]]} kind="material" arrow /><Lbl x={14} y={140} size={10} muted>Dough · MIX-02</Lbl>
    <Equip a="SHT-L2" x={34} y={118} w={176} h={64} label="SHT-L2 · sheeter and cutter" noId><Sheeter x={38} y={122} /></Equip>
    <Equip a="OVN-L2" x={250} y={112} w={560} h={70} label="OVN-L2 · tunnel oven · 5 zones · gas-fired" noId>
      <TunnelOven x={256} y={118} w={548} zones={5} burners={OVEN_ZONES.map(z => z.burners)} dead={dead} zoneCol={zc} />
    </Equip>
    {OVEN_ZONES.map((z, i) => { const r = zoneVal(m, 'OVN-L2', z); const zx = 256 + (548 / 5) * i + 548 / 10;
      return <text key={z.z} x={zx} y={134} textAnchor="middle" style={{ ...T(10.5, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>Z{z.z} · {r.v == null ? '—' : r.v.toFixed(0)}°</text>; })}
    <Camera x={836} y={110} /><Lbl x={866} y={119} size={9.5} muted>VIS-L2 · camera and NIR</Lbl>
    <Equip a="VIS-L2" x={826} y={130} w={90} h={40} label="VIS-L2 · vision" noId>
      <g className="m-shape on"><rect x={830} y={134} width={82} height={30} rx="4" fill="url(#m-metal)" /><rect x={830} y={134} width={82} height={30} rx="4" className="m-edge" />
        {[0, 1, 2, 3].map(i => <Biscuit key={i} x={846 + i * 17} y={149} r={6} holes={false} />)}</g></Equip>
    <Pipe pts={[[916, 156], [940, 156]]} kind="material" w={3} />
    <Equip a="CRM-01" x={1000} y={62} w={96} h={40} label="" noId>
      <g className="m-shape on"><rect x={1004} y={64} width={88} height={32} rx="5" fill="url(#m-metal)" /><rect x={1004} y={64} width={88} height={32} rx="5" className="m-edge" /><text x={1048} y={84} textAnchor="middle" className="m-inner" style={{ fontSize: 10 }}>CRM-01 cream</text></g></Equip>
    <Pipe pts={[[1048, 96], [1048, 124]]} kind="process" w={4} />
    <Equip a="SW-L2" x={1100} y={124} w={150} h={64} label="SW-L2 · sandwicher · 4 lanes" noId><Sandwicher x={1100} y={124} /></Equip>
    <g className="m-shape on"><rect x={940} y={150} width={150} height={12} rx="6" className="m-body" /><rect x={940} y={150} width={150} height={12} rx="6" className="m-edge" /><line x1={946} y1={156} x2={1084} y2={156} className="m-flow belt" /></g>
    <Lbl x={1015} y={180} size={10.5} anchor="middle" bold>Cooling conveyor</Lbl>
    <Pipe pts={[[1250, 176], [1266, 176]]} kind="material" arrow /><Lbl x={1262} y={112} size={10} anchor="end" muted>To PK-L2 →</Lbl>

    <Val a="SHT-L2" t="sheet_mm" x={30} y={226} w={110} label="Sheet thickness" dec={2} />
    <Val a="SHT-L2" t="roll_load" x={30} y={268} w={110} label="Gauge roll 3 load" />
    <Val a="SHT-L2" t="cutter_rpm" x={30} y={310} w={110} label="Cutter speed" />
    <Val a="OVN-L2" t="z2_temp" x={250} y={226} w={124} label="Zone 2 temperature" big />
    <Val a="OVN-L2" t="z4_temp" x={382} y={226} w={124} label="Zone 4 temperature" big />
    <Val a="OVN-L2" t="band_speed" x={514} y={226} w={106} label="Band speed" dec={2} />
    <Val a="OVN-L2" t="gas_flow" x={628} y={226} w={106} label="Burner gas" />
    <Val a="OVN-L2" t="fan_kw" x={742} y={226} w={78} label="Fans" />
    <Val a="VIS-L2" t="colour_l" x={826} y={226} w={100} label="Bake colour" />
    <Val a="VIS-L2" t="moisture" x={826} y={268} w={100} label="Moisture" dec={2} />
    <Val a="VIS-L2" t="diameter" x={826} y={310} w={100} label="Diameter" />
    <Val a="VIS-L2" t="broken" x={934} y={226} w={100} label="Broken" />
    <Val a="SW-L2" t="cream_wt" x={1100} y={226} w={110} label="Cream per sandwich" dec={2} />
    <Val a="SW-L2" t="cream_temp" x={1100} y={268} w={110} label="Cream temperature" />
    <Val a="SW-L2" t="spm" x={1100} y={310} w={110} label="Sandwiches/min" />
    <Val a="CRM-01" t="room_temp" x={1216} y={226} w={48} label="Room" />
    <Lbl x={250} y={306} size={10} muted>Bake profile: zone 2 lifts and sets the biscuit, zone 4 gives the colour, zone 5 dries it.</Lbl>
    <Lbl x={250} y={322} size={10} muted>A burner that trips in zone 2 shows first as pale, moist biscuits at the vision system.</Lbl>

    <Panel x={12} y={386} w={420} h={322} title="Oven zones · set point against actual" sub="°C · OVN-L2" />
    <ZoneTable x={28} y={422} w={388} />
    <text x={28} y={600} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Zone 2, last 24 h</text>
    <MiniTrend a="OVN-L2" t="z2_temp" x={28} y={608} w={388} h={86} />

    <Panel x={444} y={386} w={420} h={322} title="Bake result at the oven exit" sub="VIS-L2 · every biscuit" />
    <RangeRow a="VIS-L2" t="colour_l" x={460} y={426} w={388} name="Bake colour (L*)" lo={54} hi={70} dec={1} note="58 to 66 for this SKU · higher is paler" />
    <RangeRow a="VIS-L2" t="moisture" x={460} y={482} w={388} name="Moisture" lo={1.2} hi={3.4} dec={2} note="NIR on every lane · limit 2.8 % (shelf life)" />
    <RangeRow a="VIS-L2" t="diameter" x={460} y={538} w={388} name="Diameter" lo={50.4} hi={53.6} dec={2} note="52 ± 0.8 mm to fit the tray and the pack" />
    <RangeRow a="VIS-L2" t="broken" x={460} y={594} w={388} name="Broken and misshapen" lo={0} hi={3} dec={2} note="limit 2 % · broken go to the rework mill" />
    <line x1={460} y1={642} x2={848} y2={642} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <text x={460} y={664} style={T(10.8, 400)}>Biscuit temperature at the stacker</text><TVal a="COOL-L1" t="product_temp" x={848} y={664} dec={1} unit />
    <text x={460} y={686} style={T(10.8, 400)}>Line 1 bake colour, for reference</text><TVal a="VIS-L1" t="colour_l" x={848} y={686} dec={1} unit />

    <EventCard c={c} a="OVN-L2" x={876} y={386} w={392} h={322} n={56} />
  </g>;
}

/* ======================= 3. packing hall ======================= */
function GiveawayPanel({ x, y, w }) {
  const m = useMimic();
  const rows = PACK_LINES.map(l => { const cw = l.cw ? m.read(l.cw, 'pack_wt') : null; const pk = m.read(l.pk, 'packs_min');
    const mean = cw && cw.v != null ? cw.v * (l.scale || 1) : l.target + 0.4 + R(l.pk) * 0.5;
    return { l, mean, st: cw ? cw.st : 'good', g: giveaway(l, mean, pk.v) }; });
  const tot = rows.reduce((s, r) => s + r.g.inrDay, 0);
  const cx = [x + 210, x + 280, x + 350, x + w];
  return <g key={m.tick}>
    {['Declared', 'Target', 'Mean now', 'Over target'].map((h, i) => <text key={h} x={cx[i]} y={y} textAnchor="end" style={T(10, 700, MUT)}>{h}</text>)}
    {rows.map((r, i) => { const yy = y + 26 + i * 42; const over = r.mean - r.l.target; const col = over > 1.2 ? BAD : over > 0.4 ? WARN_T : 'var(--m-text)';
      return <g key={r.l.pk} onClick={() => m.select(r.l.cw || r.l.pk)} style={{ cursor: 'pointer' }} role="button">
        <line x1={x} y1={yy - 16} x2={x + w} y2={yy - 16} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
        <text x={x} y={yy} style={T(11, 650)}>{r.l.name}</text><text x={x} y={yy + 14} style={T(9.5, 400, MUT)}>{r.l.sku}</text>
        <text x={cx[0]} y={yy} textAnchor="end" style={{ ...T(11, 400, MUT), ...NUM }}>{r.l.declared} g</text>
        <text x={cx[1]} y={yy} textAnchor="end" style={{ ...T(11, 400, MUT), ...NUM }}>{nf(r.l.target, 1)} g</text>
        <text x={cx[2]} y={yy} textAnchor="end" style={{ ...T(11.5, 700, col), ...NUM }}>{nf(r.mean, 1)} g</text>
        <text x={cx[3]} y={yy} textAnchor="end" style={{ ...T(11.5, 700, col), ...NUM }}>{over > 0 ? '+' : ''}{nf(over, 1)} g</text>
        <text x={cx[3]} y={yy + 14} textAnchor="end" style={{ ...T(9.5, 400, MUT), ...NUM }}>₹{nf(r.g.inrDay / 1000, 1)} k a day · {nf(r.g.kgDay, 0)} kg</text>
      </g>; })}
    <rect x={x} y={y + 146} width={w} height={44} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
    <text x={x + 12} y={y + 166} style={T(10.5, 400, MUT)}>Biscuit given away above target, three lines</text>
    <text x={x + 12} y={y + 182} style={T(9.5, 400, MUT)}>at factory cost of product</text>
    <text x={x + w - 12} y={y + 176} textAnchor="end" style={{ ...T(18, 800, tot > 40000 ? WARN_T : 'var(--m-text)'), ...NUM }}>₹{nf(tot / 100000, 2)} lakh/day</text>
  </g>;
}
function WeightHist({ x, y, w, h }) {
  const m = useMimic(); const r = m.read('CW-L1', 'pack_wt'); const mean = r.v ?? 78.4; const lo = 73, hi = 83; const X = v => x + w * (v - lo) / (hi - lo);
  const sd = 0.9; const N = 40; const bw = w / N;
  return <g key={m.tick} onClick={() => m.select('CW-L1')} style={{ cursor: 'pointer' }} role="button">
    {Array.from({ length: N }).map((_, i) => { const v = lo + (i + 0.5) * (hi - lo) / N; const f = Math.exp(-((v - mean) ** 2) / (2 * sd * sd)); const under = v < 75;
      return <rect key={i} x={x + i * bw + 0.6} y={y + h - h * f} width={bw - 1.2} height={h * f} style={{ fill: under ? BAD : v > 77.8 ? WARN : 'var(--m-edge)', opacity: under ? 0.9 : 0.6 }} />; })}
    {[[75, 'declared 75 g', BAD], [77.8, 'target 77.8 g', GOOD]].map(([v, l, col]) => <g key={l}><line x1={X(v)} y1={y - 4} x2={X(v)} y2={y + h} style={{ stroke: col, strokeWidth: 1.4, strokeDasharray: '4 3' }} /><text x={X(v) + (v === 75 ? -4 : 4)} y={y + 6} textAnchor={v === 75 ? 'end' : 'start'} style={T(9, 600, col)}>{l}</text></g>)}
    <path d={`M${X(mean)} ${y + h + 2} l-5 8 h10 z`} style={{ fill: 'var(--m-text)' }} /><text x={X(mean)} y={y + h + 22} textAnchor="middle" style={{ ...T(10, 700), ...NUM }}>mean {nf(mean, 1)} g</text>
    <line x1={x} y1={y + h} x2={x + w} y2={y + h} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} />
  </g>;
}
function PackingHall({ c }) {
  const lines = [['PK-L1', 'CW-L1', 'Line 1 · glucose 75 g', 92], ['PK-L2', 'CW-L2', 'Line 2 · cream 60 g', 196], ['PK-L3', null, 'Line 3 · cracker 100 g', 300]];
  return <Mimic c={c} w={1280} h={720} note="the give-away table turns each checkweigher mean into grams and rupees above the target weight">
    <Title x={16} y={30}>Packing hall · flow-wrap, checkweighing, X-ray and coding for the three lines</Title>
    <Zone x={12} y={44} w={1256} h={350} label="Packing · checkweigher and metal detector · X-ray (line 2) · code reader · cartons → dispatch" />
    {lines.map(([pk, cw, name, y]) => <g key={pk}>
      <Lbl x={24} y={y - 8} size={10.5} bold>{name}</Lbl>
      <Pipe pts={[[14, y + 30], [40, y + 30]]} kind="material" arrow />
      <Equip a={pk} x={40} y={y} w={150} h={56} label="" noId><Packer x={40} y={y} /></Equip>
      <Pipe pts={[[190, y + 30], [226, y + 30]]} kind="material" w={3} />
      {cw ? <Equip a={cw} x={226} y={y + 22} w={90} h={44} label="" noId><Checkweigher x={226} y={y + 22} /></Equip> : <Lbl x={236} y={y + 58} size={9.5} muted>checkweigher not fitted</Lbl>}
      {pk === 'PK-L2' && <><Pipe pts={[[316, y + 30], [340, y + 30]]} kind="material" w={3} /><Equip a="XR-L2" x={340} y={y + 6} w={70} h={46} label="" noId><XrayBox x={340} y={y + 6} /></Equip></>}
      <Pipe pts={[[pk === 'PK-L2' ? 410 : 316, y + 30], [460, y + 30]]} kind="material" w={3} />
      <Val a={pk} t="packs_min" x={470} y={y + 6} w={104} label="Packs/min" />
      <Val a={pk} t="seal_temp" x={580} y={y + 6} w={104} label="End-seal jaw" />
      <Val a={pk} t="reject_pct" x={690} y={y + 6} w={104} label="Packer rejects" />
      {cw && <Val a={cw} t="pack_wt" x={800} y={y + 6} w={110} label="Mean pack weight" />}
      {cw && <Val a={cw} t="under_rej" x={916} y={y + 6} w={96} label="Under-weight" />}
      {cw && <Val a={cw} t="md_rej" x={1018} y={y + 6} w={96} label="Metal detector" />}
      {pk === 'PK-L2' && <Val a="XR-L2" t="fb_rej" x={1120} y={y + 6} w={110} label="X-ray FB rejects" />}
    </g>)}
    <Camera x={1140} y={92} /><Lbl x={1170} y={101} size={9.5} muted>OCR-01 code reader</Lbl>
    <Val a="OCR-01" t="code_ok" x={1120} y={112} w={110} label="Code legible" />
    <Camera x={1140} y={300} /><Lbl x={1170} y={309} size={9.5} muted>HYG-01 hygiene</Lbl>
    <Val a="HYG-01" t="ppe_viol" x={1120} y={320} w={110} label="Hairnet/glove misses" />
    <Val a="OCR-01" t="cartons_h" x={1120} y={248} w={110} label="Cartons counted" />

    <Panel x={12} y={406} w={500} h={302} title="Give-away · grams and rupees above the target weight" sub="this hour" />
    <GiveawayPanel x={28} y={444} w={468} />
    <text x={28} y={656} style={T(10, 400, MUT)}>Target = declared weight + 2.6 to 3.5 g so that no pack falls below the</text>
    <text x={28} y={670} style={T(10, 400, MUT)}>Legal Metrology tolerance. Each gram above the target is product given away.</text>
    <text x={28} y={692} style={T(10, 400, MUT)}>Line 1 drifts with the moulder piece weight (MLD-L1): reset the roll gap, not the packer.</text>

    <Panel x={524} y={406} w={392} h={302} title="Line 1 · pack weight distribution" sub="CW-L1 · last 2,000 packs" />
    <WeightHist x={544} y={444} w={352} h={110} />
    <LiveTile a="MLD-L1" t="piece_wt" x={540} y={590} w={176} h={62} label="Dough piece weight, L1" sub="7.9–8.5 g · 9 pieces a pack" dec={2} />
    <LiveTile a="CW-L1" t="under_rej" x={724} y={590} w={176} h={62} label="Under-weight rejects" sub="limit 1 %" dec={2} />
    <text x={540} y={680} style={T(10, 400, MUT)}>Amber bars: packs above the target. Red: below declared, rejected.</text>

    <EventCard c={c} a="CW-L1" x={928} y={406} w={340} h={302} n={48} />
  </Mimic>;
}

/* ======================= 4. utilities ======================= */
function BakeUtilities({ c }) {
  return <Mimic c={c} w={1280} h={720} note="gas per tonne is worked out from the three ovens' burner flow and the line output">
    <Title x={16} y={30}>Utilities · chilled water, compressed air, power and oven gas</Title>
    <Zone x={12} y={44} w={410} h={330} label="Chilled water · mixers, cream room, cooling tunnel" />
    <Zone x={434} y={44} w={410} h={330} label="Compressed air · 6.8 bar header" />
    <Zone x={856} y={44} w={412} h={330} label="22 kV incomer and plant load" />

    <Equip a="CH-01" x={40} y={84} w={150} h={80} label="CH-01 · 110 TR screw chiller" noId>
      <g className="m-shape on"><rect x={40} y={84} width={150} height={80} rx="6" fill="url(#m-metal)" /><rect x={40} y={84} width={150} height={80} rx="6" className="m-edge" />
        <Fan x={78} y={112} r={18} /><Fan x={130} y={112} r={18} /><rect x={54} y={140} width={122} height={14} rx="3" style={{ fill: 'var(--m-eq-2)' }} /></g></Equip>
    <Pipe pts={[[190, 104], [300, 104], [300, 90], [400, 90]]} kind="chw" /><Lbl x={404} y={80} size={9.5} anchor="end" muted>Supply → mixers and cream room</Lbl>
    <Pipe pts={[[400, 150], [240, 150], [240, 144], [190, 144]]} kind="chw" /><Lbl x={404} y={164} size={9.5} anchor="end" muted>Return</Lbl>
    <Pump x={264} y={104} r={13} />
    <Val a="CH-01" t="supply_temp" x={30} y={210} w={120} label="Supply temperature" big />
    <Val a="CH-01" t="delta_t" x={160} y={210} w={110} label="Evaporator ΔT" />
    <Val a="CH-01" t="power" x={280} y={210} w={110} label="Power" />
    <Val a="MIX-02" t="jacket_temp" x={160} y={256} w={110} label="Mixer 2 jacket in" />
    <Val a="CRM-01" t="room_temp" x={280} y={256} w={110} label="Cream room" />
    <Lbl x={30} y={326} size={10} muted>Supply above 9 °C warms the dough in mixer 2 within two batches.</Lbl>
    <Lbl x={30} y={342} size={10} muted>Condenser fouling shows as lower ΔT at the same power.</Lbl>

    {[['AC-01', 470], ['AC-02', 650]].map(([a, x]) => <g key={a}>
      <Equip a={a} x={x} y={84} w={130} h={70} label={`${a} · 75 kW screw`} noId>
        <g className="m-shape on"><rect x={x} y={84} width={130} height={70} rx="6" fill="url(#m-metal)" /><rect x={x} y={84} width={130} height={70} rx="6" className="m-edge" /><Motor x={x + 30} y={119} r={15} /><rect x={x + 58} y={98} width={58} height={42} rx="4" style={{ fill: 'var(--m-eq-2)' }} /></g></Equip>
      <Pipe pts={[[x + 65, 154], [x + 65, 186]]} kind="air" w={4} />
      <Val a={a} t="load_factor" x={x} y={220} w={62} label="Load" />
      <Val a={a} t="power" x={x + 68} y={220} w={62} label="kW" />
    </g>)}
    <Pipe pts={[[450, 186], [830, 186]]} kind="air" w={5} />
    <Tank x={790} y={92} w={36} h={80} level={0.5} />
    <Val a="AC-01" t="pressure" x={470} y={266} w={130} label="Header pressure" big />
    <Lbl x={612} y={282} size={10} muted>Packers, cutter jets,</Lbl><Lbl x={612} y={296} size={10} muted>oven band tracking and</Lbl><Lbl x={612} y={310} size={10} muted>reject blow-offs.</Lbl>

    <Transformer x={940} y={110} r={18} />
    <Pipe pts={[[940, 66], [940, 90]]} kind="hv" /><Lbl x={952} y={74} size={9.5} muted>22 kV</Lbl>
    <Equip a="MDB-01" x={900} y={150} w={340} h={20} label="" noId><Bus x1={900} x2={1240} y={160} label="MDB-01 · 433 V" a="MDB-01" /></Equip>
    {[['Mixers', 930], ['Ovens L1–L3', 1000], ['Packing', 1070], ['Chiller', 1140], ['Air', 1210]].map(([l, x]) => <g key={l}><Pipe pts={[[x, 160], [x, 200]]} kind="power" /><Lbl x={x} y={216} size={9.5} anchor="middle" muted>{l}</Lbl></g>)}
    <Val a="MDB-01" t="load" x={880} y={250} w={170} label="Plant load" big />
    <Val a="MDB-01" t="pf" x={1060} y={250} w={110} label="Power factor" dec={3} />

    <Panel x={12} y={386} w={620} h={322} title="Oven gas · three ovens" sub="Nm³/h and Nm³ per tonne baked" />
    <OvenGas x={28} y={424} w={588} />

    <Panel x={644} y={386} w={300} h={322} title="Chiller and air, last 24 h" />
    <text x={660} y={426} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>CH-01 supply temperature</text>
    <MiniTrend a="CH-01" t="supply_temp" x={660} y={434} w={268} h={70} />
    <text x={660} y={536} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Air header pressure</text>
    <MiniTrend a="AC-01" t="pressure" x={660} y={544} w={268} h={70} />
    <text x={660} y={642} style={T(10, 400, MUT)}>Each 0.5 bar less on the header saves about</text>
    <text x={660} y={656} style={T(10, 400, MUT)}>3.5 % of compressor power.</text>

    <EventCard c={c} a="MIX-02" x={956} y={386} w={312} h={322} n={42} />
  </Mimic>;
}
function OvenGas({ x, y, w }) {
  const m = useMimic(); const ovens = [['OVN-L1', 'Line 1 · glucose', 2.5], ['OVN-L2', 'Line 2 · cream', 2.1], ['OVN-L3', 'Line 3 · cracker', 1.9]];
  const max = 80;
  return <g key={m.tick}>
    {ovens.map(([a, n, tph], i) => { const g = m.read(a, 'gas_flow'); const z = m.read(a, 'z2_temp'); const yy = y + i * 64; const spec = g.v == null ? null : g.v / tph;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
        <text x={x} y={yy + 4} style={T(11, 650)}>{a}</text><text x={x} y={yy + 18} style={T(9.5, 400, MUT)}>{n} · {tph} t/h</text>
        <HBar x={x + 150} y={yy - 4} w={250} h={10} f={(g.v ?? 0) / max} col={g.st === 'bad' ? BAD : g.st === 'warn' ? WARN : 'var(--m-edge)'} />
        <text x={x + 410} y={yy + 5} style={{ ...T(11.5, 700, g.st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{g.v == null ? '—' : g.v.toFixed(0)} Nm³/h</text>
        <text x={x + w} y={yy + 5} textAnchor="end" style={{ ...T(11.5, 700, spec > 26 ? WARN_T : 'var(--m-text)'), ...NUM }}>{spec == null ? '—' : spec.toFixed(1)}</text>
        <text x={x + w} y={yy + 19} textAnchor="end" style={T(9, 400, MUT)}>Nm³/t</text>
        <text x={x + 150} y={yy + 22} style={T(9.5, 400, z.st === 'good' ? MUT : BAD)}>zone 2 at {z.v == null ? '—' : z.v.toFixed(0)} °C{z.st !== 'good' ? ' · low: burner out' : ''}</text>
      </g>; })}
    <line x1={x} y1={y + 186} x2={x + w} y2={y + 186} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <text x={x} y={y + 208} style={T(10.2, 400, MUT)}>A burner out in zone 2 cuts the gas on that oven but not the gas per tonne: the other burners</text>
    <text x={x} y={y + 222} style={T(10.2, 400, MUT)}>fire harder and the line slows the band to keep the colour. Benchmark 22–25 Nm³/t.</text>
    <LiveTile a="OVN-L1" t="fan_kw" x={x} y={y + 238} w={184} h={52} label="Fans, oven 1" dec={0} />
    <LiveTile a="OVN-L2" t="fan_kw" x={x + 196} y={y + 238} w={184} h={52} label="Fans, oven 2" dec={0} />
    <LiveTile a="OVN-L3" t="fan_kw" x={x + 392} y={y + 238} w={184} h={52} label="Fans, oven 3" dec={0} />
  </g>;
}

export default { 'dough-room': DoughRoom, 'oven-line': OvenLine, 'packing-hall': PackingHall, 'bake-utilities': BakeUtilities, 'bake-vision': BakeVision, 'food-safety-wall': FoodSafetyWall, ...agents };
