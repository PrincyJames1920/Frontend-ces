import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../app/App';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';

describe('ProtectedRoute (US-002)', () => {
  it.each([
    '/entitlements',
    '/entitlements/new',
    '/entitlements/1234-RTP/edit',
    '/reports',
    '/unknown',
  ])('AC-018 (US-002): redirects unauthenticated visit to %s to /login', (route) => {
    renderWithProviders(<AppRoutes />, { initialEntries: [route] });

    expect(
      screen.getByRole('heading', { name: 'Sign in with your Corporate Account' }),
    ).toBeInTheDocument();
  });

  it('AC-018 (US-002): redirects authenticated user from /login to /entitlements after /me hydration', async () => {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
    });
  });

  it('AC-018 (US-002): clears session and redirects to /login when /api/v1/auth/me returns 401', async () => {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'expired-token');
    server.use(
      http.get('/api/v1/auth/me', () => {
        return HttpResponse.json(
          { status: 401, code: 'UNAUTHORIZED', detail: 'Session expired' },
          { status: 401 },
        );
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Sign in with your Corporate Account' }),
      ).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });
});
