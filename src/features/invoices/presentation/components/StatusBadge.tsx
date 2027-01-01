import React from 'react';
import type { InvoiceStatus } from '../../domain/invoice';

const COLOURS: Record<InvoiceStatus, string> = {
  open: 'bg-amber-100 text-amber-900', paid: 'bg-emerald-100 text-emerald-900', refunded: 'bg-violet-100 text-violet-900', cancelled: 'bg-gray-200 text-gray-700',
};
export const StatusBadge: React.FC<{ colour: InvoiceStatus; children: React.ReactNode }> = ({ colour, children }) =>
  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLOURS[colour]}`}>{children}</span>;
