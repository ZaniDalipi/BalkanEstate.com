import type React from 'react';
import { autoFormatDate } from '@/src/shared/utils/dmyDate';

// Applies date formatting while restoring cursor to the correct digit position
export const applyDateChange = (
  e: React.ChangeEvent<HTMLInputElement>,
  onFormatted: (v: string) => void
) => {
  const input = e.target;
  const cursorPos = input.selectionStart ?? input.value.length;
  const formatted = autoFormatDate(input.value);
  const digitsBefore = (input.value.slice(0, cursorPos).match(/\d/g) ?? []).length;
  onFormatted(formatted);
  requestAnimationFrame(() => {
    if (input !== document.activeElement) return;
    let count = 0;
    let pos = formatted.length;
    if (digitsBefore === 0) {
      pos = 0;
    } else {
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i]) && ++count === digitsBefore) { pos = i + 1; break; }
      }
    }
    input.setSelectionRange(pos, pos);
  });
};
