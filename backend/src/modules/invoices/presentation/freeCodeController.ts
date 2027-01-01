import { handle } from '../../../shared/http';
import { integer, optional, readFields } from '../../../shared/validation';
import { createFreeCode, findFreeCode, listFreeCodes, mailFreeCode, viewFreeCode } from '../application/freeCodes';
import { freeCodeShape, sendShape } from '../domain/invoiceInput';
import { adminOf, idOf } from './invoiceController';

export const getFreeCodes = handle(async (req, res) => {
  res.json(await listFreeCodes(readFields(req.query, { page: optional(integer({ min: 1, max: 100_000 })) }).page));
}, 'Error loading the free codes');

export const postFreeCode = handle(async (req, res) => {
  const { send, message, ...input } = readFields(req.body, freeCodeShape);
  const code = await createFreeCode({ ...input, adminId: adminOf(req) });
  const mailed = send ? await mailFreeCode(code, message) : 'not_asked';
  res.status(201).json({ code: await viewFreeCode(code), mailed });
}, 'Error creating the code');

export const postSendFreeCode = handle(async (req, res) => {
  const code = await findFreeCode(idOf(req));
  const mailed = await mailFreeCode(code, readFields(req.body, sendShape).message);
  res.json({ code: await viewFreeCode(code), mailed });
}, 'Error sending the code');
