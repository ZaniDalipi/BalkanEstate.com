import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorStatus, serverMessage } from '@/src/infrastructure/api/apiErrors';
import { codeCheckPlanId, discountCodeProblem, sanitizeDiscountCode, type CodeCheck, type PlanInterval } from '../../../domain/checkout';
import { validateDiscountCode } from '../../../data/paymentApi';

interface Plan {
  planName: string;
  planInterval: PlanInterval;
  planPrice: number;
  productId?: string;
}

/** The discount-code field: what is typed, the server's check and the applied code. */
export function useDiscountCode({ planName, planInterval, planPrice, productId }: Plan) {
  const { t } = useTranslation(['payment', 'common']);
  const [discountCode, setDiscountCode] = useState('');
  const [validatingCode, setValidatingCode] = useState(false);
  const [codeValidation, setCodeValidation] = useState<CodeCheck | null>(null);
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<string | null>(null);

  /** Called from buttons (with an event) or with an explicit code. */
  const validate = async (codeOverride?: unknown) => {
    const trimmedCode = (typeof codeOverride === 'string' ? codeOverride : discountCode).trim();
    const problem = discountCodeProblem(trimmedCode, planPrice);
    if (problem) {
      setCodeValidation({ valid: false, message: t(problem) });
      return;
    }
    setValidatingCode(true);
    setCodeValidation(null);
    try {
      const data = await validateDiscountCode({
        code: sanitizeDiscountCode(trimmedCode),
        planId: codeCheckPlanId(productId, planName, planInterval),
        purchaseAmount: planPrice,
      });
      if (data.valid && data.discount) {
        setCodeValidation({
          valid: true,
          message: t('payment:checkout.discountAppliedSave', { amount: data.discount.discountAmount.toFixed(2) }),
          discountAmount: data.discount.discountAmount,
          finalPrice: data.discount.finalPrice,
        });
        setAppliedDiscountCode(trimmedCode);
      } else {
        setCodeValidation({ valid: false, message: data.message || t('payment:errors.invalidDiscountCode') });
      }
    } catch (error) {
      setCodeValidation({
        valid: false,
        message: errorStatus(error) === undefined
          ? t('payment:checkout.validationFailed')
          : serverMessage(error) || t('payment:errors.invalidDiscountCode'),
      });
    } finally {
      setValidatingCode(false);
    }
  };

  const remove = () => {
    setDiscountCode('');
    setCodeValidation(null);
    setAppliedDiscountCode(null);
  };

  return { discountCode, setDiscountCode, validatingCode, codeValidation, appliedDiscountCode, validate, remove };
}

export type DiscountCodeState = ReturnType<typeof useDiscountCode>;
