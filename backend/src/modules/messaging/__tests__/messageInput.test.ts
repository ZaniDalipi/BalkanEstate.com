process.env.SKIP_TEST_DB = 'true';

import { MAX_MESSAGE_LENGTH, ownPhotoKey, readMessage } from '../domain/messageInput';

const ID = '64b000000000000000000001';

describe('a message', () => {
  it('keeps its text as written, scripts and accents included, for the page to show as text', () => {
    expect(readMessage({ text: ' Përshëndetje <b>Ђорђе</b> ' }).content).toEqual({ text: ' Përshëndetje <b>Ђорђе</b> ' });
  });

  it('takes an encrypted message with its keys', () => {
    const encrypted = { encryptedMessage: 'abc', encryptedKeys: { [ID]: 'key' }, iv: 'iv' };
    expect(readMessage(encrypted).content).toEqual(encrypted);
  });

  it.each([
    [{}], [{ text: '' }], [{ text: { $ne: '' } }], [{ text: 'x'.repeat(MAX_MESSAGE_LENGTH + 1) }],
    [{ encryptedMessage: 'abc', encryptedKeys: { 'a.b': 'key' }, iv: 'iv' }], [{ encryptedMessage: 'abc', encryptedKeys: 'key', iv: 'iv' }], [null],
  ])('refuses %j', (body) => expect(() => readMessage(body)).toThrow());

  it('never takes a storage key from the sender', () => {
    expect(readMessage({ text: 'hi', imagePublicId: 'users/other/avatar' })).not.toHaveProperty('imagePublicId');
  });

  it('knows a photo of its own conversation', () => {
    expect(ownPhotoKey(`https://media.example/messages/${ID}/photo-1/w960.webp?x=1`, ID)).toBe(`messages/${ID}/photo-1`);
    expect(ownPhotoKey('https://media.example/messages/64b000000000000000000002/photo-1/w960.webp', ID)).toBeNull();
    expect(ownPhotoKey('https://evil.example/pixel.gif', ID)).toBeNull();
    expect(ownPhotoKey('javascript:alert(1)', ID)).toBeNull();
  });
});
