/* Smart Aluminium (Vindhya Aluminium, Bargarh): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: pot 134 low-current anode A07, pot 279 localised anode effects, rodding cold iron, FTP bag dp. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg lost, copq: ₹ lakh per month. */
export const ALU_CQ = {
  perUnit: 1000, contrib: 230, copq: 520, oeeTarget: 98,
  w: { 'Low-current anode (high resistance)': 1.2, 'Anode spikes': 1.4, 'Cracked new anodes': 0.8, 'Billet cracks': 0.6, 'Metal Fe above P1020': 0.4, 'Ingot dross': 0.3, 'High stub voltage drop': 1.0 },
  causes: {
    'Low-current anode (high resistance)': ['Poor stub-to-carbon joint, anode set too high, cracked anode', 'Anode current sensor on every rod, setting fork check, stub drop test', 'Potroom manager'],
    'Anode spikes': ['Carbon dust and bath under the anode, poor butt cleaning', 'Current pattern of the anode, butt camera', 'Process engineer'],
    'Cracked new anodes': ['Baking fire too fast, thermal shock at setting', 'Fire curve control, preheat on the pot', 'Carbon plant head'],
    'Billet cracks': ['Mould water flow and casting speed start-up', 'Water flow alarm, speed ramp in the recipe', 'Cast house head'],
    'Metal Fe above P1020': ['Exposed anode rods and steel tools in the bath', 'Rod sensors flag spikes, rod check', 'Potline head'],
    'Ingot dross': ['Metal temperature and skimming', 'Holding furnace temperature band', 'Cast house head'],
    'High stub voltage drop': ['Cast iron poured cold, stub hole not cleaned', 'Iron temperature alarm, anode camera', 'Carbon plant head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const ALU_LOSS_META = { unit: 't', label: 'tonnes of metal', period: 'month', inr: 2.3, basis: 'LME aluminium with the Indian premium, about ₹2.3 lakh per tonne' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const ALU_ECON = { unitValue: 230000, loss: { unit: 't', lakh: 2.3 }, lossBasis: 'metal value ₹2.3 lakh per tonne' };
