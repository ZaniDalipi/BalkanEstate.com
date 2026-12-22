import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MoreMatchesNote from './MoreMatchesNote';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);

describe('MoreMatchesNote', () => {
  it('says how many there are and how to see them', () => {
    render(<MoreMatchesNote shown={500} total={7694} />);
    expect(screen.getByText(/500.*7,694/)).toBeInTheDocument();
  });

  it('says nothing when everything is listed', () => {
    const { container } = render(<MoreMatchesNote shown={12} total={12} />);
    expect(container).toBeEmptyDOMElement();
  });
});
