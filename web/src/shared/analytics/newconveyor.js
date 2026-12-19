/* New Conveyor (Shabari Ispat & Power, Raigarh): reference data for the built-in cost, quality and overview boards.
   Basis: a lost conveying hour on the trunk belt starves the sinter plant: about 1,600 t/h × ₹300/t contribution = ₹4.8 lakh per hour. */

/** dash-cq.js → cost and quality board. perUnit: per detection, contrib: ₹ per hour lost, copq: ₹ lakh per month. */
export const NEWCONVEYOR_CQ = {
  perUnit: 1, contrib: 300, copq: 52, oeeTarget: 97,
  w: { 'Belt cover cuts': 6, 'Belt grooves': 2, 'Weak staple joints': 4, 'Pan lip defects': 1.5, 'Lumps in pan lips': 0.8, 'Wheel wobble': 2.5, 'Big lumps on belt': 1.2, 'Foreign objects': 2 },
  causes: {
    'Belt cover cuts': ['A fixed sharp object at a chute or skirt clamp cuts one track', 'Skirt clamp check after every shutdown; stop rule at 45 cm² on the camera', 'Head, RMHS mechanical'],
    'Weak staple joints': ['Staples work loose under high take-up tension and wet fines', 'Joint check on the camera each pass; change at 4 loose staples in a row', 'Belt cell in-charge'],
    'Big lumps on belt': ['Hard jaspilite boulders in some rakes pass the grizzly', 'Tippler slowed above 10 lumps an hour; mine screen report per rake', 'Tippler in-charge'],
    'Foreign objects': ['Wagon dunnage, torn liners and tramp steel from the mine', 'Camera stop and pick; dunnage removed before tipping', 'Shift in-charge, RMHS'],
    'Wheel wobble': ['Wheel bearing play from heat and dust on the pan conveyor', 'Wheel change above 5°, watch list above 3°', 'Sinter plant mechanical in-charge'],
    'Pan lip defects': ['Old pans with bent lips; sinter lumps hold lips open', 'Lip change in the Sunday shutdown; spare lips in stock', 'Sinter plant mechanical in-charge'],
  },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const NEWCONVEYOR_LOSS_META = { unit: 'h', label: 'lost conveying hours', period: 'month', inr: 4.8, basis: 'sinter feed lost per hour of a trunk belt stop (1,600 t/h × ₹300/t)' };
/** dash-ov.js → ₹ per hour of conveying lost. */
export const NEWCONVEYOR_ECON = { unitValue: 300, loss: { unit: 'h', lakh: 4.8 }, lossBasis: '1,600 t/h × ₹300/t contribution' };
