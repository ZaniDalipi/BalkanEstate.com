import { describe, expect, it, vi } from 'vitest';
import { externalHref, openExternal, safeHttpUrl } from '@/src/shared/utils/externalUrl';
import { csvRow } from '@/src/shared/utils/csv';
import { sanitizeArticleHtml, sanitizeAttribute } from '@/src/shared/utils/sanitize';
import { parcelFacts, parcelPopup } from '@/src/features/map/presentation/components/cadastre/parcelPopup';

describe('links to other sites', () => {
  it('get their https:// when it was left out', () => {
    expect(externalHref('agency.example')).toBe('https://agency.example/');
    expect(externalHref(' https://agency.example/a?b=1 ')).toBe('https://agency.example/a?b=1');
    expect(externalHref('agency.example:8080')).toBe('https://agency.example:8080/');
    expect(externalHref('//agency.example')).toBe('https://agency.example/');
  });

  it('never run something', () => {
    for (const bad of ['javascript:alert(1)', 'JaVaScript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x', '', undefined, null]) {
      expect(externalHref(bad) ?? '').not.toMatch(/^(javascript|data):/i);
    }
    expect(externalHref('javascript:alert(1)')).toBeUndefined();
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
  });

  it('open in a tab that cannot reach back', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    openExternal('javascript:alert(1)');
    expect(open).not.toHaveBeenCalled();
    openExternal('https://tour.example');
    expect(open).toHaveBeenCalledWith('https://tour.example/', '_blank', 'noopener,noreferrer');
    open.mockRestore();
  });
});

describe('an article', () => {
  it('keeps its layout and letters', () => {
    const html = '<h2 class="t">Çmimet në Prishtinë</h2><p style="color: red">Цени <a href="https://a.example" target="_blank">тук</a></p><table><tbody><tr><td>1</td></tr></tbody></table>';
    expect(sanitizeArticleHtml(html)).toBe(html);
  });

  it('loses scripts, handlers and frames, for readers and in the editor', () => {
    const clean = sanitizeArticleHtml('<p onclick="x()">a</p><script>x()</script><img src="x" onerror="x()"><iframe src="https://a.example"></iframe><a href="javascript:x()">b</a>');
    expect(clean).not.toMatch(/script|onclick|onerror|iframe/i);
  });
});

describe('the bubble over a cadastre parcel', () => {
  it('shows the facts of the parcel', () => {
    expect(parcelFacts({ nationalCadastralReference: 'K-12', areaValue: 450, municipality: 'Prizren' })).toEqual([['ID', 'K-12'], ['Area', '450 m²'], ['Municipality', 'Prizren']]);
    expect(parcelFacts({})).toEqual([['ID', 'N/A']]);
  });

  it('shows what the other server sent as text, and still selects the parcel', () => {
    const props = { id: '<img src=x onerror=alert(1)>', label: '"><script>1</script>' };
    const popup = parcelPopup(props);
    expect(popup.querySelector('img, script')).toBeNull();
    expect(popup.textContent).toContain('<img src=x');
    const selected = vi.fn();
    window.addEventListener('parcel-details', (event) => selected((event as CustomEvent).detail), { once: true });
    popup.querySelector('button')?.click();
    expect(selected).toHaveBeenCalledWith(props);
  });
});

it('an address in a map bubble is text', () => {
  expect(sanitizeAttribute('<img src=x onerror=1> "Rruga" 5')).not.toMatch(/[<>"]/);
});

it('an exported cell never becomes a formula', () => {
  expect(csvRow(['=HYPERLINK("x")', 'Shtëpi, "A"', -4])).toBe('"\'=HYPERLINK(""x"")","Shtëpi, ""A""",-4');
});
