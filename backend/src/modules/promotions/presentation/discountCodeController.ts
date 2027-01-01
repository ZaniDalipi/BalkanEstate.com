import type { Request } from 'express';
import DiscountCode, { type IDiscountCode } from '../../../models/DiscountCode';
import Product from '../../../models/Product';
import type { IUser } from '../../../models/User';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError, handle } from '../../../shared/http';
import { flag, integer, number, objectId, oneOf, optional, readFields, text } from '../../../shared/validation';
import { generateSecureRandomString } from '../../../utils/secureRandom';
import { ownershipProblem } from '../../billing/domain/codeRules';
import { bulkCodeShape, codeMismatch, newCodeShape } from '../domain/codeInput';

/** Codes that lower the price of a plan. The routes check the permission. */

const adminId = (req: Request): string => String((req.user as IUser)._id);
const idOf = (req: Request): string => readFields(req.params, { id: objectId() }).id;
const codeText = text({ min: 3, max: 50, pattern: /^[A-Za-z0-9_-]+$/ });
const refuseMismatch = (input: Parameters<typeof codeMismatch>[0]): void => {
  const problem = codeMismatch(input);
  if (problem) throw AppError.badRequest('INVALID_FIELD', `${problem.field} ${problem.reason}`, problem.field);
};

const view = (code: IDiscountCode) => ({
  id: String(code._id), code: code.code, discountType: code.discountType, discountValue: code.discountValue,
  minPurchaseAmount: code.minPurchaseAmount, maxDiscountAmount: code.maxDiscountAmount, validFrom: code.validFrom, validUntil: code.validUntil,
  usageLimit: code.usageLimit, usedCount: code.usedCount, applicablePlans: code.applicablePlans, description: code.description,
  source: code.source, isActive: code.isActive,
});

const byId = async (req: Request): Promise<IDiscountCode> => {
  const code = await DiscountCode.findById(idOf(req));
  if (!code) throw AppError.notFound('Discount code not found');
  return code;
};

export const createDiscountCode = handle(async (req, res) => {
  const now = new Date();
  const input = readFields(req.body, newCodeShape(now));
  refuseMismatch(input);
  const code = input.code.toUpperCase();
  if (await DiscountCode.exists({ code })) throw AppError.badRequest('DUPLICATE_CODE', 'Discount code already exists', 'code');
  const { minimumPurchaseAmount, ...fields } = input;
  const created = await DiscountCode.create({
    ...fields, code, discountType: input.discountType ?? 'percentage', minPurchaseAmount: input.minPurchaseAmount ?? minimumPurchaseAmount,
    validFrom: input.validFrom ?? now, usageLimit: input.usageLimit ?? 1, source: input.source ?? 'admin', createdBy: adminId(req), isActive: true,
  });
  recordSecurityEvent({ type: 'admin.action', userId: adminId(req), req, details: { action: 'discount_code_created', codeId: String(created._id), discountType: created.discountType, discountValue: created.discountValue, usageLimit: created.usageLimit } });
  res.status(201).json({ message: 'Discount code created successfully', discountCode: view(created) });
}, 'Error creating discount code');

export const generateDiscountCodes = handle(async (req, res) => {
  const now = new Date();
  const { count, prefix, ...fields } = readFields(req.body, bulkCodeShape(now));
  refuseMismatch(fields);
  const codes = Array.from({ length: count }, () => `${(prefix ?? 'DISC').toUpperCase()}-${generateSecureRandomString(8)}`);
  await DiscountCode.create(codes.map((code, i) => ({
    ...fields, code, discountType: fields.discountType ?? 'percentage', validFrom: now, usageLimit: fields.usageLimit ?? 1,
    source: fields.source ?? 'admin', description: `Auto-generated bulk discount code ${i + 1}/${count}`, createdBy: adminId(req), isActive: true,
  })));
  recordSecurityEvent({ type: 'admin.action', userId: adminId(req), req, details: { action: 'discount_codes_generated', count, discountValue: fields.discountValue } });
  res.status(201).json({ message: `Generated ${codes.length} discount codes`, codes });
}, 'Error generating discount codes');

/** Public, for the price shown before paying. It uses nothing up, and the price is worked out again at checkout. */
export const validateDiscountCode = handle(async (req, res) => {
  const { code: raw, planId, purchaseAmount } = readFields(req.body, {
    code: codeText, planId: optional(text({ max: 100 })), purchaseAmount: optional(number({ min: 0, max: 100_000 })),
  });
  const code = await DiscountCode.findOne({ code: raw.toUpperCase() });
  if (!code) { res.status(404).json({ valid: false, message: 'Invalid discount code' }); return; }
  const product = planId ? await Product.findOne({ productId: planId }).select('price').lean() : null;
  const price = product?.price ?? purchaseAmount;
  const userId = req.user ? String((req.user as IUser)._id) : undefined;
  const reason = ownershipProblem(code, userId, planId)?.message ?? code.isValid(userId, planId, price).reason;
  if (reason) { res.status(400).json({ valid: false, message: reason }); return; }
  const discountAmount = price ? code.calculateDiscount(price) : 0;
  res.json({
    valid: true,
    message: 'Discount code is valid',
    discount: {
      code: code.code, type: code.discountType, value: code.discountValue, discountAmount, originalPrice: price,
      finalPrice: price ? Math.round((price - discountAmount) * 100) / 100 : 0, description: code.description, applicablePlans: code.applicablePlans ?? [],
    },
  });
}, 'Error validating discount code');

/**
 * A code used to be spent here without anything being bought. It is now spent
 * by the checkout itself, together with the order it lowers.
 */
export const redeemDiscountCode = handle(async () => {
  throw new AppError(410, 'REDEEMED_AT_CHECKOUT', 'Discount codes are redeemed when you subscribe to a plan.');
}, 'Error redeeming discount code');

export const getAllDiscountCodes = handle(async (req, res) => {
  const { source, isActive, page = 1, limit = 50 } = readFields(req.query, {
    source: optional(oneOf(['admin', 'promotion', 'referral', 'seasonal', 'gamification', 'residence', 'invoice', 'gift'] as const)), isActive: optional(flag()),
    page: optional(integer({ min: 1, max: 100_000 })), limit: optional(integer({ min: 1, max: 200 })),
  });
  const filter = { ...(source ? { source } : {}), ...(isActive === undefined ? {} : { isActive }) };
  const [codes, total] = await Promise.all([
    DiscountCode.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('createdBy', 'name email'),
    DiscountCode.countDocuments(filter),
  ]);
  res.json({
    discountCodes: codes.map((code) => ({
      ...view(code), remainingUses: code.usageLimit - code.usedCount, isSent: code.isSent || false, sentAt: code.sentAt,
      createdBy: code.createdBy, createdAt: code.createdAt,
    })),
    pagination: { currentPage: page, totalPages: Math.ceil(total / limit), totalItems: total, itemsPerPage: limit },
  });
}, 'Error fetching discount codes');

export const deactivateDiscountCode = handle(async (req, res) => {
  const code = await byId(req);
  code.isActive = false;
  await code.save();
  res.json({ message: 'Discount code deactivated successfully', discountCode: { id: String(code._id), code: code.code, isActive: code.isActive } });
}, 'Error deactivating discount code');

export const markDiscountCodeSent = handle(async (req, res) => {
  const { sent = true } = readFields(req.body, { sent: optional(flag()) });
  const code = await byId(req);
  code.isSent = sent;
  code.sentAt = sent ? new Date() : undefined;
  await code.save();
  res.json({
    message: sent ? 'Discount code marked as sent' : 'Discount code marked as not sent',
    discountCode: { id: String(code._id), code: code.code, isSent: code.isSent, sentAt: code.sentAt },
  });
}, 'Error updating discount code');

/** Only a code nobody used can go; the condition is part of the deletion. */
export const deleteDiscountCode = handle(async (req, res) => {
  const { deletedCount } = await DiscountCode.deleteOne({ _id: idOf(req), usedCount: { $lte: 0 }, source: { $ne: 'invoice' } });
  if (deletedCount === 0) {
    if ((await byId(req)).source === 'invoice') throw AppError.badRequest('CODE_OF_INVOICE', 'Somebody paid for this code. Refund its invoice instead.');
    throw AppError.badRequest('CODE_IN_USE', 'Cannot delete a discount code that has been used. Deactivate it instead.');
  }
  res.json({ message: 'Discount code deleted successfully' });
}, 'Error deleting discount code');
