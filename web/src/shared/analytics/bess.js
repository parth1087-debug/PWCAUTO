/* Smart BESS (Marudhar Storage, Bhadla): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: C-24 hot rack, B-13 SoC imbalance, PCS-11 derate, A-09 HVAC trip, evening shortfall with DSM, D-33 string fade. */

/** dash-cq.js → cost and quality board. Here "defects" are BMS and plant alarms. perUnit: MWh, contrib: ₹ per MWh, copq: ₹ lakh per month. */
export const BESS_CQ = {
  perUnit: 1, contrib: 3620, copq: 34, oeeTarget: 98.5,
  w: { 'Cell over-temperature warnings': 1.2, 'Cell voltage spread high': 1, 'PCS derate events': 4, 'Rack SoC imbalance': 2, 'HVAC faults': 3, 'BMS communication loss': 1, 'Insulation resistance low': 2, 'Off-gas pre-alarms': 10 },
  causes: {
    'Cell over-temperature warnings': ['A module with rising resistance; HVAC trips; racks near the return duct', 'Cell spread and rise per cycle watched by rack, early isolation', 'O&M head'],
    'Cell voltage spread high': ['Weak cells, poor balancing, loose busbar torque', 'Voltage sag at 0.5 C by cell, torque check in the round', 'O&M head'],
    'PCS derate events': ['Dust on inlet filters, cooling fan wear, high ambient', 'Filter change at 200 Pa and after dust storms', 'Electrical lead'],
    'Rack SoC imbalance': ['Balancing disabled after firmware updates, weak racks', 'Balancing flag check after every update, balancing charge at 2.5 %', 'BMS engineer'],
    'HVAC faults': ['Dust on condenser coils, refrigerant loss, ambient above 44 °C', 'Coil photo in the daily round, pre-cooling before peaks', 'HVAC contractor'],
    'BMS communication loss': ['Fibre and switch faults in the yard', 'Network watch, spare switches', 'SCADA engineer'],
    'Insulation resistance low': ['Water ingress at cable glands after rain', 'IR trend per feeder and container', 'Electrical lead'],
    'Off-gas pre-alarms': ['Cell venting, sensor drift', 'Bump test monthly, isolation on any rise', 'Safety officer'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const BESS_LOSS_META = { unit: 'MWh', label: 'MWh not delivered', period: 'month', inr: 0.061, basis: 'capacity charge share and DSM rate, about ₹6,100 per MWh not delivered' };
/** dash-ov.js → ₹ per MWh discharged. */
export const BESS_ECON = { unitValue: 3620, loss: { unit: 'MWh', lakh: 0.061 }, lossBasis: 'revenue ₹3,620 per MWh; ₹6,100 per MWh short with DSM' };
