import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '../../../shared/listing/propertyImageTags';
import type { PropertyType } from '../../../shared/listing/propertyTypes';

export interface LocationContext {
  country?: string;
  city?: string;
  address?: string;
}

export interface ImageTag {
  index: number;
  tag: PropertyImageTag;
}

/** What the listing form is filled in with. */
export interface ListingAnalysis {
  description: string;
  bedrooms: number;
  bathrooms: number;
  living_rooms: number;
  sq_meters: number;
  year_built: number;
  parking_spots: number;
  amenities: string[];
  key_features: string[];
  materials: string[];
  image_tags: ImageTag[];
  property_type: PropertyType;
  floor_number?: number;
  total_floors?: number;
}

const integer = (description: string) => ({ type: 'integer', description });
const strings = (description: string) => ({ type: 'array', items: { type: 'string' }, description });

/** JSON Schema of a ListingAnalysis; the two floor fields are the optional ones. */
export const listingAnalysisSchema = (propertyType: PropertyType) => ({
  type: 'object',
  properties: {
    description: { type: 'string', description: 'A compelling and detailed property description with an intro and bulleted lists for "Key Features" and "Materials & Construction".' },
    bedrooms: integer('The number of bedrooms visible.'),
    bathrooms: integer('The number of bathrooms visible.'),
    living_rooms: integer('The number of living rooms visible.'),
    sq_meters: { type: 'number', description: 'An estimation of the total square meters.' },
    year_built: integer('An estimation of the year the property was built.'),
    parking_spots: integer('The number of parking spots available.'),
    amenities: strings('A list of amenities observed.'),
    key_features: strings('A list of key selling points.'),
    materials: strings('A list of prominent building materials seen.'),
    image_tags: {
      type: 'array',
      description: 'Tags for each image provided.',
      items: {
        type: 'object',
        properties: { index: { type: 'integer' }, tag: { type: 'string', enum: [...PROPERTY_IMAGE_TAGS] } },
        required: ['index', 'tag'],
        additionalProperties: false,
      },
    },
    property_type: { type: 'string', enum: [propertyType], description: `The type of the property, which must be '${propertyType}'.` },
    floor_number: integer('The floor the apartment is on. Only for apartments.'),
    total_floors: integer('The total number of floors. Only for houses or villas.'),
  },
  required: [
    'description', 'bedrooms', 'bathrooms', 'living_rooms', 'sq_meters', 'year_built', 'parking_spots',
    'amenities', 'key_features', 'materials', 'image_tags', 'property_type',
  ],
  additionalProperties: false,
});

/** The schema can't tie a tag to a real photo, so tags for photos that don't exist are dropped here. */
export const withKnownPhotosOnly = (analysis: ListingAnalysis, photoCount: number): ListingAnalysis => ({
  ...analysis,
  image_tags: analysis.image_tags.filter(({ index }) => index >= 0 && index < photoCount),
});
