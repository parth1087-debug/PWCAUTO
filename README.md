# Faclon Connected Plant Intelligence

A working demo of an industrial intelligence app by Faclon Labs, with AI agents on Bruce.
It runs several industry demos side by side, each with its own database, UNS ontology and Bruce agents.

All plant data is generated. Values are fixed by a seed, so they are the same on every run.
Timestamps are anchored to "now", so the newest point is always the current hour.

## What is in the repository

| Folder | What it is |
|---|---|
| `web/` | The app: React + Vite, white minimal design, dark mode optional |
| `web/src/shared/` | Data engine, industry demo configs, UNS, and the tools used by both the app and the MCP server |
| `mcp/` | `plantdb` MCP server: one connector for the app's databases (stdio or HTTP) |
| `bruce/` | Bruce agent definitions and UNS export per demo, and a script to push agents to a Bruce gateway |
| `legacy/` | The earlier static HTML version |


## Solutions and the Artefactory (round 3)

- **7 solutions**: auto components, cement, steel, pharma API, pharma formulation, solar (3 plants) and wind (3 farms). Each has its own user and plant database. Add one with `web/src/shared/demos/<id>.js`, register it in `web/src/shared/index.js`, and check it with `node web/src/shared/validate.mjs <id>`.
- **Artefactory is the source of shortcuts.** Each plant has 16–18 artefacts: 9 shortcut dashboards (KPIs, overview, maintenance, cost, quality, energy, asset twin, real-time monitor, setpoint advisor), custom boards, a sheet, a presentation, 2 documents and 3 forms. Reports are documents, not a separate type.
- **Database**: the server keeps artefacts, versions, form submissions and setpoint decisions in `DATA_DIR/plant-app.json` (`/data` in Docker, a volume, so accounts and edits stay when the container is rebuilt). REST: `/api/artefacts`, `/api/artefacts/<id>/versions|submissions|archive`, `/api/setpoints`, `/api/sources`.
- **MCP tools** for agents: `list_artefacts`, `get_artefact`, `create_artefact`, `update_artefact`, `submit_form`, `list_form_submissions`, `get_setpoints`, `get_data_sources`.
- **Copilot creates artefacts**: the in-app engine and the Bruce Plant Copilots (they emit an `artefact` JSON block the server saves).
- **Live values**: the UI draws new live values and reloads the database every 10 seconds.
- **Ontology data sources**: Context › Data sources shows the lineage and, for every tag, its source system, protocol address, historian and UNS path, plus ERP, CMMS and MES records.
- **Themes**: Faclon light, Faclon dark, Midnight, Graphite, Ocean and Sand (user menu).

## Run the app

```bash
cd web && npm install && npm run dev
```

Build options:

```bash
cd web && npm run build
```

```bash
cd web && npm run build:single
```

`build` writes a static site to `web/dist/`. `build:single` writes one file, `web/dist-single/index.html`, that opens offline from disk or a phone.

Sign in with the master id (`ADMIN_USER`, default **faclon**; start password from `ADMIN_PASSWORD`). The server checks each sign-in. The master id is the admin. Its Master user is a console with three pages: **Presenter guide** (opens first), **Admin** (make ids for other people, give each id its demos, set a new password, switch an id off or on, read the access log) and **Connect with Claude** (MCP steps and prompts). Ids are not deleted from the app, and the master password is set only in the environment. The demos open from the demo users. A demo id never gets the Master user or the Admin page. Ids, sessions and the log are kept in the app database on the data disk. The data APIs under `/api/` are not yet tied to the sign-in.

## Users and demos

- **Master** sees every demo and switches the database from the top bar. Master can add sub users in Settings › Users.
- **Sub users** (Auto components, Cement, Steel) each see only their own demo database.
- Switch users from the user menu at the top of the sidebar. A demo id sees only the users of its demos.
- The **Artefactory** is common to all users. Each artefact is tied to the demo whose data it shows.

To add an industry, copy a file in `web/src/shared/demos/`, change the plant, assets, tags, KPIs, events and agents, and list it in `web/src/shared/index.js`. It gets its own database, UNS, agents, dashboards and MCP access.

## Sidebar

| Item | What it does |
|---|---|
| Copilot | Chat with the Bruce agents. History on the left. Each answer shows the agent, the tool calls and the data it used |
| Messages | Approvals, alerts, insights and reports from agents. Approve or reject in place. Reports open inline |
| Shortcuts | Pinned dashboards: Plant KPIs, Overview, Maintenance, Cost conversion, Quality, Energy, and custom dashboards from the Artefactory. Use ＋ to change them |
| Artefactory | Dashboards, reports, workbooks, decks and documents. Mine / shared, search, versions with restore, real `.xlsx` and HTML downloads |
| Autopilot | Report schedules (run now, on/off), workflows and run history |
| Context | UNS ontology, skills, docs, connectors and policies, as configured for the demo's agents. Read only |
| Settings | Users, agent configurations, data and demo clock, usage, notifications, logs |

Other things built in: search and command palette (⌘K or Ctrl+K), date range on every dashboard (24 h to 6 months or custom), "Ask" opens the Copilot in place on any page or card, CSV export on every card, headline chart titles, deep links, and an audit log of every action.

## Demo clock

Settings › Data › Demo clock. **Live** ends the 6-month history at the current hour. **Fixed date** ends it at a date you choose. The data does not change, only the timestamps. The MCP server does the same with `PLANTDB_ANCHOR`.

## plantdb MCP server

```bash
cd mcp && npm install
```

```bash
cd mcp && npm start
```

```bash
cd mcp && npm run start:http
```

`npm start` uses stdio. `npm run start:http` serves `http://localhost:8787/mcp`. `npm test` runs a smoke test.

Tools: `list_demos`, `uns_browse`, `uns_search`, `get_tag_history`, `get_kpis`, `get_kpi_trend`, `get_asset_health`, `diagnose_asset`, `get_production`, `get_oee_losses`, `get_energy`, `get_quality`, `list_messages`, `search_docs`, `list_agents`, `get_policy`. Every data tool takes a `demo` argument.

**The app is live at https://plant-copilot.us.iosense.io/** (served by the same service). **MCP:** `https://plant-copilot.us.iosense.io/mcp` (Streamable HTTP, stateless, no key; health at `/`). Hosted on Faclon Forge, project `pwc-plantdb-mcp`, deployment `dep-pwc-plantdb-mcp-4gb-81b337` (a t3a.medium, 4 GB, since 12 Dec 2026), built from `main` with `mcp/Dockerfile`. After changing the server, redeploy with Forge `fg_deploy_revision` (deployment `dep-pwc-plantdb-mcp-4gb-81b337`). The live service sets `PLANTDB_DEMOS` to an explicit list: when you add a demo, add its id there too (Forge `fg_scale_deployment`, `env.PLANTDB_DEMOS`) or the server hides it. The contract is in `mcp/forge-contract.json`.

```json
{ "mcpServers": { "plantdb": { "type": "http", "url": "https://plant-copilot.us.iosense.io/mcp" } } }
```

Environment: `PLANTDB_DEMOS=auto,cement` limits which databases a connector can read. `PLANTDB_ANCHOR` fixes the demo clock. `PLANTDB_TOKEN` requires a bearer token in HTTP mode.

Example client configuration:

```json
{ "mcpServers": { "plantdb": { "command": "node", "args": ["mcp/server.mjs"], "env": { "PLANTDB_DEMOS": "auto" } } } }
```

## Live in Faclon (UNS and Bruce)

These were created through the Bruce gateway MCP. Every demo has a UNS workspace and a Plant Copilot agent. IDs are in `web/src/shared/deployed.js`; the app shows them in Settings › Agents and Context › UNS ontology.

| Demo | UNS workspace | Nodes / lineage edges | Bruce agents |
|---|---|---|---|
| Auto components | [ws_ZsvYBbez4H](https://uns.us.iosense.io/uns/ws_ZsvYBbez4H) | 98 / 61 | Plant Copilot + 6 specialists |
| Cement | [ws_MKjfM9LH3n](https://uns.us.iosense.io/uns/ws_MKjfM9LH3n) | 73 / 40 | Plant Copilot + 6 specialists |
| Steel | [ws_TGBJVxMdCC](https://uns.us.iosense.io/uns/ws_TGBJVxMdCC) | 80 / 49 | Plant Copilot + 6 specialists |
| Pharma API | [ws_jFlvZaI-EE](https://uns.us.iosense.io/uns/ws_jFlvZaI-EE) | 40 / 51 | Plant Copilot |
| Pharma formulation | [ws_fi6O5L0TkF](https://uns.us.iosense.io/uns/ws_fi6O5L0TkF) | 41 / 50 | Plant Copilot |
| Solar portfolio | [ws_-EvBjF_s0W](https://uns.us.iosense.io/uns/ws_-EvBjF_s0W) | 51 / 32 | Plant Copilot |
| Wind portfolio | [ws_1dFTBtqhgg](https://uns.us.iosense.io/uns/ws_1dFTBtqhgg) | 51 / 37 | Plant Copilot |
| Pipes | [ws_HYMCw1nnKo](https://uns.us.iosense.io/uns/ws_HYMCw1nnKo) | 1240 / 160 | Plant Copilot |
| LGB · power, utilities and vision | [ws_CsT97v46k0](https://uns.us.iosense.io/uns/ws_CsT97v46k0) | 46 / 36 | Plant Copilot |
| Tyres · process, energy and quality | [ws_685rLyXStF](https://uns.us.iosense.io/uns/ws_685rLyXStF) | 46 / 47 | Plant Copilot |
| Energy & utilities | [ws_qFAh35wBgB](https://uns.us.iosense.io/uns/ws_qFAh35wBgB) | 292 / 75 | Plant Copilot + 6 specialists |
| Power plant | [ws_ZTPoBw-GdR](https://uns.us.iosense.io/uns/ws_ZTPoBw-GdR) | 72 / 96 | Plant Copilot |
| Specialty chemicals | [ws_n6P46JMbAu](https://uns.us.iosense.io/uns/ws_n6P46JMbAu) | 31 / 43 | Plant Copilot |
| Vision safety | [ws_BTm3cLNHhE](https://uns.us.iosense.io/uns/ws_BTm3cLNHhE) | 33 / 43 | Plant Copilot |
| Sheet surface vision | [ws_sBELOxPM4v](https://uns.us.iosense.io/uns/ws_sBELOxPM4v) | 48 / 53 | Plant Copilot |
| Conveyor health | [ws_QFY2mYj8Xl](https://uns.us.iosense.io/uns/ws_QFY2mYj8Xl) | 46 / 45 | Plant Copilot |
| Digital logbook | [ws_36eNDvoQhN](https://uns.us.iosense.io/uns/ws_36eNDvoQhN) | 45 / 47 | Plant Copilot |
| Textiles · yarn | [ws_89I0k4ocrN](https://uns.us.iosense.io/uns/ws_89I0k4ocrN) | 328 / 117 | Plant Copilot |
| Conductors and cables | [ws_40MUKZkPo2](https://uns.us.iosense.io/uns/ws_40MUKZkPo2) | 61 / 83 | Plant Copilot |
| FMCG · Biscuits | [ws_HwqzW63Y8I](https://uns.us.iosense.io/uns/ws_HwqzW63Y8I) | 48 / 58 | Plant Copilot |
| Plant Maintenance · Smart CMMS | [ws_0ujXMGzdP8](https://uns.us.iosense.io/uns/ws_0ujXMGzdP8) | 46 / 56 | Plant Copilot |
| Smart OEE · multi-line factory | [ws_7HkHFSc60k](https://uns.us.iosense.io/uns/ws_7HkHFSc60k) | 43 / 50 | Plant Copilot |
| Smart Copper · smelter and refinery | [ws_bni6s5jtGe](https://uns.us.iosense.io/uns/ws_bni6s5jtGe) | 41 / 53 | Plant Copilot |
| Smart Aluminium · potline and anode current | [ws_LFvrCuWngf](https://uns.us.iosense.io/uns/ws_LFvrCuWngf) | 32 / 48 | Plant Copilot |
| Smart Refinery · crude to products | [ws_ymTdmBpqmJ](https://uns.us.iosense.io/uns/ws_ymTdmBpqmJ) | 25 / 30 | Plant Copilot |
| Smart Car Plant · press to end of line | [ws_LRaFF_-RTk](https://uns.us.iosense.io/uns/ws_LRaFF_-RTk) | 27 / 29 | Plant Copilot |
| Smart Pulp & Fibre · dissolving pulp to viscose fibre | [ws_cToiG6MMoR](https://uns.us.iosense.io/uns/ws_cToiG6MMoR) | 22 / 27 | Plant Copilot |
| Smart Pulp & Paper · integrated kraft mill and paper machine | [ws_4lEDauCJ2u](https://uns.us.iosense.io/uns/ws_4lEDauCJ2u) | 23 / 30 | Plant Copilot |
| Smart Fertilizers · ammonia, urea, NPK and bagging | [ws_4UaZeDPL6i](https://uns.us.iosense.io/uns/ws_4UaZeDPL6i) | 28 / 31 | Plant Copilot |
| Smart Reliability · predictive maintenance | [ws_AJXB6Gn71P](https://uns.us.iosense.io/uns/ws_AJXB6Gn71P) | 71 / 71 | Plant Copilot |
| FMCG · Potato chips | [ws_ikiYk5zP3q](https://uns.us.iosense.io/uns/ws_ikiYk5zP3q) | 43 / 59 | Plant Copilot |
| Smart Airport · terminal O&M and control | [ws_-vZ0JmFc16](https://uns.us.iosense.io/uns/ws_-vZ0JmFc16) | 84 / 92 | Plant Copilot |

- UNS: Enterprise › Site › Area › Line › Machine (› Variable in the older workspaces). In the newer workspaces machines carry `assetId`, `class`, `criticality` and `source`, and the tags stay in the app and the Plant Data connector. Lineage comes from the demo's ontology (`web/src/shared/ontology/<demo>.js`): `rel_feeds`, `rel_supplies`, `rel_flows`, `rel_drives`, `rel_backs_up`, `rel_compensates`, `rel_inspects`, `rel_tests` and `rel_causes`.
- Bruce agents are named `Faclon <Demo> · <Agent>` (older specialist agents may still carry the PwC prefix), use model `sarvam-105b` and two connectors: **UNS Graph** (plant model) and **Plant Data** (the hosted plantdb MCP server, for KPIs, trends, health, energy, quality and documents). They are private to the owner. Share them in Bruce before the demo if others will chat.
- Skills: 13 task skills (`pwc-<demo>-<skill>`) and 3 knowledge skills (`pwc-<demo>-plant-knowledge`) with the plant brief, documents and policies as reference files.
- Smart Context was not used: the Bruce account has no embedding model connected yet.

## Bruce agents and UNS (export)

```bash
node bruce/export.mjs
```

This writes, for every demo, `bruce/agents/<demo>.json` (agent definitions: model, skills, tools, triggers, autonomy, policies, data scope, and the live Plant Copilot and UNS workspace ids), `bruce/uns/<demo>.json` (ISA-95 namespace: enterprise / site / area / work center / work unit / tag) and `bruce/ontology/<demo>.json` (the lineage loaded into the UNS workspace).

To create the agents in your Bruce instance through the Bruce MCP gateway:

```bash
cd bruce && npm install && BRUCE_GATEWAY_URL=https://<your-bruce>/mcp BRUCE_TOKEN=<token> node push-to-bruce.mjs auto
```

The script lists the gateway's tools and calls the one that creates agents. Set `BRUCE_AGENT_TOOL` if its name is different. Use `--dry-run` to see what would be sent.

## Live agents in the app

The Copilot talks to real Bruce agents through Bruce's **agent API** (Integrations › REST API). Each of the 32 demos has a **Plant Copilot** agent on Bruce, named `Faclon <Demo> · Plant Copilot` (ids in `mcp/bruce.mjs` and `web/src/shared/deployed.js`). It has the plant knowledge skill and the Plant Data, UNS Graph and Bruce connectors, and can delegate to the six specialist agents when its Team is set in Bruce.

The app never holds a key. It calls `POST https://plant-copilot.us.iosense.io/api/chat`; the server (`mcp/bruce.mjs`) relays to `POST https://bruce.us.iosense.io/backend/api/agents/v1/agents/{id}/chat` with the agent's API key and streams the answer back (session, tool calls, text). Follow-up questions continue the same Bruce conversation. The app draws charts and tables from the real Plant Data tool results and offers actions (raise work order, open a dashboard).

- Every demo has a Plant Copilot on Bruce (ids in `mcp/bruce.mjs`). A demo goes live when its agent API key is set on the server as `BRUCE_KEY_<DEMO>` (Forge secret; dashes become underscores, e.g. `BRUCE_KEY_PULP_PAPER`). `GET /api/status` lists the demos that are live.
- Fallback runtime: with `ANTHROPIC_API_KEY` instead, `mcp/agent.mjs` runs the agents on Claude directly (`LLM_MODEL`, `LLM_EFFORT`).
- Limits: `CHAT_LIMIT` requests per IP per 10 minutes (default 30); optional `DEMO_KEY` requires the header `X-Demo-Key`.
- If live is off or unreachable, the Copilot falls back to the in-app engine. Settings › Agents › Live agents shows the status and turns it on or off.
- Requests to create reports, decks or dashboards stay on the in-app engine, because it writes them to the Artefactory.
- For local development, set `localStorage["pwc-cpi.liveBase"] = "http://localhost:8787"` in the browser.

### Loading in stages

The first file holds only the sign-in (`web/src/main.jsx`, about 195 KB of JS). The app downloads while the user types.
Board drawings load per file: `web/src/mimics/registry.js` maps each board to its file. After adding or renaming a board, run
`node web/scripts/mimic-index.mjs` (`--check` tells if it is out of date). The current demo's boards load first, the rest in
batches of three when the browser is idle. Pages other than Copilot and Artefactory, the help panel and the Excel library load on demand.
The master id can download and restore a backup of the app database on the Admin page (`/api/admin/export`, `/api/admin/import`).
