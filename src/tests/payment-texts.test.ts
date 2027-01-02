/** What customers read about paying: we send the invoice and the refund ourselves, by bank transfer. */
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const LOCALES = path.resolve(__dirname, '../i18n/locales');
const read = (language: string, file: string) => fs.readFileSync(path.join(LOCALES, language, file), 'utf8');
const languages = fs.readdirSync(LOCALES).filter((entry) => fs.statSync(path.join(LOCALES, entry)).isDirectory());

it('covers all ten languages', () => expect(languages).toHaveLength(10));

describe.each(languages)('payment texts in %s', (language) => {
  it('name no payment provider', () => {
    // The admin form keeps its fields for product numbers
    const files = fs.readdirSync(path.join(LOCALES, language)).filter((file) => file.endsWith('.json') && file !== 'admin.json');
    expect(files.filter((file) => /paysera|stripe|merchant of record/i.test(read(language, file)))).toEqual([]);
  });

  it('keep the 7 and 30 refund days in the terms', () => {
    const { refund, provider } = JSON.parse(read(language, 'legal.json')).terms.payments;
    for (const text of [refund, provider.refunds]) expect(text.match(/\d+/g)).toEqual(['7', '30']);
  });

  it('say that only store plans renew by themselves', () => {
    expect(JSON.parse(read(language, 'legal.json')).terms.payments.auto).toMatch(/App Store.+Google Play/);
  });

  it('explain paying by invoice in the language itself', () => {
    const texts: Record<string, string> = JSON.parse(read(language, 'payment.json')).byInvoice;
    const english: Record<string, string> = JSON.parse(read('en', 'payment.json')).byInvoice;
    expect(Object.keys(texts)).toEqual(Object.keys(english));
    expect(texts.mailSubject).toContain('{{plan}}');
    expect(texts.mailBody).toContain('{{plan}}');
    if (language !== 'en') expect(Object.keys(texts).filter((key) => texts[key] === english[key])).toEqual([]);
  });
});
