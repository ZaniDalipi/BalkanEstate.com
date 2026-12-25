# Who may do what

Three questions, asked in this order: is somebody signed in, does their role or membership allow the action, and does
the thing belong to them ([RESOURCE_OWNERSHIP.md](RESOURCE_OWNERSHIP.md)).

A rule is a pure function that answers with a `Decision` (`shared/authorization`); `enforce` turns it into 403, or into
404 when the caller may not even learn that the thing exists.

## Site roles

| Role | How one gets it | May |
|---|---|---|
| visitor | – | Browse public listings, agencies, agents, residences; send an inquiry |
| `buyer` | Registration | Save, message, book viewings |
| `private_seller` | Choosing it in the profile | Also manage their own listings |
| `agent` | Choosing it, with a licence | Also the agent profile, and joining an agency |
| `admin` | Given by a super admin | The admin panel |
| `super_admin` | Given by a super admin | Also giving and taking admin roles |

Rules for roles (`utils/roleChangePolicy.ts`): nobody changes their own role; only a super admin gives or takes admin
roles; the last super admin cannot lose the role. Taking an admin role away signs the person out everywhere. Viewing
the site "as" another role never adds or removes a permission.

## Admin permissions

`modules/adminAccess/domain/adminRoutePermissions.ts` names the permission of every address by its first part. An
address that is not listed is refused, and a test compares the table with the real routes.

| Subject | Looking | Changing | Addresses below `/api/admin` |
|---|---|---|---|
| Dashboard | `admin.dashboard` | `admin.dashboard`, `settings.manage` for `config` | `stats`, `config` |
| Accounts | `users.read` | `users.manage` | `users`, `pending-licenses`, `approve-license`, `reject-license` |
| Roles | `admin.dashboard` | `users.assignRole` | `super-admin`, `users/:id/role`, `users/:id/two-step` (resetting it: super admins only, with a code of their own app) |
| Agencies | `agencies.read` | `agencies.manage` | `agencies` |
| Listings | `listings.read` | `listings.moderate` | `properties`, `properties-missing-coords`, `fix-coordinates`, `sync-property-schema`, `archived-listings`, `business-listings`, `villa-approvals`, `residences` |
| Inquiries | `inquiries.read` | `inquiries.manage` | `inquiries` |
| Money | `billing.read` | `billing.manage` | `subscriptions`, `payments`, `featured-subscriptions` |
| Codes and advertising | `promotions.read` | `promotions.manage` | `discount-codes`, `ad-banners`, `promo-slots` |
| Content | `content.read` | `content.manage` | `site-content`, `testimonials`, `news`, `articles`, `villa-destinations`, `city-showcase`, `city-photos` |
| Settings | `settings.read` | `settings.manage` | `site-settings`, `system-settings`, `alert-settings` |
| Emails | `email.read` | `email.manage` | `email-configs`, `email-templates`, `test-emails` |
| Markets | `market.read` | `market.manage` | `cities`, `valuation-intelligence` |
| Feeds | `feeds.read` | `feeds.manage` | `listing-sources` |
| Activity log | `audit.read` | `audit.read` | `activity-logs` |

`admin` and `super_admin` both hold all of them, as before. A narrower staff role is one more line in
`ROLE_PERMISSIONS` (`shared/authorization/permissions.ts`).

Also for the admin area:

- **Every change asks the admin to confirm that it is them**, with the password or a code of their app
  ([how](AUTHENTICATION_SECURITY.md#confirming-a-change)). Everything under `/api/admin` that is not a GET asks by
  itself (`requireConfirmedAdminChange`), so a new address cannot forget it. Exceptions are in one list,
  `modules/adminAccess/domain/changesNeedingConfirmation.ts`: previews, and resetting an admin's two-step sign-in,
  which asks for a code itself. An admin change outside `/api/admin` takes `requireConfirmedChange` after its
  permission; a test compares the route files.
- `ADMIN_IP_CHECK=true` lets only `ADMIN_ALLOWED_IPS` in. It is off by default. Fill the list first.
- Every change is written to the activity log.
- Admins sign in in two steps: [AUTHENTICATION_SECURITY.md](AUTHENTICATION_SECURITY.md#two-step-sign-in-for-admins).

## Agencies

`modules/agencyAccess/domain/agencyPolicy.ts`

| Action | Owner | Agency admin | Member | Others |
|---|---|---|---|---|
| Public page | ✓ | ✓ | ✓ | ✓ |
| Dashboard, own listings and leads | ✓ | ✓ | ✓ | – |
| Everybody's listings and leads | ✓ | ✓ | – | – |
| Money, exports, handing out leads | ✓ | ✓ | – | – |
| Edit the profile | ✓ | ✓ | – | – |
| People, invitation code, coupons | ✓ | – | – | – |

The owner cannot be removed. Somebody who left is no agency admin any more, even if an old list still has them. Nobody
is added without asking to join or using a code.

## Residences

`config/developments.ts` is the source. The owner is the person, or the owner and admins of the agency it belongs to.
Everybody else needs an active membership. Having a listing linked to a unit gives no right over the residence. Site
admins act as owner for support.

| Permission | Owner | Manager | Sales manager | Sales agent | Editor | Viewer |
|---|---|---|---|---|---|---|
| `project.edit`, `building.manage`, `floor.manage`, `scene.edit` | ✓ | ✓ | – | – | ✓ | – |
| `unit.manage`, `media.upload` | ✓ | ✓ | ✓ | – | ✓ | – |
| `listing.attach`, `listing.detach`, `availability.change` | ✓ | ✓ | ✓ | ✓ | – | – |
| `price.change` | ✓ | ✓ | ✓ | – | – | – |
| `lead.access` | ✓ | ✓ | ✓ | ✓ | – | – |
| `publish`, `team.manage` | ✓ | ✓ | – | – | – | – |
| `ownership.transfer` | ✓ | – | – | – | – | – |

## Answers

| Answer | When |
|---|---|
| 401 | Not signed in, or the session ended |
| 403 | Signed in, but not allowed. Admin refusals are recorded as `access.denied` |
| 404 | The thing does not exist, or its existence is private |
