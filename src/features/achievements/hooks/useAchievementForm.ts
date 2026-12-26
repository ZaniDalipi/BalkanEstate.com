import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFieldCheckText } from '@/src/shared/components/forms/useFieldCheckText';
import type { Achievement, AchievementInput } from '../types';
import { checkAchievementForm, formOf, inputOf, type AchievementField, type AchievementForm } from '../utils/achievementForm';
import { MAX_CERTIFICATE_MB, prepareCertificate } from '../utils/certificateFile';

type Errors = Partial<Record<AchievementField | 'file', string>>;
interface Refusal { statusCode?: number; code?: string | null; details?: { field?: string } }

/** The form for one achievement: what was typed, the certificate, what is wrong with it, and sending it. */
export function useAchievementForm(achievement: Achievement | undefined, send: (input: AchievementInput, file?: File) => Promise<unknown>, onDone: () => void) {
  const { t } = useTranslation(['common']);
  const checkText = useFieldCheckText();
  const [form, setForm] = useState<AchievementForm>(() => formOf(achievement));
  const [file, setFile] = useState<File>();
  const [keepsFile, setKeepsFile] = useState(!!achievement?.hasFile);
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string>();
  const latestFile = useRef(0);

  const fileError = useCallback((reason: 'type' | 'size' | 'empty' | 'refused'): string => ({
    type: t('common:achievements.document.wrongType', 'Choose a PDF or a photo (JPG, PNG, WebP or HEIC). A Word file can be saved as a PDF first.'),
    size: t('common:achievements.document.tooLarge', 'This file is larger than {{max}} MB. Choose a smaller one.', { max: MAX_CERTIFICATE_MB }),
    empty: t('common:achievements.document.empty', 'This file is empty. Choose another one.'),
    refused: t('common:achievements.document.refused', 'This file could not be accepted. Choose a plain PDF or a photo of the certificate.'),
  })[reason], [t]);

  const change = useCallback((next: Partial<AchievementForm>) => {
    setForm((form) => ({ ...form, ...next }));
    setErrors((errors) => ({ ...errors, ...Object.fromEntries(Object.keys(next).map((field) => [field, undefined])) }));
    setProblem(undefined);
  }, []);

  const chooseFile = useCallback(async (chosen: File) => {
    const mine = (latestFile.current += 1);
    setPreparing(true);
    const prepared = await prepareCertificate(chosen);
    if (mine !== latestFile.current) return;
    setPreparing(false);
    setProblem(undefined);
    setErrors((errors) => ({ ...errors, file: prepared.ok === false ? fileError(prepared.reason) : undefined }));
    if (prepared.ok) setFile(prepared.file);
  }, [fileError]);

  const removeFile = useCallback(() => {
    latestFile.current += 1;
    setPreparing(false);
    if (file) setFile(undefined);
    else setKeepsFile(false);
    setErrors((errors) => ({ ...errors, file: undefined }));
  }, [file]);

  const explain = (error: Refusal): void => {
    if (error.statusCode === 413) setErrors({ file: fileError('size') });
    else if (error.code === 'IMAGE_TYPE' || error.code === 'FILE_REFUSED') setErrors({ file: fileError('refused') });
    else if (error.details?.field && error.details.field in form) setErrors({ [error.details.field]: t('common:validation.invalidFormat', 'Invalid format') });
    else if (error.code === 'TOO_MANY_ACHIEVEMENTS') setProblem(t('common:achievements.tooMany', 'The list is full. Remove an achievement to add another one.'));
    else if (error.statusCode === 403) setProblem(t('common:achievements.notAllowed', 'Only the agency owner and its admins can change this.'));
    else setProblem(t('common:achievements.saveFailed', 'It was not saved. Check your connection and try again; what you typed is still here.'));
  };

  const submit = async (): Promise<void> => {
    if (saving || preparing) return;
    const wrong = checkAchievementForm(form);
    setErrors(Object.fromEntries(wrong.map(([field, check]) => [field, checkText(check)])));
    setProblem(undefined);
    if (wrong.length > 0) return;
    setSaving(true);
    try {
      const documentChanged = (!!achievement?.hasFile && !keepsFile) || form.documentUrl.trim() !== (achievement?.documentUrl ?? '');
      await send(inputOf(form, documentChanged && !file), file);
      onDone();
    } catch (error) {
      explain(error as Refusal);
    } finally {
      setSaving(false);
    }
  };

  return { form, change, file, keepsFile, preparing, chooseFile, removeFile, errors, problem, saving, submit };
}
