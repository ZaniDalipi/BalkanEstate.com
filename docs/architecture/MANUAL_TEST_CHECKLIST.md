# Manual test checklist (Phase 3, up to B5c)

Use this to check by hand that the refactor on `refactor/modular-architecture` broke nothing.
It covers what has been moved so far: B1–B5c. The core marketplace (properties, search, rentals,
villas, seller) is B6 and is not refactored yet. It is still worth one quick look at the end,
because it uses the moved pieces.

Tick each box. If something fails, note the URL, the language, the device (desktop or phone)
and what you saw.

## 0. Automated checks (run once, one at a time, never two test runners together)

```bash
npm run type-check
```
```bash
npm run lint
```
```bash
npm run check:boundaries
```
```bash
npx vitest run
```
```bash
npm run build
```

- [ ] type-check: 0 errors
- [ ] lint: clean
- [ ] check:boundaries: "Boundaries OK"
- [ ] vitest: 0 failing (about 481 files, 3,686 tests)
- [ ] build: passes, 285 prerendered pages, 152 sitemap URLs

E2E (needs the local backend; known pre-existing failures: 3 Chromium `auth-flow` tests and the
`agent-profile` "edit button when not logged in" test on both browsers):

```bash
npm run test:e2e
```

- [ ] no failures other than the known ones above

## 1. Everywhere (spot-check on desktop and on a phone)

- [ ] Home page loads, no errors in the browser console
- [ ] Switch language (try `sq`, `sr`, `el`): text changes, the URL keeps its language prefix
- [ ] Back and forward buttons go to the previous page each time
- [ ] Reload on any inner page shows the same page (no blank screen)
- [ ] The cookie banner appears once, and "accept" hides it
- [ ] Installed as an app (PWA): the top bar clears the notch
- [ ] A phone held sideways shows the desktop layout without overflowing sideways
- [ ] Signing out from any page goes to search and the account menu is gone

## 2. Sign-in and session

- [ ] Log in with email and password
- [ ] A wrong password shows an error next to the field
- [ ] Register form shows all fields; switching between log in and register works
- [ ] Leave a tab open for an hour or more, then do something: you stay signed in
      (automatic token refresh)
- [ ] Log in with Google (if configured)

## 3. My Account (`/account/...`), B5c

Signed in as a **buyer**:
- [ ] `/account` opens the profile tab
- [ ] `/account/listings`, `/account/performance`, `/account/subscription` send you to the profile tab
- [ ] Signed out, `/account` shows the sign-in card; "Sign in" opens the login dialog and brings you back

**Profile tab:**
- [ ] Change your name and phone, then Save: "saved" appears, the reload keeps the change
- [ ] Choose a gender: the button looks pressed
- [ ] Change the avatar: build one, Save; it shows in the sidebar and header
- [ ] Open the avatar dialog, change something, press Esc: "Discard changes?" appears **on top**;
      "Keep editing" returns, "Discard" closes
- [ ] Upload a photo as the avatar (a JPG under 5 MB); a file over 5 MB is refused with a message
- [ ] Change the email: you are signed out and asked to verify the new address
- [ ] Switch role buyer → private seller (asks for a phone if you have none), then back

Signed in as an **agent**:
- [ ] The profile tab shows the agency, licence, languages, experience and service areas
- [ ] Add and remove a service area; the remove button works
- [ ] Save the agent profile, then reload: the changes are kept
- [ ] The licence form: pick a country, enter a number, submit: the status shows "pending"

**Security tab** (`/account/security`):
- [ ] Change password with a weak new password: the reason shows under the field
- [ ] Change password correctly: success, then after about 2 s you are signed out to the login
- [ ] A Google-only account sees "set a password" instead; setting one works
- [ ] The login history lists recent sign-ins; "show all" shows the rest
- [ ] "Log out of all devices" signs you out
- [ ] Delete account (use a test account!): asks for confirmation and the password,
      then signs out and goes to search

**Other tabs:**
- [ ] Performance (`/account/performance`, seller or agent): the numbers load (a grey shimmer
      first), Refresh updates them
- [ ] An agent with sales: "View history" shows sold homes; the filters work; CSV download with a
      paid plan, locked without one
- [ ] Viewings (`/account/viewings`): the list loads; the red badge clears when you open it;
      accept or decline a request
- [ ] My listings (`/account/listings`, also `/account/my-listings`): your listings show
- [ ] Promotions, Measurements, My businesses, Subscription tabs open without errors

## 4. Agencies and agents, B5b

- [ ] `/agencies`: the list loads, the search filters it
- [ ] Open an agency: the page, team, listings and map show
- [ ] As a **visitor**: no edit controls
- [ ] As an **agent not in an agency**: "Request to join" sends a request
- [ ] As the **owner/admin**: edit the description and save; change the cover colour; upload a logo;
      see the invitation code; approve or reject a join request; make a member admin or remove them
- [ ] As a **member**: redeem a coupon; "Leave agency" works
- [ ] `/agents`: the list loads; filters work; "request an agent" form sends
- [ ] Open an agent profile: listings, reviews, contact buttons; message the agent
- [ ] An agent viewing their own profile can edit it
- [ ] Create an agency (`/create-agency`): the steps and the payment page open
- [ ] Agency dashboard (`/agency-dashboard`): overview and join requests load

## 5. Business directory, B5a

- [ ] `/business-directory`: the tabs, map and paging work
- [ ] Create a business listing (`/business-directory/new`): fill it in, publish
- [ ] A half-filled form is still there after a reload (draft)
- [ ] Edit it from My Account → My businesses: clear a field, turn "active" off, save, check the result
- [ ] Open a business listing page

## 6. Engagement, B4

- [ ] Save (heart) a home; it shows in `/saved-properties`; un-save removes it
- [ ] Save a search; it shows in `/saved-searches`; open it; delete it
- [ ] Notifications: the bell shows a count; opening marks them read
- [ ] Send an inquiry about a property and an agent; the contact page (`/contact`) sends
- [ ] Open houses and auctions show on a listing that has them; "schedule a viewing" works
- [ ] The events announcement on the home page can be closed

## 7. Standalone tools, B3

- [ ] Mortgage calculator (`/mortgage-calculator`) computes
- [ ] Valuation (`/valuation`): enter an address, get an estimate
- [ ] Room styler (on a listing photo): opens and makes an image
- [ ] Compare up to 5 homes; the comparison view opens
- [ ] Guides (`/guides`, one country) and the blog (`/blog`, one article) load
- [ ] Legal pages: `/privacy`, `/terms`, `/cookies`, `/refund`
- [ ] Hints and achievements appear where they did before

## 8. Core marketplace (B6, not refactored yet; quick look only)

- [ ] `/search`: list and map; filters; map narrowing; AI search
- [ ] `/search?city=Tirana`: opens on that city
- [ ] `/rentals` and `/villas`: list, map, filters; book a villa; schedule a rental viewing
- [ ] Open a property: photos, floor plan, price history, the map, contact the seller
- [ ] Create a listing (`/create-listing`) for sale and for rent; edit it; renew, mark sold, delete
      from My Account → Listings

## 9. Admin (if you have an admin account)

- [ ] `/admin` opens; the property, user, agency and blog sections load
