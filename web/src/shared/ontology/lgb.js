/* LGB (13 plants) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, T, B, C } from './_h.js';
export const RELATIONS = [
  // Annur: power
  P('INC-01', 'TR-01', '22 kV grid'), P('PV-01', 'TR-01', 'rooftop solar on the LT bus'), B('DG-01', 'INC-01', 'grid outage'),
  P('TR-01', 'HTF-01', 'heaters, fans and quench'), P('TR-01', 'HTF-02', 'heaters and belt drive'), P('TR-01', 'CA-03', ''), P('TR-01', 'AC-01', ''), P('TR-01', 'AC-02', ''), P('TR-01', 'CH-01', ''), P('TR-01', 'CT-01', 'fans and pumps'),
  // Annur: flow, utilities and inspection
  F('HTF-01', 'CA-03', 'carburised pins and bushes'), F('HTF-02', 'CA-03', 'hardened plates and rollers'), F('CA-03', 'PG-01', 'assembled chain'),
  S('AC-01', 'CA-03', 'pressing and riveting air'), S('AC-02', 'CA-03', 'pressing and riveting air'), S('AC-01', 'HTF-01', 'door and handler air'), S('CH-01', 'HTF-01', 'quench oil cooler'), S('CT-01', 'CH-01', 'condenser water'), S('CT-01', 'HTF-02', 'quench tank cooling'),
  I('VIS-ASM-01', 'CA-03', 'missing pins and link defects'), I('VIS-SEA-01', 'CA-03', 'O-ring seals on sealed chain'), T('PG-01', 'CA-03', 'chain length and pitch'),
  // Pongalur, Vallam Vadagal, Bawal and Forge
  I('VIS-BLA-01', 'FB-07', 'burr, shear zone and flatness of blanked plates'), F('FB-07', 'CA-03', 'fine blanked plates to Annur assembly'),
  F('HB-11', 'IH-04', 'hobbed sprockets'), I('VIS-SPR-01', 'IH-04', 'surface cracks and hardening pattern'),
  P('INC-B1', 'TR-B2', '11 kV grid'), P('TR-B2', 'VIS-KIT-01', 'kit packing line'), I('VIS-KIT-01', 'TR-B2', 'kit content against the BOM'),
  F('BH-03', 'VIS-FOR-01', 'hot billets to the forging press'), I('VIS-FOR-01', 'BH-03', 'scale, laps and folds after forging'),
  // causes from the open RCAs
  C('HTF-01', 'TR-01', 'idle burn with the door open: wasted kWh on high fire'), C('AC-02', 'TR-01', 'leak load 78 kW with assembly stopped'), C('VIS-SEA-01', 'CA-03', 'missing O-rings up to 640 ppm on line 3'),
  C('TR-B2', 'INC-B1', '91 % load and THD 9.4 %: oil 82 °C'), C('BH-03', 'VIS-FOR-01', 'billet exit 1,248 °C against 1,180 °C: scale and grain growth'),
];
