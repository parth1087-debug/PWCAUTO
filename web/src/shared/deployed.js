/** What is live in Faclon: the UNS workspace and the Bruce agents and skills created for each demo. */
export const UNS_BASE = 'https://uns.us.iosense.io/uns/';

/** The plantdb MCP server, hosted on Faclon Forge (project pwc-plantdb-mcp). Redeploy deployment dep-pwc-plantdb-mcp-4gb-81b337 after server changes. */
export const PLANTDB_URL = 'https://plant-copilot.us.iosense.io/mcp';

export const DEPLOYED = {
  auto: {
    uns: { workspace: 'ws_ZsvYBbez4H', name: 'Faclon demo · Auto components', nodes: 98, edges: 61 },
    copilot: '6b093960bee99942f628db17', // Plant Copilot: the agent the app's Copilot talks to through the Bruce agent API
    agents: {
      'auto.asset-health': '6b09249bbee99942f628d582', 'auto.maintenance-planner': '6b0924c7bee99942f628d587',
      'auto.cost-conversion': '6b0924c8bee99942f628d58b', 'auto.quality': '6b0924c8bee99942f628d58f',
      'auto.energy': '6b0924c9bee99942f628d593', 'auto.shift-report': '6b0924cabee99942f628d597',
    },
  },
  cement: {
    uns: { workspace: 'ws_MKjfM9LH3n', name: 'Faclon demo · Cement', nodes: 73, edges: 40 },
    copilot: '6b093961bee99942f628db1b', // Plant Copilot: the agent the app's Copilot talks to through the Bruce agent API
    agents: {
      'cement.process': '6b0924cbbee99942f628d59b', 'cement.asset-health': '6b0924ccbee99942f628d59f',
      'cement.maintenance-planner': '6b0924ccbee99942f628d5a4', 'cement.quality': '6b0924fcbee99942f628d5bf',
      'cement.energy': '6b0924fdbee99942f628d5c3', 'cement.shift-report': '6b0924febee99942f628d5c7',
    },
  },
  ems: {
    uns: { workspace: 'ws_qFAh35wBgB', name: 'Faclon demo · Energy & utilities', nodes: 292, edges: 75 },
    copilot: '6b099042bee99942f628ddd9', // Plant Copilot on Claude; needs the Forge secret BRUCE_KEY_EMS to go live
    agents: {
      'ems.energy-optimizer': '6b099076bee99942f628ddde', 'ems.power-quality': '6b099076bee99942f628dde2',
      'ems.utility-health': '6b099076bee99942f628dde6', 'ems.demand-tariff': '6b099077bee99942f628ddea',
      'ems.thermal': '6b099077bee99942f628ddee', 'ems.daily-report': '6b099077bee99942f628ddf2',
    },
  },
  steel: {
    uns: { workspace: 'ws_TGBJVxMdCC', name: 'Faclon demo · Steel', nodes: 80, edges: 49 },
    copilot: '6b093961bee99942f628db1f', // Plant Copilot: the agent the app's Copilot talks to through the Bruce agent API
    agents: {
      'steel.asset-health': '6b0924febee99942f628d5cb', 'steel.maintenance-planner': '6b0924ffbee99942f628d5cf',
      'steel.yield': '6b092500bee99942f628d5d3', 'steel.quality': '6b092501bee99942f628d5d7',
      'steel.energy': '6b092502bee99942f628d5db', 'steel.shift-report': '6b092503bee99942f628d5df',
    },
  },
  textiles: {
    uns: { workspace: 'ws_89I0k4ocrN', name: 'Faclon demo · Sanathan Textiles', nodes: 328, edges: 117 },
    copilot: '6b10ffdfbd3cbb3e0c8f98fa', // Plant Copilot on Bruce
    agents: {},
  },
  pipes: {
    uns: { workspace: 'ws_HYMCw1nnKo', name: 'Faclon demo · Prince Pipes', nodes: 1240, edges: 160 },
    copilot: '6b0d73e8bee99942f628dfcc', // Plant Copilot on Bruce
    agents: {},
  },
  'pharma-api': {
    uns: { workspace: 'ws_jFlvZaI-EE', name: 'Faclon demo · Pharma API', nodes: 40, edges: 51 },
    copilot: '6b0d7969bee99942f628dfe8', // Plant Copilot on Bruce
    agents: {},
  },
  'pharma-formulation': {
    uns: { workspace: 'ws_fi6O5L0TkF', name: 'Faclon demo · Pharma formulation', nodes: 41, edges: 50 },
    copilot: '6b0d796abee99942f628dfec', // Plant Copilot on Bruce
    agents: {},
  },
  solar: {
    uns: { workspace: 'ws_-EvBjF_s0W', name: 'Faclon demo · Solar portfolio', nodes: 51, edges: 32 },
    copilot: '6b0d73e6bee99942f628dfbc', // Plant Copilot on Bruce
    agents: {},
  },
  wind: {
    uns: { workspace: 'ws_1dFTBtqhgg', name: 'Faclon demo · Wind portfolio', nodes: 51, edges: 37 },
    copilot: '6b0d73e7bee99942f628dfc0', // Plant Copilot on Bruce
    agents: {},
  },
  lgb: {
    uns: { workspace: 'ws_CsT97v46k0', name: 'Faclon demo · LGB · power, utilities and vision', nodes: 46, edges: 36 },
    copilot: '6b1a9b3824238907674115a4', // Plant Copilot on Bruce
    agents: {},
  },
  tyre: {
    uns: { workspace: 'ws_685rLyXStF', name: 'Faclon demo · Tyres · process, energy and quality', nodes: 46, edges: 47 },
    copilot: '6b1a9b3924238907674115a8', // Plant Copilot on Bruce
    agents: {},
  },
  power: {
    uns: { workspace: 'ws_ZTPoBw-GdR', name: 'Faclon demo · Power plant', nodes: 72, edges: 96 },
    copilot: '6b0d73e7bee99942f628dfc8', // Plant Copilot on Bruce
    agents: {},
  },
  chemicals: {
    uns: { workspace: 'ws_n6P46JMbAu', name: 'Faclon demo · Specialty chemicals', nodes: 31, edges: 43 },
    copilot: '6b0d73e7bee99942f628dfc4', // Plant Copilot on Bruce
    agents: {},
  },
  safety: {
    uns: { workspace: 'ws_BTm3cLNHhE', name: 'Faclon demo · Vision safety', nodes: 33, edges: 43 },
    copilot: '6b0d7968bee99942f628dfdc', // Plant Copilot on Bruce
    agents: {},
  },
  'sheet-vision': {
    uns: { workspace: 'ws_sBELOxPM4v', name: 'Faclon demo · Sheet surface vision', nodes: 48, edges: 53 },
    copilot: '6b0d7969bee99942f628dfe0', // Plant Copilot on Bruce
    agents: {},
  },
  conveyor: {
    uns: { workspace: 'ws_QFY2mYj8Xl', name: 'Faclon demo · Conveyor health', nodes: 46, edges: 45 },
    copilot: '6b0d7969bee99942f628dfe4', // Plant Copilot on Bruce
    agents: {},
  },
  logbook: {
    uns: { workspace: 'ws_36eNDvoQhN', name: 'Faclon demo · Digital logbook', nodes: 45, edges: 47 },
    copilot: '6b16bbd788c0b2586e381617', // Plant Copilot on Bruce
    agents: {},
  },
  cables: {
    uns: { workspace: 'ws_40MUKZkPo2', name: 'Faclon demo · Conductors and cables', nodes: 61, edges: 83 },
    copilot: '6b110d96bd3cbb3e0c8f9902', // Plant Copilot on Bruce
    agents: {},
  },
  biscuits: {
    uns: { workspace: 'ws_HwqzW63Y8I', name: 'Faclon demo · FMCG · Biscuits', nodes: 48, edges: 58 },
    copilot: '6b16bba688c0b2586e381603', // Plant Copilot on Bruce
    agents: {},
  },
  cmms: {
    uns: { workspace: 'ws_0ujXMGzdP8', name: 'Faclon demo · Plant Maintenance · Smart CMMS', nodes: 46, edges: 56 },
    copilot: '6b16bba688c0b2586e38160b', // Plant Copilot on Bruce
    agents: {},
  },
  oee: {
    uns: { workspace: 'ws_7HkHFSc60k', name: 'Faclon demo · Smart OEE · multi-line factory', nodes: 43, edges: 50 },
    copilot: '6b16bbd888c0b2586e38161b', // Plant Copilot on Bruce
    agents: {},
  },
  copper: {
    uns: { workspace: 'ws_bni6s5jtGe', name: 'Faclon demo · Smart Copper · smelter and refinery', nodes: 41, edges: 53 },
    copilot: '6b16bba788c0b2586e38160f', // Plant Copilot on Bruce
    agents: {},
  },
  aluminium: {
    uns: { workspace: 'ws_LFvrCuWngf', name: 'Faclon demo · Smart Aluminium · potline and anode current', nodes: 32, edges: 48 },
    copilot: '6b16bba588c0b2586e3815fb', // Plant Copilot on Bruce
    agents: {},
  },
  refinery: {
    uns: { workspace: 'ws_ymTdmBpqmJ', name: 'Faclon demo · Smart Refinery · crude to products', nodes: 25, edges: 30 },
    copilot: '6b16bbd988c0b2586e38162b', // Plant Copilot on Bruce
    agents: {},
  },
  automobile: {
    uns: { workspace: 'ws_LRaFF_-RTk', name: 'Faclon demo · Smart Car Plant · press to end of line', nodes: 27, edges: 29 },
    copilot: '6b16bba588c0b2586e3815ff', // Plant Copilot on Bruce
    agents: {},
  },
  'pulp-fibre': {
    uns: { workspace: 'ws_cToiG6MMoR', name: 'Faclon demo · Smart Pulp & Fibre · dissolving pulp to viscose fibre', nodes: 22, edges: 27 },
    copilot: '6b16bbd988c0b2586e381623', // Plant Copilot on Bruce
    agents: {},
  },
  'pulp-paper': {
    uns: { workspace: 'ws_4lEDauCJ2u', name: 'Faclon demo · Smart Pulp & Paper · integrated kraft mill and paper machine', nodes: 23, edges: 30 },
    copilot: '6b16bbd988c0b2586e381627', // Plant Copilot on Bruce
    agents: {},
  },
  fertilizers: {
    uns: { workspace: 'ws_4UaZeDPL6i', name: 'Faclon demo · Smart Fertilizers · ammonia, urea, NPK and bagging', nodes: 28, edges: 31 },
    copilot: '6b16bba788c0b2586e381613', // Plant Copilot on Bruce
    agents: {},
  },
  pdm: {
    uns: { workspace: 'ws_AJXB6Gn71P', name: 'Faclon demo · Smart Reliability · predictive maintenance', nodes: 71, edges: 71 },
    copilot: '6b16bbd888c0b2586e38161f', // Plant Copilot on Bruce
    agents: {},
  },
  chips: {
    uns: { workspace: 'ws_ikiYk5zP3q', name: 'Faclon demo · FMCG · Potato chips', nodes: 43, edges: 59 },
    copilot: '6b16bba688c0b2586e381607', // Plant Copilot on Bruce
    agents: {},
  },
  airport: {
    uns: { workspace: 'ws_-vZ0JmFc16', name: 'Faclon demo · Smart Airport · terminal O&M and control', nodes: 84, edges: 92 },
    copilot: '6b16bb5988c0b2586e3815f7', // Plant Copilot on Bruce
    agents: {},
  },
};
