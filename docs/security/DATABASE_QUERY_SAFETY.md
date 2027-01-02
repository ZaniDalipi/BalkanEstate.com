# Safe database queries

1. **Requests are cleaned after the body is parsed.** `$…` keys lose their dollar sign and prototype keys disappear, at any depth
   (`middleware/security/requestSanitizers.ts`). This is the net below, not the protection itself.
2. **Values are read, not passed on.** `text`, `number`, `integer`, `oneOf`, `objectId`, `date`, `flag` from
   `shared/validation` return a plain value or a reason. `req.body` is never handed to a model; `readFields` returns the
   named fields only.
3. **Sorting, fields and filters come from a list in the code**, never from a name in the request.
4. **Text for a regular expression is escaped** and cut to a length.
5. **Ids** go through `resolveId` / `getObjectIdParam`; a wrong one is `400` or `404`, not `500`.
6. **Lists end.** `pagingOf` limits page and size; the map has limits of its own.
7. **Queries end.** `MONGODB_QUERY_TIMEOUT_MS` (30 seconds by default) stops queries and aggregations. A longer job
   passes its own `maxTimeMS`.
8. **No endless numbers.** Infinity is refused once for every model.
9. **"Only if" belongs in the write.** Uses of a code, states of an order, a daily count: the condition is part of the
   update, not a read before it.

```ts
const fields = readFields(req.body, { name: text({ max: 120 }), price: optional(number({ min: 0, max: 100_000_000 })) });
// A refused field is already a 400 that names it.
await Thing.updateOne({ _id: id, userId: account.id }, { $set: fields });
```

## The database itself

- One user per environment with `readWrite` on its own database, no `atlasAdmin`, no shared password.
- Network access: only the server's address (or private networking). Not `0.0.0.0/0` where it can be avoided.
- A replica set: some steps use transactions, and Atlas always is one. Without it they run one after another
  (`withOptionalTransaction`).
- Backups with point-in-time restore, and a restore tried twice a year.
- Alerts for connections, slow queries and storage.

## Indexes of this work

Mongoose makes them at startup; no data has to be rewritten. New collections: `PaymentOrder` (unique `orderId`),
`AuthAttempt` (rows delete themselves), `AiDailyUse` (unique day, kind and account).

`npm run explain:searches` (backend) shows which indexes the searches use, on a local database.
