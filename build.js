// Build dist/mechatronics-trainer.html: one self-contained file.
const fs = require('fs');
const path = require('path');
const R = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const kit = path.join(__dirname, 'examples/kit');
const ex = [
  { name: 'demo-sm', title: 'Demo: state machine (works)', file: 'examples/Demo_State_Machine.ino',
    script: [{ ref: 'trigger', trigger: { sig: 'M2', cond: 'fwd' }, delay: 1500, input: 'B4', action: 'on' }, { ref: 'trigger', trigger: { sig: 'M2', cond: 'stop' }, delay: 300, input: 'B4', action: 'off' }] },
  { name: 'demo-bugs', title: 'Demo: state machine (common bugs)', file: 'examples/Demo_Common_Bugs.ino',
    script: [{ ref: 'trigger', trigger: { sig: 'M2', cond: 'fwd' }, delay: 1500, input: 'B4', action: 'on' }, { ref: 'trigger', trigger: { sig: 'M2', cond: 'stop' }, delay: 300, input: 'B4', action: 'off' }] },
  { name: 'kit-act', title: 'Kit test: Actuators and Inputs', file: kit + '/ME2110_Actuator_and_Inputs.ino',
    script: [{ ref: 'power', t: 3, input: 'B4', action: 'pulse', dur: 500 }, { ref: 'power', t: 5, input: 'B8', action: 'on' }, { ref: 'power', t: 7, input: 'B8', action: 'off' }] },
  { name: 'kit-enc', title: 'Kit test: Encoder', file: kit + '/ME2110_Encoder_Test.ino',
    script: [{ ref: 'power', t: 1, input: 'ENC', action: 'set', value: 200 }, { ref: 'power', t: 4, input: 'ENC', action: 'set', value: -400 }, { ref: 'power', t: 7, input: 'ENC', action: 'set', value: 0 }] },
  { name: 'kit-pot', title: 'Kit test: Potentiometer', file: kit + '/ME2110_Potentiometer_Test.ino',
    script: [{ ref: 'power', t: 1, input: 'POT', action: 'ramp', value: 1023, dur: 5000 }] },
  { name: 'kit-us', title: 'Kit test: Ultrasonic', file: kit + '/ME2110_Ultrasonic_Test.ino',
    script: [{ ref: 'power', t: 1, input: 'US', action: 'ramp', value: 10, dur: 5000 }, { ref: 'power', t: 8, input: 'US', action: 'notarget' }] },
  { name: 'kit-lidar', title: 'Kit test: LIDAR', file: kit + '/ME2110_LIDAR_Test.ino',
    script: [{ ref: 'power', t: 4, input: 'LIDAR', action: 'ramp', value: 100, dur: 5000 }] },
];
const examples = ex.map(e => ({ name: e.name, title: e.title, script: e.script, src: fs.readFileSync(path.isAbsolute(e.file) ? e.file : path.join(__dirname, e.file), 'utf8').replace(/\r\n?/g, '\n') }));
const exJs = `window.SandboxExamples = ${JSON.stringify(examples).replace(/<\//g, '<\\/')};`;
// Mechatronics Trainer: training sketches and the trainer firmware as text
const skDir = path.join(__dirname, 'trainer/sketches');
const sketches = {};
for (const f of fs.readdirSync(skDir)) if (f.endsWith('.ino') && !/_Reference\.ino$/.test(f)) sketches[f.replace(/\.ino$/, '')] = fs.readFileSync(path.join(skDir, f), 'utf8').replace(/\r\n?/g, '\n');
const firmware = fs.readFileSync(path.join(__dirname, 'trainer/firmware/ME2110_Trainer/ME2110_Trainer.ino'), 'utf8').replace(/\r\n?/g, '\n');
// screenshots from the Mechatronics Manual, embedded as data URIs
const shDir = path.join(__dirname, 'trainer/shots');
const shots = {};
for (const f of fs.readdirSync(shDir)) if (f.endsWith('.png')) shots[f.replace(/\.png$/, '')] = 'data:image/png;base64,' + fs.readFileSync(path.join(shDir, f)).toString('base64');
const trJs = `window.TrainerSketches = ${JSON.stringify(sketches).replace(/<\//g, '<\\/')};\nwindow.TrainerFirmware = ${JSON.stringify(firmware).replace(/<\//g, '<\\/')};\nwindow.TrainerShots = ${JSON.stringify(shots)};`;
const scripts = [R('src/compiler.js'), R('src/runtime.js'), R('src/checks.js'), R('src/board.js'), R('src/autocomplete.js'), R('src/buildergen.js'), R('src/builder.js'), exJs, R('src/learn.js'), R('src/learn_lib.js'), R('src/learn_concepts.js'), R('src/tour.js'), R('src/telemetry.js'), trJs, R('src/trainer_content.js'), R('src/trainer_tests.js'), R('src/trainer_link.js'), R('src/trainer_figs.js'), R('src/pneumatics3d.js'), R('src/trainer_screens.js'), R('src/trainer_lessons.js'), R('src/trainer.js'), R('src/app.js')]
  .map(s => '(function(){\n' + s.replace(/<\/script/gi, '<\\/script') + '\n})();').join('\n');
const html = R('src/template.html').replace('/*__TRAINER_CSS__*/', () => R('src/trainer.css')).replace('/*__SCRIPTS__*/', () => scripts);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/mechatronics-trainer.html'), html);
// the page students open at me2110.martinjacobson.com/me2110-tasks/ (on every branch, demo included)
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('built', (html.length / 1024).toFixed(0), 'KB');
// demo build: a stand-in Teensy and a panel to drive it, for clicking through with no hardware
const demoJs = '(function(){\n' + R('src/demo_board.js') + '\n})();';
// the demo keeps the browser storage key it has always used, apart from the student Trainer's (index.html)
if (!html.includes("const STORE_KEY = 'me2110training:';")) throw new Error('demo build: storage key line not found');
const demo = html.replace("const STORE_KEY = 'me2110training:';", "const STORE_KEY = 'me2110trainer:';").replace('<title>ME2110 Mechatronics Trainer</title>', '<title>ME2110 Trainer Demo</title>').replace(/<\/body>(?![\s\S]*<\/body>)/, () => '<script>' + demoJs + '</script>\n</body>');
fs.writeFileSync(path.join(__dirname, 'dist/mechatronics-trainer-demo.html'), demo);
// on the demo branch the site's main link serves the demo too (the link sent out for review)
fs.writeFileSync(path.join(__dirname, 'dist/mechatronics-trainer.html'), demo);
console.log('built demo', (demo.length / 1024).toFixed(0), 'KB');
