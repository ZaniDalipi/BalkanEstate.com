import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getSystemSettings, verifyPassword, saveSystemSettings, resetSystemSettings } from '../../../data/systemSettingsApi';
import type { SystemSettingsData } from '../../../domain/systemSettings';
import { DEFAULT_SETTINGS } from './systemSettingsDefaults';

/** System settings: loading, editing, and saving or resetting after the admin's password is checked. */
export function useSystemSettings() {
  const { t } = useTranslation(['admin']);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [settings, setSettings] = useState<SystemSettingsData>(DEFAULT_SETTINGS);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<'save' | 'reset' | null>(null);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const data = await getSystemSettings();
      if (data.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
    } catch {
      // Use defaults on error
    } finally {
      setIsLoading(false);
    }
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
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
      setSaveMessage({ type: 'success', text: t('admin:settings.resetSuccess') });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch {
      setSaveMessage({ type: 'error', text: t('admin:settings.resetError') });
      setTimeout(() => setSaveMessage(null), 5000);
    }
  };

  const handleInputChange = (key: string, value: string | number | boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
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
    isLoading, isSaving, saveMessage, settings, handleInputChange,
    showPasswordModal, password, passwordError,
    requestPasswordConfirmation, verifyPasswordAndExecute, changePassword, cancelPasswordConfirmation,
  };
}
