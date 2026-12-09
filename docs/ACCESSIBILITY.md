# Mechatronics Trainer: accessibility

Target: WCAG 2.1 Level AA, as for the Logic Sandbox.

## Checked (December 2026)

- **Automated:** axe-core 4.10 with the WCAG 2.0 and 2.1 A and AA rules on 34 views at 1440 × 960 and 320 × 640: every kind of Task 0 and Task 1 screen, the wiring lesson, seven Task 2 builder steps (concept pictures, both measurements), the encoder activity and the unlocked page. No violations, and no horizontal page scroll at 320 px.
- **Keyboard only:** the wiring lesson end to end (pins, switch, the four questions, Continue), Task 2 typing with autocomplete, hold-to-run buttons (Space or Enter held), the stall slider.

## Fixed in this pass

| Issue | Fix | WCAG |
|---|---|---|
| Hint and status text at 2.3:1 | Darkened to the secondary ink, about 5.6:1 | 1.4.3 |
| Code line numbers at 3.5:1 | Lightened to about 6:1 on the dark code background | 1.4.3 |
| Scrolling screen and code boxes not reachable by keyboard | Focusable, named regions with a visible focus ring | 2.1.1 |
| Task title overflowed at 320 px; top tabs overflowed after Task 2 | Title truncates; tabs wrap | 1.4.10 |
| Debounce animation looped with no way to stop it | Pause and Play button; starts paused under Reduce Motion | 2.2.2 |
| PWM waveform scrolled continuously | Drawn static; it still follows the speed | 2.2.2 |
| Loop animation on the switch screen ran indefinitely | Stops after about 5 s | 2.2.2 |
| Code editors trap Tab | Visible hint: Escape, then Tab, leaves the editor | 2.1.2 |

## Still needed

- Screen reader passes by hand: NVDA with Chrome, VoiceOver with Safari. The pin figure (tappable SVG with a parallel button list), the live traces and the Task 2 editor are the parts most worth checking.
- The live traces (voltage at input 4, ultrasonic readings) update continuously because they show real-time data from the board. That is the point of the activity, but a reviewer may want a pause control on them too.
- Web Serial needs Chrome or Edge on a desktop. Students who cannot use those browsers, or a Teensy, need the "continue without the Trainer" path and an alternative arranged with the instructor.
