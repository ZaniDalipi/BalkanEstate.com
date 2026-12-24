import { isModelGone } from '../infrastructure/ai/geminiModels';

describe('isModelGone', () => {
  it('recognises a retired model but not a quota error', () => {
    expect(isModelGone(Object.assign(new Error('models/gemini-2.5-flash-image is no longer available'), { status: 404 }))).toBe(true);
    expect(isModelGone(Object.assign(new Error('quota'), { status: 429 }))).toBe(false);
  });
});
