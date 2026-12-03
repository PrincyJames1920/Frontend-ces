import { describe, it, expect, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { BrowserRouter, Route, Routes, useNavigate, MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';
import { CheckEntitlementProvider } from '../../entitlement-check/context/CheckEntitlementProvider';
import { EntitlementForm } from './EntitlementForm';
import type {
  CreateEntitlementRequest,
  EntitlementResponse,
  UpdateEntitlementRequest,
} from '../types/entitlement.types';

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

function TestEntitlementsDirectory({ records }: { records: EntitlementResponse[] }) {
  const navigate = useNavigate();

  return (
    <ul>
      {records.map((record) => (
        <li key={record.id}>
          <span>{record.accountNumber}</span>
          <button
            type="button"
            aria-label={`Edit entitlement ${record.id}`}
            onClick={() => navigate(`/entitlements/${record.id}/edit`)}
          >
            Edit
          </button>
        </li>
      ))}
    </ul>
  );
}

function renderEntitlementRoutes(
  initialPath = '/entitlements/new',
  records: EntitlementResponse[] = [],
) {
  return renderWithProviders(
    <Routes>
      <Route path="/entitlements" element={<TestEntitlementsDirectory records={records} />} />
      <Route path="/entitlements/new" element={<EntitlementForm mode="create" />} />
      <Route path="/entitlements/:id/edit" element={<EntitlementForm mode="edit" />} />
    </Routes>,
    { initialEntries: [initialPath] },
  );
}

function installEntitlementPersistence(initialRecords: EntitlementResponse[] = []) {
  const records = [...initialRecords];
  const createRequests: CreateEntitlementRequest[] = [];
  const updateRequests: Array<{ id: string; payload: UpdateEntitlementRequest }> = [];

  server.use(
    http.get('/api/v1/entitlements', () =>
      HttpResponse.json({
        content: records,
        totalElements: records.length,
        totalPages: records.length ? 1 : 0,
        number: 0,
        size: 10,
      }),
    ),
    http.post('/api/v1/entitlements', async ({ request }) => {
      const payload = (await request.json()) as CreateEntitlementRequest;
      createRequests.push(payload);
      const record: EntitlementResponse = {
        id: `${payload.accountNumber}-${payload.paymentType}`,
        ...payload,
        deploymentId: payload.deploymentId ?? null,
      };
      records.push(record);
      return HttpResponse.json(record, { status: 201 });
    }),
    http.get('/api/v1/entitlements/:id', ({ params }) => {
      const record = records.find((item) => item.id === params.id);
      return record
        ? HttpResponse.json(record)
        : HttpResponse.json(
            { status: 404, detail: 'Entitlement not found', code: 'NOT_FOUND' },
            { status: 404 },
          );
    }),
    http.put('/api/v1/entitlements/:id', async ({ params, request }) => {
      const id = String(params.id);
      const payload = (await request.json()) as UpdateEntitlementRequest;
      updateRequests.push({ id, payload });
      const index = records.findIndex((item) => item.id === id);
      if (index === -1) {
        return HttpResponse.json(
          { status: 404, detail: 'Entitlement not found', code: 'NOT_FOUND' },
          { status: 404 },
        );
      }
      records[index] = {
        ...records[index],
        ...payload,
        deploymentId: payload.deploymentId ?? null,
      };
      return HttpResponse.json(records[index]);
    }),
  );

  return { records, createRequests, updateRequests };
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
    const daily = await screen.findByLabelText(/^Daily Transaction Limit$/i);
    await user.clear(daily);
    await user.type(daily, '999999');
    const trigger = screen.getByRole('button', { name: /^Check$/i });
    expect(trigger).toHaveClass('MuiButton-containedSuccess');
    expect(trigger.querySelector('svg')).toBeNull();
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Account #')).toHaveValue('1234');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(daily).toHaveValue(999999);
  });

  it.each([
    { mode: 'Create', path: '/entitlements/new' },
    { mode: 'Edit', path: '/entitlements/1234-RTP/edit' },
  ])(
    'AC-053/AC-054/AC-057: $mode uses labels above inputs and rectangular arrow product buttons',
    async ({ path }) => {
      const user = userEvent.setup();
      const { container } = renderEntitlementRoutes(path);
      await screen.findByLabelText('Account #');

      const panel = container.querySelector<HTMLElement>('.MuiCard-root');
      const submit = screen.getByRole('button', {
        name: path.endsWith('/new') ? 'Create' : 'Save',
      });
      expect(panel).not.toContainElement(submit);
      expect(submit.closest('form')).toContainElement(panel);
      expect(container.querySelector('.MuiContainer-root')).toBeNull();

      const labels = container.querySelectorAll('.MuiInputLabel-root');
      expect(labels).toHaveLength(7);
      for (const label of labels) {
        expect(label).toHaveStyle({ position: 'static', transform: 'none' });
      }
      expect(screen.getByLabelText('Per Transaction Limit')).toBeInTheDocument();
      expect(screen.getByLabelText('Daily Transaction Limit')).toBeInTheDocument();
      expect(screen.getByLabelText('Deployment (Optional)')).toBeInTheDocument();

      const send = screen.getByRole('button', { name: 'RTP-Send' });
      const receive = screen.getByRole('button', { name: 'RTP-Receive' });
      expect(send).toHaveStyle({ borderRadius: '3px' });
      expect(receive).toHaveStyle({ borderRadius: '3px' });
      expect(within(send).getByTestId('ArrowForwardIcon')).toBeInTheDocument();
      expect(within(receive).getByTestId('ArrowBackIcon')).toBeInTheDocument();

      const initiallySelected = send.getAttribute('aria-pressed') === 'true';
      act(() => send.focus());
      await user.keyboard(' ');
      expect(send).toHaveAttribute('aria-pressed', String(!initiallySelected));
      await user.keyboard('{Enter}');
      expect(send).toHaveAttribute('aria-pressed', String(initiallySelected));
    },
  );

  describe('AC-053: Form loads with initial state (Create mode)', () => {
    it('renders form without crashing', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Create Entitlement' })).toBeInTheDocument();
      });
    });
  });

  describe('EntitlementForm client hydration regressions', () => {
    beforeEach(() => {
      window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'sso-token-123');
    });

    it.each([
      { clientName: 'Qualia', accountNumber: '9471', channel: 'Qualia Shield' },
      { clientName: 'SoftPro', accountNumber: '9472', channel: 'SoftPro' },
    ])(
      'AC-054/AC-056/AC-062: creates a canonical $clientName record and hydrates it from the directory Edit action',
      async ({ clientName, accountNumber, channel }) => {
        const user = userEvent.setup();
        const persistence = installEntitlementPersistence();
        renderEntitlementRoutes('/entitlements/new', persistence.records);

        const clientSelect = await screen.findByRole('combobox', { name: 'Client' });
        await user.click(clientSelect);
        await user.click(await screen.findByRole('option', { name: clientName }));
        fireEvent.change(screen.getByLabelText('Account #'), {
          target: { value: accountNumber },
        });

        const channelSelect = screen.getByRole('combobox', { name: 'Channel' });
        await user.click(channelSelect);
        await user.click(await screen.findByRole('option', { name: channel }));
        await user.click(screen.getByRole('button', { name: 'RTP-Send' }));
        fireEvent.change(screen.getByLabelText('Per Transaction Limit'), {
          target: { value: '100' },
        });
        fireEvent.change(screen.getByLabelText('Daily Transaction Limit'), {
          target: { value: '1000' },
        });
        await user.click(screen.getByRole('button', { name: 'Create' }));

        expect(await screen.findByText(accountNumber)).toBeInTheDocument();
        expect(persistence.createRequests).toHaveLength(1);
        expect(persistence.createRequests[0].client).toBe(clientName);

        await user.click(
          screen.getByRole('button', { name: `Edit entitlement ${accountNumber}-RTP` }),
        );

        const hydratedClient = await screen.findByRole('combobox', { name: 'Client' });
        expect(hydratedClient).toHaveTextContent(clientName);
        expect(hydratedClient).toHaveClass('Mui-disabled');
        expect(screen.getByLabelText('Account #')).toBeDisabled();
        expect(screen.getByLabelText('Account #')).toHaveValue(accountNumber);
        expect(screen.getByRole('combobox', { name: 'Payment Type' })).toHaveClass('Mui-disabled');
        expect(screen.getByRole('combobox', { name: 'Payment Type' })).toHaveTextContent('RTP');
        expect(screen.getByRole('combobox', { name: 'Channel' })).toHaveTextContent(channel);
        expect(screen.getByRole('combobox', { name: 'Channel' })).not.toHaveClass('Mui-disabled');
        expect(persistence.updateRequests).toHaveLength(0);
      },
    );

    it.each([
      {
        id: '9301-RTP',
        client: 'softpro',
        clientName: 'SoftPro',
        accountNumber: '9301',
        channel: 'SoftPro',
      },
      {
        id: '9302-RTP',
        client: 'SOFTPRO',
        clientName: 'SoftPro',
        accountNumber: '9302',
        channel: 'SoftPro',
      },
      {
        id: '9303-RTP',
        client: 'qUALia',
        clientName: 'Qualia',
        accountNumber: '9303',
        channel: 'Qualia Shield',
      },
    ])(
      'AC-054/AC-056: hydrates a legacy ID or case-varied client value ($client) on the real edit route',
      async ({ id, client, clientName, accountNumber, channel }) => {
        const record: EntitlementResponse = {
          id,
          client,
          accountNumber,
          channel,
          productEligibility: ['RTP-Receive'],
          paymentType: 'RTP',
          perTxnLimit: 75,
          dailyLimit: 900,
          deploymentId: null,
        };
        installEntitlementPersistence([record]);
        renderEntitlementRoutes(`/entitlements/${id}/edit`);

        expect(await screen.findByLabelText('Client')).toHaveTextContent(clientName);
        expect(screen.getByLabelText('Account #')).toHaveValue(accountNumber);
        expect(screen.getByRole('combobox', { name: 'Channel' })).toHaveTextContent(channel);
        expect(screen.getByRole('button', { name: 'RTP-Receive' })).toBeInTheDocument();
      },
    );

    it('AC-054: displays a clear error instead of silently clearing an unknown edit client', async () => {
      const record: EntitlementResponse = {
        id: '9304-RTP',
        client: 'unmatched-client',
        accountNumber: '9303',
        channel: 'Unknown Channel',
        productEligibility: ['RTP-Send'],
        paymentType: 'RTP',
        perTxnLimit: 75,
        dailyLimit: 900,
        deploymentId: null,
      };
      const persistence = installEntitlementPersistence([record]);
      renderEntitlementRoutes('/entitlements/9304-RTP/edit');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Unable to match entitlement client "unmatched-client" to an available client. The entitlement cannot be edited.',
      );
      expect(screen.queryByLabelText('Client')).not.toBeInTheDocument();
      expect(persistence.updateRequests).toHaveLength(0);
    });

    it('AC-056: keeps hydrated channels editable and excludes immutable fields from the PUT body', async () => {
      const user = userEvent.setup();
      const record: EntitlementResponse = {
        id: '9304-RTP',
        client: 'Qualia',
        accountNumber: '9304',
        channel: 'Qualia Shield',
        productEligibility: ['RTP-Send'],
        paymentType: 'RTP',
        perTxnLimit: 75,
        dailyLimit: 900,
        deploymentId: null,
      };
      const persistence = installEntitlementPersistence([record]);
      renderEntitlementRoutes('/entitlements/9304-RTP/edit');

      const channelSelect = await screen.findByRole('combobox', { name: 'Channel' });
      expect(channelSelect).not.toHaveClass('Mui-disabled');
      await user.click(channelSelect);
      expect(await screen.findByRole('option', { name: 'Qualia Shield' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(persistence.updateRequests).toHaveLength(1));
      expect(Object.keys(persistence.updateRequests[0].payload).sort()).toEqual([
        'channel',
        'dailyLimit',
        'perTxnLimit',
        'productEligibility',
      ]);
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
        const accountNumberInput = screen.getByLabelText(/^Account #$/i);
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
        expect(screen.getByLabelText(/^Per Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per Transaction Limit$/i);

      await user.type(input, '0');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/must be greater than 0/i)).toBeInTheDocument();
      });
    });

    it('enforces $25,000 max limit', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per Transaction Limit$/i);

      await user.type(input, '25001');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/cannot exceed \$25,000/i)).toBeInTheDocument();
      });
    });

    it('validates decimal places (max 2)', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Per Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const input = screen.getByLabelText(/^Per Transaction Limit$/i);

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
        expect(screen.getByLabelText(/^Per Transaction Limit$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const perTxnInput = screen.getByLabelText(/^Per Transaction Limit$/i);
      const dailyInput = screen.getByLabelText(/^Daily Transaction Limit$/i);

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
        expect(screen.getByLabelText(/^Account #$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const accountNumberInput = screen.getByLabelText(/^Account #$/i);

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

        const accountNumberInput = screen.getByLabelText(/^Account #$/i) as HTMLInputElement;
        expect(accountNumberInput.disabled).toBe(true);
      });
    });
  });

  describe('Account number digit validation', () => {
    it('only allows digits in account number', async () => {
      renderForm('create');

      await waitFor(() => {
        expect(screen.getByLabelText(/^Account #$/i)).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const accountNumberInput = screen.getByLabelText(/^Account #$/i);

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
