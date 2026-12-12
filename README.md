# Digital Electronics Virtual Workbench

A browser-based, 2D digital electronics practical workbench. No installation, server or internet connection needed.

## Run

1. Extract the ZIP.
2. Open the `digital_electronics_virtual_lab` folder.
3. Double-click `index.html` (Chrome, Edge or Firefox).

## Structure

```text
digital_electronics_virtual_lab/
├── index.html
├── css/style.css
├── js/semiconductors.js   diodes, BJTs, MOSFETs, potentiometer: parts, symbols, device models
├── js/analog.js           passive parts, sources, instruments, op-amp ICs, transient solver (MNA + Newton)
├── js/digital_ics.js      additional digital ICs, IC information texts
├── js/display.js          7-segment displays, logic analyzer
├── js/experiments.js      practical experiments, learning mode, checks, report
├── js/project.js          theme, fit, auto-routing, SVG/PNG export, netlist, lists
├── js/app.js              board, wiring, digital simulator, UI
├── mod99_counter.json
└── README.md
```

## Features

- 2D trainer board. +5 V, GND and Clock are parts you add from the library (all +5 V parts share one rail, likewise GND), supply ON/OFF, short-circuit warning.
- ICs: 7400, 7402, 7404, 7408, 7410, 7411, 7420, 7421, 7432, 7486, 74153, 74138, 7474, 7490, 74191 (pinouts entered from datasheets; verify against your datasheet).
- Logic switches and LEDs; manual pulse and auto clock (1/2/5 Hz).
- Free wire routing: click pin, click empty board for bends, click destination pin. Drag bends, double-click a wire to add a bend, double-click a bend to remove it. Crossing wires never connect. To join wires, Shift+click an existing wire (or turn on the Junction tool, key J) to start a wire from it, or click an existing wire while drawing to end on it; a white dot marks the junction and double-clicking it removes it.
- Net-based simulation (gates, mux, decoder, D flip-flop, 7490, 74191), floating-input and missing-power warnings.
- Undo/redo, zoom/pan, clear wires, reset, save/load (browser storage), AND-gate demo.
- Export JSON / Import JSON: download or copy the circuit, or paste/choose a file to load it back. Older files that used the fixed terminals are converted to supply parts automatically.

## Analog and instruments

- Library is split by function: gates, multiplexer/decoder, counters, flip-flops, op-amp ICs (741, LM358, LM324), passive components, sources, instruments, inputs/outputs.
- Resistor, inductor, capacitor: select the part and type any value in the Inspector (4.7k, 10u, 100n, 1meg).
- Function generator: sine / square / triangle / sawtooth, frequency, amplitude, DC offset, duty cycle, output ON/OFF, live preview.
- Dual AC supply (CH1 = +A sin, CH2 = -A sin about COM) and Dual DC supply (+V / COM / -V) for op-amps.
- Digital multimeter: DC V, AC V (RMS), resistance, continuity, DC current (series). Oscilloscope part with CH1/CH2/GND, drawn in the Oscilloscope panel.
- Transient solver: modified nodal analysis, backward Euler for C and L, op-amp with finite gain and supply-rail clipping. Add a GND part as the 0 V reference. Hover a pin to see its voltage.
- Pin rings: orange = output, blue = input, red = power. Wires from an IC output take that IC's colour; select a wire to pick any colour. Wires can cross over ICs.
- Ctrl+D duplicates the selected part. Demos: AND gate, MOD-99 counter, op-amp amplifier, RC filter.

## Semiconductors

- Diodes: 1N4148, 1N4007, Schottky 1N5819, Zener (set Vz), LED (red/green/yellow/blue/white, glows with current), photodiode (light level %). Shockley model with different parameters per diode, reverse leakage, Zener breakdown.
- Transistors: NPN and PNP BJT (Ebers-Moll, set hFE), N-channel and P-channel enhancement MOSFET (square-law model, set Vth and Kp). The Inspector shows live Vbe/Vce/Ic/Ib or Vgs/Vds/Id and the operating region (cutoff, active, saturation, triode).
- Potentiometer: wiper position in % from B (0 %) to A (100 %).
- Solver: Newton-Raphson per time step with junction voltage limiting; a warning appears if it does not converge.
- Demos (More demos menu): half-wave rectifier, Zener regulator, NMOS LED dimmer with potentiometer, BJT LED switch, CMOS inverter.
- Select a wire to highlight its whole net.

### Model limits

No body diode, Early effect, junction or gate capacitance, reverse recovery, temperature effects or noise. MOSFET and BJT parameters are generic, not a specific part number. The Zener uses a simple exponential breakdown. Photodiode is a diode plus a light-controlled current source.

## Helpers

- Red ring on an IC pin = VCC/GND not connected to a supply. Hover any pin for its number, name and live level.
- "Auto-connect IC power" adds +5 V / GND parts and wires to every IC pin that has no connection yet.
- "MOD-99 counter demo" loads two cascaded 7490s with a 7421 reset gate (counts 00 to 98). The same circuit is in `mod99_counter.json` (Import JSON).

## 7490 tips

- Ground R01/R02 and R91/R92 (or drive them). Floating TTL inputs read high, which holds the counter at 0 or 9.
- BCD count: clock to CKA, QA to CKB. MOD-n: feed the outputs that are high at count n into R01 and R02 (e.g. MOD-6: QB and QC).

## Digital ICs, displays and analyzer

- Added: 4077 (XNOR), 74151, 74157, 7447, 7448, 7473, 7476, 74112, 7493, 4017. Selecting an IC shows its pin table, function/truth table, power pins, outputs and datasheet name. Library sections: gates, multiplexers, decoders/display drivers, flip-flops, counters.
- 7-segment displays, common anode and common cathode, 10-pin layout with segment pins A to G and DP (the two COM pins are joined). A segment lights only if its pin level and the COM level are right.
- Logic analyzer part (8 channels) plus the clock; Logic analyzer panel shows the traces against time, with Pause/Resume, window (1/5/10/30 s), frequency and pulse width. Time is the wall-clock time of the simulation.
- Demos: "7490 -> 7447 -> 7-segment counter" and "Logic analyzer: BCD counter" (More demos menu).

## Practical experiments (Experiments button)

- 11 digital experiments (AND, NAND, XOR, universal gate OR from NAND, half adder, full adder, 4:1 multiplexer, 3-to-8 decoder, D flip-flop, MOD-10 counter, MOD-99 counter) and 7 analog experiments (half-wave rectifier, Zener regulator, inverting amplifier, RC low-pass, BJT switch, NMOS switch, CMOS inverter).
- Each has aim, components, theory, procedure, expected output, viva questions and a conclusion. "Report" produces a text report with your observations.
- Learning mode (digital): parts are placed and power is wired; you wire the rest. "Hint" circles the next two pins to join, "Check my circuit" reports missing connections, wrong connections (shorts) and then applies every input combination (or clock pulses) and compares with the truth table. "Show solution" adds the missing wires.
- Analog experiments load a reference circuit; "Measure" runs the real solver and reports peak values, gain, drop, operating region.

## Project tools

- Export / reports menu: netlist, component list, connection list, circuit image (SVG, PNG), experiment report; Export JSON / Import JSON as before.
- Dark / light theme, Fit button and zoom percentage, Auto-route toggle (wires drawn without bends get a Z-shaped orthogonal route), Pause analog / Step.

### Digital model limits

7447/7448: inputs 10 to 15 give blank outputs and the RBO output is not modelled. JK flip-flops are modelled as falling-edge sampled (master-slave data lock-out is not modelled). CMOS ICs assume a 5 V supply and TTL-compatible levels. No propagation delays, no X/Z logic states (a floating input is read as 1 and reported). Pinouts are entered from the standard datasheet layouts as known to the author: please verify against your datasheet.

## Not yet implemented

4026 (pinout could not be verified), tabbed right panel, multi-select and group move, right-click menu, snap-to-grid option, breadboard area and push button, DIP switch bank, extra power terminals, oscilloscope time/div and voltage/div controls, saving several named projects, propagation delays, op-amp bandwidth limit, remaining experiments of the original list (demultiplexer, encoder, SR/JK flip-flop, sequence detector, rectifiers other than half-wave, clippers, clampers, integrator, differentiator and others).

## Editing

- Appearance: `css/style.css`
- Digital IC definitions: the `IC` table in `js/app.js` and `NEWIC` in `js/digital_ics.js`; wiring, digital simulation (`ev()`) and rendering: `js/app.js`
- Analog and device models: `js/analog.js`, `js/semiconductors.js`
- Layout: `index.html`
