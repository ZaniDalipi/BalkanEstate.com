// The room styler falls back to the next image model when one is retired, and
// says why it failed instead of a bare 500. No real API call is made.
process.env.SKIP_TEST_DB = 'true';
process.env.GOOGLE_AI_API_KEY = 'test-key';

import sharp from 'sharp';

const mockGenerateContent = jest.fn();
jest.mock('@google/genai', () => ({
  ...jest.requireActual('@google/genai'),
  GoogleGenAI: jest.fn().mockImplementation(() => ({ models: { generateContent: mockGenerateContent } })),
}));

import { restyleRoomImage, RestyleError, restyleFailureReason } from '../modules/ai/infrastructure/geminiService';

const gone = () => Object.assign(new Error('models/x is not found for API version v1beta'), { status: 404 });

describe('restyleRoomImage model fallback', () => {
  let source: string;
  let output: string;
  beforeAll(async () => {
    source = (await sharp({ create: { width: 40, height: 30, channels: 3, background: '#fff' } }).jpeg().toBuffer()).toString('base64');
    output = (await sharp({ create: { width: 40, height: 30, channels: 3, background: '#ccc' } }).png().toBuffer()).toString('base64');
  });
  beforeEach(() => mockGenerateContent.mockReset());

  it('tries the next model when the first one is retired', async () => {
    mockGenerateContent
      .mockRejectedValueOnce(gone())
      .mockResolvedValueOnce({ candidates: [{ content: { parts: [{ inlineData: { data: output } }] } }] });

    const result = await restyleRoomImage(source, 'image/jpeg', 'scandinavian', 'Scandinavian', 'light woods');

    expect(result.mimeType).toBe('image/png');
    const models = mockGenerateContent.mock.calls.map((c) => c[0].model);
    expect(models).toHaveLength(2);
    expect(models[0]).not.toBe(models[1]);
  });

  it('throws an "unavailable" RestyleError when every model is gone', async () => {
    mockGenerateContent.mockRejectedValue(gone());
    await expect(
      restyleRoomImage(source, 'image/jpeg', 'scandinavian', 'Scandinavian', 'light woods')
    ).rejects.toMatchObject({ kind: 'unavailable', reason: 'model_gone' });
  });

  it('throws a "no_image" RestyleError when the model answers with text only', async () => {
    mockGenerateContent.mockResolvedValue({ candidates: [{ content: { parts: [{ text: 'I cannot do that' }] } }] });
    const err = await restyleRoomImage(source, 'image/jpeg', 'no-furniture', 'No Furniture', '').catch((e) => e);
    expect(err).toBeInstanceOf(RestyleError);
    expect(err.kind).toBe('no_image');
    expect(err.message).toMatch(/Exterior tab/);
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it('names the cause of an unavailable service', () => {
    expect(restyleFailureReason(Object.assign(new Error('RESOURCE_EXHAUSTED: quota exceeded, limit: 0'), { status: 429 }))).toBe('quota');
    expect(restyleFailureReason(Object.assign(new Error('API key not valid'), { status: 400 }))).toBe('auth');
    expect(restyleFailureReason(gone())).toBe('model_gone');
    expect(restyleFailureReason(Object.assign(new Error('The model is overloaded'), { status: 503 }))).toBe('overloaded');
    expect(restyleFailureReason(new Error('something else'))).toBeUndefined();
  });
});
