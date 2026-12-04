import type { CouponInfo, FinancialData } from './dashboardTypes';

type Raw = Record<string, unknown>;
type CouponList = FinancialData['agentCoupons'];

const placeholder = (code: string, status: CouponInfo['status']): CouponList[number] => ({
  code, status, generatedAt: '', expiresAt: '', usedBy: null, usedAt: null,
});

/**
 * The coupons the server listed; or, when it sent only counts (promotion
 * coupons), one placeholder per coupon: available, then used, then expired.
 */
export const couponList = (raw: Raw): CouponList => {
  const coupons = raw.coupons as Raw[] | undefined;
  if (Array.isArray(coupons) && coupons.length > 0) {
    return coupons.map(c => {
      const usedBy = c.usedBy as Raw | null;
      return {
        code: (c.code as string) ?? '',
        status: (c.status as CouponInfo['status']) ?? 'available',
        generatedAt: (c.generatedAt as string) ?? '',
        expiresAt: (c.expiresAt as string) ?? '',
        usedBy: usedBy ? { id: String(usedBy.id ?? usedBy._id ?? ''), name: (usedBy.name as string) ?? '' } : null,
        usedAt: (c.usedAt as string) ?? null,
      };
    });
  }
  const total = (raw.total as number) ?? 0;
  const available = (raw.available as number) ?? 0;
  const used = (raw.used as number) ?? 0;
  const list: CouponList = [];
  for (let i = 0; i < available; i++) list.push(placeholder(`AVAIL-${i + 1}`, 'available'));
  for (let i = 0; i < used; i++) list.push(placeholder(`USED-${i + 1}`, 'used'));
  for (let i = 0; i < total - available - used; i++) list.push(placeholder(`EXP-${i + 1}`, 'expired'));
  return list;
};

export const toFinancial = (raw: Raw): FinancialData => {
  const sub = (raw.subscription ?? {}) as Raw;
  return {
    subscription: {
      plan: (sub.plan as string) ?? (sub.status === 'active' ? 'Agency Pro' : 'None'),
      status: (sub.status as FinancialData['subscription']['status']) ?? 'none',
      startDate: (sub.startDate as string) ?? null,
      endDate: (sub.expiresAt as string) ?? (sub.endDate as string) ?? null,
      interval: (sub.interval as FinancialData['subscription']['interval']) ?? null,
      amount: (sub.amount as number) ?? 0,
    },
    agentCoupons: couponList((raw.agentCoupons ?? {}) as Raw),
    promotionCoupons: couponList((raw.promotionCoupons ?? {}) as Raw),
    paymentHistory: ((raw.paymentHistory ?? []) as FinancialData['paymentHistory']),
  };
};

const quoted = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

/** The analytics export as CSV: the properties, then the agent summary. */
export const analyticsCsv = (data: Raw): string => {
  const properties = (data.properties ?? []) as Raw[];
  const agentSummary = (data.agentSummary ?? []) as Raw[];
  let csv = 'Type,Title/Name,Status,Price,Views,Inquiries,Date\n';
  for (const p of properties) {
    csv += `Property,${quoted(p.title)},${p.status},${p.price},${p.views ?? 0},${p.inquiries ?? 0},${p.createdAt}\n`;
  }
  csv += '\nAgent Summary\nName,Email,Total Properties,Active Listings,Total Views,Total Inquiries\n';
  for (const a of agentSummary) {
    csv += `${quoted(a.name)},${a.email},${a.totalProperties},${a.activeListings},${a.totalViews},${a.totalInquiries}\n`;
  }
  return csv;
};
