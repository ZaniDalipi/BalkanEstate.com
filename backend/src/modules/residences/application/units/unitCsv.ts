import mongoose from 'mongoose';
import DevelopmentUnit from '../../infrastructure/models/DevelopmentUnit';
import { LIVE, NUMERIC_COLLATION } from './unitAdminShared';
import { toDashboardUnits } from './unitList';

/**
 * One CSV cell. Text that a spreadsheet would treat as a formula (leading
 * = + - @, or a tab/CR that some apps strip first) is neutralised with a
 * leading apostrophe; then RFC 4180 quoting applies.
 */
export const csvCell = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = String(value);
  // Neutralise a formula at the start, after leading whitespace, or after a
  // ; or , that a locale's list separator would turn into a new cell.
  if (/^\s*[=+\-@]|^[\t\r]|[;,]\s*[=+\-@\t\r]/.test(s)) s = `'${s}`;
  // Always quote text so separators inside it never split the cell.
  return `"${s.replace(/"/g, '""')}"`;
};

const CSV_HEADER = [
  'Unit number',
  'Building',
  'Floor',
  'Type',
  'Beds',
  'Baths',
  'Area (m2)',
  'Price',
  'Currency',
  'Availability',
  'Effective availability',
  'Visibility',
  'Linked listings',
];

const MAX_EXPORT_UNITS = 20000;

export const buildUnitsCsv = async (developmentId: mongoose.Types.ObjectId): Promise<string> => {
  const units = await DevelopmentUnit.find({ developmentId, deletedAt: LIVE })
    .collation(NUMERIC_COLLATION)
    .sort({ buildingId: 1, unitNumber: 1 })
    .limit(MAX_EXPORT_UNITS);
  const rows = await toDashboardUnits(developmentId, units);
  const lines = [CSV_HEADER.map(csvCell).join(',')];
  for (const u of rows) {
    lines.push(
      [
        u.unitNumber,
        u.buildingName,
        u.floorLabel,
        u.unitType,
        u.beds,
        u.baths,
        (u.netArea ?? u.totalArea ?? u.grossArea) as number | undefined,
        u.price,
        u.currency,
        u.availability,
        u.effectiveAvailability,
        u.visibility ?? 'public',
        u.linkedListings.map((l) => l.title || l.id).join('; '),
      ]
        .map(csvCell)
        .join(',')
    );
  }
  // BOM so spreadsheet apps read UTF-8 names (č, ć, ш) correctly.
  return `﻿${lines.join('\r\n')}\r\n`;
};
