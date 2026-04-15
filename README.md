# Interview Prep MS

## Overview

Interview Prep MS is a personal productivity tool for job seekers. It combines a job application tracker, an interview question bank, AI-powered practice mode, cover letter generation, and resume tuning into a single application. Designed for a single user initially, the architecture is multi-user ready.

## Features

- **Job Application Tracker** — Track application status, interview rounds, notes, and store job descriptions
- **Interview Question Bank** — Company-scoped question library with AI-generated suggestions
- **Practice Mode** — Q&A sessions with Claude-powered feedback on your answers
- **Cover Letter Generator** — Streaming AI generation tailored to a specific job description
- **Resume Tuner** — AI-powered JD alignment with diff view to highlight suggested changes

## Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 14 | React framework with App Router |
| TypeScript | Type safety |
| Tailwind CSS | Utility-first styling |
| shadcn/ui | Component library |
| TanStack Query | Server state management |
| Zustand | Client state management |

### Backend

| Technology | Purpose |
|---|---|
| Spring Boot 3.2 | Java application framework |
| Java 21 | Runtime |
| PostgreSQL | Primary database |
| JPA / Hibernate | ORM |
| Flyway | Database migrations |

### AI

| Technology | Purpose |
|---|---|
| Anthropic Claude API (claude-sonnet-4-5) | All AI features |

## Prerequisites

- Node.js 20+
- Java 21
- Docker + Docker Compose
- (Optional) PostgreSQL 15+ if running without Docker

## Quick Start (Docker — Recommended)

```bash
git clone <repo>
cd interview-prep-ms
cp .env.example .env
# Edit .env and add CLAUDE_API_KEY
docker compose up --build
```

Then open http://localhost:3000

## Manual Setup (without Docker)

### Backend

```bash
cd backend
cp src/main/resources/application.properties.example src/main/resources/application.properties
# Edit application.properties with your DB credentials
mvn spring-boot:run
```

Backend runs on http://localhost:8080

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Frontend runs on http://localhost:3000

## Running Both Together

From the project root:

```bash
make dev           # starts both frontend + backend in parallel
make dev-docker    # starts everything via Docker Compose
make stop          # stops all services
```

## Database Migrations

Flyway runs automatically on backend startup. To run manually:

```bash
make db-migrate    # runs pending migrations
make db-reset      # drops and recreates the database (DESTRUCTIVE)
make db-status     # shows migration status
```

## Environment Variables

### Backend (.env or application.properties)

| Variable | Description | Required |
|---|---|---|
| CLAUDE_API_KEY | Anthropic API key | Yes |
| DB_HOST | PostgreSQL host | Yes (default: localhost) |
| DB_PORT | PostgreSQL port | No (default: 5432) |
| DB_NAME | Database name | No (default: interview_prep) |
| DB_PASSWORD | Database password | Yes |
| FILE_STORAGE_PATH | Upload storage path | No (default: ./uploads) |

### Frontend (.env.local)

| Variable | Description | Required |
|---|---|---|
| NEXT_PUBLIC_API_BASE_URL | Java backend URL | Yes (default: http://localhost:8080) |

## Project Structure

```
interview-prep-ms/
├── frontend/          # Next.js application
│   ├── src/app/       # App Router pages
│   ├── src/components/
│   ├── src/lib/       # API client, hooks, types
│   └── src/providers/
├── backend/           # Spring Boot application
│   ├── src/main/java/com/interviewprep/
│   └── src/main/resources/db/migration/  # Flyway SQL files
├── docs/
│   └── implementation-plan/  # Architecture docs
├── docker-compose.yml
├── docker-compose.dev.yml
├── Makefile
└── .env.example
```

## Development Notes

- All Claude API calls go through the Java backend — never directly from the browser
- The app uses a single default user (userId=1) — multi-user auth can be added later
- Resume uploads are stored locally by default; configure `FILE_STORAGE_PATH` to change the location

## API Documentation

Backend API available at http://localhost:8080/swagger-ui.html (when running)
