/* Smart Airport (Sahyadri Airports, Terminal 1): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: AHU-D2 bearing, CH-02 fouling, BD-02 hot joint, UPS-03 battery, LFT-04 doors, security queue, hydrant leak, chlorine, ACs after hours, belt 2 jams. */

/** dash-cq.js → cost and quality board. Here "defects" are service failures. perUnit: passengers, contrib: ₹ per passenger, copq: ₹ lakh per month. */
export const AIRPORT_CQ = {
  perUnit: 1, contrib: 420, copq: 26, oeeTarget: 99,
  w: { 'Hot zones above 26 °C': 2, 'High CO₂ above 1,000 ppm': 2, 'Lift door faults': 3, 'Escalator stops': 4, 'Belt jams': 3, 'Water quality excursions': 6, 'Fire panel faults': 5, 'UPS alarms': 4 },
  causes: {
    'Hot zones above 26 °C': ['AHU fan faults, belt slip, chilled water too warm', 'Vibration and supply air watch on every AHU', 'HVAC head'],
    'High CO₂ above 1,000 ppm': ['Fresh air at night setting during passenger peaks', 'Fresh air from passenger counts and CO₂', 'HVAC shift engineer'],
    'Lift door faults': ['Debris in sills, worn door shoes', 'Sill cleaning on each round, door time watch', 'Vertical transport vendor'],
    'Escalator stops': ['Handrail speed, step sensors, misuse', 'Handrail deviation watch, CCTV check', 'Vertical transport vendor'],
    'Belt jams': ['Worn merge guides, oversized bags', 'Camera jam count by belt, guide inspection', 'Baggage manager'],
    'Water quality excursions': ['Dosing pump air lock, low hypochlorite', 'Chlorine at the far taps, day tank level', 'Utilities manager'],
    'Fire panel faults': ['Detector faults, isolated zones left isolated', 'Daily panel fault list, isolation log', 'Fire officer'],
    'UPS alarms': ['Ageing batteries, hot battery rooms', 'Backup time trend, battery room temperature', 'Electrical head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const AIRPORT_LOSS_META = { unit: 'h', label: 'asset-hours out of service', period: 'month', inr: 0.12, basis: 'service and repair cost of about ₹12,000 per asset-hour out of service' };
/** dash-ov.js → ₹ per passenger. */
export const AIRPORT_ECON = { unitValue: 420, loss: { unit: 'h', lakh: 0.12 }, lossBasis: 'about ₹12,000 per asset-hour out of service' };
