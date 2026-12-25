# moodle-filter_electrolab

**Website:** [ElectroLab on CodeLab Edu](https://codelabedu.com/electronics-simulator-moodle) · [playground](https://codelabedu.com/play-electrolab) · [free question packs](https://codelabedu.com/packs)

`filter_electrolab` renders and runs interactive ElectroLab circuits in Moodle text. ElectroLab is the analog electronics and electrical engineering plugin family (`filter_electrolab`, `tiny_electrolab`, `qtype_electrolab`).

Version 1.2.1 (stable) includes 122 built-in exercises across:

- DC networks: voltage and current sources, resistors, potentiometers, SPST/SPDT switches, lamps, fuses, LEDs, voltmeters, ammeters, wattmeters and ohmmeters (Thevenin resistance).
- Semiconductors: diodes, Schottky and Zener diodes, NPN/PNP BJTs and NMOS/PMOS MOSFETs with part-number presets.
- Transients: capacitors, inductors, wave generators, timed switches and a 4-channel oscilloscope with cursors and measurements.
- AC analysis: complex MNA phasors, impedance, power triangle, Bode plots and transformers.
- Three-phase systems: star and delta sources and loads, neutral current, two-wattmeter method and power factor correction.
- Operational amplifiers and small-signal AC analysis of amplifier stages.
- Fault finding: hidden faults (open, short, value drift) on passive, semiconductor, three-phase and op-amp parts, hidden values, predict-then-measure and diagnosis panels.

Embed a circuit in any text that the filter processes:

```html
<div data-electrolab="1" data-preset="voltage_divider"></div>
<div data-electrolab="1" data-mode="readonly" data-circuit='{"schema":"electrolab-v1", ...}'></div>
```

Drag from a wire, or onto a wire, to branch it: a junction (part `JUNCTION`, pin `n`) is put there, and wires are joined again when a branch is deleted.

Wires are routed automatically. To shape one by hand, select it and drag the handles on its segments, or click a pin, click the grid to add corners and finish on a pin or a wire (`Esc` cancels). The corners are stored as `wire.waypoints`; a double click on the wire or *Automatic route* removes them. Where two unconnected wires cross, the horizontal one hops over the other with a small arc.

In the editor `R` and `Shift+R`, a right click or the button in the properties turn a component by 90° (node field `rot`). `F` or *Flip left to right* mirrors it (node field `flip`, applied before the rotation).

Attributes: `data-preset` (any of the 122 preset IDs), `data-circuit` (`electrolab-v1` JSON), `data-mode` (`sandbox` or `readonly`), `data-analyzer="0"` (hide the measurement table), `data-presets="0"` (hide the exercise menu).

Live demo: https://demo.codelabedu.com

Development: `bash devtools/sync-electrolab.sh` from `C:\tsp` (lint, build and install into the WSL Moodle).

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.
