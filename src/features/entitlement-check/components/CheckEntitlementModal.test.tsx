import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CheckEntitlementModal } from './CheckEntitlementModal';

describe('CheckEntitlementModal (AC-041, US-004)', () => {
  it('AC-041 (US-004): pre-fills Account # and Payment Type from props, leaves Amount blank and focused, and shows EPIC-04 notice with zero network calls', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onClose = vi.fn();

    render(
      <CheckEntitlementModal
        open={true}
        accountNumber="4567"
        paymentType="FEDNOW"
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('dialog', { name: /check entitlement/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/account #/i)).toHaveValue('4567');
    const paymentTypeField = screen.getByLabelText(/payment type/i);
    expect(paymentTypeField).toHaveValue('FEDNOW');
    expect(paymentTypeField).toHaveAttribute('readonly');

    const amountField = screen.getByLabelText(/amount/i);
    expect(amountField).toHaveValue('');
    await waitFor(() => expect(amountField).toHaveFocus());

    await user.type(amountField, '5000');
    await user.click(screen.getByRole('button', { name: /^check$/i }));

    expect(screen.getByRole('status')).toHaveTextContent('Check simulation available in EPIC-04');
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
  });

  it('AC-041 (US-004): closes on Escape key and close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <CheckEntitlementModal
        open={true}
        accountNumber="1234"
        paymentType="RTP"
        onClose={onClose}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('AC-041 (US-004): resets Account #, Payment Type, Amount, and EPIC-04 notice when reopened for another row', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <CheckEntitlementModal
        open={true}
        accountNumber="1234"
        paymentType="RTP"
        onClose={onClose}
      />,
    );

    await user.type(screen.getByLabelText(/amount/i), '250');
    await user.click(screen.getByRole('button', { name: /^check$/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Check simulation available in EPIC-04');

    rerender(
      <CheckEntitlementModal
        open={false}
        accountNumber="1234"
        paymentType="RTP"
        onClose={onClose}
      />,
    );
    rerender(
      <CheckEntitlementModal
        open={true}
        accountNumber="8901"
        paymentType="FEDNOW"
        onClose={onClose}
      />,
    );

    expect(screen.getByLabelText(/account #/i)).toHaveValue('8901');
    expect(screen.getByLabelText(/payment type/i)).toHaveValue('FEDNOW');
    expect(screen.getByLabelText(/amount/i)).toHaveValue('');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
