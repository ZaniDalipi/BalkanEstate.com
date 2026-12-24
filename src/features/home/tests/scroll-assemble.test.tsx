import { describe, it, expect, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { ScrollAssemble, ScrollAssembleItem } from '../presentation/components/effects/scroll-assemble';

const row = () => render(
  <ScrollAssemble count={2}>
    <ScrollAssembleItem index={0}>One</ScrollAssembleItem>
    <ScrollAssembleItem index={1}>Two</ScrollAssembleItem>
  </ScrollAssemble>,
);

describe('ScrollAssemble', () => {
  afterEach(() => { document.documentElement.classList.remove('is-webkit'); });

  it('moves the tiles with the scroll on a desktop browser', () => {
    const { getByText } = row();
    expect(getByText('One').className).toContain('will-change-transform');
  });

  it('renders still tiles on Safari, with no layer or transform to redraw while scrolling', () => {
    document.documentElement.classList.add('is-webkit');
    const { getByText } = row();
    expect(getByText('One').className).not.toContain('will-change-transform');
    expect(getByText('One').style.transform).toBe('');
  });
});
