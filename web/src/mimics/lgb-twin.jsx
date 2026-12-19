/* LGB: 3D twins of the chain and sprocket plants, real models made in Blender (web/scripts/blender/lgb.py, one GLB
   per area) and drawn with three.js (twin-gltf.jsx). Heat treatment (sealed quench and mesh belt furnaces), chain
   assembly line 3 with its vision and pitch gauge, the sprocket line (CNC hobbers, induction hardening, surface
   vision), fine blanking, forging, the utilities of the main plant and the kit packing and power yard at Bawal.
   Cutaway is on by default: it opens the halls, the furnace chambers, the heater coils and the machine guards. */
import { gltfBoards } from './twin-gltf.jsx';

const M = area => `models/lgb-${area}.glb`;
const visTiles = a => [[a, 'reject_ppm', 'Rejects'], [a, 'confidence', 'Model confidence'], [a, 'false_rej', 'False rejects']];
const common = { cutaway: true, flowCol: { gas: '#c9a43c', oil: '#8a6a3a', belt: '#9aa4ae', chain: '#e8eaec', part: '#9aa4ae', strip: '#c3c8cd', water: '#5aa7d6', air: '#a9cbe8', chw: '#3f93d6', cw: '#7cc0e6', kit: '#c4a072' } };

/* thermal values (°C) per heat key; furnace zones from the furnace PLCs, the billet heater from its exit pyrometer */
const zone = (V, a) => V.r(a, 'zone_temp', 920);
const heatHT = { zone, burner: (V, a) => zone(V, a) - 250, shell: () => 75, vest: () => 160, quench: () => 80, endo: () => 95, flue: () => 320, tshell: () => 65, temper: () => 240 };
const heatSpr = { coil: V => 400 + 0.5 * V.r('IH-04', 'coil_power', 400), quenchw: () => 32 };
const bt = V => V.r('BH-03', 'exit_temp', 1190);
const heatForge = { bh1: V => 200 + 0.3 * (bt(V) - 200), bh2: V => 200 + 0.7 * (bt(V) - 200), bh3: bt, billet: bt, die: V => bt(V) - 150, p1: V => bt(V) - 350, p2: V => bt(V) - 600, p3: V => bt(V) - 820 };
const heatUtil = { comp: () => 78, evap: V => V.r('CH-01', 'supply', 7), cond: () => 34, ct: V => V.r('CT-01', 'cold_water', 30) + 2, xfmr: (V, a) => V.r(a, 'oil_temp', 55), dg: V => 45 + V.r('DG-01', 'load', 50) * 0.4, exh: () => 140 };
const heatBwl = { xfmr: (V, a) => V.r(a, 'oil_temp', 62) };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsHT = [[[2, 0, 4.9], 'Sealed quench', 'HTF-01'], [[2, 0, 2.6], 'Heating chamber', 'HTF-01', 1, 1], [[-0.6, 0, 1.0], 'Oil quench', 'HTF-01', 1, 1], [[-4.6, -0.8, 1.6], 'Charge car', 'HTF-01', 1],
  [[10, 2, 3.0], 'Endo generator', 'HTF-01', 1], [[5, -10, 3.0], 'Mesh belt furnace', 'HTF-02'], [[10.8, -10, 1.7], 'Quench', 'HTF-02', 1], [[13.6, -10, 2.3], 'Washer', 'HTF-02', 1], [[18.2, -10, 2.7], 'Tempering', 'HTF-02', 1]];
const labelsAsm = [[[1.5, 0, 3.5], 'Station 1', 'CA-03', 1], [[11.1, 0, 3.5], 'Station 5', 'CA-03', 1], [[15.2, 0, 2.6], 'Chain reel', 'CA-03', 1], [[5.3, -1.6, 4.4], 'Seal camera', 'VIS-SEA-01'], [[10.2, -1.6, 4.4], 'Assembly camera', 'VIS-ASM-01'], [[18.4, -0.2, 2.5], 'Pitch gauge', 'PG-01'], [[1.9, 1.45, 2.3], 'Bowl feeder', 'CA-03', 1]];
const labelsSpr = [[[0, 0, 2.9], 'HB-09', null, 1], [[4.5, 0, 2.9], 'HB-10', null, 1], [[9, 0, 3.0], 'HB-11', 'HB-11'], [[13.5, 0, 2.9], 'HB-12', null, 1], [[8.8, -0.3, 1.5], 'Hob and work table', 'HB-11', 1, 1], [[21.1, 0, 2.9], 'Induction 4', 'IH-04'], [[21.1, -0.3, 1.6], 'Coil', 'IH-04', 1, 1], [[27.2, 0, 3.6], 'Sprocket camera', 'VIS-SPR-01']];
const labelsFb = [[[0, 0, 7.6], 'FB-07 · 630 T', 'FB-07'], [[0, -0.4, 6.4], 'Main cylinder', 'FB-07', 1, 1], [[0, 3.6, 2.2], 'Hydraulic pack', 'FB-07', 1], [[-5.5, 0, 2.8], 'Decoiler', 'FB-07', 1], [[-2.9, 0, 2.3], 'Straightener', 'FB-07', 1], [[7, 0, 3.8], 'Plate camera', 'VIS-BLA-01']];
const labelsForge = [[[2.2, 0, 2.3], 'Billet heater', 'BH-03'], [[0.3, 0, 1.9], 'Coil 1', 'BH-03', 1, 1], [[4.1, 0, 1.9], 'Coil 3', 'BH-03', 1, 1], [[3.2, 1.8, 2.6], 'Power cabinet', 'BH-03', 1], [[14, 0, 8.9], 'Forging press', null], [[20.5, 0, 6.4], 'Trim press', null], [[27, 0, 3.8], 'Surface camera', 'VIS-FOR-01']];
const labelsUtil = [[[-22, 6, 6.2], 'Rooftop solar', 'PV-01'], [[1.5, -5.5, 2.6], 'AC-01', 'AC-01'], [[1.5, -2.2, 2.6], 'AC-02', 'AC-02'], [[7, -4, 4.4], 'Receiver', null, 1], [[2.3, 4.0, 3.2], 'Chiller 180 TR', 'CH-01'], [[13.2, 8, 7.0], 'Cooling tower', 'CT-01'],
  [[19, -6, 4.6], 'Transformer 2.5 MVA', 'TR-01'], [[16.2, -1.5, 3.2], 'Switchgear', 'INC-01', 1], [[21, 4, 3.2], 'DG set', 'DG-01']];
const labelsBwl = [[[4.3, 1.7, 2.6], 'Packing benches', null, 1], [[11, 0, 3.8], 'Kit camera', 'VIS-KIT-01'], [[14.6, 0, 2.3], 'Carton sealer', null, 1], [[27, -2, 4.6], 'Transformer 2 MVA', 'TR-B2'], [[25.2, 3.5, 3.0], 'Switchgear', 'INC-B1', 1]];

/* ---------------- heat treatment ---------------- */
const ht = {
  ...common,
  title: '3D twin · heat treatment · sealed quench and mesh belt furnaces · live', note: '3D model of the heat treatment shop (Blender); values from the furnace PLCs, oxygen probes and EMS. Cutaway (on) opens the hall and both furnaces: lining, radiant tubes, the glowing load and the quench oil.',
  model: M('ht'), heat: heatHT, tmax: 1200, labels: labelsHT, glows: [[2, 0, 3.0], [5, -10, 1.6]], glowSize: 6, flows: [['Endo and fuel gas', 'gas'], ['Quench oil', 'oil'], ['Mesh belt', 'belt']], plumes: [[[10.5, 2.3, 5.4], 2, 0.8]],
  yaw: -0.55, pitch: 0.48,
  views: { all: { label: 'Overview' }, 'htf-01': { label: 'Sealed quench', assets: ['HTF-01'] }, 'htf-02': { label: 'Mesh belt line', assets: ['HTF-02'] } },
  tags: { 'htf-01': 'Sealed quench · carburising', 'htf-02': 'Mesh belt hardening line' },
  calls: { all: [['HTF-01', 'zone_temp', 'Sealed quench zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'kwh_kg', 'Energy per kg'], ['HTF-02', 'zone_temp', 'Mesh belt zone'], ['HTF-02', 'kwh_kg', 'Mesh belt energy per kg']],
    'htf-01': [['HTF-01', 'zone_temp', 'Heating zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'gas_flow', 'Endo gas flow'], ['HTF-01', 'kwh_kg', 'Energy per kg']],
    'htf-02': [['HTF-02', 'zone_temp', 'Hardening zone'], ['HTF-02', 'carbon_potential', 'Carbon potential'], ['HTF-02', 'gas_flow', 'Gas flow'], ['HTF-02', 'kwh_kg', 'Energy per kg']] },
  info: { all: ['Heat treatment · pins, bushes and plates', 'Pins and bushes are carburised in the sealed quench furnace; plates and rollers are through-hardened on the mesh belt line. Both run in endothermic gas with an oxygen probe on the carbon potential.',
    [['HTF-01', 'zone_temp', 'Sealed quench zone'], ['HTF-02', 'zone_temp', 'Mesh belt zone'], ['HTF-01', 'carbon_potential', 'SQ carbon potential'], ['HTF-02', 'carbon_potential', 'MB carbon potential'], ['HTF-01', 'kwh_kg', 'SQ energy per kg'], ['HTF-02', 'kwh_kg', 'MB energy per kg']]],
    'htf-01': ['Sealed quench furnace · carburising', 'Baskets come in on the charge car through the vestibule, are carburised at about 920 °C and quenched in oil under the protective atmosphere. The flame curtain burns at the door when it opens.',
      [['HTF-01', 'zone_temp', 'Heating zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'gas_flow', 'Endo gas flow'], ['HTF-01', 'kwh_kg', 'Energy per kg']]],
    'htf-02': ['Mesh belt hardening line', 'Parts are loaded onto the mesh belt, hardened in the muffle, quenched in oil, washed and tempered in one pass. The belt load glows in the hot zone.',
      [['HTF-02', 'zone_temp', 'Hardening zone'], ['HTF-02', 'carbon_potential', 'Carbon potential'], ['HTF-02', 'gas_flow', 'Gas flow'], ['HTF-02', 'kwh_kg', 'Energy per kg']]] },
  watch: { all: 'Energy per kg rises when the furnace is part loaded or the door cycles too often. Carbon potential off target shows up as case depth out of band at the hardness lab a shift later. Cutaway shows the heating chambers.' },
};

/* ---------------- chain assembly line 3 ---------------- */
const asm = {
  ...common,
  title: '3D twin · chain assembly line 3 · vision and pitch gauge · live', note: '3D model of the assembly hall (Blender); values from the line PLC, vision PCs and the gauge. Cutaway (on) opens the hall and the station guards.',
  model: M('assembly'), labels: labelsAsm, flows: [['Chain at line speed', 'chain']],
  yaw: -0.5, pitch: 0.45,
  views: { all: { label: 'Overview', distK: 0.75 }, line: { label: 'Assembly line', assets: ['CA-03'] }, vision: { label: 'Vision', assets: ['VIS-SEA-01', 'VIS-ASM-01'], distK: 1.3 }, gauge: { label: 'Pitch gauge', assets: ['PG-01'], distK: 1.6 } },
  tags: { line: 'Assembly line 3', vision: 'Seal and assembly cameras', gauge: 'Length and pitch gauge' },
  calls: { all: [['CA-03', 'speed', 'Line speed'], ['VIS-SEA-01', 'reject_ppm', 'O-ring seal rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['PG-01', 'length_err', 'Length error'], ['CA-03', 'rivet_force', 'Rivet force']],
    line: [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['CA-03', 'kw', 'Power']],
    vision: [['VIS-SEA-01', 'reject_ppm', 'Seal rejects'], ['VIS-SEA-01', 'false_rej', 'Seal false rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['VIS-ASM-01', 'confidence', 'Assembly confidence']],
    gauge: [['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']] },
  info: { all: ['Chain assembly line 3', 'Plates, pins, bushes, rollers and O-rings are fed to five stations and pressed into chain. One camera checks the O-ring seals, one the assembled links, and the gauge measures length and pitch before the reel.',
    [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['VIS-SEA-01', 'reject_ppm', 'Seal rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']]],
    line: ['Assembly machine · 5 stations', 'Bowl feeders bring the parts to the stations; the chain runs through them to the reel.', [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['CA-03', 'kw', 'Power']]],
    vision: ['Vision · O-ring seals and assembly', 'Two cameras over the line; the blue area is each field of view. A missing or twisted O-ring is the most common reject.', [...visTiles('VIS-SEA-01'), ...visTiles('VIS-ASM-01')]],
    gauge: ['Length and pitch gauge', 'Every chain is stretched and measured before the reel. Pitch spread rising means pin or bush wear at the station before.', [['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']]] },
};

/* ---------------- sprocket line ---------------- */
const spr = {
  ...common,
  title: '3D twin · sprocket line 1 · CNC hobbers, induction hardening and vision · live', note: '3D model of the sprocket shop (Blender); values from the CNC, induction PLC and vision PC. Cutaway (on) opens the hall and the hobber enclosures (column, hob head, work table).',
  model: M('sprocket'), heat: heatSpr, tmax: 1000, labels: labelsSpr, flows: [['Sprockets to the bins', 'part'], ['Quench water', 'water']],
  yaw: -0.45, pitch: 0.45,
  views: { all: { label: 'Overview', distK: 0.8 }, hob: { label: 'Hobber HB-11', assets: ['HB-11'], distK: 1.4 }, ih: { label: 'Induction', assets: ['IH-04'], distK: 1.4 }, vis: { label: 'Vision', assets: ['VIS-SPR-01'], distK: 1.2 } },
  tags: { hob: 'CNC hobbers', ih: 'Induction hardening 4', vis: 'Sprocket vision' },
  calls: { all: [['HB-11', 'spindle_load', 'HB-11 spindle load'], ['HB-11', 'motor_current', 'HB-11 motor current'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'coil_power', 'Coil power'], ['VIS-SPR-01', 'reject_ppm', 'Vision rejects']],
    hob: [['HB-11', 'spindle_load', 'Spindle load'], ['HB-11', 'motor_current', 'Motor current'], ['HB-11', 'kw', 'Power']],
    ih: [['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'kwh_pc', 'Energy per piece']],
    vis: [['VIS-SPR-01', 'reject_ppm', 'Rejects'], ['VIS-SPR-01', 'confidence', 'Model confidence'], ['VIS-SPR-01', 'false_rej', 'False rejects']] },
  info: { all: ['Sprocket line 1', 'Blanks are hobbed on four CNC hobbers, the teeth are induction hardened and every sprocket passes the surface camera. HB-11 is connected; the other hobbers are drawn for context and show green.',
    [['HB-11', 'spindle_load', 'HB-11 spindle load'], ['HB-11', 'motor_current', 'HB-11 current'], ['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['VIS-SPR-01', 'reject_ppm', 'Vision rejects'], ['VIS-SPR-01', 'confidence', 'Vision confidence']]],
    hob: ['CNC hobber HB-11', 'Spindle load above 95 % or a rising motor current at the same feed points to a worn hob.', [['HB-11', 'spindle_load', 'Spindle load'], ['HB-11', 'motor_current', 'Motor current'], ['HB-11', 'kw', 'Power']]],
    ih: ['Induction hardening 4', 'The coil heats the teeth and the quench ring hardens them. Quench flow outside 16–22 L/min gives soft or cracked teeth.', [['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'kwh_pc', 'Energy per piece']]],
    vis: ['Sprocket surface vision', 'The camera checks teeth, bore and the hardened pattern; rejects go to the red bin.', visTiles('VIS-SPR-01')] },
};

/* ---------------- fine blanking ---------------- */
const fb = {
  ...common,
  title: '3D twin · fine blanking press FB-07 · plate vision · live', note: '3D model of the press shop (Blender); values from the press PLC, EMS and vision PC. Cutaway (on) opens the hall, the press crown (main cylinder) and the tool guard.',
  model: M('press'), labels: labelsFb, flows: [['Strip from the coil', 'strip'], ['Hydraulic oil', 'oil'], ['Plates to the bins', 'part']],
  yaw: -0.55, pitch: 0.42,
  views: { all: { label: 'Overview' }, press: { label: 'Press FB-07', assets: ['FB-07'] }, vis: { label: 'Plate vision', assets: ['VIS-BLA-01'], distK: 1.3 } },
  tags: { press: 'Fine blanking press 630 T', vis: 'Plate vision' },
  calls: { all: [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack'], ['VIS-BLA-01', 'reject_ppm', 'Plate rejects']],
    press: [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack']], vis: [['VIS-BLA-01', 'reject_ppm', 'Rejects'], ['VIS-BLA-01', 'confidence', 'Confidence'], ['VIS-BLA-01', 'false_rej', 'False rejects']] },
  info: { all: ['Fine blanking · chain plates', 'Strip from the coil goes through the straightener into the 630 T triple-action press; plates drop onto the conveyor under the camera. Cutaway opens the crown to show the main cylinder.',
    [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack'], ['VIS-BLA-01', 'reject_ppm', 'Plate rejects'], ['VIS-BLA-01', 'confidence', 'Vision confidence'], ['VIS-BLA-01', 'false_rej', 'False rejects']]] },
};

/* ---------------- forging ---------------- */
const forge = {
  ...common,
  title: '3D twin · forging cell 3 · billet heater, presses and surface camera · live', note: '3D model of the forge (Blender); values from the heater PLC, EMS and the vision PC. Cutaway (on) opens the hall and the heater coils: the billets heat up through the three sections.',
  model: M('forging'), heat: heatForge, tmax: 1300, labels: labelsForge, glows: [[14, 0, 1.85], [6.7, 0, 1.1]], glowSize: 5, flows: [['Billets to the press', 'part']],
  yaw: -0.5, pitch: 0.42,
  views: { all: { label: 'Overview', distK: 0.8 }, heater: { label: 'Billet heater', assets: ['BH-03'] }, vis: { label: 'Surface camera', assets: ['VIS-FOR-01'], distK: 1.3 } },
  tags: { heater: 'Induction billet heater 900 kW', vis: 'Forging surface camera' },
  calls: { all: [['BH-03', 'exit_temp', 'Billet exit temp'], ['BH-03', 'power', 'Heater power'], ['BH-03', 'kwh_kg', 'Energy per kg'], ['VIS-FOR-01', 'reject_ppm', 'Surface rejects']],
    heater: [['BH-03', 'exit_temp', 'Exit temp'], ['BH-03', 'power', 'Power'], ['BH-03', 'kwh_kg', 'Energy per kg']], vis: [['VIS-FOR-01', 'reject_ppm', 'Rejects'], ['VIS-FOR-01', 'confidence', 'Confidence'], ['VIS-FOR-01', 'false_rej', 'False rejects']] },
  info: { all: ['Forging cell 3', 'Bars are heated to about 1,190 °C in the induction heater, forged and trimmed in the two presses and checked hot by the surface camera. Thermal mode shows the billet and part temperatures.',
    [['BH-03', 'exit_temp', 'Billet exit temp'], ['BH-03', 'power', 'Heater power'], ['BH-03', 'kwh_kg', 'Energy per kg'], ['VIS-FOR-01', 'reject_ppm', 'Surface rejects'], ['VIS-FOR-01', 'confidence', 'Vision confidence'], ['VIS-FOR-01', 'false_rej', 'False rejects']]] },
  watch: { all: 'An exit temperature below 1,150 °C gives laps and underfill; above 1,220 °C it gives scale and grain growth. Energy per kg rises when billets wait in the coil.' },
};

/* ---------------- utilities of the main plant ---------------- */
const util = {
  ...common,
  title: '3D twin · utilities · air, cooling, power and rooftop solar · live', note: '3D model of the utility area (Blender); values from the EMS and the utility controllers. Cutaway (on) opens the compressor room.',
  model: M('utilities'), heat: heatUtil, labels: labelsUtil, flows: [['Compressed air', 'air'], ['Chilled water', 'chw'], ['Condenser water', 'cw']], plumes: [[[11, 8, 6.4], 3, 1.8], [[15.4, 8, 6.4], 3, 1.8]],
  yaw: -0.35, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview' }, air: { label: 'Compressed air', assets: ['AC-01', 'AC-02'] }, cooling: { label: 'Cooling', assets: ['CH-01', 'CT-01'] }, power: { label: 'Power', assets: ['INC-01', 'TR-01', 'DG-01'] }, solar: { label: 'Rooftop solar', assets: ['PV-01'] } },
  tags: { air: 'Compressor room', cooling: 'Chiller and tower', power: 'Substation and DG', solar: 'Rooftop solar 1.4 MWp' },
  calls: { all: [['AC-02', 'kw_cfm', 'AC-02 kW/cfm'], ['AC-01', 'pressure', 'Header pressure'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load'], ['PV-01', 'power', 'Solar power'], ['INC-01', 'pf', 'Power factor']],
    air: [['AC-01', 'pressure', 'AC-01 pressure'], ['AC-01', 'load', 'AC-01 load'], ['AC-01', 'kw_cfm', 'AC-01 kW/cfm'], ['AC-02', 'load', 'AC-02 load'], ['AC-02', 'kw_cfm', 'AC-02 kW/cfm']],
    cooling: [['CH-01', 'supply', 'Chilled water supply'], ['CH-01', 'cop', 'COP'], ['CH-01', 'approach', 'Chiller approach'], ['CT-01', 'cold_water', 'Tower cold water'], ['CT-01', 'approach', 'Tower approach']],
    power: [['INC-01', 'kva', 'Incomer kVA'], ['INC-01', 'pf', 'Power factor'], ['INC-01', 'thd_v', 'Voltage THD'], ['TR-01', 'load', 'Transformer load'], ['TR-01', 'oil_temp', 'Oil temp'], ['DG-01', 'load', 'DG load']],
    solar: [['PV-01', 'power', 'Solar power'], ['PV-01', 'pr', 'Performance ratio']] },
  info: { all: ['Utilities of the main plant', 'Two screw compressors, a 180 TR chiller with its cooling tower, the 22 kV incomer and 2.5 MVA transformer, a 1,010 kVA DG set and 1.4 MWp of rooftop solar on the assembly hall.',
    [['AC-02', 'kw_cfm', 'AC-02 kW/cfm'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load'], ['INC-01', 'pf', 'Power factor'], ['PV-01', 'power', 'Solar power'], ['DG-01', 'load', 'DG load']]] },
};

/* ---------------- Bawal: kit packing and power ---------------- */
const bwl = {
  ...common,
  title: '3D twin · Bawal · kit packing line and substation · live', note: '3D model of the Bawal plant (Blender); values from the EMS and the kit camera. Cutaway (on) opens the packing hall.',
  model: M('bawal'), heat: heatBwl, labels: labelsBwl, flows: [['Kits to the sealer', 'kit']],
  yaw: -0.55, pitch: 0.48, tmax: 150,
  views: { all: { label: 'Overview' }, kits: { label: 'Kit packing', assets: ['VIS-KIT-01'], distK: 2.2 }, power: { label: 'Substation', assets: ['INC-B1', 'TR-B2'] } },
  tags: { kits: 'Kit packing line', power: '11 kV substation' },
  calls: { all: [['TR-B2', 'oil_temp', 'Transformer oil'], ['TR-B2', 'load', 'Transformer load'], ['INC-B1', 'pf', 'Power factor'], ['VIS-KIT-01', 'reject_ppm', 'Kit rejects']],
    kits: [['VIS-KIT-01', 'reject_ppm', 'Kit rejects'], ['VIS-KIT-01', 'confidence', 'Confidence'], ['VIS-KIT-01', 'false_rej', 'False rejects']],
    power: [['INC-B1', 'kva', 'Incomer kVA'], ['INC-B1', 'pf', 'Power factor'], ['INC-B1', 'thd_v', 'Voltage THD'], ['TR-B2', 'load', 'Transformer load'], ['TR-B2', 'oil_temp', 'Oil temp'], ['TR-B2', 'thd', 'Current THD']] },
  info: { all: ['Bawal · kit packing and power', 'Chain and sprocket kits are packed at four benches; the camera checks each kit before the carton is sealed. The plant is fed at 11 kV through a 2 MVA transformer.',
    [['VIS-KIT-01', 'reject_ppm', 'Kit rejects'], ['VIS-KIT-01', 'confidence', 'Kit camera confidence'], ['TR-B2', 'load', 'Transformer load'], ['TR-B2', 'oil_temp', 'Oil temp'], ['INC-B1', 'kva', 'Incomer kVA'], ['INC-B1', 'pf', 'Power factor']]] },
};

export default gltfBoards({ 'twin-heat-treat': ht, 'twin-assembly': asm, 'twin-sprocket': spr, 'twin-press': fb, 'twin-forging': forge, 'twin-utilities': util, 'twin-bawal': bwl });
