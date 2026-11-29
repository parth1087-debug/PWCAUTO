/* Reference data for demos added after the dashboards were built. Each demo keeps its own values in analytics/<id>.js;
   this file maps them for the boards: cq (cost and quality board config), loss (loss units and ₹ per unit), econ (₹ per unit of output). */
import { CQ as sheetCQ } from './sheet-vision.js';
import { CONVEYOR_CQ, CONVEYOR_LOSS_META, CONVEYOR_ECON } from './conveyor.js';

export const EXTRA = {
  'sheet-vision': { cq: sheetCQ },
  conveyor: { cq: CONVEYOR_CQ, loss: CONVEYOR_LOSS_META, econ: CONVEYOR_ECON },
};
