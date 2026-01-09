# ADR 004: Bank limit set to 960 items

## Status
Accepted

## Context
OSRS bank capacity caps the number of unique items a player can hold.

## Decision
Enforce a maximum of 960 bank items in backend validation.

## Consequences
- Prevents oversized bank updates.
- Keeps behavior consistent with OSRS rules.
