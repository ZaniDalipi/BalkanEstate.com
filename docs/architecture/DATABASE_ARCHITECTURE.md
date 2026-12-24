# Database Architecture (backend)

MongoDB through Mongoose 8. Phase 4 moved every model file and changed no schema, index, collection or
model name; the contract snapshot (`appContract.test.ts`) lists all 88 models with their paths and indexes.

## Rules
- A model lives in its module's `infrastructure/models/`. Models that belong to no business module are
  in `backend/src/infrastructure/` (`ActivityLog`, `AreaInsightCache`).
- **Never change the name in `mongoose.model('Name', …)`**: it decides the collection.
- A model is registered by importing its file, once. No `mongoose.models.X || …` guards are needed.
- `populate('path')` needs the target model to be registered. In the server all are; a unit test
  imports the model it populates.
- Other modules read a collection through `modules/<m>/models.ts`. That is a tracked exception: prefer a
  function from the owner's `index.ts`. **New code may not add one** (`check:boundaries` fails).
- Controllers do not import models; queries belong to `infrastructure/` or a service.

## Ids
Ids are encoded in responses by a global `toJSON` (`infrastructure/database/database.ts`). It does not run
on `.lean()` results: encode those with `encodeId` or `encodeRefsOnJSON`. Read ids from a request with
`getObjectIdParam`, which accepts both forms.

## Transactions
- `processSubscriptionPayment` writes payment, subscription, user and event in one transaction, so it
  needs a replica set. Production needs one too.
- `withOptionalTransaction` (`infrastructure/database/`) uses a transaction where there is one and runs
  without it on a standalone server.
- Limits are taken with one conditional update (`reserveListing`), not read and then written.

## Uniqueness that business rules rely on
| Index | Protects |
|---|---|
| `Subscription (store, transactionId)`, `(store, purchaseToken)` | the same payment giving a plan twice |
| `PaymentRecord (store, storeTransactionId)` | the same payment recorded twice |
| `Agency ownerId` | a second agency for one owner |

## Migrations
`backend/src/migrations/` and `backend/src/scripts/` are run by hand. Phase 4 added none.
`modules/billing/domain/productCatalogue.ts` is written to the database at every start (`initDatabase`).
