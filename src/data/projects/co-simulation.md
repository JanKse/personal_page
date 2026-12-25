---
title: 'DIgSILENT PowerFactory Co-simulation'
seoTitle: 'PLC Hardware-in-the-Loop with DIgSILENT PowerFactory'
description: 'Case study: testing real PLC control and protection logic against a simulated power grid (DIgSILENT PowerFactory + ABB AC500 over OPC UA) before it touches real equipment.'
alt: 'Illustration of a simulated power grid with solar panels and pylons connected to a PLC over OPC UA'
imgPath: "../../assets/co-simulation.webp"
gitlab: "https://github.com/JanKse/powerfactory-plc-cosimulation"
date: 2024-12-14
tags: 
    - 'DIgSILENT PowerFactory'
    - 'Mosaik'
    - 'OPC UA'
    - 'ABB AC500'
    - 'Python'
    - 'Co-Simulation'
---

> **Case study at a glance**
> - **Problem:** PLC control and protection logic for power grids could only be validated on real equipment or late on site.
> - **Solution:** A hardware-in-the-loop co-simulation that couples DIgSILENT PowerFactory with a real ABB AC500 PLC over OPC UA, orchestrated by Mosaik.
> - **Result:** About 10 test scenarios (setpoint changes and changes of the grid system) run against the real PLC without touching real equipment. The validated controller is now deployed and running in practice.
> - **My role:** Sole engineer, end to end: architecture, Python adapters for PowerFactory and OPC UA, the PLC controller logic, and the test scenarios.

## The problem
Control and protection algorithms for power grids run on PLCs, but the plant they control is a real electrical grid. Testing that logic against real equipment is expensive, slow and risky, and fault scenarios such as short circuits or line outages can't be safely reproduced on demand. Problems are often found only during commissioning.

## The solution
I built a co-simulation environment that lets the **real PLC** control a **simulated grid**. The **Mosaik framework** couples the professional power system simulator **DIgSILENT PowerFactory** with an **ABB AC500 V3 PLC** over **OPC UA**.

The system has three core components:

1. **DIgSILENT PowerFactory** models the electrical behaviour of the power grid and acts as the controlled plant.
2. **ABB AC500 PLC controller** executes control algorithms and protection logic in real time.
3. **Mosaik framework** orchestrates time synchronization and data exchange between all components.

At each simulation step, the PLC receives measurements from the simulated grid, runs its control and protection logic, and sends setpoints back to PowerFactory.

![Data exchange between PowerFactory, Mosaik and the AC500 PLC over OPC UA](./img_co-simulation/comm_desc.png)

### What I built
- **PowerFactory adapter** on top of the PowerFactory Python API: time alignment with the global schedule and cyclic read/write of grid values.
- **OPC UA adapter** linking the physical AC500 controller to the simulation.
- **Mosaik scenarios** that define network topology, controller parameters and fault cases declaratively, so a new test case needs no hardware changes.

![Hardware-in-the-loop setup for virtual commissioning of the PLC controller](./img_co-simulation/HIL.png)

## The result
- **Safe validation:** real control algorithms are tested against a detailed grid model before on-site deployment.
- **About 10 repeatable scenarios:** setpoint changes and changes of the grid system, re-run on demand without touching hardware.
- **Extensible:** additional simulators or devices plug in through new Mosaik adapters.
- **Deployed in practice:** the controller tested in this environment went on to real-world operation.

## What this means for your project
The same approach works for any PLC or embedded controller whose plant is expensive or dangerous to test on: run the real controller against a simulated process, automate the scenarios, and put them into CI. See [Test Automation & CI/CD](/services/plc-automation/#test-automation).
