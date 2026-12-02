import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_TOKEN_STORAGE_KEY,
  registerUnauthorizedHandler,
} from '../../../shared/api/httpClient';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';
import { useCheckEntitlement } from '../context/CheckEntitlementContext';
import type { CheckEntitlementRequest } from '../types/check.types';

function Triggers() {
  const { open } = useCheckEntitlement();
  return (
    <>
      <button
        onClick={(event) =>
          open(
            { accountNumber: '1234', paymentType: 'RTP', channel: 'Qualia Shield' },
            event.currentTarget,
          )
        }
      >
        Row check
      </button>
      <button
        onClick={(event) =>
          open(
            { accountNumber: '4567', paymentType: 'RTP', channel: 'Qualia Shield' },
            event.currentTarget,
          )
        }
      >
        Edit check
      </button>
    </>
  );
}

async function openModal(user: ReturnType<typeof userEvent.setup>, trigger = 'Row check') {
  await user.click(screen.getByRole('button', { name: trigger }));
  const dialog = await screen.findByRole('dialog', { name: 'Check Entitlement' });
  await waitFor(() => expect(within(dialog).getByLabelText('Amount')).toHaveFocus());
  return dialog;
}

async function submitAmount(user: ReturnType<typeof userEvent.setup>, amount: string) {
  const field = screen.getByLabelText('Amount');
  await user.clear(field);
  await user.type(field, amount);
  await user.click(screen.getByRole('button', { name: 'Check' }));
}

describe('CheckEntitlementModal (US-008)', () => {
  beforeEach(() => {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'sso-token-123');
  });

  it('places each accessible field label above the input control', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Triggers />);
    const dialog = await openModal(user);
    for (const name of ['Account #', 'Payment Type', 'Amount']) {
      const label = within(dialog).getByText(name);
      expect(label.closest('.MuiFormControl-root')).toBeNull();
      expect(label.nextElementSibling).toHaveClass('MuiFormControl-root');
    }
    expect(within(dialog).getByLabelText('Account #')).toHaveValue('1234');
    expect(within(dialog).getByRole('combobox', { name: /Payment Type/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(within(dialog).getByLabelText('Amount')).toHaveFocus();
  });

  it('AC-075 AC-077 AC-078: shared triggers prefill an editable account and focus empty amount', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Triggers />);
    const dialog = await openModal(user);
    expect(within(dialog).getByLabelText('Account #')).toHaveValue('1234');
    expect(within(dialog).getByLabelText('Amount')).toHaveValue('');
    expect(within(dialog).getByPlaceholderText('0.00')).toBeInTheDocument();
    expect(within(dialog).getByText('RTP')).toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText('Account #'));
    await user.type(within(dialog).getByLabelText('Account #'), '9');
    expect(within(dialog).getByLabelText('Account #')).toHaveValue('9');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row check' })).toHaveFocus());
    const second = await openModal(user, 'Edit check');
    expect(within(second).getByLabelText('Account #')).toHaveValue('4567');
    expect(within(second).queryByRole('status')).not.toBeInTheDocument();
  });

  it('AC-076: traps keyboard focus and restores the trigger on Escape, close, and backdrop', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Triggers />);
    let dialog = await openModal(user);
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Check' })).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByLabelText('Account #')).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row check' })).toHaveFocus());
    dialog = await openModal(user);
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row check' })).toHaveFocus());
    await openModal(user);
    const backdrop = document.querySelector('.MuiBackdrop-root');
    expect(backdrop).not.toBeNull();
    await user.click(backdrop!);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row check' })).toHaveFocus());
  });

  it('AC-079 AC-080 AC-081: submits correct channel, shows verbatim result, and enables on edit', async () => {
    const user = userEvent.setup();
    const requests: CheckEntitlementRequest[] = [];
    server.use(
      http.post('/api/v1/entitlements/check', async ({ request }) => {
        requests.push((await request.json()) as CheckEntitlementRequest);
        const message = requests.length === 1 ? 'Transaction entitled' : 'Backend says denied';
        return HttpResponse.json({
          allowed: requests.length === 1,
          reason: requests.length === 1 ? 'ALLOWED' : 'EXCEEDS_DAILY_LIMIT',
          message,
        });
      }),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    await user.type(screen.getByLabelText('Amount'), '1500{Enter}');
    const banner = await screen.findByRole('status', { name: 'Result: ALLOWED' });
    expect(banner).toHaveTextContent('Transaction entitled');
    await user.tab();
    expect(screen.getByLabelText('Amount')).toHaveValue('1,500.00');
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    expect(requests[0]).toEqual({
      accountNumber: '1234',
      channel: 'Qualia Shield',
      paymentType: 'RTP',
      amount: 1500,
    });
    await user.clear(screen.getByLabelText('Amount'));
    await user.type(screen.getByLabelText('Amount'), '15001');
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByRole('status', { name: 'Result: DENIED' })).toHaveTextContent(
      'Backend says denied',
    );
  });

  it('AC-079: changed accounts resolve channel and 404 or 403 falls back to trigger channel', async () => {
    const user = userEvent.setup();
    const requests: CheckEntitlementRequest[] = [];
    server.use(
      http.get('/api/v1/entitlements/:id', ({ params }) => {
        if (params.id === '8901-RTP') {
          return HttpResponse.json({ channel: 'SoftPro' });
        }
        return HttpResponse.json(
          { detail: 'Not found' },
          { status: params.id === '9998-RTP' ? 403 : 404 },
        );
      }),
      http.post('/api/v1/entitlements/check', async ({ request }) => {
        requests.push((await request.json()) as CheckEntitlementRequest);
        return HttpResponse.json({
          allowed: true,
          reason: 'ALLOWED',
          message: 'Transaction entitled',
        });
      }),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    const account = screen.getByLabelText('Account #');
    await user.clear(account);
    await user.type(account, '8901');
    await submitAmount(user, '100');
    await screen.findByRole('status');
    expect(requests[0].channel).toBe('SoftPro');
    await user.clear(account);
    await user.type(account, '9999');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].channel).toBe('Qualia Shield');
    await user.clear(account);
    await user.type(account, '9998');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests[2].channel).toBe('Qualia Shield');
  });

  it.each([
    ['NO_ENTITLEMENT', 'No entitlement found for account 9999 and payment type RTP'],
    ['NOT_ELIGIBLE', 'Product RTP not eligible for this account'],
    ['NOT_ELIGIBLE', 'Channel SoftPro not entitled'],
    ['EXCEEDS_PER_TXN_LIMIT', 'Amount 25001.00 exceeds per-transaction limit of 25000.00'],
    ['EXCEEDS_DAILY_LIMIT', 'Amount 15000.00 would exceed daily limit'],
    ['SYSTEM_ERROR', 'System error / missing entitlement data'],
  ])('AC-081: shows the server denial %s message verbatim', async (reason, message) => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/v1/entitlements/check', () =>
        HttpResponse.json({ allowed: false, reason, message }),
      ),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    await submitAmount(user, '100');
    expect(await screen.findByRole('status', { name: 'Result: DENIED' })).toHaveTextContent(
      message,
    );
  });

  it('AC-079: invalid account and amount values produce inline errors without check requests', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.post('/api/v1/entitlements/check', () => {
        calls += 1;
        return HttpResponse.json({});
      }),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    const amount = screen.getByLabelText('Amount');
    for (const invalid of [
      '',
      '0',
      '-1',
      'abc',
      '10.001',
      '90071992547400.10',
      '90071992547409.91',
    ]) {
      await user.clear(amount);
      if (invalid) await user.type(amount, invalid);
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(await screen.findByText(/amount is required|positive amount/i)).toBeInTheDocument();
    }
    const account = screen.getByLabelText('Account #');
    await user.clear(account);
    await user.type(account, 'abc');
    await user.clear(amount);
    await user.type(amount, '1');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(/account number must contain only digits/i)).toBeInTheDocument();
    expect(calls).toBe(0);
    expect(account).toHaveAttribute('aria-describedby');
  });

  it('AC-079 AC-081: 400 details are field errors and network failures are fail-closed', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/v1/entitlements/check', () =>
        HttpResponse.json(
          { code: 'VALIDATION_ERROR', detail: 'Amount is invalid' },
          { status: 400 },
        ),
      ),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    await submitAmount(user, '20');
    expect(await screen.findByText('Amount is invalid')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    server.use(http.post('/api/v1/entitlements/check', () => HttpResponse.error()));
    await submitAmount(user, '30');
    expect(await screen.findByRole('status', { name: 'Result: DENIED' })).toHaveTextContent(
      'System error / missing entitlement data',
    );
  });

  it('AC-079 AC-081: a request timeout fails closed', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/v1/entitlements/check', async () => {
        await new Promise(() => {});
        return HttpResponse.json({});
      }),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    await submitAmount(user, '10');
    expect(
      await screen.findByRole('status', { name: 'Result: DENIED' }, { timeout: 12000 }),
    ).toHaveTextContent('System error / missing entitlement data');
  }, 15000);

  it('AC-079: 401 invokes the existing unauthorized handler without a decision banner', async () => {
    const user = userEvent.setup();
    const unauthorized = vi.fn();
    server.use(
      http.post('/api/v1/entitlements/check', () =>
        HttpResponse.json({ detail: 'Unauthorized' }, { status: 401 }),
      ),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    registerUnauthorizedHandler(unauthorized);
    await submitAmount(user, '10');
    await waitFor(() => expect(unauthorized).toHaveBeenCalledOnce());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    registerUnauthorizedHandler(null);
  });

  it('AC-079 AC-082: pending requests cannot duplicate or overwrite a reopened modal', async () => {
    const user = userEvent.setup();
    let requests = 0;
    let release: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post('/api/v1/entitlements/check', async () => {
        requests += 1;
        await pending;
        return HttpResponse.json({ allowed: true, reason: 'ALLOWED', message: 'Old result' });
      }),
    );
    renderWithProviders(<Triggers />);
    await openModal(user);
    await user.type(screen.getByLabelText('Amount'), '10{Enter}{Enter}');
    await waitFor(() => expect(requests).toBe(1));
    expect(screen.getByLabelText('Checking')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row check' })).toHaveFocus());
    await openModal(user, 'Edit check');
    release?.();
    await waitFor(() => expect(screen.queryByText('Old result')).not.toBeInTheDocument());
    expect(screen.getByLabelText('Account #')).toHaveValue('4567');
  });
});
