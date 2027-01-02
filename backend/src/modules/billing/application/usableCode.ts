import DiscountCode, { type IDiscountCode } from '../infrastructure/models/DiscountCode';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http/coded';
import { countUnknownCode, refuseGuessers } from '../../../infrastructure/security/guessGuard';
import { fromMinor } from '../domain/money';
import { ownershipProblem } from '../domain/codeRules';

interface Use { userId: string; productId: string; priceMinor: number }

/** The stored code, when this account may use it for this plan; otherwise a refusal that says why. */
export const usableCode = async (rawCode: string, { userId, productId, priceMinor }: Use): Promise<IDiscountCode> => {
  const refuse = (code: string, message: string): never => {
    recordSecurityEvent({ type: 'promo.refused', userId, details: { productId, reason: code } });
    throw AppError.badRequest(code, message, 'discountCode');
  };
  await refuseGuessers(userId);
  const code = await DiscountCode.findOne({ code: rawCode.trim().toUpperCase() });
  if (!code) {
    await countUnknownCode(userId);
    return refuse('CODE_INVALID', 'Invalid discount code');
  }
  const problem = ownershipProblem(code, userId);
  if (problem) return refuse(problem.code, problem.message);
  const validity = code.isValid(userId, productId, fromMinor(priceMinor));
  if (!validity.valid) return refuse('CODE_INVALID', validity.reason ?? 'Invalid discount code');
  return code;
};
