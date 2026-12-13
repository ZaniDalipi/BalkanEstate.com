import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import {
  checkDevelopmentDetails,
  type DetailsErrors,
  type DetailsFormValues,
} from '../../../../domain/validation/developmentValidation';

/** The contact phone is optional: empty passes, anything else follows the phone input's rule. */
export const isValidContactPhone = (value: string): boolean => validateFullPhone(value, false) === null;

/** Validate the edit-details form with the app's phone rule; empty object means valid. */
export const validateDevelopmentDetails = (v: DetailsFormValues): DetailsErrors =>
  checkDevelopmentDetails(v, isValidContactPhone);
