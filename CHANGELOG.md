# Changelog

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
