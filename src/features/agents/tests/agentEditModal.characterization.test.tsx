/**
 * Characterization of the agent profile editor before its split: the
 * markup of the open editor and of it while saving (snapshots); nothing
 * while closed; the page scroll locked while open; each field's change
 * (merged into the whole form); adding tags with Enter or the + button
 * (trimmed, empty ignored, the input cleared) and removing them; the
 * service areas, credentials and achievements wiring; and cancel, close
 * and save. The shared test i18n renders translation keys.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { EditFormData } from '@/src/features/agents/domain/agentProfile';

const m = vi.hoisted(() => ({ map: vi.fn(), creds: vi.fn(), ach: vi.fn() }));
vi.mock('@/src/features/achievements', () => ({
  AchievementsSection: (p: Record<string, unknown>) => { m.ach(p); return <div data-testid="achievements" />; },
}));
vi.mock('@/src/features/credentials', () => ({
  CredentialsSection: (p: Record<string, unknown>) => { m.creds(p); return <div data-testid="credentials" />; },
}));
vi.mock('@/src/features/agents/presentation/components/ServiceAreaMapPicker', () => ({
  default: (p: { areas: string[]; onAdd: (n: string) => void; onRemove: (i: number) => void; centerLat?: number | null }) => {
    m.map(p);
    return <div data-testid="map"><button type="button" onClick={() => p.onAdd('Vlorë')}>add-area</button><button type="button" onClick={() => p.onRemove(0)}>remove-area</button></div>;
  },
}));
vi.mock('@/src/shared/components/ui/PhoneInput', () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <input aria-label="phone" value={value} onChange={e => onChange(e.target.value)} />,
}));

import AgentEditModal from '@/src/features/agents/presentation/components/AgentEditModal';

const form: EditFormData = {
  bio: 'Ten years in Tirana.', specializations: ['Luxury'], yearsOfExperience: 10, languages: ['Albanian', 'English'],
  serviceAreas: ['Tirana'], websiteUrl: 'https://besa.example.test', facebookUrl: '', instagramUrl: '', linkedinUrl: '',
  officeAddress: 'Rr. Myslym Shyri 1', officePhone: '+355691234567',
};

const setup = (over: Partial<React.ComponentProps<typeof AgentEditModal>> = {}) => {
  const props = {
    isOpen: true, onClose: vi.fn(), editForm: form, setEditForm: vi.fn(), isSavingProfile: false, agentAchievements: [],
    onSaveProfile: vi.fn(), onAddArrayItem: vi.fn(), onRemoveArrayItem: vi.fn(), centerLat: 41.3, centerLng: 19.8,
    onAddAchievement: vi.fn(), onEditAchievement: vi.fn(), onDeleteAchievement: vi.fn(), agentCredentials: [],
    onCredentialsChange: vi.fn(), licenseStatus: 'pending' as const, licenseNumber: 'AL-1', licenseCountry: 'AL', onLicenseSubmitted: vi.fn(),
    ...over,
  };
  return { props, ...render(<AgentEditModal {...props} />) };
};

describe('AgentEditModal (characterization)', () => {
  it('the open editor, and while saving', () => {
    const { container, rerender, props } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<AgentEditModal {...props} isSavingProfile />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('renders nothing while closed, and locks the page scroll while open', () => {
    const { container, rerender, props, unmount } = setup({ isOpen: false });
    expect(container.innerHTML).toBe('');
    expect(document.body.style.overflow).toBe('');
    rerender(<AgentEditModal {...props} isOpen />);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('merges each field into the whole form', () => {
    const { props, container } = setup();
    fireEvent.change(screen.getByPlaceholderText('profilePage.editModal.bioPlaceholder'), { target: { value: 'New bio' } });
    fireEvent.change(container.querySelector('input[type="number"]')!, { target: { value: 'x' } });
    fireEvent.change(container.querySelector('input[type="number"]')!, { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('phone'), { target: { value: '+3556' } });
    fireEvent.change(screen.getByPlaceholderText('profilePage.editModal.officeAddressPlaceholder'), { target: { value: 'Office 2' } });
    fireEvent.change(screen.getByPlaceholderText('https://instagram.com/yourprofile'), { target: { value: 'https://instagram.com/besa' } });
    expect(vi.mocked(props.setEditForm).mock.calls.map(c => c[0])).toEqual([
      { ...form, bio: 'New bio' },
      { ...form, yearsOfExperience: 0 },
      { ...form, yearsOfExperience: 7 },
      { ...form, officePhone: '+3556' },
      { ...form, officeAddress: 'Office 2' },
      { ...form, instagramUrl: 'https://instagram.com/besa' },
    ]);
    expect((screen.getByPlaceholderText('https://www.yourwebsite.com') as HTMLInputElement).value).toBe('https://besa.example.test');
  });

  it('adds tags with Enter or +, trimmed, ignoring empty ones, and removes them', () => {
    const { props } = setup();
    const spec = screen.getByPlaceholderText('profilePage.editModal.addSpecialization') as HTMLInputElement;
    fireEvent.change(spec, { target: { value: '  Land  ' } });
    fireEvent.keyDown(spec, { key: 'Enter' });
    expect(spec.value).toBe('');
    fireEvent.change(spec, { target: { value: '   ' } });
    fireEvent.keyDown(spec, { key: 'Enter' });
    fireEvent.keyDown(spec, { key: 'a' });
    const lang = screen.getByPlaceholderText('profilePage.editModal.addLanguage') as HTMLInputElement;
    fireEvent.change(lang, { target: { value: 'Italian' } });
    fireEvent.click(lang.nextElementSibling!);
    expect(lang.value).toBe('');
    fireEvent.click(lang.nextElementSibling!);
    expect(vi.mocked(props.onAddArrayItem).mock.calls).toEqual([['specializations', 'Land'], ['languages', 'Italian']]);
    fireEvent.click(screen.getByText('English').querySelector('button')!);
    expect(props.onRemoveArrayItem).toHaveBeenCalledWith('languages', 1);
  });

  it('wires the service areas, credentials and achievements', () => {
    const { props } = setup();
    expect(m.map.mock.calls.at(-1)![0]).toMatchObject({ areas: ['Tirana'], centerLat: 41.3, centerLng: 19.8 });
    fireEvent.click(screen.getByText('add-area'));
    fireEvent.click(screen.getByText('remove-area'));
    expect(props.onAddArrayItem).toHaveBeenCalledWith('serviceAreas', 'Vlorë');
    expect(props.onRemoveArrayItem).toHaveBeenCalledWith('serviceAreas', 0);
    expect(m.creds.mock.calls.at(-1)![0]).toMatchObject({ isOwner: true, licenseStatus: 'pending', licenseNumber: 'AL-1', licenseCountry: 'AL', className: '' });
    expect(m.ach.mock.calls.at(-1)![0]).toMatchObject({ isOwner: true, entityType: 'agent', className: 'bg-gray-50 rounded-xl p-4', onAdd: props.onAddAchievement });
  });

  it('cancels, closes and saves', () => {
    const { props } = setup();
    fireEvent.click(screen.getByText('profilePage.editModal.cancel'));
    fireEvent.click(screen.getByLabelText('agents:ui.agentEditModal.close'));
    expect(props.onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText('profilePage.editModal.saveChanges'));
    expect(props.onSaveProfile).toHaveBeenCalledTimes(1);
  });
});
