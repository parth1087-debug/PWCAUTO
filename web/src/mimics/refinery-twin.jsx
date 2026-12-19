/* Refinery: the whole site in one 3D twin, a real model made in Blender (web/scripts/blender/refinery.py) and drawn
   with three.js (twin-gltf.jsx). Same plot plan as before: crude from the tank farm goes through the desalter, the
   preheat train (E-101, E-104, E-107, E-110) and the crude heater into the crude column; the atmospheric residue feeds
   the vacuum column, HVGO the FCC, diesel the hydrotreater, and the acid gas the Claus unit. The main pipe rack runs
   along the units with the fin-fan condensers on top; the flare, product tanks and the captive power plant close the site.
   Cutaway opens the heater (radiant coils, burners, convection bank), the column trays and packed beds, the FCC
   regenerator and reactor (air grid, dense bed, cyclones, riser, stripper), the DHDT beds, the exchanger bundles, the
   desalter grids, the Claus furnace, the tanks and the gas turbine and HRSG. */
import { gltfBoards } from './twin-gltf.jsx';

const HTR = [-22, 12], CDU = [-10, -2], VDU = [2, -2], FCC = [22, -4], DHDT = [16, 20], SRU = [34, 20], FLR = [64, -26], CPP = [52, 14];

/* thermal values per heat key (°C), from the live tags where there is one */
const r = (a, t, d) => V => V.r(a, t, d);
const cot = V => V.r('HTR-01', 'cot', 365);
const heat = {
  des: r('DES-01', 'temp', 135), tank: (V, a) => V.r(a, 'temp', 38),
  'E-101': V => 150 + V.r('E-101', 'ua', 88) * 0.4, 'E-104': V => 175 + V.r('E-104', 'ua', 88) * 0.4, 'E-107': V => 200 + V.r('E-107', 'ua', 88) * 0.5, 'E-110': V => 225 + V.r('E-110', 'ua', 88) * 0.4,
  skin: V => V.r('HTR-01', 'skin', 588) - 30, skin3: r('HTR-01', 'skin', 588), rad: V => V.r('HTR-01', 'cot', 365) + 60, floor: () => 480, flame: () => 1200,
  shock: () => 520, conv: V => V.r('HTR-01', 'cit', 268) + 60, flue: V => 160 + (V.r('HTR-01', 'eff', 90.6) < 90 ? 30 : 0),
  cdu_top: r('CDU-01', 'ovhd', 118), cdu_mid: () => 250, cdu_low: V => cot(V) - 45, cdu_bot: V => cot(V) - 15,
  vdu_top: () => 150, vdu_mid: () => 290, vdu_wash: () => 360, vdu_bot: () => 385,
  regen: r('FCC-01', 'regen', 705), regen_dil: V => V.r('FCC-01', 'regen', 705) + V.r('FCC-01', 'after', 12), regen_sh: () => 190, rx_sh: () => 170,
  riser: r('FCC-01', 'riser', 528), flue_fcc: () => 280, mf_top: () => 130, mf_mid: () => 260, mf_bot: () => 360,
  hdt_sh: () => 160, bed1: V => V.r('DHDT-01', 'wabt', 352) - 14, bed2: r('DHDT-01', 'wabt', 352), bed3: V => V.r('DHDT-01', 'wabt', 352) + 14, hdt_ex: () => 290,
  claus_f: () => 1150, claus_w: () => 350, conv1: () => 320, conv2: () => 240, conv3: () => 210, cond1: () => 170, cond2: () => 160, cond3: () => 150, srus: () => 330,
  gt: () => 560, hrsg_in: () => 540, hrsg_sh: () => 480, hrsg: () => 320, hrsg_eco: () => 190, cpps: () => 120,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-79, -16, 12.5], 'Crude tanks', 'TK-201'], [[-86, -24, 11.2], 'TK-201', 'TK-201', 1], [[-86, 20, 13.2], 'TK-305 diesel', 'TK-305', 1],
  [[-50, -8, 6.4], 'Desalter', 'DES-01'], [[-50, -8, 2.2], 'Electrode grids', 'DES-01', 1, 1],
  [[-54, 12.5, 6.2], 'E-101', 'E-101', 1], [[-48, 12.5, 6.2], 'E-104', 'E-104', 1], [[-42, 12.5, 6.2], 'E-107', 'E-107', 1], [[-36, 12.5, 6.2], 'E-110', 'E-110', 1], [[-45, 15, 8.5], 'Preheat train', 'E-107'],
  [[-22, 12, 24], 'Crude heater', 'HTR-01'], [[-22, 9.8, 11], 'Radiant coils', 'HTR-01', 1, 1], [[-22, 14.4, 5.2], 'Pass 3', 'HTR-01', 1, 1], [[-22, 12, 4.6], 'Burners', 'HTR-01', 1, 1], [[-22, 12, 18.4], 'Convection bank', 'HTR-01', 1, 1],
  [[-10, -2, 45.5], 'Crude column', 'CDU-01'], [[-10, -2, 30], 'Trays', 'CDU-01', 1, 1], [[-16, -5, 11.4], 'Side strippers', 'CDU-01', 1], [[-8.5, 6, 14], 'Overhead condensers', 'CDU-01', 1],
  [[-5, -3.6, 40], 'Corrosion probe', 'COR-01', 1], [[-6, 12.8, 6.2], 'Reflux drum', 'CDU-01', 1],
  [[2, -2, 30.5], 'Vacuum column', 'VDU-01'], [[2, -2, 18], 'Packed beds', 'VDU-01', 1, 1], [[8.2, -2, 26.4], 'Ejectors', 'VDU-01', 1],
  [[22, -4, 23], 'Regenerator', 'FCC-01'], [[31, -4, 30.5], 'Reactor', 'FCC-01', 1], [[31, -4, 8], 'Riser', 'FCC-01', 1], [[22, -4, 6.4], 'Dense bed', 'FCC-01', 1, 1],
  [[22, -1.6, 14.4], 'Cyclones', 'FCC-01', 1, 1], [[31, -4, 16], 'Stripper', 'FCC-01', 1, 1], [[40, -4, 34.4], 'Main fractionator', 'FCC-01', 1], [[12.5, -13, 8.6], 'Main air blower', 'FCC-01', 1],
  [[16, 20, 20], 'DHDT reactor', 'DHDT-01', 1], [[16, 20, 10], 'Catalyst beds', 'DHDT-01', 1, 1], [[23.4, 27.4, 4.8], 'HP separator', 'DHDT-01', 1], [[9.5, 27, 8.6], 'Recycle compressor', 'DHDT-01', 1],
  [[32.4, 20, 5.2], 'Claus furnace', 'SRU-01', 1], [[34, 26, 8], 'Converters', 'SRU-01', 1], [[43, 24, 38.6], 'Incinerator stack', 'SRU-01', 1], [[43, 18, 2.4], 'Sulphur pit', 'SRU-01', 1],
  [[64, -26, 66], 'Flare', 'FLR-01'], [[52, -24, 5], 'KO drum', 'FLR-01', 1],
  [[49.4, 14, 6.4], 'Gas turbine', 'CPP-01', 1], [[62.5, 14, 17.5], 'HRSG', 'CPP-01', 1],
];

const views = {
  all: { label: 'Site', tgt: [-8, -3, 4], dist: 215, yaw: -0.5, pitch: 0.55 },
  crude: { label: 'Crude', assets: ['DES-01', 'E-101', 'E-104', 'E-107', 'E-110', 'HTR-01', 'CDU-01', 'COR-01'], distK: 0.95, yaw: -0.5, pitch: 0.42 },
  train: { label: 'Preheat', assets: ['E-101', 'E-104', 'E-107', 'E-110', 'DES-01'], distK: 1.2, yaw: 0.35, pitch: 0.5 },
  heat: { label: 'Heater', assets: ['HTR-01'], tgt: [-22, 12, 8], dist: 52, yaw: -0.85, pitch: 0.42 },
  vac: { label: 'Vacuum', assets: ['VDU-01'], distK: 1.2, yaw: -0.6, pitch: 0.32 },
  fcc: { label: 'FCC', assets: ['FCC-01'], distK: 1.15, yaw: 0.55, pitch: 0.38 },
  dhdt: { label: 'DHDT', assets: ['DHDT-01'], distK: 1.2, yaw: 2.6, pitch: 0.4 },
  sru: { label: 'SRU', assets: ['SRU-01'], distK: 1.25, yaw: 2.7, pitch: 0.42 },
  flare: { label: 'Flare', assets: ['FLR-01'], tgt: [58, -24, 26], dist: 125, yaw: 0.4, pitch: 0.24 },
  tanks: { label: 'Tanks', assets: ['TK-201', 'TK-305'], distK: 1.0, yaw: -0.9, pitch: 0.5 },
  power: { label: 'CPP', assets: ['CPP-01'], distK: 1.25, yaw: 2.4, pitch: 0.4 },
};

const board = {
  model: 'models/refinery.glb',
  title: '3D twin · refinery · crude to products · live',
  note: '3D model of the site from the plot plan (Blender); values from the DCS, the heater IR cameras, CEMS and LIMS. Cutaway (on) opens the heater, columns, FCC converter, reactors and exchangers at their live temperatures; turn it off for the closed plant.',
  views, labels, heat, yaw: -0.55, pitch: 0.5, tmax: 700, cutaway: true,
  glows: [0, 1, 2, 3, 4, 5].map(k => [-25.6 + k * 1.44, HTR[1], 4.2]), glowSize: 3.2,
  plumes: [[[HTR[0], HTR[1], 45.2], 3, 2.2], [[13, 1, 45], 4, 3], [[SRU[0] + 9, SRU[1] + 4, 37], 3, 2], [[CPP[0] + 13.2, CPP[1] - 0.4, 32], 3, 2.4], [[FLR[0], FLR[1], 64], 3, 3.2]],
  tags: { crude: 'Crude distillation', fcc: 'Catalytic cracker', flare: 'Elevated flare', tanks: 'Crude and diesel tanks', power: 'Captive power' },
  calls: {
    all: [['E-107', 'ua', 'E-107 UA'], ['HTR-01', 'skin', 'Heater skin max'], ['CDU-01', 'feed', 'Crude feed'], ['DHDT-01', 's', 'Diesel sulphur'], ['FLR-01', 'flow', 'Flare flow'], ['COR-01', 'rate', 'Overhead corrosion']],
    crude: [['CDU-01', 'feed', 'Crude feed'], ['HTR-01', 'cit', 'Heater inlet'], ['HTR-01', 'cot', 'Heater outlet'], ['CDU-01', 'ovhd', 'Overhead'], ['DES-01', 'salt', 'Desalted salt'], ['COR-01', 'rate', 'Corrosion']],
    train: [['E-101', 'ua', 'E-101 UA'], ['E-104', 'ua', 'E-104 UA'], ['E-107', 'ua', 'E-107 UA'], ['E-107', 'rf', 'E-107 fouling'], ['E-110', 'ua', 'E-110 UA'], ['DES-01', 'bsw', 'Desalter BS&W']],
    heat: [['HTR-01', 'cot', 'Coil outlet'], ['HTR-01', 'cit', 'Coil inlet'], ['HTR-01', 'skin', 'Tube skin max'], ['HTR-01', 'o2', 'Stack O₂'], ['HTR-01', 'fuel', 'Fired duty'], ['HTR-01', 'eff', 'Efficiency']],
    vac: [['VDU-01', 'vac', 'Flash zone vacuum'], ['VDU-01', 'hvgo', 'HVGO yield'], ['VDU-01', 'wash', 'Wash oil']],
    fcc: [['FCC-01', 'riser', 'Riser outlet'], ['FCC-01', 'regen', 'Regenerator dense'], ['FCC-01', 'conv', 'Conversion'], ['FCC-01', 'after', 'Afterburn'], ['FCC-01', 'loss', 'Catalyst loss']],
    dhdt: [['DHDT-01', 'wabt', 'WABT'], ['DHDT-01', 'dp', 'Reactor dP'], ['DHDT-01', 's', 'Product sulphur'], ['DHDT-01', 'h2pp', 'H₂ partial pressure']],
    sru: [['SRU-01', 'rec', 'Sulphur recovery'], ['SRU-01', 'so2', 'Stack SO₂'], ['SRU-01', 'feed', 'Sulphur in feed']],
    flare: [['FLR-01', 'flow', 'Flare flow'], ['FLR-01', 'smoke', 'Smoke (Ringelmann)'], ['FLR-01', 'steam', 'Assist steam']],
    tanks: [['TK-201', 'level', 'TK-201 level'], ['TK-201', 'temp', 'TK-201 temperature'], ['TK-305', 'level', 'TK-305 level'], ['TK-305', 'temp', 'TK-305 temperature']],
    power: [['CPP-01', 'load', 'Load'], ['CPP-01', 'steam', 'Steam'], ['CPP-01', 'fg', 'Fuel gas']],
  },
  info: {
    all: ['Refinery · crude to products', 'Crude is desalted, preheated against the product and pumparound streams, fired in the crude heater and split in the crude column. Residue goes to the vacuum column; HVGO feeds the FCC, diesel the hydrotreater, and the acid gas the Claus unit.',
      [['CDU-01', 'feed', 'Crude feed'], ['HTR-01', 'cit', 'Heater inlet'], ['E-107', 'ua', 'E-107 UA'], ['FCC-01', 'conv', 'FCC conversion'], ['DHDT-01', 's', 'Diesel sulphur'], ['SRU-01', 'rec', 'Sulphur recovery']]],
    heat: ['Crude charge heater · 4 passes', 'Crude enters the convection bank, then runs in four serpentine passes along the radiant walls; six floor burners fire up the middle of the box. Cutaway lifts the walls and roof: pass 3 on the north wall is the one the IR camera sees at the limit.',
      [['HTR-01', 'cot', 'Coil outlet'], ['HTR-01', 'cit', 'Coil inlet'], ['HTR-01', 'skin', 'Tube skin max'], ['HTR-01', 'o2', 'Stack O₂'], ['HTR-01', 'fuel', 'Fired duty'], ['HTR-01', 'eff', 'Efficiency']]],
    train: ['Preheat train', 'Desalted crude runs through the stacked shells of E-101, E-104, E-107 and E-110 against the kero and diesel pumparounds, vacuum residue and HVGO. Cutaway opens each shell to its tube bundle: a fouled bundle shows as a cooler crude outlet.',
      [['E-101', 'ua', 'E-101 UA'], ['E-104', 'ua', 'E-104 UA'], ['E-107', 'ua', 'E-107 UA'], ['E-107', 'dp', 'E-107 ΔP'], ['E-110', 'ua', 'E-110 UA'], ['HTR-01', 'cit', 'Heater inlet']]],
    fcc: ['Fluid catalytic cracker', 'HVGO meets hot catalyst at the bottom of the riser and cracks on the way up to the reactor; the cyclones and the stripper return the coked catalyst to the regenerator, where the air grid burns the coke off. Vapour goes to the main fractionator.',
      [['FCC-01', 'riser', 'Riser outlet'], ['FCC-01', 'regen', 'Regenerator bed'], ['FCC-01', 'after', 'Afterburn'], ['FCC-01', 'conv', 'Conversion'], ['FCC-01', 'loss', 'Catalyst loss']]],
  },
  flows: [['Crude and products', 'oil'], ['Hot oil and catalyst', 'hot'], ['Gas and acid gas', 'gas'], ['Air', 'air'], ['Steam', 'steam']],
  flowCol: { oil: '#8a6a45', hot: '#e0643f', gas: '#9aa4ae', air: '#a9cbe8', steam: '#d9b860' },
  watch: { all: 'A preheat exchanger losing UA shows first as a lower heater inlet and a higher fired duty, before the skin temperatures move. Overhead chlorides rising with the desalter mix valve dP low point to the desalter, not the neutraliser.' },
};

export default gltfBoards({ 'twin-site': board });
