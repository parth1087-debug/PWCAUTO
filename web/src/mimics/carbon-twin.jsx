/* Dahej carbon black works (Shyamal Carbon; fictional): the plant as one 3D twin, a real model made in Blender
   (web/scripts/blender/carbon.py) and drawn with three.js (twin-gltf.jsx).
   Feedstock oil tanks in their bund (south-west), the process air blowers and four horizontal furnace reactors with
   their air preheaters on one structure, the four main unit bag filters, the pelletising and drying building, the
   bucket elevator and grade silos over the truck road with the bag packer, and the tail gas power plant in the north:
   two boilers, the 21 MW turbine, the stack with CEMS and the 66 kV supply.
   Cutaway opens the reactor shells (refractory, flame, quench sprays), the preheaters (tubes), the filter housings
   (bags; the torn compartment 5 of MUF-02 shows dark), the tanks (oil and heating coils), the buildings, the silos
   and the boiler casings (flames, water walls, economiser banks). */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  flame: (V, a) => V.r(a, 'rx_t', 1795), smoke: (V, a) => V.r(a, 'quench_t', 1010), shell: (V, a) => V.r(a, 'shell', 248), hot: V => V.r('RX-02', 'shell', 352),
  aph: (V, a) => V.r(a, 'smoke_in', 1005), air: (V, a) => V.r(a, 'air_out', 905), muf: (V, a) => V.r(a, 'inlet_t', 256), dry: (V, a) => V.r(a, 'shell_t', 248),
  oil: (V, a) => V.r(a, 'temp', 92), furnace: () => 1050, wall: () => 420, flue: (V, a) => V.r(a, 'flue_t', 192), drum: () => 282, steam: () => 480,
  turbine: () => 420, gen: () => 70, motor: () => 62, xfmr: () => 62,
};

const RX = [['RX-01', 'APH-01', -16], ['RX-02', 'APH-02', -8], ['RX-03', 'APH-03', 6], ['RX-04', 'APH-04', 14]];
const MUF = [-42, -24, -6, 12];
const DRY_Y = [-15, -5, 5, 14];
const SILO = [['SIL-330', -15, 37, 'N330 silo'], ['SIL-550', 0, 33, 'N550 silo'], ['SIL-220', 13, 33, 'N220 silo'], ['SIL-OG', 24.5, 27, 'Off-grade silo']];

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-106, -54, 17.5], 'Tank 1', 'TK-01'], [[-84, -54, 17.5], 'Tank 2 · new cargo', 'TK-02'], [[-62, -54, 17.5], 'Tank 3', 'TK-03'], [[-92, -32, 5], 'Oil pumps', 'TK-02', 1],
  [[-119, 0, 9], 'Process air blowers', 'RX-01', 1],
  ...RX.map(([a, , y], i) => [[-84, y, 8.2], `Reactor ${i + 1}`, a]),
  ...RX.map(([, p, y]) => [[-63, y, 21.5], p, p, 1]),
  [[-87, 6, 8.6], 'First quench', 'RX-03', 1, 1], [[-92, -8, 7.6], 'Choke hot spot', 'RX-02', 1],
  ...MUF.map((x, i) => [[x, -1, 20.5], `Bag filter ${i + 1}`, `MUF-0${i + 1}`]), [[-20.75, -12.25, 12], 'Compartment 5', 'MUF-02', 1, 1],
  [[65, 0, 18.5], 'Pelletising and drying', 'PEL-01'], ...DRY_Y.map((y, i) => [[48, y, 12.6], `PEL-0${i + 1}`, `PEL-0${i + 1}`, i === 3 ? 0 : 1, 1]),
  ...DRY_Y.map((y, i) => [[62, y, 6], `DRY-0${i + 1}`, `DRY-0${i + 1}`, 1, 1]),
  ...SILO.map(([a, y, z, l]) => [[110, y, z + 2], l, a]), [[96, -2, 40.5], 'Bucket elevator', 'SIL-330', 1], [[129, 37, 10], 'Bag packer', 'PKR-01'],
  [[-18, 50, 23.5], 'Tail gas boiler 1', 'TGB-01'], [[2, 50, 23.5], 'Tail gas boiler 2', 'TGB-02'], [[-18, 57, 14], 'Economiser · SB-3', 'TGB-01', 1, 1],
  [[24, 64.5, 57], 'Stack · CEMS', 'STK-01'], [[51, 45, 16], 'Turbine 21 MW', 'STG-01'], [[84, 46, 13], '66 kV', 'GRID-01'],
];

const views = {
  all: { label: 'Carbon black works', tgt: [-4, -8, 4], distK: 0.9, pitch: 0.62, yaw: -0.18 },
  feed: { label: 'Tank farm', assets: ['TK-01', 'TK-02', 'TK-03'], distK: 1.0, yaw: -0.4, pitch: 0.55 },
  rx: { label: 'Reactors', assets: ['RX-01', 'RX-02', 'RX-03', 'RX-04', 'APH-01', 'APH-02', 'APH-03', 'APH-04'], distK: 1.35, yaw: -0.6, pitch: 0.62 },
  muf: { label: 'Bag filters', assets: ['MUF-01', 'MUF-02', 'MUF-03', 'MUF-04'], distK: 1.0, yaw: -0.35, pitch: 0.62 },
  fin: { label: 'Pellets and silos', assets: ['PEL-01', 'PEL-02', 'PEL-03', 'PEL-04', 'DRY-01', 'DRY-02', 'DRY-03', 'DRY-04', 'SIL-330', 'SIL-550', 'SIL-220', 'SIL-OG', 'PKR-01'], distK: 0.95, yaw: -0.5, pitch: 0.55 },
  power: { label: 'Tail gas power', assets: ['TGB-01', 'TGB-02', 'STG-01', 'STK-01', 'GRID-01'], distK: 0.95, yaw: -0.45, pitch: 0.5 },
};

const board = {
  model: 'models/carbon.glb',
  title: '3D twin · Dahej carbon black works · live',
  note: '3D model of the works from the plant drawings (Blender); values from the DCS, PLCs, LIMS and CEMS. Cutaway opens the reactor shells, preheaters, filter housings, tanks, buildings, silos and boiler casings: refractory and flame, quench sprays, bags, drums and tube banks.',
  views, labels, heat, yaw: -0.25, pitch: 0.6, tmax: 1900, cutaway: false,
  glows: RX.map(([, , y]) => [-97, y, 6]), glowSize: 3.2,
  plumes: [[[24, 64.5, 56], 3, 2.4], ...DRY_Y.map(y => [[79.2, y, 18.6], 2, 1.0])],
  tags: { feed: 'CBFS tank farm', rx: '4 furnace reactors', muf: '4 main unit filters', fin: 'Pellets, dryers, silos', power: 'Tail gas · 21 MW' },
  calls: {
    all: [['RX-03', 'iodine', 'Reactor 3 iodine'], ['RX-02', 'shell', 'RX-02 shell hot spot'], ['MUF-02', 'bbd', 'MUF-02 outlet dust'], ['TK-02', 'bmci', 'Tank 2 BMCI'], ['PEL-04', 'fines', 'PEL-04 fines'], ['TGB-01', 'eff', 'TGB-01 efficiency']],
    feed: [['TK-02', 'bmci', 'Tank 2 BMCI'], ['TK-01', 'bmci', 'Tank 1 BMCI'], ['TK-02', 'share', 'Tank 2 share of feed'], ['TK-02', 'level', 'Tank 2 level'], ['RX-01', 'yield', 'RX-01 yield'], ['RX-02', 'yield', 'RX-02 yield']],
    rx: [['RX-03', 'quench_flow', 'RX-03 quench water'], ['RX-03', 'quench_t', 'RX-03 after quench'], ['RX-03', 'iodine', 'RX-03 iodine'], ['RX-02', 'shell', 'RX-02 shell'], ['RX-01', 'rx_t', 'RX-01 reaction zone'], ['APH-03', 'air_out', 'APH-03 air out']],
    muf: [['MUF-02', 'comp_dp', 'MUF-02 lowest comp. ΔP'], ['MUF-02', 'bbd', 'MUF-02 outlet dust'], ['MUF-02', 'dp', 'MUF-02 ΔP'], ['STK-01', 'pm', 'Stack dust'], ['STK-01', 'opacity', 'Stack opacity'], ['MUF-01', 'inlet_t', 'MUF-01 inlet']],
    fin: [['PEL-04', 'binder', 'PEL-04 binder'], ['PEL-04', 'hardness', 'PEL-04 hardness'], ['PEL-04', 'fines', 'PEL-04 fines'], ['DRY-04', 'moist', 'DRY-04 moisture'], ['SIL-220', 'level', 'N220 silo level'], ['PKR-01', 'bags', 'Bags per hour']],
    power: [['TGB-01', 'eff', 'TGB-01 efficiency'], ['TGB-01', 'flue_t', 'TGB-01 flue gas exit'], ['TGB-01', 'steam', 'TGB-01 steam'], ['STG-01', 'mw', 'Turbine output'], ['STG-01', 'export', 'Power export'], ['STK-01', 'so2', 'Stack SO₂']],
  },
  info: {
    all: ['Dahej works · four reactor lines', '520 t a day of N220, N330 and N550. Oil burns with preheated air in four furnace reactors, quench water stops the reaction, bag filters catch the black, and pelletisers and dryers fill the silos and bags. The tail gas fires two boilers and a 21 MW turbine that exports power.',
      [['RX-03', 'iodine', 'Reactor 3 iodine'], ['MUF-02', 'bbd', 'MUF-02 outlet dust'], ['STK-01', 'pm', 'Stack dust'], ['TK-02', 'bmci', 'Tank 2 BMCI'], ['PEL-04', 'fines', 'PEL-04 fines'], ['STG-01', 'export', 'Power export']]],
    feed: ['Feedstock oil (CBFS)', 'Three 6,000 m³ tanks with steam coils keep the oil at about 90 °C. Tank 2 took cargo MV Coral Dawn at BMCI 118 against 132 and feeds lines 1 and 2 alone: their yield fell to 0.552 and 0.606 kg/kg. Tanks 1 and 3 are unchanged.',
      [['TK-02', 'bmci', 'Tank 2 BMCI'], ['TK-02', 'share', 'Tank 2 share of feed'], ['TK-01', 'bmci', 'Tank 1 BMCI'], ['TK-02', 'temp', 'Tank 2 oil temperature'], ['RX-01', 'yield', 'RX-01 yield'], ['RX-02', 'yield', 'RX-02 yield']]],
    rx: ['Furnace reactors', 'Gas burner and combustion chamber, oil injectors at the choke, the reaction section and the quench lances, then the air preheater that heats the process air to about 905 °C. On reactor 3 a first-quench nozzle is partly blocked: smoke after the quench 1,058 °C and iodine 89 g/kg. Reactor 2 has a hot band at the choke.',
      [['RX-03', 'quench_flow', 'RX-03 quench water'], ['RX-03', 'quench_t', 'RX-03 after quench'], ['RX-03', 'iodine', 'RX-03 iodine'], ['RX-02', 'shell', 'RX-02 shell'], ['RX-02', 'rx_t', 'RX-02 reaction zone'], ['APH-02', 'air_out', 'APH-02 air out']]],
    muf: ['Main unit filters', 'Four bag filters, each with 8 compartments of 132 bags. About 14 bags in compartment 5 of MUF-02 are torn: its pressure drop fell to 96 mmWC and the outlet dust rose to 34 mg/Nm³. The stack is at 41 mg/Nm³ against the 50 limit. The torn bags show dark in the cutaway.',
      [['MUF-02', 'comp_dp', 'MUF-02 lowest comp. ΔP'], ['MUF-02', 'bbd', 'MUF-02 outlet dust'], ['MUF-02', 'dp', 'MUF-02 ΔP'], ['STK-01', 'pm', 'Stack dust'], ['STK-01', 'opacity', 'Stack opacity'], ['MUF-03', 'comp_dp', 'MUF-03 lowest comp. ΔP']]],
    fin: ['Pellets, drying and dispatch', 'Pin pelletisers mix the loose black with water and binder; rotary dryers fired with tail gas take the moisture below 0.8 %. The bucket elevator fills the grade silos over the truck road and the packer fills 25 kg bags. The binder pump on PEL-04 (N220) is worn, so its pellets are soft.',
      [['PEL-04', 'binder', 'PEL-04 binder'], ['PEL-04', 'hardness', 'PEL-04 hardness'], ['PEL-04', 'fines', 'PEL-04 fines'], ['DRY-04', 'moist', 'DRY-04 moisture'], ['SIL-220', 'level', 'N220 silo level'], ['PKR-01', 'rejects', 'Bags rejected']]],
    power: ['Tail gas power', 'Tail gas from the four filters fires two boilers; their steam drives the 21 MW turbine and the surplus goes out at the 66 kV meter. Soot blower SB-3 on TGB-01 has not worked for 6 days: the economiser is fouled and flue gas leaves at 244 °C against 192.',
      [['TGB-01', 'eff', 'TGB-01 efficiency'], ['TGB-01', 'flue_t', 'TGB-01 flue gas exit'], ['TGB-01', 'steam', 'TGB-01 steam'], ['TGB-02', 'steam', 'TGB-02 steam'], ['STG-01', 'mw', 'Turbine output'], ['STG-01', 'export', 'Power export']]],
  },
  flows: [['Oil', 'oil'], ['Process air', 'air'], ['Smoke', 'smoke'], ['Tail gas', 'tg'], ['Carbon black', 'black'], ['Steam', 'steam']],
  flowCol: { oil: '#7a4a2a', air: '#9fb6cc', smoke: '#5a5550', tg: '#b0a070', black: '#2a2a2a', steam: '#e0643f', water: '#2f7fd6', flue: '#a08c7a' },
  watch: { all: 'Reactor 3 iodine above the N330 band sends black to the off-grade silo. Torn bags in MUF-02 put the stack near its 50 mg/Nm³ consent. The low-BMCI cargo in tank 2 costs about ₹3.2 lakh a day in yield.' },
};

export default gltfBoards({ 'twin-site': board });
