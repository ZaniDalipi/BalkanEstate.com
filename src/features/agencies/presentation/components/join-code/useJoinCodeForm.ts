import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type JoinCodeHint, type JoinCodeStatus, type JoinCodeType,
  blocksSubmit, checkJoinCode, detectJoinCodeType,
} from '../../../domain/joinCode';

interface Options {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (code: string) => Promise<void>;
}

/** The code, its type and format hint, and sending it; resets when the dialog closes. */
export function useJoinCodeForm({ isOpen, onClose, onSubmit }: Options) {
  const { t } = useTranslation(['modals', 'common']);
  const [code, setCode] = useState('');
  const [codeType, setCodeType] = useState<JoinCodeType>('coupon');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [validationStatus, setValidationStatus] = useState<JoinCodeStatus>(null);

  const hintText = useCallback((hint: JoinCodeHint | null): string | null => {
    switch (hint) {
      case 'invitationTyping': return t('agencies:ui.invitationCodeModal.keepTypingAgyXxxxxxXxxxxx', 'Keep typing... (AGY-XXXXXX-XXXXXX)');
      case 'invitationInvalid': return t('agencies:ui.invitationCodeModal.invalidFormatExpectedAgyXxxxxx', 'Invalid format. Expected: AGY-XXXXXX-XXXXXX');
      case 'invitationValid': return t('invitationCode.validInvitationFormat');
      case 'couponTyping': return t('agencies:ui.invitationCodeModal.keepTypingXxxXxxxxxxx', 'Keep typing... (XXX-XXXXXXXX)');
      case 'couponInvalid': return t('agencies:ui.invitationCodeModal.invalidFormatExpectedXxxXxxxxxxx', 'Invalid format. Expected: XXX-XXXXXXXX');
      case 'couponValid': return t('invitationCode.validCouponFormat');
      default: return null;
    }
  }, [t]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setCode('');
      setError('');
      setValidationMessage(null);
      setValidationStatus(null);
      setCodeType('coupon');
    }
  }, [isOpen]);

  // Handle code input change
  const handleCodeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCode = e.target.value.toUpperCase();
    setCode(newCode);
    setError('');

    // Auto-detect and switch code type
    const detectedType = detectJoinCodeType(newCode);
    if (newCode.length >= 4 && detectedType !== codeType) {
      setCodeType(detectedType);
    }

    // Validate
    const check = checkJoinCode(newCode, detectedType);
    setValidationMessage(hintText(check.hint));
    setValidationStatus(check.status);
  }, [codeType, hintText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedCode = code.trim().toUpperCase();

    if (!trimmedCode) {
      setError(t('invitationCode.enterCode'));
      return;
    }

    // Validate format before submitting
    const check = checkJoinCode(trimmedCode, codeType);
    if (blocksSubmit(check, trimmedCode, codeType)) {
      setError(hintText(check.hint) || 'Invalid code format');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onSubmit(trimmedCode);
      setCode('');
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('invitationCode.verifyFailed');
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return; // Prevent closing while submitting
    setCode('');
    setError('');
    setValidationMessage(null);
    setValidationStatus(null);
    setCodeType('coupon');
    onClose();
  };

  const handleTypeChange = (type: JoinCodeType) => {
    setCodeType(type);
    setCode('');
    setError('');
    setValidationMessage(null);
    setValidationStatus(null);
  };

  return {
    code, codeType, isSubmitting, error, validationMessage, validationStatus,
    handleCodeChange, handleSubmit, handleClose, handleTypeChange,
  };
}
