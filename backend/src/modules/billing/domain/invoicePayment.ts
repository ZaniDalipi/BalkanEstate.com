/** How a payment that came with an invoice is named among all payments. */
const PREFIX = 'invoice_';

export const paymentOfInvoice = (number: string): string => `${PREFIX}${number}`;
export const invoiceOfPayment = (transactionId: string): string | undefined =>
  transactionId.startsWith(PREFIX) ? transactionId.slice(PREFIX.length) : undefined;
