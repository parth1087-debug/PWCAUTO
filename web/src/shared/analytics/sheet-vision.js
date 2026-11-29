/* Sheet surface vision: reference data for the cost and quality boards, consistent with the demo config
   (cost of poor surface quality about ₹812/t on 2,150 t/day ≈ ₹5.2 Cr a month).
   To switch it on, add one entry to CFG in dash-cq.js:  'sheet-vision': CQ  (same shape as the other plants). */
export const CQ = {
  perUnit: 1, contrib: 9000, copq: 524, oeeTarget: 88,
  w: { 'Scratches': 1, 'Roll marks (periodic)': 2.2, 'Oil, emulsion and rust stains': 0.6, 'Shade variation and colour bands': 2.6, 'Craters and pinholes': 0.9, 'Edge cracks': 1.4, 'Slivers and scale': 1.2, 'Dents and pinch marks': 0.8, 'Paint drips, sags and edge build-up': 1.1, 'Holes': 3 },
  causes: {
    'Scratches': ['ALBR-02 bridle roll slipping 1.35 %; glazed roll cover', 'Change the roll cover; slip alarm at 0.8 %', 'Finishing line in-charge'],
    'Roll marks (periodic)': ['CRM-S5 top work roll bruised after a tail-out pinch', 'Change the roll set at 3 marks per 100 m; regrind 0.15 mm', 'Roll shop in-charge'],
    'Oil, emulsion and rust stains': ['Emulsion at 3.2 %, blow-off weak at mill exit', 'Run emulsion at 3.5 %; check exit air wipes each shift', 'Mill process engineer'],
    'Shade variation and colour bands': ['CCOV-02 zone 3 overshoot, peak metal temperature 243 °C', 'Zone 3 setpoint 304 °C; check thermocouple and gas valve', 'Coating process in-charge'],
    'Craters and pinholes': ['Contamination and low strip cleanliness before the coater', 'Hold rinse conductivity below 100 µS/cm; filter paint at 25 µm', 'Coating process in-charge'],
    'Edge cracks': ['ALTR-01 trimmer knives past 900 km on AA5052; burr 41 µm', 'Regrind knives at 900 km for 5xxx alloys; re-trim 6 mm', 'Roll shop in-charge'],
    'Slivers and scale': ['Hot band surface and pickling under-run at high speed', 'Pickle speed limit by hot band grade; incoming coil check', 'Pickling line in-charge'],
    'Dents and pinch marks': ['Weld passing and tail-out tension dips', 'Tension ramp at weld; deflector roll cleaning', 'Mill shift in-charge'],
    'Paint drips, sags and edge build-up': ['Viscosity high and applicator ratio at 125 %', 'Viscosity 64–70 s; applicator ratio 121 %', 'Coating process in-charge'],
    'Holes': ['Inclusions from the hot band opening at heavy reduction', 'Trace to heat and slab; hold the mother coil lot', 'Head of quality'] },
};
export default CQ;
