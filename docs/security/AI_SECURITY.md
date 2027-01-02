# AI

Code: `backend/src/modules/ai`. Two providers: Claude for every text (search assistant, search names, texts about
listings and areas, valuations, city figures) and Google Gemini for the room styler's pictures only. **Keys are on the server only.** The website has no AI package and no AI
key; the build check fails when a key appears in the built files.

## Every call

1. Signed-in account (`protect`) and a limit per hour ([RATE_LIMITING.md](RATE_LIMITING.md)).
2. Input cut to a fixed length; photos go through `modules/uploads`.
3. Quota of the plan where there is one, then the ceilings below.
4. Our instructions go into the provider's own field for them. What people wrote or a listing says is passed as data.
5. A time limit (120 seconds for Claude and for images) and few retries.
6. The answer has a fixed shape and is checked field by field; what does not fit is dropped.
7. An answer fills in a search or a text that a person sees. It never decides who may do what, changes a price or runs
   as a query.

Texts from an AI are shown as text, never as HTML. Instructions hidden in a listing can still change what an answer
*says*; they cannot change what it *does*. The chat history comes from the browser, so it is treated like any other
text a person typed.

## What it may cost

| Ceiling | Setting | Default | Per account |
|---|---|---|---|
| Claude, a month | `CLAUDE_MONTHLY_BUDGET_USD` | 10 US dollars | a tenth |

A missing or unreadable value means the default, never "no limit". Spend is counted in MongoDB (`ClaudeSpend`) per
account; visitors without an account share one (`VISITORS_ACCOUNT`). On top of it every plan has monthly quotas
(`withMonthlyQuota`, users module) for chat messages, listing photos and room styles, taken before the call and given
back when it fails. `GEMINI_DAILY_TEXT_CALLS` and `GEMINI_DAILY_IMAGE_CALLS` are still read as settings but count
nothing on this branch: no text goes to Google, and the room styler is limited by its monthly quota.

Prices of the Claude models are in `domain/spend.ts`. An unknown model is counted at a high price, so the budget ends
early and never late. Update the table when prices or models change.

Models: `GEMINI_TEXT_MODEL`, `GEMINI_IMAGE_MODEL`, `CLAUDE_TEXT_MODEL`. Only names that start with `gemini-` are taken
for Google.

## At the providers

- **Google Cloud**: a project of its own for the server key; API restriction to the *Generative Language API* only; a
  quota per day and a budget alert. The server sends the website's address as `Referer`, so a key restricted to the
  website works, but anybody can send that header: it is no protection for a server key. Prefer an IP restriction when
  the host offers a fixed outgoing address.
- **Anthropic**: a key of its own per environment, with a monthly spend limit in the console.
- Replacing a key: [CREDENTIAL_ROTATION.md](CREDENTIAL_ROTATION.md).
