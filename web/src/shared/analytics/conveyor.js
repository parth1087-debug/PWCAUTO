/* Conveyor health: per-plant reference data for the built-in boards.
   The Cost, Quality and Overview boards read their ₹ assumptions from tables keyed by demo id
   (CFG in dash-cq.js, LOSS_META in dash-cb.js, PLANT_ECON in dash-ov.js). Those files are shared, so the
   conveyor entries are kept here, ready to be added to each table as `conveyor: <constant>`.
   Basis: 45,000 t/day conveyed, a lost conveying hour starves the sinter plant: 1,875 t/h × ₹160/t contribution. */

/** dash-cq.js → CFG.conveyor (cost loss tree and vision-detection cost board) */
export const CONVEYOR_CQ = {
  perUnit: 1, contrib: 160, copq: 46, oeeTarget: 92,
  w: { 'Belt cut or crack': 6, 'Splice opening': 4, 'Belt edge damage': 1.2, 'Belt misalignment': 0.5, 'Spillage': 0.4, 'Belt wear and tear': 0.8, 'Foreign or oversize object': 1.5, 'Tray misalignment': 0.5, 'Tray deformation': 1.2, 'Wheel jamming': 2 },
  causes: {
    'Belt cut or crack': ['Tramp metal and loose chute liners at JH-3 loading point', 'Monthly liner bolt check; stop rule at 150 mm cut on the underside camera', 'Head, mechanical maintenance (RMHS)'],
    'Belt misalignment': ['Seized self-aligning idlers and off-centre loading from the shuttle chute', 'Idler change from the thermal strip; deflector plate setting per bin group', 'Belt cell in-charge'],
    'Spillage': ['Worn skirt rubber and mistracking at transfer points', 'Skirt rubber change by vision spillage trend, not by calendar', 'Shift in-charge, RMHS'],
    'Belt edge damage': ['Belt rubbing the structure during mistracking', 'Correct tracking at 75 mm; trim and reseal edges at shutdown', 'Belt cell in-charge'],
    'Splice opening': ['Sinter above 125 °C on the T2 cover and scraper pressure', 'Interlock feed at 130 °C cooler discharge; scraper pressure check', 'Belt cell in-charge'],
    'Wheel jamming': ['Wheel bearings seized by heat and dust on TC-01', 'Change jammed wheel sets within 24 h of the first vision alert', 'Sinter plant mechanical in-charge'],
    'Tray deformation': ['Overheated trays and dragging next to jammed wheels', 'Tray speed matched to strand speed; change trays bowed above 15 mm', 'Sinter plant mechanical in-charge'],
  },
};

/** dash-cb.js → LOSS_META.conveyor */
export const CONVEYOR_LOSS_META = { unit: 'h', label: 'lost conveying hours', period: 'month', inr: 3.0, basis: 'sinter plant feed lost per conveyor hour (1,875 t/h × ₹160/t)' };

/** dash-ov.js → PLANT_ECON.conveyor */
export const CONVEYOR_ECON = { unitValue: 160, loss: { unit: 'h', lakh: 3.0 }, lossBasis: '1,875 t/h × ₹160/t contribution' };
