/* Smart Car Plant (Pratham Motors, Dholera): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: R12 expulsion, booth zone 2 dirt, C-07 torque NOK, rear door flush, harness kitting stops. */

/** dash-cq.js → cost and quality board. perUnit: 1 car, contrib: ₹ per car contribution, copq: ₹ lakh per month. */
export const AUTOM_CQ = {
  perUnit: 1, contrib: 95000, copq: 640, oeeTarget: 90,
  w: { 'Paint dirt and fibre': 0.3, 'Paint runs and sags': 0.5, 'Weld expulsion (spatter)': 0.2, 'Door flush out of tolerance': 0.6, 'Torque NOK': 0.4, 'Water leak': 1.4, 'Electrical fault at EOL': 0.9 },
  causes: {
    'Paint dirt and fibre': ['Low downdraft from loaded filters, fibres from wipes', 'Downdraft and filter dp alarms, defect map by panel', 'Paint shop head'],
    'Paint runs and sags': ['Film build high on verticals, low booth temperature', 'Robot flow by colour, booth temperature band', 'Paint process engineer'],
    'Weld expulsion (spatter)': ['Worn dresser cutter, tip misalignment', 'Dress camera and cutter count alarm', 'Body shop maintenance'],
    'Door flush out of tolerance': ['Worn fixture locator pins', 'Gap and flush trend by fixture, pin change by count', 'Body quality engineer'],
    'Torque NOK': ['Bolt coating friction, worn sockets', 'Lot friction test, angle window monitoring', 'Supplier quality'],
    'Water leak': ['Sealer gaps at the roof drip rail', 'Sealer vision on every body', 'Paint shop head'],
    'Electrical fault at EOL': ['Connector not fully seated', 'Connector click detection at the station', 'Assembly manager'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const AUTOM_LOSS_META = { unit: 'cars', label: 'cars not built', period: 'month', inr: 0.95, basis: 'contribution of about ₹95,000 per car' };
/** dash-ov.js → ₹ per car not built. */
export const AUTOM_ECON = { unitValue: 95000, loss: { unit: 'cars', lakh: 0.95 }, lossBasis: 'contribution ₹95,000 per car' };
