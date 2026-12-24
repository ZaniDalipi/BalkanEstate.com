# ADR-0008: A shrinking list of known exceptions

- **Status:** Accepted (Phase 4)

## Context
The old code breaks the target rules in about 500 places. Fixing all of them at once would change every
controller; allowing them by folder would let new ones in.

## Decision
`check:boundaries` compares what it finds with `scripts/boundaries/backend-exceptions.json`, one line per
import. A new violation fails, and so does a listed one that no longer exists.

## Consequences
- New code follows the rules now; old code follows when it is touched.
- Moving a listed file needs the list renewed, and reviewers must check that a diff only removes or moves lines.
- The count (495) is a progress number.
