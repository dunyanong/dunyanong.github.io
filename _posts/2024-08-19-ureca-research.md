---
title: "URECA: A Wireless Motor Drive for Robot Joints"
description: "URECA research at NTU: a simulated wireless power transfer link driving a PMSM with SPWM control for robot joints. President's Research Scholar."
date: 2024-08-19 15:30:00 +0800
categories: [Research]
tags: [wireless-power-transfer, motor-control, simulation]
related: [automatic-volume-control-amplifier, hyundai-camera-obstacle-detection] # shown under "More work"
facts:
  - { label: Award, value: "President's Research Scholar" }
  - { label: Supervisor, value: "Prof. Christopher H. T. Lee" }
  - { label: When, value: "Aug 2024 – May 2025" }
  - { label: Stack, value: "Power electronics, SPWM" }
thumb: { path: /assets/img/projects/ureca/stator-current.jpg, contain: true }
---

Undergraduate research at NTU under the URECA programme, August 2024 to May 2025, supervised by Prof. Christopher H. T. Lee. I was named a **President's Research Scholar** for this work.

## The problem

Robot joints and rotating stages carry power through cables or slip rings. These wear out, limit how far a joint can rotate, and add failure points. The question was whether a permanent-magnet synchronous motor (PMSM) could be powered across an air gap instead.

## The system

I built a simulation model of the full power path:

![The Simulink model of the wireless motor drive](/assets/img/projects/ureca/simulink-model.jpg){: .is-diagram }
_The model in Simulink, from the DC supply on the left to the motor, with the SPWM controller on the right._

- **Wireless power transfer:** inductive coupling with a series–series compensated coil pair.
- **Motor control:** sinusoidal pulse-width modulation (SPWM) on the motor inverter, regulating speed and torque.
- **Testing:** the model was run under no-load and loaded conditions.

![Three-phase stator current over time](/assets/img/projects/ureca/stator-current.jpg){: .is-diagram }
_Simulated three-phase motor current at 400 RPM and a light 0.1 Nm load. It settles into steady sine waves after start-up._

## Reflection

This was my first research project. I didn't contribute much at the start, but it gave me a taste of how research works and sparked my interest in pursuing advanced studies.
