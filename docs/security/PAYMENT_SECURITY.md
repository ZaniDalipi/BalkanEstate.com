# Prices, payments and codes

Code: `backend/src/modules/billing` and `modules/promotions`.

## Who sets a price

| Price | Decided by |
|---|---|
| A listing's price, "price on request", negotiable (0) | The owner of the listing, within the limits of `listingNumbers` |
| A unit's price | Who holds `price.change` on the residence |
| "From" price of a residence | Worked out from its available units |
| Plans, Project Pass, promotions | Products in our database, edited by admins |
| Discounts | Our codes and rules |

For a purchase the browser sends a product, and a code if there is one. An amount, a currency or a period in the request
is ignored. The server works in cents.

## An online order

```
created ─► pending ─► paid ─► fulfilled ─► refunded
   │          │         └───► review ───► fulfilled | refunded | dismissed
   └──────────┴─► failed | expired        (a late payment still leads to paid or review)
```

- `POST /api/payments/create-payment` stores the order (price, currency, code, what it unlocks) and sends the person to
  Paysera. Returning from Paysera proves nothing and unlocks nothing.
- Paysera's message counts only with a valid signature, for our project, an order we know, in its currency and for its
  exact amount. Test payments count outside production only.
- A move is one conditional write: a message that arrives twice, or two at once, is handled once.
- What does not fit (amount, currency, a late payment for an order that is closed for good) waits in `review`.
- After a day an unpaid order expires and gives its code back.

### What an administrator does

There is no screen for this yet; the addresses need `billing.read` / `billing.manage`.

| Address below `/api/admin/payments/orders` | Effect |
|---|---|
| `GET /` | Orders, for example those in review |
| `POST /:orderId/accept` | The payment is fine: unlock what was ordered |
| `POST /:orderId/dismiss` | Close without unlocking |
| `POST /:orderId/refund` | Record a refund. **The money itself is sent back in Paysera's own panel** |

## App stores

- **Apple**: the signed transaction is checked up to Apple's root certificate (G3; its SHA-256 is in `appleJws.ts`).
  Compare that fingerprint once with <https://www.apple.com/certificateauthority/>. `APP_STORE_ROOT_FINGERPRINT` is
  only for the day Apple replaces it.
- **Google Play**: messages come through Pub/Sub with a signed token. Its audience and service account must match
  `GOOGLE_PLAY_PUBSUB_AUDIENCE` and `GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT`; without them every message is refused.
- One purchase belongs to one account. Product and period come from the store's answer, not from the app.

## Codes and coupons

- A use is claimed with one conditional write (still valid, uses left, not used by this account), so the last use goes
  to one person. It is given back when the work after it fails.
- A code for one plan (from an invoice or a gift) starts that plan only and works once. See [INVOICES.md](../INVOICES.md).
- A code made for somebody works for them only. Wrong codes are counted per account.
- One free agency year per account and one free featured trial per owner, also after deleting and making a new agency.

## Plans and rights

What a plan allows is read from the product and the stored subscription at the moment it is used. The agent trial in the
code is **7 days with 10 listings**. The website's payment window is off (`PAYMENTS_COMING_SOON`); the server is ready.

## At the provider

- Paysera: the server sends the callback address `<BACKEND_URL>/api/payments/paysera/webhook` with each order; nothing in front
  of the server may block it; keep the project's
  sign password in `PAYSERA_SIGN_PASSWORD` only.
- Google Cloud: a push subscription with authentication, its own service account, audience as set above.
- App Store Connect: server notifications version 2.

## Watch

`payment.rejected` (critical) is a message that did not fit. Several from one order or address are worth a look.
Compare Paysera's list with our `fulfilled` orders once a month.
