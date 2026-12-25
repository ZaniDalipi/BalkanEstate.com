/**
 * Characterization of the Google map's measuring panel and save dialog before
 * their split: the markup in each state and what every button calls.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: string) => `${fallback ?? key}` }),
}));
vi.mock('@/src/shared/illustrations', () => ({ SoftIcon: ({ name }: { name: string }) => <i data-icon={name} /> }));

import GoogleMapMeasurement, { type GoogleMapMeasurementProps } from '../presentation/components/GoogleMapMeasurement';

const pt = (lat: number, lng: number) => ({ lat, lng });
const area = { id: 'm1', mode: 'area' as const, points: [pt(1, 1), pt(1, 2), pt(2, 2)], distance: 0, area: 12_345, perimeter: 456, createdAt: 0 };
const line = { ...area, id: 'm2', mode: 'distance' as const, points: [pt(1, 1), pt(1, 2)], distance: 1_234, area: 0, perimeter: 0 };

const makeProps = (over: Partial<GoogleMapMeasurementProps> = {}): GoogleMapMeasurementProps => ({
  showMeasurement: true,
  setShowMeasurement: vi.fn(),
  measurementMode: 'area',
  setMeasurementMode: vi.fn(),
  measurementPoints: [],
  setMeasurementPoints: vi.fn(),
  measurementDistance: 0,
  measurementArea: 0,
  measurementPerimeter: 0,
  handleOpenSaveModal: vi.fn(),
  handleQuickSave: vi.fn(),
  handleSaveMeasurementToBackend: vi.fn(),
  isAuthenticated: true,
  showSaveModal: false,
  setShowSaveModal: vi.fn(),
  pendingMeasurement: null,
  setPendingMeasurement: vi.fn(),
  savingMeasurement: false,
  measurementName: '',
  setMeasurementName: vi.fn(),
  measurementAddress: '',
  setMeasurementAddress: vi.fn(),
  measurementNotes: '',
  setMeasurementNotes: vi.fn(),
  measurementSaveError: null,
  setMeasurementSaveError: vi.fn(),
  measurementCount: 1,
  measurementMaxAllowed: 3,
  measurementIsPro: false,
  isAtMeasurementLimit: false,
  ...over,
} as GoogleMapMeasurementProps);

const button = (name: RegExp | string) => screen.getByRole('button', { name });

describe('GoogleMapMeasurement panel', () => {
  it('renders nothing while closed', () => {
    const { container } = render(<GoogleMapMeasurement {...makeProps({ showMeasurement: false })} />);
    expect(container.innerHTML).toBe('');
  });

  it('starts empty in area mode', () => {
    const { container } = render(<GoogleMapMeasurement {...makeProps()} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(button(/Undo/)).toBeDisabled();
    expect(button(/Save/)).toBeDisabled();
    expect(button(/New/)).toBeDisabled();
  });

  it('shows area and perimeter from three points', () => {
    const props = makeProps({ measurementPoints: area.points, measurementArea: 12_345, measurementPerimeter: 456 });
    const { container } = render(<GoogleMapMeasurement {...props} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(button(/Save/));
    expect(props.handleOpenSaveModal).toHaveBeenCalledTimes(1);
  });

  it('shows the distance for a line and lets a visitor keep it', () => {
    const props = makeProps({ measurementMode: 'distance', measurementPoints: line.points, measurementDistance: 1_234, isAuthenticated: false });
    const { container } = render(<GoogleMapMeasurement {...props} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(button(/Keep/));
    expect(props.handleQuickSave).toHaveBeenCalledTimes(1);
  });

  it('says "1 point" and keeps Save off below three area points', () => {
    render(<GoogleMapMeasurement {...makeProps({ measurementPoints: [pt(1, 1)] })} />);
    expect(screen.getByText('1 point placed')).toBeInTheDocument();
    expect(button(/Save/)).toBeDisabled();
  });

  it('switches mode, undoes, starts over and closes', () => {
    const props = makeProps({ measurementPoints: area.points });
    render(<GoogleMapMeasurement {...props} />);
    fireEvent.click(button(/Distance/));
    expect(props.setMeasurementMode).toHaveBeenCalledWith('distance');
    fireEvent.click(button(/Area/));
    expect(props.setMeasurementMode).toHaveBeenLastCalledWith('area');
    expect(vi.mocked(props.setMeasurementPoints).mock.calls.slice(0, 2)).toEqual([[[]], [[]]]);

    fireEvent.click(button(/Undo/));
    const undo = vi.mocked(props.setMeasurementPoints).mock.calls[2][0] as (p: unknown[]) => unknown[];
    expect(undo([1, 2, 3])).toEqual([1, 2]);
    fireEvent.click(button(/New/));
    expect(props.setMeasurementPoints).toHaveBeenLastCalledWith([]);
    fireEvent.click(button('Close'));
    expect(props.setShowMeasurement).toHaveBeenCalledWith(false);
  });
});

describe('GoogleMapMeasurement save dialog', () => {
  const dialogProps = (over: Partial<GoogleMapMeasurementProps> = {}) =>
    makeProps({ showMeasurement: false, showSaveModal: true, pendingMeasurement: area, ...over });

  it('needs a pending measurement', () => {
    render(<GoogleMapMeasurement {...makeProps({ showMeasurement: false, showSaveModal: true })} />);
    expect(document.body.querySelector('.fixed')).toBeNull();
  });

  it('renders into the page body for an area, near the free limit', () => {
    const { container } = render(<GoogleMapMeasurement {...dialogProps({ measurementCount: 2, measurementName: 'Garden' })} />);
    expect(container.innerHTML).toBe('');
    expect(document.body.lastElementChild?.outerHTML).toMatchSnapshot();
  });

  it('renders a line for a visitor, with an error', () => {
    render(<GoogleMapMeasurement {...dialogProps({ pendingMeasurement: line, isAuthenticated: false, measurementSaveError: 'Network down', measurementName: 'Fence' })} />);
    expect(document.body.lastElementChild?.outerHTML).toMatchSnapshot();
  });

  it('shows the limit and blocks saving at it', () => {
    render(<GoogleMapMeasurement {...dialogProps({ measurementCount: 3, isAtMeasurementLimit: true, measurementName: 'Lot' })} />);
    const save = button(/Limit Reached/);
    expect(save).toBeDisabled();
    expect(screen.getByText(/reached the free limit/)).toBeInTheDocument();
  });

  it('hides the limit warning for Pro and shows the saving state', () => {
    render(<GoogleMapMeasurement {...dialogProps({ measurementIsPro: true, measurementCount: 9, measurementMaxAllowed: 10, savingMeasurement: true, measurementName: 'Lot' })} />);
    expect(screen.queryByText(/slot remaining/)).toBeNull();
    expect(button(/Saving/)).toBeDisabled();
  });

  it('wires the fields and buttons', () => {
    const props = dialogProps({ measurementName: '  ' });
    render(<GoogleMapMeasurement {...props} />);
    const dialog = document.body.lastElementChild as HTMLElement;
    expect(within(dialog).getByRole('button', { name: /Save to Profile/ })).toBeDisabled();

    fireEvent.change(within(dialog).getByPlaceholderText('e.g., Garden plot, Building lot...'), { target: { value: 'Plot A' } });
    fireEvent.change(within(dialog).getByPlaceholderText('e.g., Near Lake Ohrid, Albania...'), { target: { value: 'Ohrid' } });
    fireEvent.change(within(dialog).getByPlaceholderText('Any additional details...'), { target: { value: 'South side' } });
    expect(props.setMeasurementName).toHaveBeenCalledWith('Plot A');
    expect(props.setMeasurementAddress).toHaveBeenCalledWith('Ohrid');
    expect(props.setMeasurementNotes).toHaveBeenCalledWith('South side');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(props.setShowSaveModal).toHaveBeenCalledWith(false);
    expect(props.setPendingMeasurement).toHaveBeenCalledWith(null);
    expect(props.setMeasurementSaveError).toHaveBeenCalledWith(null);

    const header = dialog.querySelector('.bg-primary button') as HTMLButtonElement;
    fireEvent.click(header);
    expect(props.setShowSaveModal).toHaveBeenCalledTimes(2);
    expect(props.setPendingMeasurement).toHaveBeenCalledTimes(2);
    expect(props.setMeasurementSaveError).toHaveBeenCalledTimes(1);
  });

  it('saves with a name', () => {
    const props = dialogProps({ measurementName: 'Plot A' });
    render(<GoogleMapMeasurement {...props} />);
    fireEvent.click(button(/Save to Profile/));
    expect(props.handleSaveMeasurementToBackend).toHaveBeenCalledTimes(1);
  });
});
