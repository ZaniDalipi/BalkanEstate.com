import { describe, it, expect } from 'vitest';
import { photoOwnerBody } from '../domain/photoOwner';

describe('photoOwnerBody', () => {
  it('names the owner with the field the server reads', () => {
    expect(photoOwnerBody({ kind: 'property', id: 'p' })).toEqual({ propertyId: 'p' });
    expect(photoOwnerBody({ kind: 'development', id: 'd' })).toEqual({ developmentId: 'd' });
    expect(photoOwnerBody({ kind: 'draft', id: 'x' })).toEqual({ draftId: 'x' });
    expect(photoOwnerBody(undefined)).toEqual({});
  });
});
