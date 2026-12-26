---
title: "An Audio Amplifier That Controls Its Own Volume"
description: "A breadboard audio amplifier with closed-loop volume control on an STM32: voltage-controlled gain, power stage, level meter, measurements and debugging."
date: 2025-04-18 20:00:00 +0800
categories: [Projects]
tags: [analog-circuits, stm32, micropython, control]
related: [ureca-research, st-avl-gaze-grounding] # shown under "More work"
mermaid: true
slug: automatic-volume-control-amplifier
facts:
  - { label: Course, value: "NTU EE2073, group project" }
  - { label: My part, value: "Build, test, code, debug" }
  - { label: When, value: "AY2024/25, Semester 2" }
  - { label: Stack, value: "Analog, STM32, MicroPython" }
lead: { path: /assets/img/projects/hardware/avc-amplifier.jpg, alt: "The amplifier on a breadboard, wired to a green controller board, with the speaker leads at the bottom" }
thumb: { path: /assets/img/projects/hardware/avc-amplifier-card.jpg }
---

Music and speech rarely stay at one level. This amplifier listens to its own output and corrects the volume, so a louder or quieter input still plays at the level you set.

It was a group project for EE2073, a course in NTU's School of Electrical and Electronic Engineering. The stage circuits are based on the course lab manual. I worked on all of it with my group: wiring the circuits, taking the measurements, writing the control code and debugging the hardware.

## The system

```mermaid
flowchart TB
  IN[Audio in] --> VCA[Voltage-controlled<br/>amplifier]
  VCA --> PA[Power amplifier]
  PA --> SP[Speaker]
  PA --> VU[Level meter]
  VU --> MCU[STM32<br/>compare with target]
  MCU -- control voltage --> VCA
```

- **Voltage-controlled amplifier** (THAT 2180C and OP275). A control voltage sets its gain, which is what lets software turn the volume up or down.
- **Power amplifier** (LM380N). Drives the speaker.
- **Level meter** (CA3140). Rectifies and smooths the output into a steady voltage the microcontroller can read.
- **STM32 running MicroPython.** Reads the level, runs the control loop and sets the control voltage. A Jupyter Notebook on the PC sets the target and shows the live level.

## The control loop

On every cycle, the code compares the measured level with the target, then moves the control voltage by one fixed step. Too loud, and the gain goes down a step. Too quiet, and it goes up.

The step size is the trade-off. A large step reacts quickly but can overshoot. A small one is smooth but slow to follow sudden changes.

## What we measured

| Stage | Result |
| --- | --- |
| Voltage-controlled amplifier | Gain adjustable from about −46 dB to +23 dB |
| Power amplifier | About 28 to 31 dB from 100 Hz to 50 kHz, against 34 dB in theory |
| Full system | Settles at the target level, with test signals and with music |

A little static remained, caused by noise in the signal.

## What went wrong

- **Wrong gain in the first stage.** The cause was a short between the control input and the divided-down control voltage.
- **Damaged chips.** Too much current destroyed some ICs, so we replaced them one at a time until each stage worked again.
- **Overheating.** The closed-loop circuit ran hot enough that we had to shut it down. It needs better thermal management.
- **Noisy oscilloscope readings.** Better shielding, separate input and output grounds, and signal averaging cleaned them up.

## What I would change

I would replace the fixed step with a PID controller, so the correction is large when the volume is far off and gentle when it is close.
