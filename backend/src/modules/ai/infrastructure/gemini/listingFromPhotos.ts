import { Type } from '@google/genai';
import { withTextModel } from '../../../../infrastructure/ai/geminiModels';
import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '../../../../shared/listing/propertyImageTags';
import { getAI, retryWithBackoff } from './geminiClient';

export interface ImageTag {
  index: number;
  tag: PropertyImageTag;
}

export interface PropertyAnalysisResult {
  bedrooms: number;
  bathrooms: number;
  living_rooms: number;
  sq_meters: number;
  year_built: number;
  parking_spots: number;
  amenities: string[];
  key_features: string[];
  materials: string[];
  description: string;
  image_tags: ImageTag[];
  property_type: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'other';
  floor_number?: number;
  total_floors?: number;
}

export interface LocationContext {
  country?: string;
  city?: string;
  address?: string;
}

/**
 * Generate property description and analysis from uploaded images
 * Uses Gemini vision capabilities to analyze property photos
 */
export const generateDescriptionFromImages = async (
  images: Buffer[],
  mimeTypes: string[],
  language: string,
  propertyType: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land' | 'other',
  location?: LocationContext
): Promise<PropertyAnalysisResult> => {
  // Convert buffers to base64 inline data parts for Gemini API
  const imageParts = images.map((buffer, i) => ({
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: mimeTypes[i] || 'image/jpeg',
    },
  }));

  // Build location context string if provided
  const locationInfo = location && (location.country || location.city || location.address)
    ? `
    **LOCATION CONTEXT:**
    ${location.country ? `- Country: ${location.country}` : ''}
    ${location.city ? `- City: ${location.city}` : ''}
    ${location.address ? `- Address/Neighborhood: ${location.address}` : ''}

    Use this location information to make the description more specific and relevant. Mention local landmarks, nearby attractions, or neighborhood characteristics that would be typical for this area. The description should reflect the character of ${location.city || location.country || 'the area'}.
    `
    : 'The property is located somewhere in the Balkans.';

  const prompt = `You are a professional real estate analyst specializing in Balkan properties. Analyze the following images for a property that is a(n) "${propertyType}". Based on the images and knowing its type, provide a detailed, accurate analysis.

    ${locationInfo}

    The description should be written in ${language} and be tailored specifically for a(n) "${propertyType}". Provide the following details in a JSON object:

    Always make sure to organize the text in a bullet list format where applicable for clarity.

    1.  **description**: A compelling and detailed property description in ${language}, starting with a short intro paragraph and then a bulleted list of "Key Features" and "Materials & Construction". Make sure the tone and focus of the description are appropriate for a(n) "${propertyType}". The description should highlight what makes this property unique and desirable.

    2.  **bedrooms**: Count the number of bedrooms visible in the images. Look for rooms with beds, closets, or typical bedroom furniture. Be precise.

    3.  **bathrooms**: Count the number of bathrooms visible. Look for rooms with toilets, sinks, showers, or bathtubs. Include both full bathrooms and half-baths.

    4.  **living_rooms**: Count the number of living rooms or common areas visible. Look for rooms with sofas, TVs, or social seating arrangements.

    5.  **sq_meters**: Provide a realistic estimation of the total square meters based on room sizes, layout, and property type. For apartments, typical range is 40-150m². For houses, 80-300m². For villas, 150-500m².

    6.  **year_built**: Estimate the construction year based on architectural style, materials, fixtures, and overall condition. Consider: modern (2010+), contemporary (2000-2010), established (1980-2000), older (pre-1980).

    7.  **parking_spots**: Count visible parking spaces including garages, driveways, or designated parking areas. If none are visible, use 0.

    8.  **amenities**: List observable amenities such as "swimming pool", "balcony", "garden", "terrace", "fireplace", "walk-in closet", "laundry room", "basement", "attic". Only include amenities clearly visible in the images.

    9.  **key_features**: List distinctive selling points like "modern kitchen with granite countertops", "hardwood floors throughout", "panoramic city view", "high ceilings", "open floor plan", "renovated bathroom", "built-in wardrobes". Be specific and descriptive.

    10. **materials**: Identify prominent building and finishing materials visible in the images (e.g., "brick exterior", "marble floors", "wood beams", "stainless steel appliances", "ceramic tiles", "stone facade", "parquet flooring").

    11. **image_tags**: CAREFULLY analyze each image and assign the MOST APPROPRIATE tag. Guidelines:
        - 'exterior': Outside views of the building, facade, entrance, or yard
        - 'living_room': Main living areas with sofas, TV, or social seating
        - 'kitchen': Kitchen areas with appliances or counters
        - 'dining_room': A room or area centred on a dining table
        - 'bedroom': Bedrooms with a bed or sleeping area
        - 'kids_room': Children's bedrooms or playrooms (toys, bunk/small beds)
        - 'bathroom': Rooms with a shower or bathtub
        - 'wc': Separate toilets with only a toilet and small sink (no shower/bath)
        - 'hallway': Corridors, entrance halls, or stairways inside the home
        - 'office': Studies or home offices with a desk
        - 'laundry': Laundry rooms with washer/dryer
        - 'storage': Storage rooms, pantries, or walk-in closets
        - 'balcony': Balconies or loggias
        - 'terrace': Terraces, patios, or roof terraces
        - 'garden': Gardens, lawns, or landscaped yards
        - 'pool': Swimming pools
        - 'garage': Garages or covered parking spaces
        - 'basement': Basements or cellars
        - 'attic': Attics or loft spaces under the roof
        - 'view': Photos whose main subject is the view from the property
        - 'other': Anything that fits none of the above or is unclear

        The output must be an array where EVERY image gets a tag. Array length must equal number of images. Each object has 'index' (0-based) and 'tag'.

    12. **property_type**: Confirm the property type. It must be "${propertyType}".

    13. **floor_number**: If the property is an 'apartment', estimate which floor it's on (1-20). Look for views, elevator buttons, or stairwell clues. If not an apartment or unclear, omit this field.

    14. **total_floors**: If the property is a 'house' or 'villa', count the number of floors visible (typically 1-4). If not a house/villa or unclear, omit this field.



    IMPORTANT: Ensure image_tags array has exactly ${images.length} entries, one for each image provided. Be accurate and thorough in your analysis.

    Please provide only the JSON object as a response.
    `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      description: { type: Type.STRING, description: 'A compelling and detailed property description with an intro and bulleted lists for "Key Features" and "Materials & Construction".' },
      bedrooms: { type: Type.INTEGER, description: 'The number of bedrooms visible.' },
      bathrooms: { type: Type.INTEGER, description: 'The number of bathrooms visible.' },
      living_rooms: { type: Type.INTEGER, description: 'The number of living rooms visible.' },
      sq_meters: { type: Type.NUMBER, description: 'An estimation of the total square meters.' },
      year_built: { type: Type.INTEGER, description: 'An estimation of the year the property was built.' },
      parking_spots: { type: Type.INTEGER, description: 'The number of parking spots available.' },
      amenities: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of amenities observed.',
      },
      key_features: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of key selling points.',
      },
      materials: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of prominent building materials seen.',
      },
      image_tags: {
        type: Type.ARRAY,
        description: 'Tags for each image provided.',
        items: {
          type: Type.OBJECT,
          properties: {
            index: { type: Type.INTEGER },
            tag: {
              type: Type.STRING,
              enum: [...PROPERTY_IMAGE_TAGS],
            },
          },
          required: ['index', 'tag'],
        },
      },
      property_type: {
        type: Type.STRING,
        enum: [propertyType],
        description: `The type of the property, which must be '${propertyType}'.`,
      },
      floor_number: {
        type: Type.INTEGER,
        description: 'The floor the apartment is on. Only for apartments.',
        nullable: true,
      },
      total_floors: {
        type: Type.INTEGER,
        description: 'The total number of floors. Only for houses or villas.',
        nullable: true,
      },
    },
    required: ['description', 'bedrooms', 'bathrooms', 'living_rooms', 'sq_meters', 'year_built', 'parking_spots', 'amenities', 'key_features', 'materials', 'image_tags', 'property_type'],
  };

  const result = await withTextModel((model) => retryWithBackoff(() =>
    getAI().models.generateContent({
      model,
      contents: { parts: [{ text: prompt }, ...imageParts] },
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
    return parsedResult as PropertyAnalysisResult;
  } catch (_e) {
    throw new Error("Failed to get a valid response from the AI. Please try again.");
  }
};
