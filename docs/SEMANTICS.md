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
