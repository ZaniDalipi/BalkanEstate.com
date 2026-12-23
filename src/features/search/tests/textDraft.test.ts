import { describe, expect, it } from 'vitest';
import { initialFilters } from '@/src/shared/types/property.types';
import { changedFilters, historyMode } from '../domain/searchHistory';
import { boxText, settleDraft } from '../domain/textDraft';

describe('text in the search box', () => {
    const typed = { text: 'Bud', before: 'Bar', after: 'Bud' };

    it('shows what is typed before and after it is searched for', () => {
        expect(boxText(typed, 'Bar')).toBe('Bud');
        expect(boxText(typed, 'Bud')).toBe('Bud');
        expect(boxText(null, 'Bar')).toBe('Bar');
    });

    it('gives way to a search from elsewhere', () => {
        expect(boxText(typed, 'Ulcinj')).toBe('Ulcinj');
        expect(settleDraft(typed, 'Ulcinj')).toBeNull();
    });

    it('does not come back when Back returns to the text before it', () => {
        const settled = settleDraft(typed, 'Bud');
        expect(boxText(settled, 'Bar')).toBe('Bar');
        expect(settleDraft(settled, 'Bar')).toBeNull();
    });

    it('keeps a name that is only shown while the search stays the same', () => {
        const shown = { text: 'Tirana, Albania', before: '', after: '' };
        expect(settleDraft(shown, '')).toBe(shown);
        expect(settleDraft(shown, 'Durres')).toBeNull();
    });
});

describe('steps Back can undo', () => {
    it('names what changed, and nothing for the same search', () => {
        expect(changedFilters(initialFilters, { ...initialFilters, beds: 3, query: 'Bar' })).toBe('query,beds');
        expect(changedFilters(initialFilters, { ...initialFilters, query: '  ' })).toBe('');
    });

    it('is one step per choice, however many nudges it takes', () => {
        expect(historyMode(null, { keys: 'beds', at: 0 })).toBe('push');
        expect(historyMode({ keys: 'minPrice', at: 0 }, { keys: 'minPrice', at: 500 })).toBe('replace');
        expect(historyMode({ keys: 'minPrice', at: 0 }, { keys: 'minPrice', at: 5000 })).toBe('push');
        expect(historyMode({ keys: 'beds', at: 0 }, { keys: 'baths', at: 100 })).toBe('push');
    });
});
