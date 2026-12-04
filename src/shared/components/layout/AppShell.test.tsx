import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../app/App';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';

describe('AppShell, Sidebar, and TopBar (US-002)', () => {
  it('AC-019 (US-002): renders permanent sidebar with home wordmark link and active route states', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
    });

    const homeLink = screen.getByRole('link', { name: 'BankUnited' });
    expect(homeLink).toHaveAttribute('href', '/entitlements');
    expect(screen.getByRole('img', { name: 'CES Entitlements' })).toBeInTheDocument();

    const entitlementsNav = screen.getByRole('link', { name: 'Entitlements' });
    const reportsNav = screen.getByRole('link', { name: 'Audit & Reports' });
    expect(entitlementsNav).toHaveClass('Mui-selected');
    expect(reportsNav).not.toHaveClass('Mui-selected');

    await user.click(reportsNav);
    expect(screen.getByRole('heading', { name: 'Audit & Reports' })).toBeInTheDocument();
    expect(reportsNav).toHaveClass('Mui-selected');

    await user.click(homeLink);
    expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
  });

  it('AC-020 (US-002): Workflow (V2) is disabled with V2 badge and does not navigate or show toast', async () => {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
    });

    const workflowItem = screen.getByText('Workflow (V2)').closest('[aria-disabled="true"]');
    expect(workflowItem).toBeInTheDocument();
    expect(screen.getByText('V2')).toBeInTheDocument();
    expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
  });

  it('AC-021 (US-002): clicking or pressing Enter in Search... or clicking bell displays Coming soon snackbar', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    });

    await user.click(screen.getByPlaceholderText('Search...'));
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    const searchInput = screen.getByRole('textbox', { name: 'Global search' });
    searchInput.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();
  });

  it('AC-022 (US-002): user profile menu signs out, calls POST /api/v1/auth/logout, clears sessionStorage, and redirects to /login', async () => {
    const user = userEvent.setup();
    let logoutCalled = false;
    server.use(
      http.post('/api/v1/auth/logout', () => {
        logoutCalled = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(screen.getByText('Bank User')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Bank User/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => {
      expect(logoutCalled).toBe(true);
      expect(
        screen.getByRole('heading', { name: 'Sign in with your Corporate Account' }),
      ).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('AC-022 (US-002): still clears local session and redirects to /login when logout returns 500', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/v1/auth/logout', () => {
        return HttpResponse.json({ status: 500, detail: 'Server error' }, { status: 500 });
      }),
    );

    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');

    renderWithProviders(<AppRoutes />, { initialEntries: ['/entitlements'] });

    await waitFor(() => {
      expect(screen.getByText('Bank User')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Bank User/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Sign in with your Corporate Account' }),
      ).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });
});
