/* Smart Data Centre (Konkan DataVault, NMB-1): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: hall 2 hot spot from CRAH-H2-06, chiller plant kW/TR, UPS-2B battery string, rack R14-22 above contract, DG-07 fuel, night PUE. */

/** dash-cq.js → cost and quality board. Here "defects" are SLA events and critical alarms. perUnit: MWh of IT energy, contrib: ₹ per MWh, copq: ₹ lakh per month. */
export const DC_CQ = {
  perUnit: 1, contrib: 9300, copq: 48, oeeTarget: 99.9,
  w: { 'Containment doors left open': 1, 'Branch circuits above 80 %': 3, 'CRAH faults': 4, 'Rack inlet above 27 °C events': 12, 'UPS battery alarms': 5, 'DG start or fuel alarms': 6, 'VESDA alerts': 8, 'Water leak alarms': 8 },
  causes: {
    'Containment doors left open': ['Doors propped open during installs', 'Door contact alarms on the hall round tablet', 'Shift engineer'],
    'Branch circuits above 80 %': ['Customers adding servers above contract', 'Rack PDU watch by phase, install check before new load', 'Customer operations head'],
    'CRAH faults': ['EC fan failures, valve actuators, filter blockage', 'Fan current and airflow watch, spare fan modules', 'Mechanical lead'],
    'Rack inlet above 27 °C events': ['CRAH fan loss at the end of a row, missing blanking', 'Standby CRAH start on inlet above 26 °C', 'Facility head'],
    'UPS battery alarms': ['VRLA blocks drying out, hot battery rooms', 'Monthly resistance trend, change at +50 %', 'Electrical lead'],
    'DG start or fuel alarms': ['Float switches, start batteries, late fuel tankers', 'Day tank and autonomy watch, fuel order below 60 h', 'Electrical lead'],
    'VESDA alerts': ['Dust from installs, a failing PSU', 'Install dust control, alert to the hall', 'Fire officer'],
    'Water leak alarms': ['CRAH condensate trays, valve glands', 'Leak rope under every CRAH', 'Mechanical lead'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const DC_LOSS_META = { unit: 'MWh', label: 'MWh of facility overhead above best PUE', period: 'month', inr: 0.082, basis: 'blended power cost about ₹8,200 per MWh' };
/** dash-ov.js → ₹ per MWh of IT energy. */
export const DC_ECON = { unitValue: 9300, loss: { unit: 'MWh', lakh: 0.082 }, lossBasis: 'colocation revenue about ₹9,300 per MWh of IT energy; overhead power ₹8,200 per MWh' };
