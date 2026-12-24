import type { PropertyType } from '../../../shared/listing/propertyTypes';
import { listingAnalysisSchema, withKnownPhotosOnly, type ListingAnalysis, type LocationContext } from '../domain/listingAnalysis';
import { listingPrompt } from '../domain/listingPrompt';
import { askForJson } from '../infrastructure/claudeClient';
import { photoBlocks } from '../infrastructure/photoBlocks';

export interface ListingPhotosInput {
  photos: Buffer[];
  propertyType: PropertyType;
  /** The language the description is written in, by its English name. */
  language: string;
  location?: LocationContext;
}

/** Read a listing's photos and fill in its rooms, features, description and photo tags. */
export const analyseListingPhotos = async ({ photos, ...input }: ListingPhotosInput): Promise<ListingAnalysis> => {
  const prompt = listingPrompt({ ...input, photoCount: photos.length });
  const analysis = await askForJson<ListingAnalysis>(
    { feature: 'listing analysis', content: [...(await photoBlocks(photos)), { type: 'text', text: prompt }] },
    listingAnalysisSchema(input.propertyType),
  );
  return withKnownPhotosOnly(analysis, photos.length);
};
