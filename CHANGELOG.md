# Changelog

## 1.3.3 - 2026-12-22

- The circuit is now fitted to the view when it is built inside a hidden area, such as the collapsed submission panel of the assignment grading page, where it used to appear tiny.

## 1.3.2 - 2026-12-20

- Faster pages on the whole site: the internal modules are no longer part of the JavaScript that Moodle loads on every page (first.js). They are loaded only on pages that use the plugin.

## 1.3.1 (2026-12-09)

- Colour theme follows the colour mode of Moodle (Moodle 5.3 and later) until the student picks a theme with the button; older Moodle stays light. The own choice, saved under codelab_theme, always wins. Inside the workspace Bootstrap stays light, so the dark theme is not inverted twice.

## 1.3.0 (2026-12-07)

- Class view: the teacher opens a list of the copies of the exercise the students changed, shows one large and can hide the names. Students' own copies are kept on the server, so they continue on another device, and Restore original brings back the starting state.
- Follow the teacher: the teacher broadcasts an exercise live and the students are offered to follow it (never automatic, the workspace is locked while following; Take a copy keeps the teacher's work). Same as in CodeLab and Algorithm.
- New capabilities viewclasswork, sharework and broadcast (teachers and managers, students), two tables, a daily cleanup task and privacy provider; lang strings in English and Serbian.

## 1.2.1 (2026-12-06)

- Rearranged all 122 built-in exercises with upright sources, shunt elements, diodes, bridge legs and mirrored transistors (`rot`/`flip`) for clean textbook schematics with zero wire-body collisions and minimal crossings.
- Inspector pin dropdowns now show the actually connected pin from the circuit wires instead of always showing *(not connected)*, and selecting *(not connected)* disconnects unlocked wires on that pin.
- Selecting `GROUND` and other stroke-only symbols now highlights them in the selection colour.

## 1.2.0 (2026-12-06)

- Editor: mirror parts left to right (`F` key or *Flip left to right* in properties) and draw a small arc where unconnected wires cross.
- Colour theme button beside full screen: switch between light, dark and high contrast; the choice is saved in the browser under `codelab_theme` and shared across lab plugins.
- Aligned plugin names with the Moodle Marketplace listings (ElectroLab Viewer, ElectroLab for TinyMCE).

## 1.1.0 (2026-12-05)

- Curriculum 2024: 59 new exercises, 122 in total, and menu groups that list the exercises of Electronics and of the Fundamentals of electrical engineering in syllabus order.
- New parts: voltage regulators 7805, 7809, 7812, 7815 and 7905, real generator, autotransformer, controlled sources VCVS, VCCS and CCCS, JFETs, thyristor, triac and diac, light dependent resistor, photodiode, phototransistor and optocoupler, logic gates with the voltage levels of the 74HC, 74LS and 4000 families, LCR meter and frequency counter. Resistors can depend on temperature, coils can be given by their geometry, LEDs have colours.
- DC sweep characteristics with cursors and a load line, a measurement table with a graph, XY mode of the oscilloscope, admittance in the AC table, diode test mode of the ohmmeter, meters with a range, accuracy class and analog display.
- A transformer now couples its windings in transient analysis, so transient results of circuits with a transformer change: the secondary was dead before.
- Editor: parts turn by 90 degrees, wires branch at junctions, a new router avoids parts and other wires, and wires can be shaped by hand.
- Full screen button for the workspace.
- Fixes: names of palette and preset groups and labels of several properties showed string keys, voltage regulator models were missing in the properties.

## 1.0.0 (2026-12-03)

- First stable release (`MATURITY_STABLE`).
- Fault injection on three-phase parts (`THREE_PHASE_SOURCE` open/drift, `THREE_PHASE_LOAD` open/short/drift) and operational
  amplifiers (`OPAMP` open/short, with 1 GOhm leak resistor on a floating input pin so the DC matrix stays solvable), mirrored in
  `qtype_electrolab` with updated golden-fault corpus (30 cases) and `docs/SEMANTICS.md` section 12a.
- Untangled schematic layout of the `three_two_wattmeter` preset so wattmeter labels and wires do not overlap.
- Responsive mobile CSS (`@media (max-width: 768px)`) for the workspace palette, inspector, canvas, oscilloscope and Bode plots.

## 0.8.0 (2026-12-03)

- Phase E, fault finding: a part can carry a hidden fault, open, short circuit or value drift (a factor from 0.01 to 100). The
  fault is applied before every analysis (DC, transient, AC), so meters, the oscilloscope and the AC panel show the symptoms; the
  drawing of a student does not mark it, the question author sees it. An open two-terminal part becomes an open switch and an open
  pin of a transistor or potentiometer gets an open switch inside, so a meter wired to the pin still reads the voltage across the
  broken part (docs/SEMANTICS.md section 12).
- Hidden values: the values of a part can be hidden from students (a question mark on the drawing, no value fields in the
  inspector); they still have to measure them.
- Panel of a prediction question (an estimate for each quantity, then a comparison with the simulation) and of a diagnosis
  question (the faulty part and the kind of fault).
- Four new exercises, group Fault finding: an open part and a shorted part in a series chain, a drifted divider resistor, a
  transistor with an open base (63 in all).
- Golden corpus of 24 fault cases (17 simulations, 7 invalid inputs) shared by JavaScript and PHP, hand calculations in
  tests/golden/fault.test.mjs.

## 0.7.0 (2026-12-03)

- Phase D, op-amps and amplifiers: an operational amplifier (open-loop gain, gain-bandwidth product, supply rails with saturation, ideal
  mode) in DC, in transients (single pole, Schmitt trigger hysteresis, integrator) and in AC.
- AC analysis of circuits with diodes, Zener diodes, bipolar and MOS transistors: the operating point is found first and the parts are
  linearised there (small-signal model), so common-emitter and common-source stages have a gain, a phase and a Bode plot. The LED
  has no small-signal model.
- Thirteen new exercises: inverting, non-inverting, follower, summing, difference, comparator, Schmitt trigger, integrator,
  differentiator and active low-pass op-amp circuits, common-emitter and common-source amplifiers and an H-bridge (59 in all).
- Question type: metric opamp_state and the builder measure for an op-amp (see qtype_electrolab).
- Golden corpus extended (DC, transient, AC) and analytic tests of the gain formulas, saturation, Schmitt thresholds and integrator
  slope (docs/SEMANTICS.md section 11).

## 0.6.0 (2026-12-03)

- Phase T, three-phase systems: a three-phase source (line voltage RMS, frequency, phase sequence, star or delta) and a
  symmetric three-phase load (R, L and C per phase, star or delta). Unbalanced loads are built from single parts; a missing or
  opened neutral wire moves the star point.
- AC panel: phase and line voltages, line and phase currents, neutral current, power per phase and total (P, Q, S, cos phi),
  phasor diagram of the three phases (RMS values by default), power triangle of the whole system. The oscilloscope draws the
  three phase voltages (two periods of the supply by default).
- Meters in an AC circuit show RMS readings (voltmeter, ammeter) and active power (wattmeter), so the Aron connection with two
  wattmeters works.
- Five new exercises: balanced star load, delta load, unbalanced load with a neutral switch, two-wattmeter method and power factor
  correction with a capacitor bank (46 in all).
- Question type: `ac_measure` signals for three-phase parts (`v:ID:ab`, `i:ID:n`, `p:ID:total`, ...).
- Golden corpus of 13 three-phase AC cases and one transient case shared by JavaScript and PHP (docs/SEMANTICS.md section 10).

## 0.5.0 (2026-12-03)

- Phase C, AC circuits: complex analysis of linear circuits at one frequency (phasors with magnitude and angle, peak or RMS
  display, impedance as R + jX and in polar form, active, reactive and apparent power and cos phi for every part) and frequency
  sweeps from 1 mHz to 1 GHz with the Bode plot (gain in dB and unwrapped phase), the -3 dB frequencies, resonance peak,
  bandwidth and quality factor.
- AC panel under the circuit: table of phasors, impedances and powers, phasor diagram of up to four voltages and currents,
  power triangle of the generator, Bode plot with a cursor. Settings are saved in the circuit.
- New part: transformer, either coupled coils (primary inductance, turns ratio, coupling factor) or an ideal transformer.
- Nine new exercises: RC low-pass, CR high-pass, series resonance, band-pass, parallel resonance, Wien bridge, coil and
  power factor, power factor correction, loaded transformer.
- The generator amplitude can now be up to 1000 V (mains peak voltage).
- Question type: check `ac_measure` for phasor, impedance and power values at a frequency and for sweep results (gain, phase,
  -3 dB frequency, bandwidth, Q); the builder creates the checks from the AC panel.
- Golden corpus of 21 AC cases shared by JavaScript and PHP, plus closed-form checks (docs/SEMANTICS.md section 9).

## 0.4.0 (2026-12-03)

- Phase B, transients: capacitor, inductor, wave generator (sine, square, triangle, pulse) and timed switch. Fixed-step time
  analysis with backward Euler or the trapezoidal rule; initial conditions zero, DC operating point or set on the parts.
  Diodes, transistors, LEDs and fuses work in time too.
- Oscilloscope under the circuit: up to four probes (voltage across or current through any part), cursors A and B with the time
  between them and the frequency, time and voltage per division, and a table of minimum, maximum, peak to peak, mean, RMS, final
  value, rise time and time constant. Settings are saved in the circuit.
- Nine new exercises: RC charging and discharging, RL current rise, series RLC ringing, RC low-pass filter, half-wave and bridge
  rectifiers with a filter capacitor, flyback diode, transistor switching a relay coil.
- Golden corpus of 23 transient cases shared by JavaScript and PHP, plus closed-form checks (docs/SEMANTICS.md section 8).

## 0.3.0 (2026-12-03)

- Phase S, semiconductors: diode, Schottky, Zener, NPN, PNP, N- and P-channel MOSFET with part-number presets (1N4148, BC547,
  2N7000 and others) and editable parameters. Newton-Raphson solver with junction limiting and Gmin stepping; operating region
  shown under each part and in the results table.
- Nine new exercises: diode forward voltage, Zener regulator, transistor as a switch, fixed bias, voltage-divider bias,
  emitter follower, current mirror, MOSFET switch, CMOS inverter.
- Question type: metrics `region` and `semi_value`; the builder records region, Ic and Vce (Id and Vds for MOSFETs).
- Golden corpus of 39 semiconductor cases shared by JavaScript and PHP (tolerance 1e-9 + 1e-5 relative).

## 0.2.0 (2026-12-03)

- Phase A, DC networks: current source, potentiometer, SPDT switch, lamp with brightness and overload, fuse that blows and stays
  blown, wattmeter and ohmmeter. Power of every part in the results table.
- The ohmmeter reads the resistance between its pins with every source zeroed (Thevenin resistance); an unconnected pair shows
  the infinity sign.
- Ten new exercises: potentiometer divider, loaded divider, Wheatstone bridge, superposition, current divider, staircase
  switch, fuse protection, lamp power, maximum power transfer, Thevenin equivalent.
- DC semantics written down in docs/SEMANTICS.md. Golden corpus grows to 32 cases shared with the question type.

## 0.1.0 (2026-12-03)

- First alpha. DC circuit simulator (modified nodal analysis) with voltage source, ground, resistor, switch, LED, voltmeter and
  ammeter, four exercises, TinyMCE builder and a question type graded by measurements, part counts and forbidden parts.
- Started from the DC mode of LogicLab, which stays as it is.
