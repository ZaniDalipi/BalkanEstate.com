/**
 * Characterization of CityShowcaseForm before its split: the markup of a new
 * and a filled panel (snapshots), and the photo upload (writes into the
 * draft; the server's message or a fallback on failure; busy label).
 */
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CityShowcaseForm, { emptyCityDraft, type CityShowcaseDraft } from '@/src/features/admin/presentation/components/CityShowcaseForm';

const filled: CityShowcaseDraft = {
  _id: 'c1', city: 'Budva', country: 'Montenegro', searchQuery: 'Budva', imageUrl: 'https://img.example.test/budva.jpg',
  imagePublicId: 'budva', imageCredit: 'Photo by A', displayOrder: '2', isActive: false,
};
const panels = [{ _id: 'c2', city: 'Kotor', country: 'Montenegro' }, { _id: 'c1', city: 'Budva', country: 'Montenegro' }];

const renderForm = (draft: CityShowcaseDraft, over: { saving?: boolean; onUploadImage?: (f: File) => Promise<{ url: string; publicId: string }> } = {}) => {
  const onChange = vi.fn();
  render(
    <CityShowcaseForm
      draft={draft} saving={over.saving ?? false} onChange={onChange} onCancel={vi.fn()} onSave={vi.fn()}
      onUploadImage={over.onUploadImage ?? vi.fn()} citySuggestions={[{ city: 'Ulcinj', country: 'Montenegro' }]} existingPanels={panels}
    />,
  );
  return { onChange };
};
const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;
const pick = (input: HTMLInputElement) => {
  const file = new File(['x'], 'p.jpg', { type: 'image/jpeg' });
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
  return file;
};

describe('CityShowcaseForm (characterization)', () => {
  it('a new panel', () => {
    renderForm(emptyCityDraft(4));
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('a filled panel being saved', () => {
    renderForm(filled, { saving: true });
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('a filled panel whose city is taken', () => {
    renderForm({ ...filled, _id: undefined, city: 'Kotor', imageUrl: '' });
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('uploads a photo into the draft, showing the busy label meanwhile', async () => {
    let finish!: (v: { url: string; publicId: string }) => void;
    const onUploadImage = vi.fn(() => new Promise<{ url: string; publicId: string }>(res => { finish = res; }));
    const { onChange } = renderForm(emptyCityDraft(0), { onUploadImage });
    const file = pick(fileInput());
    expect(onUploadImage).toHaveBeenCalledWith(file);
    expect(screen.getByText('admin:cityShowcase.uploading')).toBeTruthy();
    expect(fileInput().disabled).toBe(true);
    await act(async () => { finish({ url: 'https://img.example.test/n.jpg', publicId: 'n' }); });
    expect(onChange).toHaveBeenCalledWith({ ...emptyCityDraft(0), imageUrl: 'https://img.example.test/n.jpg', imagePublicId: 'n' });
    expect(screen.getByText('admin:cityShowcase.choosePhoto')).toBeTruthy();
  });

  it('shows the upload failure: the server message, or a fallback', async () => {
    const onUploadImage = vi.fn().mockRejectedValueOnce(new Error('Too large')).mockRejectedValueOnce('nope');
    renderForm(filled, { onUploadImage });
    await act(async () => { pick(fileInput()); });
    expect(screen.getByRole('alert').textContent).toBe('Too large');
    await act(async () => { pick(fileInput()); });
    expect(screen.getByRole('alert').textContent).toBe('admin:cityShowcase.uploadError');
    expect(fileInput().value).toBe('');
  });
});
