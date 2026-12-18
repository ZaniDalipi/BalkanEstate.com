# Property Valuation V2

Status: implemented behind feature flags, **off by default**. V1 (`/api/valuation`, `LegacyValuationSection`)
stays in place and is what users see until the flags are switched on. Accuracy is **unverified**: there is no
dataset of verified sale prices yet.

## 1. What was wrong with V1 (audit)

- The "estimate" was produced by an AI prompt over asking-price listings; numbers were not reproducible and
  could be invented where there was no evidence.
- The page claimed "AI-powered", "95% accuracy", "50K+ valuations", "11 countries": none of it was measured.
- Asking prices were presented as market value; sold/expired listings were not distinguished.
- The area field was called `sqft` but held square metres.
- Device history stored full addresses and coordinates.
- No route to a local professional when there was not enough evidence: the user just got a number.

## 2. Architecture

```
backend/src/modules/valuation/
  domain/          pure: evidence, robust stats, money (BigInt minor units), places & zones, search rings,
                   cleaning, similarity, adjustments, confidence, engine, agent matching, referral lifecycle,
                   pricing, consent, flags, backtest
  application/     use cases: valuation, agent matching, trend, seller requests, referrals, participation,
                   transactions, backtest, admin
  infrastructure/  Mongoose models, evidence repository (listings + verified sales), agent repository
  presentation/    Express controllers/routes (handle(), AppError)
src/features/valuation/
  domain/          wizard, consultation form, analytics allow-list, local-history sanitiser, referral actions
  data/            valuationV2Api, referralApi, ownerTokens (sessionStorage)
  presentation/    wizard, result, agents/consultation, seller opportunities, admin panel, page sections
```

Routes are mounted in `backend/src/server.ts` before V1: `/api/valuations/v2`, `/api/seller-requests`,
`/api/referrals`; admin under `/api/admin/valuation-intelligence/*` (admin role only).

## 3. Valuation method

1. Normalise input (country, canonical city id, type, m², unknowns kept as `null`).
2. Unsupported types (agricultural land, commercial, office, retail, warehouse) → `UNSUPPORTED_PROPERTY_TYPE`, no number.
3. Evidence: verified sales (transaction evidence) and active asking-price listings. Sold/expired listings are
   never treated as transaction proof.
4. Progressive search rings inside the same country only (same building → 250 m → 500 m → 1 km →
   neighbourhood → 2 km → 5 km → same segment in the city → city), respecting shoreline and district zones as barriers.
5. Cleaning: duplicates merged, implausible €/m² dropped, robust z-score (MAD, floor 0.12) on the selected set.
6. Similarity weights (hypotheses, to be calibrated by backtesting, `domain/config.ts`): location 30, type 15,
   area 15, evidence reliability 15, recency 10, condition/age 10, other features 5. Unknown dimensions drop out.
7. Adjustments only when learned from ≥ 8 comparables on each side, capped ±25 %.
8. Weighted median and weighted quantiles → value and range; effective sample size (Kish) and a 35 % cap per
   development drive confidence.
9. Status: `TRANSACTION_BASED_ESTIMATE`, `ASKING_PRICE_ESTIMATE`, `LIMITED_MARKET_EVIDENCE` (range only),
   `INSUFFICIENT_DATA` (no number + the required message + local professionals), `UNSUPPORTED_PROPERTY_TYPE`.
10. Every run stores inputs, methodology version and comparables, so it can be reproduced.

The selling-intent answer is stored but never read by the engine.

## 4. Agent matching

Weights: local coverage 30, property-type experience 25, language 15, responsiveness 10, verified licence 10,
profile completeness 5, rotation 5. At most one agent per agency, rotation between equal scores, no ranking by
commission or subscription. Sponsored placements are returned separately and labelled. Reasons shown to the
user come from the agent's real data.

## 5. Seller requests and referrals

- Nothing is sent until the seller explicitly asks. The dialog lists the exact recipients (1–3).
- Two required permissions (share property, share contact) and two optional ones (exact address, marketing),
  all unticked. Consent version `seller-consultation-2026-12` is stored with the request.
- Contact details are hidden from the agent until they accept. Withdrawal stops sharing and removes contact data.
- Idempotency key per request, duplicate detection, honeypot field, rate limits, verified email required.
- An anonymous estimate is claimed by the signed-in user only with its one-time owner token.
- Referral lifecycle: 22 statuses with an explicit transition table, optimistic status precondition, audit log,
  180-day attribution window.

## 6. Money (disabled)

Pricing models FREE, PAY_PER_QUALIFIED_LEAD, PAY_PER_ACCEPTED_LEAD, PAY_PER_CONFIRMED_APPOINTMENT,
SUCCESS_FEE, HYBRID exist in code, amounts in integer minor units, terms snapshotted on each referral.
Billing is impossible unless **all** of: `REFERRAL_BILLING_ENABLED=true`, the market's
`referralBillingApproved`, a `legalApprovalRef` and an `operatingEntity`. No charges or invoices are created by
this change; subscriptions and Founding Partner terms are untouched; agents join the programme voluntarily.

## 7. Data

New collections (no existing collection changed, no migration):
`valuationrunv2s`, `markettransactions`, `valuationfeedbacks`, `sellerrequests`, `agentreferrals`,
`referralparticipants`, `referralpricingrules`, `valuationmarketconfigs`, `referralauditlogs`,
`valuationalerts`, `backtestreports`.

Notable indexes: `one_referral_per_agent_per_request`, `seller_request_idempotency`,
`one_verified_sale_per_property_date` (partial), `one_invoice_per_sale` (partial),
`one_feedback_per_valuation`, `ReferralParticipant.agentId` unique, `ValuationRunV2 {countryCode, cityId, createdAt}`,
`MarketTransaction {countryCode, status, lat, lng}`.

## 8. Flags and country activation

| Env | Effect |
|---|---|
| `VALUATION_V2_ENABLED` | on by default; set `false` to fall back to V1 |
| `VALUATION_V2_MARKETS` | comma list, e.g. `MK,AL` |
| `AGENT_MATCHING_ENABLED` | recommendations |
| `SELLER_REFERRALS_ENABLED` | consultation requests (plus the market's `sellerReferralsEnabled`, default false) |
| `REFERRAL_BILLING_ENABLED` | see section 6 |

To activate a country: enough listings/sales in the evidence repository for its main cities, place aliases
checked, a backtest run (`POST /api/admin/valuation-intelligence/backtest`) reviewed, privacy text reviewed by
counsel for that jurisdiction, then add it to `VALUATION_V2_MARKETS`. Seller referrals need the market switch in
the admin panel; billing needs the legal approval fields.

## 9. Rollout and rollback

1. Deploy with every flag off (no behaviour change).
2. Enable `VALUATION_V2_ENABLED` for one market; compare backtest and feedback.
3. Enable agent matching, then seller referrals per market.
4. Rollback: set `VALUATION_V2_ENABLED=false` (or remove the market from `VALUATION_V2_MARKETS`). The page falls back to V1; stored V2 data stays.

## 10. Not done / unverified

- Accuracy metrics: unverified (no verified sales). The admin panel says so.
- Photo step: not built (no verified image-analysis infrastructure).
- Agency-admin assignment UI: API exists (`/api/referrals/:id/assign`), no screen yet.
- No real emails are sent; notifications are stored as alerts only.

> Branch: `balkanestateai-zd-/property-valuation-v2`. V2 and agent matching are on by default; seller referrals and billing stay off.
