/** What `xssSanitizer` writes into a request body, back to the characters that were sent. */
const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#96;': '`' };

export const decodeEntities = (text: string): string =>
  text.replace(/&(?:lt|gt|quot|#x27|#96);/g, (entity) => ENTITIES[entity]);
