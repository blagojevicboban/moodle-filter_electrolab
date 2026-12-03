# Changelog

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
