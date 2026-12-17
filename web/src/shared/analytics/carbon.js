/* Smart Carbon Black (Shyamal Carbon, Dahej): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: reactor 3 quench nozzle (iodine high), MUF-02 torn bags, tank 2 low-BMCI cargo, pelletiser 4 binder, TGB-01 fouling, reactor 2 choke refractory. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg lost, copq: ₹ lakh per month. */
export const CARBON_CQ = {
  perUnit: 1000, contrib: 105, copq: 85, oeeTarget: 96,
  w: { 'Iodine out of band': 1.2, 'OAN out of band': 1.2, 'Soft pellets and fines': 0.8, 'Sieve residue high': 1.5, 'Moisture high': 0.5, 'Grit and foreign matter': 2 },
  causes: {
    'Iodine out of band': ['Quench nozzle wear or blockage, air-oil ratio drift, oil quality change', 'Quench flow and smoke temperature watched against each sample', 'Production head'],
    'OAN out of band': ['Potassium additive dosing, oil injector wear', 'Additive flow check each shift, injector change by hours', 'Production head'],
    'Soft pellets and fines': ['Low binder, wrong water ratio, worn pins', 'Binder flow and pin shaft current watched, pellet camera', 'Finishing in-charge'],
    'Sieve residue high': ['Refractory pieces and coke from the reactor, torn screens', 'Magnet and screen checks, reactor shell scan', 'QA head'],
    'Moisture high': ['Dryer burner short of tail gas, high feed rate', 'Dryer shell temperature and feed watched', 'Finishing in-charge'],
    'Grit and foreign matter': ['Conveying wear, open hatches', 'Hatch checks on the round', 'QA head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const CARBON_LOSS_META = { unit: 't', label: 'tonnes of carbon black', period: 'month', inr: 1.05, basis: 'rubber-grade carbon black at about ₹1.05 lakh per tonne' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const CARBON_ECON = { unitValue: 105000, loss: { unit: 't', lakh: 1.05 }, lossBasis: 'carbon black value ₹1.05 lakh per tonne' };
