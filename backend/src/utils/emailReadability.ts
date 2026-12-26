/**
 * Keeps every email readable, whichever template it comes from (the built-in ones and those an admin edits).
 * The shared stylesheet makes all text black in light mode and white in dark mode, so:
 *
 * 1. In dark mode a pale box turns dark together with its text.
 * 2. In light mode the text in a dark box stays white.
 * 3. Some mail programs drop gradients. A plain colour under each one keeps white text visible.
 */
const DARK_MODE = '@media (prefers-color-scheme: dark)';
const HEX = /#([0-9a-f]{6}|[0-9a-f]{3})\b/i;

/** Class names are doubled to outrank the shared rules, which all use !important. */
const TEXT = ['p', 'li', 'td', 'h1', 'h2', 'h3', 'ul', 'ol', 'a', '.ec-text', '.ec-text-muted'];
const inside = (box: string): string => TEXT.map((text) => `${box} ${text}`).join(', ');
const PALE = '.ec-pale-box.ec-pale-box';
const PAGE = '.ec-pale-page.ec-pale-page';
const DEEP = '.ec-deep-box.ec-deep-box';

const RULES = `<style>
    ${inside(DEEP)}, .ec-footer${DEEP} span { color: #ffffff !important; }
    ${inside(`${DEEP} ${PALE}`)} { color: #000000 !important; }
    ${DARK_MODE} {
      ${PAGE} { background: #1f2937 !important; color: #ffffff !important; }
      ${PALE} { background: #374151 !important; color: #ffffff !important; }
      ${PAGE} *, ${PALE} *, ${inside(`${DEEP} ${PALE}`)} { color: #ffffff !important; }
      ${PAGE} a, ${PALE} a, ${DEEP} ${PALE} a { color: #93c5fd !important; }
      ${PAGE} .ec-cta.ec-cta, ${PALE} .ec-cta.ec-cta { color: #ffffff !important; }
    }
  </style>
  `;

/** Contrast of white text on this colour: 1 is invisible, 21 is white on black. */
export const contrastWithWhite = (hex: string): number => {
  const digits = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => {
    const c = parseInt(digits.slice(at, at + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

const backgroundOf = (style: string): string | undefined => {
  const values = [...style.matchAll(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/gi)].map((match) => match[1]);
  const last = values[values.length - 1]?.replace(/^white\b/i, '#ffffff');
  return last ? HEX.exec(last)?.[0] : undefined;
};

/** Buttons, headers and the page itself have rules of their own; amber and other middle tones keep their design. */
const boxClass = (tag: string, style: string): string | undefined => {
  const background = backgroundOf(style);
  if (!background || /\b(?:ec-(?:body|header|cta|pale-box|pale-page|deep-box)|email-bg|btn-primary)\b/.test(tag)) return undefined;
  const contrast = contrastWithWhite(background);
  if (contrast >= 3) return /^<a\b/i.test(tag) ? undefined : 'ec-deep-box';
  if (contrast > 1.7 || /\b(?:ec-(?:card|footer)|email-card)\b/.test(tag)) return undefined;
  return /max-width/i.test(style) && /margin\s*:\s*0 auto/i.test(style) ? 'ec-pale-page' : 'ec-pale-box';
};

const withClass = (tag: string, name: string): string =>
  /\sclass\s*=\s*"/i.test(tag) ? tag.replace(/(\sclass\s*=\s*")/i, `$1${name} `) : tag.replace(/^<\w+/, `$& class="${name}"`);

const underGradients = (html: string): string =>
  html.replace(
    /(?<!background-color:#\w+(?:\s*!important)?;)(?<![\w-])background(?:-image)?\s*:\s*linear-gradient\((?:[^()]|\([^()]*\))*\)(\s*!important)?/gi,
    (declaration: string, important = '') => {
      const colour = HEX.exec(declaration);
      return colour ? `background-color:${colour[0]}${important};${declaration}` : declaration;
    },
  );

/** Safe to run twice: a caller may add another box to an email that has been through here. */
export const makeEmailReadable = (html: string): string => {
  const filled = underGradients(html);
  // Without a dark theme of its own an email is kept or converted as a whole by the mail program
  if (!filled.includes(DARK_MODE)) return filled;
  const marked = filled.replace(/<\w+\b[^<>]*\sstyle\s*=\s*"([^"]*)"[^<>]*>/g, (tag: string, style: string) => {
    const name = boxClass(tag, style);
    return name ? withClass(tag, name) : tag;
  });
  return marked.includes(RULES) ? marked : marked.replace('<style', () => `${RULES}<style`);
};
