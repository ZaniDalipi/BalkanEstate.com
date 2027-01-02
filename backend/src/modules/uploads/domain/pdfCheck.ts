/** Things in a PDF that act when it is opened. A scanned licence has none of them. */
const ACTIVE_PARTS = /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA)\b/;

/**
 * True when a PDF visibly carries a script, a program to start or another file.
 * It reads plain text only, so parts inside compressed streams stay unseen:
 * PDFs are therefore also kept private and always downloaded, never shown on our pages.
 */
export const hasActiveParts = (pdf: Buffer): boolean => ACTIVE_PARTS.test(pdf.toString('latin1'));
