import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { creditNoteNumber, splitVat, type DocumentKind } from '../domain/invoice';
import { readableIban } from '../domain/iban';
import type { IInvoice } from './models/Invoice';

/** An invoice or a credit note on one A4 page. Drawn anew every time from what is stored, never kept as a file. */

const LEFT = 50;
const RIGHT = 545;
const WIDTH = RIGHT - LEFT;
const INK = '#111827';
const GREY = '#6b7280';
const BLUE = '#1d4ed8';
const LINE = '#e5e7eb';

/** These letters cover Latin, Cyrillic and Greek names; a PDF's own fonts do not. `../assets` is where the build puts them. */
const font = (name: string): string => {
  const places = [path.resolve(__dirname, '../../../../assets/fonts', name), path.resolve(__dirname, '../../../assets/fonts', name)];
  return places.find((place) => fs.existsSync(place)) ?? places[0];
};

type Pdf = PDFKit.PDFDocument;
type Row = [string, string | undefined];

export const money = (minor: number, currency: string): string =>
  `${(minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
export const day = (date: Date): string => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const heading = (pdf: Pdf, { seller }: IInvoice, title: string, rows: Row[]): void => {
  pdf.font('bold').fontSize(16).fillColor(INK).text(seller.companyName, LEFT, 50, { width: 260 });
  pdf.font('text').fontSize(9).fillColor(GREY);
  for (const text of [seller.address, seller.country, seller.registrationNumber && `Reg. no. ${seller.registrationNumber}`, seller.taxNumber && `Tax no. ${seller.taxNumber}`, seller.email, seller.phone]) {
    if (text) pdf.text(text, { width: 260 });
  }
  const below = pdf.y;
  pdf.font('bold').fontSize(20).fillColor(BLUE).text(title, 330, 48, { width: RIGHT - 330, align: 'right' });
  pdf.y += 6;
  for (const [label, value] of rows) {
    if (!value) continue;
    const { y } = pdf;
    pdf.font('text').fontSize(9).fillColor(GREY).text(label, 330, y, { width: 95 });
    pdf.fillColor(INK).text(value, 425, y, { width: RIGHT - 425, align: 'right' });
  }
  pdf.y = Math.max(below, pdf.y) + 24;
};

const billedTo = (pdf: Pdf, { customer }: IInvoice): void => {
  pdf.font('text').fontSize(9).fillColor(GREY).text('Bill to', LEFT, pdf.y);
  pdf.font('bold').fontSize(11).fillColor(INK).text(customer.company || customer.name, { width: WIDTH });
  pdf.font('text').fontSize(9);
  for (const text of [customer.company && customer.name, customer.address, customer.country, customer.taxNumber && `Tax no. ${customer.taxNumber}`, customer.email]) {
    if (text) pdf.text(text, { width: WIDTH });
  }
  pdf.y += 24;
};

const rule = (pdf: Pdf): void => { pdf.moveTo(LEFT, pdf.y).lineTo(RIGHT, pdf.y).strokeColor(LINE).stroke(); pdf.y += 8; };

const item = (pdf: Pdf, text: string, detail: string, amount: string): void => {
  pdf.font('text').fontSize(9).fillColor(GREY).text('Description', LEFT, pdf.y, { continued: false });
  pdf.moveUp().text('Amount', LEFT, pdf.y, { width: WIDTH, align: 'right' });
  pdf.y += 4;
  rule(pdf);
  const { y } = pdf;
  pdf.font('bold').fontSize(10).fillColor(INK).text(text, LEFT, y, { width: 370 });
  pdf.font('text').fontSize(9).fillColor(GREY).text(detail, { width: 370 });
  const below = pdf.y;
  pdf.font('text').fontSize(10).fillColor(INK).text(amount, 430, y, { width: RIGHT - 430, align: 'right' });
  pdf.y = below + 10;
  rule(pdf);
};

const totals = (pdf: Pdf, rows: Row[]): void => {
  rows.forEach(([label, value], index) => {
    const isLast = index === rows.length - 1;
    const { y } = pdf;
    pdf.font(isLast ? 'bold' : 'text').fontSize(isLast ? 12 : 10).fillColor(isLast ? INK : GREY).text(label, 300, y, { width: 125 });
    pdf.fillColor(INK).text(value ?? '', 425, y, { width: RIGHT - 425, align: 'right' });
    pdf.y += 4;
  });
  pdf.y += 18;
};

const box = (pdf: Pdf, title: string, rows: Row[]): void => {
  const shown = rows.filter(([, value]) => value);
  const top = pdf.y;
  pdf.font('bold').fontSize(10).fillColor(INK).text(title, LEFT + 14, top + 12);
  pdf.y += 4;
  for (const [label, value] of shown) {
    const { y } = pdf;
    pdf.font('text').fontSize(9).fillColor(GREY).text(label, LEFT + 14, y, { width: 110 });
    pdf.fillColor(INK).text(value ?? '', LEFT + 130, y, { width: WIDTH - 150 });
    pdf.y += 2;
  }
  pdf.roundedRect(LEFT, top, WIDTH, pdf.y - top + 10, 6).strokeColor(LINE).stroke();
  pdf.y += 28;
};

const planLine = (invoice: IInvoice): string => `${invoice.billingPeriod === 'yearly' ? 'One year' : 'One month'} on Balkan Estate`;

const invoicePage = (pdf: Pdf, invoice: IInvoice): void => {
  const { seller, currency, amountMinor, status } = invoice;
  const { netMinor, vatMinor } = splitVat(amountMinor, seller.vatRate);
  const isPaid = Boolean(invoice.paidOn);
  heading(pdf, invoice, 'INVOICE', [
    ['Number', invoice.number], ['Date', day(invoice.issuedAt)], [isPaid ? 'Paid on' : 'Pay by', day(invoice.paidOn ?? invoice.dueAt)],
  ]);
  billedTo(pdf, invoice);
  item(pdf, invoice.planName, planLine(invoice), money(netMinor, currency));
  totals(pdf, [['Subtotal', money(netMinor, currency)], [`VAT ${seller.vatRate}%`, money(vatMinor, currency)], ['Total', money(amountMinor, currency)]]);
  if (status === 'cancelled') box(pdf, 'Cancelled', [['Note', 'This invoice was cancelled. Nothing has to be paid.']]);
  else if (isPaid) box(pdf, 'Paid. Thank you!', [['Received on', invoice.paidOn && day(invoice.paidOn)], ['Paid by', 'Bank transfer'], ['Reference', invoice.paymentReference]]);
  else box(pdf, 'Please pay by bank transfer', [
    ['Amount', money(amountMinor, currency)], ['Account holder', seller.accountHolder], ['Bank', seller.bankName], ['IBAN', readableIban(seller.iban)], ['SWIFT / BIC', seller.swift], ['Reference', invoice.number],
  ]);
};

const creditNotePage = (pdf: Pdf, invoice: IInvoice): void => {
  const { seller, currency, refund } = invoice;
  if (!refund) throw new Error('This invoice was not refunded');
  const { netMinor, vatMinor } = splitVat(refund.amountMinor, seller.vatRate);
  heading(pdf, invoice, 'CREDIT NOTE', [['Number', creditNoteNumber(invoice.number)], ['Date', day(refund.at)], ['For invoice', invoice.number], ['Invoice date', day(invoice.issuedAt)]]);
  billedTo(pdf, invoice);
  item(pdf, `Refund: ${invoice.planName}`, planLine(invoice), money(-netMinor, currency));
  totals(pdf, [['Subtotal', money(-netMinor, currency)], [`VAT ${seller.vatRate}%`, money(-vatMinor, currency)], ['Total refunded', money(-refund.amountMinor, currency)]]);
  box(pdf, 'Your refund', [['Amount', money(refund.amountMinor, currency)], ['How', 'By bank transfer to the account you paid from']]);
};

export const invoicePdf = (invoice: IInvoice, kind: DocumentKind): Promise<Buffer> => new Promise((resolve, reject) => {
  const pdf = new PDFDocument({ size: 'A4', margin: 50, info: { Title: kind === 'invoice' ? `Invoice ${invoice.number}` : `Credit note ${creditNoteNumber(invoice.number)}`, Author: invoice.seller.companyName } });
  const parts: Buffer[] = [];
  pdf.on('data', (part: Buffer) => parts.push(part));
  pdf.on('end', () => resolve(Buffer.concat(parts)));
  pdf.on('error', reject);
  pdf.registerFont('text', font('DejaVuSans.ttf'));
  pdf.registerFont('bold', font('DejaVuSans-Bold.ttf'));
  if (kind === 'invoice') invoicePage(pdf, invoice);
  else creditNotePage(pdf, invoice);
  for (const text of [kind === 'invoice' ? invoice.note : undefined, invoice.seller.footer]) {
    if (text) pdf.font('text').fontSize(9).fillColor(GREY).text(text, LEFT, pdf.y, { width: WIDTH }).moveDown(0.6);
  }
  pdf.end();
});
