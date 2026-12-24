import { Type } from '@google/genai';
import { apiLogger } from '../../../../infrastructure/logging/logger';
import { withTextModel } from '../../../../infrastructure/ai/geminiModels';
import { getAI, retryWithBackoff } from './geminiClient';

export interface DistanceCalculationResult {
  distanceToCenter: number;
  distanceToSea: number;
  distanceToSchool: number;
  distanceToHospital: number;
}

/**
 * Get neighborhood insights for a given location
 * Uses Google's Gemini AI to generate contextual information about the area
 */
export const getNeighborhoodInsights = async (
  lat: number,
  lng: number,
  address: string,
  city: string,
  country: string,
  language: string = 'English'
): Promise<string> => {
  const prompt = `
You are a helpful local guide for the "Balkan Estate" real estate agency.
A user is looking at a property located at ${address}, ${city}, ${country} (coordinates: ${lat}, ${lng}).

**IMPORTANT: Your entire response MUST be written in ${language}. Do not use English unless ${language} is English.**

Based on these coordinates, generate a proximity-based summary of the neighborhood. Your response should be helpful for someone considering moving there. Structure your response as a short introductory paragraph followed by a bulleted list.

**Crucially, identify specific, named points of interest and describe how close they are.** Focus on:
- **Schools:** Name specific schools (e.g., "Ivan Gundulić Elementary School").
- **Parks:** Name specific parks (e.g., "Kalemegdan Park").
- **Public Transport:** Name specific train, tram, or bus stations.
- **Other Amenities:** Mention key markets, cafes, or cultural sites by name if they are significant landmarks.

Use phrases like "a short walk to...", "just 5 minutes from...", "conveniently close to..." (translated appropriately to ${language}). Keep the tone friendly and informative. Do not mention the specific coordinates in your response. The response should be in markdown format.

Remember: Write the ENTIRE response in ${language}.
`;

  try {
    const result = await withTextModel((model) => retryWithBackoff(() =>
      getAI().models.generateContent({
        model,
        contents: prompt,
      })
    ));

    if (!result.text) {
      throw new Error("No text returned from Gemini API");
    }

    return result.text.trim();
  } catch (e) {
    apiLogger.error("Error fetching neighborhood insights:", e instanceof Error ? e.message : String(e));
    throw new Error("Could not retrieve neighborhood insights at this time. Please try again later.");
  }
};

/**
 * Calculate estimated distances from a property to key amenities
 * Uses Gemini AI to estimate distances based on geographic knowledge
 */
export const calculatePropertyDistances = async (
  address: string,
  city: string,
  country: string,
  lat: number,
  lng: number
): Promise<DistanceCalculationResult> => {
  const prompt = `You are a geographic analyst specializing in property locations. Analyze the following property location and provide estimated distances to key amenities:

Property Address: ${address}
City: ${city}
Country: ${country}
Coordinates: ${lat}, ${lng}

Based on your knowledge of ${city}, ${country} and typical urban planning in the region, provide realistic distance estimates (in kilometers) to the following locations:

1. **distanceToCenter**: Distance to the city center/downtown area (main commercial/cultural hub)
2. **distanceToSea**: Distance to the nearest sea, beach, or major waterfront (if landlocked or very far, use 999 km as indicator)
3. **distanceToSchool**: Distance to the nearest primary or secondary school
4. **distanceToHospital**: Distance to the nearest hospital or major medical facility

Provide accurate estimates based on:
- The property's coordinates and address
- Typical infrastructure and amenities in ${city}
- Regional geography and city layout
- For sea distance: consider if the country/city is coastal or landlocked

Return ONLY a JSON object with the four distance values as numbers (in kilometers, rounded to 1 decimal place).
If a location type doesn't apply (e.g., sea for landlocked cities), use 999 to indicate "not applicable/very far".`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      distanceToCenter: {
        type: Type.NUMBER,
        description: 'Distance in km to city center/downtown',
      },
      distanceToSea: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest sea/beach (999 if landlocked)',
      },
      distanceToSchool: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest school',
      },
      distanceToHospital: {
        type: Type.NUMBER,
        description: 'Distance in km to nearest hospital',
      },
    },
    required: ['distanceToCenter', 'distanceToSea', 'distanceToSchool', 'distanceToHospital'],
  };

  const result = await withTextModel((model) => retryWithBackoff(() =>
    getAI().models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      },
    })
  ));

  if (!result.text) {
    throw new Error("No text returned from Gemini API");
  }

  try {
    const jsonText = result.text.trim();
    const sanitizedJsonText = jsonText.replace(/^```json\n/, '').replace(/\n```$/, '');
    const parsedResult = JSON.parse(sanitizedJsonText);
    return parsedResult as DistanceCalculationResult;
  } catch (_e) {
    throw new Error("Failed to calculate distances. Using default values.");
  }
};
