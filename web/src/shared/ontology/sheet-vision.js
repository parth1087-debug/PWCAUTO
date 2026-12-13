/* Sheet surface vision ontology (Bharuch, Khopoli, Ranjangaon): how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
export const RELATIONS = [
  // Bharuch aluminium
  F('ALCM-01', 'ALTR-01', 'cold rolled strip'), F('ALTR-01', 'ALBR-02', 'trimmed coil'), F('ALBR-02', 'ALTL-01', 'strip under tension'), F('ALTL-01', 'ALSIS-01', 'levelled strip'),
  I('ALCAM-T', 'ALTL-01', 'top surface'), I('ALCAM-B', 'ALTL-01', 'bottom surface'), S('ALCAM-T', 'ALSIS-01', 'images'), S('ALCAM-B', 'ALSIS-01', 'images'), S('ALSIS-01', 'AL-GPU', 'defect images for classification'),
  P('AL-INC', 'ALCM-01', ''), P('AL-INC', 'ALTL-01', ''), P('AL-INC', 'AL-GPU', ''),
  // Khopoli tandem mill
  F('CRM-S1', 'CRM-S2', 'strip'), F('CRM-S2', 'CRM-S3', 'strip'), F('CRM-S3', 'CRM-S4', 'strip'), F('CRM-S4', 'CRM-S5', 'strip'), F('CRM-S5', 'CRM-EX', 'finished strip'), F('CRM-EX', 'CRSIS-01', 'strip at the mill exit'),
  ...['CRM-S1', 'CRM-S2', 'CRM-S3', 'CRM-S4', 'CRM-S5'].map(s => S('CREM-01', s, 'roll emulsion')),
  I('CRCAM-T', 'CRM-EX', 'top surface'), I('CRCAM-B', 'CRM-EX', 'bottom surface'), S('CRCAM-T', 'CRSIS-01', 'images'), S('CRCAM-B', 'CRSIS-01', 'images'), S('CRSIS-01', 'CR-GPU', 'defect images for classification'),
  ...['CRM-S1', 'CRM-S2', 'CRM-S3', 'CRM-S4', 'CRM-S5', 'CR-GPU'].map(s => P('CR-INC', s, '')),
  // Ranjangaon colour coating
  F('CCCL-01', 'CCFC-01', 'pretreated strip'), F('CCFC-01', 'CCOV-02', 'wet top coat'), F('CCOV-02', 'CCSP-01', 'cured strip'), F('CCSP-01', 'CCEX-01', ''), F('CCEX-01', 'CCSIS-01', 'strip at the exit'),
  I('CCSP-01', 'CCFC-01', 'colour ΔE and film thickness'), I('CCCAM-T', 'CCEX-01', 'top surface'), I('CCCAM-B', 'CCEX-01', 'bottom surface'), S('CCCAM-T', 'CCSIS-01', 'images'), S('CCCAM-B', 'CCSIS-01', 'images'), S('CCSIS-01', 'CC-GPU', 'defect images for classification'),
  P('CC-INC', 'CCOV-02', ''), P('CC-INC', 'CCFC-01', ''), P('CC-INC', 'CC-GPU', ''),
  // causes from the open RCAs
  C('CRM-S5', 'CRSIS-01', 'periodic roll mark every 1,319 mm'), C('CCFC-01', 'CCSP-01', 'shade drift ΔE 1.34 on RAL 9003'), C('ALBR-02', 'ALSIS-01', 'bridle slip 1.35 %: long scratches on the bottom face'),
  C('CRCAM-B', 'CRSIS-01', 'lens contamination 34 %: confidence down to 86 %'), C('ALTR-01', 'ALSIS-01', 'edge cracks 4.6 per 100 m on AA5052'),
];
