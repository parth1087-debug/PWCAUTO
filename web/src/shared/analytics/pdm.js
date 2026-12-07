/* Smart Reliability (Vindhya Process Industries, Bharuch): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: ID-02 unbalance, BC-02 gearbox bearing, CWP-03 misalignment, BL-04 looseness, GB-EX1 gear wear, BFP-02 cavitation. */

/** dash-cq.js → cost and quality board. Here "defects" are faults found on machines. perUnit: machine-h, contrib: ₹ per machine-h lost, copq: ₹ lakh per month. */
export const PDM_CQ = {
  perUnit: 1, contrib: 9500, copq: 42, oeeTarget: 98,
  w: { 'Bearing defects': 6, 'Unbalance': 3, 'Misalignment': 3, 'Structural looseness': 2, 'Lubrication': 1.5, 'Soft foot': 1, 'Gear wear': 8, 'Cavitation': 4, 'Belt and pulley': 1 },
  causes: {
    'Bearing defects': ['Long grease intervals, contamination, misalignment loads', 'Envelope trend on every bearing, lubrication plan', 'Reliability engineer'],
    'Unbalance': ['Fouling on fan impellers, wear, lost balance weights', 'Velocity at 1× on fans, online wash before balancing', 'Area engineer, boiler'],
    'Misalignment': ['Alignment not checked after overhauls, thermal growth', 'Laser alignment after every coupling job, soft foot check', 'Area engineer, utilities'],
    'Structural looseness': ['Cracked grout, loose anchor bolts', 'Bolt torque round, base inspection after monsoon', 'Civil and mechanical'],
    'Lubrication': ['Wrong grease or interval, over-greasing', 'Envelope after greasing, grease plan per bearing', 'Lubrication technician'],
    'Soft foot': ['Uneven base, missing shims', 'Soft foot check before alignment', 'Area engineer'],
    'Gear wear': ['Oil degradation, overload, poor contact pattern', 'GMF and sidebands, oil analysis', 'Reliability engineer'],
    'Cavitation': ['Low suction level, blocked strainer, min-flow valve', 'High-frequency acceleration and noise with suction pressure', 'Boiler operations'],
    'Belt and pulley': ['Belt tension, pulley misalignment', 'Belt frequency peaks, tension check', 'Area engineer'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const PDM_LOSS_META = { unit: 'h', label: 'machine-hours of downtime', period: 'month', inr: 0.095, basis: 'production and repair cost of about ₹9,500 per machine-hour down' };
/** dash-ov.js → ₹ per machine-hour not available. */
export const PDM_ECON = { unitValue: 9500, loss: { unit: 'h', lakh: 0.095 }, lossBasis: 'about ₹9,500 per machine-hour down' };
