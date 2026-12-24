# Backend Module Guide

How to do the usual things in `backend/src/modules/`. Good examples to copy: `content` (small and
complete), `visits` (rules, services, jobs), `billing/application/listingAllowance.ts` (a rule other modules use).

## Create a module
1. `modules/<name>/` with the layers it needs. Two controllers and a route file are a fine module.
2. `module.ts` exports its router (`export { default as xRoutes } from './presentation/xRoutes'`).
3. Mount it in `app/composition/registerRoutes.ts`.
4. `index.ts` only when another module needs something, one name at a time; no `export *`.
5. `npm run check:boundaries` finds the module by itself; there is no list to register it in.
6. Add it to [BACKEND_MODULE_INVENTORY.md](BACKEND_MODULE_INVENTORY.md).

## Add an endpoint
```ts
// presentation/noteRoutes.ts
router.get('/:id', protect, getNote);

// presentation/noteController.ts
export const getNote = handle(async (req, res) => {
  const id = getObjectIdParam(req, res, 'id');
  if (!id) return; // the 400 is sent
  res.json({ note: await noteFor(id, String((req.user as IUser)._id)) });
}, 'Failed to load the note');

// application/noteService.ts
export const noteFor = async (id: string, userId: string) => {
  const note = await findNote(id);
  if (!note) throw AppError.notFound('Note not found');
  if (String(note.ownerId) !== userId) throw new AppError(403, { message: 'Not your note' });
  return note;
};
```
- Then: the contract snapshot changes. Update it (`npx jest appContract -u`) and check that only your line is new.
- A changed or removed line is an API change for the site, `functions/` and the apps: avoid it.
- Swagger comments (`@swagger`) are read from `modules/*/presentation/`.

## Add a rule
Pure function in `domain/`, with a unit test that sets `process.env.SKIP_TEST_DB = 'true'`. Give it values, not
documents or requests; pass the time in. For an outcome with a reason, return
`{ ok: true; … } | { ok: false; … }` and narrow with `=== false`.

## Add a model or a query
- Schema in `infrastructure/models/<Name>.ts`. The model name decides the collection and never changes.
- Queries in a file named after what they answer (`infrastructure/sellerListingCounts.ts`). No generic repository, no interface with one implementation.
- Another module needs the data? Export a function from `index.ts`, not the model.

## Add an external provider
A client in `infrastructure/`, called by `application/` only. If several modules need it, put it in
`backend/src/infrastructure/`. Read keys from the environment when called, stay off without them, set a
timeout. URLs that come from users go through `infrastructure/security/ssrfGuard.ts`. Tests mock the client
file; nothing in a test calls out.

## Add a scheduled job
```ts
// application/noteJobs.ts
export const noteJobs: ScheduledJob[] = [
  { name: 'note cleanup', schedule: '10 4 * * *', requiresDatabase: true, run: async () => { await removeOldNotes(); } },
];
```
Export it from `module.ts` and add it in `app/composition/registerJobs.ts`. Names are unique (a second one
throws), a failed run is logged and the next still happens. Every start of the server runs the schedule, so a
job must be safe to run twice.

## Check who may do it
See [AUTHORIZATION_ARCHITECTURE.md](AUTHORIZATION_ARCHITECTURE.md) → Adding an endpoint.

## Use another module
1. Is it in their `index.ts`? Import it from there.
2. Not there? Add the function to their module and export it.
3. Would it close a circle? Let the lower module offer an observer that `app/composition/composeModules.ts`
   connects (`setListingObservers`), or pass the missing function in (`syncSellerPlan(user, countListings)`).

## Test it
See [TESTING_STRATEGY.md](TESTING_STRATEGY.md). At least: the rule, the endpoint's success, a stranger refused,
invalid input.

## Move old code into shape
1. Write tests against the old code through the API; keep them passing.
2. Move rules to `domain/`, then queries to `infrastructure/`, then the flow to `application/`.
3. Renew the exception list; it should get shorter.
4. `createProperty` is the worked example: commit `a377b73`, tests in `listingPlanLimits.test.ts`.

## Before you commit
```bash
npm run check:boundaries
```
```bash
npm run lint
```
```bash
cd backend && npx tsc --noEmit && npm test
```
