/* App configuration. Change the login here. This is a demo gate only: it runs in the browser and is not real security. */
export const LOGIN = { username: 'faclon', password: 'Demo@2026' };

/** One master user with access to every demo. Each sub user sees one industry demo and its own database. */
export const DEFAULT_USERS = [
  { id: 'master', name: 'Master', role: 'Global admin', demos: ['*'], color: '#192839', master: true },
  { id: 'auto', name: 'Auto components', role: 'Demo · Northstar Drive Components', demos: ['auto'], color: '#2F55D4' },
  { id: 'cement', name: 'Cement', role: 'Demo · Aravali Cement', demos: ['cement'], color: '#8a5a00' },
  { id: 'steel', name: 'Steel', role: 'Demo · Konark Steel', demos: ['steel'], color: '#2459a6' },
  { id: 'pharma-api', name: 'Pharma API', role: 'Demo · Vardhan Life Sciences', demos: ['pharma-api'], color: '#7a3db8' },
  { id: 'pharma-formulation', name: 'Pharma formulation', role: 'Demo · Aarogya Pharmaceuticals', demos: ['pharma-formulation'], color: '#0e8a7d' },
  { id: 'solar', name: 'Solar', role: 'Demo · Suryodaya Renewables', demos: ['solar'], color: '#c98a00' },
  { id: 'wind', name: 'Wind', role: 'Demo · Pavan Wind Energy', demos: ['wind'], color: '#2f7fb8' },
  { id: 'pipes', name: 'Pipes', role: 'Demo · Prince Pipes and Fittings', demos: ['pipes'], color: '#1f8a5b' },
  { id: 'ems', name: 'Energy & utilities', role: 'Demo · Meridian Industrial Park', demos: ['ems'], color: '#6b4fd8' },
  { id: 'power', name: 'Power plant', role: 'Demo · Vindhya Power & Metals', demos: ['power'], color: '#b4541f' },
  { id: 'chemicals', name: 'Specialty chemicals', role: 'Demo · Tapti Crop Chemicals', demos: ['chemicals'], color: '#5f7a1c' },
  { id: 'safety', name: 'Vision safety', role: 'Demo · Trinetra Metalforms', demos: ['safety'], color: '#b3261e' },
  { id: 'sheet-vision', name: 'Sheet surface vision', role: 'Demo · Narmada Flat Products', demos: ['sheet-vision'], color: '#5a6b7d' },
  { id: 'conveyor', name: 'Conveyor health', role: 'Demo · Utkal Ispat', demos: ['conveyor'], color: '#4a6a82' },
  { id: 'logbook', name: 'Digital logbook', role: 'Demo · Kaveri Forge & Engineering', demos: ['logbook'], color: '#3d6b5c' },
  { id: 'textiles', name: 'Textiles · yarn', role: 'Demo · Sanathan Textiles', demos: ['textiles'], color: '#7b4a8c' },
  { id: 'cables', name: 'Conductors and cables', role: 'Demo · Satmala Conductors & Cables', demos: ['cables'], color: '#a8562a' },
  { id: 'biscuits', name: 'FMCG · Biscuits', role: 'Demo · Kesar Valley Foods', demos: ['biscuits'], color: '#c0782a' },
  { id: 'cmms', name: 'Smart CMMS · plant maintenance', role: 'Demo · Aravali Polymers & Engineering', demos: ['cmms'], color: '#2f7a6d' },
  { id: 'oee', name: 'Smart OEE · multi-line factory', role: 'Demo · Vardhan Industries, Chakan', demos: ['oee'], color: '#3a6ea5' },
  { id: 'copper', name: 'Smart Copper · smelter and refinery', role: 'Demo · Tamravati Copper, Kakinada', demos: ['copper'], color: '#b5652d' },
  { id: 'aluminium', name: 'Smart Aluminium · potline and anode current', role: 'Demo · Vindhya Aluminium, Bargarh', demos: ['aluminium'], color: '#6b7f99' },
  { id: 'refinery', name: 'Smart Refinery · crude to products', role: 'Demo · Sagartat Refining, Dahej', demos: ['refinery'], color: '#7a5c3e' },
  { id: 'automobile', name: 'Smart Car Plant · press to end of line', role: 'Demo · Pratham Motors, Dholera', demos: ['automobile'], color: '#2f6f9f' },
  { id: 'pulp-fibre', name: 'Smart Pulp & Fibre · dissolving pulp to viscose fibre', role: 'Demo · Tapti Cellulose, Ukai', demos: ['pulp-fibre'], color: '#5f7d4e' },
  { id: 'pulp-paper', name: 'Smart Pulp & Paper · integrated kraft mill and paper machine', role: 'Demo · Vanasree Paper & Board, Hosapete', demos: ['pulp-paper'], color: '#3f6f8a' },
  { id: 'fertilizers', name: 'Smart Fertilizers · ammonia, urea, NPK and bagging', role: 'Demo · Dhanvarsha Fertilisers, Haldia', demos: ['fertilizers'], color: '#7a8f2e' },
];
