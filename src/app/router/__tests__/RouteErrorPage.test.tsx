import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

const captureError = vi.fn();
vi.mock('@/src/infrastructure/monitoring/sentry', () => ({ captureError: (...a: unknown[]) => captureError(...a), addBreadcrumb: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

import RouteErrorPage from '../RouteErrorPage';

function Boom(): React.ReactElement {
  throw new TypeError("Cannot read properties of undefined (reading 'getRootNode')");
}

describe('RouteErrorPage', () => {
  it('shows the app error screen and reports the error when a route throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const router = createMemoryRouter([{ path: '/', element: <Boom />, errorElement: <RouteErrorPage /> }]);
    render(<RouterProvider router={router} />);
    expect(screen.getByText('errorBoundary.appTitle')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'errorBoundary.refreshPage' })).toBeInTheDocument();
    expect(captureError).toHaveBeenCalledWith(expect.any(TypeError), { level: 'route' });
  });
});
