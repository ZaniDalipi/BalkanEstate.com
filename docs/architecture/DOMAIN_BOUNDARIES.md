# Domain Boundaries (backend)

## Who owns which rule

| Concept | Owner | Others use |
|---|---|---|
| Account, roles, profile | users | the `User` model (read directly in 143 places); activity and counters from `index.ts` |
| Sign-in, sessions, tokens, OAuth | identity | nothing: only `middleware/auth.ts` checks tokens |
| Listing: fields, visibility, price history, search | properties | `index.ts`; the `Property` model is still read directly |
| Is a listing allowed by the plan? | billing: `syncSellerPlan`, `reserveListing` | properties (create) |
| Plan limits per tier | billing: `domain/subscriptionConstants` | through `index.ts` |
| Payment to plan | billing: `processSubscriptionPayment` | webhook controllers only |
| Agency, membership, agents, scores | agencies | models |
| New development, building, unit, scene; residence passes | residences | `index.ts` |
| Viewing, open house, auction | visits | `index.ts` |
| Imported listings | property-feeds | nothing; it writes listings through `Property` |
| Files and who may read them | media | `index.ts` |
| Emails, push, in-app notices, admin alerts, site settings | notifications | `index.ts` |
| Places, distances, addresses | geo | `index.ts` |
| Place names and spelling | `shared/places` (pure data) | everyone |
| Listing attributes and types | `shared/listing` (pure, mirrored in the frontend) | everyone |
| City prices and market pages | market | `index.ts` |

## Modules and what they call

```mermaid
flowchart LR
  agencies --> billing
  agencies --> geo
  agencies --> media
  agencies --> notifications
  agencies --> properties
  agencies --> residences
  agencies --> valuation
  ai --> billing
  ai --> media
  analytics --> notifications
  analytics --> users
  billing --> notifications
  billing --> residences
  business_directory --> media
  business_directory --> residences
  business_directory --> valuation
  content --> media
  content --> properties
  gamification --> billing
  identity --> agencies
  identity --> billing
  identity --> media
  identity --> notifications
  identity --> users
  market --> ai
  market --> geo
  market --> media
  market --> notifications
  market --> properties
  market --> saved_items
  messaging --> media
  messaging --> notifications
  messaging --> properties
  messaging --> users
  promotions --> media
  properties --> billing
  properties --> geo
  properties --> media
  properties --> notifications
  properties --> users
  properties --> visits
  property_feeds --> billing
  property_feeds --> geo
  property_feeds --> media
  property_feeds --> properties
  residences --> media
  residences --> notifications
  saved_items --> properties
  saved_items --> users
  saved_searches --> geo
  saved_searches --> notifications
  saved_searches --> properties
  saved_searches --> users
  seo --> business_directory
  seo --> market
  seo --> properties
  seo --> residences
  users --> notifications
  valuation --> ai
  visits --> notifications
```

`administration` is left out: it wires the admin handlers of twelve modules into one route table and
nothing imports it. The graph has no cycle; `npm run check:boundaries` fails if one appears.

## Where two modules must react to each other
There is no event bus. Three patterns cover it:

1. **Call down.** A module calls a function of a module that does not depend on it.
2. **Observer set by the composition root.** `saved-searches` depends on `properties`, so listings
   cannot call the alerts. `properties` offers `setListingObservers`, and `app/composition/composeModules.ts`
   connects it to the alerts.
3. **Hand in what is missing.** `billing` needs the seller's listing counts but may not import
   `properties`; `syncSellerPlan(user, countListings)` gets the function as an argument.

One lazy import remains: saving an agency loads `residences` at run time to refresh its developments
(`modules/agencies/infrastructure/models/Agency.ts`).

## Decisions that differ from the plan
| Planned module | What happened | Why |
|---|---|---|
| property-search | part of `properties` | Search, map and listing share one model and one set of query rules |
| virtual-tours, floor-plans | fields of a listing (`properties`) and scenes (`residences`) | No routes, collections or rules of their own |
| subscriptions, payments | one module, `billing` | A payment and the plan it buys are written in one transaction |
| agents | part of `agencies` | Join requests, membership, coupons and scores change both |
| (new) geo, market, valuation, promotions, content, gamification | own modules | Each has its own routes and collections or providers |
