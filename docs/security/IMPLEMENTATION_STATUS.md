# Security hardening: implementation status

"Verified" means the tests named for a control were run and passed. It never means "the application is secure".

| # | Control | Status | Phase |
|---|---|---|---|
| 1 | Admin route protection | In progress | 1, 2 |
| 2 | Object-level authorization | In progress | 1, 2 |
| 3 | API keys and secrets | In progress | 1, 4 |
| 4 | Server-authoritative pricing | Pending | 3 |
| 5 | Numeric validation | In progress | 1, 3 |
| 6 | Payment verification | Pending | 3 |
| 7 | Coupon redemption | Pending | 3 |
| 8 | Registration and privileges | Pending | 2 |
| 9 | Authentication and codes | Pending | 2 |
| 10 | AI security | Pending | 4 |
| 11 | Safe rendering (XSS) | Pending | 4 |
| 12 | File uploads | Pending | 4 |
| 13 | Git secrets and deployment settings | Pending | 5 |
| 14 | MongoDB query safety | In progress | 1, 4 |

## Phase 1 — foundations

- `middleware/security.ts` split into one file per concern (`middleware/security/`).
- Operator and prototype keys are removed **after** the body is parsed. Before, the step ran while there was no body
  yet, and Express 5 threw away its changes to the query, so it protected nothing.
- `shared/validation` (readers that return only the named fields), `shared/authorization` (decisions, permissions,
  ownership), `infrastructure/security` (redaction, visitor address), `infrastructure/audit/securityEvents`.
- `config/environment`: every variable the server reads, checked at startup; reports names, never values.
- Admin actions are written to the activity log (`logAdminAction` did nothing before).
- Errors: no internal text in production answers, clear 4xx for broken or oversized bodies, JSON 404 under `/api`.
- Error reports to Sentry leave without body, cookies, query, email address or secrets.
- Limiters and logs count the real visitor: Cloudflare's header is believed only from Cloudflare's addresses.
