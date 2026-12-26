import { escapeHtml } from './escapeHtml';

/** Undoes what `xssSanitizer` does to the raised "AI" when an admin saves the name. Only that tag comes back. */
export const restoreRaisedLetters = (name: string): string => name.replace(/&lt;(\/?sup)&gt;/gi, '<$1>');

/**
 * The company name for an email. The raised letters keep their place, any other markup is plain text.
 * A span, because mail programs draw <sup> too high.
 */
export const companyNameHtml = (name: string): string =>
  restoreRaisedLetters(name)
    .split(/(<\/?sup>)/i)
    .map((part) => {
      if (/^<sup>$/i.test(part)) return '<span style="font-size:0.7em;vertical-align:super;line-height:0;">';
      return /^<\/sup>$/i.test(part) ? '</span>' : escapeHtml(part);
    })
    .join('');
