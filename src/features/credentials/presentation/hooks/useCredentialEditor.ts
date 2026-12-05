import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { convertToUploadableImage } from '@/src/shared/utils/imageConversion';
import { addCredential, deleteCredential, updateCredential } from '../../data/credentialApi';
import type { Credential } from '../../domain/credential';
import {
  EMPTY_CREDENTIAL_FORM, credentialPayload, documentProblem, formFromCredential, validateCredentialForm,
  type CredentialField, type CredentialFormData, type CredentialFormErrors,
} from '../../domain/credentialForm';

const SUCCESS_MS = 3000;
const DELETE_ERROR_MS = 4000;

/** Adding, editing and removing the agent's credentials: the dialog's form, its checks, and the saved list. */
export function useCredentialEditor(credentials: Credential[], onCredentialsChange: (next: Credential[]) => void) {
  const { t } = useTranslation(['agents']);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CredentialFormData>(EMPTY_CREDENTIAL_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<CredentialFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Messages that clear themselves; their timers stop when the section goes away.
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const flashSuccess = (message: string) => { setSuccessMessage(message); later(() => setSuccessMessage(null), SUCCESS_MS); };

  const load = (next: CredentialFormData, id: string | null) => {
    setForm(next); setEditingId(id); setFile(null); setErrors({}); setSubmitError(null);
  };
  const openAdd = () => { load(EMPTY_CREDENTIAL_FORM, null); setDialogOpen(true); };
  const openEdit = (cred: Credential) => { load(formFromCredential(cred), cred.id); setDialogOpen(true); };
  const close = () => { if (isSubmitting) return; setDialogOpen(false); load(EMPTY_CREDENTIAL_FORM, null); };

  const change = <K extends keyof CredentialFormData>(field: K, value: CredentialFormData[K]) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field as CredentialField]) setErrors(prev => ({ ...prev, [field]: undefined }));
    if (submitError) setSubmitError(null);
  };

  /** A chosen document: HEIC/HEIF photos become JPEG; one that is too big or of another kind is refused at once. */
  const selectFile = async (selected: File | null) => {
    const next = selected ? await convertToUploadableImage(selected) : null;
    if (next) {
      const problem = documentProblem(next);
      setErrors(prev => ({ ...prev, file: problem ?? undefined }));
      if (problem) return;
    }
    setFile(next);
  };
  const clearFile = () => { setFile(null); setErrors(prev => ({ ...prev, file: undefined })); };

  const submit = async () => {
    const problems = validateCredentialForm(form, file);
    if (Object.keys(problems).length > 0) { setErrors(problems); return; }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const body = credentialPayload(form);
      if (editingId) {
        const updated = await updateCredential(editingId, body, file || undefined);
        onCredentialsChange(credentials.map(c => (c.id === editingId ? updated : c)));
        flashSuccess(t('profilePage.credentials.credentialUpdated', 'Credential updated'));
      } else {
        const added = await addCredential(body, file || undefined);
        onCredentialsChange([...credentials, added]);
        flashSuccess(t('profilePage.credentials.credentialAdded', 'Credential added'));
      }
      setDialogOpen(false);
      load(EMPTY_CREDENTIAL_FORM, null);
    } catch (err) {
      setSubmitError((err as Error | null)?.message || t('profilePage.credentials.saveFailed', 'Something went wrong. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteCredential(id);
      onCredentialsChange(credentials.filter(c => c.id !== id));
      flashSuccess(t('profilePage.credentials.credentialRemoved', 'Credential removed'));
    } catch (err) {
      setSubmitError((err as Error | null)?.message || t('profilePage.credentials.deleteFailed', 'Failed to delete. Please try again.'));
      later(() => setSubmitError(null), DELETE_ERROR_MS);
    } finally {
      setDeletingId(null);
    }
  };

  return {
    dialogOpen, editingId, form, file, errors, submitError, isSubmitting, deletingId, successMessage,
    openAdd, openEdit, close, change, selectFile, clearFile, submit, remove,
  };
}

export type CredentialEditor = ReturnType<typeof useCredentialEditor>;
