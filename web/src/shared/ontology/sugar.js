/* Smart Sugar (mill, cogeneration and distillery) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, C } from './_h.js';
const mills = ['MILL-1', 'MILL-2', 'MILL-3', 'MILL-4', 'MILL-5', 'MILL-6'];
const ferms = ['FER-1', 'FER-2', 'FER-3', 'FER-4'];
export const RELATIONS = [
  F('YARD-01', 'CC-01', 'cane'), F('CC-01', 'SHR-01', 'cane'), F('SHR-01', 'FIB-01', 'shredded cane'), F('FIB-01', 'MILL-1', 'prepared cane'),
  ...mills.slice(1).map((m, i) => F(mills[i], m, 'bagasse blanket')), ...mills.map(m => S('MT-01', m, 'imbibition')),
  F('MILL-1', 'CLR-01', 'mixed juice'), F('MILL-6', 'BLR-01', 'bagasse'), F('MILL-6', 'BLR-02', 'bagasse'),
  F('CLR-01', 'EVAP-01', 'clear juice'), F('EVAP-01', 'PAN-A', 'syrup'), F('EVAP-01', 'PAN-B', 'syrup'), F('PAN-A', 'CEN-A', 'A massecuite'), F('PAN-B', 'CRY-B', 'B massecuite'), F('CRY-B', 'CEN-B', 'B massecuite'),
  F('CEN-A', 'DRY-01', 'wet sugar'), F('DRY-01', 'BAG-01', 'dry sugar'), F('CEN-B', 'MOL-01', 'B-heavy molasses'),
  S('BLR-01', 'TG-01', 'HP steam'), S('BLR-02', 'TG-01', 'HP steam'), S('TG-01', 'EVAP-01', 'exhaust steam'), P('TG-01', 'GRID-01', 'export power'), S('TG-01', 'DIST-01', 'process steam'), S('IB-01', 'MEE-01', 'steam'),
  ...ferms.map(f => F('MOL-01', f, 'diluted molasses')), ...ferms.map(f => F(f, 'DIST-01', 'fermented wash')), F('DIST-01', 'DEH-01', 'rectified spirit'), F('DIST-01', 'MEE-01', 'spent wash'), F('MEE-01', 'IB-01', 'concentrated spent wash'),
  C('MILL-4', 'MT-01', 'worn grooves: pol in bagasse 2.32 %'), C('MT-01', 'BLR-02', 'wetter bagasse lowers boiler efficiency'), C('EVAP-01', 'GRID-01', 'scaling takes 1.6 MW from export'),
  C('BLR-02', 'GRID-01', 'boiler 2 efficiency takes steam from the turbine'), C('FER-3', 'DIST-01', 'contamination: spirit down to 108 KL/day'),
];
