import { describe, expect, it } from 'vitest';
import { readContactTopic, toContactInquiry, type ContactFormData } from '../domain/contact';

const form = (over: Partial<ContactFormData> = {}): ContactFormData => ({
  name: 'Ana', email: 'ana@example.com', phone: '', subject: 'general', message: 'Hello there',
  adPage: 'all', adPlacement: 'in-content', adImageUrl: 'https://cdn.test/a.webp', ...over,
});

describe('contact request rules', () => {
  it('sends the advertising fields only with an advertising request', () => {
    expect(toContactInquiry(form())).toEqual({
      name: 'Ana', email: 'ana@example.com', phone: undefined, subject: 'general', message: 'Hello there',
      adPage: undefined, adPlacement: undefined, attachmentUrl: undefined,
    });
    expect(toContactInquiry(form({ subject: 'advertising', phone: '+38970111222' }))).toMatchObject({
      phone: '+38970111222', adPage: 'all', adPlacement: 'in-content', attachmentUrl: 'https://cdn.test/a.webp',
    });
  });

  it('reads where the visitor came from', () => {
    expect(readContactTopic('?topic=report&listing=https%3A%2F%2Fx.test')).toEqual({ topic: 'report', listing: 'https://x.test' });
    expect(readContactTopic('')).toEqual({ topic: null, listing: null });
  });
});
