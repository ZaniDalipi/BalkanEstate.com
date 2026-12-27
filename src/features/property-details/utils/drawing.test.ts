import { describe, expect, it } from 'vitest';
import { readDrawing } from './drawing';

const stroke = { points: [{ x: 1, y: 2 }, { x: 3, y: 4 }], color: '#EF4444', width: 7 };

describe('readDrawing', () => {
  it('reads back a stored drawing', () => {
    expect(readDrawing(JSON.parse(JSON.stringify([stroke])))).toEqual([stroke]);
  });

  it('gives an empty drawing for anything else', () => {
    for (const odd of [undefined, null, 'x', {}, [null], [{ ...stroke, points: 'x' }], [{ ...stroke, points: [{ x: '1', y: 2 }] }], [{ ...stroke, width: null }]]) {
      expect(readDrawing(odd)).toEqual([]);
    }
  });
});
