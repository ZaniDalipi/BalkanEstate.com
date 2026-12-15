import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

const TONE = {
  success: { box: 'bg-green-50 border-green-200 text-green-700 animate-in fade-in slide-in-from-top-1', icon: 'check' as const },
  error: { box: 'bg-red-50 border-red-200 text-red-700', icon: 'warning' as const },
};

/** A short message above the list: saved, removed, or why it failed. */
const SectionNotice: React.FC<{ tone: keyof typeof TONE; message: string }> = ({ tone, message }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`mb-3 flex items-center gap-2 px-3.5 py-2.5 border rounded-xl text-sm font-medium ${TONE[tone].box}`}
  >
    <SoftIcon name={TONE[tone].icon} className="w-5 h-5 flex-shrink-0" />
    {message}
  </div>
);

export default SectionNotice;
