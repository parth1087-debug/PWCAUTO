/* Smart Copper · cell house short monitoring from a fixed thermal camera over banks 13 and 14 (demo data).
   One model feeds the live list, the heat grid, the pair detail and the analytics, so every number agrees.
   An event: a pair heats up (spike), may cross 85 °C (short), reaches its highest, and falls back below 85 °C (back to normal).
   Events are made hour by hour from a fixed seed, so the history does not change when the page refreshes. */

export const BANKS = [13, 14];
export const CELLS = Array.from({ length: 14 }, (_, i) => 10 + i);      // cells 10–23 in each bank
export const MEASURED = Array.from({ length: 7 }, (_, i) => 10 + i);    // the camera sees cells 10–16
export const PAIRS = 55;                                                  // anode–cathode pairs per cell
export const LIM = { elevated: 70, short: 85, critical: 100, rising: 80, cap: 120 };
export const ECON = { amps: 600, gPerAh: 1.186, rsPerKg: 1400 };          // copper not plated while a pair is short
export const RS_PER_H = (ECON.amps * ECON.gPerAh / 1000) * ECON.rsPerKg;  // ≈ ₹996 per short-hour
const MIN = 60e3, H = 3600e3, DAY = 24 * H;

/* ---------- seeded random ---------- */
function hash(n) { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pairKey = (b, c, p) => `${b}-${c}-${p}`;

/* Pairs that short again and again (bent cathodes, nodules): a fixed set, most in bank 13. */
const REPEAT = (() => { const r = rng(7741); const out = []; while (out.length < 34) { const b = r() < 0.72 ? 13 : 14; const c = MEASURED[Math.floor(r() * 7)]; const p = 1 + Math.floor(r() * PAIRS); const k = pairKey(b, c, p); if (!out.includes(k)) out.push(k); } return out; })();
/* Warm pairs: contacts that run 71–79 °C (dirty contact, thin anode); they show amber on the grid. */
const WARM = new Set((() => { const r = rng(9132); const out = []; for (let i = 0; i < 46; i++) out.push(pairKey(r() < 0.7 ? 13 : 14, MEASURED[Math.floor(r() * 7)], 1 + Math.floor(r() * PAIRS))); return out; })());
export const baseTemp = (b, c, p) => { const h = hash(b * 100003 + c * 1009 + p * 31); return WARM.has(pairKey(b, c, p)) ? 71 + 8 * h : 55 + 10 * h; };

/* Events of one hour: spike time, whether it became a short, highest and the times of each step. */
function hourEvents(hi) {
  const r = rng(hi * 2654435761);
  const t = hi * H, hod = ((t + 5.5 * H) % DAY) / H;
  const rate = 21 + 4 * Math.sin((hod - 3) / 24 * 2 * Math.PI) + 3 * Math.sin(hi / 37) + 2.5 * (hash(hi) - 0.5) * 2;
  const n = Math.max(4, Math.round(rate + (r() - 0.5) * 6));
  const out = [];
  for (let i = 0; i < n; i++) {
    let b, c, p;
    if (r() < 0.33) { const k = REPEAT[Math.floor(r() * REPEAT.length)].split('-').map(Number); [b, c, p] = k; }
    else { b = r() < 0.66 ? 13 : 14; c = MEASURED[Math.floor(r() * 7)]; p = 1 + Math.floor(r() * PAIRS); }
    const spike = t + Math.floor(r() * 60) * MIN;
    const early = r() < (b === 13 ? 0.56 : 0.76);
    const base = baseTemp(b, c, p);
    if (early) {
      const peakAt = spike + (22 + r() * 45) * MIN, peak = 80.5 + r() * 4.3;
      out.push({ id: `e${hi}-${i}`, b, c, p, base, spike, short: null, peakAt, peak, normal: null, end: peakAt + (15 + r() * 30) * MIN });
    } else {
      const short = spike + (6 + r() * 16) * MIN;
      const long = r() < 0.1;   // a few stay hot for hours (a bent cathode touching the anode)
      const m2p = (long ? 150 + r() * 260 : 24 + Math.pow(r(), 1.3) * 100) * MIN;
      const p2m = (long ? 120 + r() * 320 : 12 + Math.pow(r(), 1.2) * 66) * MIN;
      const peak = long ? 97 + r() * 28 : Math.min(126, 86.5 + Math.pow(r(), 1.6) * 38);
      const peakAt = spike + m2p, normal = peakAt + p2m;
      out.push({ id: `e${hi}-${i}`, b, c, p, base, spike, short, peakAt, peak, normal, end: normal + 40 * MIN });
    }
  }
  return out;
}

const smooth = x => x * x * (3 - 2 * x);
/** Temperature of an event's pair at time t (°C). Two humps between the highest and back to normal, as real shorts do. */
export function evTemp(e, t) {
  const s = e.id.length * 7 + e.p;
  const wob = 0.5 * Math.sin(t / (7 * MIN) + s) + 0.35 * Math.sin(t / (2.3 * MIN) + s * 3);
  const pts = e.short
    ? [[e.spike - 40 * MIN, e.base], [e.spike, Math.max(e.base + 6, 78)], [e.short, 85.6], [e.peakAt, e.peak], [e.normal, 84.4], [e.normal + 40 * MIN, Math.max(e.base, 70)], [e.normal + 120 * MIN, e.base]]
    : [[e.spike - 40 * MIN, e.base], [e.spike, Math.max(e.base + 6, 77)], [e.peakAt, e.peak], [e.end, Math.max(e.base + 4, 70)], [e.end + 60 * MIN, e.base]];
  if (t <= pts[0][0]) return e.base + wob;
  if (t >= pts[pts.length - 1][0]) return e.base + wob;
  let k = 0; while (t > pts[k + 1][0]) k++;
  const [t0, v0] = pts[k], [t1, v1] = pts[k + 1]; const f = (t - t0) / (t1 - t0);
  let v = v0 + (v1 - v0) * smooth(f);
  if (e.short && k === 3) v -= Math.min(14, (e.peak - 85) * 0.75) * Math.sin(Math.PI * f) * (0.6 + 0.4 * Math.sin(Math.PI * 2 * f));   // the dip between the two humps
  v += wob;
  if (e.short && t >= e.short && t < e.normal) v = Math.max(v, 85.3 + 0.3 * Math.abs(wob));
  return v;
}

let CACHE = null;
/** The whole picture at time now: events of the last 30 days, current temperature of every pair, open shorts, rising pairs. */
export function model(now) {
  const nowQ = Math.floor(now / (30 * 1000)) * 30 * 1000;
  if (CACHE && CACHE.now === nowQ) return CACHE;
  const h1 = Math.floor(nowQ / H), h0 = h1 - 30 * 24 - 12;
  const events = [];
  for (let hi = h0; hi <= h1; hi++) for (const e of hourEvents(hi)) if (e.spike <= nowQ) events.push(e);
  /* An event shows only after the pair's previous event has ended (one pair is one contact). */
  const last = new Map(); const ev = [];
  for (const e of events.sort((a, b) => a.spike - b.spike)) { const k = pairKey(e.b, e.c, e.p); const prev = last.get(k); if (prev && prev.end + 30 * MIN > e.spike) continue; last.set(k, e); ev.push(e); }
  const active = new Map(); for (const e of ev) if (e.end + 120 * MIN > nowQ) active.set(pairKey(e.b, e.c, e.p), e);
  const tempAt = (b, c, p, t) => { const e = active.get(pairKey(b, c, p)); if (e && t >= e.spike - 40 * MIN) return evTemp(e, t); const s = b * 977 + c * 131 + p; return baseTemp(b, c, p) + 0.6 * Math.sin(t / (9 * MIN) + s) + 0.3 * Math.sin(t / (3.1 * MIN) + s * 2); };
  const grid = {}; for (const b of BANKS) for (const c of MEASURED) for (let p = 1; p <= PAIRS; p++) grid[pairKey(b, c, p)] = tempAt(b, c, p, nowQ);
  const highest = e => { let m = -1, at = e.spike; for (let t = e.spike; t <= Math.min(nowQ, e.normal || e.end); t += 2 * MIN) { const v = evTemp(e, t); if (v > m) { m = v; at = t; } } return { v: m, at }; };
  const week = nowQ - 7 * DAY; const repeats = new Map();
  for (const e of ev) if (e.short && e.short >= week) { const k = pairKey(e.b, e.c, e.p); repeats.set(k, (repeats.get(k) || 0) + 1); }
  const open = ev.filter(e => e.short && e.short <= nowQ && e.normal > nowQ).map(e => ({ ...e, now: grid[pairKey(e.b, e.c, e.p)], hi: highest(e), rep: repeats.get(pairKey(e.b, e.c, e.p)) || 1 }));
  const rising = ev.filter(e => e.spike <= nowQ && (e.short ? e.short > nowQ : e.peakAt > nowQ)).map(e => ({ ...e, now: grid[pairKey(e.b, e.c, e.p)], hi: highest(e), rep: repeats.get(pairKey(e.b, e.c, e.p)) || 0 })).filter(e => e.now >= LIM.rising - 1.5 && e.now < LIM.short);
  const back = ev.filter(e => e.short && e.normal <= nowQ && e.normal > nowQ - DAY).map(e => ({ ...e, hi: { v: e.peak, at: e.peakAt }, rep: repeats.get(pairKey(e.b, e.c, e.p)) || 1 })).sort((a, b) => b.normal - a.normal);
  const last15 = (b, c, p) => grid[pairKey(b, c, p)] - tempAt(b, c, p, nowQ - 15 * MIN);
  CACHE = { now: nowQ, events: ev, grid, open, rising, back, last15, tempAt, repeats };
  return CACHE;
}

/** Analytics of a period (ms back from now), all banks or one. */
export function stats(M, span, bank) {
  const t0 = M.now - span;
  const list = M.events.filter(e => e.spike > t0 && (!bank || e.b === bank));
  const shorts = list.filter(e => e.short);
  const done = shorts.filter(e => e.normal <= M.now);
  const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const hrs = shorts.reduce((s, e) => s + (Math.min(e.normal, M.now) - e.short) / H, 0);
  return {
    events: list.length, shorts: shorts.length, early: list.length - shorts.length,
    earlyPct: list.length ? (list.length - shorts.length) / list.length * 100 : 0,
    m2p: avg(shorts.filter(e => e.peakAt <= M.now).map(e => (e.peakAt - e.spike) / MIN)),
    p2m: avg(done.map(e => (e.normal - e.peakAt) / MIN)),
    shortHours: hrs, rs: hrs * RS_PER_H, list, shortList: shorts,
    online: 100 - (span > 2 * DAY ? 0.4 * hash(Math.floor(M.now / DAY) + (bank || 0)) : 0),
  };
}
export { MIN, H, DAY };
