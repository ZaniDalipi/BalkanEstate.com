import { makeEmailReadable, contrastWithWhite } from '../utils/emailReadability';
import { companyNameHtml, restoreRaisedLetters } from '../utils/companyNameHtml';
import { renderEmailConfig } from '../utils/emailTemplateRenderer';
import { defaultEmailConfigs } from '../seeds/emailConfigSeed';
import type { IEmailConfig } from '../models/EmailConfig';

const THEMED = '<html><head><style>@media (prefers-color-scheme: dark) { .ec-card p { color:#fff !important; } }</style></head><body>';
const RAISED = 'BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>';
const template = (key: string): IEmailConfig => defaultEmailConfigs.find((one) => one.key === key) as unknown as IEmailConfig;
const count = (html: string, part: string): number => html.split(part).length - 1;

describe('Emails in dark mode', () => {
  it('turns the security notice of the password email dark together with its text', () => {
    const { html } = renderEmailConfig(template('password-reset'), { userName: 'Ana', resetUrl: 'https://example.test' });
    expect(html).toMatch(/<div class="ec-pale-box" style="background: #fef2f2;/);
    expect(html).toContain('.ec-pale-box.ec-pale-box { background: #374151 !important; color: #ffffff !important; }');
  });

  it('marks every pale box of every built-in template', () => {
    for (const config of defaultEmailConfigs as unknown as IEmailConfig[]) {
      const { html } = renderEmailConfig(config, {});
      const pale = [...html.matchAll(/<(?!a\b)\w+\b[^<>]*style="[^"]*background(?:-color)?:\s*(#[0-9a-f]{6})[^"]*"[^<>]*>/gi)]
        .filter(([tag, colour]) => contrastWithWhite(colour) < 1.7 && !/ec-(body|card|header|footer|pale)/.test(tag))
        .map(([tag]) => `${config.key}: ${tag}`);
      expect(pale).toEqual([]);
    }
  });

  it('marks dark boxes, and leaves buttons, headers and middle tones to their own design', () => {
    const html = makeEmailReadable(`${THEMED}
      <div id="deep" style="background: #0f172a;" class="ec-text">a</div>
      <div id="amber" style="background: #f59e0b;">b</div>
      <a id="button" style="background: #0252CD;" class="ec-cta">c</a>
      <div id="head" style="background: #dc2626;" class="ec-header">d</div></body></html>`);
    expect(html).toMatch(/id="deep"[^>]*class="ec-deep-box ec-text"/);
    expect(count(html, 'class="ec-deep-box')).toBe(1);
    expect(html).not.toContain('class="ec-pale-box');
  });

  it('can run twice, and then marks only what was added in between', () => {
    const once = makeEmailReadable(`${THEMED}<div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);">a</div></body></html>`);
    expect(makeEmailReadable(once)).toBe(once);
    const added = makeEmailReadable(once.replace('</body>', '<div style="background:#f0fdf4;">b</div></body>'));
    expect(count(added, 'class="ec-pale-box"')).toBe(2);
    expect(count(added, '<style>')).toBe(2);
  });

  it('puts a plain colour under gradients, which some mail programs drop', () => {
    const { html } = renderEmailConfig(template('password-reset'), {});
    expect(html).toContain('background-color:#dc2626;background:linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)');
    expect(html).toMatch(/\.ec-header \{ background-color:#\w{6} !important;background: linear-gradient/);
  });

  it('leaves an email without a dark theme unmarked', () => {
    const plain = '<html><head></head><body><div style="background:#fff">a</div></body></html>';
    expect(makeEmailReadable(plain)).toBe(plain);
  });
});

describe('The company name in emails', () => {
  it('shows the raised letters, also when saving had turned the tag into text', () => {
    expect(companyNameHtml('BalkanEstate<sup>AI</sup>')).toBe(RAISED);
    expect(companyNameHtml('BalkanEstate&lt;sup&gt;AI&lt;/sup&gt;')).toBe(RAISED);
    expect(restoreRaisedLetters('BalkanEstate&lt;sup&gt;AI&lt;/sup&gt;')).toBe('BalkanEstate<sup>AI</sup>');
  });

  it('lets no other markup through', () => {
    expect(companyNameHtml('<b>A</b><sup onclick="x">')).toBe('&lt;b&gt;A&lt;/b&gt;&lt;sup onclick=&quot;x&quot;&gt;');
    expect(restoreRaisedLetters('&lt;script&gt;')).toBe('&lt;script&gt;');
  });
});
