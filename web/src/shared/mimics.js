/* Process and asset views ("mimics") per solution. Plain data so the server can seed them as artefacts.
   The drawing for each id lives in web/src/mimics/<file>.jsx (see web/src/mimics/index.js).
   level: L1 area overview · L2 unit / process · L3 equipment (ISA-101 display hierarchy). */
export const MIMICS = {
  auto: [
    { id: 'cnc-twin', name: 'CNC hobber HB-04 · machine twin', level: 'L3', desc: 'Spindle, axes, coolant and tool with live loads and the bearing alarm.' },
    { id: 'ht-line', name: 'Heat treatment line · process view', level: 'L2', desc: 'Mesh belt furnace, quench and induction hardening with zone temperatures.' },
  ],
  cement: [
    { id: 'kiln-line', name: 'Pyro line · preheater, kiln and cooler', level: 'L2', desc: 'Cyclone tower, calciner, rotary kiln, grate cooler and ID fan with draft, temperatures and gas analysis.' },
    { id: 'mill-circuit', name: 'Mill circuits · raw and cement mill', level: 'L2', desc: 'Vertical roller mill and ball mill circuits with separator, bag house and fans.' },
  ],
  steel: [
    { id: 'blast-furnace', name: 'Blast furnace · process view', level: 'L2', desc: 'Stack profile, stoves, hot blast, tuyeres, top gas and cast house.' },
    { id: 'dri-kiln', name: 'DRI kiln · sponge iron', level: 'L2', desc: 'Feed, rotary kiln with axial temperature profile, cooler and waste-heat boiler.' },
    { id: 'pellet-plant', name: 'Pellet plant · induration machine', level: 'L2', desc: 'Balling discs, travelling grate zones, process fans and wind-box pressures.' },
    { id: 'induction-furnace', name: 'Induction furnace · melt shop', level: 'L3', desc: 'Crucible, power supply, cooling water and melt temperature.' },
    { id: 'rolling-mill', name: 'Bar mill · reheating to cooling bed', level: 'L2', desc: 'Reheating furnace, roughing, intermediate and finishing stands with loads.' },
  ],
  'pharma-api': [
    { id: 'reactor-train', name: 'API block · reactor train SCADA', level: 'L2', desc: 'Glass-lined reactors with jackets, condenser, receivers, centrifuge and ANFD.' },
  ],
  'pharma-formulation': [
    { id: 'osd-line', name: 'OSD line · granulation to coating SCADA', level: 'L2', desc: 'RMG, FBD, blender, tablet press and coater with critical process parameters.' },
  ],
  solar: [
    { id: 'solar-portfolio', name: 'Solar portfolio · three plants', level: 'L1', desc: 'Map of the plants with export, PR and irradiance.' },
    { id: 'solar-sld', name: 'Bhadla plant · single-line diagram', level: 'L2', desc: 'Strings and inverters to inverter-duty transformers, pooling substation and grid.' },
  ],
  wind: [
    { id: 'wind-farm', name: 'Wind farms · turbine layout', level: 'L1', desc: 'Turbines on feeders with power, wind and state.' },
    { id: 'nacelle', name: 'MP-WTG-07 · nacelle twin', level: 'L3', desc: 'Rotor, main bearing, gearbox, generator, converter and yaw with live values.' },
  ],
  ems: [
    { id: 'energy-flow', name: 'Energy flow · campus overview', level: 'L1', desc: 'Grid, solar and DG to utilities and loads.' },
    { id: 'sld', name: 'Power network · single-line diagram', level: 'L2', desc: 'Incomer, transformers, busbars, feeders, DG, APFC and solar.' },
    { id: 'busbar', name: 'Busbars and transformers · thermal view', level: 'L3', desc: 'Busbar joint temperatures and transformer oil and winding temperatures.' },
    { id: 'air-network', name: 'Compressed air network', level: 'L2', desc: 'Compressors, dryers, receivers, header and air delivery to users.' },
    { id: 'chw-circuit', name: 'Chilled water circuit', level: 'L2', desc: 'Chillers, primary and secondary pumps, cooling towers and AHUs.' },
    { id: 'steam-network', name: 'Steam network', level: 'L2', desc: 'Boilers, header, PRDS, users, traps and condensate return.' },
    { id: 'gas-network', name: 'Gas network', level: 'L2', desc: 'PNG metering skid, pressure regulation and consumers.' },
    { id: 'dg-vfd', name: 'DG sets and VFDs', level: 'L3', desc: 'Diesel generators and variable-speed drives with load and efficiency.' },
    { id: 'power-quality', name: 'Power quality', level: 'L3', desc: 'Voltage, PF, harmonics, unbalance and frequency at the incomer and busbars.' },
  ],
  pipes: [
    { id: 'extrusion-line', name: 'Extrusion line · process view', level: 'L2', desc: 'Mixer, extruder barrel zones, die, vacuum tank, haul-off, cutter and belling.' },
    { id: 'imm-cell', name: 'Injection moulding cell · fittings', level: 'L3', desc: 'Injection unit, clamp, mould temperature and cycle.' },
  ],
  power: [
    { id: 'boiler-scada', name: 'Boiler · complete SCADA screen', level: 'L2', desc: 'Furnace, burners and mills, water walls, drum, superheaters, reheater, economiser, APH, ESP, ID/FD/PA fans and stack.' },
    { id: 'turbine-scada', name: 'Turbine and feed cycle · SCADA screen', level: 'L2', desc: 'HP/IP/LP turbine, generator, condenser, CEP, LP heaters, deaerator, BFPs, HP heaters, cooling tower and CW pumps.' },
    { id: 'hbd', name: 'Live heat balance vs design', level: 'L2', desc: 'Heat balance diagram with live flow, pressure, temperature and enthalpy against design at the current load.' },
    { id: 'aux-scheduler', name: 'Auxiliary scheduler · fans, pumps, mills', level: 'L2', desc: 'Recommended run and standby of ID, FD, PA fans, BFPs, mills, CEPs, CW pumps and cooling tower fans for the load forecast.' },
    { id: 'soot-blowing', name: 'Soot blower automation · recommendation', level: 'L2', desc: 'Boiler sections with cleanliness factor, heat absorption and the recommended blower sequence.' },
    { id: 'setpoint-screen', name: 'Combustion and cycle setpoints · recommendation', level: 'L2', desc: 'Current and recommended setpoints on the boiler and turbine with expected heat-rate gain.' },
  ],
  conveyor: [
    { id: 'belt-health', name: 'Belt conveyor · vision health view', level: 'L2', desc: 'Camera views of the belt with detected tears, edge damage, mistracking and spillage, plus idler and pulley condition.' },
    { id: 'tray-health', name: 'Tray conveyor · vision health view', level: 'L2', desc: 'Tray line with detected bent, cracked or missing trays, chain and drive condition.' },
    { id: 'conveyor-network', name: 'Conveyor network · live map', level: 'L1', desc: 'All conveyors with running state, load, belt health and open defects.' },
  ],
  'sheet-vision': [
    { id: 'inspection-live', name: 'Surface inspection · live strip view', level: 'L2', desc: 'Moving strip with detected defects by class and position, per line: aluminium, cold rolled steel and colour coated.' },
    { id: 'coil-map', name: 'Coil defect map and grading', level: 'L3', desc: 'Defect map along the coil length and width with class, severity, grade decision and images.' },
    { id: 'line-overview', name: 'Lines overview · inspection stations', level: 'L1', desc: 'The three lines with cameras, speed, defect rate and coils on hold.' },
  ],
  safety: [
    { id: 'camera-wall', name: 'Safety camera wall · live detections', level: 'L2', desc: 'Camera tiles with live detections: helmet, PPE, walkway, intrusion, overcrowding, boundary, phone use.' },
    { id: 'site-map', name: 'Site safety map · zones and cameras', level: 'L1', desc: 'Plant layout with zones, cameras, live violations and heat of repeat locations.' },
    { id: 'incident-review', name: 'Violation review · evidence and action', level: 'L3', desc: 'One violation with the snapshot, rule, person or contractor group, history and the action taken.' },
  ],
  chemicals: [
    { id: 'golden-batch', name: 'Golden batch · live batch vs golden profile', level: 'L2', desc: 'The running batch against the golden envelope by phase, with deviations, predicted yield and cycle time.' },
    { id: 'reactor-scada', name: 'Reactor section · process view', level: 'L2', desc: 'Reactors, dosing, condensers, distillation and filtration with live values and batch phase.' },
    { id: 'batch-compare', name: 'Batch comparison · cycle time and yield', level: 'L3', desc: 'Recent batches ranked, phase-wise cycle time against golden, yield drivers and the recommended recipe changes.' },
  ],
  logbook: [
    { id: 'logbook-today', name: 'Logbook today · entries due, done and missed', level: 'L1', desc: 'Every logsheet, checklist, lab record and production entry for the shift: due, done, late or missed, by area and person, with open approvals.' },
    { id: 'entry-analytics', name: 'Entry analytics · what the logbooks tell us', level: 'L2', desc: 'Readings out of limit, trends from logged values, checklist failures, breakdown causes and production against plan, all from the entries.' },
    { id: 'workflow-tracker', name: 'Workflow tracker · from entry to closure', level: 'L2', desc: 'Each entry that started a workflow: abnormal reading, failed check, breakdown RCA or lab out-of-spec, with stage, owner, age and escalation.' },
    { id: 'paper-vs-digital', name: 'Paper to digital · adoption and value', level: 'L1', desc: 'Registers digitised, compliance before and after, time saved, errors caught at entry and audit readiness.' },
  ],
  textiles: [
    { id: 'poly-spinning', name: 'Polymer to POY · CP and spinning line', level: 'L2', desc: 'Esterifier, prepolymeriser, finisher and melt pumps to the spin beam, quench, godets and winders, with pack pressure and pack life by position.' },
    { id: 'dty-hall', name: 'Texturising hall · machines and positions', level: 'L1', desc: 'Every DTY and ATY machine as blocks of positions coloured by state, with breaks per tonne, efficiency, heater zones and tension faults.' },
    { id: 'cotton-spinning', name: 'Cotton spinning · blow room to cone', level: 'L2', desc: 'Blow room, carding, draw frames, combers, simplex, ring frames and cone winders with end breaks, humidity and temperature of each department and UKG.' },
    { id: 'package-vision', name: 'Yarn package inspection · camera and grading', level: 'L3', desc: 'Camera view of the packages on the conveyor before packing, with each defect found, the A, B or C grade decision, counts by defect class and the grade mix of the day.' },
    { id: 'vision-wall', name: 'Vision wall · quality, safety and fire cameras', level: 'L1', desc: 'Camera tiles for the spinneret check, cotton contamination, forklift zones and PPE, godown smoke and fire, label and carton count, and sliver check.' },
    { id: 'utilities', name: 'Utilities · air, chilled water, humidification and power', level: 'L2', desc: 'Compressors, dryers and the air header, chillers and humidification, the 66 kV incomer and ZLD, with specific energy, dew point and leak load.' },
    /* agent boards: charts and one agent finding, not a drawing (board: true hides the drawing header) */
    { id: 'polymer-stability', name: 'Polymer stability · IV and COOH against band', level: 'L2', board: true, desc: 'IV and COOH of the melt against the band for 72 hours, the finisher vacuum and melt temperature behind a drift, off-grade tonnes at rate changes and IV by shift.' },
    { id: 'spinning-breaks', name: 'Spinning breaks · lines, positions and spin packs', level: 'L2', board: true, desc: 'Breaks per tonne by line against the limit, breaks by position and day, the ten worst positions, breaks against spin pack age, full doff and the causes of downgrade.' },
    { id: 'texturising-quality', name: 'Texturising quality · each machine against the best', level: 'L2', board: true, desc: 'A grade, broken filaments and T2 tension of each DTY and ATY machine against the best machine on the same merge and denier, the heater zones of DTY-04 and the packages on hold.' },
    { id: 'grade-change', name: 'Grade change · transition waste and recipes', level: 'L2', board: true, desc: 'Transition waste and changeover time by product pair against the best past change, waste by month, the steps of the best changeover for the next planned change and the recipes kept.' },
    { id: 'energy-per-kg', name: 'Energy per kg · by product and utility', level: 'L2', board: true, desc: 'Power and fuel for each kg of each product family, the split by utility, the daily value against the best week, idle running hours and the renewable share.' },
    { id: 'margin-per-kg', name: 'Margin per kg · contribution at the PTA and MEG prices of today', level: 'L1', board: true, desc: 'Contribution in ₹ per kg by product family and customer segment at the PTA and MEG prices of today, the price trend and the open orders that lose money.' },
  ],
  cables: [
    { id: 'rod-mill', name: 'Aluminium rod mill · casting and rolling line', level: 'L2', desc: 'Melting and holding furnaces, casting wheel, 15-stand rolling mill, quench tube and coiler, with metal temperature, gearbox health, and rod diameter, tensile strength and conductivity.' },
    { id: 'conductor-stranding', name: 'Wire drawing and conductor stranding · ACSR, AAAC and HTLS', level: 'L2', desc: 'Rod breakdown machines, the ageing furnace and the three stranders with bobbin cages, lay ratio, bobbin tension, missing wire stops, drum winding and conductor test results.' },
    { id: 'cable-extrusion', name: 'Insulation and sheath lines · give-away against nominal', level: 'L2', desc: 'Pay-off, extruder, crosshead, cooling trough, gauge, spark tester, capstan and take-up of one line, with the thickness bar: actual against nominal and the standard minimum, and the cost of the give-away.' },
    { id: 'ccv-line', name: 'CCV line · MV XLPE curing and drum status', level: 'L2', desc: 'Triple extrusion, the catenary curing tube with its heating zones and nitrogen pressure, cooling, and the hot-set and partial discharge status of each drum.' },
    { id: 'surface-vision', name: 'Cable surface and print inspection · camera and decision', level: 'L3', desc: 'Camera view of the cable after the sheath line, with each surface defect found, the print read by OCR, the pass or hold decision, counts by defect class and defects per km.' },
    { id: 'vision-wall', name: 'Vision wall · strander, drums, yard and safety cameras', level: 'L1', desc: 'Camera tiles for missing wire at the strander, drum winding quality, drum label OCR in the yard, furnace PPE, rotating-cage zones and the loading bay.' },
  ],
  biscuits: [
    { id: 'dough-room', name: 'Dough room · flour intake, sieving and mixing', level: 'L2', desc: 'Flour silos, the rotary sifter with its sieve camera and the three horizontal mixers on chilled water, with dough temperature of the last batches against the 27–29 °C band.' },
    { id: 'oven-line', name: 'Line 2 · sheeter, tunnel oven, vision and sandwicher', level: 'L2', desc: 'Sheeter and cutter, the 70 m five-zone gas oven with each zone against its set point and the state of every burner, the oven-exit vision and NIR, the cooler and the cream sandwiching machine.' },
    { id: 'packing-hall', name: 'Packing hall · checkweighers and give-away in ₹', level: 'L1', desc: 'The three flow-wrap packers with checkweighers, metal detectors, X-ray, code reader and hygiene camera, the pack weight distribution and the give-away of each line in grams and rupees.' },
    { id: 'bake-utilities', name: 'Utilities · chilled water, air, power and oven gas', level: 'L2', desc: 'Process chiller and the mixer jackets, the compressed air header, the 22 kV incomer and the gas of the three ovens per tonne baked.' },
    { id: 'bake-vision', name: 'Bake inspection · oven-exit camera and decision', level: 'L3', desc: 'Camera and NIR view of every biscuit across 12 lanes at the oven exit, with the defect class, the pass, reject or adjust decision, findings by class and rejects by lane.' },
    { id: 'food-safety-wall', name: 'Food safety camera wall · sieve, hygiene, X-ray, code, oven deck, dispatch', level: 'L1', desc: 'Camera tiles for foreign matter on the flour sieve, hairnet and glove checks, X-ray of the sealed pack, date code reading, people on the hot oven deck and the carton count at dispatch.' },
    /* agent boards */
    { id: 'giveaway-board', name: 'Give-away · pack weight against target, in grams and ₹', level: 'L2', board: true, desc: 'Mean pack weight and dough piece weight for 48 hours, give-away by line and by month, pack weight by shift and how the target weight is set under Legal Metrology.' },
    { id: 'bake-quality', name: 'Bake quality · oven zones, colour and moisture', level: 'L2', board: true, desc: 'Zone temperature, bake colour and moisture of oven 2 for 24 hours, colour by lane, the state of each zone 2 burner, findings by class and the band speed.' },
    { id: 'oven-gas', name: 'Oven gas · Nm³ per tonne by oven', level: 'L2', board: true, desc: 'Gas per tonne of each oven for 14 days against the benchmark, gas against output, where the oven heat goes and the flue gas of each oven.' },
    { id: 'changeover-allergen', name: 'Allergen changeover · time, steps and swabs', level: 'L2', board: true, desc: 'Changeover time of the last twelve changes on line 2, allergen against other changes, the steps against the best run, swab results and the changeover matrix.' },
    { id: 'waste-rework', name: 'Waste and rework · by stage and source', level: 'L2', board: true, desc: 'Waste by stage for 14 days against the target, waste by source with where it goes, and the share of rework in the dough against its limit.' },
    { id: 'sku-margin', name: 'SKU margin · contribution at today’s flour and palm oil prices', level: 'L1', board: true, desc: 'Price split of each SKU into raw material and packing, conversion and contribution, the contribution bridge, flour and sugar prices and the orders below average.' },
  ],
};
