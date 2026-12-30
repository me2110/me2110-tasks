// ME2110 Mechatronics Trainer: the training tasks as data.
// Follows the Canvas Mechatronics Training Task pages (December 2026 export): Task Prep (Task 0 here)
// and Tasks 1 to 4. Tasks 0 to 2 run step by step in the Trainer. Tasks 3 and 4 are assigned here and
// built in the Logic Sandbox pages. Scaffolding fades from Guided to Coached to Independent.
// Steps marked optional are Trainer extensions beyond the Canvas activities; they do not count toward progress.
//
// Inline markup in text: `code`, **bold**, [[learnId|link text]] opens a Learn entry.
// Step fields:
//   level      'guided' | 'coached' | 'independent'      optional: true for Trainer extensions
//   fig        [{ key, cap, page }]  figures from the Teensy Mechatronics Manual (trainer/figures)
//   explain    paragraphs              demo: Learn entry id whose live demo is embedded
//   learn      Learn entry ids         do: numbered instructions     observe: what to notice
//   sketch     file in trainer/sketches (without .ino)                sketchNote: text under it
//   snippet    { title, code }         a short code block to copy
//   checks     [{ id, text, auto }]    auto: a monitor rule in trainer.js; without auto, ticked by hand
//   panel      special interactive panel: 'trials' | 'bounce' | 'us' | 'simcheck'
//   record     [{ id, label, kind: 'text' | 'number' }] entries kept for the Mechatronics Log
//   hints      revealed one at a time  trouble: troubleshooting list (collapsed)
'use strict';
(function () {
  const TC = window.TrainerContent = {};

  TC.levels = {
    guided: { label: 'Guided', desc: 'Every step shown: wiring, code and what to look for.' },
    coached: { label: 'Coached', desc: 'The goal and a starting point. Hints on request.' },
    independent: { label: 'Independent', desc: 'Requirements and checks only.' },
  };

  // Canvas: Mechatronics Training Task Submission Requirements
  TC.submission = {
    intro: 'There are four Mechatronics Training Tasks. Submit evidence of the training to the assignment in the lab instructor\'s Canvas site for the lab section. Record progress in the **Mechatronics Log** format (Mechatronics Log.docx on Canvas).',
    items: [
      'A Mechatronics Training Log in the Canvas format.',
      'A video. One video showing all tasks is expected. Separate videos per task are also accepted.',
      'A contribution statement.',
      'A copy of the final code (the .ino file) for each task.',
    ],
    video: [
      'The video clearly shows the Teensy working for each task, then shows the code that ran it with a spoken explanation of how it works.',
      'Every student in the team (group A and group B) takes part in the video for another teammate\'s task. A recorded Zoom or Teams call works well.',
      'Example sequence: everyone joins a recorded call. Student 1 films the kit running Task 1. Student 2 shares the code and explains it step by step. Student 1 sets up Task 2 off camera while Student 3 takes over for the code, and so on through every task.',
      'Teams recordings land in a OneDrive folder called Recordings as .mp4 files. Upload the video files to the Canvas submission with the contribution statement and code in one PDF.',
      'To put code in the PDF: open the .ino in VS Code, paste into a Word document with formatting kept (the syntax colors carry over), and export the contribution statement and code together as one PDF.',
    ],
  };
  TC.rca = {
    text: 'When something takes several attempts, log the failed attempts too, with a **root cause analysis**: not just what went wrong, but what caused it.',
    bad: 'The ultrasonic sensor did not work, so we asked the TA for a different sensor, which also didn\'t work. So we asked for another one, which worked.',
    good: 'The provided ultrasonic sensor displayed no change in results when varying input distances were used. Upon inspection, the cause was found to be a loose connection at the ground wire terminal.',
  };

  TC.tasks = [
    // Tasks 0 to 2 are in trainer_screens.js and trainer_lessons.js.
    {
      id: 't3', num: 3, title: 'Timed outputs with a kill switch', level: 'independent', sandbox: true,
      sum: 'Turn on four outputs one at a time as the potentiometer turns, each with its own 10 s timer, and stop everything the instant the track input opens. Build and test it in the Logic Sandbox, then on the kit.',
      outcome: 'Four independent, non-blocking output timers with edge detection and a kill switch.',
      brief: {
        hardware: [
          'Connect everything with the #3 Power Switch OFF.',
          'Potentiometer on #12 (A2). `robot.readPOT()` returns 0 to 1023.',
          'Banana plugs on the track input, #1 (D37): the enable and kill switch. `robot.competitionMode(1);` makes this easy.',
          'Two solenoids on DO1 and DO2, two pneumatic valves on DO3 and DO4 (#6).',
        ],
        requirements: [
          '**Thresholds:** divide the potentiometer range into four thresholds, one per output (DO1 to DO4).',
          '**Rising edges:** while the track input is closed, the moment the pot crosses an output\'s threshold upward, that output turns on. DO1 at the first threshold, DO2 at the second while DO1\'s timer keeps running, and so on up to DO4.',
          '**Independent 10 s timers:** each output stays on for at most 10 s, then turns off. Each output tracks its own start time, so DO1 can time out long before DO4 turns on.',
          '**No re-trigger:** a timer does not reset until the pot goes back below that output\'s threshold.',
          '**Kill switch:** opening the track input turns every output off immediately, whatever the pot says. The system stays off until the plugs are shorted again. `competitionMode()` does this for the outputs. Ideally, a safety event also expires every timer, so no output turns on after the event.',
          'Use `millis()` for the timers, never `delay()`. Debounce the track input with `robot.debounceInputs(ms)` (manual, page 20): the connection is very noisy in competition.',
        ],
        deliverables: ['Teensy sketch: well commented.', 'Methods: functionality analyzed, with evidence of root cause analysis. Attach any separate code and reference it by file name.', 'Analysis: evidence for the conclusions, defense of the solution, and corrective or preventive actions taken.'],
        think: [
          'This is a logic exercise, not a programming exercise. One big if/else tree with nested timers gets stuck every semester.',
          'Treat it as **four independent systems** that share a potentiometer and a kill switch. DO1 has nothing to do with DO2 except reading the same pot.',
          'Get **one output** working completely first: on at its threshold, off after 10 s, off at once when the kill switch opens. Then that is 80 % of the assignment.',
          'Then copy and rename for DO2, DO3 and DO4, with their own thresholds. Each output gets its own state, its own timer and its own threshold, all running in parallel in `loop()`.',
          'Each output needs three things: is it ON (a `bool`), when did it turn on (an `unsigned long` from `millis()`), and its pot threshold (a `const int`).',
          'Each pass, ask three questions per output, in order: is the kill switch open (skip this with competition mode)? Is it ON and past 10 s? If so, turn it OFF. Is it OFF and the pot above its threshold, on a fresh crossing? If so, turn it ON and record the time.',
          'Detect edges, not levels. "On whenever the pot is above the threshold" re-triggers the timer every loop. Read the edge detection section of the Mechatronics Manual.',
          'Four levels of nested if statements mean it is time to reread this list. Each output operates independently.',
        ],
        tips: ['Build one output in the **State Builder** as its own machine, then add three more machines that run in parallel.', 'Run **Stress tests** on the Analysis page: contact bounce and a track dropout test exactly the failures this task is about.', 'With a Teensy connected, the Analysis page shows the real outputs on the same timeline.'],
        learn: ['edge', 'timing', 'parallel', 'timeouts', 'competitionMode', 'debounceInputs', 'readPOT', 'digital', 'statemachine'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
      },
    },

    // ================================================================== TASK 4
    {
      id: 't4', num: 4, title: 'Competition-ready controller', level: 'independent', sandbox: true,
      sum: 'Prepare the controller for Sprint 1: a robust code platform with state awareness, debounced inputs and safety features that resets itself between competition runs.',
      outcome: 'A controller that waits safely, runs 40 s, stops instantly when the track opens, and runs again after any number of matches.',
      warn: 'Only the #3 Power Switch needs to be ON for the robot to run on its own. Switch #5 is disconnected and has no effect. Practice on the track with no laptop connected to prepare for Sprint 1.',
      brief: {
        hardware: ['Required: the activation circuit (banana plugs on the track input, #1), which starts the mechanism and acts as the kill switch. While it is open, nothing may move.', 'At least two more parts. Inputs: switches, buttons, potentiometer, encoder, LIDAR, ultrasonic. Outputs: LEDs, DC motor, solenoids, pneumatic valves.'],
        requirements: [
          '**Must not activate** unless the activation circuit is closed. Debounce it or use a running average. A single check such as `if (bananaPlugs == 1)` results in disqualification, because of noise in the electronics.',
          '**Must activate** when the circuit closes, and do something for at least 40 s while it stays closed, even if only lighting or blinking an LED.',
          '**Must deactivate immediately** whenever the circuit opens. No `delay()` and no other blocking or non-state-aware code.',
          '**Must reactivate** and run completely normally many times, after being interrupted or after a full 40 s run followed by at least 3 minutes idle.',
          'At least three distinct states (for example WAITING, ACTIVE, RETRACTING, RESETTING). An `enum` with a `switch()` is suggested, but any logical structure works. Each state\'s conditions come from time, sensor inputs (for example LIDAR above 200 for no object found) or analog inputs, and each state has its own output behaviors.',
          'Safety features such as `robot.competitionMode()`, and inputs debounced with a window of about 15 ms.',
        ],
        shakedown: [
          'Plug in the controller and every part in use. Connect the activation banana plugs to a competition track in the classroom or IDEA lab.',
          'Wait at least 3 minutes before activating the track. The robot must not do anything unexpected.',
          'Activate for a full 40 s run. Record the behavior and any deviation.',
          'Wait at least 3 minutes.',
          'Activate for a second full 40 s run. Record the behavior.',
          'Activate a final time and cancel the run partway, or pull the activation plugs (not the power). All motion must stop. LEDs may stay lit only to show an error.',
        ],
        deliverables: ['Enumerated state definitions: each state, its conditions and its purpose.', 'State behaviors: what each output does in each state.', 'State diagram with transitions labeled by their conditions.', 'Connections: a diagram or photo of all wiring.', 'Shakedown observations for every attempt, with a final complete run.', 'A well-commented sketch implementing the state machine.'],
        tips: ['Rehearse the shakedown in the sandbox first: **Stress tests** include a second match without a reset and a track dropout.', 'Log every state change to the Serial Monitor or an SD card, or turn on telemetry and watch the state on the Analysis page with the Teensy connected.', 'Handle every enum state in the `switch()` so every state has a defined behavior. The State Builder generates `enum` and `switch` code from a diagram and sets every output on every pass.'],
        learn: ['statemachine', 'parallel', 'timeouts', 'competitionMode', 'trackCircuit', 'debounceInputs', 'watch'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
        checklist: true,
      },
    },
  ];
})();
