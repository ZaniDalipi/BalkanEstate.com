import DiscountCode, { type IDiscountCode } from '../../../models/DiscountCode';
import Product from '../../../models/Product';
import { AppError } from '../../../shared/http';
import { sellablePlan } from '../../billing';
import { day } from '../infrastructure/invoicePdf';
import { makePlanCode, markCodeSent } from '../infrastructure/planCodes';
import { sendPlanMail, type Mailed } from '../infrastructure/planMail';

/** Codes that give one person a plan for nothing. No invoice, so nothing can ever be refunded. */

const PAGE_SIZE = 20;
const FREE_DAYS = 30;

export interface NewFreeCode { name: string; email: string; productId: string; validDays?: number; adminId: string }

export const createFreeCode = async ({ name, email, productId, validDays = FREE_DAYS, adminId }: NewFreeCode): Promise<IDiscountCode> =>
  makePlanCode({ productId: (await sellablePlan(productId)).productId, to: { name, email }, validDays, adminId });

export const viewFreeCode = async (code: IDiscountCode) => ({
  id: String(code._id), code: code.code, to: code.sentTo, planName: (await Product.findOne({ productId: code.onlyPlan }).select('name').lean())?.name ?? code.onlyPlan,
  validUntil: code.validUntil, sentAt: code.sentAt, createdAt: code.createdAt,
  state: code.usedCount > 0 ? 'used' as const : !code.isActive || code.validUntil < new Date() ? 'ended' as const : 'ready' as const,
});

export const listFreeCodes = async (page = 1) => {
  const [codes, total] = await Promise.all([
    DiscountCode.find({ source: 'gift' }).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE), DiscountCode.countDocuments({ source: 'gift' }),
  ]);
  return { items: await Promise.all(codes.map(viewFreeCode)), total, page, pageSize: PAGE_SIZE };
};

export const findFreeCode = async (id: string): Promise<IDiscountCode> => {
  const code = await DiscountCode.findOne({ _id: id, source: 'gift' });
  if (!code) throw AppError.notFound('Code not found');
  return code;
};

export const mailFreeCode = async (code: IDiscountCode, message?: string): Promise<Mailed> => {
  const { state, planName } = await viewFreeCode(code);
  if (state !== 'ready' || !code.sentTo) throw AppError.conflict('CODE_ENDED', 'This code does not work any more');
  const mailed = await sendPlanMail({
    to: code.sentTo.email, subject: `Your free ${planName}`, message, code: code.code,
    lines: [`Hello ${code.sentTo.name},`, `Here is a code for ${planName}. It costs you nothing, and nothing is charged afterwards.`, `Please use it by ${day(code.validUntil)}.`],
  });
  if (mailed === 'sent') { code.sentAt = new Date(); await markCodeSent(code.code, code.sentAt); }
  return mailed;
};
