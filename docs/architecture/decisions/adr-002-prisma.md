# ADR 002: Prisma for data access

## Status
Accepted

## Context
We need a safe and predictable way to access Postgres from TypeScript.

## Decision
Use Prisma as the ORM and repository implementation.

## Consequences
- Type-safe queries and generated client.
- Migrations tracked in `backend/prisma/migrations`.
- Prisma repositories wrap the generated client.
