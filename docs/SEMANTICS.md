# ElectroLab DC semantics (normative, `electrolab-v1`)

This document specifies the steady-state DC solver of ElectroLab. The JavaScript engine
(`amd/src/engine/dc.js`) and the PHP verifier (`qtype_electrolab\local\dc_simulator`) must implement it identically and pass
every case in `tests/fixtures/golden-dc/` (the directory is copied to the qtype repository). The part types are the same as in
the DC mode of LogicLab, which stays unchanged; only the names are plain here (`RESISTOR`, not `DC_RESISTOR`).

## 1. Schema

```json
{"schema": "electrolab-v1", "meta": {"title": "..."}, "nodes": [{"id": "r1", "type": "RESISTOR", "label": "R1",
 "x": 0, "y": 0, "props": {"resistance": 1000}}], "wires": [{"id": "w1", "from": "v1:p", "to": "r1:a"}]}
```

A wire joins two pins `node:pin` and is undirected. Any number of wires may meet at a pin.

## 2. Parts and pins

| Type | Pins | Properties (default, range) | Model |
|---|---|---|---|
| `VOLTAGE_SOURCE` | `p`, `n` | `voltage` (5, 0..100 V) | $V_p - V_n$ = voltage. |
| `CURRENT_SOURCE` | `p`, `n` | `current` (0.01, 0..10 A) | Pushes `current` from `n` through the source out of `p` into the circuit. |
| `GROUND` | `gnd` | - | Reference net, 0 V. |
| `RESISTOR` | `a`, `b` | `resistance` (1000, 0.1..1e7 ohm) | $I_{a \to b} = (V_a - V_b)/R$. |
| `POTENTIOMETER` | `a`, `w`, `b` | `resistance` (10000, 1..1e7), `position` (0.5, 0..1) | Two resistors: `a`-`w` = R*position, `w`-`b` = R*(1-position), each at least 0.001 ohm. Position 0 puts the wiper at `a`. |
| `SWITCH` | `a`, `b` | `closed` (1; 0 or 1) | Closed 0.001 ohm, open: no connection. |
| `SWITCH_SPDT` | `c`, `a`, `b` | `pos` (0; 0 or 1) | 0.001 ohm from `c` to `a` (pos 0) or to `b` (pos 1). |
| `LAMP` | `a`, `b` | `resistance` (60, 0.1..1e5), `ratedPower` (2.4, 0.001..1e4 W) | Resistor with a brightness reading. |
| `FUSE` | `a`, `b` | `ratedCurrent` (0.5, 0.001..100 A) | 0.001 ohm until blown; a blown fuse is open and stays blown. |
| `LED` | `a`, `k` | `vf` (2), `rOn` (20), `maxCurrent` (0.03) | Piecewise linear: off below `vf`, then $(V_a - V_k - V_f)/R_{on}$. |
| `VOLTMETER` | `p`, `n` | - | Infinite resistance, reads $V_p - V_n$. |
| `AMMETER` | `p`, `n` | - | Zero volts across it, reads $I_{p \to n}$. |
| `WATTMETER` | `vp`, `vn`, `ip`, `in` | - | Voltage pair like a voltmeter, current pair like an ammeter; reads voltage, current and power. |
| `OHMMETER` | `p`, `n` | - | Draws nothing from the circuit. Reads the resistance between its pins with every source zeroed (section 5). |
| `CAPACITOR`, `INDUCTOR`, `WAVE_SOURCE`, `SWITCH_TIMED` | see section 8 | | Time-dependent parts. |
| `REGULATOR` | `in`, `gnd`, `out` | see section 13 | Three-terminal voltage regulator (78xx / 79xx). |
| `BATTERY`, `AUTOTRANSFORMER` | see section 14 | | Real generator and tapped winding. |
| `VCVS`, `VCCS`, `CCCS` | see section 15 | | Dependent sources. |
| `NOTE` | - | - | Text only. |

## 3. Validation (first error wins)

`schema` (missing or wrong envelope), `limit` (over 500 nodes or 1000 wires), `unknown_type`, `duplicate_id` (node or wire),
`bad_prop` (not finite, out of range, switch not 0 or 1), `bad_pin` (unknown node or pin, wire from a pin to itself).

## 4. Solver

1. Pins joined by wires form nets; all ground pins form net 0 (0 V). No ground: status `no_ground`.
2. Every other net gets a leakage conductance of 1e-12 S to ground so that floating parts settle at 0 V.
3. Voltage sources, ammeters and the current pair of a wattmeter add a branch current row (MNA). Current sources add to the
   right-hand side.
4. Gaussian elimination with partial pivoting (pivot below 1e-12: status `short_circuit`). LEDs start off, fuses intact; after
   every solve an off LED with $V_a - V_k > V_f + 10^{-9}$ turns on, an on LED with negative current turns off, and a fuse
   whose current exceeds `ratedCurrent` * (1 + 1e-9) blows. Repeat up to max(20, 2 * (LEDs + fuses) + 4) times until nothing
   changes. Any net above 1e6 V: status `open_circuit` (a current source without a return path).
5. Voltages, currents and powers are rounded to 6 decimals (negative zero becomes 0). Power of a part is round6(v * i); for a
   potentiometer the sum of the two segment powers.

Results: `voltages`, `currents`, `powers`, `pinVoltages` (key `node:pin`), `leds` (`on`, `lit` = current at least 1 mA,
`overcurrent`), `lamps` (`brightness` = min(1, power / rated), `overload` = power above 1.2 * rated), `fuses` (`blown`) and
`resistances` (ohmmeters).

## 5. Ohmmeter (Thevenin resistance)

After the circuit has converged, each ohmmeter is read with a second solve that reuses the final LED and fuse states:
voltage sources and ammeters keep their zero-volt branches (a voltage source becomes a short), current sources are left out
(open), and a 1 A test current is driven into pin `p` and out of pin `n`. The reading is $V_p - V_n$ in ohms, rounded to
3 decimals and never negative. A reading above 1e9 ohm means the pins are not connected through anything and is reported as
`null` (shown as the infinity sign; a verifier check against it never passes). Together with a voltmeter across the same
pins (open-circuit voltage) this gives the Thevenin equivalent. The golden runner lists `resistances` only when the circuit has
an ohmmeter.

## 6. Verifier metrics (`qtype_electrolab`)

`dc_measure` expectations: `voltage`, `current`, `power`, `resistance`, `pin_voltage` (node given as `node:pin`) compare a
number within `tolerance` (absolute) or `tolerancePct` (percent of the expected value); `led_lit`, `led_safe`, `fuse_blown`,
`lamp_lit`, `lamp_safe` compare a boolean. The potentiometer position and the switch states are runtime state and may be
changed by the student; every other property of a locked part is checked against the template.

## 7. Semiconductors (phase S)

Diode, Schottky, Zener, NPN, PNP, N- and P-channel MOSFET are nonlinear: when a circuit contains any of them the solver runs a
Newton-Raphson loop around the linear stamps of section 1 to 4 (`engine/semi.js` holds the device equations, `engine/dc.js`
the loop; `qtype_electrolab\local\semi_models` and `dc_simulator` mirror both).

- Diode: $I = I_s (e^{V / (n V_T)} - 1)$, thermal voltage $V_T = kT/q$ at `temp`, saturation current scaled with temperature
  (XTI 3, Eg 1.11 eV). The Zener adds a reverse branch with knee at `vz` ($n = 2$). Region: `forward` at 10 uA or more, `breakdown`
  at -10 uA or less (Zener only), otherwise `reverse`. `overload`: current above `maxCurrent` (Zener: power above `maxPower`).
- BJT: transport (Ebers-Moll) model with `bf`, `br`, Early voltage `va` (0 = off). PNP is the same model with all voltages and
  currents mirrored. Region from the signs of $V_{BE}$ and $V_{BC}$: `cutoff`, `active`, `saturation` (inverse active counts as
  saturation).
- MOSFET: square-law level 1 with `vth`, `k` (A/V^2) and `lambda`; regions `cutoff`, `triode`, `saturation`. PMOS is mirrored.
- The exponential is continued linearly above 40 so it never overflows; junction voltage steps are limited (pnjlim). Convergence
  needs every junction to move less than 1e-9 + 1e-9 * |V| between iterations, at most 100 iterations. If that fails the
  solve is repeated with a stepped Gmin (1e-3 down to 1e-12 S across every junction); still failing: status `no_convergence`
  and `problem` names the worst part. LEDs stay piecewise linear and the ohmmeter ignores semiconductors.
- Results per part: `semis[id]` with `region` and `overload` (diodes), `ib ic ie vbe vce beta region` (BJT), `id vgs vds
  region` (MOSFET). `voltages` and `currents` hold $V_{AK}$ and diode current, $V_{CE}$ and $I_C$, or $V_{DS}$ and $I_D$.
  Currents are rounded to 9 decimals, voltages to 6.
- Part-number presets (`SEMI_MODELS`, e.g. 1N4148, BC547, 2N7000) fill the numeric properties; editing one of them switches the
  part to custom values.
- Golden corpus `golden-semi` (39 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

Verifier metrics for semiconductors: `region` (expected is the region string) and `semi_value` (node given as `node:key`, key
one of `ic vce ib vbe id vgs vds`, compared with `tolerance` or `tolerancePct`). `voltage` and `current` also work.


## 8. Transients (phase B)

`engine/tran.js` runs a fixed-step time analysis on top of the same stamps; `qtype_electrolab\local\tran_simulator` mirrors it.

New parts:

| Type | Pins | Properties (default, range) | Model |
|---|---|---|---|
| `CAPACITOR` | `a`, `b` | `capacitance` (1e-6, 1e-12..1 F), `v0` (0, -1000..1000 V) | Open in DC. In a transient step a conductance and a current source (companion model). |
| `INDUCTOR` | `a`, `b` | `inductance` (1e-3, 1e-9..100 H), `i0` (0, -100..100 A) | A zero-volt branch (short, current is read) in DC. In a transient step a conductance and a current source. |
| `WAVE_SOURCE` | `p`, `n` | `shape` (0 sine, 1 square, 2 triangle, 3 pulse), `amplitude` (5), `offset` (0), `frequency` (1000 Hz), `duty` (0.5), `phase` (0, degrees) | Voltage source with the waveform below. In DC its value at t = 0. |
| `SWITCH_TIMED` | `a`, `b` | `closed` (0; state at the start), `t1` (0.001 s), `t2` (-1) | Like `SWITCH`; the state toggles at `t1` and again at `t2` (a negative time means never). |

Waveforms, with $x = f t + \varphi / 360$ and $\text{frac}$ its fractional part: sine $= \text{offset} + A \sin 2 \pi x$; square
$= \text{offset} \pm A$ ($+A$ while frac < duty); triangle $= \text{offset} + A (4\,\text{frac} - 1)$ rising then falling, between
$-A$ and $+A$; pulse $= \text{offset} + A$ while frac < duty, else offset.

Companion models for step $h$ (previous state $v_n$, $i_n$): backward Euler gives a capacitor $G = C/h$ with current source
$G v_n$ and an inductor $G = h/L$ with source $i_n$. The trapezoidal rule uses $G = 2C/h$ with source $G v_n + i_n$ (capacitor)
and $G = h/(2L)$ with source $i_n + G v_n$ (inductor). Currents of the two parts are read back as $G v - $ source.

Run settings: `tstop`, `dt` (at most 20000 steps, `dt` not larger than `tstop`), `method` (`be` default or `trap`), `ic`.
Errors: `bad_tran`, `too_many_steps`. Initial conditions: `zero` (all capacitor voltages and inductor currents 0), `dc` (the DC
operating point at t = 0: capacitors open, inductors shorted, wave sources at their t = 0 value) and `explicit` (the `v0`
and `i0` of the parts). Time point 0 is solved with a step of 1e-6 of `dt` and backward Euler, so that the initial states hold
and every other quantity at t = 0 is consistent with them. LED and fuse states and the Newton starting point carry over from
one time point to the next; the fuse stays blown.

A timed switch uses the time at the START of the step: a switch with `t1` = 1 ms conducts from the first step that starts at or
after 1 ms, so it appears to change at the next sample after 1 ms. Wave sources use the time at the END of the step.

Result of `runTransient`: `t[]`, per part `voltages[id][]`, `currents[id][]`, `powers[id][]`, net voltages `net[k][]` with
`netOfPin`, and `final` (the full DC-style result of the last time point). Signals are named `v:ID`, `i:ID`, `p:ID` or
`n:ID:PIN`. Measurements of a series: `min max pp mean rms final`, `riseTime` (10 to 90 percent of the way from the first to
the last value) and `tau` (time to 63.2 percent of that way, counted from the moment the series leaves its first value).
Everything is interpolated linearly between samples.

Verifier check `tran_measure`: `run` (`tstop dt method ic`) and `expectations` of `{signal, measure, expected, tolerance |
tolerancePct, time}` with `measure` one of `at` (needs `time`), `min max pp mean rms final rise_time tau`. Without a tolerance
5 percent of the expected value is allowed. The run settings of the question are used, never those saved in a student answer.

Golden corpus `golden-tran` (23 cases: samples at listed times) is compared with tolerance 1e-9 + 1e-5 relative between
JavaScript and PHP; `tests/golden/tran.test.mjs` also checks the engine against closed forms (RC, RL, series RLC under and
over damped, the 0.707 gain at the corner frequency, the flyback decay).

## 9. AC analysis (phase C)

Linear circuits only (`engine/ac.js`, mirrored by `ac_simulator.php`). All sources are sine phasors: a `WAVE_SOURCE` with
`shape` 0 gives the phasor `amplitude` at angle `phase` (degrees; peak values); the `frequency` property is only the default
of the panel, a sweep and a single analysis use their own frequency for every generator. A `VOLTAGE_SOURCE` is a short circuit
and a `CURRENT_SOURCE` an open circuit in AC. Other wave shapes give `ac_shape`; LEDs, diodes and transistors give
`nonlinear_ac` (they need an operating point, phase D). Frequencies lie between 1 mHz and 1 GHz (`bad_ac`).

Complex modified nodal analysis with $\omega = 2\pi f$: resistor, lamp, potentiometer $Y = 1/R$; capacitor $Y = j\omega C$;
inductor a branch row with $V = j\omega L I$; closed switches and fuses $Y = 1000$ S; ammeters and wattmeters a 0 V branch; every
net has $10^{-12}$ S to ground. Complex Gaussian elimination with partial pivoting; a singular matrix gives `short_circuit`.

Transformer (pins `p1 p2 s1 s2`, dots at `p1` and `s1`, both currents enter at the dotted pins): coupled coils with
$L_2 = L_1 / n^2$, $M = k \sqrt{L_1 L_2}$, $V_1 = j\omega (L_1 I_1 + M I_2)$, $V_2 = j\omega (M I_1 + L_2 I_2)$; the ideal model
uses $V_1 = n V_2$ and $n I_1 + I_2 = 0$. Properties `l1` (H), `ratio` $n = N_1/N_2$, `k` (0.01 to 0.9999) and `ideal` (0 or 1).
In DC analysis both windings are 1 mOhm wires, so the two sides stay isolated; transient analysis couples them (section 13).

Results per part (voltage across, current through, as in DC: sources deliver current at `p`): `voltages[id]` and `currents[id]`
as `{re, im, mag, deg}` (peak magnitude, angle in degrees), the secondary of a transformer as `id:s`, `impedances[id]` for the
passive parts, and `powers[id] = {p, q, s, pf}` with $S = \tfrac12 V I^*$: $P$ active, $Q$ reactive (positive for an
inductive load), $S$ apparent, `pf` $= P/S$ (a generator that feeds an inductive load shows $Q > 0$). Magnitudes are rounded to 9
significant digits and angles to 9 decimals.

Sweep: logarithmic points from `fstart` to `fstop` (`perDecade`, at most 2000 points); the gain is the magnitude of the output
signal (`v:ID`, `i:ID`, `n:ID:PIN`, `v:ID:s`) divided by the reference (default the first generator), the phase is unwrapped.
`cutoffs` are the crossings of the highest gain divided by $\sqrt{2}$ (interpolated in log frequency), `peak` the highest gain,
`bandwidth` and `q` exist when two crossings surround an interior peak ($Q = f_{peak} / \text{bandwidth}$).

Verifier check `ac_measure`: `run` is `{frequency}` (expectations `{signal, measure, expected}` with signal `v:ID`, `i:ID`
(measures `mag rms deg re im`), `z:ID` (`mag deg re im`) or `p:ID` (`p q s pf`); angles are compared on the circle) or a sweep
`{type: 'sweep', fstart, fstop, perDecade, out, ref}` (expectations `{measure, at, expected}` with `gain db phase` at frequency
`at`, or `f3db f3dbhigh fpeak bandwidth q`). Without a tolerance 2 percent of the expected value is allowed.

Golden corpus `golden-ac` (21 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP;
`tests/golden/ac.test.mjs` also checks the engine against closed forms (RC corner, series resonance, Q, coil power triangle,
power factor correction, ideal and coupled transformer, -3 dB of the filters, bandwidth of the band-pass).

## 10. Three-phase systems (phase T)

`THREE_PHASE_SOURCE` and `THREE_PHASE_LOAD` are macros (`engine/three.js`, mirrored by `three_phase.php`): before every analysis
(DC, transient, AC, sweep) they are expanded into ordinary parts and the wires that end on their pins `a b c n` are moved to the
expanded pins. DC, scope and AC therefore need no special code; the expanded parts are `ID_a ID_b ID_c` (source in star),
`ID_ab ID_bc ID_ca` plus winding resistors `ID_rab ...` (source in delta), `ID_ra ID_la ID_ca` (resistor, inductor and capacitor
of a load phase in star) and `ID_rab ID_lab ID_cab` ... (delta). Expanded ids may be used as signals (`v:s_a`, `i:l_ra`).

Source properties: `vline` line voltage in volts RMS (1 to 1000), `frequency`, `sequence` 0 = a-b-c (positive), 1 = a-c-b
(negative), `delta` 0 = star, 1 = delta. Star: three sine sources of peak $\sqrt{2} U_L / \sqrt{3}$ and angles 0, -120, 120
degrees (a-c-b: 0, 120, -120) from the phases to the neutral pin `n`; the line voltages are $U_{ab}$ at +30, $U_{bc}$ at -90 and
$U_{ca}$ at 150 degrees (a-c-b: -30, 90, -150). Delta: three sources of peak $\sqrt{2} U_L$ between a-b, b-c and c-a with the same
line voltages; every winding has 10 uOhm in series, otherwise the loop of ideal sources has no unique solution. The pin `n` of a
delta source is not connected. Load properties: `resistance` (0.1 Ohm to 10 MOhm), `inductance` (H) and `capacitance` (F), 0 =
absent, in series in every phase, and `delta`. A star load has its star point on the pin `n`; if it is not wired the star point
floats (three-wire system, neutral displacement). A delta load ignores `n`. Unbalanced loads are built from single parts.

AC results of a three-phase part `ID` are added to the tables, with the same fields as the other entries: `voltages[ID:a]` phase
voltage (star: line to neutral pin; delta: between two lines, the phase `a` is a-b), `voltages[ID:ab|bc|ca]` line voltages,
`currents[ID:a|b|c]` line currents (source to load direction), `currents[ID:pa|pb|pc]` phase currents, `currents[ID:n]` sum of
the line currents (the neutral current, 0 when below $10^{-7}$ of the largest line current), `powers[ID:a|b|c]` phase powers and
`powers[ID:total]` with $P = \sum P_k$, $Q = \sum Q_k$, $S = \sqrt{P^2 + Q^2}$ (a source reports delivered, a load absorbed
power; values below $10^{-9} S$ are set to 0). Delta: line current $I_a = I_{ab} - I_{ca}$. Verifier signals are
`v:ID:ab`, `i:ID:n`, `p:ID:total` and so on with the usual measures; checks refer to fixed (template) parts.

Meters in an AC circuit (`isAc`) show RMS readings at the frequency of the AC panel (voltmeter, ammeter) and the active power
(wattmeter, Aron connection with two wattmeters) instead of the DC snapshot at time zero.

Golden corpus: 13 three-phase cases in `golden-ac` (11 valid, 2 invalid inputs: balanced star and delta, RL and capacitive loads, delta source, negative
sequence, unbalanced load with and without neutral, two wattmeters, a sweep), one in `golden-tran`; closed forms in
`tests/golden/ac.test.mjs` and `tran.test.mjs` ($U_L = \sqrt{3} U_{ph}$, $I_L = \sqrt{3} I_{ph}$ in delta, $P = \sqrt{3} U I \cos\varphi$,
$W_1 + W_2 = P$).

## 11. Operational amplifier and small-signal AC (phase D)

`OPAMP` (`engine/opamp.js`, mirrored by `opamp_model.php`) has pins `inp` (non-inverting), `inn` (inverting) and `out`; the output is
an ideal voltage source to ground, so the supply pins are not drawn. Properties: `gain` open-loop DC gain (default 1e5),
`gbw` gain-bandwidth product in Hz (1e6), `vpos` and `vneg` output rails (12 and -12 V, `vneg < vpos` or `bad_prop`), `ideal`
(0 or 1). An ideal op-amp has gain 1e9 and no pole and still saturates at the rails. The output has no current limit and no output
resistance; the input draws no current.

States: 0 linear (`vout = A * vd`, `vd = v(inp) - v(inn)`), 1 saturated high (`vout = vpos`), -1 saturated low (`vout = vneg`),
reported in `opamps[ID] = {state: linear | sat_high | sat_low, vd, vout}`. The state is part of the Newton iteration (`updateStates`):
a linear state whose output leaves the rails becomes saturated by the sign of the output; a saturated state whose differential
voltage has the opposite sign returns to linear. Positive feedback (Schmitt trigger) has an unstable linear solution: it is detected
with a unit right-hand side in the op-amp row (the linear state is stable only when the output response is positive) and the output
then goes to the rail given by the sign of `vd`. A saturated state that is inconsistent goes to linear (0) and, if that is unstable, to
the opposite rail. The state is kept between transient steps, which gives the hysteresis of a Schmitt trigger. The solution
is reported as `no_convergence` if the iteration cycles.

Transient: the single pole is a lag on the output, `(vprev + k * A * vd) / (1 + k)` with `k = dt * 2 * pi * gbw / gain`; the
first point (the initial condition) has no lag. With `ic: dc` the integration starts from the DC states of the parts. The first
transient point uses `VNTOL_INIT = 1e-5` instead of `VNTOL` because the capacitor companion conductance at t = 0 is huge and the
junction voltages carry noise of about 1e-6. The saturated state ignores the lag (it behaves as an ideal slew).

AC (small signal): the op-amp is a complex voltage-controlled voltage source, `vout = A / (1 + j f / fp) * vd` with `fp = gbw / gain`.
For circuits with diodes, bipolar and MOS transistors the AC analysis first finds the operating point (`biasPoint`: the DC solution
with all wave amplitudes set to 0) and linearises every nonlinear part there: diode and Zener conductance, BJT `gm`, `gpi`, `go`,
MOSFET `gm`, `gds`. A saturated op-amp in the operating point is reported as `saturated` (the AC panel shows a message), the LED has
no small-signal model and still gives `nonlinear_ac`. The output power of an op-amp (`vout * iout`) is shown like the power of a
voltage source.

Verifier: metric `opamp_state` (value `linear`, `sat_high` or `sat_low`) for a fixed OPAMP part, besides `v`, `i` and `p`.

Golden corpus: 13 DC cases and 3 invalid inputs in `golden-semi`, 4 cases in `golden-tran` (integrator, Schmitt trigger, slew-limited
follower, ideal follower) and 8 in `golden-ac` (inverting and non-inverting sweeps, open-loop corner, common emitter with and without
the emitter capacitor, diode dynamic resistance, MOSFET common source); closed forms in `tests/golden/opamp.test.mjs`
(inverting and non-inverting gain, finite-gain formula, saturation, Schmitt thresholds, integrator slope).

## 12. Fault injection, hidden values, prediction and diagnosis (phase E)

A node may carry `fault` and `hidden`; `circuit.meta` may carry `predict` and `diagnose` (the starting circuit of a question) and
`predictions` and `diagnosis` (the answer of a student).

Fault. `fault: {kind: 'open' | 'short' | 'drift', pin?, pin2?, factor?}`. It is applied by `applyFaults()` (JS) and `faults::apply()`
(PHP) on a copy of the circuit before the three-phase macros are expanded, so every analysis (DC, transient, AC, bias point) sees it.
The `fault` key stays in the nodes, the drawing of a student does not mark it (a question author sees a dashed outline and the text
"Fault: ...").

- `open`: a two-terminal part (resistor, lamp, fuse, switch, LED, diode, Schottky, Zener, capacitor, inductor) becomes an open switch
  on the same pins (the second pin of a diode, LED or Zener is `k`, which is renamed to `b`). Any other part (potentiometer, bipolar and
  MOS transistors, sources) gets an open switch `ID_open` between the pin and the wires that end on it; the pin is the second pin
  of the part unless `pin` is given. The terminals therefore stay on the board net, and a meter wired to them reads the voltage
  across the broken part. The results of an analysis then contain the extra id `ID_open` for a part of the second kind.
- `short`: a wire `ID_fault` joins `pin` (default the first pin) and `pin2` (default the next pin that is not `pin`). Not allowed for
  VOLTAGE_SOURCE and WAVE_SOURCE (a loop of ideal sources).
- `drift`: the main value is multiplied by `factor` (0.01 to 100) and kept inside the range of the property. Values: resistance of
  resistor, potentiometer and lamp; capacitance; inductance; voltage of a source; amplitude of a wave source; `vz` of a Zener; `vf` of
  an LED. Not allowed for other parts.
- Validation error `bad_fault`: unknown kind, a type that cannot have this fault, unknown pin, `pin2` equal to `pin`, factor outside the
  range or not a number. One fault per node.

Hidden values. `hidden: true` shows a question mark instead of the value on the drawing and removes the value fields of the
inspector for a student; a question author always sees them. The editor locks a hidden part. Meters and the analysis table still show
what a measurement gives.

Prediction. `meta.predict = [{id, label, node, metric, unit}]` with metric voltage, current, power, resistance or pin_voltage. The
student enters `meta.predictions[id]` (a number) and may press Compare, which shows the simulation of the current circuit and
the difference in percent. The check `predict` (qtype) grades the estimates against the server's own simulation of the answer circuit
(default tolerance 5 percent); the expected value is never stored in the question.

Diagnosis. `meta.diagnose = {parts?: [ids]}` shows two selects, the part and the kind (`open`, `short`, `high`, `low`). The student's
choice is `meta.diagnosis = {part, kind}`. A drift factor above 1 is `high`, below 1 is `low`. The check `diagnose` needs exactly one
part with a fault in the starting circuit; the right part with the right kind scores 1, the right part with a wrong kind scores 0.5
when the check has `partial`.

Integrity. The verifier treats a template part with `fault` or `hidden` like a locked part (type, properties and fault must be
unchanged), and rejects an answer with a `fault` that the template does not have for the same id (`error_fault_forged`).

Limits. The starting circuit with its fault is sent to the browser as data (the meters need it to simulate), so a student who reads the
page source can see the fault; the grade does not depend on the browser, but a fault-finding question is not secret against that.
Three-phase parts and op-amps accept faults too (section 12a).

Golden corpus: `golden-fault`, 22 simulations and 8 invalid inputs (divider with every kind of fault, source drift and its clamp,
open source, open LED, shorted diode, transistor with open base or shorted collector-emitter, potentiometer with open wiper,
inverting amplifier with open or drifted feedback resistor, open input pin and shorted inputs);
hand calculations, the transient and AC use of a fault are in `tests/golden/fault.test.mjs`.

### 12a. Faults on three-phase parts and op-amps (1.0.0)

Pins: OPAMP `inp`, `inn`, `out` (open default `inn`, short default `inp` to `inn`); THREE_PHASE_SOURCE and THREE_PHASE_LOAD
`a`, `b`, `c`, `n` (open default `b`, short default `a` to `b`). The fault is applied before the three-phase macros are
expanded, so a wire that ends on a faulty pin is moved to the open switch and the macro sees the pin as usual.

- Three-phase load: `open` on a line pin removes that line (the other two phases are in series across the line voltage when there is
  no neutral wire); `short` joins two line pins; `drift` multiplies the resistance of every phase (0.1 Ohm to 10 MOhm).
- Three-phase source: `open` and `drift` (of `vline`, 1 V to 1000 V) only. `short` is rejected with `bad_fault`. Shorting two
  lines of the load is allowed; if the source is an ideal star source the analysis answers `short_circuit`.
- Op-amp: `open` on an input pin inserts the open switch `ID_open` and a leak resistor `ID_leak` of 1 GOhm from the op-amp pin to
  the first GROUND node, so the floating input has a DC path (without it the matrix is singular); it then sits near 0 V. `open` on
  `out` has no leak. `short` of the inputs forces them to the same potential. Drift is not defined for an op-amp.
- The inspector offers `open`, `short` (not for sources) and `drift` (loads and sources only) with the default pin; the question
  builder and the `diagnose` check treat these parts like any other part that can fail.

## 13. Voltage regulators and transformers in transient analysis

### Regulator

`engine/regulator.js`, mirrored by `regulator_model.php`. Properties: `vout` (5; -30..30 V, magnitude at least 1 V, negative for
a 79xx part), `vdrop` (2, 0..10 V), `iq` (0.005, 0..0.1 A) and `ilim` (1.5, 0.001..10 A). The output current $I_o$ flows from
`in` to `out` through one branch row; the quiescent current `iq` flows from `in` to `gnd` unless the regulator is off. With
$s$ the sign of `vout`, the states are:

| State | Branch equation | Leaves the state |
|---|---|---|
| `off` | $I_o = 0$ | the input minus `vdrop` rises above the output voltage and above 0 |
| `regulating` | $V_{out} - V_{gnd} = $ `vout` | to `dropout` when the input minus `vdrop` falls below |`vout`| |
| `dropout` | $V_{out} - V_{in} = -s$ `vdrop` | to `regulating` when there is room again |
| `limit` | $I_o = s$ `ilim` | when the output voltage rises above what the input allows |

All comparisons are made on values multiplied by $s$, with a tolerance of 1e-6. A conducting regulator goes to `limit` when
$I_o$ exceeds `ilim`, and to `off` when the current reverses or the input minus `vdrop` becomes negative. States are iterated
together with the LED, fuse, op-amp and Newton states; all regulators start `off`. Results: `regulators[id]` = `state`, `vin`,
`vout` (both against `gnd`) and `iout`; `voltages[id]` is the output voltage, `currents[id]` is $I_o$ and `powers[id]` the
dissipated power. AC analysis uses the state at the bias point: a regulating part holds the output (zero AC output
impedance), a part in dropout passes the input ripple. Faults: `open` only (pins `in` and `out`). Ripple rejection, line and
load regulation and thermal protection are not modelled.

Verifier: metric `regulator_state` (value `off`, `regulating`, `dropout` or `limit`).

### Transformer in transient analysis

The coupled model integrates $v_1 = L_1 i_1' + M i_2'$, $v_2 = M i_1' + L_2 i_2'$ (same $L_2$ and $M$ as in section 9) with the
selected method; for a step $h' = h/2$ (trapezoidal) or $h$ (backward Euler) it is a Norton equivalent with
$g = h' / (L_1 L_2 - M^2)$, $g_{11} = g L_2$, $g_{22} = g L_1$, $g_{12} = -g M$. Pins `s1` and `s2` of a coupled transformer have an
extra leakage of 1e-8 S to ground, so that a secondary feeding only blocked diodes still converges. The ideal model is a
branch row with $V_1 = n V_2$ and $i_2 = -n i_1$; it also passes DC, which a real transformer does not. Initial winding
currents are zero, or those of the DC operating point with `ic` `dc`. Signals of the secondary: `v:ID:s`, `i:ID:s`, `p:ID:s`.

Golden corpus `golden-power` (17 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

## 14. Real generator, temperature, coil geometry and autotransformer

`engine/parts.js`, mirrored by `part_models.php`.

| Type | Pins | Properties (default, range) | Model |
|---|---|---|---|
| `BATTERY` | `p`, `n` | `emf` (9, 0..100 V), `rint` (1, 0.001..10000 ohm) | $V_p - V_n$ = `emf` - `rint` * $I$, with $I$ delivered at `p`. In AC and for an ohmmeter only `rint` remains. Faults: `open`, and `drift` of `rint`; no `short`. |
| `RESISTOR` | | `alpha` (0, -0.1..0.1 1/degC), `temp` (20, -50..500 degC), `beta` (0, 0..10000 K) | With `beta` = 0: $R = R (1 + alpha (t - 20))$. With `beta` above 0 (NTC): $R = R exp(eta (1/T - 1/298.15))$, `resistance` being the value at 25 degC. The result must lie in 1 mOhm to 1 GOhm. |
| `INDUCTOR` | | `turns` (0, 0..100000), `area` (1e-4, 1e-8..1 m2), `length` (0.1, 0.001..10 m), `mur` (1, 1..100000) | With `turns` above 0: $L = mu_0 mu_r N^2 A / l$ replaces `inductance`. The result must lie in 1e-12 to 1000 H. |
| `AUTOTRANSFORMER` | `a`, `tap`, `b` | `l` (1, 0.001..100 H), `ratio` (2, 1.01..100), `k` (0.999, 0.01..0.9999), `ideal` (0) | One winding of inductance `l`; `ratio` $n$ is the whole winding to the part between `tap` and `b`. Solved as the transformer of sections 9 and 13 with windings `a`-`tap` and `tap`-`b`, $L_1 = l (1 - 1/n)^2$ and ratio $n - 1$. Readings: `ID` is the series part, `ID:s` the common part. In DC the winding is a wire. |

Temperature and geometry are turned into a plain resistance or inductance before faults are applied, so a drift fault
multiplies the resulting value. The resistor materials of the inspector are `Cu` (alpha 0.0039), `Al` (0.004), `NTC`
(beta 3950) and `PTC` (alpha 0.05).

Golden corpus `golden-parts` (22 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

## 15. Dependent sources

`engine/dependent.js`, mirrored by `dependent_sources.php`. Pins `cp`, `cn` (control) and `p`, `n` (output).

| Type | Property (default, range) | Model |
|---|---|---|
| `VCVS` | `gain` (10, -1e6..1e6) | $V_p - V_n$ = `gain` $(V_{cp} - V_{cn})$; the control pins draw no current. |
| `VCCS` | `gm` (0.01, -1000..1000 S) | The current `gm` $(V_{cp} - V_{cn})$ flows from `p` through the source to `n`. |
| `CCCS` | `beta` (100, -1e6..1e6) | `cp`-`cn` is a short that senses the current $I_c$; `beta` $I_c$ flows from `p` through the source to `n`. |

Readings: the voltage $V_p - V_n$, the current from `p` through the source to `n` and their product (negative when the
source delivers power). The sources are linear and work in DC, transient and AC analysis; an ohmmeter leaves them active.
Fault injection is not defined for them.

Golden corpus `golden-dependent` (12 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

## 16. DC sweep and characteristics

`engine/dcsweep.js`, mirrored by `dcsweep_simulator.php`. Settings: `source`, `start`, `stop`, `step` and optionally
`param` = {`id`, `values`}.

| Part that can be stepped | Quantity | Range |
|---|---|---|
| `VOLTAGE_SOURCE` | `voltage` | 0..100 V |
| `CURRENT_SOURCE` | `current` | 0..10 A |
| `POTENTIOMETER` | `position` | 0..1 |
| `BATTERY` | `emf` | 0..100 V |

- The values are `start + k step` for k = 0 .. floor((stop - start) / step + 1e-9), rounded to 12 decimals and kept inside
  the range. At most 2000 points; the step has the sign of `stop - start`. Errors: `bad_sweep`, `too_many_points`.
- `param` names another part of the same kind of list with 1 to 10 values; every value gives one curve.
- Each point is a DC operating point (sections 4, 7 and 11). Its states (fuses, LEDs, op-amp and regulator regions,
  junction voltages) are the starting states of the next point, so a blown fuse stays blown and a comparator keeps its
  hysteresis. A point that fails is solved once more from fresh states; if it still fails the sweep ends with that status.
  Every curve starts from fresh states.
- Signals: `x` (the stepped quantity), `v:ID`, `i:ID`, `p:ID`, `n:ID:PIN` (pin voltage) and `semi:ID:KEY`.
- Measurements on y(x), interpolated linearly, using the first place that matches: `at` (y where x = at), `slope` (dy/dx
  there), `crossing` (x where y = level), `min`, `max`. A value that does not exist on the curve is null.
- The settings of the characteristic panel are stored in `meta.dcsweep` (also `x`, up to four `y`, `logy` and `load` =
  {`v`, `r`}); the measurement table in `meta.table` = {`columns`: signals (up to 6), `rows`: [{`set`: value by part id,
  `values`}] (up to 100)}. `set` holds source values, potentiometer positions and switch positions at the time of the reading.

Golden corpus `golden-sweep` (23 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

## 17. Junction field-effect transistors and the diode test

`NJFET` and `PJFET`, pins `g`, `d`, `s`. Properties: `idss` (0.003 A, 1e-5..1), `vp` (pinch-off voltage with the sign of
the data sheet: -2 V, -20..-0.1 for N; 2 V, 0.1..20 for P), `lambda` (0.01, 0..0.5), `is` (gate junctions, 1e-14 A). The
P-channel part is the N-channel one with all voltages and currents mirrored.

- Channel (Shichman-Hodges): the square law of the MOSFET of section 7 with threshold $V_P$ and $k = 2 I_{DSS} / V_P^2$,
  so $I_D = I_{DSS} (1 - V_{GS}/V_P)^2 (1 + \lambda V_{DS})$ in saturation; symmetric in drain and source.
- Gate: two diodes ($n$ = 1, 27 C) from gate to source and from gate to drain; a forward biased gate draws current.
- Newton: junction voltages $V_{GS}$ and $V_{GD}$; above the critical voltage limited like a junction, otherwise in steps of
  at most 1.5 V.
- Results: `semis[id]` = `id ig vgs vds region` (`cutoff`, `ohmic`, `saturation`), voltages in N-channel polarity;
  `voltages` is $V_{DS}$ and `currents` $I_D$ (current into the drain). Small-signal AC uses the derivatives at the
  operating point. Faults as for the MOSFET.

**Diode test.** `OHMMETER` has `mode` 0 (resistance, section 5) or 1 (diode test). In mode 1 every source is set to zero
(voltage, current, EMF, amplitude and offset), a test source of 3 V behind 2 kOhm (1.5 mA in parallel with 2 kOhm) is
connected to `p` and `n` and the circuit is solved with its semiconductors and LEDs. `resistances[id]` then holds the
voltage across the pins in volts (3 decimals), or null (shown as OL) above 2.5 V or when the circuit cannot be solved.

Golden corpus `golden-jfet` (22 cases) is compared with tolerance 1e-9 + 1e-5 relative between JavaScript and PHP.

## 18. Thyristor, triac and diac

Triggered state models in engine/thyristor.js (PHP: qtype_electrolablocal	hyristor_model), solved in the same state loop
as the LEDs and fuses.

| Type | Pins | Properties (defaults) |
| --- | --- | --- |
| `SCR` | `a`, `k`, `g` | `igt` 0.2 mA, `ih` 5 mA, `vbo` 400 V, `vt` 1 V, `ron` 0.05 Ω, `vgt` 0.7 V, `rg` 50 Ω |
| `TRIAC` | `mt1`, `mt2`, `g` | `igt` 5 mA, `ih` 10 mA, `vbo` 600 V, `vt` 1.1 V, `ron` 0.05 Ω, `vgt` 0.7 V, `rg` 50 Ω |
| `DIAC` | `a`, `b` | `vbo` 32 V, `dv` 5 V, `ih` 1 mA, `ron` 10 Ω |

- Gate diode (SCR: g to k; TRIAC: g to mt1, both directions): open below `vgt`, above it `vgt` in series with `rg`.
- Blocking main path: 100 MΩ. Conducting: `vt` (diac: `vbo - dv`) in series with `ron`, in the direction it turned on.
- SCR turns on with a forward voltage and a gate current of at least `igt`, or at `vbo` forward.
- TRIAC turns on at `vbo` in either direction, or with |Ig| >= `igt` in quadrants I to III (not with a negative mt2
  voltage and a positive gate current). DIAC turns on at `vbo` in either direction.
- A conducting part turns off when its current in the direction of conduction falls below `ih`. This is checked only after
  all other states have settled. A part that dropped out is not turned on again in the same direction within one solve.
- DC starts with every part blocking. In a transient run the state carries over from step to step, so latching shows there.
  Turn-off is detected at the end of a step: with a large `dt` the current can reverse for part of a step.
- AC analysis reports `nonlinear_ac`. An ohmmeter treats the parts as blocking.
- Result `thyristors[ID] = {state: on|off, ia, ig, vak}`; `voltages` and `currents` are the main path (triac: mt2 to mt1).
- Golden corpus: tests/fixtures/golden-thy.

## 19. Optoelectronic parts

The illuminance `lux` (0 to 10000 lx) is a property of each part that a student may change, like the position of a
potentiometer.

| Type | Pins | Properties (defaults) |
| --- | --- | --- |
| `LDR` | `a`, `b` | `r10` 10 kΩ, `gamma` 0.7, `rdark` 1 MΩ, `lux` 100 |
| `PHOTODIODE` | `a`, `k` | `is` 2 nA, `n` 1.5, `temp` 27, `maxCurrent` 0.1 A, `s` 70 nA/lx, `lux` 100 |
| `PHOTOTRANSISTOR` | `c`, `e` | `is`, `bf` 400, `br`, `va`, `temp`, `s` 5 nA/lx (base), `lux` 100 |
| `OPTOCOUPLER` | `a`, `k`, `c`, `e` | `vf` 1.2, `rOn` 15, `maxCurrent` 50 mA, `ctr` 1, `is`, `bf` 300, `br`, `va`, `temp` |

- LDR: R = r10 (lux / 10)^-gamma, at most `rdark` (also at 0 lx), at least 0.1 Ω.
- PHOTODIODE: the diode of section 4 plus the current s·lux from `k` to `a`; it works reverse biased and as a source.
- Before an analysis (after the faults) the other three are replaced by ordinary parts. LDR: a `RESISTOR` with the same
  id. PHOTOTRANSISTOR: an `NPN` with the same id and a current source `ID.ph` of s·lux from emitter to base.
  OPTOCOUPLER: an `NPN` with the same id, an `LED` `ID.led` and a `CCCS` `ID.f` that drives ctr / bf times the LED current
  into the base. The results of a transistor are those of the part; the LED side of an optocoupler reads as `ID.led`.
- All grounds are one node. The side of an optocoupler without a ground symbol floats.
- AC analysis of an optocoupler reports `nonlinear_ac` (it contains an LED).
- Faults: `open` and `short` for LDR, photodiode and phototransistor.
- LED colour models (inspector): red 1.8 V, yellow 2.0 V, green 2.1 V, blue 3.0 V, white 3.1 V, infrared 1.2 V.
- Golden corpus: tests/fixtures/golden-opto.

## 20. Logic gate with voltage levels

`LOGIC_GATE`, pins `a`, `b`, `y`: `kind` 0 NOT (only `a`), 1 AND, 2 OR, 3 NAND (default), 4 NOR, 5 XOR, 6 XNOR;
`family` 0 74HC (default), 1 74LS, 2 4000; `vcc` 5 V (74HC 2 to 6, 74LS 4.5 to 5.5, 4000 3 to 15). There are no supply
pins; all voltages are against ground.

| Family | VIL / VIH | VOL / VOH (open output) | Output resistance low / high | Inputs |
| --- | --- | --- | --- | --- |
| 74HC | 0.3 vcc / 0.7 vcc | 0 / vcc | 50 / 50 Ω | draw no current |
| 74LS | 0.8 / 2.0 V | 0.25 V / vcc - 1.6 V | 25 / 120 Ω | 11.5 kΩ to vcc (an open input reads high) |
| 4000 | 0.3 vcc / 0.7 vcc | 0 / vcc | 400 / 400 Ω | draw no current |

- Every input has a logic level that starts at 0, changes at VIH (to 1) or VIL (to 0) and is kept in between, so a
  transient run shows hysteresis. In the state loop one gate per pass takes over new levels, in the order of the nodes.
- A loop without a stable state (an inverter fed by itself) ends after the iteration limit with the last solution.
- Results: `voltages` and `currents` are those of the output; `gates[ID] = {inputs, output, vout}`, where an input is
  `0`, `1` or `x` (between the thresholds).
- AC analysis reports `nonlinear_ac`. There is no propagation delay.
- Golden corpus: tests/fixtures/golden-logic.

## 21. Measuring instruments

**Voltmeter and ammeter.** `display` 0 digital (default) or 1 analog (a needle, used when a range is set), `range` 0 to
1000 (0 = not set, default), `class` 0.05 to 5 (default 1.5), voltmeter `rv` 0 to 1e9 Ω (0 = ideal, default), ammeter `ri`
0 to 1000 Ω (default 0). The internal resistances are part of the DC, transient and AC analyses. With a range, DC results
carry `meters[ID] = {range, class, absError, relError, over}`: absError = class * range / 100 in V or A, relError =
100 * absError / |reading| in percent (null for a zero reading), over when |reading| > range.

**Capacitors.** A DC run with `run.stored` adds `charges[ID] = C U` and `energies[ID] = C U² / 2`. The DC solution does not
know how empty capacitors in series share a voltage (the node between them floats); a transient run from zero does. A
circuit with `meta.readings = "tran"` shows on the drawing the values at the end of its oscilloscope run.

**LCR meter.** `LCR_METER`, pins `p`, `n`, test frequency `f` 1 to 1e7 Hz (default 1000). It draws no current in DC and
transient runs. Its reading (`run = {type: "lcr", id}`) switches every source of the circuit off (a voltage source becomes
a short, a current source open), applies a sine of 1 V and frequency f to the pins and takes Z = V / I. Result:
`{status, frequency, r, x, mag, deg, capacitance, inductance}` as a series equivalent: capacitance = -1 / (ω x) for x < 0,
inductance = x / ω for x > 0, both null when |x| <= 1e-6 |Z|. `status` is `open` when no current flows. Parts without a
small-signal model give `invalid` / `nonlinear_ac`; an id that is not an LCR meter gives `invalid` / `bad_ac`.

**Frequency counter.** `FREQ_COUNTER`, pins `p`, `n`, gate time `gate` 0.001 to 100 s (default 0.1). It draws no current.
A transient run adds `counters[ID] = {count, frequency, resolution}`: count = rising zero crossings of its voltage in the
last gate time of the run, frequency = count / gate, resolution = 1 / gate; count and frequency are null when the run is
shorter than the gate time. A signal that does not cross zero is not counted.

- Golden corpus: tests/fixtures/golden-instr.

## Junctions

`JUNCTION` (pin `n`) is a point where wires branch. It has no properties and no equations: the wires on its pin are one
net, as with any pin. It does not count as a part in `max_parts`, `allowed_parts` and `forbidden_parts`.

A wire may carry `waypoints`, a list of `{x, y}` corners from its `from` end to its `to` end. They change only the
drawing: solvers and grading ignore them.
