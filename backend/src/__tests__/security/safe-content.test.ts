import { csvCell, csvRow } from '../../shared/csv';
import { isWebAddress } from '../../shared/validation';
import Agency from '../../modules/agencies/infrastructure/models/Agency';
import BusinessListing from '../../modules/business-directory/infrastructure/models/BusinessListing';
import Property from '../../modules/properties/infrastructure/models/Property';
import User from '../../modules/users/infrastructure/models/User';
import * as mail from '../../modules/notifications/infrastructure/emailService';

const NASTY = '<img src=x onerror=alert(1)>';

describe('web addresses people type', () => {
  it('are pages, with or without https://', () => {
    for (const ok of ['https://agency.example', 'http://a.example/x?y=1', 'agency.example', 'agency.example:8080/x', '@agency', '', undefined, null]) expect(isWebAddress(ok)).toBe(true);
  });

  it('are never something that runs', () => {
    for (const bad of ['javascript:alert(1)', ' JavaScript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,<script>', 'vbscript:x', 'file:///etc/hosts', 5, {}]) expect(isWebAddress(bad)).toBe(false);
  });

  it('are checked by every model that shows them as a link', () => {
    const bad = 'javascript:alert(1)';
    expect(Object.keys(new Agency({ website: bad, facebookUrl: bad }).validateSync()?.errors ?? {})).toEqual(expect.arrayContaining(['website', 'facebookUrl']));
    expect(new BusinessListing({ website: bad, socialMedia: { instagram: '@shop' } }).validateSync()?.errors).toHaveProperty('website');
    const listing = new Property({ tourUrl: bad, virtualTour360Url: bad, videoUrl: 'https://youtu.be/x' }).validateSync()?.errors ?? {};
    expect(Object.keys(listing)).toEqual(expect.arrayContaining(['tourUrl', 'virtualTour360Url']));
    expect(listing).not.toHaveProperty('videoUrl');
    const user = new User({ achievements: [{ documentUrl: bad }] }).validateSync()?.errors ?? {};
    expect(user).toHaveProperty(['achievements.0.documentUrl']);
  });
});

describe('a cell of an export', () => {
  it('never becomes a formula', () => {
    for (const text of ['=1+1', '+1', '-1+2', '@SUM(A1)', '\t=1', '  =1', 'a;=1']) expect(csvCell(text).startsWith(`"'`)).toBe(true);
  });

  it('keeps names, letters and numbers as they are', () => {
    expect(csvRow(['Shtëpi "Čaršija", Пловдив', -5, 0, null, NaN])).toBe('"Shtëpi ""Čaršija"", Пловдив",-5,0,,');
  });
});

describe('emails', () => {
  it('show what people typed as text', async () => {
    const service = mail.default as unknown as { sendEmail: (params: { html: string }) => Promise<void> };
    const sent: string[] = [];
    const spy = jest.spyOn(service, 'sendEmail').mockImplementation(async ({ html }) => { sent.push(html); });
    try {
      const property = { id: 'p1', title: NASTY, address: NASTY, city: NASTY, previousPrice: 2, newPrice: 1, percentageDrop: 50, beds: 1, baths: 1, sqft: 40, imageUrl: 'javascript:alert(1)' };
      const to = { recipientEmail: 'person@example.com', recipientName: NASTY };
      await mail.sendPriceDropAlert({ ...to, property });
      await mail.sendSavedSearchPriceDropAlert({ ...to, searchName: NASTY, property });
      await mail.sendWelcomeEmail({ ...to, userEmail: to.recipientEmail, userName: NASTY } as never);
      await mail.sendNewMessageNotification({ ...to, senderName: NASTY, messagePreview: NASTY, conversationUrl: 'https://example.com/inbox' });
      expect(sent).toHaveLength(4);
      for (const html of sent) {
        expect(html).not.toContain('<img src=x');
        expect(html).not.toContain('javascript:');
        expect(html).toContain('&lt;img src=x');
      }
    } finally {
      spy.mockRestore();
    }
  });
});
