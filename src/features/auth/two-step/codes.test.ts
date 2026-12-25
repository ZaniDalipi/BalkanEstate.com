import { describe, expect, it } from 'vitest';
import { groupedKey, isCompleteCode, tidyCode } from './codes';
import { isSecondStepNeeded, readSecondStep, stopForSecondStep, useSecondStepStore } from './pendingSecondStep';

describe('codes as they are typed', () => {
  it('keeps the digits of an app code', () => {
    expect(tidyCode('app', ' 123 456 7')).toBe('123456');
    expect(isCompleteCode('app', '12345')).toBe(false);
    expect(isCompleteCode('app', '012345')).toBe(true);
  });

  it('writes a recovery code the way it was shown', () => {
    expect(['k7qm', 'k7qm2', 'K7QM-2XHD-9TRW', 'k7qm 2xhd 9trw extra'].map((typed) => tidyCode('recovery', typed)))
      .toEqual(['K7QM', 'K7QM-2', 'K7QM-2XHD-9TRW', 'K7QM-2XHD-9TRW']);
    expect(isCompleteCode('recovery', 'K7QM-2XHD-9TRW')).toBe(true);
    expect(isCompleteCode('recovery', 'K7QM-2XHD')).toBe(false);
  });

  it('groups the key for typing', () => expect(groupedKey('ABCDEFGHIJ')).toBe('ABCD EFGH IJ'));
});

describe('the answer to the first step', () => {
  it('is only taken when it is complete', () => {
    expect(readSecondStep({ mode: 'code', ticket: 't' })).toEqual({ mode: 'code', ticket: 't' });
    for (const wrong of [null, 'x', {}, { mode: 'other', ticket: 't' }, { mode: 'setup', ticket: '' }, { mode: 'setup', ticket: null }]) expect(readSecondStep(wrong)).toBeNull();
  });

  it('opens the dialog and stops the sign-in', () => {
    expect(() => stopForSecondStep({})).not.toThrow();
    let thrown: unknown;
    try { stopForSecondStep({ secondStep: { mode: 'setup', ticket: 'abc' } }); } catch (error) { thrown = error; }
    expect(isSecondStepNeeded(thrown)).toBe(true);
    expect(useSecondStepStore.getState().pending).toEqual({ mode: 'setup', ticket: 'abc' });
    useSecondStepStore.getState().close();
  });
});
