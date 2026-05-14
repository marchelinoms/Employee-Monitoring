# Employee Monitoring Platform

Production-ready starter workspace for a WFH attendance and employee monitoring application.

## Stack

- Backend: NestJS-style TypeScript service structure
- Frontend: React + Vite + TypeScript
- Database target: embedded SQL.js for local development, optional SQL Server for external environments
- Auth: JWT access token and refresh token
- Infra: Docker Compose baseline for local development

## Product Scope

- Employee login
- Employee attendance submission with timestamp capture and photo proof
- Employee attendance history
- HR/Admin employee master CRUD
- HR/Admin attendance monitoring view

## Workspace Layout

- `backend`: API service and domain modules
- `frontend`: web application
- `infra`: containerization assets
- `docs`: architecture and delivery notes

## Requirements

- Node.js 20+
- npm 10+
- Docker Desktop only if you want to run SQL Server locally

## Getting Started

1. Copy `.env.example` to `.env` at the repository root and inside `backend` as needed.
2. Install dependencies with `npm install --workspaces`.
3. Run backend with `npm run dev --workspace backend`.
4. Run frontend with `npm run dev --workspace frontend`.

## Database Modes

- Local development defaults to `DB_TYPE=sqljs`, which stores data in `backend/.data/employee-monitoring.sqlite` and requires no external database service.
- To use SQL Server instead, set `DB_TYPE=mssql` and provide `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`.
- Docker Compose remains optional for containerized services; if you run the backend container against SQL Server, set `DB_TYPE=mssql` in that environment.

## Default Local Accounts

- The backend seeds local development data on boot by default.
- Admin login: `admin@local.test` / `Admin123!`
- Employee login: `employee@local.test` / `Employee123!`
- Set `SEED_ON_BOOT=false` if you want to disable automatic local seeding.

## Current Status

Dependencies install successfully, the workspace builds, and local development now boots without requiring SQL Server.
