# Architecture Overview

GearSage is a single-page React app backed by a Fastify API and a Postgres database.

## Backend Layers

- **HTTP routes**: define endpoints and wire controllers.
- **Controllers**: validate input, call use-cases, format responses.
- **Use-cases**: core business logic (auth, bank, items, monsters, calculator).
- **Repositories**: data access (Prisma for DB, external services for prices).

## Key Flows

- **Auth**: register/login/refresh with JWT + httpOnly cookie.
- **Bank**: read/update user bank with a max size of 960 items.
- **Calculator**: load items/monster data and compute loadout upgrades.
- **Data refresh**: scripts ingest OSRS wiki data and prices.

## Data Sources

- Postgres for persisted user + bank data.
- OSRS Wiki APIs for items, monsters, and prices.
