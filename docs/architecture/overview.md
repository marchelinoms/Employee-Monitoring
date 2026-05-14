# Architecture Overview

## Baseline

- Modular monolith backend with explicit domain boundaries
- React frontend with feature-based modules
- MySQL as default operational database
- Photo proof stored outside the relational database

## Planned Domains

- Auth
- Employees
- Attendance
- File Storage
- Audit and Reporting

## Delivery Strategy

Start with a stable monolith that exposes clean module boundaries, then extract to microservices only after operational bottlenecks are observed.