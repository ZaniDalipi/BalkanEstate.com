import { describe, expect, it } from 'vitest';
import { inquiryAgentId, inquiryBody, inquiryProblem, withListingReference, type InquiryContact } from '../domain/inquiry';

const contact = (over: Partial<InquiryContact> = {}): InquiryContact => ({
  buyerName: 'Ana', buyerEmail: 'ana@example.com', buyerPhone: '', message: 'Hi', ...over,
});

describe('inquiry rules', () => {
  it('names the first problem: name, then email, then message', () => {
    expect(inquiryProblem(contact({ buyerName: ' ', buyerEmail: 'x' }))).toBe('nameRequired');
    expect(inquiryProblem(contact({ buyerEmail: 'ana@example' }))).toBe('validEmailRequired');
    expect(inquiryProblem(contact({ message: '  ' }))).toBe('messageRequired');
    expect(inquiryProblem(contact())).toBeNull();
  });

  it('trims the fields and leaves out an empty phone', () => {
    expect(inquiryBody(contact({ buyerName: ' Ana ', message: ' Hi ' }))).toEqual({
      buyerName: 'Ana', buyerEmail: 'ana@example.com', buyerPhone: undefined, message: 'Hi',
    });
    expect(inquiryBody(contact({ buyerPhone: ' +38970111222 ' }), 'X').buyerPhone).toBe('+38970111222');
  });

  it('puts the listing reference before the message', () => {
    expect(withListingReference('Hi', { propertyId: 'BE-1', title: 'Flat' })).toBe('[BE-1 - Flat]\n\nHi');
    expect(withListingReference('Hi', { title: 'Flat' })).toBe('[Flat]\n\nHi');
    expect(withListingReference('Hi', {})).toBe('Hi');
  });

  it('sends to the agent user first', () => {
    expect(inquiryAgentId({ id: 'a', userId: 'u', agentId: 'g' })).toBe('u');
    expect(inquiryAgentId({ id: 'a', agentId: 'g' })).toBe('g');
    expect(inquiryAgentId({})).toBe('');
  });
});
