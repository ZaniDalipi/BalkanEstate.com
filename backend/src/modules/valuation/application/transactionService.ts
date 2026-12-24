/**
 * Contributed completed sales. A contribution is evidence only after an
 * administrator other than its contributor verifies it against a document;
 * one contributor's records are also capped in every valuation's weighting.
 */

import { createHash } from 'crypto';
import mongoose from 'mongoose';
import { Agent } from '../../agencies/models';
import { AppError } from '../../../shared/http/coded';
import { parseDecimalToMinor } from '../domain/money';
import { cityKey, resolveCountryCode } from '../../../shared/places/places';
import MarketTransaction from '../infrastructure/models/MarketTransaction';
import { audit } from './audit';

type Obj = Record<string, unknown>;
const METHODS = ['notarial_deed', 'cadastre_record', 'sale_contract', 'bank_statement', 'other_document'] as const;
const TYPES = ['apartment', 'house', 'villa', 'luxury-villa', 'land', 'commercial'];
const n = (o: Obj, k: string, min: number, max: number) => {
  const v = o[k];
  if (v === undefined || v === null || v === '') return undefined;
  const x = Number(v);
  if (!Number.isFinite(x) || x < min || x > max) throw AppError.badRequest('INVALID_INPUT', `${k} is invalid`, k);
  return x;
};

export async function contributeTransaction(userId: string, body: unknown, now = new Date()) {
  const b = (body && typeof body === 'object' ? body : {}) as Obj;
  const agent = await Agent.findOne({ userId }).select('agencyId licenseVerified');
  if (!agent?.licenseVerified) throw AppError.forbidden('LICENSE_UNVERIFIED', 'Only verified professionals can contribute sales');
  const country = resolveCountryCode(String(b.countryCode ?? ''));
  if (!country) throw AppError.badRequest('INVALID_INPUT', 'Choose a country', 'countryCode');
  if (!TYPES.includes(String(b.propertyType))) throw AppError.badRequest('INVALID_INPUT', 'Choose a property type', 'propertyType');
  if (!METHODS.includes(b.verificationMethod as (typeof METHODS)[number])) throw AppError.badRequest('INVALID_INPUT', 'How can the sale be verified?', 'verificationMethod');
  if (b.anonymizedUsePermitted !== true) throw AppError.badRequest('CONSENT_REQUIRED', 'Permission to use anonymised data is required', 'anonymizedUsePermitted');
  const lat = n(b, 'lat', -90, 90);
  const lng = n(b, 'lng', -180, 180);
  if (lat === undefined || lng === undefined) throw AppError.badRequest('INVALID_INPUT', 'Mark the approximate location', 'lat');
  const areaSqm = n(b, 'areaSqm', 5, 100_000);
  if (areaSqm === undefined) throw AppError.badRequest('INVALID_INPUT', 'Area is required', 'areaSqm');
  const date = new Date(String(b.transactionDate));
  if (Number.isNaN(date.getTime()) || date > now || date < new Date('2000-01-01')) throw AppError.badRequest('INVALID_INPUT', 'Enter the sale date', 'transactionDate');
  let salePriceMinor: number;
  try { salePriceMinor = parseDecimalToMinor(String(b.salePrice)); } catch { throw AppError.badRequest('INVALID_INPUT', 'Enter the final sale price', 'salePrice'); }
  const currency = typeof b.currency === 'string' && /^[A-Z]{3}$/.test(b.currency) ? b.currency : 'EUR';
  const eurRate = currency === 'EUR' ? 1 : n(b, 'eurRate', 0.000001, 10);
  if (eurRate === undefined) throw AppError.badRequest('INVALID_INPUT', 'Enter the EUR exchange rate on the sale date', 'eurRate');
  const askingPriceMinor = b.askingPrice ? parseDecimalToMinor(String(b.askingPrice)) : undefined;
  // ~100 m: approximate location only.
  const rLat = Math.round(lat * 1000) / 1000;
  const rLng = Math.round(lng * 1000) / 1000;
  const propertyKey = createHash('sha256').update(`${country}:${rLat}:${rLng}:${Math.round(areaSqm)}:${b.floor ?? ''}`).digest('hex').slice(0, 24);
  const doc = await MarketTransaction.create({
    contributorUserId: userId, contributorAgencyId: agent.agencyId, propertyKey, countryCode: country,
    cityId: cityKey(String(b.city ?? ''), country), neighbourhood: typeof b.neighbourhood === 'string' ? b.neighbourhood.slice(0, 120) : undefined,
    lat: rLat, lng: rLng, locationPrecision: 'neighbourhood',
    propertyType: String(b.propertyType), areaSqm, areaBasis: b.propertyType === 'land' ? 'land' : String(b.propertyType) === 'apartment' ? 'internal' : 'building',
    landAreaSqm: n(b, 'landAreaSqm', 1, 10_000_000), bedrooms: n(b, 'bedrooms', 0, 50), floor: n(b, 'floor', -3, 120), totalFloors: n(b, 'totalFloors', 1, 120),
    yearBuilt: n(b, 'yearBuilt', 1700, now.getUTCFullYear() + 1),
    salePriceMinor, currency, eurRate, eurRateDate: date, transactionDate: date, askingPriceMinor,
    daysOnMarket: n(b, 'daysOnMarket', 0, 5000), verificationMethod: b.verificationMethod,
    evidenceDocumentRef: typeof b.evidenceDocumentRef === 'string' ? b.evidenceDocumentRef.slice(0, 300) : undefined,
    anonymizedUsePermitted: true, status: 'pending', category: 'AGENCY_CONFIRMED_TRANSACTION',
  });
  await audit('transaction', doc._id.toString(), 'contributed', { userId, role: 'agent' });
  return { id: doc._id.toString(), status: doc.status };
}

export async function myContributions(userId: string) {
  return MarketTransaction.find({ contributorUserId: userId }).sort({ createdAt: -1 }).limit(100).select('-evidenceDocumentRef').lean();
}

export async function reviewTransaction(adminId: string, id: string, decision: unknown, note: unknown, category?: unknown) {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound();
  const tx = await MarketTransaction.findById(id);
  if (!tx) throw AppError.notFound();
  if (tx.contributorUserId.toString() === adminId) throw AppError.forbidden('SELF_REVIEW', 'You cannot verify your own contribution');
  if (decision !== 'verified' && decision !== 'rejected') throw AppError.badRequest('INVALID_INPUT', 'Choose verify or reject', 'decision');
  tx.status = decision;
  if (decision === 'verified' && (category === 'VERIFIED_TRANSACTION' || category === 'AUTHORIZED_TRANSACTION' || category === 'AGENCY_CONFIRMED_TRANSACTION')) tx.category = category;
  tx.reviewedBy = new mongoose.Types.ObjectId(adminId);
  tx.reviewedAt = new Date();
  tx.reviewNote = typeof note === 'string' ? note.slice(0, 1000) : undefined;
  try {
    await tx.save();
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw AppError.conflict('DUPLICATE_SALE', 'This sale is already verified');
    throw e;
  }
  await audit('transaction', id, `review:${decision}`, { userId: adminId, role: 'admin' });
  return tx;
}
