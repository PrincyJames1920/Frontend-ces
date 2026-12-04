import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { mockBankUser, mockEntitlements } from '../../../test/handlers';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';
import type { PagedEntitlementResponse } from '../types/entitlement.types';
import { EntitlementsDirectoryView } from './EntitlementsDirectoryView';

function renderDirectory(initialPath = '/entitlements') {
  return renderWithProviders(
    <Routes>
      <Route path="/entitlements" element={<EntitlementsDirectoryView />} />
      <Route path="/entitlements/new" element={<div>Create Entitlement Route</div>} />
      <Route path="/entitlements/:id/edit" element={<div>Edit Entitlement Route</div>} />
    </Routes>,
    { initialEntries: [initialPath] },
  );
}

describe('EntitlementsDirectoryView (US-004)', () => {
  beforeEach(() => {
    window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'sso-token-123');
  });

  it('AC-032 (US-004): renders Entitlements heading and navigates to /entitlements/new on + Create Entitlement click', async () => {
    const user = userEvent.setup();
    renderDirectory();

    expect(await screen.findByRole('heading', { name: 'Entitlements' })).toBeInTheDocument();
    const createBtn = screen.getByRole('button', { name: '+ Create Entitlement' });
    await user.click(createBtn);

    expect(await screen.findByText('Create Entitlement Route')).toBeInTheDocument();
  });

  it('AC-035 / AC-036 (US-004): renders 9-column table with USD currency formatting and deployment badge or em-dash', async () => {
    renderDirectory();

    const table = await screen.findByRole('table', { name: /entitlements directory/i });
    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent?.trim())).toEqual([
      'Client',
      'Account',
      'Channel',
      'Product Eligibility',
      'Payment Type',
      'Per Transaction Limit',
      'Daily limit',
      'Deployment',
      'Actions',
    ]);

    expect(await within(table).findByText('1234')).toBeInTheDocument();
    expect(within(table).getByText('$25,000')).toBeInTheDocument();
    expect(within(table).getByText('$750,000')).toBeInTheDocument();
    expect(within(table).getByText('$2,500')).toBeInTheDocument();
    expect(within(table).getAllByText('D1234').length).toBe(2);
    const entitlementWithoutDeployment = within(table).getByRole('row', { name: /8765/ });
    expect(within(entitlementWithoutDeployment).getByText('—')).toBeInTheDocument();
    expect(within(table).getAllByText('—').length).toBeGreaterThan(0);
  });

  it('searches as the user types, clears the search, and renders inline API errors', async () => {
    const user = userEvent.setup();
    const requestedUrls: string[] = [];

    server.use(
      http.get('/api/v1/entitlements', ({ request }) => {
        requestedUrls.push(request.url);
        const url = new URL(request.url);
        const search = url.searchParams.get('search');
        const filtered = search
          ? mockEntitlements.filter(
              (e) =>
                e.accountNumber.includes(search) ||
                e.client.toLowerCase().includes(search.toLowerCase()),
            )
          : mockEntitlements;
        return HttpResponse.json({
          content: filtered,
          totalElements: filtered.length,
          totalPages: 1,
          number: 0,
          size: 10,
        } satisfies PagedEntitlementResponse);
      }),
    );

    renderDirectory();
    await screen.findByText('1234');

    const searchInput = screen.getByPlaceholderText('Search account or client');
    await user.type(searchInput, '1234');

    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes('search=1234') && u.includes('page=0'))).toBe(
        true,
      );
    });
    await waitFor(() => expect(screen.queryByText('8901')).not.toBeInTheDocument());

    await user.clear(searchInput);
    await user.type(searchInput, 'soft');
    expect(await screen.findByText('8901')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('1234')).not.toBeInTheDocument());

    await user.clear(searchInput);
    expect(await screen.findByText('1234')).toBeInTheDocument();

    server.use(
      http.get('/api/v1/entitlements', () => {
        return HttpResponse.json(
          {
            title: 'Internal Server Error',
            status: 500,
            detail: 'Directory service unavailable',
            code: 'INTERNAL_ERROR',
          },
          { status: 500 },
        );
      }),
    );

    await user.type(searchInput, '9999');
    expect(await screen.findByRole('alert')).toHaveTextContent('Directory service unavailable');
  });

  it('AC-034 (US-004): filter popover scopes Clients to heldClients, cascades Channels, sends channel & paymentType params, and Clear Filters closes popover', async () => {
    const user = userEvent.setup();
    const capturedQueries: URLSearchParams[] = [];

    server.use(
      http.get('/api/v1/auth/me', () => {
        return HttpResponse.json({
          ...mockBankUser,
          heldClients: ['Qualia'],
        });
      }),
      http.get('/api/v1/entitlements', ({ request }) => {
        const url = new URL(request.url);
        capturedQueries.push(url.searchParams);
        const client = url.searchParams.get('client') ?? '';
        const channel = url.searchParams.get('channel') ?? '';
        const paymentType = url.searchParams.get('paymentType') ?? '';
        const filtered = mockEntitlements.filter(
          (e) =>
            (!client || e.client === client) &&
            (!channel || e.channel === channel) &&
            (!paymentType || e.paymentType === paymentType),
        );
        return HttpResponse.json({
          content: filtered,
          totalElements: filtered.length,
          totalPages: 1,
          number: 0,
          size: 10,
        } satisfies PagedEntitlementResponse);
      }),
    );

    renderDirectory();
    await screen.findByText('1234');

    await user.click(screen.getByRole('button', { name: /filters/i }));

    const clientSelect = screen.getByLabelText('Client');
    await user.click(clientSelect);
    const listbox = await screen.findByRole('listbox');
    expect(within(listbox).getByRole('option', { name: 'All Clients' })).toBeInTheDocument();
    expect(within(listbox).getByRole('option', { name: 'Qualia' })).toBeInTheDocument();
    expect(within(listbox).queryByRole('option', { name: 'SoftPro' })).not.toBeInTheDocument();

    await user.click(within(listbox).getByRole('option', { name: 'Qualia' }));

    const channelSelect = screen.getByLabelText('Channel');
    await user.click(channelSelect);
    const channelListbox = await screen.findByRole('listbox');
    expect(
      within(channelListbox).getByRole('option', { name: 'Qualia Shield' }),
    ).toBeInTheDocument();
    expect(
      within(channelListbox).queryByRole('option', { name: 'SoftPro' }),
    ).not.toBeInTheDocument();
    await user.click(within(channelListbox).getByRole('option', { name: 'Qualia Shield' }));

    const paymentSelect = screen.getByLabelText('Payment Type');
    await user.click(paymentSelect);
    const paymentListbox = await screen.findByRole('listbox');
    expect(within(paymentListbox).getByRole('option', { name: 'All' })).toBeInTheDocument();
    expect(within(paymentListbox).getByRole('option', { name: 'RTP' })).toBeInTheDocument();
    await user.click(within(paymentListbox).getByRole('option', { name: 'RTP' }));

    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(
        capturedQueries.some(
          (q) =>
            q.get('client') === 'Qualia' &&
            q.get('channel') === 'Qualia Shield' &&
            q.get('paymentType') === 'RTP',
        ),
      ).toBe(true);
    });
    expect(screen.queryByText('8901')).not.toBeInTheDocument();
    expect(screen.getByText('1234')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /filters/i }));
    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('8901')).toBeInTheDocument();
  });

  it('AC-034 (US-004): shows inline error inside FilterPopover when /api/v1/ref/clients fails', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/v1/ref/clients', () => {
        return HttpResponse.json(
          { title: 'Error', status: 500, detail: 'Clients unavailable', code: 'INTERNAL_ERROR' },
          { status: 500 },
        );
      }),
    );

    renderDirectory();
    await screen.findByText('1234');

    await user.click(screen.getByRole('button', { name: /filters/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Clients unavailable');
  });

  it('AC-037 (US-004): toggles two-state column sorting without a third unsorted state', async () => {
    const user = userEvent.setup();
    const sortParams: string[] = [];

    server.use(
      http.get('/api/v1/entitlements', ({ request }) => {
        const url = new URL(request.url);
        sortParams.push(url.searchParams.get('sort') ?? '');
        return HttpResponse.json({
          content: mockEntitlements,
          totalElements: mockEntitlements.length,
          totalPages: 1,
          number: 0,
          size: 10,
        } satisfies PagedEntitlementResponse);
      }),
    );

    renderDirectory();
    await screen.findByText('1234');

    expect(sortParams[0]).toBe('client,asc');

    await user.click(screen.getByRole('button', { name: 'Client' }));
    await waitFor(() => expect(sortParams).toContain('client,desc'));

    await user.click(screen.getByRole('button', { name: 'Client' }));
    await waitFor(() => expect(sortParams[sortParams.length - 1]).toBe('client,asc'));

    await user.click(screen.getByRole('button', { name: 'Daily limit' }));
    await waitFor(() => expect(sortParams[sortParams.length - 1]).toBe('dailyLimit,asc'));
  });

  it('AC-038 (US-004): renders numbered pagination when totalPages > 1 without Showing text', async () => {
    const user = userEvent.setup();
    const requestedPages: string[] = [];
    const requestedSearches: Array<{ search: string | null; page: string | null }> = [];

    server.use(
      http.get('/api/v1/entitlements', ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get('page') ?? '0');
        requestedPages.push(String(page));
        requestedSearches.push({
          search: url.searchParams.get('search'),
          page: url.searchParams.get('page'),
        });
        return HttpResponse.json({
          content: page === 0 ? mockEntitlements.slice(0, 2) : mockEntitlements.slice(2),
          totalElements: 12,
          totalPages: 2,
          number: page,
          size: 10,
        } satisfies PagedEntitlementResponse);
      }),
    );

    renderDirectory();
    await screen.findByText('1234');

    const nav = screen.getByRole('navigation', { name: /entitlements pagination/i });
    expect(within(nav).getByRole('button', { name: 'page 1' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Go to page 2' })).toBeInTheDocument();
    expect(screen.queryByText(/showing/i)).not.toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Go to page 2' }));
    expect(await screen.findByText('8901')).toBeInTheDocument();
    expect(requestedPages).toContain('1');

    await user.type(screen.getByPlaceholderText('Search account or client'), '1234');
    await waitFor(() => expect(requestedSearches).toContainEqual({ search: '1234', page: '0' }));
    expect(within(nav).getByRole('button', { name: 'page 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('AC-039 (US-004): renders empty state and Clear all filters resets both search and applied popover filters', async () => {
    const user = userEvent.setup();
    renderDirectory();
    await screen.findByText('1234');

    await user.click(screen.getByRole('button', { name: /filters/i }));
    await user.click(screen.getByLabelText('Client'));
    const listbox = await screen.findByRole('listbox');
    await user.click(within(listbox).getByRole('option', { name: 'Qualia' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(screen.queryByText('8901')).not.toBeInTheDocument());

    const searchInput = screen.getByPlaceholderText('Search account or client');
    await user.type(searchInput, 'NO_MATCH{Enter}');

    expect(await screen.findByText('No entitlements found')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));

    expect(await screen.findByText('1234')).toBeInTheDocument();
    expect(screen.getByText('8901')).toBeInTheDocument();
    expect(searchInput).toHaveValue('');
  });

  it('AC-033 (US-004): suppresses table when initial load fails and retries on Retry click', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    server.use(
      http.get('/api/v1/entitlements', () => {
        if (shouldFail) {
          return HttpResponse.json(
            { title: 'Error', status: 500, detail: 'Initial load failed', code: 'INTERNAL_ERROR' },
            { status: 500 },
          );
        }
        return HttpResponse.json({
          content: mockEntitlements,
          totalElements: mockEntitlements.length,
          totalPages: 1,
          number: 0,
          size: 10,
        } satisfies PagedEntitlementResponse);
      }),
    );

    renderDirectory();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Initial load failed');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('No entitlements found')).not.toBeInTheDocument();

    shouldFail = false;
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('1234')).toBeInTheDocument();
  });

  it('AC-040 (US-004): clicking Edit icon navigates to /entitlements/1234-RTP/edit', async () => {
    const user = userEvent.setup();
    renderDirectory();
    await screen.findByText('1234');

    await user.click(screen.getByRole('button', { name: 'Edit entitlement 1234-RTP' }));
    expect(await screen.findByText('Edit Entitlement Route')).toBeInTheDocument();
  });

  it('AC-041 (US-004) AC-075 AC-076 (US-008): checks a row and restores focus on close', async () => {
    const user = userEvent.setup();
    renderDirectory();
    await screen.findByText('8901');

    const checkBtn = screen.getByRole('button', { name: 'Check entitlement 8901-RTP' });
    const row = checkBtn.closest('tr');
    await user.click(checkBtn);
    expect(row).toHaveClass('Mui-selected');

    const dialog = await screen.findByRole('dialog', { name: /check entitlement/i });
    expect(within(dialog).getByLabelText(/account #/i)).toHaveValue('8901');
    expect(within(dialog).getByText('RTP')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/amount/i)).toHaveValue('');

    await user.type(within(dialog).getByLabelText(/amount/i), '100');
    await user.click(within(dialog).getByRole('button', { name: /^check$/i }));
    expect(await within(dialog).findByRole('status')).toHaveTextContent('Transaction entitled');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(checkBtn).toHaveFocus();
    expect(row).not.toHaveClass('Mui-selected');
  });

  it('US-008 AC-082: closing a check preserves directory search and sorting', async () => {
    const user = userEvent.setup();
    renderDirectory();
    await screen.findByText('1234');
    const search = screen.getByPlaceholderText('Search account or client');
    await user.type(search, '1234{Enter}');
    const clientHeader = screen.getByRole('button', { name: /Client/ });
    await user.click(clientHeader);
    const trigger = await screen.findByRole('button', { name: 'Check entitlement 1234-RTP' });
    await user.click(trigger);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(search).toHaveValue('1234');
    expect(screen.queryByText('8901')).not.toBeInTheDocument();
    expect(clientHeader.closest('th')).toHaveAttribute('aria-sort', 'descending');
  });
});
