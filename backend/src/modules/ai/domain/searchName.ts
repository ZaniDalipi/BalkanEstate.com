type Filters = Record<string, unknown>;

const NAMED_FILTERS = ['query', 'minPrice', 'maxPrice', 'beds', 'baths', 'livingRooms', 'minSqft', 'maxSqft'] as const;

/** The filters worth naming a search after. */
const relevantFilters = (filters: Filters): Filters => ({
  ...Object.fromEntries(NAMED_FILTERS.filter((key) => filters[key]).map((key) => [key, filters[key]])),
  ...(filters.sellerType !== 'any' && { sellerType: filters.sellerType }),
});

export const searchNamePrompt = (filters: Filters): string => `You are a helpful real estate assistant. Given the following JSON object of search filters, generate a concise, human-readable name for a saved search. The name should be a single, descriptive phrase.

- If there's a query (location), start with that.
- Describe price ranges like "€50k - €100k" or "over €200k" or "under €150k".
- Describe beds/baths/living rooms like "3+ beds", "2+ baths", "1+ living rooms".
- Describe size like "over 100m²" or "50-100m²".
- Mention the seller type if it's not 'any'.
- Combine these elements with commas.
- Be concise.

Example 1 Input:
{ "query": "Bitola", "maxPrice": 100000, "sellerType": "agent", "beds": 3, "baths": 2 }
Example 1 Output:
Bitola, under €100k, by agent, 3+ beds, 2+ baths

Example 2 Input:
{ "minPrice": 250010, "beds": 4, "livingRooms": 2 }
Example 2 Output:
Over €250k, 4+ beds, 2+ living rooms

Example 3 Input:
{ "query": "Belgrade", "sellerType": "private" }
Example 3 Output:
Belgrade, private listings

Example 4 Input:
{ "query": "Zagreb", "minSqft": 100 }
Example 4 Output:
Zagreb, over 100m²

Now, generate a name for this filter object:
${JSON.stringify(relevantFilters(filters))}

Return only the generated name string, without any markdown or extra text.`;

export const areaNamePrompt = (lat: number, lng: number): string => `You are a helpful real estate assistant. Given the following latitude and longitude coordinates, generate a concise, human-readable name for the geographic area they represent. The name should be suitable for a saved search.

- Identify the most prominent feature at or very near these coordinates. This could be a village, a specific neighborhood, a mountain, a well-known park, or a coastal area.
- The name should be short and descriptive, under 5 words.
- For example: "Sirogojno Village Area", "Zlatibor Mountain Center", "Near Partizanska Street, Zlatibor".

Coordinates:
Latitude: ${lat}
Longitude: ${lng}

Return only the generated name string, without any markdown or extra text.`;
