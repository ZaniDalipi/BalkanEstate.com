# Limits

All of them are in one table, `backend/src/infrastructure/rateLimiting/rules.ts`; a route takes one with
`limiterFor('name')`. A new limit is a new line there.

| Limit | Most | In a | Counted per | What counts |
|---|---|---|---|---|
| `general` | 3000 | 5 minutes | visitor | every request |
| `actionMinute` | 30 | minute | visitor and action | every change |
| `actionQuarter` | 120 | 15 minutes | visitor and action | every change |
| `actionHour` | 300 | hour | visitor and action | every change |
| `quickMinute` | 120 | minute | visitor and action | changes made in a row |
| `writes` | 1000 | 15 minutes | visitor | every change |
| `imageProxy` | 1500 | 5 minutes | visitor | every request |
| `auth` | 600 | 15 minutes | visitor | every request |
| `login` | 30 | 15 minutes | visitor | failed tries |
| `signup` | 30 | hour | visitor | every request |
| `recovery` | 30 | hour | visitor | every request |
| `refresh` | 600 | 15 minutes | visitor | every request |
| `admin` | 1500 | 15 minutes | visitor | every request |
| `write` | 300 | 15 minutes | account | every request |
| `feeds` | 600 | 15 minutes | visitor | every request |
| `upload` | 300 | hour | account | every request |
| `uploadDay` | 1500 | day | account | every request |
| `message` | 200 | hour | account | every request |
| `video` | 10 | hour | account | every request |
| `payment` | 30 | hour | visitor | changes only |
| `code` | 60 | 15 minutes | visitor | every request |
| `ai` | 60 | hour | account | every request |
| `roomStyle` | 3 | minute | account | every request |
| `valuation` | 30 | hour | account | every request |
| `valuationWrite` | 20 | 15 minutes | account | every request |
| `inquiry` | 30 | hour | visitor | every request |
| `unitInquiry` | 30 | hour | visitor | every request |
| `agentRequest` | 10 | hour | visitor | every request |
| `viewing` | 30 | hour | visitor | every request |
| `rsvp` | 30 | hour | visitor | every request |
| `tracking` | 600 | 5 minutes | visitor | every request |
| `linkLookup` | 60 | 15 minutes | visitor | every request |
| `geocoding` | 600 | 15 minutes | visitor | every request |
| `routing` | 60 | 15 minutes | visitor | every request |
| `terrain` | 60 | 15 minutes | visitor | every request |
| `pushSubscribe` | 20 | 15 minutes | visitor | every request |
| `pushKey` | 60 | 15 minutes | visitor | every request |
*Visitor* is the address, *account* the signed-in person (the address without one).

- Reaching one answers `429` with `Retry-After` and `{ success: false, code: "RATE_LIMITED", error, message, retryAfter }`,
  and records `rate_limit.reached` once per window.
- They are off in tests only. In development they work as on the live site.
- `RATE_LIMITS="login=50,upload=500"` changes numbers after a restart, without a release. Unknown names and numbers
  below 1 are ignored.
- The messages of payment providers are mounted before the visitors' limits: all of them come from a few addresses, and
  each is checked by its signature.

Next to these: growing waits per account for passwords and codes, and per visitor for new accounts
([AUTHENTICATION_SECURITY.md](AUTHENTICATION_SECURITY.md)), ceilings for AI ([AI_SECURITY.md](AI_SECURITY.md)), limits
of open connections, and the quotas of the plans.

## The same thing again and again

`repeatLimits` stands before every route of `/api` and looks at each change (POST, PUT, PATCH, DELETE). The same action
from the same visitor, whichever listing or person it is about, may be repeated 30 times a minute, 120 times in 15
minutes and 300 times an hour. Refused requests count too, so a loop that goes on waits a minute, then up to a quarter,
then up to an hour. A new route is covered without doing anything.

Things people do in a row (hearts, chat, photos, reviewing imports, the admin panel) may be done 120 times a minute.
Messages of the page itself (view counts) and of payment providers are not counted here; the former have `tracking`. The
lists are in `infrastructure/rateLimiting/actions.ts`. The website shows the time left on any page
(`src/app/components/TooFastNotice.tsx`).

An attack from thousands of addresses at once cannot be stopped inside the server: that is Cloudflare's part.

## Shared counting

With `REDIS_URL` all instances count together. If Redis cannot be reached, requests go through uncounted: the site stays
up, and these limits are off until it is back (the waits per account are in MongoDB and stay). Without `REDIS_URL` every
instance counts for itself, and a restart starts at zero.

## Whose address

`req.ip` is what the hosting proxy saw (`TRUST_PROXY_HOPS`). When that is an address of Cloudflare, the visitor is taken
from `CF-Connecting-IP`; from anybody else that header is ignored. `X-Forwarded-For` is never read by our own code.
Cloudflare's ranges are in `infrastructure/security/clientIp.ts`: compare them with <https://www.cloudflare.com/ips/>
twice a year. A missing range means that visitors through it share one counter.

## When real people hit a limit

1. Look at `rate_limit.reached` in the activity log: which limit, one address or many.
2. Many addresses at normal use: raise the number in `RATE_LIMITS`, then in `rules.ts`.
3. One address with many people (an office, a mobile network): prefer *account* over *visitor* for that limit.
