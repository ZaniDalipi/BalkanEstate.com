import { withModelFallback, isModelGone, GEMINI_TEXT_MODELS } from '../infrastructure/ai/geminiModels';

const gone = Object.assign(new Error('models/gemini-2.5-flash is no longer available'), { status: 404 });

describe('withModelFallback', () => {
  it('moves on to the next model when one is retired', async () => {
    const tried: string[] = [];
    const result = await withModelFallback(['old', 'new'], async (model) => {
      tried.push(model);
      if (model === 'old') throw gone;
      return `ok:${model}`;
    });
    expect(result).toBe('ok:new');
    expect(tried).toEqual(['old', 'new']);
  });

  it('throws other errors at once without trying more models', async () => {
    const quota = Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
    const call = jest.fn().mockRejectedValue(quota);
    await expect(withModelFallback(['a', 'b'], call)).rejects.toBe(quota);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('throws the last error when every model is retired', async () => {
    await expect(withModelFallback(['a', 'b'], async () => { throw gone; })).rejects.toBe(gone);
  });
});

describe('isModelGone', () => {
  it('recognises a retired model but not a quota error', () => {
    expect(isModelGone(gone)).toBe(true);
    expect(isModelGone(Object.assign(new Error('quota'), { status: 429 }))).toBe(false);
  });
});

describe('GEMINI_TEXT_MODELS', () => {
  it('does not lead with the retired gemini-2.5-flash', () => {
    expect(GEMINI_TEXT_MODELS[0]).not.toBe('gemini-2.5-flash');
    expect(new Set(GEMINI_TEXT_MODELS).size).toBe(GEMINI_TEXT_MODELS.length);
  });
});
