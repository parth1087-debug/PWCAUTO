/* Smart Water (Indrayani Jal Seva, Talegaon): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: BL-02 at fixed speed, filter 6 short runs, alum overdose, CETP COD above consent, RO-01 fouling, DP-03 low efficiency. */

/** dash-cq.js → cost and quality board. Here "defects" are hours outside a quality norm. perUnit: ML, contrib: ₹ per ML, copq: ₹ lakh per month. */
export const WATER_CQ = {
  perUnit: 1, contrib: 7000, copq: 38, oeeTarget: 98,
  w: { 'Tail-end chlorine below 0.2 mg/L': 2, 'Treated water above 1 NTU': 4, 'CETP COD above 250 mg/L': 6, 'Residual aluminium above 0.2 mg/L': 3, 'STP NH₄-N above 5 mg/L': 3, 'STP TSS above 20 mg/L': 3 },
  causes: {
    'Tail-end chlorine below 0.2 mg/L': ['Long residence in far DMAs, low outlet dose', 'Outlet chlorine 1.2 mg/L, booster at the far reservoir', 'Network head'],
    'Treated water above 1 NTU': ['Filter breakthrough, short runs, mud balls', 'Filtered turbidity on every filter, backwash on head loss', 'WTP head'],
    'CETP COD above 250 mg/L': ['High-COD slugs from member units, low MLSS', 'Online COD at member chambers, emergency tank', 'CETP head'],
    'Residual aluminium above 0.2 mg/L': ['Alum overdose, low pH in the clarifier', 'Dose from raw turbidity, jar test each shift', 'WTP chemist'],
    'STP NH₄-N above 5 mg/L': ['Low DO, short aeration phase, cold sewage', 'DO control per basin, cycle time watch', 'STP head'],
    'STP TSS above 20 mg/L': ['Decanter too fast, bulking sludge', 'SV30 each round, decant rate limit', 'STP head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const WATER_LOSS_META = { unit: 'h', label: 'equipment hours lost', period: 'month', inr: 0.25, basis: 'water not treated or reused, about ₹25,000 per hour lost' };
/** dash-ov.js → ₹ per ML. */
export const WATER_ECON = { unitValue: 7000, loss: { unit: 'h', lakh: 0.25 }, lossBasis: 'about ₹7,000 per ML treated; ₹25,000 per hour lost' };
