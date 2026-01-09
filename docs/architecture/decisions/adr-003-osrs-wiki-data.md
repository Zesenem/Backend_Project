# ADR 003: OSRS Wiki as external data source

## Status
Accepted

## Context
Items, monsters, and prices need to stay aligned with OSRS data.

## Decision
Use OSRS Wiki APIs as the source of truth for items, monsters, and prices.

## Consequences
- Data refresh scripts populate local tables.
- Some calculations rely on cached prices with fallbacks.
