# Requirements

## Functional
- Register, login, and refresh sessions.
- Store and manage a user bank (max 960 items).
- List/search items and monsters.
- Calculate loadouts and upgrade suggestions based on stats and monster.

## Data
- Persist users and bank items in Postgres.
- Ingest OSRS items, monsters, and prices from external sources.

## Non-Functional
- Fast responses for calculator and search endpoints.
- Clear error responses and validation.
- Tests for use-cases and key HTTP routes.
