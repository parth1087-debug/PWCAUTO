/* Conductors and cables: reference data for the cost and quality boards and for the special screens.
   Deterministic demo data, consistent with the demo config (206 t/day plan, conversion cost ₹18.7/kg, give-away 4.9 %, metal scrap 2.3 %). */

/* ---------- built-in boards (mapped in analytics/extra.js) ---------- */
/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg of product not made, copq: ₹ lakh per month. */
export const CABLES_CQ = {
  perUnit: 1000, contrib: 14, copq: 240, oeeTarget: 75,
  w: { 'Lumps and neck-downs': 1.4, 'Spark faults (pinholes)': 1.8, 'Diameter or thickness out of limit': 1.2, 'Print not legible or wrong': 0.5, 'Scratches and die lines': 0.7, 'Eccentricity above limit': 1.3, 'Missing or broken wire': 2.2, 'Short length': 2.6, 'Burn marks and colour streaks': 0.9, 'HV or partial discharge test failure': 6 },
  causes: {
    'Lumps and neck-downs': ['Gels from wet or old compound, a choked screen pack and melt pressure swings', 'Screen pack change every 7 days; compound moisture check for each lot', 'Extrusion manager'],
    'Spark faults (pinholes)': ['Compound moisture above 300 ppm and contamination at the hopper', 'Hopper dryer temperature alarm; feed from sealed bags', 'Extrusion manager'],
    'Diameter or thickness out of limit': ['Diameter loop left in manual after a size change; screw speed added by hand', 'Loop in automatic within 200 m; target nominal plus 4.5 %', 'Extrusion manager'],
    'Print not legible or wrong': ['Ink viscosity, nozzle blockage and wrong text after an order change', 'OCR check of every metre mark; printer text from the order', 'Shift in-charge'],
    'Scratches and die lines': ['Build-up on the die lip and a damaged guide roller', 'Clean the die at each drum change; check guide rollers weekly', 'Extrusion manager'],
    'Eccentricity above limit': ['Tip and die not centred after a tooling change', 'Centre with the X-ray gauge before the line goes to speed', 'Extrusion manager'],
    'Missing or broken wire': ['Bobbin run-out and wire breaks not seen at the strander or armouring machine', 'Wire-break detection by camera with a line stop', 'Drawing manager'],
    'Short length': ['Spark fault cuts, wire breaks and length counter errors', 'Fewer faults at source; length check against the order at the take-up', 'Planning head'],
    'Burn marks and colour streaks': ['Compound overheated in the head after a long stop; poor colour change purge', 'Purge by the start-up checklist; lower zone temperatures during a stop', 'Shift in-charge'],
    'HV or partial discharge test failure': ['Voids and contamination in the insulation; low cure on the CCV line', 'Cure model on every drum; hold when a curing zone is out of limit', 'Quality head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const CABLES_LOSS_META = { unit: 'h', label: 'lost line and machine hours', period: 'month', inr: 0.2, basis: 'contribution of a line hour (206 t/day over 6 line groups × ₹14 per kg)' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const CABLES_ECON = { unitValue: 14000, loss: { unit: 'h', lakh: 0.2 }, lossBasis: '1.43 t/h per line group × ₹14,000/t contribution' };

/* ---------- extrusion lines: product on the line now ---------- */
/** nominal and min: thickness in mm (min = standard minimum at any point); target: plant target above nominal, %;
    under: diameter under the layer, mm; density g/cm³; price ₹/kg; run: running hours a day. */
export const EXT_LINES = [
  { id: 'EX-01', kind: 'insulation', name: 'Insulation line 1', product: '2.5 mm² copper core · PVC', order: 'SO-48102', compound: 'PVC type A', nominal: 0.8, min: 0.62, target: 4, under: 2.01, density: 1.45, price: 88, run: 21 },
  { id: 'EX-02', kind: 'insulation', name: 'Insulation line 2', product: '300 mm² aluminium sector core · XLPE', order: 'SO-48217', compound: 'XLPE (sioplas)', nominal: 1.8, min: 1.52, target: 4, under: 20.4, density: 0.92, price: 142, run: 20.5 },
  { id: 'EX-03', kind: 'insulation', name: 'Insulation line 3', product: '185 mm² aluminium core · XLPE', order: 'SO-48190', compound: 'XLPE (sioplas)', nominal: 1.6, min: 1.34, target: 4, under: 16.0, density: 0.92, price: 142, run: 20.5 },
  { id: 'SH-01', kind: 'sheath', name: 'Sheath line 1 · inner sheath', product: '3.5C × 300 mm² A2XFY · inner sheath', order: 'SO-48217', compound: 'PVC ST2', nominal: 0.7, min: 0.5, target: 4.5, under: 44.6, density: 1.5, price: 78, run: 21, conc: 0.9 },
  { id: 'SH-02', kind: 'sheath', name: 'Sheath line 2 · outer sheath', product: '3.5C × 300 mm² A2XFY 1.1 kV · outer sheath', order: 'SO-48217', compound: 'PVC ST2 black', nominal: 2.8, min: 2.04, target: 4.5, under: 49.4, density: 1.45, price: 96, run: 21.6, conc: 0.883 },
];
/** Compound in grams per metre for a layer of thickness t over diameter d. */
export const gramsPerMetre = (d, t, density) => Math.PI * (d + t) * t * density;
/** Give-away numbers of one line from its live give-away %, eccentricity % and line speed (m/min). */
export function giveaway(line, gaPct, eccPct, speed) {
  const avg = line.nominal * (1 + gaPct / 100), tgt = line.nominal * (1 + line.target / 100);
  const thin = line.kind === 'sheath' ? avg * line.conc : avg * (1 - (eccPct ?? 5) / 100);
  const gNow = gramsPerMetre(line.under, avg, line.density), gTgt = gramsPerMetre(line.under, tgt, line.density), gNom = gramsPerMetre(line.under, line.nominal, line.density);
  const mDay = (speed || 0) * 60 * line.run;
  const kgDay = ((gNow - gTgt) * mDay) / 1000, kgDayNom = ((gNow - gNom) * mDay) / 1000;
  return { avg, tgt, thin, gExtra: gNow - gTgt, gNow, kgDay, kgDayNom, inrDay: kgDay * line.price, inrDayNom: kgDayNom * line.price, kmDay: mDay / 1000 };
}

/* ---------- CCV line: drums of the running order ---------- */
/** 33 kV 1C × 400 mm² XLPE. hot: lab hot-set elongation % when the cure was normal; pd: partial discharge pC. The three newest drums follow the live state of curing zone 3. */
export const CCV_DRUMS = [
  { id: 'D-3313', m: 940, hot: 76, pd: null, at: 'on the line' },
  { id: 'D-3312', m: 985, hot: 73, pd: null, at: 'end sample in the lab' },
  { id: 'D-3311', m: 975, hot: 71, pd: null, at: 'waiting for degassing' },
  { id: 'D-3310', m: 990, hot: 74, pd: 2.1, at: 'degassing · day 3 of 5' },
  { id: 'D-3309', m: 1000, hot: 69, pd: 1.8, at: 'screened and sheathed' },
  { id: 'D-3308', m: 995, hot: 72, pd: 2.4, at: 'routine test passed' },
];

/* ---------- vision: cable surface and print inspection ---------- */
/** Defect classes of the surface model. act: decision the class leads to; base: share of findings in a normal shift (%). */
export const SURF_CLASSES = [
  { key: 'lump', name: 'Lump', act: 'Repair', base: 24, cause: 'Gel or unmelted compound; screen pack' },
  { key: 'neck', name: 'Neck-down', act: 'Hold', base: 12, cause: 'Melt pressure dip, capstan slip' },
  { key: 'pinhole', name: 'Pinhole', act: 'Hold', base: 10, cause: 'Compound moisture, air in the melt' },
  { key: 'scratch', name: 'Scratch or die line', act: 'Repair', base: 19, cause: 'Die lip build-up, guide roller' },
  { key: 'burn', name: 'Burn mark', act: 'Repair', base: 8, cause: 'Compound overheated in the head' },
  { key: 'streak', name: 'Colour streak', act: 'Repair', base: 9, cause: 'Colour change purge not complete' },
  { key: 'print', name: 'Print not legible', act: 'Reprint', base: 18, cause: 'Ink viscosity, blocked nozzle' },
];
export const PRINT_TEXT = { brand: 'SATMALA', size: '3.5C X 300 SQMM', type: 'A2XFY', volt: '1100 V', year: '2026' };

/* ---------- camera wall ---------- */
export const WALL_CAMS = [
  { id: 'CAM-ST1-02', scene: 'strander', title: 'Missing or broken wire at the closing die', loc: 'Strander 1 · 54 bobbins · ACSR Moose', asset: 'STV-01' },
  { id: 'CAM-DW-01', scene: 'winding', title: 'Drum winding · traverse and layers', loc: 'Conductor take-up DW-01', asset: 'DWV-01' },
  { id: 'CAM-YD-06', scene: 'yard', title: 'Drum label OCR and yard location', loc: 'Drum yard · row C', asset: 'DWV-01' },
  { id: 'CAM-MF-03', scene: 'furnace', title: 'Furnace floor PPE', loc: 'Rod mill · melting furnace charging side', asset: 'SFV-01' },
  { id: 'CAM-AR-01', scene: 'cage', title: 'Rotating cage zone · no entry while running', loc: 'Armouring machine AR-01', asset: 'SFV-01' },
  { id: 'CAM-LB-02', scene: 'loading', title: 'Loading check · drums against the order', loc: 'Loading bay 2', asset: 'YD-01' },
];
