/* Reference data for demos added after the dashboards were built. Each demo keeps its own values in analytics/<id>.js;
   this file maps them for the boards: cq (cost and quality board config), loss (loss units and ₹ per unit), econ (₹ per unit of output). */
import { CQ as sheetCQ } from './sheet-vision.js';
import { CONVEYOR_CQ, CONVEYOR_LOSS_META, CONVEYOR_ECON } from './conveyor.js';
import { CHEM_CQ, CHEM_LOSS_META, CHEM_ECON } from './chemicals.js';
import { LOGBOOK_CQ, LOGBOOK_LOSS_META, LOGBOOK_ECON } from './logbook.js';
import { TEXTILES_CQ, TEXTILES_LOSS_META, TEXTILES_ECON } from './textiles.js';
import { CABLES_CQ, CABLES_LOSS_META, CABLES_ECON } from './cables.js';
import { BISCUITS_CQ, BISCUITS_LOSS_META, BISCUITS_ECON } from './biscuits.js';
import { CMMS_CQ, CMMS_LOSS_META, CMMS_ECON } from './cmms.js';
import { OEE_CQ, OEE_LOSS_META, OEE_ECON } from './oee.js';
import { COPPER_CQ, COPPER_LOSS_META, COPPER_ECON } from './copper.js';
import { ALU_CQ, ALU_LOSS_META, ALU_ECON } from './aluminium.js';
import { REF_CQ, REF_LOSS_META, REF_ECON } from './refinery.js';
import { AUTOM_CQ, AUTOM_LOSS_META, AUTOM_ECON } from './automobile.js';
import { PFIB_CQ, PFIB_LOSS_META, PFIB_ECON } from './pulp-fibre.js';
import { PPAP_CQ, PPAP_LOSS_META, PPAP_ECON } from './pulp-paper.js';
import { FERT_CQ, FERT_LOSS_META, FERT_ECON } from './fertilizers.js';
import { PDM_CQ, PDM_LOSS_META, PDM_ECON } from './pdm.js';
import { CHIPS_CQ, CHIPS_LOSS_META, CHIPS_ECON } from './chips.js';
import { AIRPORT_CQ, AIRPORT_LOSS_META, AIRPORT_ECON } from './airport.js';
import { BATTERY_CQ, BATTERY_LOSS_META, BATTERY_ECON } from './battery.js';
import { BOTTLING_CQ, BOTTLING_LOSS_META, BOTTLING_ECON } from './bottling.js';
import { GLASS_CQ, GLASS_LOSS_META, GLASS_ECON } from './glass.js';
import { CARBON_CQ, CARBON_LOSS_META, CARBON_ECON } from './carbon.js';
import { SODAASH_CQ, SODAASH_LOSS_META, SODAASH_ECON } from './sodaash.js';
import { SUGAR_CQ, SUGAR_LOSS_META, SUGAR_ECON } from './sugar.js';
import { DAIRY_CQ, DAIRY_LOSS_META, DAIRY_ECON } from './dairy.js';
import { COALMINE_CQ, COALMINE_LOSS_META, COALMINE_ECON } from './coalmine.js';
import { WATER_CQ, WATER_LOSS_META, WATER_ECON } from './water.js';
import { BESS_CQ, BESS_LOSS_META, BESS_ECON } from './bess.js';
import { DC_CQ, DC_LOSS_META, DC_ECON } from './datacenter.js';
import { NEWSAFETY_CQ, NEWSAFETY_LOSS_META, NEWSAFETY_ECON } from './newsafety.js';
import { NEWCONVEYOR_CQ, NEWCONVEYOR_LOSS_META, NEWCONVEYOR_ECON } from './newconveyor.js';

export const EXTRA = {
  logbook: { cq: LOGBOOK_CQ, loss: LOGBOOK_LOSS_META, econ: LOGBOOK_ECON },
  chemicals: { cq: CHEM_CQ, loss: CHEM_LOSS_META, econ: CHEM_ECON },
  'sheet-vision': { cq: sheetCQ },
  conveyor: { cq: CONVEYOR_CQ, loss: CONVEYOR_LOSS_META, econ: CONVEYOR_ECON },
  textiles: { cq: TEXTILES_CQ, loss: TEXTILES_LOSS_META, econ: TEXTILES_ECON },
  cables: { cq: CABLES_CQ, loss: CABLES_LOSS_META, econ: CABLES_ECON },
  biscuits: { cq: BISCUITS_CQ, loss: BISCUITS_LOSS_META, econ: BISCUITS_ECON },
  cmms: { cq: CMMS_CQ, loss: CMMS_LOSS_META, econ: CMMS_ECON },
  oee: { cq: OEE_CQ, loss: OEE_LOSS_META, econ: OEE_ECON },
  copper: { cq: COPPER_CQ, loss: COPPER_LOSS_META, econ: COPPER_ECON },
  aluminium: { cq: ALU_CQ, loss: ALU_LOSS_META, econ: ALU_ECON },
  refinery: { cq: REF_CQ, loss: REF_LOSS_META, econ: REF_ECON },
  automobile: { cq: AUTOM_CQ, loss: AUTOM_LOSS_META, econ: AUTOM_ECON },
  'pulp-fibre': { cq: PFIB_CQ, loss: PFIB_LOSS_META, econ: PFIB_ECON },
  'pulp-paper': { cq: PPAP_CQ, loss: PPAP_LOSS_META, econ: PPAP_ECON },
  fertilizers: { cq: FERT_CQ, loss: FERT_LOSS_META, econ: FERT_ECON },
  pdm: { cq: PDM_CQ, loss: PDM_LOSS_META, econ: PDM_ECON },
  chips: { cq: CHIPS_CQ, loss: CHIPS_LOSS_META, econ: CHIPS_ECON },
  airport: { cq: AIRPORT_CQ, loss: AIRPORT_LOSS_META, econ: AIRPORT_ECON },
  battery: { cq: BATTERY_CQ, loss: BATTERY_LOSS_META, econ: BATTERY_ECON },
  bottling: { cq: BOTTLING_CQ, loss: BOTTLING_LOSS_META, econ: BOTTLING_ECON },
  glass: { cq: GLASS_CQ, loss: GLASS_LOSS_META, econ: GLASS_ECON },
  carbon: { cq: CARBON_CQ, loss: CARBON_LOSS_META, econ: CARBON_ECON },
  sodaash: { cq: SODAASH_CQ, loss: SODAASH_LOSS_META, econ: SODAASH_ECON },
  sugar: { cq: SUGAR_CQ, loss: SUGAR_LOSS_META, econ: SUGAR_ECON },
  dairy: { cq: DAIRY_CQ, loss: DAIRY_LOSS_META, econ: DAIRY_ECON },
  coalmine: { cq: COALMINE_CQ, loss: COALMINE_LOSS_META, econ: COALMINE_ECON },
  water: { cq: WATER_CQ, loss: WATER_LOSS_META, econ: WATER_ECON },
  bess: { cq: BESS_CQ, loss: BESS_LOSS_META, econ: BESS_ECON },
  datacenter: { cq: DC_CQ, loss: DC_LOSS_META, econ: DC_ECON },
  newsafety: { cq: NEWSAFETY_CQ, loss: NEWSAFETY_LOSS_META, econ: NEWSAFETY_ECON },
  newconveyor: { cq: NEWCONVEYOR_CQ, loss: NEWCONVEYOR_LOSS_META, econ: NEWCONVEYOR_ECON },
};
