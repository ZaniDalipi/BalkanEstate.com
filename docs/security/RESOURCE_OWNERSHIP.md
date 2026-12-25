# Whose is it

Every route that reads or changes something private checks the owner on the server, with the id of the signed-in account
and never with an id the browser sent. Two ways, both fine:

- the owner is part of the query (`{ _id, userId }`), so somebody else's thing is simply not found;
- the thing is loaded and `ownerOnly`, `childOf` or the module's own rule decides.

`sameId` answers false when either side is missing: "nobody owns it" never means "you own it".

| Thing | Belongs to | Also allowed | To others |
|---|---|---|---|
| Published listing | `sellerId` | Admin (moderation, through the admin routes) | Readable |
| Draft, listing under review, villa not approved | `sellerId` | Admin | Not found |
| Tenant names, rental notes | `sellerId` | – | Left out of the answer |
| Listing photos | `sellerId` of the listing | – | Upload refused |
| Listing feeds and import drafts | `userId` | Admin routes for the site's own feeds | Not found |
| Conversation and its messages | Its buyer and its seller | – | Refused |
| Photo in a message | The conversation it was uploaded to | – | Refused |
| Inquiry, viewing | The listing's seller | Agency owner and admins for their agents | Refused |
| Agency | `ownerId` | Agency admins, members (see the matrix) | Public page only |
| Agent profile | The account | Admin | Public part readable |
| Residence, buildings, floors, units | Its owner | Members by role | Published part only |
| Subscription, order, invoice | `userId` | Admin with `billing.*` | Not found |
| Discount code made for somebody | That account | – | Refused |
| Saved homes, searches and cities; notifications | The account | – | Not found |
| Valuation | The account, or the holder of its owner token | – | Refused |
| Licence, certificate, invoice file | Uploader (`FileRecord.userId`) | Admin | Refused, link valid for one hour |
| Business listing | `owner` | Admin routes | Published part only |

## Parents and children

An address such as `/buildings/:b/units/:u` is valid only when the unit is in that building, and the building in that
residence (`childOf`). A listing can be linked to a unit only by somebody who may attach listings there, and only when
the listing is theirs or their agency's. The link does not change who owns either side.

## Files

The storage key is always made by the server. Files whose owner is recorded can be deleted or opened only by that owner
or an admin. Private documents are in a second bucket without a public address.

## When a new model is added

1. Name the owner field and set it from the signed-in account.
2. Put the owner in the query, or write a rule in the module and test it with three accounts: owner, stranger, admin.
3. Decide what a visitor may see and return only that. `security/public-responses.test.ts` is the place for it.
