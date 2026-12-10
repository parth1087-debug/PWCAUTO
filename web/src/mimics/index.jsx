/* Mimic registry: id → drawing component. Metadata (names, levels) lives in shared/mimics.js. */
import React from 'react';
import { Card, Empty, Tag } from '../components/ui.jsx';
import { MIMICS } from '../shared/mimics.js';
import auto from './auto.jsx';
import cement from './cement.jsx';
import steel from './steel.jsx';
import pharma from './pharma.jsx';
import solar from './solar.jsx';
import wind from './wind.jsx';
import ems from './ems.jsx';
import emsUtil from './ems-utilities.jsx';
import pipes from './pipes.jsx';
import powerUnit from './power-unit.jsx';
import powerOps from './power-ops.jsx';
import conveyor from './conveyor.jsx';
import sheetVision from './sheet-vision.jsx';
import safety from './safety.jsx';
import chemicals from './chemicals.jsx';
import logbook from './logbook.jsx';
import textiles from './textiles.jsx';
import cables from './cables.jsx';
import textilesAgents from './textiles-agents.jsx';
import princeA from './prince-a.jsx';
import princeB from './prince-b.jsx';
import princeC from './prince-c.jsx';
import princeD from './prince-d.jsx';
import lgbA from './lgb-a.jsx';
import lgbB from './lgb-b.jsx';
import lgbC from './lgb-c.jsx';
import lgbV from './lgb-v.jsx';
import tyreA from './tyre-a.jsx';
import tyreB from './tyre-b.jsx';
import tyreC from './tyre-c.jsx';
import tyreD from './tyre-d.jsx';
import tyreV from './tyre-v.jsx';
import biscuitsBase from './biscuits.jsx';
import biscuitsPack from './biscuits-pack.jsx';
const biscuits = { ...biscuitsBase, ...biscuitsPack };
import cmms from './cmms.jsx';
import oee from './oee.jsx';
import copperM from './copper.jsx';
import aluminiumM from './aluminium.jsx';
import refineryM from './refinery.jsx';
import automobileM from './automobile.jsx';
import pulpFibreM from './pulp-fibre.jsx';
import pulpPaperM from './pulp-paper.jsx';
import fertilizersM from './fertilizers.jsx';
import pharmaFormM from './pharma-formulation.jsx';
import pdmM from './pdm.jsx';
import chipsM from './chips.jsx';
import airportM from './airport.jsx';
import cementPlus from './cement-plus.jsx';
import cementPyro from './cement-pyro.jsx';
const cementM = { ...cementPlus, ...cementPyro };
import steelM from './steel-plus.jsx';
import autoM from './auto-plus.jsx';
import pharmaApiM from './pharma-api-plus.jsx';

export const DRAWINGS = { ...auto, ...cement, ...steel, ...pharma, ...solar, ...wind, ...ems, ...emsUtil, ...pipes, ...powerUnit, ...powerOps, ...conveyor, ...sheetVision, ...safety, ...chemicals, ...logbook, ...textiles, ...textilesAgents };
/* Drawings of a demo that reuses a mimic id of another demo (cables has its own 'vision-wall'). Looked up first for that demo. */
const BY_DEMO = { lgb: { ...lgbA, ...lgbB, ...lgbC, ...lgbV }, tyre: { ...tyreA, ...tyreB, ...tyreC, ...tyreD, ...tyreV }, pipes: { ...princeA, ...princeB, ...princeC, ...princeD }, pdm: pdmM, chips: chipsM, airport: airportM, cables, biscuits, cmms, oee, copper: copperM, aluminium: aluminiumM, refinery: refineryM, automobile: automobileM, 'pulp-fibre': pulpFibreM, 'pulp-paper': pulpPaperM, fertilizers: fertilizersM, 'pharma-formulation': pharmaFormM, cement: cementM, steel: steelM, auto: autoM, 'pharma-api': pharmaApiM };

/** Body of a mimic artefact: spec { view: 'mimic', mimic: '<id>' }. */
export function MimicView({ c, id }) {
  const meta = (MIMICS[c.demo.id] || []).find(m => m.id === id) || Object.values(MIMICS).flat().find(m => m.id === id);
  const Draw = BY_DEMO[c.demo.id]?.[id] || DRAWINGS[id];
  if (!Draw) return <Card><Empty>The drawing “{id}” is not available yet.</Empty></Card>;
  return <div>
    {meta && !meta.board && <div className="mimic-head"><Tag c="line">{meta.level} · {meta.level === 'L1' ? 'area overview' : meta.level === 'L2' ? 'process unit' : 'equipment'}</Tag><span className="muted" style={{ fontSize: 12.5 }}>{meta.desc}</span></div>}
    <Draw c={c} />
  </div>;
}
