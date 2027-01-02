# Agencies, plans and listing limits: manual test cases

Every rule can be tried on a test site on your own computer. It has its own database in memory and ready-made
accounts. It can't reach the real database, and it sends no emails and takes no money.

## Starting

You need three terminals. The first start downloads the test database once (about 100 MB).

1. In `backend`: `npm install`, then `npm run try:plans`. Wait for **Ready**. If an older test site still runs in another terminal, it is stopped and this one takes its place.
2. In the main folder: `npm install`, then `npm run try:plans`. Open <http://localhost:3000>.
3. In `backend`, for the commands below.

**Password for everybody:** `TryPlans2026!`  **Sign-in name:** `<account>@try.test`, for example `adria@try.test`.
A private browser window for each person lets you be signed in as two people at once.

After a `git pull` the server starts again by itself with the new code and keeps the test data.
Stop with Ctrl+C. The next start begins again from zero, so **start again before each group (A, B, C …)**.

| Command in the third terminal | What it does |
|---|---|
| `npm run try:plans -- accounts` | who there is |
| `npm run try:plans -- show adria` | listings used, agency and plans of one account |
| `npm run try:plans -- days 8` | lets 8 days pass, with the daily jobs. A year takes about 2 minutes |
| `npm run try:plans -- end adria-monthly` | ends the plan of this account today, nobody else's |
| `npm run try:plans -- pay free pro_monthly` | a payment: `pro_monthly`, `pro_yearly`, `agency_yearly`, `buyer_pro_monthly` |
| `npm run try:plans -- posted monthly 29` | sets how many were posted; `posted moving 4999 agency` for an agency |
| `npm run try:plans -- used free searches 2` | sets what was used: `searches`, `insights`, `chat`, `photos`, `styles` |
| `npm run try:plans -- promoted five 90` | an old, long promotion on the newest listing |
| `npm run try:plans -- codes adria` | invitation, agent and promotion codes |

`days`, `end` and `pay` also show every message people got. Below, only the part after `--` is written.

**Good to know**
- Time passes by moving everything in the database into the past, so "8 days later" shows as dates that are 8 days earlier.
- The payment window on the site can't take a payment here. Use `pay` instead, then reload the page.
- The test site never calls Google AI, whatever key you have, so it costs nothing. AI chat, photos and room styles show an error instead of an answer; their limits work. Area insights answer only with a real `ANTHROPIC_API_KEY` in `backend/.env`.
- The round island at the bottom right is a developer tool. It is not on the real site.

## Accounts

| Account | Who |
|---|---|
| `free` | agent without a plan |
| `monthly`, `yearly` | agents with Pro monthly and Pro yearly |
| `yearly100` | Pro yearly, 100 of 500 already used |
| `five` | Pro monthly, 5 listings online |
| `seller` | private seller, 2 listings online and one rented flat |
| `buyer`, `buyerpro` | buyers, without a plan and with Buyer Pro |
| `adria` | owner of **Adria Homes**: 2 of 5 seats taken, 3 unused codes |
| `adria-code1`, `adria-code2` | its agents with a code |
| `adria-monthly`, `adria-yearly` | its agents with their own Pro; `adria-monthly` has 5 private and 2 agency listings |
| `full` | owner of **Full House**: all 5 seats taken by `full-code1` … `full-code5` |
| `full-monthly1`, `full-monthly2` | its agents with their own Pro monthly |
| `ended` | owner of **Ended Estates**, whose plan has ended; agents `ended-code`, `ended-yearly` |
| `moving` | owner of **Moving Agency**: no agents, 5 unused codes, 2 drafts |
| `admin` | staff; signs in with the password alone here, on the real site a second step is asked |

**Where things are**
- *Agency page*: `/en/agencies/montenegro/adria-homes` (`full-house`, `ended-estates`, `moving-agency`). Join, manage join requests, remove agents.
- *Agency dashboard*: `/en/agency-dashboard/agents`, for the owner. Seats, shared listings, plans of the team, "Give code".
- *Change a plan's dates*: as `admin`, Admin → *Users & Agents* → the person → Start Date and Expiration Date → *Update plan*. It asks for the password again.
- *My Account* → **My Listings**, **Subscription**, **Profile Settings** (with "Leave Agency").

---

## A. Joining

- [ ] **1. Without a plan** · `free`. Agency page of Adria Homes → *Request to Join Agency* → *Invitation Code* → the code from `codes adria` → send.
  **Expected:** refused; the message says you need Pro or an agent code.
- [ ] **2. Pro monthly** · `monthly`. The same; then `adria` → agency page → *Manage Join Requests* → *Approve*. Then `show monthly`.
  **Expected:** in the agency as "pro", the plan and its end date unchanged, the agency's total 30 higher.
- [ ] **3. Pro yearly** · `yearly`. `pay adria agency_yearly` first, so that the agency's plan ends a year after the agent's. Then the same.
  **Expected:** in the agency; the agent's plan still ends in one year, the agency's in two. The total 500 higher.
- [ ] **4. Agent code** · `free`. Agency page → *Request to Join Agency* → *Agent Coupon* → an available code from `codes adria` → *Redeem Coupon*. Then `show free`.
  **Expected:** in at once, plan until the agency's end date, one more seat taken.
- [ ] **5. Pro agent with an agent code** · `yearly100`. Redeem an available code. Then `codes adria`.
  **Expected:** in the agency with their own Pro; the code is still "available".
- [ ] **6. Wrong codes** · `five`. Agency page → *Request to Join Agency* → *Agent Coupon*. Redeem `ABC-12345678`, then a "used" code from `codes adria`.
  A private seller like `seller` can't join: joining is for agents, so they don't see the button.
  **Expected:** two different, clear messages; nothing changes. *(An expired code: case 20.)*
- [ ] **7. Agency whose plan ended** · `monthly` after a new start. Agency page `ended-estates`, invitation code from `codes ended`.
  **Expected:** refused, because the agency has no running plan.
- [ ] **8. Already in an agency** · `adria-yearly` opens the page of Moving Agency; `moving` opens the page of Adria Homes.
  **Expected:** neither has a *Request to Join Agency* button. *(The server refuses it as well; automated test.)*
- [ ] **9. Cancelled, but still running** · `monthly`. My Account → Subscription → *Cancel Plan* → *Yes, Cancel*; then ask to join.
  **Expected:** possible, because the paid month still runs.

## B. An agent's plan ends

- [ ] **10. A seat is free** · `end adria-monthly`, then `show adria-monthly`; reload the site a few times as that agent.
  **Expected:** stays in the agency on a seat. Agent and owner are told. The agent sees "Your Subscription Has Expired", with
  below it that they are in Adria Homes on one of its seats. No free plan appears after reloading.
- [ ] **11. What they can do now** · `adria-monthly`. *New Listing*, once for the agency and once as private seller.
  **Expected:** for the agency it works. Private is refused, because they have 5 online and 3 are allowed; the message offers Pro. *(With fewer than 3 online: case 32.)*
- [ ] **12. They buy Pro monthly** · `pay adria-monthly pro_monthly`, `show adria-monthly`, then the owner's dashboard.
  **Expected:** 30 private a month, the seat is free again, the agency's total 30 higher.
- [ ] **13. They buy Pro yearly instead** · `end adria-monthly`, `pay adria-monthly pro_yearly`, `show adria-monthly`.
  **Expected:** 35 private a month, the total 500 higher, the seat is free.
- [ ] **14. The owner gives a code** · new start, `end adria-monthly`. `adria` → dashboard → *Give code* next to Milo Member.
  **Expected:** Milo has 30 private a month. Still 3 of 5 seats taken, not 4.
- [ ] **15. All seats taken** · `end full-monthly1`, `show full-monthly1`; look at My Account as that agent and at the dashboard as `full`.
  **Expected:** both are told about 7 days. My Account shows the days left with "Get Pro" and a field for a code. Posting for the agency still works.
- [ ] **16. A seat becomes free in time** · `full-code1` → Profile Settings → *Leave Agency*. Then `show full-monthly1`.
  **Expected:** they have the seat; the notice is gone.
- [ ] **17. Nothing happens for 7 days** · `end full-monthly2`, `days 8`, `show full-monthly2`; sign in as that agent.
  **Expected:** no longer in the agency; agent and owner are told. The account and its listings still work.
- [ ] **18. Coming back** · `pay full-monthly2 pro_monthly`, then ask to join Full House and approve as `full`.
  **Expected:** in again.
- [ ] **19. Two at once, one seat** · new start (stop the server and start it again, otherwise the plan from case 15 has already ended). `full-code1` leaves. Then `end full-monthly1 full-monthly2`, `show full-monthly1`, `show full-monthly2`.
  **Expected:** `full-monthly1` gets the seat ("seat"), `full-monthly2` has 7 days ("waiting"). Both agents and the owner are told.
- [ ] **20. Unused codes don't block a seat** · new start. `end adria-monthly`, `codes adria`.
  **Expected:** one code that was "available" is now "expired", and the owner is told. Redeeming it as `free` is refused.
- [ ] **20b. New codes for free seats** · `pay adria-monthly pro_monthly`, then `adria` → dashboard → *Make new codes (1)*.
  **Expected:** one more unused code, at once; the button is gone.
- [ ] **Reminder.** `pay free pro_monthly`, `days 28`. Again after a new start: `days 28` for `adria-monthly`, `full-monthly1` and `five`.
  **Expected:** 3 days before the end one message: what changes without Pro (30 a month → 3 online), what the agency loses, whether a seat is free, how many listings will be hidden, and a "Renew Pro" button. `days 1` sends no second one.

## C. Leaving

- [ ] **21. With a paid Pro** · `adria-yearly` → Profile Settings → *Leave Agency*. Then `show adria-yearly`.
  **Expected:** out; Pro yearly with the same end date.
- [ ] **22. With a code** · `adria-code2` leaves. `show adria-code2`, `codes adria`.
  **Expected:** free plan; the seat is free and the code can be used again.
- [ ] **23. Removed by the owner** · `adria` → agency page → *Remove* next to Milo Member, then next to Carl Coded.
  **Expected:** Milo keeps Pro, Carl is on free.
- [ ] **24. A removed admin** · new start. `adria` → agency page → *Make admin* next to Yara Member; `adria-yearly` opens `/en/agency-dashboard/agents`. Then *Remove admin rights*, open it again; then *Remove* from the agency, open it again.
  **Expected:** as admin they see seats and plans, without admin rights only their own things, and out of the agency nothing.

## D. The agency's plan

- [ ] **25. Renewing early** · `pay adria agency_yearly`, `show adria`, `show adria-code1`.
  **Expected:** the end date is a year later, for the agent with a code too.
- [ ] **26. It ends** · `end adria`, then `show` for `adria-code1` and `adria-yearly`; open the dashboard as `adria`.
  **Expected:** everybody is told and still in the agency. Agents with a code are on free, Pro agents keep Pro. Nobody can post for the agency. The dashboard says why and offers "Renew now".
- [ ] **27. Renewing after that** · `pay adria agency_yearly`, `show adria-code1`.
  **Expected:** the agents with a code have their plan back without a new code.
- [ ] **28. Without any agent** · `end moving`, `pay moving agency_yearly`, `codes moving`.
  **Expected:** the agency works again and has 5 codes, not 10.
- [ ] **29. Never more than 5** · `full` → dashboard. Then new start, `end adria-monthly`, and press *Give code* twice quickly.
  **Expected:** Full House has no *Make new codes*. One code is used, not two.
- [ ] **30. Deleted by staff** · `admin` → Admin → *Agencies* → delete Adria Homes. `show adria-code1`, `show adria-yearly`; then `days 8`.
  **Expected:** agents with a code have 7 more days, then free. Pro agents keep Pro, with their own yearly amount.
- [ ] **31. Pro owner makes an agency** · `pay yearly agency_yearly`, then `/en/create-agency` as `yearly`; `show yearly`.
  **Expected:** "Agency Created!" is shown, then the page of the new agency opens. They own the agency and their Pro yearly is still listed as active.

## E. Listings on your own

- [ ] **32. Free** · `seller`. Post one listing (the third online) and open *New Listing* again; delete one and look once more.
  **Expected:** with 3 online, "Private Seller" is greyed out and says why. After deleting one you can post again.
- [ ] **33. Pro monthly** · `posted monthly 29`; post one, then open *New Listing* again. Then `days 20` and look again; then `days 11`, `pay monthly pro_monthly`.
  **Expected:** one works. After it both choices under "Post Listing As" are greyed out, with 30 of 30 used, the reason and the date of the new ones. Nothing new on the 1st, 30 new ones after the payment.
- [ ] **34. Pro yearly** · `posted yearly 499`; post one, then open *New Listing* again. Then `days 40` and look again. Then `days 326`, `pay yearly pro_yearly`, `show yearly`.
  **Expected:** one works. After it both choices under "Post Listing As" are greyed out, with 500 of 500 used, the reason and the date of the new ones. The same 40 days later. 500 new ones after renewing.
- [ ] **35. Staff add 100** · `admin` → Admin → *Users & Agents* → Yann Yearly → *Listings* → 100. After that, a year later as in 34.
  **Expected:** 600 this year, 500 in the next.
- [ ] **36. From monthly to yearly** · `posted monthly 10`, `pay monthly pro_yearly`, `show monthly`.
  **Expected:** 500 for the year that starts today.
- [ ] **37. Rented flat available again** · new start, `seller`. Post one listing (3 online). My Listings → *Mark as Available* on the rented flat. Try it from the listing's own page too. Delete a listing and press it again.
  **Expected:** first refused with the reason, then it works.
- [ ] **38. A post that fails** · `monthly`. Fill in a new listing, switch the internet off, publish; `show monthly`. Switch it on, publish again.
  **Expected:** a message, everything you typed is kept, 0 used. The second time it is 1.
- [ ] **39. Imported listings** · only if you have a feed: `posted monthly 29`; My Account → *External Feeds* → *Add feed*, choose listings, then *Imported Drafts* → select all → *Publish selected*.
  **Expected:** one goes online, the others stay as drafts: "You have no listings left". *(Otherwise covered by automated tests.)*
- [ ] **40. Buyers** · `buyer`, then `buyerpro` → *New Listing*.
  **Expected:** a buyer without a plan is told before filling in the form that they can't post, with a button to change their role. Buyer Pro can have 3 online.

## F. Listings in an agency

- [ ] **41. One shared total** · Post for the agency as `adria`, `adria-code1` and `adria-yearly`. `show adria` after each.
  **Expected:** each one takes 1 from the same total. The dashboard shows who posted how many.
- [ ] **42. No limit per agent** · `posted adria 1000 agency`; post for the agency as `adria-code1`.
  **Expected:** works.
- [ ] **43. Private and agency are separate** · `posted adria-code1 29`; post privately once, open *New Listing* again, then post for the agency.
  **Expected:** "Private Seller" is greyed out and says why. Posting for the agency still works.
- [ ] **44. Pro monthly pays again** · new start. `show adria`, `pay adria-monthly pro_monthly`, `days 31`, `show adria`.
  **Expected:** the total still counts 30 from this agent: new ones; what was left of the old 30 is gone.
- [ ] **45. Pro monthly doesn't pay again** · new start. `days 31`, `show adria`.
  **Expected:** the total is 30 lower. The agent has a seat.
- [ ] **46. Pro yearly joins** · `yearly100` asks, `adria` approves. `show yearly100`, `show adria`.
  **Expected:** the total is **400** higher, not 500. The agent has 35 private a month.
- [ ] **47. Pro yearly leaves** · `adria-yearly` posts 2 for the agency and leaves. `show adria-yearly`, `show adria`.
  **Expected:** 2 of 500 used: 498 go with them, and the agency's total goes down by 498. The 2 listings stay online.
- [ ] **48. On to the next agency** · The same agent joins Moving Agency. `show moving`.
  **Expected:** its total is 498 higher, not 500.
- [ ] **49. Everything used** · `posted moving 5000 agency`; `moving` → *New Listing*.
  **Expected:** the agency side says all are used and can't be chosen. A private listing still works.
- [ ] **50. A new year** · new start. `posted moving 5000 agency`, `pay moving agency_yearly`, `days 366`, `show moving`.
  **Expected:** 0 of 5000 used.
- [ ] **51. Moving a listing** · `adria-code1` → My Listings → *Move to Agency*, then *Move to Private*. Then `posted adria-code1 30` and once more.
  **Expected:** each move counts on the side it goes to. The last one to private is refused with the reason.
- [ ] **52. Several at once** · `posted moving 4999 agency`; `moving` → dashboard → *Properties* → select both drafts → *Put online*.
  **Expected:** one goes online, one doesn't, and the message says why.
- [ ] **53. Staff change the agency's total** · `admin` → Admin → *Agencies* → open Adria Homes → *Listings* → 100. `show adria`, `show adria-code1`.
  **Expected:** only the shared total is 100 higher; nobody's private number changes.

## G. After a plan ends

- [ ] **54. Before the 30 days** · `end five`, `days 29`; My Account as `five`.
  **Expected:** all 5 are online. A notice says 2 will be hidden, and when.
- [ ] **55. Choosing** · *Choose what stays online* → 3 listings → *Save*. Then `days 2`.
  **Expected:** exactly these 3 are online.
- [ ] **56. Not choosing** · new start. `end five`, `days 31`.
  **Expected:** the 3 newest are online.
- [ ] **57. Hidden listings** · Look at them signed out: search, the map and the old link. Then as `five`.
  **Expected:** nobody else sees them. `five` sees them in My Listings with the reason.
- [ ] **58. A new plan** · `pay five pro_monthly`.
  **Expected:** all 5 are online again and count for nothing new.
- [ ] **59. Still in an agency** · `end adria-monthly`, `days 31`.
  **Expected:** 3 of the 5 private ones stay. Both agency listings stay.

## H. Other limits

- [ ] **60. Saved searches** · `used seller searches 2`; save two searches as `seller`. The same with `used monthly searches 49` as `monthly`.
  **Expected:** one works, the next is refused with a reason.
- [ ] **61. Back on free with 50** · `used five searches 50`, `end five`; try to save another.
  **Expected:** all 50 are still there; no new one.
- [ ] **62. Area insights** · `used free insights 3`, `used yearly insights 30`; open a listing → *Neighborhood Insights* → *Generate Insights*.
  **Expected:** both are refused with the limit.
- [ ] **63. Room styles** · `used free styles 3`, `used yearly styles 50`; open a photo of a listing and choose the room styler. For `yearly`, My Account → Subscription also shows the number.
  **Expected:** both have none left. `free` is offered a plan, `yearly` isn't.
- [ ] **64. AI chat and photos** · `used free chat 3`, `used free photos 90`; then `used yearly chat 500`.
  **Expected:** free is refused, Pro is not.
- [ ] **65. Coupons** · `codes monthly`, `codes adria`; use a coupon of Adria as `adria-code1` (case 66), then `codes adria`.
  **Expected:** Pro has 3 a month, the agency shares 5. A used one is not made again this month.

## I. Promotions

- [ ] **66. The choices** · `five` → My Listings → *Promote*; choose a coupon from `codes five` as well.
  **Expected:** only 7, 15 and 30 days. With the coupon the price is €0.
- [ ] **67. 60 or 90 days sent straight to the server.** Not possible on the site; covered by automated tests.
- [ ] **68. Extending** · `promoted five 15`; My Promotions → *Extend*.
  **Expected:** 7 and 15 days can be chosen, 30 can't: a promotion ends 30 days from today at the latest.
- [ ] **69. An old, long one** · new start. `promoted five 90`; look at My Promotions.
  **Expected:** it runs until its own end. Extending says no days can be added.
- [ ] **70. A coupon made for 90 days only.** These can't be made any more; covered by automated tests.
- [ ] **71. Featured agency** · `adria` → agency page → *Get Featured*.
  **Expected:** only 7, 14 and 28 days.

## J. Everywhere

- [ ] **72. Screens and languages** · Agency dashboard, My Account (My Listings, Subscription), new listing and pricing: on a phone, a tablet and a computer, in English, Albanian and one more language.
  **Expected:** everything can be read and pressed; nothing is cut off; no English in the other languages except names. *(Dates in Albanian and Macedonian depend on the browser.)*
- [ ] **73. Internet cut off** · Switch it off while redeeming a code, giving a code, and posting. Switch it on and try again.
  **Expected:** a message each time. Afterwards it counts once, not twice.

## K. More to try

- [ ] **74. No way around Pro** · `buyer` → My Account → Profile Settings → *Agent* → *Switch to Real Estate Agent*, with the invitation code from `codes adria`.
  **Expected:** the field for the code is locked and says Pro is needed. *(The server refuses it as well; automated test.)*
- [ ] **75. The owner renews from the pricing page** · `ended` → pricing page → *Agency*.
  **Expected:** the agency plan can be chosen; the button opens the payment window.
- [ ] **76. Other numbers** · `admin` → Admin → *Pricing & Plans* → Pro Monthly (`pro_monthly`; `seller_pro_monthly` is an older double) → *Edit* → change the listings → save. Open the pricing page.
  **Expected:** the new number is shown and applies to new payments.
- [ ] **77. Asking for more** · `yearly` → My Account → Subscription → *Request more* next to the listings → a number → *Send request*.
  **Expected:** it says the request was sent, and then "You asked for more on …". `admin` finds it under Admin → *Requests for more* (case 91).
- [ ] **78. A free coupon gives no money back** · `admin` → Admin → *Discount Codes* → *Create Code*, value 100 %. `five` → pricing page → Pro Monthly → the code → *Activate Free Subscription*; then My Account → Subscription → *Cancel Plan*.
  **Expected:** the window says that nothing was paid, so there is no refund. No amount and no refund button.

## L. Invoices, codes and refunds

Saving never sends anything. Only *Email invoice* and *Email code* do; here such an email is saved in `backend/.try-mails`, as a page and its PDF; the first terminal shows the
names. Use made-up company details. This IBAN passes the check: `DE89 3704 0044 0532 0130 00`.
Saving as `admin` asks for the password once more.

- [ ] **79. Company details first** · new start. `admin` → Admin → *Invoices & codes* → *Enter details*. Try an IBAN with one wrong digit, then the right one.
  **Expected:** the wrong one is refused next to the field. After saving, *New invoice* can be pressed.
- [ ] **80. An invoice to pay** · *New invoice*: name, `free@try.test`, Pro Monthly (`pro_monthly`), *Create invoice*.
  **Expected:** the price fills itself in. The list shows it as "Waiting for payment". Nothing was sent. *Download PDF* gives a PDF with your bank details and no code.
- [ ] **81. The money arrives** · *Mark as paid* on it.
  **Expected:** a code, to copy, and the paid invoice as PDF. Nothing was sent.
- [ ] **82. Using the code** · `free` → My Account → Subscription → enter the code → *Start my plan*.
  **Expected:** "… is yours until …". The same code a second time is refused. The invoice shows who started the plan and when.
- [ ] **83. Asking for the money back** · `free` → *Cancel Plan*.
  **Expected:** the whole price until 7 days after the start (30 for a yearly plan), and *Ask for my money back*. After asking, the plan still runs.
- [ ] **84. Giving it back** · `admin` → *Answer the refund* → *Refund and end the plan*.
  **Expected:** the invoice says "Refunded", there is a credit note as PDF, and `free` has no plan any more. The site moves no money: you send it from your bank.
- [ ] **85. Too late** · new start, 79 to 82 again, then `days 8`. `free` → *Cancel Plan*; `admin` → *Refund*.
  **Expected:** `free` is told that the time is over and can't ask. The admin is told the same and can only refund with *Refund it anyway*, unless *Asked for it on* is set to a day within the 7 days (they emailed in time).
- [ ] **86. A free code** · `admin` → *Free codes* → *New free code* for `buyer@try.test`, Buyer Pro Monthly. Use it as `buyer`.
  **Expected:** a code to copy; nothing was sent. The plan starts. *Cancel Plan* says nothing was paid, so there is no refund.
- [ ] **87. Not the first plan** · `five` already paid for a plan. Make and use a code for `five` as in 80 to 82, then *Cancel Plan*.
  **Expected:** a refund is only for the first plan somebody buys, so there is none. The days are added to the running plan.
- [ ] **88. Closing a half-filled invoice** · type a name in *New invoice*, then close it.
  **Expected:** it asks first. An empty one closes at once.

## M. What is used, and asking for more

- [ ] **89. What you have used** · `free` → My Account → Subscription → *What you have used*.
  **Expected:** saved searches, AI messages, insights, photo descriptions, room styles and coupons, each with used and total, the date of new ones, and *Request more*.
- [ ] **90. Closing a half-filled request** · `free` → *Request more* next to saved searches → type 7 → *Cancel*.
  **Expected:** it asks first. *Keep Editing* keeps what was typed. A number like 1.5 is refused next to the field.
- [ ] **91. Staff add more** · send the request of case 90. `admin` → *Requests for more* → *Add more* → *Add them*, with the password.
  **Expected:** the name, email, plan and usage of the person are shown. Afterwards `free` has 7 saved searches more, and a notification.
- [ ] **92. Staff decline** · another request → *Decline*, with a reason.
  **Expected:** the person is told, with the reason, and can ask again.
- [ ] **93. Insights used up** · `free` → a listing → *Neighborhood Insights*, until none are left.
  **Expected:** how many are used, the date of new ones, *Get Pro* and *Request more*. With a paid plan there is no *Get Pro*.
- [ ] **94. Switching role in the form** · `buyer` → *New Listing* → type a title → *Switch Role* → *Private Seller*.
  **Expected:** the choice opens right there, the title is still filled in afterwards, and the listing can be posted.
- [ ] **95. Numbers from admin** · `admin` → *Pricing & Plans* → change the saved searches of a plan. Look at the pricing page and My Account.
  **Expected:** both show the new number within a minute. A text in which the number was typed shows it too.
- [ ] **96. Whose coupon** · `admin` → *Promotion Coupons*.
  **Expected:** the name of the agency, agent or user under each code, never a long id.
- [ ] **97. Everything in the plan** · `buyerpro`, `monthly`, `adria` and `free` → My Account → Subscription → *What's included*.
  **Expected:** every limit the account has, with its number or *Unlimited*, then the other lines of the plan. Nothing it does not have, and no line twice.

## N. Phone numbers

- [ ] **98. Registering without a number** · *Create Account*, phone left empty.
  **Expected:** it works. With `44 10` typed, the reason stands under the field and nothing is sent.
- [ ] **99. My Account** · `buyer` → phone `44 10` → *Save Changes*.
  **Expected:** not saved, with the reason under the field. A right number is saved, and a buyer can also empty the field.
- [ ] **100. Becoming a seller or an agent** · `buyer` without a number → switch to *Private Seller*, then the same for *Agent*.
  **Expected:** the number is asked for and checked before the switch. A seller or an agent cannot empty it afterwards.
- [ ] **101. Other forms** · a wrong number in an inquiry, a viewing, an open house, a villa booking, a business listing and an agency.
  **Expected:** the same reason under the field everywhere, and nothing is sent.

---

The automated tests for these rules are in `backend/src/modules/agencies/__tests__`, `backend/src/modules/billing/__tests__`
and `backend/src/modules/promotions/__tests__`; their names carry the case numbers.
