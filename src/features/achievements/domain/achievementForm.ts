import type { Achievement } from './achievement';

/** The add/edit dialog's fields; dates as DD/MM/YYYY text. */
export interface AchievementFormData {
  type: Achievement['type'];
  title: string;
  description: string;
  dateReceived: string;
  expiryDate: string;
  issuingOrganization: string;
  documentUrl: string;
}

export interface ValidationErrors {
  title?: string;
  issuingOrganization?: string;
  dateReceived?: string;
  expiryDate?: string;
  documentUrl?: string;
}

export const EMPTY_ACHIEVEMENT_FORM: AchievementFormData = {
  type: 'award',
  title: '',
  description: '',
  dateReceived: '',
  expiryDate: '',
  issuingOrganization: '',
  documentUrl: '',
};

// ─── Date Helpers (DD/MM/YYYY) ────────────────────────────────────────────────

export const fromISODate = (iso: string): string => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
};

export const toISODate = (dmy: string): string => {
  if (!dmy) return '';
  const [d, m, y] = dmy.split('/');
  if (!d || !m || !y) return '';
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
};

export const isValidDMY = (dmy: string): boolean => {
  if (!dmy || dmy.length !== 10) return false;
  const [d, m, y] = dmy.split('/');
  const day = parseInt(d, 10);
  const month = parseInt(m, 10);
  const year = parseInt(y, 10);
  if (isNaN(day) || isNaN(month) || isNaN(year) || year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

/** The dialog's checks, with the English messages shown under the fields. */
export const validateAchievementForm = (data: Pick<AchievementFormData, 'title' | 'issuingOrganization' | 'dateReceived' | 'expiryDate' | 'documentUrl'>): ValidationErrors => {
  const errors: ValidationErrors = {};

  if (!data.title.trim()) {
    errors.title = 'Title is required';
  } else if (data.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters';
  } else if (data.title.trim().length > 120) {
    errors.title = 'Title must be under 120 characters';
  }

  if (!data.issuingOrganization.trim()) {
    errors.issuingOrganization = 'Issuing organization is required';
  } else if (data.issuingOrganization.trim().length < 2) {
    errors.issuingOrganization = 'Organization name must be at least 2 characters';
  }

  if (!data.dateReceived) {
    errors.dateReceived = 'Date received is required';
  } else if (!isValidDMY(data.dateReceived)) {
    errors.dateReceived = 'Use DD/MM/YYYY format (e.g. 27/03/2026)';
  }

  if (data.expiryDate) {
    if (!isValidDMY(data.expiryDate)) {
      errors.expiryDate = 'Use DD/MM/YYYY format (e.g. 27/03/2030)';
    } else if (data.dateReceived && isValidDMY(data.dateReceived)) {
      const expISO = toISODate(data.expiryDate);
      const recISO = toISODate(data.dateReceived);
      if (expISO && recISO && new Date(expISO) <= new Date(recISO)) {
        errors.expiryDate = 'Expiry date must be after the received date';
      }
    }
  }

  if (data.documentUrl && !/^https?:\/\/.+/.test(data.documentUrl.trim())) {
    errors.documentUrl = 'Must be a valid URL starting with http:// or https://';
  }

  return errors;
};

/** An achievement as the edit dialog shows it (its dates as the UTC day). */
export const achievementToForm = (achievement: Achievement): AchievementFormData => ({
  type: achievement.type,
  title: achievement.title,
  description: achievement.description || '',
  dateReceived: achievement.dateReceived
    ? fromISODate(new Date(achievement.dateReceived).toISOString().split('T')[0])
    : '',
  expiryDate: achievement.expiryDate
    ? fromISODate(new Date(achievement.expiryDate).toISOString().split('T')[0])
    : '',
  issuingOrganization: achievement.issuingOrganization,
  documentUrl: achievement.documentUrl || ''
});

/** What add and edit send: trimmed text, empty optional fields left out, dates as Date. */
export const formToAchievementInput = (formData: AchievementFormData) => ({
  type: formData.type,
  title: formData.title.trim(),
  description: formData.description.trim() || undefined,
  dateReceived: new Date(toISODate(formData.dateReceived)),
  expiryDate: formData.expiryDate ? new Date(toISODate(formData.expiryDate)) : undefined,
  issuingOrganization: formData.issuingOrganization.trim(),
  documentUrl: formData.documentUrl.trim() || undefined,
});

/** Newest first, by the date received. */
export const newestFirst = (achievements: Achievement[]) =>
  [...achievements].sort((a, b) => {
    const dateA = new Date(a.dateReceived).getTime();
    const dateB = new Date(b.dateReceived).getTime();
    return dateB - dateA;
  });

/** Whether the achievement has an expiry date that has passed. */
export const isExpired = (expiryDate?: Date | string, now: Date = new Date()) => {
  if (!expiryDate) return false;
  const expiry = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  return expiry < now;
};
