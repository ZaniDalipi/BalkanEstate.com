/**
 * Characterization of the Site settings screen, written against the code before
 * its split (B8h-3): loading/error, the save and reset flows, every tab's fields
 * and where their edits land in the saved settings, the email preview and the
 * SEO preview.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SiteSettingsManager from '../presentation/components/SiteSettingsManager';

const h = vi.hoisted(() => ({
  query: { data: undefined as unknown, isLoading: false, error: null as unknown },
  update: vi.fn(),
  reset: vi.fn(),
  uploadLogo: vi.fn(),
  uploadEmailLogo: vi.fn(),
}));

vi.mock('../presentation/hooks/useSiteSettingsData', () => ({
  useSiteSettings: () => h.query,
  useUpdateSiteSettings: () => ({ mutateAsync: h.update, isPending: false }),
  useResetSiteSettings: () => ({ mutateAsync: h.reset, isPending: false }),
  useUploadSiteLogo: () => ({ mutateAsync: h.uploadLogo, isPending: false }),
  useUploadEmailLogo: () => ({ mutateAsync: h.uploadEmailLogo, isPending: false }),
}));

vi.mock('../presentation/components/site-settings/LogoUpload', () => ({
  default: ({ currentUrl, onUpload, previewBg }: { currentUrl: string; onUpload: (f: File) => void; previewBg: string }) => (
    <div>
      <span data-testid={`logo-${previewBg}`}>{currentUrl}</span>
      <button onClick={() => onUpload(new File(['x'], 'logo.png', { type: 'image/png' }))}>upload-{previewBg}</button>
    </div>
  ),
}));

const settings = {
  companyName: 'Balkan Co',
  companyNameFormatted: 'Balkan<sup>Co</sup>',
  faviconUrl: '/fav.png',
  supportEmail: 'help@balkan.test',
  frontendUrl: 'https://balkan.test',
  socialLinks: { facebook: 'https://facebook.com/balkan' },
  emailBrandColors: { primary: '#111111', accent: '#222222' },
  emailBrandColorsDark: { primary: '#333333' },
  emailFooterText: 'Footer words',
  emailFooterLinks: [{ label: 'Privacy', url: 'https://balkan.test/privacy' }],
  siteTitle: '',
  siteDescription: '',
};

const saveButton = () => screen.getByRole('button', { name: 'admin:siteSettings.saveChanges' });
const tab = (name: string) => screen.getByRole('button', { name: `admin:siteSettings.tabs.${name}` });
const lastSaved = () => h.update.mock.calls[h.update.mock.calls.length - 1][0];

beforeEach(() => {
  h.query = { data: { settings: structuredClone(settings) }, isLoading: false, error: null };
  h.update.mockReset().mockResolvedValue({});
  h.reset.mockReset().mockResolvedValue({});
  h.uploadLogo.mockReset();
  h.uploadEmailLogo.mockReset();
  vi.restoreAllMocks();
});

describe('Site settings: loading and failure', () => {
  it('shows a spinner while loading and the load error when it fails', () => {
    h.query = { data: undefined, isLoading: true, error: null };
    const { container, rerender } = render(<SiteSettingsManager />);
    expect(container.querySelector('.animate-spin')).not.toBeNull();
    h.query = { data: undefined, isLoading: false, error: new Error('x') };
    rerender(<SiteSettingsManager />);
    expect(screen.getByText('admin:siteSettings.loadFailed')).toBeInTheDocument();
  });
});

describe('Site settings: save and reset', () => {
  it('fills the form, keeps Save off until a change, then saves the whole form', async () => {
    render(<SiteSettingsManager />);
    expect(screen.getByPlaceholderText('BalkanEstateAI')).toHaveValue('Balkan Co');
    expect(saveButton()).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('BalkanEstateAI'), { target: { value: 'New Co' } });
    expect(saveButton()).toBeEnabled();
    fireEvent.click(saveButton());

    await screen.findByText('admin:siteSettings.savedSuccess');
    expect(lastSaved()).toMatchObject({ ...settings, companyName: 'New Co' });
    expect(saveButton()).toBeDisabled();
  });

  it('shows the save failure', async () => {
    h.update.mockRejectedValue(new Error('no'));
    render(<SiteSettingsManager />);
    fireEvent.change(screen.getByPlaceholderText('BalkanEstateAI'), { target: { value: 'New Co' } });
    fireEvent.click(saveButton());
    expect(await screen.findByText('admin:siteSettings.saveFailed')).toBeInTheDocument();
  });

  it('resets only after the confirm, then reports it', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<SiteSettingsManager />);
    fireEvent.click(screen.getByRole('button', { name: /admin:siteSettings.resetToDefaults/ }));
    expect(confirm).toHaveBeenCalledWith('admin:siteSettings.resetConfirm');
    expect(h.reset).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: /admin:siteSettings.resetToDefaults/ }));
    expect(await screen.findByText('admin:siteSettings.resetSuccess')).toBeInTheDocument();
    expect(h.reset).toHaveBeenCalledTimes(1);
  });

  it('reports a failed reset', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    h.reset.mockRejectedValue(new Error('no'));
    render(<SiteSettingsManager />);
    fireEvent.click(screen.getByRole('button', { name: /admin:siteSettings.resetToDefaults/ }));
    expect(await screen.findByText('admin:siteSettings.resetFailed')).toBeInTheDocument();
  });
});

describe('Site settings: tabs', () => {
  it('branding: logo upload sets the logo, favicon shows a preview', async () => {
    h.uploadLogo.mockResolvedValue({ uploadResult: { url: 'https://cdn/logo.png', publicId: 'p1' } });
    render(<SiteSettingsManager />);
    expect(screen.getByAltText('admin:ui.siteSettingsManager.favicon')).toHaveAttribute('src', '/fav.png');
    fireEvent.click(screen.getByText('upload-light'));
    expect(await screen.findByText('admin:siteSettings.logoUploadSuccess')).toBeInTheDocument();
    expect(screen.getByTestId('logo-light')).toHaveTextContent('https://cdn/logo.png');
  });

  it('branding: a failed logo upload is reported', async () => {
    h.uploadLogo.mockRejectedValue(new Error('no'));
    render(<SiteSettingsManager />);
    fireEvent.click(screen.getByText('upload-light'));
    expect(await screen.findByText('admin:siteSettings.logoUploadFailed')).toBeInTheDocument();
  });

  it('contact and urls: the fields edit top-level settings', async () => {
    render(<SiteSettingsManager />);
    fireEvent.click(tab('contact'));
    expect(screen.getByPlaceholderText('support@example.com')).toHaveValue('help@balkan.test');
    expect(screen.getByPlaceholderText('support@example.com')).toHaveAttribute('type', 'email');
    expect(screen.getByPlaceholderText('+1 234 567 890')).toHaveAttribute('type', 'tel');
    fireEvent.change(screen.getByPlaceholderText('inquiries@example.com'), { target: { value: 'in@b.test' } });

    fireEvent.click(tab('urls'));
    expect(screen.getByText('admin:siteSettings.urls.urlsNote')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('https://api.balkanestateai.com'), { target: { value: 'https://api.b.test' } });

    fireEvent.click(saveButton());
    await waitFor(() => expect(h.update).toHaveBeenCalled());
    expect(lastSaved()).toMatchObject({ inquiriesEmail: 'in@b.test', backendUrl: 'https://api.b.test' });
  });

  it('social: the links edit socialLinks and keep the others', async () => {
    render(<SiteSettingsManager />);
    fireEvent.click(tab('social'));
    expect(screen.getByPlaceholderText('https://facebook.com/...')).toHaveValue('https://facebook.com/balkan');
    fireEvent.change(screen.getByPlaceholderText('https://youtube.com/...'), { target: { value: 'https://youtube.com/b' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(h.update).toHaveBeenCalled());
    expect(lastSaved().socialLinks).toEqual({ facebook: 'https://facebook.com/balkan', youtube: 'https://youtube.com/b' });
  });

  it('email: colours edit the light or dark set, footer links add, edit and remove', async () => {
    h.uploadEmailLogo.mockResolvedValue({ uploadResult: { url: 'https://cdn/email.png', publicId: 'e1' } });
    const { container } = render(<SiteSettingsManager />);
    fireEvent.click(tab('email'));

    const colourText = () => Array.from(container.querySelectorAll('input.font-mono')) as HTMLInputElement[];
    expect(colourText()).toHaveLength(7);
    expect(colourText()[0]).toHaveValue('#111111');
    fireEvent.change(colourText()[0], { target: { value: '#abcdef' } });

    fireEvent.click(screen.getAllByRole('button', { name: /admin:ui.siteSettingsManager.dark/ })[0]);
    expect(colourText()[0]).toHaveValue('#333333');
    fireEvent.change(colourText()[2], { target: { value: '#0000ff' } });

    expect(screen.getByDisplayValue('Privacy')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /admin:siteSettings.email.addLink/ }));
    const labels = screen.getAllByPlaceholderText('admin:siteSettings.email.labelPlaceholder');
    expect(labels).toHaveLength(2);
    fireEvent.change(labels[1], { target: { value: 'Terms' } });
    fireEvent.click(screen.getAllByTitle('admin:siteSettings.email.remove')[0]);

    fireEvent.click(screen.getByText('upload-dark'));
    await screen.findByText('admin:siteSettings.logoUploadSuccess');

    fireEvent.click(saveButton());
    await waitFor(() => expect(h.update).toHaveBeenCalled());
    const saved = lastSaved();
    expect(saved.emailBrandColors).toEqual({ primary: '#abcdef', accent: '#222222' });
    expect(saved.emailBrandColorsDark).toEqual({ primary: '#333333', accent: '#0000ff' });
    expect(saved.emailFooterLinks).toEqual([{ label: 'Terms', url: '' }]);
    expect(saved.emailLogoUrl).toBe('https://cdn/email.png');
    expect(saved.emailLogoPublicId).toBe('e1');
  });

  it('email: with no footer links it says so', () => {
    h.query = { data: { settings: { ...structuredClone(settings), emailFooterLinks: [] } }, isLoading: false, error: null };
    render(<SiteSettingsManager />);
    fireEvent.click(tab('email'));
    expect(screen.getByText('admin:siteSettings.email.noLinks')).toBeInTheDocument();
  });

  it('email: the live preview uses the brand colours, the company name and the footer', () => {
    const { container } = render(<SiteSettingsManager />);
    fireEvent.click(tab('email'));
    expect(container).toHaveTextContent('Balkan Co');
    expect(container).toHaveTextContent('Footer words');
    const header = container.querySelector('.px-6.py-5.text-center') as HTMLElement;
    expect(header.style.backgroundColor).toBe('rgb(17, 17, 17)');
    const button = screen.getByText('admin:ui.siteSettingsManager.actionButton') as HTMLElement;
    expect(button.style.backgroundColor).toBe('rgb(34, 34, 34)');
    expect(screen.getAllByText('Privacy').length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /admin:ui.siteSettingsManager.dark/ })[1]);
    expect(header.style.backgroundColor).toBe('rgb(51, 51, 51)');
    // Missing dark colours fall back to the dark defaults.
    expect((screen.getByText('admin:ui.siteSettingsManager.actionButton') as HTMLElement).style.backgroundColor).toBe('rgb(52, 211, 153)');
  });

  it('seo: the preview appears once there is a title or description', () => {
    render(<SiteSettingsManager />);
    fireEvent.click(tab('seo'));
    expect(screen.queryByText('admin:siteSettings.seo.previewTitle')).toBeNull();
    fireEvent.change(screen.getByPlaceholderText('BalkanEstateAI - Find Your Dream Property'), { target: { value: 'My title' } });
    expect(screen.getByText('admin:siteSettings.seo.previewTitle')).toBeInTheDocument();
    expect(screen.getByText('https://balkan.test')).toBeInTheDocument();
    expect(screen.getByText('admin:ui.siteSettingsManager.pageDescriptionWillAppearHere')).toBeInTheDocument();
  });

  it('lists the email template variables', () => {
    render(<SiteSettingsManager />);
    expect(screen.getByText('{{companyName}}')).toBeInTheDocument();
    expect(screen.getByText('{{brandBackground}}')).toBeInTheDocument();
  });
});
