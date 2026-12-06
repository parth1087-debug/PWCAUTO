/* Smart Pulp & Fibre (Tapti Cellulose, Ukai): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: SP-02 breaks, viscose filterability, spin bath acid, CS₂ bed 3, wet fibre. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg, copq: ₹ lakh per month. */
export const PFIB_CQ = {
  perUnit: 1000, contrib: 42, copq: 380, oeeTarget: 96,
  w: { 'Filament breaks and laps': 0.2, 'Low tenacity': 0.8, 'Denier variation': 0.6, 'Low whiteness': 0.4, 'Fibre too wet': 0.3, 'Over-length fibre': 0.5 },
  causes: {
    'Filament breaks and laps': ['Gel in viscose, blinded candle filters, worn spinnerets', 'Break counts at every spinneret, filterability alarm', 'Spinning head'],
    'Low tenacity': ['Spin bath acid low, stretch ratio drift', 'Bath chemistry trend, evaporator fouling alarm', 'Spinning head'],
    'Denier variation': ['Metering pump wear, viscose viscosity swings', 'Pump speed check, viscosity control', 'Viscose head'],
    'Low whiteness': ['Bleach plant brightness, sulphur in fibre', 'Brightness and desulphurisation control', 'Pulp mill head'],
    'Fibre too wet': ['Dryer traps failed, dryer speed', 'Exit moisture control, trap survey', 'Utilities head'],
    'Over-length fibre': ['Cutter blade wear', 'Blade change by tonnage', 'After-treatment head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const PFIB_LOSS_META = { unit: 't', label: 'tonnes of fibre', period: 'month', inr: 0.42, basis: 'contribution of about ₹42,000 per tonne of VSF' };
/** dash-ov.js → ₹ per tonne not made. */
export const PFIB_ECON = { unitValue: 42000, loss: { unit: 't', lakh: 0.42 }, lossBasis: 'contribution ₹42,000 per tonne' };
