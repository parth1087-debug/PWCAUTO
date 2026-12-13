/* Shorthands for ontology relation rows: [from, relation, to, note]. */
export const F = (a, b, n = '') => [a, 'flows', b, n];
export const S = (a, b, n = '') => [a, 'supplies', b, n];
export const P = (a, b, n = '') => [a, 'feeds', b, n];
export const D = (a, b, n = '') => [a, 'drives', b, n];
export const I = (a, b, n = '') => [a, 'inspects', b, n];
export const T = (a, b, n = '') => [a, 'tests', b, n];
export const B = (a, b, n = '') => [a, 'backs_up', b, n];
export const K = (a, b, n = '') => [a, 'compensates', b, n];
export const C = (a, b, n = '') => [a, 'causes', b, n];
