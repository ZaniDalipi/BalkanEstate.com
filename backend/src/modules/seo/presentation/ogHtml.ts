import { BOT_UA_PATTERNS } from '../../../config/ogConstants';

export function isSocialMediaBot(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  return BOT_UA_PATTERNS.some(pattern => ua.includes(pattern));
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** A text inside a <script>: no "<" can close the tag early. */
export function scriptString(text: string): string {
  return JSON.stringify(text).replace(/</g, '\\u003c');
}
