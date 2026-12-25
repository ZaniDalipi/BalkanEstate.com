import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSystemSettings, verifyPassword, saveSystemSettings, resetSystemSettings } from '../../../data/systemSettingsApi';
import { adminKeys } from '../../../data/adminKeys';
import type { SystemSettingsData } from '../../../domain/systemSettings';
import { DEFAULT_SETTINGS } from './systemSettingsDefaults';

type Saved = Awaited<ReturnType<typeof getSystemSettings>>;
type Edits = Partial<SystemSettingsData>;

/** The fields in `edits` that `from` does not set. */
const editsBeyond = (edits: Edits, from: Partial<SystemSettingsData>): Edits =>
  Object.fromEntries(Object.entries(edits).filter(([key]) => !(key in from))) as Edits;

/**
 * System settings: the saved settings (a query) over the defaults, with the
 * admin's edits on top, so a reload never drops what is being typed; saving
 * or resetting after the admin's password is checked.
 */
export function useSystemSettings() {
  const { t } = useTranslation(['admin']);
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: adminKeys.systemSettings(), queryFn: getSystemSettings });
  const [edits, setEdits] = useState<Edits>({});
  // Settings that fail to load leave the defaults, as before.
  const settings = useMemo<SystemSettingsData>(
    () => ({ ...DEFAULT_SETTINGS, ...saved.data?.settings, ...edits }),
    [saved.data, edits],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<'save' | 'reset' | null>(null);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  /** The server now holds `values`: they become the saved settings, and the edits they cover go. */
  const keepSaved = (values: Partial<SystemSettingsData>) => {
    queryClient.setQueryData<Saved>(adminKeys.systemSettings(), (old) => ({ settings: { ...DEFAULT_SETTINGS, ...old?.settings, ...values } }));
    setEdits((prev) => editsBeyond(prev, values));
  };

  const requestPasswordConfirmation = (action: 'save' | 'reset') => {
    setPendingAction(action);
    setPassword('');
    setPasswordError('');
    setShowPasswordModal(true);
  };

  const verifyPasswordAndExecute = async () => {
    if (!password.trim()) {
      setPasswordError(t('admin:settings.passwordRequired'));
      return;
    }

    try {
      // Verify password with the server
      await verifyPassword(password);

      setShowPasswordModal(false);
      setPassword('');
      setPasswordError('');

      if (pendingAction === 'save') {
        await executeSave();
      } else if (pendingAction === 'reset') {
        await executeReset();
      }
      setPendingAction(null);
    } catch {
      setPasswordError(t('admin:settings.incorrectPassword'));
    }
  };

  const executeSave = async () => {
    setIsSaving(true);
    setSaveMessage(null);

    try {
      await saveSystemSettings(settings);
      keepSaved(settings);
      setSaveMessage({ type: 'success', text: t('admin:settings.savedSuccess') });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:settings.savedError') });
      setTimeout(() => setSaveMessage(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const executeReset = async () => {
    try {
      const data = await resetSystemSettings();
      if (data.settings) {
        keepSaved(data.settings);
      }
      setSaveMessage({ type: 'success', text: t('admin:settings.resetSuccess') });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:settings.resetError') });
      setTimeout(() => setSaveMessage(null), 5000);
    }
  };

  const handleInputChange = (key: string, value: string | number | boolean) => {
    setEdits(prev => ({ ...prev, [key]: value }));
  };

  const changePassword = (value: string) => {
    setPassword(value);
    setPasswordError('');
  };

  const cancelPasswordConfirmation = () => {
    setShowPasswordModal(false);
    setPendingAction(null);
    setPassword('');
  };

  return {
    isLoading: saved.isLoading, isSaving, saveMessage, settings, handleInputChange,
    showPasswordModal, password, passwordError,
    requestPasswordConfirmation, verifyPasswordAndExecute, changePassword, cancelPasswordConfirmation,
  };
}
