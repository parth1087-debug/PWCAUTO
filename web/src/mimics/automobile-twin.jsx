/* Car plant: the whole plant in one 3D twin, a real model made in Blender (web/scripts/blender/automobile.py) drawn
   with three.js (twin-gltf.jsx). The tandem press line feeds the body shop, where robot cells R12 (side frame to roof)
   and R27 (underbody) weld the body and the gap and flush station measures it; bodies wait in the white body store,
   are painted (booth, oven, defect tunnel), wait in the painted body store, then go down the trim, chassis and final
   lines past nutrunner C-07 to the end-of-line test. The skid and slat lines move; press flywheels turn.
   Cutaway (on) opens the halls, the booth and the oven; Thermal colours the dies, booth, oven and transformer. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = { die: () => 45, booth: V => V.r('PT-BOOTH', 'temp', 23), oven: V => V.r('PT-OVEN', 'zone', 146), xfmr: () => 58 };
const flowCol = { product: '#d9dde2', power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [[[-89, -22, 10.5], 'Tandem press line', 'PR-01'], [[-40, -22, 4.2], 'R12 cell', 'BW-R12'], [[-26, -22, 4.2], 'R27 cell', 'BW-R27'],
  [[-14, -22, 5.2], 'Gap and flush', 'BW-GF', 1], [[0, -30.5, 10], 'White body store', 'BUF-WBS'], [[24, -22, 7.4], 'Paint booth', 'PT-BOOTH'], [[46, -22, 5.6], 'Oven', 'PT-OVEN'],
  [[59, -22, 5], 'Defect tunnel', 'PT-INSP', 1], [[70, -30.5, 10], 'Painted body store', 'BUF-PBS'], [[57, 22, 3.4], 'Trim line', 'ASM-TRIM'], [[20, 22, 3.4], 'Chassis line', 'ASM-CHS'],
  [[-20, 22, 3.4], 'Final line', 'ASM-FIN'], [[-20, 18.6, 2.8], 'C-07 nutrunner', 'TQ-07', 1], [[-64, 22, 4.6], 'End-of-line test', 'EOL-01'], [[-100, 26, 4.6], 'Plant transformer', 'GRID-01']];

const board = {
  title: '3D twin · car plant · press to end-of-line · live', note: '3D model of the plant (Blender); values from the press, weld, paint and assembly PLCs, the gap and flush station, the defect tunnel and the nutrunners. Skid and slat lines move, press flywheels turn.',
  model: 'models/automobile.glb', heat, flowCol, cutaway: true, labels, yaw: -0.5, pitch: 0.6, tmax: 160,
  views: {
    all: { label: 'Plant', tgt: [-12, 0, 2], dist: 175 },
    press: { label: 'Press', assets: ['PR-01'], distK: 1.0 },
    biw: { label: 'Body shop', assets: ['BW-R12', 'BW-R27', 'BW-GF', 'BUF-WBS'], distK: 1.0, pitch: 0.65 },
    cell: { label: 'R12 cell', assets: ['BW-R12'], distK: 1.3, pitch: 0.6 },
    paint: { label: 'Paint', assets: ['PT-BOOTH', 'PT-OVEN', 'PT-INSP', 'BUF-PBS'], distK: 1.0 },
    asm: { label: 'Assembly', assets: ['ASM-TRIM', 'ASM-CHS', 'ASM-FIN', 'TQ-07'], distK: 0.9, pitch: 0.65 },
    eol: { label: 'EOL', assets: ['EOL-01', 'TQ-07'], distK: 1.2 },
  },
  tags: { press: 'Tandem press line 1', biw: 'Body-in-white', paint: 'Paint shop', asm: 'Trim, chassis and final', eol: 'End-of-line test' },
  calls: {
    all: [['BW-R12', 'expel', 'R12 expulsion'], ['PT-INSP', 'dpu', 'Paint DPU'], ['TQ-07', 'nok', 'C-07 NOK'], ['BW-GF', 'flush', 'Flush'], ['ASM-FIN', 'jph', 'Final line JPH'], ['PR-01', 'spm', 'Press SPM']],
    press: [['PR-01', 'spm', 'Strokes a minute'], ['PR-01', 'load', 'Load'], ['PR-01', 'oee', 'OEE'], ['PR-01', 'change', 'Die change']],
    biw: [['BW-R12', 'expel', 'R12 expulsion'], ['BW-R12', 'tip', 'R12 tip wear'], ['BW-R27', 'current', 'R27 current'], ['BW-GF', 'gap', 'Gap'], ['BW-GF', 'flush', 'Flush'], ['BUF-WBS', 'bodies', 'WBS bodies']],
    cell: [['BW-R12', 'current', 'Weld current'], ['BW-R12', 'expel', 'Expulsion'], ['BW-R12', 'tip', 'Tip wear'], ['BW-R12', 'dress', 'Tip dress quality']],
    paint: [['PT-BOOTH', 'temp', 'Booth temp'], ['PT-BOOTH', 'rh', 'Booth RH'], ['PT-BOOTH', 'down', 'Downdraft'], ['PT-OVEN', 'zone', 'Oven zone'], ['PT-INSP', 'dirt', 'Dirt DPU'], ['PT-INSP', 'ftr', 'First time right']],
    asm: [['ASM-TRIM', 'jph', 'Trim JPH'], ['ASM-CHS', 'jph', 'Chassis JPH'], ['ASM-FIN', 'jph', 'Final JPH'], ['ASM-FIN', 'stops', 'Final stops'], ['ASM-FIN', 'andon', 'Andon calls'], ['TQ-07', 'nok', 'C-07 NOK']],
    eol: [['EOL-01', 'ftt', 'First time through'], ['EOL-01', 'leak', 'Water leak'], ['EOL-01', 'roll', 'Roll test'], ['TQ-07', 'nm', 'C-07 torque'], ['TQ-07', 'angle', 'C-07 angle']],
  },
  info: { all: ['Car plant · press to end-of-line', 'Panels are pressed, welded into a body by the robot cells and measured for gap and flush; the body is painted, then trimmed, married to the powertrain and finished, and every car is tested at end of line.',
    [['PR-01', 'oee', 'Press OEE'], ['BW-GF', 'ok', 'Gap and flush OK'], ['PT-INSP', 'ftr', 'Paint first time right'], ['ASM-FIN', 'jph', 'Final JPH'], ['EOL-01', 'ftt', 'EOL first time through'], ['GRID-01', 'kwhcar', 'kWh a car']]] },
  watch: { all: 'Expulsion rising in R12 with tip wear above 80 % and dress quality falling is the tip dresser, not the weld schedule: change the dresser cutter before raising current.' },
  flows: [['Bodies', 'product'], ['Power', 'power']], flowNote: 'Cutaway opens the halls, the booth and the oven; the skid and slat lines move',
};
export default gltfBoards({ 'twin-car-plant': board });
