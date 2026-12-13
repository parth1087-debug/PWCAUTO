/* Cement ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, I, C } from './_h.js';
export const RELATIONS = [
  // raw material to clinker
  F('CR-01', 'BC-03', 'crushed limestone'), F('BC-03', 'RM-01', 'limestone from the stacker and reclaimer'), F('RM-01', 'PH-01', 'raw meal through the blending silo'),
  F('PH-01', 'KL-01', 'calcined meal at the kiln inlet'), F('KL-01', 'CL-01', 'hot clinker'), F('CL-01', 'CM-01', 'clinker from the silo'), F('CL-01', 'CM-02', 'clinker from the silo'),
  F('CM-01', 'PK-01', 'cement from silo 1'), F('CM-02', 'PK-02', 'cement from silo 2'), F('CML-01', 'KL-01', 'fine coal to the main burner'), F('CML-01', 'PH-01', 'fine coal to the calciner'), F('AFR-01', 'PH-01', 'RDF and alternative fuel to the calciner'),
  // gas and air
  S('ID-01', 'PH-01', 'draft through the preheater'), S('RMF-01', 'RM-01', 'hot gas and draft for drying'), S('PH-01', 'RM-01', 'preheater exit gas for raw meal drying'), S('CL-01', 'KL-01', 'secondary air'), S('CL-01', 'CML-01', 'hot air for coal drying'),
  S('PH-01', 'WHR-01', 'PH exhaust gas'), S('CL-01', 'WHR-01', 'cooler mid-tap air'), S('AC-11', 'PK-01', 'packer air'), S('AC-11', 'PK-02', 'packer air'), S('AC-11', 'CML-01', 'bag filter pulse air'),
  // mill charge, heat balance, cameras and emissions
  ['MCH-01', 'drives', 'CM-01', 'grinding media charge sets mill output'], ['MCH-02', 'drives', 'CM-02', 'grinding media charge sets mill output'],
  I('HB-01', 'KL-01', 'heat consumption per kg clinker'), I('KCAM-01', 'KL-01', 'burning zone image and shell temperatures'), I('CCAM-01', 'CL-01', 'cooler inlet and red river'), I('CEMS-01', 'ID-01', 'NOx, SO2 and dust at the stack'), I('BCAM-01', 'PK-02', 'burst bags and truck loading'), I('BCAM-01', 'PK-01', 'burst bags and truck loading'),
  // causes from the open RCAs
  C('PH-01', 'KL-01', 'cyclone C4 jamming risk would stop kiln feed'), C('KL-01', 'CM-01', 'free lime 1.45 % lowers cement strength'), C('CL-01', 'KL-01', 'red river: poor heat recuperation raises heat consumption'), C('PH-01', 'HB-01', 'false air at the kiln inlet seal: largest heat loss'),
  C('MCH-01', 'CM-01', 'worn media: filling 28.1 % against 30.5 % design, lower output'), C('CML-01', 'KL-01', 'CO 420 ppm at the bag filter: fire risk can trip coal firing'),
];
