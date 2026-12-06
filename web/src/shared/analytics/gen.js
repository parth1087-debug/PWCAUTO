/* Deterministic demo series for the data-driven boards (mimics/gen-board.jsx).
   Every generator takes a seed string so a board looks the same on every load and on the server. */

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Uniform 0…1 from a key. */
export const rnd = key => (hash(String(key)) % 100000) / 100000;
/** Gaussian-ish noise −1…1 from a key (sum of three uniforms). */
export const nz = key => (rnd(key + 'a') + rnd(key + 'b') + rnd(key + 'c') - 1.5) / 1.5;
const r2 = (v, d) => { const f = 10 ** d; return Math.round(v * f) / f; };

const HOUR = 3600e3, DAY = 24 * HOUR;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Value of one key spec at fraction f (0 = first point, 1 = now).
    spec: { base, noise, drift (added linearly by f = 1), step: [atF, delta], ramp: [fromF, delta] (linear from fromF to 1), cycle: amplitude per day, min, max, dec } */
function val(spec, f, i, seed, t) {
  const s = typeof spec === 'number' ? { base: spec, noise: spec * 0.02 } : spec;
  let v = s.base + (s.drift || 0) * f + (s.noise || 0) * nz(`${seed}|${i}`);
  if (s.step && f >= s.step[0]) v += s.step[1];
  if (s.ramp && f >= s.ramp[0]) v += s.ramp[1] * ((f - s.ramp[0]) / (1 - s.ramp[0] || 1));
  if (s.cycle && t) v += s.cycle * Math.sin(((t / HOUR) % 24) / 24 * 2 * Math.PI);
  if (s.min != null) v = Math.max(s.min, v);
  if (s.max != null) v = Math.min(s.max, v);
  return r2(v, s.dec ?? 2);
}

/** Time series ending at now: { n points, every ms, keys: { k: spec } } → [{ t, k… }]. */
export function series(now, { n = 48, every = HOUR, keys, seed = 's' }) {
  const end = Math.floor(now / every) * every;
  return Array.from({ length: n }, (_, i) => {
    const t = end - (n - 1 - i) * every; const f = n > 1 ? i / (n - 1) : 1; const row = { t };
    for (const [k, spec] of Object.entries(keys)) row[k] = val(spec, f, i, `${seed}|${k}`, t);
    return row;
  });
}
export const hours = (now, n, keys, seed) => series(now, { n, every: HOUR, keys, seed });
export const days = (now, n, keys, seed) => series(now, { n, every: DAY, keys, seed });

/** Last 12 months ending this month: [{ name: 'Jan', k… }]. */
export function months(now, keys, seed = 'm', n = 12) {
  const d = new Date(now); const m0 = d.getUTCMonth();
  return Array.from({ length: n }, (_, i) => {
    const f = n > 1 ? i / (n - 1) : 1; const row = { name: MON[(m0 - (n - 1 - i) + 120) % 12] };
    for (const [k, spec] of Object.entries(keys)) row[k] = val(spec, f, i, `${seed}|${k}`);
    return row;
  });
}
/** Last n weeks: [{ name: 'W44', k… }]. */
export function weeks(now, n, keys, seed = 'w') {
  const wk = Math.floor((now - Date.UTC(new Date(now).getUTCFullYear(), 0, 1)) / (7 * DAY)) + 1;
  return Array.from({ length: n }, (_, i) => {
    const f = n > 1 ? i / (n - 1) : 1; const row = { name: `W${((wk - (n - 1 - i) - 1 + 52) % 52) + 1}` };
    for (const [k, spec] of Object.entries(keys)) row[k] = val(spec, f, i, `${seed}|${k}`);
    return row;
  });
}
/** Categories: names and one value each, or names with several keys: cats(['A','B'], [3, 4]) or cats(names, { v: [..], tgt: [..] }). */
export function cats(names, values) {
  if (Array.isArray(values)) return names.map((name, i) => ({ name, v: values[i] }));
  return names.map((name, i) => { const row = { name }; for (const [k, arr] of Object.entries(values)) row[k] = arr[i]; return row; });
}
/** Heat map values: rows × cols with a base, noise and hot cells [[r, c, add]]. */
export function grid(rows, cols, { base = 1, noise = 1, hot = [], seed = 'g', dec = 0 }) {
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    let v = base + noise * nz(`${seed}|${r}|${c}`); for (const [hr, hc, add] of hot) if (hr === r && hc === c) v += add;
    return Math.max(0, r2(v, dec));
  }));
}
/** Day labels for the last n days ('2 Dec' style, oldest first). */
export function dayNames(now, n) {
  return Array.from({ length: n }, (_, i) => new Date(now - (n - 1 - i) * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }));
}
/** Time of the point at fraction f of a series of n points, every ms, ending now. */
export const tAt = (now, n, every, f) => Math.floor(now / every) * every - Math.round((1 - f) * (n - 1)) * every;
export { HOUR, DAY };
