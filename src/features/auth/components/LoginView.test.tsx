import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../app/App';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';

describe('LoginView (US-002)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('AC-011 (US-002): renders two-panel login card with branding, SSO, fallback inputs, and footer', async () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    expect(screen.getByRole('img', { name: 'BankUnited CES Entitlements' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sign in with your Corporate Account' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in with corporate SSO/i })).toBeInTheDocument();
    expect(await screen.findByText('OR')).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forgot Password?' })).toBeInTheDocument();
    expect(screen.getByText('Authorized bank users only; Activity is logged')).toBeInTheDocument();
    expect(screen.getByText('Secure access for a better Experience')).toBeInTheDocument();
  });

  it('AC-012 (US-002): clicking corporate SSO calls POST /api/v1/auth/sso and returns inline error on 500', async () => {
    const user = userEvent.setup();
    let ssoCalled = false;
    server.use(
      http.post('/api/v1/auth/sso', () => {
        ssoCalled = true;
        return HttpResponse.json(
          { status: 500, detail: 'SSO service unavailable', code: 'INTERNAL_ERROR' },
          { status: 500 },
        );
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });
    await user.click(screen.getByRole('button', { name: /Sign in with corporate SSO/i }));

    await waitFor(() => {
      expect(ssoCalled).toBe(true);
      expect(screen.getByRole('alert')).toHaveTextContent('SSO service unavailable');
    });
  });

  it('AC-013 (US-002): password eye toggle works, validation links aria-describedby, and 401 shows inline error', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    const passwordInput = (await screen.findByLabelText('Password')) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput.type).toBe('password');

    // Empty submit shows validation errors linked via aria-describedby
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    const usernameInput = screen.getByLabelText('Username');
    await waitFor(() => {
      expect(screen.getByText('Username is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
    expect(usernameInput).toHaveAttribute('aria-describedby', 'login-username-helper-text');
    expect(passwordInput).toHaveAttribute('aria-describedby', 'login-password-helper-text');

    // Invalid credentials -> 401 -> inline alert without navigating
    await user.type(usernameInput, 'admin@bank.com');
    await user.type(passwordInput, 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid username or password');
    });
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('AC-014 (US-002): clicking Forgot Password? renders inline administrator message without navigating', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.click(await screen.findByRole('button', { name: 'Forgot Password?' }));

    expect(screen.getByText('Please contact your system administrator.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
  });

  it('AC-015 (US-002): unmounts fallback form when adminFallbackEnabled is false', async () => {
    server.use(
      http.get('/api/v1/auth/config', () => {
        return HttpResponse.json({ adminFallbackEnabled: false });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await waitFor(() => {
      expect(screen.queryByText('OR')).not.toBeInTheDocument();
    });

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign In' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Forgot Password?' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in with corporate SSO/i })).toBeInTheDocument();
    expect(screen.getByText('Authorized bank users only; Activity is logged')).toBeInTheDocument();
  });

  it('AC-016 / AC-017 (US-002): transitions through Authenticating (>=600ms) -> green tick (~800ms) -> /entitlements', async () => {
    vi.useFakeTimers();

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    const ssoButton = screen.getByRole('button', { name: /Sign in with corporate SSO/i });
    await act(async () => {
      fireEvent.click(ssoButton);
    });

    // State A: Authenticating...
    expect(screen.getByRole('status')).toHaveTextContent('Authenticating...');
    expect(screen.getByText('Verifying your organization account')).toBeInTheDocument();

    // Before 600ms elapses, still in Authenticating state
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByText('Authenticating...')).toBeInTheDocument();

    // After 600ms total, transitions to State B: green tick success
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(screen.getByRole('status')).toHaveTextContent('You are successfully logged in...');
    expect(screen.getByText('Redirecting to Entitlements...')).toBeInTheDocument();

    // After ~800ms, navigates to /entitlements and stores token
    await act(async () => {
      await vi.advanceTimersByTimeAsync(850);
    });
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('sso-token-123');
    expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
  });

  it('AC-011 / UI-01 (US-002): maintains keyboard tab order SSO -> Username -> Password -> eye toggle -> Sign In -> Forgot Password?', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await screen.findByLabelText('Username');

    await user.tab();
    expect(screen.getByRole('button', { name: /Sign in with corporate SSO/i })).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('Username')).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('Password')).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Sign In' })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Forgot Password?' })).toHaveFocus();
  });

  it('AC-013 (US-002): valid admin credentials sign in through progress states to /entitlements', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.type(await screen.findByLabelText('Username'), 'admin@bank.com');
    await user.type(screen.getByLabelText('Password'), 'valid-pass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('admin-token-456');
  });

  it('AC-012 / AC-015 (US-002): displays SSO error alert when adminFallbackEnabled is false', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/v1/auth/config', () => {
        return HttpResponse.json({ adminFallbackEnabled: false });
      }),
      http.post('/api/v1/auth/sso', () => {
        return HttpResponse.json(
          { status: 500, detail: 'SSO outage', code: 'INTERNAL_ERROR' },
          { status: 500 },
        );
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await waitFor(() => {
      expect(screen.queryByText('OR')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Sign in with corporate SSO/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('SSO outage');
    });
  });
});
