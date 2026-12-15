import { describe, expect, it } from 'vitest';
import {
  agentStatus, feedType, inquiryStatus, listIn, teamNoteBody, toAgent, toAnalytics, toCreatedNote, toOverview, toPage, toProperty,
} from '../domain/dashboardMappers';
import { analyticsCsv, couponList, toFinancial } from '../domain/dashboardFinancial';

describe('dashboard mappers', () => {
  it('reads the overview, preferring totalPropertyViews', () => {
    const o = toOverview({ totalPropertyViews: 40, totalViews: 9, subscription: { status: 'active' } });
    expect(o).toMatchObject({ totalViews: 40, subscriptionStatus: 'active', activeListings: 0, recentInquiries: [] });
    expect(toOverview({}).subscriptionStatus).toBe('none');
  });

  it('finds a list bare or under its key, else none', () => {
    expect(listIn({ agents: [{ id: 1 }] }, 'agents')).toHaveLength(1);
    expect(listIn([{ id: 1 }] as unknown as Record<string, unknown>, 'agents')).toHaveLength(1);
    expect(listIn({ agents: 'x' }, 'agents')).toEqual([]);
  });

  it('maps an agent, its status from status or isActive', () => {
    expect(toAgent({ _id: 'a1', name: 'Ana', listingsCount: 3, stats: { inquiriesHandled: 5 }, isActive: false }))
      .toMatchObject({ userId: 'a1', activeListings: 3, inquiriesHandled: 5, status: 'inactive', avgResponseTime: '-', avatar: null });
    expect(agentStatus(false, 'pending')).toBe('pending');
    expect(agentStatus(undefined)).toBe('active');
  });

  it('maps a property from the server names', () => {
    expect(toProperty({ _id: 'p1', imageUrl: 'i.webp', createdByName: 'Ana', listingType: 'apartment', createdAt: 'd' }))
      .toMatchObject({ id: 'p1', image: 'i.webp', assignedAgent: 'Ana', propertyType: 'apartment', listedAt: 'd', status: 'draft' });
  });

  it('turns read and replied inquiries into in-progress and responded', () => {
    expect(inquiryStatus('closed', null, null)).toBe('closed');
    expect(inquiryStatus('replied', null, null)).toBe('responded');
    expect(inquiryStatus(undefined, 'r', null)).toBe('in-progress');
    expect(inquiryStatus(undefined, null, 'x')).toBe('responded');
    expect(inquiryStatus(undefined, null, null)).toBe('new');
  });

  it('reads a page under its key or items, defaulting to page 1 of 20', () => {
    expect(toPage({ properties: [{ _id: 'p' }], total: 1 }, 'properties', toProperty)).toMatchObject({ total: 1, page: 1, limit: 20 });
    expect(toPage({ items: [{}, {}] }, 'inquiries', x => x).items).toHaveLength(2);
  });

  it('turns the inquiry trend into chart points', () => {
    expect(toAnalytics({ inquiryTrend: [{ _id: '2026-01', count: 4 }] }).inquiriesOverTime).toEqual([{ date: '2026-01', value: 4 }]);
  });

  it('maps feed types, unknown ones to a note', () => {
    expect(feedType('agent_joined_agency')).toBe('agent_joined');
    expect(feedType('whatever')).toBe('note_added');
  });

  it('sends a note as title and message, and reads back what the server left out', () => {
    expect(teamNoteBody({ content: 'Hi', type: 'general' })).toEqual({ title: 'Team Note', message: 'Hi' });
    expect(teamNoteBody({ content: 'Hi', type: 'property' })).toEqual({ title: 'property Note', message: 'Hi' });
    const note = toCreatedNote({ note: { _id: 'n1' } }, { content: 'Hi', type: 'general', propertyId: 'p' }, () => 'now');
    expect(note).toEqual({ id: 'n1', content: 'Hi', authorName: '', createdAt: 'now', propertyId: 'p', type: 'general' });
  });
});

describe('dashboard financial', () => {
  it('lists real coupons when the server sends them', () => {
    const list = couponList({ coupons: [{ code: 'A', usedBy: { _id: 'u', name: 'N' } }] });
    expect(list).toEqual([{ code: 'A', status: 'available', generatedAt: '', expiresAt: '', usedBy: { id: 'u', name: 'N' }, usedAt: null }]);
  });

  it('otherwise makes placeholders from the counts', () => {
    expect(couponList({ total: 4, available: 2, used: 1 }).map(c => c.code)).toEqual(['AVAIL-1', 'AVAIL-2', 'USED-1', 'EXP-1']);
  });

  it('names the plan from the status when the server does not', () => {
    expect(toFinancial({ subscription: { status: 'active' } }).subscription.plan).toBe('Agency Pro');
    expect(toFinancial({}).subscription).toMatchObject({ plan: 'None', status: 'none', amount: 0 });
  });

  it('writes the CSV with quotes escaped', () => {
    const csv = analyticsCsv({ properties: [{ title: 'A "big" flat', status: 'active', price: 1, createdAt: 'd' }], agentSummary: [{ name: 'Ana' }] });
    expect(csv).toContain('Property,"A ""big"" flat",active,1,0,0,d\n');
    expect(csv).toContain('Agent Summary\nName,Email');
    expect(csv).toContain('"Ana",undefined');
  });
});
