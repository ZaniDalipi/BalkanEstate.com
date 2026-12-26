export interface Device {
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
}

type Rule = readonly [RegExp, string];
// The first that fits counts: Edge also says "Chrome", Chrome also says "Safari", Android also says "Linux"
const BROWSERS: readonly Rule[] = [[/Edg/, 'Edge'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
const SYSTEMS: readonly Rule[] = [[/Android/, 'Android'], [/iPhone|iPad|iPod/, 'iOS'], [/Windows/, 'Windows'], [/Mac/, 'MacOS'], [/Linux/, 'Linux']];
const firstOf = (rules: readonly Rule[], text: string): string => rules.find(([sign]) => sign.test(text))?.[1] ?? 'Unknown';

/** The kind of device behind a browser's own description of itself. */
export const deviceOf = (userAgent = ''): Device => {
  const isTablet = /iPad|Tablet/.test(userAgent) || (/Android/.test(userAgent) && !/Mobile/.test(userAgent));
  const isPhone = /Mobile|iPhone/.test(userAgent);
  return { deviceType: isTablet ? 'tablet' : isPhone ? 'mobile' : 'desktop', browser: firstOf(BROWSERS, userAgent), os: firstOf(SYSTEMS, userAgent) };
};
