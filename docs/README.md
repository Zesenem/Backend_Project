# GearSage

GearSage is an Old School RuneScape gear optimizer that calculates best loadouts and
cost-efficient upgrades for a given monster and player stats.

## Features
- Register, login, and refresh sessions.
- Manage a bank (import, save, and load).
- Search items and monsters.
- Calculate best loadouts and upgrade suggestions.
- Optional OSRS Wiki price refresh.
- Optional Wise Old Man stats import.

## Tech Stack
- Backend: Fastify, Prisma, Postgres, TypeScript, Vitest.
- Frontend: React, Vite, TypeScript.

## Project Structure
- `backend/src/http`: routes and controllers.
- `backend/src/use-cases`: application logic.
- `backend/src/modules`: domain logic and calculator.
- `backend/src/infra`: data access and external services.
- `frontend/src`: React SPA.
- `docs/`: planning, requirements, and diagrams.

## Setup
### Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run seed
npm run dev
```

Optional data refresh (uses OSRS Wiki APIs):
```bash
npm run data:refresh
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Tests
Backend:
```bash
cd backend
npm test
```

Frontend:
```bash
cd frontend
npm run lint
npm run build
```

## Demo Flow
1. Start backend and frontend servers.
2. Register or log in (Auth modal).
3. Import a bank in the Bank Manager (itemId + quantity per line). Sample file: `docs/demo-bank.txt`.
4. Search and select a monster.
5. Optionally fetch stats from Wise Old Man.
6. Run the calculator to see loadouts and upgrades.
7. Save the bank (logged-in users) and reload to confirm.

## Docs
- `docs/architecture/overview.md`
- `docs/requirements/requirements.md`
- `docs/requirements/user-stories.md`
- Diagrams in `docs/diagrams/`
