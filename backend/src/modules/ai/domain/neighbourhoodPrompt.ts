export interface NeighbourhoodPlace {
  lat: number;
  lng: number;
  address: string;
  city: string;
  country: string;
}

/** The request for a neighbourhood report, answered in markdown in `language`. */
export const neighbourhoodPrompt = ({ lat, lng, address, city, country }: NeighbourhoodPlace, language: string): string => `You are a helpful local guide for the "Balkan Estate" real estate agency.
A user is looking at a property located at ${address}, ${city}, ${country} (coordinates: ${lat}, ${lng}).

**IMPORTANT: Your entire response MUST be written in ${language}. Do not use English unless ${language} is English.**

Based on these coordinates, generate a proximity-based summary of the neighborhood. Your response should be helpful for someone considering moving there. Structure your response as a short introductory paragraph followed by a bulleted list.

**Crucially, identify specific, named points of interest and describe how close they are.** Focus on:
- **Schools:** Name specific schools (e.g., "Ivan Gundulić Elementary School").
- **Parks:** Name specific parks (e.g., "Kalemegdan Park").
- **Public Transport:** Name specific train, tram, or bus stations.
- **Other Amenities:** Mention key markets, cafes, or cultural sites by name if they are significant landmarks.

Only name places you are confident exist in this area. Where you are unsure, describe what the area typically offers without inventing a name.

Use phrases like "a short walk to...", "just 5 minutes from...", "conveniently close to..." (translated appropriately to ${language}). Keep the tone friendly and informative. Do not mention the specific coordinates in your response. The response should be in markdown format.

Remember: Write the ENTIRE response in ${language}.`;
