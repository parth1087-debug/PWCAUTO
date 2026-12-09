/* Smart Copper (Tamravati Copper, Kakinada): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: section C shorts from low thiourea, anode weight spread, acid plant bed 1 cold, PSC-02 shell hot band. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg lost, copq: ₹ lakh per month. */
export const COPPER_CQ = {
  perUnit: 1000, contrib: 790, copq: 640, oeeTarget: 95,
  w: { 'Nodules on cathode': 1.4, 'Short-circuit burns': 1.6, 'Sulphate stains': 0.6, 'Anode fins and lugs': 0.4, 'Anode weight out of band': 0.5, 'Rod surface defects': 0.8, 'Lead above limit': 3 },
  causes: {
    'Nodules on cathode': ['Low thiourea or glue on one header; particles in the electrolyte from poor filtration', 'Header dosing flow checked each shift, cathode camera by section', 'Cell house manager'],
    'Short-circuit burns': ['Shorts left for more than one pass; bent cathodes and thick anodes', 'Thermal camera every crane pass, short removal on the same shift', 'Cell house manager'],
    'Sulphate stains': ['Poor washing at the stripping machine; electrolyte splash', 'Wash water temperature and nozzles in the PM', 'Refinery head'],
    'Anode fins and lugs': ['Worn moulds and uneven mould spray', 'Mould change by count, spray camera', 'Casting supervisor'],
    'Anode weight out of band': ['Ladle load cell drift, late charge heavy pours', 'Weekly ladle calibration, weight check every hour', 'Smelter head'],
    'Rod surface defects': ['Shaft furnace burner ratio, roll wear', 'CO in off-gas, roll change by tonnes', 'Rod mill head'],
    'Lead above limit': ['Anode lead from the concentrate blend, slime carry-over', 'Blend plan, electrolyte filtration', 'QA head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const COPPER_LOSS_META = { unit: 't', label: 'tonnes of copper', period: 'month', inr: 7.9, basis: 'LME copper with the Indian premium, about ₹7.9 lakh per tonne' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const COPPER_ECON = { unitValue: 790000, loss: { unit: 't', lakh: 7.9 }, lossBasis: 'cathode value ₹7.9 lakh per tonne' };
