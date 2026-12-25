# When something happened

Keep calm, write down times, and do not delete anything: logs and database rows are the only way to learn what happened.

## The first hour

1. **Stop it** with the smallest step that works (table below).
2. **Write down** when it was noticed, by whom, and what was done.
3. **Keep** the logs: Railway, Cloudflare, Sentry, Atlas and the activity log. Hosts delete theirs after days.
4. **Find out** what was reached: which accounts, which data, from when to when.
5. **Repair**, test, release. **Then** open again.

| Happening | First step |
|---|---|
| A key leaked | Revoke it at the provider ([CREDENTIAL_ROTATION.md](CREDENTIAL_ROTATION.md)) |
| AI costs jump | `GEMINI_DAILY_TEXT_CALLS=0`, `GEMINI_DAILY_IMAGE_CALLS=0`, `CLAUDE_MONTHLY_BUDGET_USD=0`, restart |
| One account taken over | Reset its password: every session ends. Look at its last actions |
| An admin account taken over | A super admin takes the role away: it is signed out everywhere. Then read `admin.action` |
| Sessions stolen at large | Replace `JWT_REFRESH_SECRET` **and** `JWT_SECRET`: everybody signs in again |
| Admin area under attack | `ADMIN_ALLOWED_IPS`, then `ADMIN_IP_CHECK=true` |
| Guessing, scraping, flood | Lower the limit in `RATE_LIMITS`; Cloudflare's *Under Attack* mode for the website |
| Wrong payments | Leave them in `review`, unlock nothing by hand, compare with Paysera's panel |
| Bad file or link shown | Remove the content, then look for others of the same account |
| Bad release | [Roll back](DEPLOYMENT_CHECKLIST.md#going-back) |

## Reading the events

Activity log in the admin panel, or the log lines of `SecurityEvent`. They hold ids, not addresses or texts.

| Event | Means | Look closer when |
|---|---|---|
| `auth.token_reuse` | A sign-in was copied and has been ended | Always |
| `auth.account_locked`, `auth.login_failed` | Wrong passwords | Many accounts from one address, or one admin account |
| `auth.second_step_failed` | Wrong codes after a right password | Always: somebody may know an admin's password |
| `auth.second_step_enabled`, `auth.second_step_removed`, `auth.recovery_code_used` | An admin connected an app, removed it, or signed in without the phone | The person says it was not them |
| `auth.unconfirmed_account_claimed` | Somebody signed in with Google and got a never confirmed account with their address; its old password is gone | Many in a short time: accounts are being prepared |
| `auth.email_changed`, `auth.password_reset_completed` | Account changes | The person says it was not them |
| `admin.role_changed`, `admin.action` | What admins did | At odd hours, or by an unknown address |
| `access.denied` | Somebody tried what they may not | Many different things from one account |
| `payment.rejected` | A provider's message did not fit | Always |
| `promo.refused` | Codes that do not work | Many from one account |
| `ai.quota_reached` | A ceiling was reached | `scope: site` |
| `upload.rejected` | A file was not what it said | Many from one account |
| `rate_limit.reached` | A limit was reached | Many addresses at once |

There are no automatic alerts for these yet. An alert in Railway's log or Sentry for `auth.token_reuse` and
`payment.rejected` is a good first step.

## A leaked credential

1. Revoke, replace, check, in that order when it is being misused.
2. Where was it: Git, website build, log, chat, laptop? Close that way.
3. What could it open? Read the provider's usage from the day it could first be seen.
4. If it opened personal data, go on with the next part.
5. Add a pattern to `scripts/security/secretRules.mjs` if the scanner should have seen it.

## Personal data

Data protection law in the EU, and similar laws in the region, ask for a report to the authority **within 72 hours** of
noticing when people may be harmed, and for telling these people when the risk is high. Ask a lawyer on the first day;
this page is not legal advice. Have ready: what happened, which data, how many people, what was done, whom to ask.

## Afterwards

Within a week, without looking for somebody to blame: what happened, why it was possible, why it was noticed when it
was, and what changes. Every cause gets a test ([SECURITY_TESTING.md](SECURITY_TESTING.md)).

## People to reach

Keep names and numbers outside this repository: who decides, who has access to Railway, Atlas, Cloudflare, Google Cloud
and GitHub, the lawyer, and the support addresses of the providers.
