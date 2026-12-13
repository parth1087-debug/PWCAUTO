/**
 * Writes Bruce agent definitions and the UNS ontology for every demo:
 *   bruce/agents/<demo>.json   agents to create in Bruce
 *   bruce/uns/<demo>.json      ISA-95 Unified Namespace tree (enterprise/site/area/work center/work unit/tag)
 *   bruce/ontology/<demo>.json lineage between assets (feeds, supplies, flows, causes, ...), as loaded into the UNS workspace
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { DEMOS, DEPLOYED, createDB } from '../web/src/shared/index.js';
import { ONTOLOGY } from '../web/src/shared/ontology/index.js';

const dir = new URL('.', import.meta.url).pathname;
mkdirSync(dir + 'agents', { recursive: true }); mkdirSync(dir + 'uns', { recursive: true }); mkdirSync(dir + 'ontology', { recursive: true });
for (const [id, demo] of Object.entries(DEMOS)) {
  const db = createDB(demo);
  const dep = DEPLOYED[id];
  const live = dep ? { copilot: dep.copilot, uns: dep.uns.workspace } : undefined;
  writeFileSync(`${dir}agents/${id}.json`, JSON.stringify({ demo: id, live, connector: { name: 'plantdb', transport: 'stdio', command: 'node mcp/server.mjs', env: { PLANTDB_DEMOS: id } }, agents: demo.agents }, null, 2));
  writeFileSync(`${dir}uns/${id}.json`, JSON.stringify(db.unsTree(), null, 2));
  const rels = (ONTOLOGY[id] || []).map(([from, relation, to, note]) => ({ from, relation, to, ...(note ? { note } : {}) }));
  writeFileSync(`${dir}ontology/${id}.json`, JSON.stringify({ demo: id, workspace: dep?.uns?.workspace, relations: rels }, null, 2));
  console.log(`${id}: ${demo.agents.length} agents, ${db.stats().tags} UNS tags, ${rels.length} relations`);
}
