/* Aluminium smelter: the whole site as one 3D twin, a real model made in Blender (web/scripts/blender/aluminium.py)
   and drawn with three.js (twin-gltf.jsx). The 400 kV supply feeds the rectifier station and the DC busbars that run
   through potrooms A and B (each drawn pot stands for four; the eight watched pots carry their ids); fume from every
   pot is ducted to the dry scrubber and its stack. Green anodes are pressed, baked in the ring furnace and rodded;
   hot metal goes by crucible carrier to the cast house holding furnaces, billet caster and ingot line.
   Cutaway is on by default: it opens the potrooms and the pot hoods (bath, metal pad and the anodes on their rods
   at the live bath temperature), the baking furnace section lids (packed anodes), the holding furnace roofs and the
   shop buildings. Watched pots take their alert colour. */
import { gltfBoards } from './twin-gltf.jsx';

const ROOMS = [['A', -16, ['POT-112', 'POT-127', 'POT-134', 'POT-148'], 101], ['B', 16, ['POT-263', 'POT-279', 'POT-291', 'POT-305'], 221]];
const slotX = (id, first) => -60 + 3 + (Math.min(29, Math.floor((+id.slice(4) - first) / 4)) + 0.5) * 114 / 30;
const pots = r => ROOMS[r][2];

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  bath: (V, a) => V.r(a, 'bath', 962), bath0: () => 960, potsh: (V, a) => (a ? V.r(a, 'bath', 962) : 960) * 0.3,
  fume: V => 95 + V.r('FTP-01', 'dp', 18) * 0.6, stack: () => 85,
  fire: V => V.r('ABF-01', 'fire', 1180), fire_lid: V => V.r('ABF-01', 'fire', 1180) * 0.25,
  iron: V => V.r('RSH-01', 'iron', 1360), hf: (V, a) => V.r(a, 'temp', 745), hf_shell: () => 120, metal: () => 900,
};
const flowCol = { power: '#d9a441', gasf: '#8e969e', coke: '#2e2f33', melt: '#f0a040', meal: '#d9d4c4' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  ...ROOMS.flatMap(([, y, ids, first]) => ids.map(id => [[slotX(id, first), y, 5.2], 'Pot ' + id.slice(4), id, 1])),
  [[-6, -16, 15.5], 'Potroom A', 'ACD-A'], [[-6, 16, 15.5], 'Potroom B', 'ACD-B'], [[62, -20, 3.5], 'ACD gateway A', 'ACD-A', 1], [[62, 12, 3.5], 'ACD gateway B', 'ACD-B', 1],
  [[-93, 0, 12], 'Switchyard 400 kV', 'GRID-01'], [[-70, 0, 10], 'Rectifiers', 'RECT-01'], [[-24, 34, 17], 'Dry scrubber', 'FTP-01'], [[2, 34, 52], 'FTP stack', 'FTP-01', 1],
  [[-30, 52, 17], 'Green anode plant', 'GAP-01'], [[8, 52, 4], 'Baking furnace', 'ABF-01'], [[62, 52, 13], 'Rodding shop', 'RSH-01'],
  [[80, -15, 6], 'HF-01', 'HF-01', 1], [[80, -4, 6], 'HF-02', 'HF-02', 1], [[95, -9, 5.6], 'Billet caster', 'BC-01', 1], [[95, 12, 3], 'Ingot line', 'ING-01', 1],
  [[91, 0, 16], 'Cast house', 'HF-01'], [[28, 0, 5], 'Crucible carrier', null, 1],
];

const board = {
  model: 'models/aluminium.glb',
  title: '3D twin · aluminium smelter · power to cast metal · live',
  note: '3D model of the smelter (Blender; each drawn pot stands for four, busbars and ducts simplified); values from the pot controllers, the ACD gateways, the rectifiers and the cast house PLC. Cutaway (on) opens the potrooms and pot hoods, the baking furnace and the holding furnaces; watched pots take their alert colour.',
  labels, heat, yaw: -0.5, pitch: 0.5, tmax: 1200, cutaway: true,
  glows: [[80, -15, 3.4], [80, -4, 3.4]], glowSize: 5,
  plumes: [[[2, 34, 50], 4, 2.6], [[36, 52, 30], 3, 1.6]],
  views: {
    all: { label: 'Smelter', distK: 0.8, pitch: 0.5 },
    rooma: { label: 'Room A', assets: [...pots(0), 'ACD-A'], distK: 0.75, pitch: 0.55 },
    roomb: { label: 'Room B', assets: [...pots(1), 'ACD-B'], distK: 0.75, pitch: 0.55, yaw: 2.6 },
    dc: { label: 'DC', assets: ['RECT-01', 'GRID-01'], distK: 1.2 },
    ftp: { label: 'FTP', assets: ['FTP-01'], distK: 1.2 },
    carbon: { label: 'Carbon', assets: ['GAP-01', 'ABF-01', 'RSH-01'], distK: 1.0 },
    cast: { label: 'Cast house', assets: ['HF-01', 'HF-02', 'BC-01', 'ING-01'], distK: 1.1, pitch: 0.7 },
  },
  tags: { rooma: 'Potroom A · 101–220', roomb: 'Potroom B · 221–340', dc: 'Rectifiers · 400 kA', ftp: 'Fume treatment', carbon: 'Carbon plant', cast: 'Holding furnaces and casters' },
  calls: {
    all: [['POT-134', 'imb', 'Pot 134 imbalance'], ['POT-279', 'lae', 'Pot 279 anode effects'], ['POT-148', 'superheat', 'Pot 148 superheat'], ['FTP-01', 'dp', 'FTP dP'], ['RSH-01', 'vdrop', 'Rodding V drop'], ['RECT-01', 'amps', 'Line current']],
    rooma: [['POT-134', 'imb', '134 imbalance'], ['POT-134', 'noise', '134 noise'], ['POT-134', 'volts', '134 voltage'], ['POT-148', 'superheat', '148 superheat'], ['POT-148', 'bath', '148 bath'], ['ACD-A', 'out', 'ACD out of range']],
    roomb: [['POT-279', 'lae', '279 anode effects'], ['POT-279', 'imb', '279 imbalance'], ['POT-279', 'maxdev', '279 max deviation'], ['POT-263', 'volts', '263 voltage'], ['POT-305', 'bath', '305 bath'], ['ACD-B', 'out', 'ACD out of range']],
    dc: [['RECT-01', 'amps', 'Line current'], ['RECT-01', 'volts', 'Line voltage'], ['RECT-01', 'mw', 'Power'], ['GRID-01', 'load', 'Grid load'], ['GRID-01', 'pf', 'Power factor']],
    ftp: [['FTP-01', 'hf', 'Stack HF'], ['FTP-01', 'dust', 'Stack dust'], ['FTP-01', 'dp', 'Bag dP'], ['FTP-01', 'flow', 'Fume flow']],
    carbon: [['GAP-01', 'density', 'Green density'], ['GAP-01', 'pitch', 'Pitch'], ['ABF-01', 'fire', 'Firing temperature'], ['ABF-01', 'draft', 'Draft'], ['RSH-01', 'vdrop', 'Stub V drop'], ['RSH-01', 'iron', 'Cast iron temp']],
    cast: [['HF-01', 'temp', 'HF-01 metal'], ['HF-02', 'temp', 'HF-02 metal'], ['HF-01', 'fe', 'HF-01 iron'], ['BC-01', 'speed', 'Casting speed'], ['BC-01', 'reject', 'Billet rejects'], ['ING-01', 'rate', 'Ingot rate']],
  },
  info: { all: ['Aluminium smelter · power to cast metal', 'The rectifiers drive 400 kA through 240 pots in two rooms. Each pot reduces alumina in molten cryolite at about 960 °C; fume goes to the dry scrubber. Baked and rodded anodes go into the pots; hot metal goes by crucible to the cast house.',
    [['RECT-01', 'amps', 'Line current'], ['POT-134', 'imb', 'Pot 134 imbalance'], ['POT-279', 'lae', 'Pot 279 anode effects'], ['FTP-01', 'hf', 'Stack HF'], ['ABF-01', 'fire', 'Firing temperature'], ['HF-01', 'temp', 'HF-01 metal']]] },
  flows: [['DC current', 'power'], ['Pot fume', 'gasf'], ['Carbon', 'coke'], ['Molten metal', 'melt']], flowCol,
  watch: { all: 'A pot whose anode current imbalance and noise rise together with a stable voltage has an anode problem, not a bath problem: check the ACD map before adding alumina. Anode effects repeating on one pot with low superheat mean the feeders are blocked or the bath is too cold.' },
};

export default gltfBoards({ 'twin-smelter': board });
