/* Seeded form history per demo: FORM_SEED[demoId](formId, db) → rows shaped like server submissions { id, ref, by, at, values }.
   The form view shows these after the rows stored on the server. */
import { seedSubmissions } from './analytics/logbook.js';

export const FORM_SEED = { logbook: seedSubmissions };
