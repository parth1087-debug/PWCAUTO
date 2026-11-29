/* Golden batch screen: the running batch on R-201 against the golden envelope (GB-CDA26 v4), phase by phase.
   The live line ends at the live tag values; its history is rebuilt from the golden profile plus the deviation
   that started 2.4 h into the batch. Predictions use the live dosing rate, dosed total and soft-sensor conversion.
   Advisory only: nothing is written to the DCS. */
import React from 'react';
import { Mimic, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { hash } from '../shared/engine.js';
import { PHASES, GOLDEN } from '../shared/analytics/chemicals.js';
import { BRAND, BAD, WARN, WARN_T, GOOD, MUT, TXT, T, NUM, nf, clamp, hm, Para, Panel, Btn, Chip, Tile } from './chemicals-ui.jsx';

const RX = 'R-201', DV = 'DV-201', BATCH_ID = 'CDA-2611-047', CAC = 1000;
const lerp = (a, b, f) => a + (b - a) * clamp(f, 0, 1);
const sstep = u => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/* golden phase boundaries on R-201 (h from batch start): charging, dosing, hold, cool and transfer */
const GP = [0, 1.5, 5.5, 7.5, 8.3];
const CHARGE_LATE = 0.1;
/* when each parameter started to leave the golden centre (h): the brine first, then its effects */
const T_DEV = { jacket_temp: 2.0, mass_temp: 2.3, dosing_rate: 2.5, conversion: 2.6, agitator_current: 2.4 };

/** golden dosing rate (kg/h) and its integral */
const gDose = t => (t < 1.5 || t > 5.5 ? 0 : t < 1.75 ? lerp(0, 220, (t - 1.5) / 0.25) : t < 2.3 ? lerp(220, 265, (t - 1.75) / 0.55) : t < 4.8 ? 265 : t < 5.35 ? lerp(265, 220, (t - 4.8) / 0.55) : lerp(220, 0, (t - 5.35) / 0.15));
const DOSE_INT = (() => { const a = [0]; for (let i = 1; i <= 1100; i++) a.push(a[i - 1] + gDose(i / 100 - 0.005) / 100); return a; })();
const gDosed = t => DOSE_INT[clamp(Math.round(t * 100), 0, 1100)];
const G_TOTAL = gDosed(5.5);

/** Critical process parameters: golden centre g(t), half band b(t), y range and the live tag. */
const CPP = [
  { key: 'mass_temp', name: 'Mass temperature', unit: '°C', min: 10, max: 50, dec: 1, noise: 0.25,
    g: t => (t < 0.3 ? 30 : t < 1.5 ? lerp(30, 20, (t - 0.3) / 1.0) : t < 5.5 ? 20.5 : t < 6.0 ? lerp(20.5, 43, (t - 5.5) / 0.5) : t < 7.5 ? 43 : lerp(43, 35, (t - 7.5) / 0.8)),
    b: t => (t < 1.5 ? 3 : t < 5.5 ? 1.6 : t < 6.1 ? 3.5 : 1.6) },
  { key: 'dosing_rate', name: 'CAC dosing rate', unit: 'kg/h', min: 0, max: 320, dec: 0, noise: 5, g: gDose, b: t => (t < 1.5 || t > 5.5 ? 6 : 15) },
  { key: 'jacket_temp', name: 'Jacket inlet temperature', unit: '°C', min: -20, max: 55, dec: 1, noise: 0.5,
    g: t => (t < 0.3 ? 26 : t < 0.7 ? lerp(26, -10.5, (t - 0.3) / 0.4) : t < 5.5 ? -10.5 : t < 5.9 ? lerp(-10.5, 46, (t - 5.5) / 0.4) : t < 7.5 ? 46 : lerp(46, 28, (t - 7.5) / 0.5)),
    b: t => (t < 0.8 ? 6 : t < 5.5 ? 2 : t < 6 ? 7 : 3) },
  { key: 'agitator_current', name: 'Agitator current', unit: 'A', min: 10, max: 24, dec: 1, noise: 0.25,
    g: t => (t < 1.5 ? lerp(13.2, 17.4, t / 1.5) : t < 5.5 ? lerp(17.4, 19.2, (t - 1.5) / 4) : 19.2), b: () => 1.3 },
  { key: 'conversion', name: 'Conversion (soft sensor)', unit: '%', min: 0, max: 105, dec: 1, noise: 0.5,
    g: t => (t < 1.5 ? 0 : t < 5.5 ? 93 * gDosed(t) / G_TOTAL : 99.4 - 6.4 * Math.exp(-(t - 5.5) / 0.52)), b: t => (t < 1.5 ? 2 : t < 5.5 ? 4 : lerp(4, 1.2, (t - 5.5) / 1.5)) },
];

/** deterministic small wiggle, smooth in time */
const wig = (key, t) => { const i = Math.floor(t * 6), f = t * 6 - i; const h = k => (hash('gb' + key + k) % 1000) / 1000 - 0.5; return lerp(h(i), h(i + 1), sstep(f)); };

function Body() {
  const m = useMimic(); const app = useApp();
  const rd = (a, t) => m.read(a, t);
  const now = rd(RX, 'batch_elapsed').v ?? 4.6;
  const cur = Object.fromEntries(CPP.map(p => [p.key, rd(RX, p.key)]));
  const conf = rd(RX, 'conformance'), convPred = rd(RX, 'conv_pred'), dosed = rd(DV, 'dosed_total').v ?? 668, brine = rd('CHB-01', 'supply_temp'), cool = rd('CR-201', 'cooling_rate');
  const rate = Math.max(120, cur.dosing_rate.v ?? 205);
  const limited = (cur.dosing_rate.v ?? 265) < 245;

  /* ---- forecast for the reactor stage ---- */
  const rem = Math.max(0, CAC - dosed);
  const endDoseNo = now + rem / rate;                                  // no action: dosing continues at the present rate
  const ramp = 0.4, rampKg = ramp * (rate + 250) / 2;
  const endDoseFix = limited ? now + ramp + Math.max(0, rem - rampKg) / 250 : endDoseNo; // brine freed: back to 250 kg/h in 25 min
  const convNo = convPred.v ?? 98.5, failNo = convNo < 99.0;
  const holdNo = 2.0 + (failNo ? 1.0 : 0), holdFix = limited ? 2.0 + 25 / 60 : 2.0;   // no action: IPC fails, 60 min more hold
  const endNo = endDoseNo + holdNo, endFix = endDoseFix + holdFix;
  const lateNo = endNo - GP[3], lateFix = endFix - GP[3];
  const cycleNo = GOLDEN.cycle + lateNo, cycleFix = GOLDEN.cycle + lateFix;
  const convFix = limited ? 99.3 : convNo;
  const yieldNo = GOLDEN.yield - (GOLDEN.conv - convNo) * 1.3, yieldFix = GOLDEN.yield - (GOLDEN.conv - convFix) * 1.3 - (limited ? 0.15 : 0);

  /* ---- lines ---- */
  const dev = p => (cur[p.key].v ?? p.g(now - CHARGE_LATE)) - p.g(now - CHARGE_LATE);
  const live = (p, t) => p.g(t - (t > 1.5 ? CHARGE_LATE : 0)) + dev(p) * sstep((t - T_DEV[p.key]) / Math.max(0.2, now - T_DEV[p.key])) + wig(p.key, t) * p.noise * 2 * (1 - sstep((t - now + 0.3) / 0.3));
  /* forecast: stay at the present deviation until dosing ends, then follow the golden shape shifted by the delay */
  const fc = (p, t, endDose, fix) => {
    if (t <= endDose) {
      const frac = (t - now) / Math.max(0.05, endDose - now);
      if (p.key === 'conversion') return lerp(cur.conversion.v ?? 62, fix ? 92.6 : 91.2, frac);
      if (p.key === 'agitator_current') return lerp(cur.agitator_current.v ?? 18.4, 19.2, frac);
      const tgt = fix ? p.g(4.2) + dev(p) * 0.25 : p.g(4.2) + dev(p);
      return lerp(cur[p.key].v ?? p.g(now), tgt, sstep((t - now) / ramp));
    }
    const u = t - endDose;
    if (p.key === 'conversion') { const end = fix ? convFix : convNo; return end - (end - (fix ? 92.6 : 91.2)) * Math.exp(-u / (fix ? 0.5 : 0.62)); }
    if (p.key === 'dosing_rate') return 0;
    const hold = fix ? holdFix : holdNo;
    return u < hold ? p.g(5.5 + Math.min(u, 1.9)) - (p.key === 'mass_temp' && !fix ? 3 : p.key === 'mass_temp' ? 1 : 0) * sstep(u / 0.5) : p.g(7.5 + (u - hold));
  };

  /* ---- geometry ---- */
  const W = 1300, H = 800, X0 = 196, X1 = 846, TMAX = 10, CY0 = 216, CH = 92, GAP = 14;
  const xt = t => X0 + (X1 - X0) * clamp(t / TMAX, 0, 1);
  const N = 100;
  const charts = CPP.map((p, i) => {
    const y0 = CY0 + i * (CH + GAP), y1 = y0 + CH;
    const yv = v => y1 - (CH * (clamp(v, p.min, p.max) - p.min)) / (p.max - p.min);
    const ts = Array.from({ length: N + 1 }, (_, k) => (GP[4] * k) / N);
    const band = 'M' + ts.map(t => `${xt(t).toFixed(1)} ${yv(p.g(t) + p.b(t)).toFixed(1)}`).join(' L') + ' L' + [...ts].reverse().map(t => `${xt(t).toFixed(1)} ${yv(p.g(t) - p.b(t)).toFixed(1)}`).join(' L') + ' Z';
    const centre = 'M' + ts.map(t => `${xt(t).toFixed(1)} ${yv(p.g(t)).toFixed(1)}`).join(' L');
    const lt = Array.from({ length: 70 }, (_, k) => (now * k) / 69);
    const lv = lt.map(t => live(p, t));
    const line = 'M' + lt.map((t, k) => `${xt(t).toFixed(1)} ${yv(lv[k]).toFixed(1)}`).join(' L');
    const fcPath = (end, endDose, fix) => { const n = 50; return 'M' + Array.from({ length: n + 1 }, (_, k) => now + ((end + 0.5 - now) * k) / n).map(t => `${xt(t).toFixed(1)} ${yv(fc(p, t, endDose, fix)).toFixed(1)}`).join(' L'); };
    /* first time the live line leaves the band after the charge */
    let cross = null;
    for (let k = 0; k < lt.length; k++) { const t = lt[k], tg = t - (t > 1.5 ? CHARGE_LATE : 0); if (t > 1.9 && Math.abs(lv[k] - p.g(tg)) > p.b(tg)) { cross = { t, v: lv[k], up: lv[k] > p.g(tg) }; break; } }
    const gNow = p.g(now - CHARGE_LATE), bNow = p.b(now - CHARGE_LATE), v = cur[p.key].v;
    const out = v != null && Math.abs(v - gNow) > bNow;
    return { p, y0, y1, yv, band, centre, line, fcNo: fcPath(endNo, endDoseNo, false), fcFix: fcPath(endFix, endDoseFix, true), cross, out, gNow, bNow, v, up: v > gNow };
  });
  const flags = charts.filter(c => c.cross && c.out).sort((a, b) => a.cross.t - b.cross.t).slice(0, 4);
  flags.forEach((f, i) => { f.no = i + 1; });
  const CAUSE = {
    jacket_temp: ['Utility', `CHB-01 brine supply ${nf(brine.v, 1)} °C; one compressor tripped`, 'CHB-01'],
    dosing_rate: ['Effect', 'Temperature override is throttling the dosing valve', DV],
    mass_temp: ['Effect', 'Jacket valve fully open; cooling is the limit', RX],
    conversion: ['Effect', `${Math.round(dosed)} kg dosed against ${Math.round(gDosed(now - CHARGE_LATE) / G_TOTAL * CAC)} kg golden at this time`, RX],
    agitator_current: ['Check', 'Agitator load outside the band', RX],
  };

  /* phase strip: golden against this batch */
  const SY = 150;
  const acts = [[0, 1.5 + CHARGE_LATE, 'Charge', false], [1.5 + CHARGE_LATE, now, 'Dosing', false], [now, endDoseNo, '', true], [endDoseNo, endNo, 'Hold', true]];
  const phRow = [
    ['Charging', 1.5, 1.5 + CHARGE_LATE, 1.5 + CHARGE_LATE, 'done'],
    ['Dosing and reaction', 4.0, endDoseNo - 1.6, endDoseFix - 1.6, 'running'],
    ['Hold / digestion', 2.0, holdNo, holdFix, 'next'],
  ];
  const brief = () => app.openPanel({ kind: 'card', title: `${RX} · batch ${BATCH_ID} · golden batch brief`, summary: [
    `Conformance ${nf(conf.v, 0)} % in the dosing phase. Dosing rate ${nf(cur.dosing_rate.v, 0)} kg/h against a golden band of 250–280 kg/h; jacket inlet ${nf(cur.jacket_temp.v, 1)} °C against −10.5 °C because CHB-01 brine is at ${nf(brine.v, 1)} °C.`,
    `If nothing is done: dosing ends ${hm(endDoseNo - GP[2])} late, conversion ${nf(convNo, 1)} % at the end of the standard hold, cycle time ${nf(cycleNo, 1)} h, yield ${nf(yieldNo, 1)} %.`,
    `With the corrections: conversion ${nf(convFix, 1)} % (99.0–99.5 %), cycle time ${nf(cycleFix, 1)} h, yield ${nf(yieldFix, 1)} %. All steps are inside MBR-CDA26 rev 07. The shift in-charge decides; the operator makes the change at the DCS.`] });
  const recos = [
    ['Now · dosing', limited ? 'Keep the dosing on the temperature override; do not raise it by hand. Hold CR-201 at 22 °C for 40 min to free about 29 TR of brine for R-201.' : 'Dosing is inside the golden band. Keep the profile.', limited ? `Dosing back to 250 kg/h in 25 min · ends ${hm(Math.max(0, endDoseNo - endDoseFix))} earlier` : 'No change', 'CR-201'],
    ['Hold', limited ? 'Extend the hold by 25 min at 42 °C. End it on the soft sensor at 99.2 % with one confirming in-process sample, not on the clock.' : 'End the hold on the soft sensor at 99.2 % with one confirming sample.', `Conversion ${nf(convFix, 1)} % (99.0–99.5 %) in place of ${nf(convNo, 1)} %`, RX],
    ['Distillation', 'Run reflux at 1.8. Fix the R-203 manhole gasket and pass the pressure-rise test before this batch is transferred.', 'Avoids 1.7 h on DC-201 and off-spec recovered toluene', 'DC-201'],
    ['Crystallisation', 'Seed at 52 °C with 0.5 % seed; cool at 9 °C/h for the first 20 °C, then 14 °C/h.', 'D50 above 110 µm · filtration 42 min per load', 'CR-201'],
  ];

  return <g>
    <text x={24} y={30} className="m-title">Golden batch · {RX} · batch {BATCH_ID}</text>
    <text x={24} y={48} style={T(11.5, 400, MUT)}>CDA-26 technical · phase 2 of 8, dosing and reaction · {hm(now)} elapsed · golden profile {GOLDEN.id}, envelope of {GOLDEN.family} best batches aligned by phase</text>

    {/* headline tiles */}
    <Tile x={24} y={62} w={196} label="Golden batch conformance score" value={nf(conf.v, 0)} unit="%" sub={`alert below ${conf.def?.lo} % · plant average 84 %`} st={conf.st} onClick={() => m.select(RX)} />
    <Tile x={230} y={62} w={196} label="Predicted cycle time, no action" value={nf(cycleNo, 1)} unit="h" sub={`golden ${nf(GOLDEN.cycle, 1)} h · +${nf(cycleNo - GOLDEN.cycle, 1)} h`} st={cycleNo - GOLDEN.cycle > 1.2 ? 'bad' : cycleNo - GOLDEN.cycle > 0.5 ? 'warn' : 'good'} />
    <Tile x={436} y={62} w={196} label="Predicted yield, no action" value={nf(yieldNo, 1)} unit="% of theory" sub={`golden ${nf(GOLDEN.yield, 1)} % · ${nf(yieldNo - GOLDEN.yield, 1)} points`} st={GOLDEN.yield - yieldNo > 0.8 ? 'bad' : GOLDEN.yield - yieldNo > 0.3 ? 'warn' : 'good'} />
    <Tile x={642} y={62} w={204} label="Predicted conversion at end of hold" value={nf(convNo, 2)} unit="%" sub={`minimum 99.0 % · golden ${GOLDEN.conv} % · ±0.3`} st={convPred.st} onClick={() => m.select(RX)} />
    <g>
      <rect x={862} y={62} width={414} height={62} rx="6" style={{ fill: 'var(--bg)', stroke: BRAND, strokeWidth: 1.6 }} />
      <text x={874} y={77} style={T(10, 400, MUT)}>With the recommended corrections</text>
      <text x={874} y={101} style={{ ...T(19, 700, TXT), ...NUM }}>{nf(cycleFix, 1)}<tspan style={T(10.5, 400, MUT)}> h</tspan></text>
      <text x={990} y={101} style={{ ...T(19, 700, TXT), ...NUM }}>{nf(yieldFix, 1)}<tspan style={T(10.5, 400, MUT)}> % yield</tspan></text>
      <text x={1140} y={101} style={{ ...T(19, 700, TXT), ...NUM }}>{nf(convFix, 1)}<tspan style={T(10.5, 400, MUT)}> % conv.</tspan></text>
      <text x={874} y={116} style={T(9.8, 400, MUT)}>recovers {nf(cycleNo - cycleFix, 1)} h and {nf(yieldFix - yieldNo, 1)} yield points · inside the approved recipe window</text>
    </g>

    {/* phase strip */}
    <text x={24} y={SY + 11} style={T(10.5, 600)}>Phases on {RX}</text>
    <text x={24} y={SY + 25} style={T(9.8, 400, MUT)}>golden</text><text x={24} y={SY + 43} style={T(9.8, 400, MUT)}>this batch (hatched = forecast)</text>
    <defs><pattern id="gb-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" style={{ stroke: WARN, strokeWidth: 2.4 }} /></pattern></defs>
    {['Charging', 'Dosing and reaction', 'Hold / digestion', 'Transfer'].map((nme, i) => <g key={nme}>
      <rect x={xt(GP[i]) + 1} y={SY + 14} width={xt(GP[i + 1]) - xt(GP[i]) - 2} height={14} rx="2" style={{ fill: 'var(--brand)', opacity: 0.16 + (i % 2) * 0.1 }} />
      <text x={(xt(GP[i]) + xt(GP[i + 1])) / 2} y={SY + 24.5} textAnchor="middle" style={T(9.5, 600)}>{i === 3 ? nme : `${nme} · ${nf(GP[i + 1] - GP[i], 1)} h`}</text>
    </g>)}
    {acts.map(([a, b, nme, pred], i) => b > a + 0.01 && <g key={i}>
      <rect x={xt(a) + 1} y={SY + 32} width={Math.max(1, xt(b) - xt(a) - 2)} height={14} rx="2" style={pred ? { fill: 'url(#gb-hatch)', opacity: 0.55, stroke: WARN, strokeWidth: 1 } : { fill: 'var(--m-edge)', opacity: 0.4 + (i % 2) * 0.2 }} />
      {nme && xt(b) - xt(a) > 60 && <text x={(xt(a) + xt(b)) / 2} y={SY + 42.5} textAnchor="middle" style={T(9.5, 650)}>{nme} · {nf(b - a, 1)} h{i === 1 ? ' so far' : pred ? ' forecast' : ''}</text>}
    </g>)}
    {/* now line through all charts */}
    <line x1={xt(now)} y1={SY + 8} x2={xt(now)} y2={CY0 + 5 * (CH + GAP) - GAP + 4} style={{ stroke: TXT, strokeWidth: 1.2, strokeDasharray: '3 3' }} />
    <rect x={xt(now) - 30} y={SY + 50} width={60} height={15} rx="3" style={{ fill: TXT }} /><text x={xt(now)} y={SY + 61} textAnchor="middle" style={T(9.5, 650, 'var(--bg)')}>now {nf(now, 1)} h</text>

    {/* charts */}
    {charts.map((c, i) => { const p = c.p; return <g key={p.key}>
      <rect x={X0} y={c.y0} width={X1 - X0} height={CH} rx="3" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
      {GP.slice(1, 4).map(g => <line key={g} x1={xt(g)} y1={c.y0} x2={xt(g)} y2={c.y1} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1, strokeDasharray: '2 3' }} />)}
      <path d={c.band} style={{ fill: BRAND, opacity: 0.22 }} />
      <path d={c.centre} style={{ fill: 'none', stroke: BRAND, strokeWidth: 1, strokeDasharray: '4 3', opacity: 0.8 }} />
      <path d={c.fcNo} style={{ fill: 'none', stroke: WARN, strokeWidth: 1.6, strokeDasharray: '5 3' }} />
      {limited && <path d={c.fcFix} style={{ fill: 'none', stroke: GOOD, strokeWidth: 1.6, strokeDasharray: '5 3' }} />}
      <path d={c.line} style={{ fill: 'none', stroke: c.out ? BAD : TXT, strokeWidth: 2, strokeLinejoin: 'round' }} />
      <circle cx={xt(now)} cy={c.yv(c.v ?? c.gNow)} r="4" style={{ fill: c.out ? BAD : TXT, stroke: 'var(--bg)', strokeWidth: 1.5 }} />
      {c.cross && c.out && <g>
        <line x1={xt(c.cross.t)} y1={c.yv(c.cross.v)} x2={xt(c.cross.t)} y2={c.y0 + 13} style={{ stroke: BAD, strokeWidth: 1 }} />
        <circle cx={xt(c.cross.t)} cy={c.y0 + 12} r="8" style={{ fill: BAD }} /><text x={xt(c.cross.t)} y={c.y0 + 15.5} textAnchor="middle" style={T(10, 700, '#fff')}>{c.no}</text>
      </g>}
      {/* y axis */}
      {[p.min, (p.min + p.max) / 2, p.max].map((v, k) => <text key={k} x={X0 - 5} y={c.yv(v) + (k === 0 ? 0 : k === 2 ? 9 : 3.5)} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(v, 0)}</text>)}
      {/* left block */}
      <g style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(RX); }}>
        <text x={24} y={c.y0 + 13} style={T(11, 650)}>{p.name}</text>
        <text x={24} y={c.y0 + 40} key={m.tick} style={{ ...T(20, 700, c.out ? BAD : TXT), ...NUM }}>{nf(c.v, p.dec)}<tspan style={T(10.5, 400, MUT)}> {p.unit}</tspan></text>
        <text x={24} y={c.y0 + 56} style={{ ...T(9.8, 400, MUT), ...NUM }}>golden {nf(c.gNow - c.bNow, p.dec)} to {nf(c.gNow + c.bNow, p.dec)}</text>
      </g>
      <Chip x={24} y={c.y0 + 66} label={c.out ? `${c.up ? 'above' : 'below'} band by ${nf(Math.abs(c.v - c.gNow) - c.bNow, p.dec)} ${p.unit}` : 'inside the golden band'} kind={c.out ? 'bad' : 'good'} />
      {i === 4 && [0, 2, 4, 6, 8, 10].map(h => <text key={h} x={xt(h)} y={c.y1 + 14} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>{h} h</text>)}
    </g>; })}
    {/* legend for the lines */}
    {[[X0, 'This batch', TXT, null], [X0 + 96, 'Golden envelope and centre', BRAND, 'band'], [X0 + 270, 'Forecast, no action', WARN, '5 3'], [X0 + 410, 'Forecast with corrections', GOOD, '5 3']].map(([x, lbl, col, dash]) => <g key={lbl}>
      {dash === 'band' ? <rect x={x} y={H - 27} width={22} height={9} style={{ fill: col, opacity: 0.22 }} /> : <line x1={x} y1={H - 22} x2={x + 22} y2={H - 22} style={{ stroke: col, strokeWidth: 2, strokeDasharray: dash || undefined }} />}
      <text x={x + 28} y={H - 18} style={T(10, 400, MUT)}>{lbl}</text></g>)}
    <text x={24} y={H - 18} style={T(10, 400, MUT)}>Batch time from charge start</text>

    {/* right column */}
    <Panel x={862} y={138} w={414} h={30 + Math.max(1, flags.length) * 33} title="Deviations · what moved first" sub={`${flags.length} of 5 outside the envelope`}>
      {flags.length === 0 && <text x={874} y={176} style={T(11, 400, MUT)}>All five critical process parameters are inside the golden envelope.</text>}
      {flags.map((f, i) => { const [kind, why, a] = CAUSE[f.p.key]; const y = 166 + i * 33; return <g key={f.p.key} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(a); }}>
        <circle cx={882} cy={y + 9} r="8" style={{ fill: BAD }} /><text x={882} y={y + 12.5} textAnchor="middle" style={T(10, 700, '#fff')}>{f.no}</text>
        <text x={898} y={y + 7} style={T(11, 650)}>{f.p.name} {f.cross.up ? 'above' : 'below'} the band since {nf(f.cross.t, 1)} h</text>
        <text x={898} y={y + 20} style={T(10, 400, MUT)}>{why}</text>
        <Chip x={1264} y={y - 2} anchor="end" label={kind} kind={kind === 'Utility' ? 'bad' : 'muted'} />
      </g>; })}
    </Panel>
    {(() => { const y0 = 138 + 30 + Math.max(1, flags.length) * 33 + 10; const rowH = 66; return <Panel x={862} y={y0} w={414} h={28 + recos.length * rowH + 36} title="Golden Batch Agent · corrections for the phases ahead">
      {recos.map(([ph, txt, eff, a], i) => { const y = y0 + 28 + i * rowH; return <g key={ph} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(a); }}>
        {i > 0 && <line x1={874} y1={y - 5} x2={1264} y2={y - 5} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1, opacity: 0.6 }} />}
        <text x={874} y={y + 9} style={T(10.5, 700, i === 0 ? BRAND : TXT)}>{ph}</text>
        <Para x={964} y={y + 9} text={txt} n={57} size={10.3} lh={12.6} max={3} />
        <text x={964} y={y + 51} style={T(10, 600, 'var(--good)')}>{eff}</text>
      </g>; })}
      <Btn x={874} y={y0 + 28 + recos.length * rowH + 2} w={196} label="Send brief to the shift in-charge" pri onClick={() => { app.toast('Brief sent to the shift in-charge for approval (P-02). Nothing is written to the DCS.'); }} />
      <Btn x={1078} y={y0 + 28 + recos.length * rowH + 2} w={90} label="Open brief" onClick={brief} />
      <Btn x={1176} y={y0 + 28 + recos.length * rowH + 2} w={88} label="CHB-01" onClick={() => m.select('CHB-01')} />
    </Panel>; })()}
    {/* phase-wise elapsed vs golden, with the rest of the batch */}
    {(() => { const y0 = 138 + 30 + Math.max(1, flags.length) * 33 + 10 + 28 + recos.length * 66 + 36 + 10; const rows = [...phRow, ...PHASES.slice(3).map(p => [p.name, p.golden, p.golden, p.golden, 'later'])]; const cw = 200; return <Panel x={862} y={y0} w={414} h={126} title="Phase time against golden (h)" sub="golden · forecast · with corrections">
      {rows.map(([nme, g, a, f, state], i) => { const col = i % 2, row = Math.floor(i / 2); const x = 874 + col * cw, y = y0 + 36 + row * 22; const over = a - g; return <g key={nme}>
        <text x={x} y={y} style={T(10, state === 'running' ? 700 : 400, state === 'later' ? MUT : TXT)}>{nme.replace(' and reaction', '').replace(' / digestion', '')}</text>
        <text x={x + 110} y={y} textAnchor="end" style={{ ...T(10, 400, MUT), ...NUM }}>{nf(g, 1)}</text>
        <text x={x + 146} y={y} textAnchor="end" style={{ ...T(10.5, 650, over > 0.3 ? BAD : over > 0.05 ? WARN_T : TXT), ...NUM }}>{nf(a, 1)}</text>
        <text x={x + 182} y={y} textAnchor="end" style={{ ...T(10.5, 650, f - g > 0.3 ? WARN_T : 'var(--good)'), ...NUM }}>{nf(f, 1)}</text>
      </g>; })}
    </Panel>; })()}
  </g>;
}

export default function GoldenBatch({ c }) {
  return <Mimic c={c} w={1300} h={800} legend={false}><Body /></Mimic>;
}
