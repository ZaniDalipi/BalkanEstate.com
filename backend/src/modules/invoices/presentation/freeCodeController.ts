import { handle } from '../../../shared/http';
import { integer, optional, readFields } from '../../../shared/validation';
import { createFreeCode, findFreeCode, listFreeCodes, mailFreeCode, viewFreeCode } from '../application/freeCodes';
import { freeCodeShape } from '../domain/invoiceInput';
import { adminOf, idOf } from './invoiceController';

export const getFreeCodes = handle(async (req, res) => {
  res.json(await listFreeCodes(readFields(req.query, { page: optional(integer({ min: 1, max: 100_000 })) }).page));
}, 'Error loading the free codes');

export const postFreeCode = handle(async (req, res) => {
  const code = await createFreeCode({ ...readFields(req.body, freeCodeShape), adminId: adminOf(req) });
  res.status(201).json({ code: await viewFreeCode(code), mailed: 'not_asked' });
}, 'Error creating the code');

export const postSendFreeCode = handle(async (req, res) => {
  const code = await findFreeCode(idOf(req));
  const mailed = await mailFreeCode(code);
  res.json({ code: await viewFreeCode(code), mailed });
}, 'Error sending the code');
