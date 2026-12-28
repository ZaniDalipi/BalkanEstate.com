import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, userEvent, waitFor, within } from '@/src/tests/test-utils';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import type { Scene } from '../../types';

vi.mock('react-i18next', async () => (await import('../../components/public/explorer/__tests__/i18nMock')).default);
vi.mock('../data/sceneLightsApi', () => ({ setMainLight: vi.fn(), putLightImage: vi.fn(), deleteLightImage: vi.fn() }));
const size = vi.hoisted(() => ({ current: { width: 1600, height: 900 } as { width: number; height: number } | null }));
vi.mock('../../components/scene/editor/imageFile', async (orig) => ({
  ...(await orig<typeof import('../../components/scene/editor/imageFile')>()),
  readImageDimensions: () => Promise.resolve(size.current),
}));

import * as api from '../data/sceneLightsApi';
import { SceneLightsPanel } from '../editor';

const SCENE = { id: 's1', imageUrl: 'https://x.test/day.jpg', imageWidth: 1600, imageHeight: 900, light: 'day', lightImages: [{ light: 'night', url: 'https://x.test/night.jpg', width: 1600, height: 900 }] } as unknown as Scene;
const open = async (scene = SCENE) => {
  render(
    <ConfirmationProvider>
      <SceneLightsPanel developmentId="d1" scene={scene} />
    </ConfirmationProvider>
  );
  await userEvent.click(screen.getByRole('button', { name: /Times of day/ }));
};
const file = new File(['x'], 'dusk.jpg', { type: 'image/jpeg' });

describe('SceneLightsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    size.current = { width: 1600, height: 900 };
  });

  it('uploads a picture for a time of day', async () => {
    vi.mocked(api.putLightImage).mockResolvedValue({ scene: SCENE });
    await open();
    await userEvent.upload(screen.getByLabelText(/Add picture.*Blue hour/), file);
    await waitFor(() => expect(api.putLightImage).toHaveBeenCalledWith('d1', 's1', 'dusk', file));
  });

  it('refuses a picture of another shape beside its tile, without sending it', async () => {
    size.current = { width: 1000, height: 1000 };
    await open();
    await userEvent.upload(screen.getByLabelText(/Add picture.*Blue hour/), file);
    expect(await screen.findByRole('alert')).toHaveTextContent('1600 × 900');
    expect(api.putLightImage).not.toHaveBeenCalled();
  });

  it('asks before removing', async () => {
    vi.mocked(api.deleteLightImage).mockResolvedValue({ scene: SCENE });
    await open();
    await userEvent.click(screen.getByRole('button', { name: /Remove picture.*Night/ }));
    expect(api.deleteLightImage).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Remove picture' }));
    await waitFor(() => expect(api.deleteLightImage).toHaveBeenCalledWith('d1', 's1', 'night'));
  });

  it('says when a picture no longer fits the view’s own, and keeps taken times out of the choice', async () => {
    await open({ ...SCENE, imageHeight: 1200 });
    expect(screen.getByText(/Not shown to visitors/)).toBeInTheDocument();
    expect(within(screen.getByRole('combobox')).getByRole('option', { name: 'Night' })).toBeDisabled();
  });
});
