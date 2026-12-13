/* Smart Refinery ontology: how units relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
export const RELATIONS = [
  F('TK-201', 'DES-01', 'crude'), F('DES-01', 'E-101', 'desalted crude'), F('E-101', 'E-104', ''), F('E-104', 'E-107', ''), F('E-107', 'E-110', ''), F('E-110', 'HTR-01', 'crude at the coil inlet'), F('HTR-01', 'CDU-01', 'heated crude'),
  S('CDU-01', 'E-101', 'kero pumparound heat'), S('CDU-01', 'E-104', 'diesel heat'), S('VDU-01', 'E-107', 'vacuum residue heat'), S('VDU-01', 'E-110', 'HVGO heat'),
  F('CDU-01', 'VDU-01', 'reduced crude'), F('CDU-01', 'DHDT-01', 'straight-run diesel'), F('VDU-01', 'FCC-01', 'VGO'), F('DHDT-01', 'TK-305', 'BS-VI diesel'), F('FCC-01', 'DHDT-01', 'light cycle oil'),
  F('DHDT-01', 'SRU-01', 'sour gas'), F('FCC-01', 'SRU-01', 'sour gas'), F('FCC-01', 'FLR-01', 'relief and off-gas'), F('CDU-01', 'FLR-01', 'relief'), I('COR-01', 'CDU-01', 'overhead corrosion rate'),
  S('CPP-01', 'HTR-01', 'power to fans and pumps'), S('CPP-01', 'FLR-01', 'steam to the flare tip'), P('CPP-01', 'FCC-01', ''), P('CPP-01', 'CDU-01', ''),
  C('E-107', 'HTR-01', 'fouled exchanger: coil inlet down 7 °C, 2 Gcal/h more firing'), C('HTR-01', 'CDU-01', 'pass 3 skin 631 °C: throughput cut risk'), C('DES-01', 'COR-01', 'salt carry-over: chloride 34 ppm, corrosion 13 mpy'),
  C('DHDT-01', 'TK-305', 'catalyst near end of run: sulphur 8.7 ppm against 10'), C('CPP-01', 'FLR-01', 'low tip steam: smoky flare'),
];
