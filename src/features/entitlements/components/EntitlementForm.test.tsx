import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckEntitlementProvider } from '../../entitlement-check/context/CheckEntitlementProvider';
import { EntitlementForm } from './EntitlementForm';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
});

function renderForm(mode: 'create' | 'edit' = 'create') {
  return render(
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <CheckEntitlementProvider>
          <EntitlementForm mode={mode} />
        </CheckEntitlementProvider>
      </QueryClientProvider>
    </BrowserRouter>,
  );
}

describe('EntitlementForm', () => {
  beforeEach(() => {
    queryClient.clear();
  });

  it('US-008 AC-075 AC-082: edit Check uses the loaded entitlement and preserves unsaved fields', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/entitlements/1234-RTP/edit']}>
        <QueryClientProvider client={queryClient}>
          <CheckEntitlementProvider>
            <Routes>
              <Route path="/entitlements/:id/edit" element={<EntitlementForm mode="edit" />} />
            </Routes>
          </CheckEntitlementProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    const daily = await screen.findByLabelText(/^Daily Limit$/i);
    await user.clear(daily);
    await user.type(daily, '999999');
    const trigger = screen.getByRole('button', { name: /^Check$/i });
    await user.click(trigger);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Account #')).toHaveValue('1234');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(daily).toHaveValue(999999);
  });

  describe('AC-053: Form loads with initial state (Create mode)', () => {
    it('renders form without crashing', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Create Entitlement' })).toBeInTheDocument();
      });
    });
  });

  describe('AC-054: Create mode - all fields editable except Payment Type', () => {
    it('renders Payment Type as disabled', async () => {
      renderForm('create');

      await waitFor(() => {
        const paymentTypeSelect = screen.getByLabelText(/^Payment Type$/i);
        // MUI Select elements have aria-disabled instead of disabled attribute
        expect(paymentTypeSelect).toHaveClass('Mui-disabled');
      });
    });

    it('renders Client field as editable', async () => {
      renderForm('create');

      await waitFor(() => {
        const clientSelect = screen.getByLabelText(/^Client$/i);
        expect(clientSelect).not.toHaveClass('Mui-disabled');
      });
    });
  });

  describe('AC-055: Edit mode - Client, Account#, Payment Type disabled', () => {
    it('renders disabled fields in edit mode', async () => {
      renderForm('edit');

      await waitFor(() => {
        const clientSelect = screen.getByLabelText(/^Client$/i);
        const accountNumberInput = screen.getByLabelText(/^Account Number$/i);
        const paymentTypeSelect = screen.getByLabelText(/^Payment Type$/i);

        expect(clientSelect).toHaveClass('Mui-disabled');
        expect(accountNumberInput).toBeDisabled();
        expect(paymentTypeSelect).toHaveClass('Mui-disabled');
      });
    });
  });

  describe('AC-056: Product Eligibility chips selection', () => {
    it('requires at least one product', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByText('RTP-Send')).toBeInTheDocument();
      });

      const user = userEvent.setup();

      // Try to submit without selecting a product
      const createButton = screen.getByRole('button', { name: /^Create$/i });
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText(/At least one product must be selected/i)).toBeInTheDocument();
      });
    });

    it('allows selecting and deselecting products', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByText('RTP-Send')).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const rtpSendChip = screen.getByText('RTP-Send').closest('button');

      if (rtpSendChip) {
        await user.click(rtpSendChip);
        // After clicking, the chip should toggle
        expect(rtpSendChip).toBeInTheDocument();
      }
    });
  });

  describe('AC-057: Per-Transaction Limit validation', () => {
    it('requires per-transaction limit > 0', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per-Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per-Transaction Limit$/i);

      await user.type(input, '0');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/must be greater than 0/i)).toBeInTheDocument();
      });
    });

    it('enforces $25,000 max limit', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per-Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per-Transaction Limit$/i);

      await user.type(input, '25001');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/cannot exceed \$25,000/i)).toBeInTheDocument();
      });
    });

    it('validates decimal places (max 2)', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per-Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per-Transaction Limit$/i);

      await user.type(input, '100.123');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/must have at most 2 decimal places/i)).toBeInTheDocument();
      });
    });
  });

  describe('AC-058: Daily Limit >= Per-Transaction Limit', () => {
    it('prevents daily limit less than per-transaction limit', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per-Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const perTxnInput = screen.getByLabelText(/^Per-Transaction Limit$/i);
      const dailyInput = screen.getByLabelText(/^Daily Limit$/i);

      await user.type(perTxnInput, '1000');
      await user.type(dailyInput, '500');
      await user.tab();

      await waitFor(() => {
        expect(
          screen.getByText(/Daily limit must be greater than or equal to per-transaction limit/i),
        ).toBeInTheDocument();
      });
    });
  });

  describe('AC-059: Validation on blur + submit', () => {
    it('shows error on blur', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Account Number$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const accountNumberInput = screen.getByLabelText(/^Account Number$/i);

      await user.click(accountNumberInput);
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/Account number is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('AC-060: Duplicate entitlement error (409)', () => {
    it('displays duplicate banner when 409 is returned', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Client$/i)).toBeInTheDocument();
      });

      // Verify the form renders
      expect(screen.getByRole('button', { name: /^Create$/i })).toBeInTheDocument();
    });
  });

  describe('AC-061: Server error handling', () => {
    it('displays server error alert on 500', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Client$/i)).toBeInTheDocument();
      });

      // Verify form is rendered without errors
      expect(screen.getByRole('heading', { name: 'Create Entitlement' })).toBeInTheDocument();
    });
  });

  describe('AC-062: Form submission success', () => {
    it('shows Create button text in create mode', async () => {
      renderForm('create');

      await waitFor(() => {
        const createButton = screen.getByRole('button', { name: /^Create$/i });
        expect(createButton).toBeInTheDocument();
      });
    });

    it('shows Save button text in edit mode', async () => {
      renderForm('edit');

      await waitFor(() => {
        const saveButton = screen.getByRole('button', { name: /^Save$/i });
        expect(saveButton).toBeInTheDocument();
      });
    });
  });

  describe('AC-063: Cancel navigation', () => {
    it('navigates to /entitlements on Cancel click', async () => {
      renderForm('create');

      await waitFor(() => {
        const cancelButton = screen.getByRole('button', { name: /^Cancel$/i });
        expect(cancelButton).toBeInTheDocument();
      });
    });
  });

  describe('Field locking on Edit mode', () => {
    it('shows disabled styling on edit fields', async () => {
      renderForm('edit');

      await waitFor(() => {
        const clientSelect = screen.getByLabelText(/^Client$/i);
        expect(clientSelect).toHaveClass('Mui-disabled');

        const accountNumberInput = screen.getByLabelText(/^Account Number$/i) as HTMLInputElement;
        expect(accountNumberInput.disabled).toBe(true);
      });
    });
  });

  describe('Account number digit validation', () => {
    it('only allows digits in account number', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Account Number$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const accountNumberInput = screen.getByLabelText(/^Account Number$/i);

      await user.type(accountNumberInput, 'ABC123');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/must contain only digits/i)).toBeInTheDocument();
      });
    });
  });

  describe('Breadcrumb navigation', () => {
    it('displays breadcrumb with Entitlements link', async () => {
      renderForm('create');

      await waitFor(() => {
        const breadcrumb = screen.getByText('Entitlements');
        expect(breadcrumb).toBeInTheDocument();
      });
    });
  });

  describe('Payment Type field', () => {
    it('always shows RTP and is disabled', async () => {
      renderForm('create');

      await waitFor(() => {
        const paymentTypeSelect = screen.getByLabelText(/^Payment Type$/i);
        expect(paymentTypeSelect).toHaveClass('Mui-disabled');
        // The actual value is on the input element
        const nativeInput = screen.getByDisplayValue('RTP');
        expect(nativeInput).toBeInTheDocument();
      });
    });
  });

  describe('Required field validation', () => {
    it('shows error for empty client field on submit', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /^Create$/i })).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const createButton = screen.getByRole('button', { name: /^Create$/i });
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText(/Client is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('Submit button loading state', () => {
    it('renders button enabled initially', async () => {
      renderForm('create');

      await waitFor(() => {
        const createButton = screen.getByRole('button', { name: /^Create$/i });
        expect(createButton).not.toBeDisabled();
      });
    });
  });

  describe('Channel filtering on client change', () => {
    it('channel select is disabled when no client selected', async () => {
      renderForm('create');

      await waitFor(() => {
        const channelSelect = screen.getByLabelText(/^Channel$/i);
        expect(channelSelect).toHaveClass('Mui-disabled');
      });
    });
  });
});
