import { describe, expect, it } from 'vitest';
import {
  destinationBody, draftFromRow, emptyDraft, missingDestinationCount, withDraftApplied,
} from '@/src/features/admin/domain/villaDestinationDraft';

const row = { _id: 'd1', name: 'Budva', query: 'Budva', country: 'Montenegro', lat: 42.29, lng: 18.84, zoom: 12, displayOrder: 3, isActive: true };

describe('destination rows and drafts', () => {
  it('turns a row into a draft of strings with empty texts for missing fields', () => {
    expect(draftFromRow(row)).toEqual({
      ...row, lat: '42.29', lng: '18.84', zoom: '12', displayOrder: '3', imageCity: '', imageCountry: '', imageUrl: '',
      imagePublicId: '', imageCredit: '', imageCreditUrl: '',
    });
  });

  it('builds the save body: trimmed, numeric, blanks left out or emptied', () => {
    const draft = { ...emptyDraft(0), name: ' Kotor ', query: 'Kotor ', country: ' ME', imageCity: '  ', lat: '42.4', lng: '18.7', zoom: '13' };
    expect(destinationBody(draft)).toEqual({
      name: 'Kotor', query: 'Kotor', country: 'ME', imageUrl: undefined, imagePublicId: undefined, imageCredit: '',
      imageCreditUrl: '', imageCity: undefined, imageCountry: undefined, lat: 42.4, lng: 18.7, zoom: 13, displayOrder: 0, isActive: true,
    });
  });

  it('applies a draft to a row, keeping the row\'s photo', () => {
    const withPhoto = { ...row, imageUrl: 'u' };
    const draft = { ...draftFromRow(withPhoto), name: ' Budva Riviera ', lat: '42.3', isActive: false };
    expect(withDraftApplied(withPhoto, draft)).toEqual({ ...withPhoto, name: 'Budva Riviera', lat: 42.3, isActive: false });
  });

  it('counts the shipped destinations not in the rows', () => {
    expect(missingDestinationCount([{ query: 'Budva' }], ['Budva', 'Kotor', 'Rugova'])).toBe(2);
    expect(missingDestinationCount([], [])).toBe(0);
  });
});
