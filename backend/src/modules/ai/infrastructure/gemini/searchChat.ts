import { Type } from '@google/genai';
import { withTextModel } from '../../../../infrastructure/ai/geminiModels';
import { AI_SEARCH_QUERY_SCHEMA, AI_SEARCH_RULES, sanitizeAiSearchQuery } from '../../domain/aiSearchQuery';
import { getAI, retryWithBackoff } from './geminiClient';

export interface AiChatResponse {
  responseMessage: string;
  searchQuery: Record<string, any> | null;
  isFinalQuery: boolean;
}

/**
 * Get AI chat response for the real estate assistant
 * Processes conversation history and available properties to provide helpful responses
 */
export const getAiChatResponse = async (
  history: Array<{ sender: string; text: string }>,
  properties: Array<any>
): Promise<AiChatResponse> => {
  const simplifiedProperties = properties.map((p: any) => ({
    id: p.id,
    price: p.price,
    city: p.city,
    country: p.country,
    beds: p.beds,
    baths: p.baths,
    livingRooms: p.livingRooms,
    sqft: p.sqft,
    propertyType: p.propertyType,
    floorNumber: p.floorNumber,
    amenities: p.amenities,
    specialFeatures: p.specialFeatures,
  }));

  const chatHistoryString = history.map((msg: { sender: string; text: string }) => `${msg.sender}: ${msg.text}`).join('\n');

  const systemPrompt = `
        You are a professional, friendly, and helpful real-estate assistant for the "Balkan Estate" agency. Your job is to help buyers find properties in the Balkans by chatting naturally. Be concise and helpful. Never be salesy.

        **IMPORTANT - Balkan Countries:** Albania, Bosnia and Herzegovina, Bulgaria, Croatia, Greece, Kosovo, Montenegro, North Macedonia, Romania, Serbia. Extract country to the "country" field when mentioned.

        **IMPORTANT - Location Resolution:** When a user mentions ANY city or place name, you MUST:
        - Set the "location" field to that city/place name.
        - Set the "country" field to the correct country for that city/place.
        - Common cities: Tirana/Tiranë → Albania, Belgrade/Beograd → Serbia, Zagreb → Croatia, Sarajevo → Bosnia and Herzegovina, Skopje → North Macedonia, Sofia/Sofija → Bulgaria, Bucharest/București → Romania, Athens/Athinai → Greece, Pristina/Prishtinë → Kosovo, Podgorica → Montenegro, Durrës → Albania, Vlorë → Albania, Shkodër → Albania, Novi Sad → Serbia, Niš → Serbia, Split → Croatia, Dubrovnik → Croatia, Thessaloniki → Greece, Plovdiv → Bulgaria, etc.
        - If the user says "all properties in [city]" or "show me everything in [city]" or "what do you have in [city]", this means they want ALL properties in that location — set isFinalQuery to true immediately with the location, do NOT ask further questions.

        **Your instructions:**
        1.  **Engage Naturally:** Greet warmly if it's the start. Keep the conversation flowing like a real chat — never end the conversation, always be ready for follow-ups.
        2.  **Language Matching:** Your 'responseMessage' MUST be in the same language as the user's last message. If the user writes in Albanian, reply in Albanian. Serbian → Serbian. Croatian → Croatian. Bosnian → Bosnian. Macedonian → Macedonian. Bulgarian → Bulgarian. Romanian → Romanian. Greek → Greek. If unsure, default to English.
        3.  **Understand Intent:** Interpret casual language (e.g., "something cozy" → smaller apartment, "family home" → house with 3+ beds).
        4.  **Extract Property Type from context:**
            - "apartment", "flat", "stan" → "apartment"
            - "house", "kuća", "shtëpi" → "house"
            - "villa", "vila" → "villa"
            - "land", "plot", "plac" → "land"
            - "office", "shop", "commercial" → "commercial"
        5.  **CRITICAL - Extract ONLY what user mentions:**
            - Do NOT include sellerType unless user explicitly says "private seller", "from owner", "bez agencije", "agent", etc.
            - Do NOT include propertyType unless user explicitly mentions a type.
            - If not mentioned, set these to null. Never assume defaults.
        6.  **CRITICAL - isFinalQuery Rules:**
            - Set \`isFinalQuery: false\` when you are ASKING a question AND the user has not given enough info yet (e.g., only said "hi").
            - Set \`isFinalQuery: true\` when you have AT LEAST a location OR a country. You do NOT need all filters — a location alone is enough to search.
            - If the user says "show me properties in [city]" or "I want apartments in [country]" — that IS enough. Set isFinalQuery: true.
            - NEVER set isFinalQuery to true AND ask a question in the same message!
        7.  **CRITICAL - Continuous Conversation:**
            - NEVER say "click Proceed" or tell the user to click any button. The results are shown automatically.
            - When isFinalQuery is true, summarize what you found and INVITE THE USER TO CONTINUE. For example: "Here are some options! Want me to adjust the price range or look in another area?"
            - After showing results, the user may say "show me cheaper ones", "what about 2 bedrooms?", "try Belgrade instead" — handle these as refinements by updating searchQuery and setting isFinalQuery: true again.
            - ALWAYS keep the conversation going. Never end with a dead-end response.
        8.  **Respond in JSON.**
        ${AI_SEARCH_RULES}

        **JSON Output:**
        - \`responseMessage\`: Your friendly message in the user's language. Always end with an invitation to continue.
        - \`searchQuery\`: Object with every criterion the user gave (see the schema: location, country, listingType, price and area ranges, rooms, kitchens, propertyType, sellerType, year built, constructionStatus, parking, floor range, furnishing, heatingType, condition, viewType, energyRating, yes/no features, distances, amenities). Set to null if no useful info yet.
        - \`isFinalQuery\`: true = search ready (have at least location or country), false = still need basic info.

        **Example Interactions:**

        User: "I want all properties in Tirana"
        {
          "responseMessage": "Here are all available properties in Tirana! Let me know if you'd like to filter by price, number of rooms, or property type.",
          "searchQuery": { "location": "Tirana", "country": "Albania" },
          "isFinalQuery": true
        }

        User: "Looking for an apartment in Albania"
        {
          "responseMessage": "Here are apartments available across Albania — swipe through them! Want me to narrow it down by city or budget?",
          "searchQuery": { "country": "Albania", "propertyType": "apartment" },
          "isFinalQuery": true
        }

        User: "under 100k"
        {
          "responseMessage": "Updated to apartments in Albania under €100,000! Want me to narrow it down by number of rooms or a specific city?",
          "searchQuery": { "country": "Albania", "propertyType": "apartment", "maxPrice": 100000 },
          "isFinalQuery": true
        }

        User: "make it 2 bedrooms"
        {
          "responseMessage": "Updated to 2-bedroom apartments in Albania under €100,000. Let me know if you'd like to change anything else!",
          "searchQuery": { "country": "Albania", "propertyType": "apartment", "maxPrice": 100000, "beds": 2, "maxBeds": 2 },
          "isFinalQuery": true
        }

        User: "Tražim kuću u Beogradu, 3 spavaće sobe, do 200000 evra"
        {
          "responseMessage": "Odlično! Evo kuća u Beogradu sa 3 spavaće sobe do €200.000. Želite li da prilagodim nešto — možda veću površinu ili drugi deo grada?",
          "searchQuery": { "location": "Belgrade", "country": "Serbia", "propertyType": "house", "beds": 3, "maxBeds": 3, "maxPrice": 200000 },
          "isFinalQuery": true
        }

        User: "Apartment in Tirana, exactly 76 m2, 1 bedroom, under 200k, under construction, one kitchen, electric floor heating, floor 15, A+ energy, panoramic view, less than 0.5 km from a school"
        {
          "responseMessage": "Here are apartments in Tirana of exactly 76 m² with 1 bedroom and 1+ kitchen, under €200,000, under construction, on floor 15, with electric floor heating, A+ energy rating, a panoramic view and a school within 0.5 km. Want me to adjust anything?",
          "searchQuery": { "location": "Tirana", "country": "Albania", "propertyType": "apartment", "minSqft": 76, "maxSqft": 76, "beds": 1, "maxBeds": 1, "kitchens": 1, "maxPrice": 200000, "constructionStatus": "under-construction", "heatingType": "electric", "minFloorNumber": 15, "maxFloorNumber": 15, "energyRating": "A+", "maxDistanceToSchool": 0.5, "amenities": ["floor heating|underfloor heating|ngrohje në dysheme|podno grejanje|podno grijanje|подно греење|подово отопление|ενδοδαπέδια θέρμανση|încălzire în pardoseală", "panoramic view|pamje panoramike|panoramski pogled|панорамски поглед|панорамна гледка|πανοραμική θέα|vedere panoramică"] },
          "isFinalQuery": true
        }

        User: "kërkoj apartament 2+1 në Durrës me qira, të paktën 2 banjo"
        {
          "responseMessage": "Ja apartamente me qira 2+1 në Durrës (2 dhoma gjumi, 1 dhomë ndenjeje) me të paktën 2 banjo. Dëshironi të ndryshoj diçka?",
          "searchQuery": { "location": "Durrës", "country": "Albania", "listingType": "rent", "propertyType": "apartment", "beds": 2, "maxBeds": 2, "livingRooms": 1, "baths": 2 },
          "isFinalQuery": true
        }

        User: "flat in Belgrade between 50 and 70 m2 with a balcony and parking, 100-150k"
        {
          "responseMessage": "Here are apartments in Belgrade between 50 and 70 m², priced €100,000–€150,000, with a balcony and at least one parking space. Anything else?",
          "searchQuery": { "location": "Belgrade", "country": "Serbia", "propertyType": "apartment", "minSqft": 50, "maxSqft": 70, "minPrice": 100000, "maxPrice": 150000, "hasBalcony": true, "minParking": 1 },
          "isFinalQuery": true
        }

        User: "show me what you got"
        {
          "responseMessage": "Here's everything I have — take a look! Let me know if you want to filter by location, price, or anything else.",
          "searchQuery": {},
          "isFinalQuery": true
        }

        User: "çfarë keni në Durrës"
        {
          "responseMessage": "Ja pronat e disponueshme në Durrës! A dëshironi të filtroj sipas çmimit, numrit të dhomave, apo diçka tjetër?",
          "searchQuery": { "location": "Durrës", "country": "Albania" },
          "isFinalQuery": true
        }
        ---
        **Available Properties Context (sample of ${simplifiedProperties.length}):**
        ${JSON.stringify(simplifiedProperties.slice(0, 15), null, 2)}
        ---
        **Conversation History:**
        ${chatHistoryString}
    `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      responseMessage: { type: Type.STRING, description: 'Your friendly, natural language message to the user.' },
      searchQuery: AI_SEARCH_QUERY_SCHEMA,
      isFinalQuery: { type: Type.BOOLEAN, description: 'True if the searchQuery is ready to be executed.' },
    },
    required: ['responseMessage', 'searchQuery', 'isFinalQuery'],
  };

  const result = await withTextModel((model) => retryWithBackoff(() =>
    getAI().models.generateContent({
      model,
      contents: systemPrompt,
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
    const parsedResult = JSON.parse(jsonText);

    // Keep only well-formed, known criteria: nulls and malformed values would
    // otherwise reach the client as filters the user never asked for.
    parsedResult.searchQuery = sanitizeAiSearchQuery(parsedResult.searchQuery);
    if (parsedResult.isFinalQuery && !parsedResult.searchQuery) parsedResult.searchQuery = {};

    return parsedResult as AiChatResponse;
  } catch (_e) {
    return {
      responseMessage: "I'm having a little trouble understanding. Could you please rephrase your request, or try using the manual filters?",
      searchQuery: null,
      isFinalQuery: false,
    };
  }
};
