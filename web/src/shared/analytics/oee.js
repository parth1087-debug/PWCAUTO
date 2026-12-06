/* Smart OEE (Vardhan Industries, Chakan): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: CNC-03 speed loss, FIL-01 minor stops, IMM-02 short shots, EXL-01 give-away, PK-01 seal jaw. */

/** dash-cq.js → cost and quality board. perUnit: units per 1,000, contrib: ₹ per unit lost, copq: ₹ lakh per month. */
export const OEE_CQ = {
  perUnit: 1000, contrib: 6, copq: 82, oeeTarget: 80,
  w: { 'Short shot': 0.6, 'Under-fill': 0.4, 'Seal leak': 0.5, 'Bore oversize': 14, 'Label skew': 0.3, 'Pipe ovality': 9, 'Flash': 0.4 },
  causes: {
    'Short shot': ['Barrel zone 3 heater band losing power; far cavities fill last when the melt cools', 'Heater current watch per zone, cavity reject pattern from the camera', 'Moulding in-charge'],
    'Under-fill': ['Filling valves drifting after a size change, low bowl level when the infeed jams', 'Fill level camera after the capper, valve calibration in the changeover checklist', 'Bottle line supervisor'],
    'Seal leak': ['End-seal jaw below 160 °C from a failing heater cartridge; film lot with a thicker sealant', 'Jaw temperature alarm at 158 °C, seal camera after the wrapper', 'Packaging line supervisor'],
    'Bore oversize': ['Boring insert past its life; tool change skipped to save the cycle', 'Tool life counter in the controller, bore gauge on every 10th part', 'CNC cell leader'],
    'Label skew': ['Label reel splice and glue roller build-up', 'Label camera, glue roller clean at shift change', 'Bottle line supervisor'],
    'Pipe ovality': ['Vacuum tank level and cooling water temperature drifting', 'Ultrasonic wall gauge, cooling water set point', 'Extrusion in-charge'],
    'Flash': ['Mould parting line wear and clamp force set low', 'Clamp force in the recipe, mould PM by shot count', 'Moulding in-charge'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const OEE_LOSS_META = { unit: 'h', label: 'machine hours lost', period: 'month', inr: 0.19, basis: 'average contribution of a machine hour across the 17 production machines' };
/** dash-ov.js → ₹ per 1,000 units of output not made. */
export const OEE_ECON = { unitValue: 6000, loss: { unit: 'h', lakh: 0.19 }, lossBasis: '₹19,000 contribution per machine hour, averaged over CNC, moulding, extrusion, bottling and packaging' };
