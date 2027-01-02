# Security architecture

How a request is checked, which part is responsible for what, and where to add something new. The state of every control
is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Nothing here means "the application is secure".

The server decides. The website hides buttons and checks fields to be helpful, never to protect.

## The way of a request

Order in `backend/src/server.ts` and `middleware/security/applySecurityMiddleware.ts`:

1. **Who is calling**: `infrastructure/security/clientIp` finds the visitor behind Cloudflare and the hosting proxy.
2. **Headers and origins**: HTTPS, Helmet, `Permissions-Policy`, the list of allowed websites.
3. **Limits**: a flood is turned away before its body is read ([RATE_LIMITING.md](RATE_LIMITING.md)).
4. **Body**: size limits, then operator and prototype keys are taken out ([DATABASE_QUERY_SAFETY.md](DATABASE_QUERY_SAFETY.md)).
5. **CSRF**: a change needs the token of the cookie in the `X-CSRF-Token` header.
6. **Account**: `protect` / `optionalAuth` ([AUTHENTICATION_SECURITY.md](AUTHENTICATION_SECURITY.md)).
7. **Permission**: the admin table, or the rule of the thing that is touched ([AUTHORIZATION_POLICIES.md](AUTHORIZATION_POLICIES.md)).
8. **Input**: `shared/validation` returns the named fields only.
9. **Work**: controller → application → domain, as in every module.
10. **Answer**: public views leave private fields out; errors carry a `code` and no internal text.

## Who is responsible for what

| Part (`backend/src/…`) | Responsible for |
|---|---|
| `shared/validation` | Reading untrusted input: numbers, texts, ids, dates, lists, web addresses |
| `shared/authorization` | The shape of a decision, ownership, admin permissions. No business rule lives here |
| `shared/http` | `AppError`, `handle`: one kind of error answer |
| `shared/csv` | Cells that cannot become formulas |
| `infrastructure/security` | Visitor address, taking secrets out of logs and error reports |
| `infrastructure/audit` | Security events |
| `infrastructure/rateLimiting` | All limits, and their shared store |
| `infrastructure/database` | Time limit of queries, no endless numbers |
| `config/environment` | The list of settings and the check at startup |
| `middleware/security` | Headers, origins, body sizes, request cleaning |
| `modules/administration` | Which admin address needs which permission |
| `modules/identity` | Accounts, passwords, codes, sessions |
| `modules/agencies` | Owner, admin and member of an agency; invitation codes |
| `modules/billing` | Plans, prices, orders, provider messages, store purchases |
| `modules/promotions` | Discount codes, coupons, featured agencies |
| `modules/messaging`, `infrastructure/realtime` | Who takes part in a conversation; open connections |
| `modules/uploads` | Every file that comes in |
| `modules/ai` | Every call to Claude (texts) and to the room styler, and what it may cost |
| `modules/properties` | What of a listing is public; limits of its numbers |

On the website: `src/shared/utils/{sanitize,externalUrl}.ts` (safe HTML and links), `src/features/auth` (`useAccountBoundary`: wiping
the previous account), `src/shared/api/httpClient.ts` (tokens, CSRF, session end).

A module has `domain` (pure rules), `application` (use cases), `infrastructure` (database, providers), `presentation`
(HTTP) and one `index.ts` that names what others may use. A business rule stays in the module that owns the thing;
`shared` and `infrastructure` never import a module's rule.

## Adding something

- **An admin route**: add its first path part to `modules/administration/domain/adminRoutePermissions.ts`. Until then it answers 403.
- **A route that changes something**: `protect`, a rule for the owner, a reader for the fields, a limit from `rules.ts`.
- **A setting**: `config/environment/variables.ts`, then `npm run env:example`, then the table in
  [ENVIRONMENT_CONFIGURATION.md](ENVIRONMENT_CONFIGURATION.md).
- **An upload**: `acceptFile(kind, field)`; a new kind goes into `uploadPolicies.ts`.
- **An AI feature**: `askClaude…`/`askGemini` of `modules/ai`, never a provider package directly.
- **A link or HTML from people**: `webAddressRule` on the model, `externalUrl` / `sanitize` on the page.

## Security events

`recordSecurityEvent` writes a log line and a row in the activity log (admin panel). Events hold ids and reasons, never
an email address, password, code, key or message. Types are listed in `infrastructure/audit/securityEvents.ts`; what to
do about them is in [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md).

## Headers and the content policy

- The API sends a strict policy (`securityHeaders.ts`). A new video or tour host goes into `EMBED_HOSTS`, a photo host
  into `config/imageHosts.ts`, a map tile host into `imgSrc`.
- The website's headers are in `public/_headers`. It has no `script-src` policy: advertising and analytics load scripts
  from hosts that change. This is a known limit; article and user HTML is cleaned instead.
- The website may be framed by itself only. A page made for embedding would need its own `frame-ancestors`.

## Caching

- Answers to a signed-in person are `private, no-store`; public lists and pages keep their cache headers.
- The service worker stores the website's files, not personal answers. Signing out wipes memory and personal traces.
- Unfinished listings stay on the device per account and expire after three days.
- Cloudflare must not cache `/api/*`; see [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md).
