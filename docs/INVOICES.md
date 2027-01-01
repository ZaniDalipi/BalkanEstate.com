# Invoices, codes and refunds

While the website takes no online payments, people pay by bank transfer. Staff work in Admin → *Invoices & codes*.

1. **Company & bank**: once, before the first invoice. Copied into every new invoice; a written invoice never changes.
2. **New invoice**: numbered `BE-<year>-0001`. Staff download the PDF, with the bank details, and send it themselves.
3. **Mark as paid**: makes a code that starts exactly that plan, once. Staff copy it and send it. The customer enters it
   under My Account → Subscription. The plan, and the time for a refund, start that day. A code works for a year.
4. **Free codes**: the same kind of code without an invoice. Nothing was paid, so nothing is ever refunded.

## Refunds

The rules of the public refund policy are in `backend/src/modules/billing/domain/refundPolicy.ts`: the whole price within
7 days (monthly) or 30 days (yearly), for the first plan somebody buys, once per person. Customers ask in the window that
cancels a plan; staff get an alert and see the request on the invoice. They can also email the refunds
address; staff then enter the day the email arrived in *Refund*. The day they asked counts, not the day of the answer. Staff can refund outside the policy on purpose.

A refund writes a credit note (`BE-<year>-0001-C`) and ends the plan, or stops a code nobody used. **It moves no money**:
staff send it from the bank.

## Code

- `backend/src/modules/invoices`: invoices, PDFs, emails, free codes. Uses `billing`, never the other way round.
- `backend/src/modules/billing`: the codes' rules, `redeem-code`, `refund`, `refund-request`.
- `src/features/invoices` (admin) and `src/features/my-plan` (`PlanCodeForm`, `RefundSection`).

Nothing is ever emailed by itself. *Email invoice* and *Email code* on a card do it when somebody presses them, and need an
email provider.
