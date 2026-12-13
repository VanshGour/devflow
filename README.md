# DevFlow — Engineering Project Management Platform

[![DevFlow CI](https://github.com/VanshGour/devflow/actions/workflows/ci.yml/badge.svg)](https://github.com/VanshGour/devflow/actions/workflows/ci.yml)

A real-time engineering project management platform (inspired by Linear / Jira) built with **Java 21+, Spring Boot 3.3, PostgreSQL, Redis, WebSockets (STOMP), React, TypeScript, Tailwind CSS, and Docker**.

## Standout Features
- **Real-time Kanban & Activity Sync**: STOMP WebSockets (`/ws`) backed by Redis Pub/Sub (`devflow:events`) broadcast task moves, edits, comments, and GitHub PR events across connected clients in real time.
- **Role-Based Access Control (RBAC)**: JWT authentication with `ADMIN`, `MANAGER`, and `DEVELOPER` roles enforced via Spring Security (`@PreAuthorize`).
- **Sprint Planning & Kanban / List / Calendar Views**: Plan sprints, move tasks from Product Backlog to active sprints, drag-and-drop Kanban cards across `To Do`, `In Progress`, `Review`, and `Completed`, or switch to List & Calendar views.
- **My Activity, Working Time Heatmap & Live Timer**: 35-day activity heatmap (`0h`, `>2h`, `>4h`, `>8h`), live Inbox activity feed, unread notifications bell, and persistent focus timer.
- **Team Productivity Analytics**: Cached Spring Boot analytics computing sprint burndown, sprint velocity, GitHub PR throughput, and per-engineer contributions.
- **GitHub Integration**: Link PRs/commits directly to tasks or receive GitHub `push` / `pull_request` webhooks (`/api/github/webhook`, optional HMAC `X-Hub-Signature-256`) that auto-link issue keys like `DEV-104`.

## Architecture
```text
React + TypeScript (Vite / Nginx)
   ├── REST (/api/**)  ──▶ Spring Boot 3.3 + Spring Security JWT + RBAC
   └── WS   (/ws)      ──▶ STOMP Broker ◀──▶ Redis Pub/Sub (docker profile)
                                  │
                                  ▼
                         PostgreSQL 16 (docker) / H2 (local dev)
```

## Quick Start with Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
- Frontend UI: `http://localhost:5174`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432` (`devflow` / `devflow_secret`)
- Redis: `localhost:6379`

## Local Development (No Docker Required)
1. **Start Backend** (uses embedded H2 in PostgreSQL compatibility mode):
   ```bash
   cd backend
   mvn spring-boot:run
   ```
2. **Start Frontend** (`http://localhost:5174`, proxies `/api` and `/ws` to `:8080`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Demo Accounts (Password: `devflow123`)
| User | Email | Role |
|---|---|---|
| Alex Johnson | `alex@devflow.io` | `ADMIN` |
| Daniel Kim | `daniel@devflow.io` | `MANAGER` |
| Anna Volkova | `anna@devflow.io` | `DEVELOPER` |
| Marcus Chen | `marcus@devflow.io` | `DEVELOPER` |
