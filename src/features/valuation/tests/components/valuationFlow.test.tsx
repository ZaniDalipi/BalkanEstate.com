import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// The map picker needs Leaflet; the flow only needs to know it is offered.
vi.mock('@/src/features/seller', () => ({ MapLocationPicker: () => <div data-testid="map-picker" /> }));
// Neighbourhoods come from the Explore cities data.
vi.mock('@/src/features/cities', () => ({
  useSuburbData: (city?: string) => ({
    isLoading: false, isError: false,
    data: city ? { suburbs: [{ name: 'Karpoš', center: { lat: 42.0, lng: 21.39 } }, { name: 'Centar', center: { lat: 41.996, lng: 21.433 } }] } : undefined,
  }),
}));

import { ValuationWizard } from '../../presentation/components/wizard/ValuationWizard';
import { NoEstimateCard } from '../../presentation/components/result/NoEstimateCard';
import { ConsentFields } from '../../presentation/components/agents/ConsentFields';
import { emptyConsultation } from '../../domain/consultationForm';
import type { ValuationV2 } from '../../domain/valuationV2Types';

// i18n is mocked in tests: t() returns the key.
describe('valuation wizard', () => {
  it('walks location → type → details → intent and sends unknown answers as null', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ValuationWizard markets={['MK']} submitting={false} submitError={null} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'v2.wizard.next' }));
    expect(screen.getByRole('alert')).toHaveTextContent('v2.errors.city');

    await user.selectOptions(screen.getByLabelText('v2.location.city'), 'Skopje');
    expect(screen.getByTestId('map-picker')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('v2.location.neighbourhood'), 'Centar');
    await user.click(screen.getByRole('button', { name: 'v2.wizard.next' }));

    await user.click(await screen.findByRole('button', { name: 'v2.types.apartment' }));
    await user.click(screen.getByRole('button', { name: 'v2.wizard.next' }));

    const area = await screen.findByLabelText('v2.fields.areaSqm');
    await user.click(screen.getByRole('button', { name: 'v2.wizard.next' }));
    expect(screen.getByRole('alert')).toHaveTextContent('v2.errors.area');
    await user.type(area, '68');
    await user.click(screen.getByRole('button', { name: 'v2.wizard.next' }));

    await screen.findByText('v2.intent.noEffect');
    await user.click(screen.getByRole('button', { name: 'v2.wizard.submit' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const draft = onSubmit.mock.calls[0][0];
    expect(draft).toMatchObject({ countryCode: 'MK', city: 'Skopje', propertyType: 'apartment', areaSqm: '68', hasParking: null });
    expect(draft).toMatchObject({ neighbourhood: 'Centar', lat: 41.996, lng: 21.433, precision: 'neighbourhood', pinned: false });
  });
});

describe('no estimate', () => {
  it('shows the insufficient-data message and no figure', () => {
    const v = { id: 'x', status: 'INSUFFICIENT_DATA', estimate: null } as unknown as ValuationV2;
    render(<NoEstimateCard valuation={v} />);
    expect(screen.getByText('v2.none.insufficient')).toBeInTheDocument();
    expect(screen.queryByText(/€/)).toBeNull();
  });
});

describe('consultation consent', () => {
  it('starts with every box unticked', () => {
    render(<ConsentFields draft={emptyConsultation('en')} update={() => undefined} />);
    const boxes = within(screen.getByRole('group')).getAllByRole('checkbox');
    expect(boxes).toHaveLength(4);
    boxes.forEach((b) => expect(b).not.toBeChecked());
  });
});
