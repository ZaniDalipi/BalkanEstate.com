process.env.SKIP_TEST_DB = 'true';

import { cleanName, readProfile, readSignup } from '../../modules/identity/domain/accountFields';
import { replaceVariables } from '../../utils/emailTemplateRenderer';
import { MAX_PASSWORD_BYTES, validatePassword } from '../../utils/passwordValidator';


describe('new passwords', () => {
  const START = 'Zx9!';
  it('may use every byte the hash reads, and not one more', () => {
    expect(validatePassword(START + 'm'.repeat(MAX_PASSWORD_BYTES - 4)).isValid).toBe(true);
    expect(validatePassword(START + 'm'.repeat(MAX_PASSWORD_BYTES - 3)).errors).toEqual([expect.stringContaining('too long')]);
  });

  it('counts Greek and Cyrillic letters as two', () => {
    expect(validatePassword(START + 'mж'.repeat(20) + 'ж'.repeat(4)).isValid).toBe(true);
    expect(validatePassword(START + 'm' + 'ж'.repeat(34)).isValid).toBe(false);
  });
});

describe('text of a person in a mail', () => {
  const values = { name: '{{link}}', link: 'https://example.test/secret', note: 'costs $& and {{ name }}', empty: '' };
  it('is never filled in itself, whatever the order', () => {
    expect(replaceVariables('Hi {{name}}: {{link}} {{ note }}[{{empty}}]', values)).toBe('Hi {{link}}: https://example.test/secret costs $& and {{ name }}[]');
    expect(replaceVariables('{{link}} {{name}}', { link: values.link, name: values.name })).toBe('https://example.test/secret {{link}}');
  });

  it('leaves unknown placeholders for the admin to see', () => {
    expect(replaceVariables('{{unknown}} {{constructor}} &#123;&#123;name&#125;&#125;', { name: 'Ana' })).toBe('{{unknown}} {{constructor}} Ana');
  });
});

describe('names', () => {
  it('keep the letters of all our languages', () => {
    for (const name of ['Ylli Çela Gjergjëz', 'Đorđe Žižić-Šćepanović', 'Ѓорѓи Ќосев', 'Љиљана Његош', 'Щерьо Йовков', 'Γιώργος Παπαδόπουλος', 'Ștefan Țîrlea', "Anna O'Neill 2"]) expect(cleanName(name)).toBe(name);
  });

  it('lose what nobody can see, and text that turns around', () => {
    expect(cleanName('Ad\u200Bmin\u00AD\uFEFF')).toBe('Admin');
    expect(cleanName('Ana\u202Egnp.exe\u2066')).toBe('Anagnp.exe');
    expect(cleanName('Ana\r\nBcc: x')).toBe('Ana Bcc: x');
    expect(cleanName('Zoe\u0308')).toBe('Zoë');
  });

  it('are cleaned when somebody registers or edits the profile', () => {
    const signup = { email: 'a@example.test', phone: '+38344123456' };
    expect(readSignup({ ...signup, name: ' Ana\u200B ' })).toMatchObject({ name: 'Ana' });
    expect(readProfile({ name: 'Ana\u202E' })).toMatchObject({ name: 'Ana' });
    expect(() => readSignup({ ...signup, name: '\u200B\u3164' })).toThrow();
  });
});
