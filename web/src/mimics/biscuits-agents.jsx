/* FMCG biscuits: the agent boards. One board for the subject of each agent:
   giveaway-board · bake-quality · oven-gas · changeover-allergen · waste-rework · sku-margin
   App boards (stat tiles, charts, one agent finding), built on the textiles board components. Data: shared/analytics/biscuits-agents.js. */
import React, { useMemo } from 'react';
import { Card } from '../components/ui.jsx';
import { giveawayBoard, bakeQuality, ovenGas, changeover, waste, skuMargin, GA, BQ, GAS, CHG, WST } from '../shared/analytics/biscuits-agents.js';
import { Css, Tiles, Leg, Finding, Chart, Rows, Dots, ShareBars, Table, useTones, nf } from './textiles-agents-ui.jsx';

const Board = ({ children }) => <div className="txa"><Css />{children}</div>;
const signed = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v), d)}`;

/* ============================ 1. give-away ============================ */
function GiveawayBoard({ c }) {
  const p = useTones(); const d = useMemo(() => giveawayBoard(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Line 1 mean pack weight', value: nf(d.now.wt, 2), unit: 'g', sub: `Declared ${GA.declared} g · target ${GA.target} g`, st: d.exG > 0.4 ? 'warn' : '' },
      { label: 'Above target', value: signed(d.exG, 2), unit: 'g a pack', sub: 'Product given away' },
      { label: 'Biscuit given away', value: nf(d.kgDay, 0), unit: 'kg a day', sub: `${GA.ppm} packs/min × ${GA.hours} h` },
      { label: 'Value', value: `₹${nf(d.inrDay, 1)}`, unit: 'k a day', sub: `₹${nf(d.yearLakh, 0)} lakh a year at this rate` },
      { label: 'Dough piece weight', value: nf(d.now.piece, 2), unit: 'g', sub: 'Moulder MLD-L1 · 7.9–8.5 g' }]} />
    <div className="grid g21">
      <Card title="Mean pack weight and dough piece weight" sub="line 1 · 48 h" actions={<Leg items={[['Pack weight', p.main, 1], ['Target', p.bad]]} />}>
        <Chart data={d.series} x="t" time hours dec={2} unit="g" height={250} yDomain={[77, 79]} ticks={[77, 77.5, 78, 78.5, 79]}
          refs={[{ y: GA.target, label: `Target ${GA.target} g`, color: p.bad }]} xRefs={[{ x: d.tLot, label: 'New flour lot', pos: 'insideTopLeft' }, { x: d.tFlag, label: 'Agent flag', pos: 'insideBottomRight' }]}
          series={[{ key: 'wt', name: 'Pack weight' }]} />
      </Card>
      <Finding agent="Packing & Give-away Agent"
        lines={[`Pack weight on line 1 rose to ${nf(d.now.wt, 2)} g after flour lot FL-2207 came in. The dough piece weight rose with it, to ${nf(d.now.piece, 2)} g.`, 'The packer is right: the extra weight is made at the moulder. Reset the roll gap; do not lower the checkweigher.']}
        facts={[['Flour water absorption', '58.6 % · was 57.2 %'], ['Spread of pack weight', `${nf(d.now.sd, 2)} g · σ`], ['Under-weight rejects', '0.3 % · no change']]}
        actions={['Reset moulder roll gap', 'Piece weight check each hour', 'Tell QA about lot FL-2207']} />
    </div>
    <div className="grid g3">
      <Card title="Dough piece weight" sub="g · 48 h">
        <Chart data={d.series} x="t" time hours dec={2} unit="g" yDomain={[8, 8.7]} ticks={[8, 8.2, 8.4, 8.6]} refs={[{ y: 8.5, label: 'Limit 8.5', color: p.bad }]} xRefs={[{ x: d.tLot }]} series={[{ key: 'piece', name: 'Piece weight' }]} />
      </Card>
      <Card title="Give-away by line" sub="g above declared · now">
        <Chart data={d.lines} dec={1} unit="g" yDomain={[0, 5]} series={[{ key: 'tgt', name: 'Needed', type: 'bar', color: p.base }, { key: 'v', name: 'Actual', type: 'bar' }]} barSize={22} />
      </Card>
      <Card title="Give-away by month" sub="% of declared weight · plant">
        <Chart data={d.months} dec={1} unit="%" yDomain={[3, 5.5]} refs={[{ y: 3.5, label: 'Target 3.5 %', color: p.bad }]} series={[{ key: 'v', name: 'Give-away', type: 'bar' }]} barSize={26} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Pack weight by shift" sub="g · range and mean · line 1" actions={<Leg items={[['Range', p.soft], ['Mean', p.main]]} />}>
        <Chart data={d.shifts} dec={2} unit="g" yDomain={[77, 79.2]} refs={[{ y: GA.target }]} series={[{ key: 'range', name: 'Range', type: 'range', color: p.soft }, { key: 'mean', name: 'Mean', type: 'dots' }]} />
      </Card>
      <Card title="How the target is set" sub="Legal Metrology, 75 g pack">
        <Table head={['Item', ['g', 'n'], 'Note']} rows={[['Declared weight', '75.0', 'printed on the pack'], ['Tolerable negative error', '4.5', 'no pack may be below 70.5 g'], ['Average must be at least', '75.0', 'over the batch'], ['Spread of the line, 3σ', '2.5', 'σ 0.82 g today'], ['Target mean', '77.8', 'declared + 3σ + 0.3 g margin'], [{ v: 'Running mean now' }, { v: nf(d.now.wt, 2), neg: d.exG > 0.4 }, 'what the agent watches']]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 2. bake quality ============================ */
function BakeQuality({ c }) {
  const p = useTones(); const d = useMemo(() => bakeQuality(c.db.now), [c.db.now]);
  const win = [{ x1: d.tTrip, x2: d.series[24].t, label: 'Burner out' }];
  return <Board>
    <Tiles items={[
      { label: 'Zone 2 temperature', value: nf(d.now.z2, 0), unit: '°C', sub: `Set ${BQ.z2} °C · OVN-L2`, st: 'bad' },
      { label: 'Bake colour (L*)', value: nf(d.now.colour, 1), unit: 'L*', sub: `Band ${BQ.colour[0]}–${BQ.colour[1]} · higher is paler`, st: 'bad' },
      { label: 'Moisture', value: nf(d.now.moist, 2), unit: '%', sub: `Limit ${BQ.moist} % for shelf life`, st: 'bad' },
      { label: 'Biscuits on hold', value: nf(d.held, 1), unit: 't', sub: 'Since the burner tripped' },
      { label: 'Agent lead', value: '15', unit: 'min', sub: 'Before the hourly QA check' }]} />
    <div className="grid g21">
      <Card title="Zone 2 temperature and bake colour" sub="OVN-L2 · 24 h" actions={<Leg items={[['Zone 2', p.main, 1], ['Colour', p.base, 1]]} />}>
        <Chart data={d.series} x="t" time hours dec={0} unit="°C" height={250} yDomain={[222, 252]} bands={win} refs={[{ y: 235, label: 'Low limit 235 °C', color: p.bad }]}
          xRefs={[{ x: d.tFlag, label: 'Agent flag', pos: 'insideBottomRight' }]} series={[{ key: 'z2', name: 'Zone 2' }]} />
      </Card>
      <Finding agent="Baking Process Agent"
        lines={[`Burner Z2-B3 on oven 2 lost its flame ${nf((d.series[24].t - d.tTrip) / 3600e3, 0)} h ago. Zone 2 is at ${nf(d.now.z2, 0)} °C and lanes 1 to 4 bake pale and moist.`, 'Slow the band to 9.1 m/min to hold the colour until the igniter is changed; hold the product made since the trip for a moisture check.']}
        facts={[['Burner Z2-B3 ionisation', '0 µA · flame failure', 'bad'], ['Trips on Z2-B3, 7 days', '3'], ['Pale biscuits, lanes 1–4', '69 L* · others 64.6']]}
        actions={['Change Z2-B3 igniter and flame rod', 'Band to 9.1 m/min', 'Hold 3.8 t for moisture check']} />
    </div>
    <div className="grid g3">
      <Card title="Bake colour by lane" sub="L* · last hour">
        <Chart data={d.lanes} dec={1} unit="L*" yDomain={[56, 72]} refs={[{ y: BQ.colour[1], label: 'Limit 66', color: p.bad }]} series={[{ key: 'v', name: 'Colour', type: 'bar' }]} colorFn={x => (x.hot ? p.bad : null)} barSize={16} />
      </Card>
      <Card title="Moisture" sub="% · NIR · 24 h">
        <Chart data={d.series} x="t" time hours dec={2} unit="%" yDomain={[1.6, 3.4]} bands={win.map(w => ({ ...w, label: undefined }))} refs={[{ y: BQ.moist, label: 'Limit 2.8 %', color: p.bad }]} series={[{ key: 'moist', name: 'Moisture' }]} />
      </Card>
      <Card title="Zone 2 burners" sub="flame and trips">
        <Table head={['Burner', ['Flame %', 'n'], ['Ion µA', 'n'], ['Trips 7 d', 'n']]} rows={d.burners.map(b => [b.name, { v: b.flame, neg: !b.flame }, { v: nf(b.ion, 1), neg: !b.flame }, { v: b.trips, neg: b.trips > 1 }])} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Findings by class" sub="pieces · this shift · VIS-L2">
        <Rows data={d.classes} unit="pieces" yWidth={150} series={[{ key: 'v', name: 'Pieces' }]} barSize={12} />
      </Card>
      <Card title="Band speed" sub="m/min · 24 h">
        <Chart data={d.series} x="t" time hours dec={2} unit="m/min" yDomain={[8.8, 9.8]} bands={win.map(w => ({ ...w, label: undefined }))} series={[{ key: 'band', name: 'Band speed' }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 3. oven gas ============================ */
function OvenGas({ c }) {
  const p = useTones(); const d = useMemo(() => ovenGas(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Gas per tonne, plant', value: nf(d.avg, 1), unit: 'Nm³/t', sub: `Target ${GAS.target} · benchmark ${GAS.bench[0]}–${GAS.bench[1]}`, st: 'warn' },
      { label: 'Oven 3', value: nf(d.ovens[2].v, 1), unit: 'Nm³/t', sub: `Flue O₂ ${nf(d.ovens[2].o2, 1)} % · aim 3–4 %`, st: 'warn' },
      { label: 'Oven 1', value: nf(d.ovens[0].v, 1), unit: 'Nm³/t', sub: 'Best oven this month' },
      { label: 'Above target', value: `₹${nf(d.over, 1)}`, unit: 'lakh a month', sub: `Gas at ₹${GAS.price}/Nm³` },
      { label: 'Idle running', value: '18', unit: '%', sub: 'Of oven gas, at breaks and waits' }]} />
    <div className="grid g21">
      <Card title="Gas per tonne by oven" sub="Nm³/t · 14 days" actions={<Leg items={[['Oven 1', p.base, 1], ['Oven 2', p.soft, 1], ['Oven 3', p.main, 1]]} />}>
        <Chart data={d.days} x="t" time dec={1} unit="Nm³/t" height={250} yDomain={[20, 28]} bands={[{ y1: GAS.bench[0], y2: GAS.bench[1], color: p.main, opacity: 0.06 }]}
          series={[{ key: 'l1', name: 'Oven 1', color: p.base }, { key: 'l2', name: 'Oven 2', color: p.soft }, { key: 'l3', name: 'Oven 3' }]} />
      </Card>
      <Finding agent="Utilities & Energy Agent"
        lines={[`Oven 3 burns ${nf(d.ovens[2].v - d.ovens[0].v, 1)} Nm³ more per tonne than oven 1 for a similar biscuit. Its flue O₂ is ${nf(d.ovens[2].o2, 1)} %: too much excess air.`, 'Tune the air-gas ratio on the oven 3 burners and close the extraction damper by one step; the oven 1 settings are the guide.']}
        facts={[['Flue temperature, oven 3', `${d.ovens[2].flue} °C · oven 1 ${d.ovens[0].flue} °C`], ['Saving if tuned', '≈ 1.8 Nm³/t · ₹2.9 lakh a month'], ['Oven 2 today', 'up: burner Z2-B3 out', 'bad']]}
        actions={['Combustion tuning, oven 3', 'Damper one step closed', 'Burner-off at long breaks']} />
    </div>
    <div className="grid g3">
      <Card title="Gas per tonne against output" sub="one dot per shift · oven 3">
        <Dots x="x" y="y" xName="Output" yName="Gas" xUnit="t/h" yUnit="Nm³/t" xDomain={[1.4, 2.9]} xTicks={[1.5, 2, 2.5]} groups={[{ name: 'Shifts', data: d.pts, color: p.main }]} />
      </Card>
      <Card title="Where the oven heat goes" sub="% of gas energy · oven 3">
        <Rows data={d.losses} unit="%" yWidth={170} series={[{ key: 'v', name: 'Share' }]} barSize={12} />
      </Card>
      <Card title="Ovens now" sub="flue gas">
        <Table head={['Oven', ['Nm³/t', 'n'], ['Flue °C', 'n'], ['O₂ %', 'n']]} rows={d.ovens.map(o => [o.name, nf(o.v, 1), o.flue, { v: nf(o.o2, 1), neg: o.o2 > 5 }])} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 4. allergen changeover ============================ */
function ChangeoverAllergen({ c }) {
  const p = useTones(); const d = useMemo(() => changeover(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Changeover, average', value: d.avg, unit: 'min', sub: `Target ${CHG.target} min · last 12`, st: 'warn' },
      { label: 'Allergen changeovers', value: d.recent.filter(x => x.allergen).length, unit: 'of 12', sub: 'Milk, soy or mustard in or out' },
      { label: 'Swab fails', value: d.swabFails, unit: 'of 4', sub: 'Re-clean before release', st: 'bad' },
      { label: 'Line time lost', value: nf(d.lostH, 1), unit: 'h', sub: 'Above target, last 12' },
      { label: 'Next allergen change', value: '14:20', unit: 'today', sub: 'Line 2 · vanilla → choco' }]} />
    <div className="grid g21">
      <Card title="Changeover time" sub="min · last 12 changes on line 2" actions={<Leg items={[['Allergen', p.main], ['Other', p.base]]} />}>
        <Chart data={d.recent} dec={0} unit="min" height={250} refs={[{ y: CHG.target, label: `Target ${CHG.target} min`, color: p.bad }]} series={[{ key: 'v', name: 'Changeover', type: 'bar' }]} colorFn={x => (x.allergen ? null : p.base)} barSize={22} />
      </Card>
      <Finding agent="Biscuit Quality Agent"
        lines={['Allergen changeovers on line 2 take 52 min against 31 min for the others. The wet clean of the cream circuit and the swab wait take most of the time.', 'Run the swab test on the rapid reader at the line and pre-stage the clean nozzle set: about 14 min saved, and the allergen form is filled in on the tablet.']}
        facts={[['Last swab fail', 'Cream hose coupling · milk', 'bad'], ['Form', 'Allergen changeover · signed by QA'], ['Plan', 'Group milk SKUs in one run a day']]}
        actions={['Open the allergen changeover form', 'Pre-stage nozzle set', 'Plan milk SKUs together']} />
    </div>
    <div className="grid g2">
      <Card title="Steps of an allergen changeover" sub="min · now against best run" actions={<Leg items={[['Now', p.main], ['Best', p.base]]} />}>
        <Rows data={d.steps} unit="min" yWidth={230} series={[{ key: 'now', name: 'Now' }, { key: 'best', name: 'Best', color: p.base }]} barSize={9} />
      </Card>
      <Card title="Changeover matrix" sub="what each change needs">
        <Table head={['Change', 'Allergen', 'Clean', ['Min', 'n']]} rows={d.matrix.map(m => [m[0], m[1], m[2], { v: m[3], neg: m[3] > 45 }])} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 5. waste and rework ============================ */
function WasteRework({ c }) {
  const p = useTones(); const d = useMemo(() => waste(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Waste today', value: nf(d.now, 2), unit: '%', sub: `Target ${WST.target} % of dough`, st: 'warn' },
      { label: 'Waste today', value: nf(d.tDay, 1), unit: 't', sub: 'Of 165 t planned' },
      { label: 'Above target', value: `₹${nf(d.lakhMonth, 1)}`, unit: 'lakh a month', sub: 'At ₹92 a kg factory cost' },
      { label: 'Rework in dough', value: nf(d.rework[13].v, 1), unit: '%', sub: 'Limit 8 % · taste and spread' },
      { label: 'Biggest source', value: 'Broken', unit: '', sub: 'At the oven exit, line 2' }]} />
    <div className="grid g21">
      <Card title="Waste by stage" sub="% of dough · 14 days" actions={<Leg items={[['Dough', p.tone(3)], ['Bake', p.main], ['Pack', p.soft], ['Film', p.base]]} />}>
        <Chart data={d.days} x="t" time dec={1} unit="%" height={250} refs={[{ y: WST.target, label: `Target ${WST.target} %`, color: p.bad }]}
          series={[{ key: 'dough', name: 'Dough', type: 'bar', stack: 'w', color: p.tone(3) }, { key: 'bake', name: 'Bake', type: 'bar', stack: 'w' }, { key: 'pack', name: 'Pack', type: 'bar', stack: 'w', color: p.soft }, { key: 'film', name: 'Film', type: 'bar', stack: 'w', color: p.base }]} barSize={18} />
      </Card>
      <Finding agent="Shift Report Agent"
        lines={['Bake waste rose today on line 2: pale rejects after burner Z2-B3 tripped, and more broken pieces from warm dough in mixer 2.', 'Rework in the dough is now 7.2 %. Keep it under 8 %, or the Cream biscuits spread and the pack weight moves.']}
        facts={[['Line 2 bake waste', '1.7 % · normal 1.1 %', 'bad'], ['Mixer 2 dough', '32.6 °C · limit 31'], ['Rework mill', 'running 2 shifts']]}
        actions={['Add to shift report', 'Cap rework at 7 %', 'Fix chiller CH-01 supply']} />
    </div>
    <div className="grid g2">
      <Card title="Waste by source" sub="% of dough · today, with where it goes">
        <Table head={['Source', ['%', 'n'], 'Goes to']} rows={d.src.map(s => [s.name, nf(s.v, 2), s.route])} />
      </Card>
      <Card title="Rework in the dough" sub="% · 14 days">
        <Chart data={d.rework} x="t" time dec={1} unit="%" yDomain={[3, 10]} refs={[{ y: 8, label: 'Limit 8 %', color: p.bad }]} series={[{ key: 'v', name: 'Rework' }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 6. SKU margin ============================ */
function SkuMargin({ c }) {
  const p = useTones(); const d = useMemo(() => skuMargin(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Contribution, weighted', value: `₹${nf(d.wc, 1)}`, unit: 'per kg', sub: 'Across the five SKUs' },
      { label: 'Contribution today', value: `₹${nf(d.lakhDay, 1)}`, unit: 'lakh', sub: '165 t at today’s mix' },
      { label: 'Flour (maida)', value: `₹${nf(d.months[5].flour, 1)}`, unit: 'per kg', sub: `Up from ₹${nf(d.months[0].flour, 1)} in ${d.months[0].name}`, st: 'warn' },
      { label: 'Palm oil', value: `₹${d.months[5].palm}`, unit: 'per kg', sub: `Up from ₹${d.months[0].palm} in ${d.months[0].name}`, st: 'warn' },
      { label: 'Lowest SKU', value: 'Glucose', unit: '', sub: `₹${nf(d.skus[0].c, 1)} per kg` }]} />
    <div className="grid g21">
      <Card title="Price split by SKU" sub="raw material and packing · conversion · contribution">
        <ShareBars rows={d.skus} />
      </Card>
      <Finding agent="Packing & Give-away Agent"
        lines={[`Glucose earns ₹${nf(d.skus[0].c, 1)} a kg against ₹${nf(d.skus[1].c, 1)} for Cream vanilla. Flour and palm oil rose ${nf(d.months[5].flour - d.months[0].flour, 1)} and ${d.months[5].palm - d.months[0].palm} ₹/kg in six months.`, 'Each gram of give-away on Glucose costs more than its margin can carry: fix line 1 first, then raise the export order price.']}
        facts={[['Give-away cost, Glucose', '₹1.1 per kg'], ['Export order, Glucose 200 g', '₹13.4/kg · lowest'], ['Cream SKU price rise', '+₹4/kg from next month']]}
        actions={['Review export price', 'Fix line 1 give-away', 'Share with sales']} />
    </div>
    <div className="grid g3">
      <Card title="Contribution bridge" sub="₹/kg · last month to this month">
        <Chart data={d.bridge} dec={1} unit="₹/kg" series={[{ key: 'v', name: '₹/kg', type: 'bar' }]} colorFn={x => (x.v < 0 ? p.bad : null)} barSize={22} angle={-25} />
      </Card>
      <Card title="Flour and palm oil" sub="₹/kg · 6 months" actions={<Leg items={[['Flour', p.main, 1], ['Sugar', p.base, 1]]} />}>
        <Chart data={d.months} dec={1} unit="₹/kg" yDomain={[28, 46]} series={[{ key: 'flour', name: 'Flour' }, { key: 'sugar', name: 'Sugar', color: p.base }]} />
      </Card>
      <Card title="Orders below average" sub="₹/kg contribution">
        <Table head={['Order', ['t', 'n'], ['₹/kg', 'n']]} rows={d.orders.map(o => [o[0], o[2], { v: nf(o[4], 1), neg: o[4] < d.wc }])} />
      </Card>
    </div>
  </Board>;
}

export default { 'giveaway-board': GiveawayBoard, 'bake-quality': BakeQuality, 'oven-gas': OvenGas, 'changeover-allergen': ChangeoverAllergen, 'waste-rework': WasteRework, 'sku-margin': SkuMargin };
