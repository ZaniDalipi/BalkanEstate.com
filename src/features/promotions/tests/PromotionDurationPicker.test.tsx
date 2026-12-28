import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.unmock('react-i18next');
import i18n from '@/src/i18n';
import PromotionDurationPicker from '../components/PromotionDurationPicker';
import type { ExtensionTierStyle, PromotionDuration } from '../components/usePromotionSelector';

const style = { border: '', selectedBorder: '', selectedBg: '', text: '' } as unknown as ExtensionTierStyle;

const show = (possibleDays: number, onDurationChange: (days: PromotionDuration) => void = () => undefined) => render(
  <PromotionDurationPicker selectedDuration={7} onDurationChange={onDurationChange} pricing={[]} tierToUse="featured" isExtension possibleDays={possibleDays} extStyle={style} />,
);

const choices = () => screen.getAllByRole('button').map((button) => [button.textContent?.match(/^\d+/)?.[0], !(button as HTMLButtonElement).disabled]);

describe('choosing how long a promotion runs', () => {
  beforeAll(async () => { await i18n.changeLanguage('en'); });

  it('offers 7, 15 and 30 days and nothing longer', () => {
    const chosen = vi.fn();
    show(30, chosen);
    expect(choices()).toEqual([['7', true], ['15', true], ['30', true]]);
    expect(screen.queryByText(/at most 30 days/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^30/ }));
    expect(chosen).toHaveBeenCalledWith(30);
  });

  it('says how many days can still be added and closes the longer choices', () => {
    show(10);
    expect(choices()).toEqual([['7', true], ['15', false], ['30', false]]);
    expect(screen.getByText(/at most 30 days.*still add: 10/)).toBeInTheDocument();
  });

  it('closes every choice when the promotion already runs as long as it may', () => {
    show(0);
    expect(choices().every(([, open]) => !open)).toBe(true);
  });
});
