---
title: 'IoT Platform'
seoTitle: 'Industrial IoT Platform for Modbus TCP & MQTT'
description: 'Self-hosted platform that connects industrial devices over Modbus TCP and MQTT, collects their telemetry and serves it through a FastAPI REST API.'
alt: 'Illustration of a central IoT hub connected to icons of devices and services'
imgPath: "../../assets/iot_platform_img.jpg"
gitlab: "https://github.com/JanKse/iot_platform"
date: 2024-12-14
tags: 
    - 'FastAPI'
    - 'React'
    - 'TanStack'
    - 'MongoDB'
    - 'PostgreSQL'
    - 'MQTT'
    - 'Modbus'
---

## Overview
A self-hosted platform for managing industrial IoT devices over **Modbus TCP** and **MQTT**. The system connects registered devices, collects their telemetry at regular intervals, and makes it available over a REST API.

## Technical Details
The backend is built on the **FastAPI** framework, providing high-performance asynchronous API endpoints. **Pydantic** handles payload validation and automatic OpenAPI/Swagger documentation generation. Core API capabilities include listing devices, connecting and disconnecting them, and reading stored measurements.

The persistence layer uses a hybrid database approach:

- **PostgreSQL** (with asyncpg driver):
    - Device metadata
    - Connection settings and device status

- **MongoDB** (with Motor driver):
    - Timestamped telemetry data

## Supported Protocols

### Modbus
- TCP transport with asynchronous register reading via `pymodbus`
- Reads holding registers

### MQTT
- Client: **Eclipse Paho** (`paho-mqtt`)
- Structured topic hierarchy: `devices/{device_id}/{measurement}`
- Automatic subscription when a device is connected

## Frontend
The frontend is a prototype with sample data, built with **React** and **TanStack Router**:
- **TanStack Router** — file-based routing with full type safety
- **React Hook Form** and **Zod** — type-safe form handling for device configuration
- **Recharts** — charts for measurements
