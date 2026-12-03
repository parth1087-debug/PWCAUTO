/* Textiles: the agent boards. One board for the subject of each agent:
   polymer-stability · spinning-breaks · texturising-quality · grade-change · energy-per-kg · margin-per-kg
   App boards (stat tiles, charts, one agent finding), not process drawings. Data: shared/analytics/textiles-agents.js. */
import React, { useMemo } from 'react';
import { Card } from '../components/ui.jsx';
import { polymer, spinning, texturising, gradeChange, energy, margin, IV_BAND, COOH_LIMIT, VAC_LIMIT, BREAK_LIMIT, HOT, HEATER, T2_LIMIT, UTILS, PRICE } from '../shared/analytics/textiles-agents.js';
import { Css, Tiles, Leg, Finding, Chart, Rows, Dots, HeatMap, ShareBars, Table, useTones, nf } from './textiles-agents-ui.jsx';

const Board = ({ children }) => <div className="txa"><Css />{children}</div>;
const signed = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v), d)}`;

/* ============================ 1. polymer stability ============================ */
function PolymerStability({ c }) {
  const p = useTones(); const d = useMemo(() => polymer(c.db.now), [c.db.now]);
  const win = [{ x1: d.tFrom, x2: d.tTo, label: 'Drift' }];
  return <Board>
    <Tiles items={[
      { label: 'IV now', value: nf(d.now.iv, 3), unit: 'dl/g', sub: `Band ${IV_BAND[0]} to ${IV_BAND[1]}` },
      { label: 'COOH now', value: nf(d.now.cooh, 1), unit: 'meq/kg', sub: `Limit ${COOH_LIMIT}` },
      { label: 'IV inside ±0.005', value: nf(d.inCentre, 1), unit: '%', sub: 'Last 72 h' },
      { label: 'Off-grade at rate changes', value: nf(d.offTotal, 1), unit: 't', sub: 'Last 8 changes' },
      { label: 'Warning lead', value: nf(d.lead, 0), unit: 'h', sub: 'Before the effect in spinning' }]} />
    <div className="grid g21">
      <Card title="IV against band" sub="dl/g · 72 h" actions={<Leg items={[['IV', p.main, 1], ['Band', p.faint]]} />}>
        <Chart data={d.series} x="t" time hours dec={3} unit="dl/g" height={250} yDomain={[0.626, 0.654]} ticks={[0.63, 0.635, 0.64, 0.645, 0.65]} yWidth={50}
          bands={[{ y1: IV_BAND[0], y2: IV_BAND[1], color: p.main, opacity: 0.07 }, ...win]}
          xRefs={[{ x: d.tFlag, label: 'Agent flag', pos: 'insideBottomRight' }, { x: d.tEffect, label: 'Effect in spinning', pos: 'insideBottomLeft' }]}
          series={[{ key: 'iv', name: 'IV' }]} />
      </Card>
      <Finding agent="Polymer stability agent"
        lines={[`IV fell to ${nf(d.ivMin, 3)} dl/g when the finisher vacuum rose to ${nf(d.vacMax, 2)} mbar.`, `The flag came ${nf(d.lead, 0)} h before the effect in spinning. IV stayed in band.`]}
        facts={[['Cause', 'Low ejector steam pressure'], ['Finisher vacuum now', `${nf(d.now.vac, 2)} mbar`], ['POY line 2 breaks', '1.6 per t, no change']]}
        actions={['Check ejector steam trap', 'Tell the spinning shift', 'Add to shift report']} />
    </div>
    <div className="grid g3">
      <Card title="COOH against limit" sub="meq/kg · 72 h">
        <Chart data={d.series} x="t" time hours dec={0} unit="meq/kg" yDomain={[22, 34]} bands={win.map(w => ({ ...w, label: undefined }))} refs={[{ y: COOH_LIMIT, label: `Limit ${COOH_LIMIT}`, color: p.bad }]} series={[{ key: 'cooh', name: 'COOH' }]} />
      </Card>
      <Card title="Finisher vacuum" sub="mbar abs · 72 h">
        <Chart data={d.series} x="t" time hours dec={1} unit="mbar" yDomain={[0.8, 2.2]} ticks={[0.8, 1.2, 1.6, 2]} bands={win.map(w => ({ ...w, label: undefined }))} refs={[{ y: VAC_LIMIT, label: `Limit ${VAC_LIMIT}`, color: p.bad }]} series={[{ key: 'vac', name: 'Vacuum' }]} />
      </Card>
      <Card title="Melt temperature" sub="°C at finisher outlet · 72 h">
        <Chart data={d.series} x="t" time hours dec={1} unit="°C" yDomain={[282, 286]} bands={win.map(w => ({ ...w, label: undefined }))} series={[{ key: 'melt', name: 'Melt temperature' }]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Off-grade at rate changes" sub="t for each change" actions={<Leg items={[[`Best ${nf(d.offBest, 1)} t`, p.axis, 1]]} />}>
        <Chart data={d.offgrade} dec={1} unit="t" refs={[{ y: d.offBest }]} series={[{ key: 'v', name: 'Off-grade', type: 'bar' }]} />
      </Card>
      <Card title="IV by shift" sub="dl/g · range and mean" actions={<Leg items={[['Range', p.soft], ['Mean', p.main]]} />}>
        <Chart data={d.shifts} dec={3} unit="dl/g" yDomain={[0.63, 0.65]} yWidth={50} refs={[{ y: 0.64 }]} series={[{ key: 'range', name: 'Range', type: 'range', color: p.soft }, { key: 'mean', name: 'Mean', type: 'dots' }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 2. spinning breaks ============================ */
function SpinningBreaks({ c }) {
  const p = useTones(); const d = useMemo(() => spinning(c.db.now), [c.db.now]);
  const hot = d.pos.filter(x => x.hot), rest = d.pos.filter(x => !x.hot);
  return <Board>
    <Tiles items={[
      { label: 'POY line 1 breaks', value: nf(d.lines[0].v, 1), unit: 'per t', sub: `Limit ${BREAK_LIMIT}`, st: 'bad' },
      { label: 'POY line 2 breaks', value: nf(d.lines[1].v, 1), unit: 'per t', sub: 'Same polymer and product' },
      { label: 'Full doff, line 1', value: nf(d.fullDoff, 1), unit: '%', sub: 'Target 97 %', st: 'warn' },
      { label: 'Packs past 40 days', value: d.oldPacks, unit: 'of 48', sub: 'Change limit 45 days' },
      { label: 'Loss', value: `₹${nf(d.lossLakh, 1)}`, unit: 'lakh a day', sub: 'Waste and B grade' }]} />
    <div className="grid g21">
      <Card title="Breaks by position and day" sub="POY line 1 · 48 positions · 7 days" actions={<Leg items={[['0', p.heat(0)], ['2', p.heat(2)], ['5 and more', p.heat(5)]]} />}>
        <HeatMap rows={d.days} cols={d.pos.map(x => x.p)} values={d.days.map((_, di) => d.pos.map(x => x.cells[di]))} max={5} unit="breaks" mark={HOT} />
      </Card>
      <Finding agent="Spinning breaks agent"
        lines={[`${d.hotShare} % of the breaks on line 1 are on positions ${HOT[0]} to ${HOT[1]}.`, `Quench air is at ${nf(d.quench, 2)} m/s, and ${d.oldPacks} spin packs are past 40 days.`]}
        facts={[['Quench filter QA-201', '228 Pa · limit 180', 'bad'], ['Pack pressure, 9 to 17', '224 to 229 bar']]}
        actions={['Change quench filter', `Plan pack change ${HOT[0]}–${HOT[1]}`, 'Check spinnerets']} />
    </div>
    <div className="grid g3">
      <Card title="Breaks by line" sub="breaks per t · now">
        <Chart data={d.lines} dec={0} yDomain={[0, 4]} ticks={[0, 1, 2, 3, 4]} unit="per t" refs={[{ y: BREAK_LIMIT, label: `Limit ${BREAK_LIMIT}`, color: p.bad }]} series={[{ key: 'v', name: 'Breaks', type: 'bar' }]} colorFn={x => (x.v > BREAK_LIMIT ? p.bad : null)} barSize={38} />
      </Card>
      <Card title="Top 10 positions" sub="POY line 1 · breaks in 7 days">
        <Rows data={d.top} unit="breaks" yWidth={52} series={[{ key: 'v', name: 'Breaks' }]} colorFn={x => (x.hot ? null : p.base)} barSize={12} />
      </Card>
      <Card title="Breaks against pack age" sub="one dot for each position" actions={<Leg items={[[`Positions ${HOT[0]}–${HOT[1]}`, p.main], ['Other', p.base]]} />}>
        <Dots x="age" y="breaks" xName="Pack age" yName="Breaks" xUnit="days" xDomain={[0, 48]} xTicks={[0, 10, 20, 30, 40]} refs={[{ x: 45, label: '45 d' }]}
          groups={[{ name: 'Other', data: rest, color: p.base }, { name: 'Hot', data: hot, color: p.main }]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Full doff" sub="% of packages · 7 days" actions={<Leg items={[['Line 1', p.main, 1], ['Line 2', p.base, 1]]} />}>
        <Chart data={d.doff} x="t" time dec={0} unit="%" yDomain={[88, 98]} ticks={[88, 90, 92, 94, 96, 98]} refs={[{ y: 97, label: 'Target 97', color: p.good }]} series={[{ key: 'l2', name: 'POY line 2', color: p.base }, { key: 'l1', name: 'POY line 1' }]} />
      </Card>
      <Card title="Downgrade causes" sub="packages · POY and FDY · 7 days">
        <Rows data={d.downgrade} unit="packages" yWidth={176} colorFn={(x, s) => (d.downgrade.indexOf(x) < 2 ? null : p.soft)} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 3. texturising quality ============================ */
function TexturisingQuality({ c }) {
  const p = useTones(); const d = useMemo(() => texturising(c.db.now), [c.db.now]);
  const d4 = d.machines.find(m => m.bad);
  const col = x => (x.bad ? p.bad : null);
  return <Board>
    <Tiles items={[
      { label: 'A grade, DTY hall', value: nf(d.aHall, 1), unit: '%', sub: '7 days' },
      { label: 'Best machine', value: nf(d4.best, 1), unit: '%', sub: 'DTY-01 · merge M-1508' },
      { label: 'DTY-04 gap to best', value: signed(d4.a - d4.best), unit: 'points', sub: 'Same merge and denier', st: 'bad' },
      { label: 'Packages on hold', value: d.held, unit: `· ${nf(d.heldT, 2)} t`, sub: 'Lot D4-2611-18', st: 'warn' },
      { label: 'Heater zone 7', value: nf(d.zone7, 1), unit: '°C', sub: `Limit ${HEATER.limit} °C`, st: 'bad' }]} />
    <div className="grid g21">
      <Card title="A grade by machine" sub="% · 7 days" actions={<Leg items={[['Machine', p.main], ['Best on the same merge', p.base]]} />}>
        <Chart data={d.machines} dec={0} unit="%" height={250} yDomain={[90, 98]} barSize={34} series={[{ key: 'a', name: 'A grade', type: 'bar' }, { key: 'best', name: 'Best on the same merge', type: 'bar', color: p.base }]} colorFn={(x, s) => (s.key === 'a' && x.bad ? p.bad : null)} />
      </Card>
      <Finding agent="Texturising quality agent"
        lines={[`DTY-04 heater zone 7 is at ${nf(d.zone7, 1)} °C. The limit is ${HEATER.limit} °C.`, `${d.held} packages from positions 145 to 168 will dye darker.`]}
        facts={[['Cause', 'Zone 7 sensor reads low'], ['Dye uptake, position 152', '104.1 % · limit 103', 'bad'], ['Downgrade against claim', '₹1.4 lakh · ₹12–15 lakh']]}
        actions={[`Hold ${d.held} packages`, 'Change zone 7 sensor', 'Dye test by row']} />
    </div>
    <div className="grid g3">
      <Card title="Broken filaments" sub="per kg · 7 days" actions={<Leg items={[[`Best ${nf(d.bestBf, 2)}`, p.axis, 1]]} />}>
        <Chart data={d.machines} dec={2} unit="per kg" refs={[{ y: d.bestBf }]} series={[{ key: 'bf', name: 'Broken filaments', type: 'bar' }]} colorFn={col} barSize={26} />
      </Card>
      <Card title="T2 tension CV" sub="% · 7 days" actions={<Leg items={[[`Best ${nf(d.bestCv, 1)}`, p.axis, 1]]} />}>
        <Chart data={d.machines} dec={1} unit="%" refs={[{ y: d.bestCv }]} series={[{ key: 'cv', name: 'T2 CV', type: 'bar' }]} colorFn={col} barSize={26} />
      </Card>
      <Card title="Heater deviation, DTY-04" sub={`°C from ${HEATER.set} °C · 12 zones`}>
        <Chart data={d.zones} dec={0} unit="°C" yDomain={[-4, 8]} ticks={[-3, 0, 3, 6]} refs={[{ y: HEATER.tol, label: `+${HEATER.tol}`, color: p.bad }, { y: -HEATER.tol, label: `−${HEATER.tol}`, color: p.bad, pos: 'insideBottomRight' }]} series={[{ key: 'v', name: 'Deviation', type: 'bar' }]} colorFn={x => (Math.abs(x.v) > HEATER.tol ? p.bad : null)} barSize={18} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="T2 tension" sub="cN · 24 h" actions={<Leg items={[['DTY-04 zone 7', p.main, 1], ['DTY-01', p.base, 1]]} />}>
        <Chart data={d.t2} x="t" time hours dec={0} unit="cN" yDomain={[30, 42]} refs={[{ y: T2_LIMIT, label: `Limit ${T2_LIMIT}`, color: p.bad }]} series={[{ key: 'd1', name: 'DTY-01', color: p.base }, { key: 'd4', name: 'DTY-04 zone 7' }]} />
      </Card>
      <Card title="Packages on hold" sub="DTY 150/48 SD · merge M-1508">
        <Table head={['Pallet', 'Positions', ['Packages', 'n'], ['Dye uptake', 'n'], 'Status']} rows={d.hold} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 4. grade change ============================ */
function GradeChange({ c }) {
  const p = useTones(); const d = useMemo(() => gradeChange(c.db.now), [c.db.now]);
  const two = [['Last change', p.main], ['Best past change', p.base]];
  return <Board>
    <Tiles items={[
      { label: 'Waste, last change', value: nf(d.last.last, 2), unit: 't', sub: d.last.name, st: 'warn' },
      { label: 'Best past change', value: nf(d.last.best, 2), unit: 't', sub: 'Same product pair' },
      { label: 'Changeover time', value: d.last.min, unit: 'min', sub: `Best ${d.last.bestMin} min` },
      { label: 'Waste, last 30 days', value: nf(d.monthWaste, 1), unit: 't', sub: `${d.monthChanges} changes` },
      { label: 'Recipes kept', value: d.recipeTotal, unit: '', sub: 'With the best changeover' }]} />
    <div className="grid g21">
      <Card title="Transition waste by product pair" sub="t for each change" actions={<Leg items={two} />}>
        <Rows data={d.pairs} dec={1} unit="t" height={250} yWidth={148} barSize={11} series={[{ key: 'last', name: 'Last change' }, { key: 'best', name: 'Best past change', color: p.base }]} />
      </Card>
      <Finding agent="Grade-change and recipe agent"
        lines={[`Next change: ${d.next.pair} on ${d.next.line}, ${d.next.when}.`, `The best past change made ${nf(d.next.best.best, 2)} t of waste in ${d.next.best.bestMin} min.`]}
        facts={[['Best change', `${d.next.bestOn} · shift B`], ['Last change', `${nf(d.next.best.last, 2)} t · ${d.next.best.min} min`], ['Waste to save', `${nf(d.next.best.last - d.next.best.best, 2)} t`]]}
        actions={['Send steps to shift A', 'Load recipe on FDY line 1']} />
    </div>
    <div className="grid g3">
      <Card title="Changeover time" sub="min for each change" actions={<Leg items={[['Last', p.main], ['Best', p.base]]} />}>
        <Rows data={d.pairs} unit="min" yWidth={140} barSize={8} series={[{ key: 'min', name: 'Last change' }, { key: 'bestMin', name: 'Best past change', color: p.base }]} />
      </Card>
      <Card title="Transition waste by month" sub="t · 12 months">
        <Chart data={d.months} dec={0} unit="t" barSize={20} series={[{ key: 'v', name: 'Waste', type: 'bar' }]} />
      </Card>
      <Card title="Recipes kept" sub="count by product family">
        <Chart data={d.recipes} dec={0} barSize={26} series={[{ key: 'v', name: 'Recipes', type: 'bar' }]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Best changeover steps" sub={`${d.next.pair} · ${d.next.line}`}>
        <Table head={['#', 'Step', ['At min', 'n']]} rows={d.steps.map(([s, m], i) => [i + 1, s, m])} />
      </Card>
      <Card title="Last 10 changes" sub="t of waste for each change" actions={<Leg items={[['Waste', p.main], ['Best of the pair', p.axis]]} />}>
        <Chart data={d.recent.map(x => ({ ...x, tip: `${x.name} · ${x.pair}` }))} dec={1} unit="t" height={250} barSize={22} series={[{ key: 'v', name: 'Waste', type: 'bar' }, { key: 'best', name: 'Best of the pair', type: 'dots', color: p.axis }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 5. energy per kg ============================ */
function EnergyPerKg({ c }) {
  const p = useTones(); const d = useMemo(() => energy(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Specific power', value: nf(d.kwh, 3), unit: 'kWh/kg', sub: `Target ${nf(d.target, 3)}`, st: 'warn' },
      { label: 'Best week', value: nf(d.bestWeek, 3), unit: 'kWh/kg', sub: 'Same product mix' },
      { label: 'Fuel', value: nf(d.fuel, 1), unit: 'Sm³/t', sub: 'Gas for HTM heaters' },
      { label: 'Idle running', value: d.idleTotal, unit: 'h', sub: 'Last 7 days' },
      { label: 'Renewable share', value: d.renewableNow, unit: '%', sub: 'Of power this month' }]} />
    <div className="grid g21">
      <Card title="Power per kg by day" sub="kWh per kg · 30 days" actions={<Leg items={[['Complex', p.main, 1], ['Best week', p.good, 1]]} />}>
        <Chart data={d.daily} x="t" time dec={2} tipDec={3} unit="kWh/kg" height={250} yDomain={[0.87, 0.94]} ticks={[0.88, 0.9, 0.92, 0.94]} refs={[{ y: d.bestWeek, label: `Best week ${nf(d.bestWeek, 3)}`, color: p.good }]} series={[{ key: 'v', name: 'kWh per kg' }]} />
      </Card>
      <Finding agent="Energy per kg agent"
        lines={[`ATY uses ${nf((d.products[3].kwh / d.products[3].best - 1) * 100, 0)} % more power for each kg than in its best week.`, `Compressor CMP-01 is at ${nf(d.air, 3)} kWh/Nm³, and the ATY hall has air leaks.`]}
        facts={[['Compressed air in ATY', '0.64 kWh/kg'], ['CMP-02, same header', '0.110 kWh/Nm³'], ['Value', '₹41 lakh a year']]}
        actions={['Run CMP-02 as base', 'Plan intercooler cleaning', 'Start leak round']} />
    </div>
    <div className="grid g3">
      <Card title="Power by product" sub="kWh per kg" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
        <Chart data={d.products} dec={1} unit="kWh/kg" barSize={16} series={[{ key: 'kwh', name: 'Now', type: 'bar' }, { key: 'best', name: 'Best week', type: 'bar', color: p.base }]} />
      </Card>
      <Card title="Fuel by product" sub="Sm³ of gas per t">
        <Chart data={d.products} dec={0} unit="Sm³/t" barSize={26} series={[{ key: 'fuel', name: 'Fuel', type: 'bar' }]} />
      </Card>
      <Card title="Power by utility" sub="kWh per kg">
        <Chart data={d.products} dec={1} unit="kWh/kg" barSize={26} series={UTILS.map(([k, name], i) => ({ key: k, name, type: 'bar', stack: 'u', color: p.tone(i) }))} />
        <div style={{ marginTop: 8 }}><Leg items={UTILS.map(([, name], i) => [name, p.tone(i)])} /></div>
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Idle running" sub="h · 7 days">
        <Rows data={d.idle} unit="h" yWidth={196} />
      </Card>
      <Card title="Renewable share" sub="% of power · 12 months">
        <Chart data={d.renewable} dec={0} unit="%" barSize={20} series={[{ key: 'v', name: 'Renewable share', type: 'bar' }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 6. margin per kg ============================ */
function MarginPerKg({ c }) {
  const p = useTones(); const d = useMemo(() => margin(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Contribution', value: `₹${nf(d.contribution, 1)}`, unit: 'per kg', sub: 'Product mix of today' },
      { label: 'PTA', value: `₹${nf(PRICE.pta, 1)}`, unit: 'per kg', sub: `${signed(d.ptaWeek)} % in 7 days` },
      { label: 'MEG', value: `₹${nf(PRICE.meg, 1)}`, unit: 'per kg', sub: `${signed(d.megWeek)} % in 7 days` },
      { label: 'Orders below cost', value: d.orders.length, unit: `of ${d.openOrders}`, sub: `₹${nf(d.lossLakh, 1)} lakh at risk`, st: 'bad' },
      { label: 'Best family', value: `₹${nf(d.best.c, 1)}`, unit: 'per kg', sub: d.best.name }]} />
    <div className="grid g21">
      <Card title="Price split by family" sub="₹ per kg · prices of today" actions={<Leg items={[['Raw material', p.base], ['Conversion', p.soft], ['Contribution', p.main]]} />}>
        <ShareBars rows={d.families} />
      </Card>
      <Finding agent="Margin per kg agent"
        lines={[`${d.orders.length} open orders lose money at the PTA and MEG prices of today.`, `The loss is ₹${nf(d.lossLakh, 1)} lakh if they run at the booked price.`]}
        facts={[['Largest loss', `${d.orders[1][0]} · ₹${nf(d.orders[1][2] * -d.orders[1][4] / 100, 1)} lakh`], ['POY to DTY step', `+₹${nf(d.families[2].c - d.families[0].c, 1)} per kg`]]}
        actions={[`Re-quote ${d.orders.length} orders`, 'Send to the sales head']} />
    </div>
    <div className="grid g3">
      <Card title="Contribution by family" sub="₹ per kg" actions={<Leg items={[['Today', p.main], ['Last month', p.base]]} />}>
        <Chart data={d.families} dec={0} unit="₹/kg" barSize={16} series={[{ key: 'c', name: 'Today', type: 'bar' }, { key: 'prev', name: 'Last month', type: 'bar', color: p.base }]} />
      </Card>
      <Card title="PTA and MEG price" sub="₹ per kg · 90 days" actions={<Leg items={[['PTA', p.main, 1], ['MEG', p.base, 1]]} />}>
        <Chart data={d.prices} x="t" time dec={0} unit="₹/kg" yDomain={[48, 82]} ticks={[50, 60, 70, 80]} series={[{ key: 'pta', name: 'PTA' }, { key: 'meg', name: 'MEG', color: p.base }]} />
      </Card>
      <Card title="Contribution by segment" sub="₹ per kg">
        <Rows data={d.segments} dec={1} unit="₹/kg" yWidth={150} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Orders below cost" sub="open orders · prices of today">
        <Table head={['Order', 'Product', ['t', 'n'], ['Price ₹/kg', 'n'], ['Contribution ₹/kg', 'n']]} rows={d.orders.map(o => [o[0], o[1], o[2], nf(o[3], 1), { v: signed(o[4]), neg: true }])} />
      </Card>
      <Card title="Contribution trend" sub="₹ per kg · 12 weeks">
        <Chart data={d.weeks} dec={0} unit="₹/kg" yDomain={[5.5, 8]} ticks={[6, 7, 8]} series={[{ key: 'v', name: 'Contribution' }]} />
      </Card>
    </div>
  </Board>;
}

export default { 'polymer-stability': PolymerStability, 'spinning-breaks': SpinningBreaks, 'texturising-quality': TexturisingQuality, 'grade-change': GradeChange, 'energy-per-kg': EnergyPerKg, 'margin-per-kg': MarginPerKg };
