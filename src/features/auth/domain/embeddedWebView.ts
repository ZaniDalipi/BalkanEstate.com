// In-app browsers (Instagram, Facebook, TikTok …). Google refuses sign-in from
// them (Error 403: disallowed_useragent), so the user is asked to open the
// page in their browser instead.
const EMBEDDED_MARKERS = [
  'FBAN', 'FBAV',          // Facebook
  'Instagram',             // Instagram
  'BytedanceWebview',      // TikTok
  'musical_ly',            // TikTok (older)
  'Snapchat',              // Snapchat
  'Twitter',               // Twitter/X
  'Line/',                 // Line
  'MicroMessenger',        // WeChat
  'LinkedIn',              // LinkedIn
];

/** Is this user agent an embedded web view (an in-app browser)? */
export function isEmbeddedWebView(userAgent: string): boolean {
  if (EMBEDDED_MARKERS.some(marker => userAgent.includes(marker))) return true;
  // Android WebView sets "wv".
  if (/; wv\)/.test(userAgent)) return true;
  // iOS WKWebView: AppleWebKit without Safari.
  return /iPhone|iPad|iPod/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Safari/.test(userAgent);
}
