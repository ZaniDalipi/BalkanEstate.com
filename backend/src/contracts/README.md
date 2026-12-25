# API contracts

The shapes the API sends and accepts, written once for its three users:

- the API itself (`backend/src/modules/*`), by relative import;
- the web app (`src/`), through the file that had its own copy (a feature's `domain/`
  or `data/` file, `src/shared/types`, `src/shared/property`), which re-exports from
  `@/backend/src/contracts/<file>` under the names it already used;
- the Cloudflare functions (`functions/`), by relative import (`../backend/src/contracts/<file>`).

They live in the backend because its build (`rootDir: ./src`) and both Docker
builds (context `backend/`) see nothing outside it. See
`docs/architecture/decisions/ADR-0011-contracts-in-backend-no-workspaces.md`.

Rules (checked by `npm run check:boundaries`):

- types, `as const` value lists and format patterns (`ids.ts`) only: no logic beyond
  a list or a pattern, no Node, Mongoose, Express, React or DOM;
- a contract file imports only other contract files;
- the web app and the functions reach into `backend/src` only here (and
  `shared/media/mediaVariants.ts`, shared before the contracts existed).

A contract describes what is sent over the wire: ids as strings, dates as ISO
strings, populated references as objects. A field the API may leave out is optional.
