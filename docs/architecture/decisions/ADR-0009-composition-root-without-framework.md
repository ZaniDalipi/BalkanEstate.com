# ADR-0009: A plain composition root, no DI container or event bus

- **Status:** Accepted (Phase 4)

## Context
`server.ts` connected the database, started timers and mounted routes while being imported, so tests could
not load the real app. Some modules must react to each other without a circular import.

## Decision
- `app/` builds and starts everything with plain functions. `createApp()` has no side effects.
- Reactions across modules use an observer the lower module offers and `composeModules.ts` connects, or a
  function passed as an argument.
- No dependency injection framework, event bus or interfaces with a single implementation.

## Consequences
- Tests run against the real middleware order and routes.
- A missing connection is a silent no-op, so `composeModules` is called inside `createApp`, never by hand.
