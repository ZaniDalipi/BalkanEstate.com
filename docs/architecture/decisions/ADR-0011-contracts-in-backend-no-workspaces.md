# ADR-0011: The API contracts live in `backend/src/contracts/`; no workspaces yet

- **Status:** Accepted (Phase 5)

## Context
The web app (`src/`), the API (`backend/src/`) and the Cloudflare functions (`functions/`) each wrote the
API's shapes by hand: the article, listing, agent and agency types existed two or three times and had
started to differ. Phase 5 asked for one definition, and for a decision on the workspace layout.

The plan sketched a `contracts/` folder at the repository root. The backend cannot see it:
- it compiles with `rootDir: ./src`;
- `docker-compose.yml` and `docker-compose.prod.yml` build it with the context `./backend`;
- the root `Dockerfile` copies only `backend/` into its backend stage.

`backend/src/shared/media/mediaVariants.ts` was already shared this way: the web app and the functions
import it from the backend.

## Decision
- The contracts live in `backend/src/contracts/`, one file per domain: types and `as const` value lists,
  importing nothing else.
- The backend imports them like any shared folder. The web app imports them only in the file that had its own
  copy (a feature's `domain/` or `data/` file, or `src/shared/types` and `src/shared/property`), which re-exports
  them under the names it already used. The functions import them relatively.
- `npm run check:boundaries` enforces it:
  - a contract file imports no package and no other backend folder;
  - the web app, the functions and the scripts reach into `backend/src` only for the contracts (and
    `mediaVariants`).
- No npm workspaces and no `apps/` + `packages/` split. The repository keeps three build roots: the Vite app
  with `functions/`, the backend, and the Docker images.

## Consequences
- No change to Docker, the backend's `tsconfig`, the build scripts or the deploy.
- A contract compiles into the backend's `dist/` as an almost empty file.
- The contracts describe the wire format. The backend sends Mongoose documents, so nothing yet checks at run
  time that a response matches its contract. The contract tests that snapshot responses come closest.
- Revisit workspaces when a third deployable appears (a mobile app, an admin app, a worker service), or a
  shared runtime package needs its own version. Moving `backend/src/contracts/` into `packages/contracts/`
  is then a move, not a rewrite.
