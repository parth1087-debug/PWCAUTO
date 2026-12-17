/* Smart Carbon Black (furnace process) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
const L = [1, 2, 3, 4];
export const RELATIONS = [
  S('TK-02', 'RX-01', 'CBFS oil'), S('TK-02', 'RX-02', 'CBFS oil'), S('TK-01', 'RX-03', 'CBFS oil'), S('TK-01', 'RX-04', 'CBFS oil'), F('TK-03', 'TK-01', 'transfer after assay'),
  ...L.map(n => S(`APH-0${n}`, `RX-0${n}`, 'preheated process air')), ...L.map(n => F(`RX-0${n}`, `APH-0${n}`, 'quenched smoke')), ...L.map(n => F(`APH-0${n}`, `MUF-0${n}`, 'smoke')),
  ...L.map(n => F(`MUF-0${n}`, `PEL-0${n}`, 'loose black')), ...L.map(n => F(`PEL-0${n}`, `DRY-0${n}`, 'wet pellets')), ...L.map(n => S(`MUF-0${n}`, `DRY-0${n}`, 'tail gas fuel')),
  ...L.map(n => S(`MUF-0${n}`, 'TGB-01', 'tail gas')), ...L.map(n => S(`MUF-0${n}`, 'TGB-02', 'tail gas')),
  F('DRY-01', 'SIL-330', 'N330'), F('DRY-03', 'SIL-330', 'N330'), F('DRY-02', 'SIL-550', 'N550'), F('DRY-04', 'SIL-220', 'N220'), F('DRY-03', 'SIL-OG', 'off-grade divert'),
  F('SIL-330', 'PKR-01', 'bagging'), F('SIL-550', 'PKR-01', 'bagging'), F('SIL-220', 'PKR-01', 'bagging'),
  S('TGB-01', 'STG-01', 'HP steam'), S('TGB-02', 'STG-01', 'HP steam'), F('TGB-01', 'STK-01', 'flue gas'), F('TGB-02', 'STK-01', 'flue gas'), P('STG-01', 'GRID-01', 'power to the plant and export'),
  I('STK-01', 'MUF-02', 'stack dust shows torn bags'),
  C('TK-02', 'RX-01', 'BMCI 118 cargo: yield 0.552'), C('TK-02', 'RX-02', 'BMCI 118 cargo: yield 0.606'), C('MUF-02', 'STK-01', 'torn bags: stack PM 41 mg/Nm³'), C('TGB-01', 'STG-01', 'fouled economiser: export −1.5 MW'),
  C('RX-03', 'SIL-OG', 'iodine 89: N330 to off-grade'), C('PEL-04', 'SIL-220', 'soft pellets: N220 bulk on hold'),
];
