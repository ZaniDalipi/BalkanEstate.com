/**
 * Interior design styles for the AI Room Styler UI.
 * `id` must match the backend catalog in backend/src/modules/ai/domain/roomStyles.ts.
 * The authoritative prompt lives on the backend; here we only need the
 * display label and a short blurb. Styles are based on Zillow's guide.
 */
export interface RoomStyleOption {
  id: string;
  label: string;
  blurb: string;
}

export const ROOM_STYLE_OPTIONS: RoomStyleOption[] = [
  { id: 'no-furniture', label: 'No Furniture', blurb: 'Empty the room — remove all furniture' },
  { id: 'scandinavian', label: 'Scandinavian', blurb: 'Light woods, whites & cozy minimalism' },
  { id: 'modern', label: 'Modern', blurb: 'Clean lines & neutral simplicity' },
  { id: 'contemporary', label: 'Contemporary', blurb: 'Current, sleek & sophisticated' },
  { id: 'minimalist', label: 'Minimalist', blurb: 'Only the essentials, calm & airy' },
  { id: 'mid-century-modern', label: 'Mid-Century Modern', blurb: 'Retro 50s–60s warmth & curves' },
  { id: 'industrial', label: 'Industrial', blurb: 'Brick, metal & raw warehouse edge' },
  { id: 'bohemian', label: 'Bohemian', blurb: 'Layered, earthy & plant-filled' },
  { id: 'farmhouse', label: 'Modern Farmhouse', blurb: 'Cozy, rustic & welcoming' },
  { id: 'rustic', label: 'Rustic', blurb: 'Reclaimed wood, stone & natural' },
  { id: 'coastal', label: 'Coastal', blurb: 'Breezy whites, blues & linen' },
  { id: 'traditional', label: 'Traditional', blurb: 'Timeless, rich & refined' },
  { id: 'transitional', label: 'Transitional', blurb: 'Classic meets modern balance' },
  { id: 'art-deco', label: 'Art Deco', blurb: 'Glamorous geometry & jewel tones' },
  { id: 'mediterranean', label: 'Mediterranean', blurb: 'Terracotta, arches & warm tile' },
  { id: 'arts-and-crafts', label: 'Arts & Crafts', blurb: 'Craftsman woodwork & artisan detail' },
  { id: 'biophilic', label: 'Biophilic', blurb: 'Greens, plants & nature-connected' },
  { id: 'cottagecore', label: 'Cottagecore', blurb: 'Nostalgic florals & cozy charm' },
  { id: 'japandi', label: 'Japandi', blurb: 'Japanese + Scandi calm minimalism' },
  { id: 'maximalism', label: 'Maximalism', blurb: 'Bold layers, patterns & color' },
  { id: 'shabby-chic', label: 'Shabby Chic', blurb: 'Distressed vintage & soft romance' },
  { id: 'southwestern', label: 'Southwestern', blurb: 'Desert tones, adobe & woven rugs' },
  { id: 'memphis', label: 'Memphis', blurb: 'Playful 80s shapes & bright pops' },
  { id: 'hollywood-regency', label: 'Hollywood Regency', blurb: 'Glam velvet, gold & mirrors' },
  { id: '1970s-revival', label: '1970s Revival', blurb: 'Retro greens, oranges & rattan' },
];

/**
 * Exterior / architectural styles — shown when the user toggles to "Exterior".
 * Ids must match the backend EXTERIOR_STYLES catalog (prefixed `ext-`).
 */
export const EXTERIOR_STYLE_OPTIONS: RoomStyleOption[] = [
  { id: 'ext-refresh', label: 'Refresh & Landscaping', blurb: 'Tidy the yard — keep the house' },
  { id: 'ext-modern', label: 'Modern', blurb: 'Render, glass & clean lines' },
  { id: 'ext-contemporary', label: 'Contemporary', blurb: 'Mixed cladding & bold tones' },
  { id: 'ext-mediterranean', label: 'Mediterranean Villa', blurb: 'Stucco, terracotta & arches' },
  { id: 'ext-farmhouse', label: 'Modern Farmhouse', blurb: 'Board-and-batten & porch' },
  { id: 'ext-traditional', label: 'Traditional / Colonial', blurb: 'Brick, shutters & symmetry' },
  { id: 'ext-craftsman', label: 'Craftsman', blurb: 'Gables, wood & stone porch' },
  { id: 'ext-rustic', label: 'Rustic Cabin', blurb: 'Timber, log & stone' },
  { id: 'ext-tudor', label: 'Tudor', blurb: 'Half-timbering & steep gables' },
];
