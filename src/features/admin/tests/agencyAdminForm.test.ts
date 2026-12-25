import { describe, expect, it } from 'vitest';
import { EMPTY_AGENCY_EDIT_FORM, sanitizedAgencyForm } from '@/src/features/admin/domain/agencyAdminForm';

describe('admin agency form rules', () => {
  it('drops empty specialty and certification lines only', () => {
    const form = { ...EMPTY_AGENCY_EDIT_FORM, name: 'A', specialties: ['', 'villas', ''], certifications: ['RICS', ''] };
    expect(sanitizedAgencyForm(form)).toEqual({ ...form, specialties: ['villas'], certifications: ['RICS'] });
    expect(form.specialties).toEqual(['', 'villas', '']);
  });
});
