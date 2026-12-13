/* Pharma API ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, T, C } from './_h.js';
export const RELATIONS = [
  // process flow: reaction to isolation to drying
  F('R-101', 'CF-201', 'reaction mass slurry'), F('R-102', 'CF-201', 'reaction mass slurry'), F('R-103', 'CF-202', 'reaction mass slurry'), F('R-104', 'ANFD-201', 'crystallised slurry'),
  F('CF-201', 'VTD-301', 'wet cake'), F('CF-202', 'RCVD-301', 'wet cake'), F('ANFD-201', 'MM-301', 'dried cake'), F('VTD-301', 'MM-301', 'dry API'), F('RCVD-301', 'MM-301', 'dry API'), F('MM-301', 'DRM-501', 'milled API to drum filling'),
  // solvent recovery
  F('CF-201', 'DC-401', 'mother liquor (methanol)'), F('CF-202', 'DC-401', 'mother liquor (methanol)'), F('DC-401', 'CN-401', 'methanol vapour'), F('CN-401', 'R-101', 'recovered methanol'), F('CN-401', 'R-103', 'recovered methanol'),
  F('R-102', 'SCR-401', 'HCl vent'), F('R-104', 'SCR-401', 'HCl vent'), F('DC-401', 'ETP-701', 'column bottoms'),
  // utilities
  S('CH-601', 'R-101', 'chilled water to the jacket'), S('CH-601', 'R-102', 'chilled water to the jacket'), S('BR-601', 'R-102', 'brine for the stage-3 exotherm'), S('BR-601', 'R-104', 'brine for crystallisation'), S('BR-601', 'CN-401', 'brine to the vent condenser'),
  S('BL-601', 'R-103', 'steam to the jacket'), S('BL-601', 'DC-401', 'reboiler steam'), S('BL-601', 'VTD-301', 'hot water and steam'), S('BL-601', 'RCVD-301', 'hot water to the jacket'),
  S('NG-601', 'R-101', 'nitrogen blanket'), S('NG-601', 'R-102', 'nitrogen blanket'), S('NG-601', 'CF-201', 'nitrogen inerting'), S('NG-601', 'CF-202', 'nitrogen inerting'), S('NG-601', 'ANFD-201', 'nitrogen inerting'),
  S('CT-601', 'CH-601', 'condenser water'), S('CT-601', 'CN-401', 'cooling water'), S('AHU-501', 'MM-301', 'Grade D room air'), S('AHU-502', 'DRM-501', 'Grade D room air'),
  P('TR-601', 'CH-601', ''), P('TR-601', 'BR-601', ''), P('TR-601', 'NG-601', ''), P('TR-601', 'AHU-501', ''), P('TR-601', 'AHU-502', ''), P('TR-601', 'CF-201', ''), P('TR-601', 'CF-202', ''),
  // sensing and inspection
  T('PAT-101', 'R-101', 'in-line Raman: conversion and des-ethyl impurity'), I('GD-401', 'DC-401', 'solvent vapour at the SRP'), I('DRM-501', 'MM-301', 'drum label and fill weight'), I('GWN-501', 'AHU-501', 'gowning and PPE at room entry'),
  // causes from the open RCAs
  C('BR-601', 'R-102', 'brine flow short of demand: stage-3 temperature overshoot'), C('CT-601', 'CH-601', 'high condenser water temperature: COP down to 3.9'), C('DC-401', 'GD-401', 'flooded column and pump seal leak: methanol 20 % LEL'), C('CF-202', 'RCVD-301', 'wetter cake from the unbalanced centrifuge: longer drying to LOD'),
];
