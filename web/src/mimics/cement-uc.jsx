/* Cement (Aravali Cement, Unit 2): the boards of the other brochure use cases.
   01 raw-mix · 02 belt-vision · 06 ring-formation · 07 refractory-life · 08 whrs · 09 blaine · 10 mill-sec · 11 strength
   12 power-mix · 13 pdm-fleet · 14 ppe-vision · 15 cpp-apc. Numbers agree with the demo events, setpoints and KPIs in demos/cement.js. */
import React from 'react';
import { makeBoards } from './gen-board.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { hours, days, months, weeks, cats, nz } from '../shared/analytics/gen.js';

const every = (rows, key, n) => rows.map((r, i) => ({ ...r, [key]: i % n === n - 1 ? r[key] : null }));
const st = (v, warn, bad, up) => (up ? (v <= bad ? 'bad' : v <= warn ? 'warn' : undefined) : (v >= bad ? 'bad' : v >= warn ? 'warn' : undefined));
const Steps = ({ items }) => <div style={{ display: 'grid', gap: 10, fontSize: 12.5, lineHeight: 1.45 }}>{items.map(([h, s], i) => <div key={h} style={{ display: 'grid', gridTemplateColumns: '24px minmax(0, 1fr)', gap: 8 }}>
  <span style={{ width: 22, height: 22, borderRadius: 11, background: 'var(--brand-soft)', color: 'var(--brand)', fontWeight: 700, fontSize: 12, display: 'grid', placeItems: 'center' }}>{i + 1}</span><div><b>{h}.</b> <span style={{ color: 'var(--text-2)' }}>{s}</span></div></div>)}</div>;

const boards = makeBoards({
  /* 01 · raw mix optimisation */
  'raw-mix': now => {
    const lsf = every(hours(now, 48, { a: { base: 97.5, noise: 0.25, ramp: [0.375, 1.9], dec: 1 }, b: { base: 97.6, noise: 0.2, ramp: [0.4, 1.5], dec: 1 } }, 'lsf'), 'b', 2);
    return {
      tiles: [{ label: 'LSF · cross-belt analyser', value: '99.4', unit: '', sub: 'target 97.5 ± 0.5', st: 'warn' }, { label: 'Silica modulus (SM)', value: '2.45', unit: '', sub: 'target 2.40–2.50' }, { label: 'Alumina modulus (AM)', value: '1.55', unit: '', sub: 'target 1.50–1.60' },
        { label: 'Limestone feeder', value: '74.2', unit: '%', sub: 'recommended 73.6 %', st: 'warn' }, { label: 'C₃S target of the clinker', value: '43.0', unit: '%', sub: 'predicted 42.5 %' }],
      main: { title: 'LSF · cross-belt analyser and XRF', sub: 'hourly analyser, XRF every 2 h · 48 h', legend: [['Analyser (every minute)', 'main', 1], ['XRF (every 2 h)', 'base']], kind: 'trend', data: lsf, unit: '', dec: 1, yDomain: [95.5, 100.5],
        bands: [{ y1: 97, y2: 98, color: '#2f9e5b', opacity: 0.09 }], refs: [{ y: 98.5, label: 'Max 98.5', color: 'bad' }], series: [{ key: 'a', name: 'Analyser' }, { key: 'b', name: 'XRF', type: 'dots', color: 'base' }] },
      finding: { agent: 'Quality Agent', lines: ['The new limestone bench 4 is richer in CaCO₃: LSF rose from 97.5 to 99.4 in 30 hours and the clinker is over-limed (free lime predicted 1.45 %).', 'Set the limestone feeder to 73.6 % and clay to 15.6 %. LSF returns to 97.5 in about 6 hours at ₹3 a tonne lower raw meal cost.'],
        facts: [['LSF', '99.4 · target 97.5', 'bad'], ['Bench 4 CaO', '49.8 % · pile 47.9 %'], ['Raw meal cost', '₹612 → ₹609 a tonne']], actions: ['Approve feeder change', 'Blend bench 4 at 30 %'] },
      rows: [[
        { title: 'Mix recipe · now and recommended', sub: '% of raw mix', kind: 'table', head: ['Component', ['Now', 'n'], ['Recommended', 'n'], ['Change', 'n']],
          rows: [['Limestone', '74.2', '73.6', '−0.6'], ['Clay', '15.1', '15.6', '+0.5'], ['Laterite', '6.4', '6.4', '0.0'], ['Sand', '4.3', '4.4', '+0.1'], ['Raw meal cost, ₹/t', '612', '609', '−3']] },
        { title: 'LSF variability', sub: 'standard deviation by week · 20–30 % lower', kind: 'chart', data: weeks(now, 12, { v: { base: 1.28, drift: -0.34, noise: 0.05, dec: 2 } }, 'lsfsd'), unit: '', dec: 2, refs: [{ y: 1.0, label: 'Target 1.0', color: 'good' }] },
        { title: 'SM and AM', sub: 'hourly · 24 h', kind: 'trend', data: hours(now, 24, { a: { base: 2.45, noise: 0.03, dec: 2 }, b: { base: 1.55, noise: 0.03, dec: 2 } }, 'smam'), unit: '', dec: 2, yDomain: [1.2, 2.8], series: [{ key: 'a', name: 'SM' }, { key: 'b', name: 'AM', color: 'base' }], legend: [['SM', 'main', 1], ['AM', 'base', 1]] }]],
    };
  },

  /* 06 · ring formation prediction */
  'ring-formation': now => {
    const shell = Array.from({ length: 17 }, (_, i) => { const x = i * 4; const old = 250 + 45 * Math.exp(-((x - 14) ** 2) / 120) + 30 * Math.exp(-((x - 38) ** 2) / 60) - 0.6 * x + 4 * nz(`ro${i}`);
      return { name: `${x} m`, b: Math.round(old), v: Math.round(old - (x >= 20 && x <= 28 ? 37 * Math.exp(-((x - 24) ** 2) / 10) : 0) + (x === 36 || x === 40 ? 40 : 0) + 3 * nz(`rn${i}`)) }; });
    return {
      tiles: [{ label: 'Ring risk · 22–26 m', value: '48', unit: '%', sub: 'watch 30 · warning 50 · critical 70', st: 'warn' }, { label: 'Cold band on the shell', value: '248', unit: '°C', sub: '285 °C three days ago', st: 'warn' },
        { label: 'Main drive current', value: '446', unit: 'A', sub: '410 A at the same feed', st: 'warn' }, { label: 'Kiln inlet draft', value: '+1.5', unit: 'mbar/day', sub: 'gas path narrowing' }, { label: 'Days to a forced stop', value: '9–12', unit: '', sub: 'from 2 past rings' }],
      main: { title: 'Ring risk at 22–26 m', sub: '% · 7 days', kind: 'trend', data: hours(now, 168, { v: { base: 14, ramp: [0.57, 34], noise: 1.5, dec: 0 } }, 'ring'), unit: '%', dec: 0, yDomain: [0, 80],
        refs: [{ y: 30, label: 'Watch 30', color: 'base' }, { y: 50, label: 'Warning 50', color: 'warn' }, { y: 70, label: 'Critical 70', color: 'bad' }] },
      finding: { agent: 'Process Agent', lines: ['A mid-kiln ring is growing at 22–26 m: the shell is 37 °C colder there, drive current is up 36 A and the inlet draft climbs every day.', 'Raise kiln-inlet O₂ by 0.3 %, move the flame 0.5 m forward and hold hot meal SO₃ below 2.5 %. Check the cold band on the scanner each shift.'],
        facts: [['Pattern match', '3 of 4 past rings'], ['Hot meal SO₃', '2.6 % · hold < 2.5', 'warn'], ['A forced stop costs', '≈ 30 h, ₹1.4 crore']], actions: ['Inlet O₂ +0.3 %', 'Flame 0.5 m forward'] },
      rows: [[
        { title: 'Shell temperature along the kiln', sub: '°C · now against 3 days ago', legend: [['Now', 'main', 1], ['3 days ago', 'base', 1]], kind: 'chart', data: shell, unit: '°C', dec: 0, yDomain: [180, 380],
          series: [{ key: 'b', name: '3 days ago', type: 'line', color: 'base' }, { key: 'v', name: 'Now', type: 'line' }] },
        { title: 'Main drive current', sub: 'A · 7 days', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 410, drift: 36, noise: 2, dec: 0 } }, 'drv'), unit: 'A', dec: 0, yDomain: [380, 480], refs: [{ y: 500, label: 'Max 500', color: 'bad' }] }],
      [{ title: 'Rings in this kiln’s history', sub: 'what the model learnt from', kind: 'table', head: ['When', 'Position', 'Found by', 'Outcome'],
        rows: [['Mar 2023', '20–25 m', 'Drive current', 'Forced stop after 11 days · 34 h'], ['Nov 2023', '23–27 m', 'Shell scan', 'Forced stop after 9 days · 29 h'], ['Jul 2024', '18–22 m', 'Inlet draft', 'Broken by flame change'], ['Feb 2025', '24–28 m', 'Shell scan', 'Broken with the kiln on, 2 days']] }]],
    };
  },

  /* 07 · refractory lining life */
  'refractory-life': now => ({
    tiles: [{ label: 'Lowest lining life', value: '41', unit: 'days', sub: 'at 36–40 m, burning zone', st: 'bad' }, { label: 'Next planned shutdown', value: '60', unit: 'days', sub: 'gap of 19 days', st: 'warn' }, { label: 'Hottest shell', value: '365', unit: '°C', sub: 'at 38 m · limit 380' },
      { label: 'Campaign so far', value: '214', unit: 'days', sub: 'last campaign 251 days' }, { label: 'Longer campaign', value: '5–15', unit: '%', sub: 'with planned brick changes' }],
    main: { title: 'Remaining lining life by zone', sub: 'days · the line is the planned shutdown', kind: 'chart', colorBy: true, unit: 'days', dec: 0, refs: [{ y: 60, label: 'Shutdown in 60 days', color: 'bad' }],
      data: cats(['0–8', '8–16', '16–24', '24–30', '30–36', '36–40', '40–46', '46–56', '56–64'], [260, 230, 180, 165, 120, 41, 98, 150, 110]).map(d => ({ ...d, name: `${d.name} m`, st: d.v < 60 ? 'bad' : d.v < 100 ? 'warn' : undefined })) },
    finding: { agent: 'Asset Health Agent', lines: ['The lining at 36–40 m has 41 days left, 19 days short of the planned shutdown. Coating fell after the burner change and the shell rose from 305 to 365 °C in 10 days.', 'Rebuild the coating with a longer flame and keep the shell fans on at 34–42 m. Plan a 6 m brick change at 35–41 m, or bring the shutdown forward by 3 weeks.'],
      facts: [['Shell at 38 m', '305 → 365 °C in 10 days', 'warn'], ['Coating at 38 m', '42 mm · normal 180 mm', 'bad'], ['Bricks for 6 m', 'magnesia-spinel · in stock']], actions: ['Plan the brick change', 'Flame 21 m'] },
    rows: [[
      { title: 'Shell temperature at 38 m', sub: '°C · 10 days', kind: 'trend', hours: false, data: days(now, 10, { v: { base: 305, drift: 62, noise: 3, dec: 0 } }, 'sh38'), unit: '°C', dec: 0, yDomain: [280, 400], refs: [{ y: 380, label: 'Limit 380', color: 'bad' }] },
      { title: 'Coating thickness by zone', sub: 'mm · estimate from the shell scan', kind: 'rows', colorBy: true, unit: 'mm', data: cats(['30–34 m', '34–36 m', '36–38 m', '38–40 m', '40–42 m', '42–46 m'], [182, 120, 64, 42, 96, 176]).map(d => ({ ...d, st: d.v < 60 ? 'bad' : d.v < 110 ? 'warn' : undefined })) },
      { title: 'How the life is estimated', sub: 'zone by zone', kind: 'node', node: <Steps items={[['Shell temperature', 'every 8 s from the scanner, for each 1 m of the kiln'], ['Coating and thermal load', 'from the shell, the flame camera and the heat input'], ['Wear rate', 'brick loss in mm a day against past campaigns'], ['Life left', 'days to the minimum safe lining at each zone']]} /> }]],
  }),

  /* 08 · WHRS power optimisation */
  whrs: now => {
    const d = hours(now, 48, { a: { base: 10.3, noise: 0.08, dec: 2 } }, 'whp').map((r, i) => ({ ...r, b: +(10.1 - 0.9 * (i / 47) - 0.22 * ((i % 8) / 8) + 0.06 * nz(`wh${i}`)).toFixed(2) }));
    return {
      tiles: [{ label: 'WHRS now', value: '9.2', unit: 'MW', sub: 'possible 10.3 MW', st: 'warn' }, { label: 'Gap to possible', value: '1.1', unit: 'MW', sub: '11 % of the heat recovery', st: 'warn' }, { label: 'PH boiler gas outlet', value: '238', unit: '°C', sub: '215 °C when clean', st: 'warn' },
        { label: 'AQC boiler inlet', value: '362', unit: '°C', sub: 'design 360 °C' }, { label: 'Share of plant power', value: '24', unit: '%', sub: 'at ₹0.9 per kWh' }],
      main: { title: 'WHRS generation · actual against possible', sub: 'MW · the model predicts the power possible at the kiln and cooler conditions now', legend: [['Possible (model)', 'base', 1], ['Actual', 'main', 1]], kind: 'trend', data: d, unit: 'MW', dec: 1, yDomain: [8, 11],
        series: [{ key: 'a', name: 'Possible', color: 'base', dash: '4 3' }, { key: 'b', name: 'Actual' }] },
      finding: { agent: 'Energy Agent', lines: ['WHRS makes 9.2 MW against 10.3 MW possible. The PH boiler gas outlet is 23 °C hotter than after a clean boiler: dust on the tubes.', 'Soot blow the PH boiler now and set the cycle to 4 h instead of 8 h. Worth 1.1 MW, about ₹5.5 lakh a week at ₹7.2 per kWh.'],
        facts: [['PH boiler outlet', '238 °C · clean 215 °C', 'warn'], ['Soot blow cycle', '8 h · model says 4 h'], ['Value', '₹2.9 crore a year']], actions: ['Soot blow now', 'Set the 4 h cycle'] },
      rows: [[
        { title: 'Where the 1.1 MW is lost', sub: 'MW', kind: 'rows', unit: 'MW', dec: 2, data: cats(['PH boiler fouling', 'AQC inlet temperature swing', 'Drum pressure setpoint', 'Condenser vacuum'], [0.7, 0.22, 0.12, 0.06]) },
        { title: 'Boiler gas temperatures', sub: '°C · now and clean', kind: 'table', head: ['Point', ['Now', 'n'], ['Clean', 'n']], rows: [['PH boiler inlet', '404', '370'], ['PH boiler outlet', { v: '238', neg: true }, '215'], ['AQC boiler inlet', '362', '360'], ['AQC boiler outlet', '108', '105']] },
        { title: 'Daily generation', sub: 'MWh · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 242, drift: -12, noise: 4, dec: 0 }, p: { base: 247, noise: 2, dec: 0 } }, 'whd'), unit: 'MWh', dec: 0, yDomain: [200, 260],
          series: [{ key: 'p', name: 'Possible', color: 'base', dash: '4 3' }, { key: 'v', name: 'Actual' }] }]],
    };
  },

  /* 09 · Blaine prediction */
  blaine: now => {
    const n = 144; const end = Math.floor(now / 3e5) * 3e5;
    const d = Array.from({ length: n }, (_, i) => { const v = 3150 + 22 * Math.sin(i / 14) + 10 * nz(`bl${i}`); return { t: end - (n - 1 - i) * 3e5, v: Math.round(v), lab: i % 24 === 20 ? Math.round(v + 14 * nz(`bll${i}`)) : null }; });
    return {
      tiles: [{ label: 'Blaine CM-1 · soft sensor', value: '3,150', unit: 'cm²/g', sub: 'every 5 min · OPC 53' }, { label: 'Blaine CM-2 · soft sensor', value: '3,120', unit: 'cm²/g', sub: 'every 5 min · OPC 53' }, { label: 'Last lab result', value: '3,138', unit: 'cm²/g', sub: 'CM-1 · 2 h ago' },
        { label: 'Model error', value: '±28', unit: 'cm²/g', sub: 'mean absolute, 30 days' }, { label: 'Off-target batches', value: '4', unit: 'this month', sub: '11 a month before go-live' }],
      main: { title: 'Blaine CM-1 · soft sensor against the lab', sub: 'cm²/g · every 5 min, lab every 2 h · 12 h', legend: [['Soft sensor', 'main', 1], ['Lab', 'base']], kind: 'trend', data: d, unit: 'cm²/g', dec: 0, yDomain: [2950, 3350],
        bands: [{ y1: 3000, y2: 3300, color: '#2f9e5b', opacity: 0.07 }], refs: [{ y: 3080, label: 'Recommended 3,080', color: 'good' }], series: [{ key: 'v', name: 'Soft sensor' }, { key: 'lab', name: 'Lab', type: 'dots', color: 'base' }] },
      finding: { agent: 'Quality Agent', lines: ['CM-1 grinds 70 cm²/g finer than the strength needs. The strength model predicts 57.1 MPa at 28 days at 3,080 cm²/g, above the OPC 53 grade with margin.', 'Lower the separator speed by 3 % to hold 3,080 cm²/g. The soft sensor holds the mill on target between lab checks. Worth 1.6 kWh/t on CM-1.'],
        facts: [['Lab checks', 'every 2 h'], ['Soft sensor', 'every 5 min'], ['Power', '−1.6 kWh/t · ₹19 lakh a year']], actions: ['Separator speed −3 %', 'Blaine target 3,080'] },
      rows: [[
        { title: 'Off-target batches', sub: 'per month · 15–30 % fewer', kind: 'chart', data: months(now, { v: { base: 12, drift: -8, noise: 1, dec: 0 } }, 'blm', 12).map((r, i) => ({ ...r, st: i < 6 ? 'base' : undefined })), colorBy: true, unit: 'batches', dec: 0 },
        { title: 'What the soft sensor reads', sub: 'weight in the model', kind: 'rows', unit: '%', data: cats(['Separator speed', 'Mill power', 'Feed rate', 'Mill outlet temperature', 'Clinker hardness (lab)', 'Gypsum share'], [34, 22, 17, 11, 9, 7]) }]],
    };
  },

  /* 10 · cement mill power */
  'mill-sec': now => ({
    tiles: [{ label: 'SEC · CM-1', value: '30.1', unit: 'kWh/t', sub: 'target 29.5', st: 'warn' }, { label: 'SEC · CM-2', value: '31.4', unit: 'kWh/t', sub: 'held at 152 t/h · bearing', st: 'warn' }, { label: 'Idle running today', value: '38', unit: 'min', sub: 'mills on, no feed' },
      { label: 'SEC excursions', value: '6', unit: 'this week', sub: 'each with a root cause' }, { label: 'Value at 1.5 % lower SEC', value: '₹82', unit: 'lakh a year', sub: 'both mills' }],
    main: { title: 'Mill specific energy (SEC)', sub: 'kWh/t · both mills · 48 h', legend: [['CM-1', 'main', 1], ['CM-2', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 29.7, drift: 0.4, noise: 0.25, dec: 1 }, b: { base: 30.2, ramp: [0.5, 1.2], noise: 0.3, dec: 1 } }, 'sec'), unit: 'kWh/t', dec: 1, yDomain: [27, 34],
      refs: [{ y: 29.5, label: 'Target 29.5', color: 'good' }], series: [{ key: 'a', name: 'CM-1' }, { key: 'b', name: 'CM-2', color: 'base' }] },
    finding: { agent: 'Energy Agent', lines: ['CM-1 SEC excursions come from worn media (filling 28.1 %) and a separator that grinds finer than needed; CM-2 loses 1.3 kWh/t at the reduced feed.', 'Top up 11 t of media at the weekly stop, lower the CM-1 separator speed by 3 % and raise grinding aid from 350 to 400 g/t. Stop the mills when the feed stops for more than 10 min.'],
      facts: [['Media filling', '28.1 % · design 30.5', 'warn'], ['Grinding aid', '350 g/t · model 400'], ['Idle running', '38 min today']], actions: ['Media top-up 11 t', 'Separator −3 %'] },
    rows: [[
      { title: 'Causes of SEC excursions', sub: 'share · last 30 days', kind: 'rows', unit: '%', data: cats(['Media wear', 'Separator speed', 'Clinker size and hardness', 'Grinding aid dosage', 'Idle running', 'Feed interruptions'], [36, 21, 16, 11, 10, 6]) },
      { title: 'Idle running', sub: 'minutes a day · 14 days', kind: 'chart', data: days(now, 14, { v: { base: 64, drift: -26, noise: 8, dec: 0 } }, 'idle').map(r => ({ ...r, name: new Date(r.t).getDate() + '' })), unit: 'min', dec: 0 },
      { title: 'Mill loading and SEC', sub: 'CM-1 · last 30 days', kind: 'table', head: ['Feed, t/h', ['Hours', 'n'], ['SEC, kWh/t', 'n']], rows: [['150–155', '41', '31.2'], ['155–160', '96', '30.6'], ['160–165', '228', '30.0'], ['165–170', '312', '29.6'], ['170–175', '43', '29.9']] }]],
  }),

  /* 11 · cement strength prediction */
  strength: now => {
    const lots = Array.from({ length: 30 }, (_, i) => { const v = 58.2 + 0.9 * nz(`st${i}`); return { name: `L${2611 - 29 + i}`, p: +v.toFixed(1), v: +(v + 0.6 * nz(`sa${i}`)).toFixed(1) }; });
    return {
      tiles: [{ label: '1-day strength · predicted', value: '24.6', unit: 'MPa', sub: 'OPC 53 · CM-1 now' }, { label: '3-day', value: '35.2', unit: 'MPa', sub: 'grade min 27' }, { label: '7-day', value: '45.1', unit: 'MPa', sub: 'grade min 37' },
        { label: '28-day', value: '58.4', unit: 'MPa', sub: 'grade min 53 · in 30 min, not 28 days' }, { label: 'Clinker factor', value: '0.920', unit: '', sub: 'recommended 0.905 (−1.6 %)' }],
      main: { title: '28-day strength · predicted against lab, by lot', sub: 'MPa · last 30 lots of OPC 53', legend: [['Predicted', 'main', 1], ['Lab at 28 days', 'base']], kind: 'chart', data: lots, unit: 'MPa', dec: 1, yDomain: [52, 62],
        refs: [{ y: 53, label: 'Grade 53', color: 'bad' }, { y: 56, label: 'Margin 56', color: 'warn' }], series: [{ key: 'p', name: 'Predicted', type: 'line' }, { key: 'v', name: 'Lab', type: 'dots', color: 'base' }] },
      finding: { agent: 'Quality Agent', lines: ['28-day strength of OPC 53 runs at 58.4 MPa with SD 1.4 MPa: 2.4 MPa above the 56 MPa safety margin. The model error is ±0.7 MPa.', 'Trim the clinker factor from 0.920 to 0.905 with 1.5 % more slag, and keep the predicted 28-day strength above 56 MPa. Worth about ₹1.2 crore a year.'],
        facts: [['28-day, predicted', '58.4 MPa'], ['Model error', '±0.7 MPa'], ['Clinker saved', '≈ 18,000 t a year']], actions: ['Trim clinker factor', 'Watch 1-day strength'] },
      rows: [[
        { title: 'Strength by age · this lot', sub: 'MPa · predicted against lab', legend: [['Predicted', 'main'], ['Lab', 'base']], kind: 'chart', data: [{ name: '1 day', p: 24.6, v: 24.1 }, { name: '3 days', p: 35.2, v: 35.6 }, { name: '7 days', p: 45.1, v: 44.7 }, { name: '28 days', p: 58.4, v: null }], unit: 'MPa', dec: 1,
          series: [{ key: 'p', name: 'Predicted' }, { key: 'v', name: 'Lab', color: 'base' }] },
        { title: 'What drives 28-day strength', sub: 'weight in the model', kind: 'rows', unit: '%', data: cats(['C₃S of the clinker', 'Blaine', 'Clinker factor', 'SO₃ in cement', 'Slag reactivity', 'Free lime'], [31, 24, 19, 11, 9, 6]) }]],
    };
  },

  /* 12 · power mix optimisation */
  'power-mix': now => {
    const H = Array.from({ length: 24 }, (_, h) => { const sun = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI)); const peak = h >= 18 && h < 22; const off = h < 6;
      const solar = +(11 * sun).toFixed(1), whrs = 9.6, cpp = 22.5, bess = peak ? 4 : off ? -3 : 0; const demand = 38.5 + (h >= 9 && h < 17 ? 1.5 : 0) + 0.6 * nz(`pd${h}`);
      return { name: String(h).padStart(2, '0'), cpp, whrs, solar, bess: Math.max(0, bess), grid: +Math.max(0, demand - cpp - whrs - solar - bess).toFixed(1), price: off ? 4.9 : peak ? 8.6 : 6.4 }; });
    return {
      tiles: [{ label: 'Plant demand now', value: '38.5', unit: 'MW', sub: 'forecast peak 40.6 MW at 14:00' }, { label: 'Blended power cost', value: '₹6.42', unit: '/kWh', sub: 'plan for today ₹6.38' }, { label: 'Solar now', value: '6.2', unit: 'MW', sub: 'captive 12 MWp' },
        { label: 'BESS state of charge', value: '82', unit: '%', sub: '10 MWh · discharge 18–22 h' }, { label: 'Grid import now', value: '7.8', unit: 'MW', sub: 'JVVNL HT-5 · contract 32 MVA' }],
      main: { title: 'Power plan for each hour of today', sub: 'MW by source · the agent picks the cheapest source for each slot', legend: [['Captive', 'base'], ['WHRS', 'soft'], ['Solar', '#e8a317'], ['BESS', 'faint'], ['Grid', 'main']], kind: 'chart', data: H, unit: 'MW', dec: 1, height: 236, barSize: 22,
        series: [{ key: 'cpp', name: 'Captive', color: 'base', stack: 's' }, { key: 'whrs', name: 'WHRS', color: 'soft', stack: 's' }, { key: 'solar', name: 'Solar', color: '#e8a317', stack: 's' }, { key: 'bess', name: 'BESS', color: 'faint', stack: 's' }, { key: 'grid', name: 'Grid', stack: 's' }] },
      finding: { agent: 'Energy Agent', lines: ['Grid power costs ₹8.6 per kWh from 18:00 to 22:00 and ₹4.9 before 06:00. The BESS and the CM-2 restart are not in step with that.', 'Charge the BESS from 02:00 to 05:00, discharge it from 18:00 to 22:00, and restart CM-2 at 11:00 in the solar slot. Saves about ₹38,000 today, ₹1.3 crore a year.'],
        facts: [['Peak tariff', '₹8.6 /kWh · 18–22 h'], ['Off-peak', '₹4.9 /kWh · 22–06 h'], ['WHRS', '₹0.9 /kWh · run at maximum']], actions: ['Approve today’s plan', 'Move CM-2 restart to 11:00'] },
      rows: [[
        { title: 'Cost of each source', sub: '₹ per kWh', kind: 'rows', unit: '₹/kWh', dec: 1, data: cats(['Grid, peak', 'Grid, normal', 'Captive (coal)', 'Grid, off-peak', 'BESS (charge and cycle)', 'Solar', 'WHRS'], [8.6, 6.4, 5.6, 4.9, 3.0, 2.9, 0.9]) },
        { title: 'Grid tariff by hour', sub: '₹ per kWh · time of day', kind: 'chart', data: H.map(r => ({ name: r.name, v: r.price, st: r.price > 8 ? 'bad' : r.price < 5 ? 'good' : undefined })), colorBy: true, unit: '₹/kWh', dec: 1, barSize: 14 }]],
    };
  },

  /* 13 · predictive maintenance */
  'pdm-fleet': now => ({
    tiles: [{ label: 'Critical machines watched', value: '38', unit: '', sub: 'fans, mills, motors, gearboxes' }, { label: 'Faults flagged', value: '3', unit: 'open', sub: 'weeks ahead of a failure', st: 'warn' }, { label: 'Highest risk', value: 'CM-02', unit: '', sub: 'main bearing · 6 days', st: 'bad' },
      { label: 'Maintenance cost', value: '₹236', unit: '/t', sub: '₹262 before · −10 %' }, { label: 'Planned work', value: '86', unit: '%', sub: '71 % before go-live' }],
    main: { title: 'Machines ranked by failure risk', sub: 'risk score 0–100 · vibration, temperature and load', kind: 'rows', colorBy: true, unit: 'score', yWidth: 210,
      data: cats(['CM-02 main bearing', 'Kiln main drive gearbox', 'Kiln ID fan', 'Raw mill fan', 'Coal mill classifier', 'Crusher bearing', 'Cooler fan 3', 'Packer 2 drive'], [92, 41, 28, 24, 22, 18, 15, 12]).map(d => ({ ...d, st: d.v >= 80 ? 'bad' : d.v >= 40 ? 'warn' : undefined })) },
    finding: { agent: 'Asset Health Agent', lines: ['CM-02 main bearing is 16 °C hotter than last week at the same load, and lube oil pressure is 0.3 bar lower: 6 days to the 85 °C trip at this rate.', 'Change the lube pump suction filter and clean the oil cooler in the next mill stop (WO 5200 1132). Run CM-02 at 152 t/h until then.'],
      facts: [['Bearing', '78 °C · alarm 80', 'bad'], ['Kiln gearbox', 'vibration 3.2 mm/s · watch'], ['Cost of a bearing failure', '≈ ₹48 lakh and 5 days']], actions: ['Approve WO 5200 1132', 'Hold CM-02 at 152 t/h'] },
    rows: [[
      { title: 'CM-02 main bearing', sub: '°C · 7 days', kind: 'trend', hours: false, data: hours(now, 168, { v: { base: 62, ramp: [0.43, 16], noise: 0.5, dec: 1 } }, 'pb'), unit: '°C', dec: 1, yDomain: [50, 90], refs: [{ y: 80, label: 'Alarm 80', color: 'warn' }, { y: 85, label: 'Trip 85', color: 'bad' }] },
      { title: 'Open findings and actions', sub: 'from the predictive models', kind: 'table', head: ['Machine', 'Fault', 'Life left', 'Action'],
        rows: [['CM-02 bearing', 'Lube oil flow', '6 days', 'WO 5200 1132'], ['CM-01 media', 'Media worn 11 t', '9 days', 'Top-up at stop'], ['BC-03 belt', 'Splice joint J3', '8 days', 'Notification 1004 2211'], ['Kiln gearbox', 'Gear mesh 2×', '> 60 days', 'Oil sample']] },
      { title: 'Work by type', sub: '% of maintenance hours · 12 months', kind: 'chart', data: months(now, { a: { base: 29, drift: -15, noise: 1, dec: 0 }, b: { base: 52, drift: 3, noise: 1, dec: 0 }, c: { base: 19, drift: 12, noise: 1, dec: 0 } }, 'wt', 12), unit: '%', dec: 0, barSize: 16, yDomain: [0, 100],
        series: [{ key: 'a', name: 'Breakdown', color: 'bad', stack: 'w' }, { key: 'b', name: 'Preventive', color: 'base', stack: 'w' }, { key: 'c', name: 'Predictive', stack: 'w' }], legend: [['Breakdown', 'bad'], ['Preventive', 'base'], ['Predictive', 'main']] }]],
  }),

  /* 15 · captive power plant APC and NHR */
  'cpp-apc': now => ({
    tiles: [{ label: 'CPP load', value: '22.5', unit: 'MW', sub: '25 MW unit · CFBC boiler' }, { label: 'Net heat rate', value: '2,860', unit: 'kcal/kWh', sub: 'design at this load 2,825', st: 'warn' }, { label: 'Combustion O₂', value: '4.2', unit: '%', sub: 'lowest safe 3.5 %', st: 'warn' },
      { label: 'Main steam temperature', value: '528', unit: '°C', sub: 'design 535 °C' }, { label: 'Auxiliary power', value: '9.6', unit: '%', sub: 'target 9.0 %' }],
    main: { title: 'Net heat rate', sub: 'kcal/kWh · 30 days · APC loops in advisory from day 21', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 2884, drift: -24, noise: 6, dec: 0 } }, 'nhr'), unit: 'kcal/kWh', dec: 0, yDomain: [2780, 2920],
      refs: [{ y: 2825, label: 'Design 2,825', color: 'good' }] },
    finding: { agent: 'Energy Agent', lines: ['NHR is 1.2 % over the design value at this load: O₂ runs 0.7 points high, steam is 7 °C under design and soot blowing runs on the clock.', 'Close the O₂ loop at 3.5 %, soot blow when the pass ΔP says so, hold steam at 535 °C with less spray, and run the most efficient pumps and fans first. Worth about ₹62 lakh a year.'],
      facts: [['O₂', '4.2 → 3.5 %', 'warn'], ['CO at 3.5 % O₂', '< 100 ppm'], ['NHR', '−1.2 % · 1–2 % possible']], actions: ['Approve the O₂ loop', 'Soot blow on ΔP'] },
    rows: [[
      { title: 'The four APC loops', sub: 'mode, now and target', kind: 'table', head: ['Loop', 'Mode', 'Now', 'Target', ['NHR effect', 'n']],
        rows: [['01 Combustion · lowest safe O₂', 'Advisory', '4.2 %', '3.5 %', '−0.6 %'], ['02 Soot blowing · only when it pays', 'Advisory', 'every 8 h', 'on ΔP', '−0.3 %'], ['03 Steam temperature · at design', 'Closed loop', '528 °C', '535 °C', '−0.2 %'], ['04 Auxiliary load · best pumps and fans first', 'Advisory', '9.6 %', '9.0 %', '−0.6 % net']] },
      { title: 'How a loop goes live', sub: 'safe by design', kind: 'node', node: <Steps items={[['Step tests', 'on the unit to learn the response'], ['Simulation', 'on a digital twin of the boiler and turbine'], ['Advisory', 'the operator applies the setpoint'], ['Closed loop over OPC', 'operator ON/OFF on every loop, setpoints clamped within engineer-set bands, and a watchdog that falls back to the base PID']]} /> }]],
  }),
});

/* 02 · conveyor belt vision */
const BeltVision = makeInspect({ title: 'Conveyor belt vision · splice joints, cover wear, sway and foreign objects on BC-03',
  cam: { id: 'VCAM-03', a: 'VCAM-03', t: 'joint', scene: 'belt', o: { colour: '#8a8178', tear: true }, title: 'Belt vision camera', loc: 'BC-03 · limestone belt to the stacker · 46 passes an hour', good: 'Belt healthy', bad: 'Joint opening', det: ['Splice J3 open 0.88', 'Belt healthy 0.97'] },
  tiles: [['VCAM-03', 'joint', 'Worst splice joint', 'J3 · work order at 50 %'], ['VCAM-03', 'wear', 'Top cover wear', 'mm · limit 4'], ['VCAM-03', 'sway', 'Belt sway at the head pulley', 'mm · trip 30'], ['VCAM-03', 'foreign', 'Foreign objects caught', 'per day']],
  defTitle: 'Findings this week', defSub: 'by class · camera count',
  defects: [['Splice joint opening', 1, 0], ['Cover wear > 2 mm', 3], ['Edge damage', 2], ['Foreign object (metal)', 2], ['Idler not turning', 4], ['Belt sway > 20 mm', 0]],
  decision: ['Belt healthy · keep running', 'Joint J3 opening · repair in the next crusher stop'],
  stats: [['Joints watched', ['14', '', 'BC-03']], ['Joint J3 open edge', ['19', 'mm', 'was 4 mm', 'warn']], ['Belt downtime', ['−34', '%', 'since go-live']], ['Work orders raised', ['6', '', 'this quarter']], ['A failed joint costs', ['14', 'h', 'crusher stop']]],
  how: ['A camera under the return belt sees every splice joint, the cover and the edges on each pass.', 'The model scores each joint and measures cover wear and sway against the last 30 days.', 'Metal and large stones on the carry side stop the belt before they cut it.', 'A finding raises a work order in SAP PM with the snapshot and the belt position.'],
  event: 'VCAM-03' });

/* 14 · vision-based safety on existing CCTV */
const PpeVision = makeWall({ title: 'Vision-based safety · PPE, restricted zones and unsafe acts from the existing CCTV',
  note: 'the existing 46 CCTV cameras feed one I/O Vision server; no new cameras',
  cams: [
    { id: 'CCTV-12', a: 'SCAM-01', t: 'ppe', scene: 'ppe', o: {}, title: 'Kiln burner platform', loc: 'CCTV-12 · kiln hood, 8 m level', good: 'PPE OK', bad: 'No face shield', det: ['No face shield 0.89', 'PPE OK'], status: r => `${nf1(r.v)} PPE misses this shift · limit 6` },
    { id: 'CCTV-07', a: 'SCAM-01', t: 'zone', scene: 'ppe', o: { zone: true }, title: 'Kiln tyre 2 zone', loc: 'CCTV-07 · kiln pier 2', good: 'Zone clear', bad: 'Person in the zone', det: ['Person in zone 0.92', 'Zone clear'], status: r => `${nf1(r.v)} zone entries this shift · limit 4` },
    { id: 'CCTV-21', a: 'BCAM-01', t: 'ppe_viol', scene: 'ppe', o: { forklift: true }, title: 'Truck loading bay 3', loc: 'CCTV-21 · packing plant', good: 'PPE OK', bad: 'No vest', det: ['No vest 0.87', 'PPE OK'], status: r => `${nf1(r.v)} PPE misses at loading · limit 4` },
    { id: 'CCTV-03', a: 'BC-03', t: 'tracking', scene: 'belt', o: { colour: '#8a8178' }, title: 'Limestone belt walkway', loc: 'CCTV-03 · BC-03 tail pulley', good: 'Walkway clear', bad: 'Person near the belt', det: ['Person near belt', 'Walkway clear'], status: () => 'Pull cords tested · guard in place' },
    { id: 'CCTV-30', a: 'SCAM-01', t: 'unsafe', scene: 'vehicle', o: {}, title: 'Main gate and weighbridge', loc: 'CCTV-30 · truck entry', good: 'Truck OK', bad: 'Tarpaulin open', det: ['Tarpaulin open 0.84', 'Truck OK'], status: r => `${nf1(r.v)} unsafe acts this shift · limit 4` },
    { id: 'CCTV-16', a: 'CML-01', t: 'co_ppm', scene: 'smoke', o: { kind: 'fire' }, title: 'Coal mill bag filter', loc: 'CCTV-16 · coal mill building', good: 'No smoke', bad: 'Smoke risk', det: ['CO rising · watch', 'No smoke'], status: r => `CO ${Math.round(r.v)} ppm · alarm 500` },
  ] });
function nf1(v) { return v == null ? '—' : Math.round(v).toString(); }

export default { ...boards, 'belt-vision': BeltVision, 'ppe-vision': PpeVision };
