import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useSiteSettings,
  useUpdateSiteSettings,
  useResetSiteSettings,
  useUploadSiteLogo,
  useUploadEmailLogo,
  type SiteSettings,
} from './useSiteSettingsData';
import { fieldsOf } from '../../domain/siteSettingsFields';

export type SaveMessage = { type: 'success' | 'error'; text: string } | null;

/** The site settings form: loaded settings, edits, save, reset and the two logo uploads. */
export function useSiteSettingsForm() {
  const { t } = useTranslation(['admin']);
  const { data, isLoading, error } = useSiteSettings();
  const updateMutation = useUpdateSiteSettings();
  const resetMutation = useResetSiteSettings();
  const uploadLogoMutation = useUploadSiteLogo();
  const uploadEmailLogoMutation = useUploadEmailLogo();

  const [form, setForm] = useState<Partial<SiteSettings>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState<SaveMessage>(null);

  // Populate form when data loads
  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
      setIsDirty(false);
    }
  }, [data]);

  // Clear save message after 4 seconds
  useEffect(() => {
    if (saveMessage) {
      const timeout = setTimeout(() => setSaveMessage(null), 4000);
      return () => clearTimeout(timeout);
    }
  }, [saveMessage]);

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const updateNestedField = (parent: string, field: string, value: string) => {
    setForm(prev => ({
      ...prev,
      [parent]: { ...fieldsOf(fieldsOf(prev)[parent]), [field]: value },
    }));
    setIsDirty(true);
  };

  const updateFooterLink = (index: number, field: 'label' | 'url', value: string) => {
    const links = [...(form.emailFooterLinks || [])];
    links[index] = { ...links[index], [field]: value };
    setForm(prev => ({ ...prev, emailFooterLinks: links }));
    setIsDirty(true);
  };

  const addFooterLink = () => {
    const links = [...(form.emailFooterLinks || []), { label: '', url: '' }];
    setForm(prev => ({ ...prev, emailFooterLinks: links }));
    setIsDirty(true);
  };

  const removeFooterLink = (index: number) => {
    const links = (form.emailFooterLinks || []).filter((_, i) => i !== index);
    setForm(prev => ({ ...prev, emailFooterLinks: links }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync(form);
      setSaveMessage({ type: 'success', text: t('admin:siteSettings.savedSuccess') });
      setIsDirty(false);
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:siteSettings.saveFailed') });
    }
  };

  const handleReset = async () => {
    if (!window.confirm(t('admin:siteSettings.resetConfirm'))) return;
    try {
      await resetMutation.mutateAsync();
      setSaveMessage({ type: 'success', text: t('admin:siteSettings.resetSuccess') });
      setIsDirty(false);
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:siteSettings.resetFailed') });
    }
  };

  /** Upload a logo and put its address into the form (site logo or email logo). */
  const uploadLogo = (kind: 'site' | 'email') => async (file: File) => {
    const mutation = kind === 'site' ? uploadLogoMutation : uploadEmailLogoMutation;
    try {
      const result = await mutation.mutateAsync(file);
      setForm(prev => ({
        ...prev,
        ...(kind === 'site'
          ? { logoUrl: result.uploadResult.url, logoPublicId: result.uploadResult.publicId }
          : { emailLogoUrl: result.uploadResult.url, emailLogoPublicId: result.uploadResult.publicId }),
      }));
      setSaveMessage({ type: 'success', text: t('admin:siteSettings.logoUploadSuccess') });
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:siteSettings.logoUploadFailed') });
    }
  };

  return {
    isLoading,
    error,
    form,
    isDirty,
    saveMessage,
    isSaving: updateMutation.isPending,
    isResetting: resetMutation.isPending,
    isUploadingLogo: uploadLogoMutation.isPending,
    isUploadingEmailLogo: uploadEmailLogoMutation.isPending,
    updateField,
    updateNestedField,
    updateFooterLink,
    addFooterLink,
    removeFooterLink,
    handleSave,
    handleReset,
    handleLogoUpload: uploadLogo('site'),
    handleEmailLogoUpload: uploadLogo('email'),
  };
}

export type SiteSettingsForm = ReturnType<typeof useSiteSettingsForm>;
