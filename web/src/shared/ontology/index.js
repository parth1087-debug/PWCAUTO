/* Ontology relations per plant (on top of the ISA-95 tree). */
import { RELATIONS as ems, REL_LABEL } from './ems.js';
import { RELATIONS as textiles } from './textiles.js';
import { RELATIONS as pipes } from './pipes.js';
import { RELATIONS as auto } from './auto.js';
import { RELATIONS as cement } from './cement.js';
import { RELATIONS as steel } from './steel.js';
import { RELATIONS as pharmaApi } from './pharma-api.js';
import { RELATIONS as pharmaFormulation } from './pharma-formulation.js';
import { RELATIONS as solar } from './solar.js';
import { RELATIONS as wind } from './wind.js';
import { RELATIONS as lgb } from './lgb.js';
import { RELATIONS as tyre } from './tyre.js';
import { RELATIONS as power } from './power.js';
import { RELATIONS as chemicals } from './chemicals.js';
import { RELATIONS as safety } from './safety.js';
import { RELATIONS as sheetVision } from './sheet-vision.js';
import { RELATIONS as conveyor } from './conveyor.js';
import { RELATIONS as logbook } from './logbook.js';
import { RELATIONS as cables } from './cables.js';
import { RELATIONS as biscuits } from './biscuits.js';
import { RELATIONS as cmms } from './cmms.js';
import { RELATIONS as oee } from './oee.js';
import { RELATIONS as copper } from './copper.js';
import { RELATIONS as aluminium } from './aluminium.js';
import { RELATIONS as refinery } from './refinery.js';
import { RELATIONS as automobile } from './automobile.js';
import { RELATIONS as pulpFibre } from './pulp-fibre.js';
import { RELATIONS as pulpPaper } from './pulp-paper.js';
import { RELATIONS as fertilizers } from './fertilizers.js';
import { RELATIONS as pdm } from './pdm.js';
import { RELATIONS as chips } from './chips.js';
import { RELATIONS as airport } from './airport.js';
import { RELATIONS as carbon } from './carbon.js';
import { RELATIONS as sodaash } from './sodaash.js';
import { RELATIONS as sugar } from './sugar.js';
import { RELATIONS as dairy } from './dairy.js';
import { RELATIONS as coalmine } from './coalmine.js';
import { RELATIONS as water } from './water.js';
export { REL_LABEL };
export const ONTOLOGY = { ems, textiles, pipes, auto, cement, steel, 'pharma-api': pharmaApi, 'pharma-formulation': pharmaFormulation, solar, wind, lgb, tyre, power, chemicals, safety, 'sheet-vision': sheetVision, conveyor, logbook, cables, biscuits, cmms, oee, copper, aluminium, refinery, automobile, 'pulp-fibre': pulpFibre, 'pulp-paper': pulpPaper, fertilizers, pdm, chips, airport, carbon, sodaash, sugar, dairy, coalmine, water };
/** Relations of one asset: { up: [...], down: [...] } each { asset, rel, note }. */
export function relationsOf(demoId, assetId) {
  const all = ONTOLOGY[demoId] || [];
  return { down: all.filter(r => r[0] === assetId).map(r => ({ asset: r[2], rel: r[1], note: r[3] })), up: all.filter(r => r[2] === assetId).map(r => ({ asset: r[0], rel: r[1], note: r[3] })) };
}
/** Walk upstream (sources) or downstream (consumers) from an asset. dir: 'up' | 'down'. */
export function trace(demoId, assetId, dir = 'up', kinds = ['feeds', 'supplies', 'drives', 'flows'], max = 40) {
  const all = (ONTOLOGY[demoId] || []).filter(r => kinds.includes(r[1]) && !/normally open/.test(r[3] || '')); /* a normally-open tie is not a live path */ const seen = new Set([assetId]); const out = []; let frontier = [[assetId, 0]];
  while (frontier.length && out.length < max) { const next = [];
    for (const [id, d] of frontier) for (const r of all) { const hit = dir === 'up' ? r[2] === id : r[0] === id; if (!hit) continue; const other = dir === 'up' ? r[0] : r[2];
      if (seen.has(other)) continue; seen.add(other); out.push({ asset: other, rel: r[1], via: id, depth: d + 1, note: r[3] }); next.push([other, d + 1]); }
    frontier = next; }
  return out;
}
export * as PIPES_GROUP from './pipes-group.js';
