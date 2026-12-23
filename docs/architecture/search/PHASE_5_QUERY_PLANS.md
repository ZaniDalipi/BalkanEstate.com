# Phase 5: what the database does for each search

Recorded 2026-12-23 with `npm run explain:searches -- 50000` (in `backend/`): the real search code on 50,000 generated
listings in an in-memory MongoDB, read from its profiler. Run it again after changing `searchFilter.ts` or an index.
Real data differs, so compare on a copy of production before relying on the times.

"List" is a page of 100, "count" the total, "map" the counts per spot. Where a request takes several steps, the one that
read the most is shown. `status` alone never narrows much, so counting everything reads everything.

| Search | Request | Index | Listings read | Time (ms) |
|---|---|---|---|---|
| No filters | list | status, lastRenewed | 622 | 5 |
| No filters | count | status, lastRenewed + soldAt | 42496 | 117 |
| No filters | map | status, lastRenewed + soldAt | 42496 | 154 |
| For sale, 5+ beds | list | listingType, status, lastRenewed, beds, price, propertyType, country | 336 | 19 |
| For sale, 5+ beds | count | listingType, lat, lng, beds, price, propertyType | 8912 | 31 |
| For sale, 5+ beds | map | listingType, lat, lng, beds, price, propertyType | 8912 | 43 |
| Albania, 5+ beds | list | listingType, status, lastRenewed, beds, price, propertyType, country | 160 | 26 |
| Albania, 5+ beds | count | listingType, status, lastRenewed, beds, price, propertyType, country + soldAt | 1867 | 38 |
| Albania, 5+ beds | map | listingType, status, lastRenewed, beds, price, propertyType, country + soldAt | 1867 | 40 |
| One city, cheapest first | list | city, status, lastRenewed | 5474 | 55 |
| One city, cheapest first | count | city, status, lastRenewed + soldAt | 5531 | 14 |
| One city, cheapest first | map | city, status, lastRenewed + soldAt | 5531 | 20 |
| Price range, cheapest first | list | listingType, lat, lng, beds, price, propertyType | 3029 | 63 |
| Price range, cheapest first | count | listingType, lat, lng, beds, price, propertyType | 3029 | 10 |
| Price range, cheapest first | map | listingType, lat, lng, beds, price, propertyType | 3029 | 14 |
| One city on the map | list | listingType, status, lastRenewed, beds, price, propertyType, country | 2082 | 38 |
| One city on the map | count | listingType, lat, lng, beds, price, propertyType | 3787 | 13 |
| One city on the map | map | listingType, lat, lng, beds, price, propertyType | 3787 | 17 |
| Map, beds and price | list | listingType, lat, lng, beds, price, propertyType | 990 | 37 |
| Map, beds and price | count | listingType, lat, lng, beds, price, propertyType | 990 | 3 |
| Map, beds and price | map | listingType, lat, lng, beds, price, propertyType | 990 | 7 |
| Rent, let homes too | list | listingType, status, lastRenewed, beds, price, propertyType, country | 101 | 2 |
| Rent, let homes too | count | listingType, status, lastRenewed, beds, price, propertyType, country | 2 | 0 |
| Rent, let homes too | map | listingType, status, lastRenewed, beds, price, propertyType, country | 13521 | 43 |
| Luxury villas | list | propertyType, status, lastRenewed | 450 | 5 |
| Luxury villas | count | propertyType, status, lastRenewed + soldAt | 8750 | 24 |
| Luxury villas | map | propertyType, status, lastRenewed + soldAt | 8750 | 35 |
| Text | list | _fts, _ftsx | 462 | 1 |
| Text | count | _fts, _ftsx | 462 | 1 |
| Text | map | _fts, _ftsx | 462 | 1 |
| Amenity | list | lat, lng | 5819 | 181 |
| Amenity | count | lat, lng | 5819 | 56 |
| Amenity | map | lat, lng | 5877 | 103 |
| Page 200 | list | status, lastRenewed | 22155 | 104 |
| Page 200 | count | status, lastRenewed + soldAt | 42496 | 116 |
| Page 200 | map | status, lastRenewed + soldAt | 42496 | 166 |

Before this phase, "No filters", "One city" without sale or rent, and "Luxury villas" read all listings for a list: their
indexes did not have the search's case-insensitive collation, and MongoDB does not use such an index to compare text.
Three indexes were replaced (`search_any`, `search_type`, `search_city`), so the collection stays at 63 of 64.

## Agents, by text

Names and towns are on the user account. The matching people are now looked up first, instead of joining every agent.

| Search | 5,000 agents | 20,000 agents |
|---|---|---|
| A name | 206 → 30 ms | 721 → 90 ms |
| A city | 223 → 58 ms | 712 → 148 ms |
| Sorted by name, no text | 149 → 148 ms | 571 → 576 ms |

The directories keep matching anywhere in a word ("ovic" finds "Petrović"), which no MongoDB index serves: the time grows
with the number of agents. The pattern is the visitor's text, escaped and at most 100 characters.
