import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/App';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../shared/api/httpClient';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { mockReportResponse } from '../../../test/handlers';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';

const REQUEST_WITHOUT_QUERY = '';

function renderReports() {
  window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-token');
  return renderWithProviders(<AppRoutes />, { initialEntries: ['/reports'] });
}

function recordReportRequests(): string[] {
  const requested: string[] = [];
  server.use(
    http.get('/api/v1/reports', ({ request }) => {
      requested.push(new URL(request.url).search.slice(1));
      return HttpResponse.json(mockReportResponse);
    }),
  );
  return requested;
}

describe('Audit & Reports dashboard (US-010)', () => {
  it('AC-093 (US-010): /reports highlights the Audit & Reports nav item and shows the title', async () => {
    renderReports();

    expect(await screen.findByRole('heading', { name: 'Audit & Reports' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Audit & Reports' })).toHaveClass('Mui-selected');
    expect(screen.queryByText('Coming soon', { selector: 'h1, h2' })).not.toBeInTheDocument();
  });

  it('AC-094 (US-010): filter bar shows Date Range, Client, Account #, Event Type, and Search in order', async () => {
    renderReports();
    const form = await screen.findByRole('search', { name: 'Audit report filters' });
    const dateRange = within(form).getByRole('combobox', { name: 'Date Range' });
    const client = within(form).getByRole('combobox', { name: 'Client' });
    const account = within(form).getByLabelText('Account #');
    const eventType = within(form).getByRole('combobox', { name: 'Event Type' });
    const search = within(form).getByRole('button', { name: 'Search' });

    expect(within(form).getByRole('button', { name: 'More filters' })).toBeInTheDocument();
    expect(dateRange).toHaveTextContent('Last 7 days');
    expect(client).toHaveTextContent('Client');
    expect(eventType).toHaveTextContent('Event Type');
    expect(account).toHaveValue('');
    expect(account).toHaveAttribute('inputmode', 'numeric');

    const inOrder = [dateRange, client, account, eventType, search];
    for (let i = 0; i < inOrder.length - 1; i += 1) {
      expect(
        inOrder[i].compareDocumentPosition(inOrder[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('AC-094 (US-010): filters start empty with no floating labels and the mount request sends no filter params', async () => {
    const requested = recordReportRequests();
    renderReports();
    await screen.findByRole('heading', { name: 'Audit & Reports' });

    expect(requested).toEqual([REQUEST_WITHOUT_QUERY]);
    expect(screen.getByLabelText('Account #')).toHaveValue('');
    expect(screen.queryByText('All clients')).not.toBeInTheDocument();
    expect(screen.queryByText('All events')).not.toBeInTheDocument();
  });

  it('AC-095 (US-010): edits send nothing until Search, and Search and Enter send the static request with no query string', async () => {
    const user = userEvent.setup();
    const requested = recordReportRequests();
    renderReports();
    await screen.findByRole('heading', { name: 'Audit & Reports' });
    expect(requested).toEqual([REQUEST_WITHOUT_QUERY]);

    const account = screen.getByLabelText('Account #');
    await user.type(account, '12ab34');
    expect(account).toHaveValue('1234');
    await user.click(screen.getByRole('combobox', { name: 'Date Range' }));
    await user.click(await screen.findByRole('option', { name: 'Today' }));
    expect(requested).toHaveLength(1);

    await user.click(screen.getByRole('combobox', { name: 'Event Type' }));
    await user.click(await screen.findByRole('option', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(requested).toHaveLength(2));
    expect(requested[1]).toBe(REQUEST_WITHOUT_QUERY);

    await user.click(account);
    await user.type(account, '{Enter}');
    await waitFor(() => expect(requested).toHaveLength(3));
    expect(requested[2]).toBe(REQUEST_WITHOUT_QUERY);
  }, 20000);

  it('AC-096 (US-010): renders four KPI tiles with the mapped metric values', async () => {
    renderReports();

    expect(await screen.findByText('Checks run')).toBeInTheDocument();
    expect(screen.getByText('1,284')).toBeInTheDocument();
    expect(screen.getByText('1,190')).toBeInTheDocument();
    expect(screen.getByText('94')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
    expect(screen.getAllByText('Allowed').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Denied').length).toBeGreaterThan(0);
    expect(screen.getByText('Limit changes')).toBeInTheDocument();
  });

  it('AC-097 (US-010): chart has a title and a text alternative table with the daily counts', async () => {
    renderReports();

    const heading = await screen.findByRole('heading', { name: 'Entitlement Checks per day' });
    const chartFrame = heading.nextElementSibling;
    expect(chartFrame).toHaveAttribute('aria-hidden', 'true');
    expect(chartFrame).toHaveStyle({ borderRadius: '4px' });
    const table = screen.getByRole('table', { name: 'Entitlement checks per day' });
    expect(table.parentElement).toHaveStyle({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
    });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText('150')).toBeInTheDocument();
    expect(within(rows[1]).getByText('10')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Dec 1, 2026')).toBeInTheDocument();
  });

  it('AC-098 (US-010): audit table shows Time, User, Action, Result columns and newest-first rows', async () => {
    renderReports();

    const table = await screen.findByRole('table', { name: 'Audit trail' });
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent?.trim());
    expect(headers).toEqual(['Time', 'User', 'Action', 'Result']);

    const bodyRows = within(table).getAllByRole('row').slice(1);
    expect(bodyRows).toHaveLength(3);
    expect(within(bodyRows[0]).getByText('Check 1234')).toBeInTheDocument();
    expect(within(bodyRows[2]).getByText('Check 9999')).toBeInTheDocument();
  });

  it('keeps the audit scroll region keyboard-focusable with its scrollbar hidden', async () => {
    renderReports();

    const region = await screen.findByRole('region', { name: 'Scrollable Audit Trail' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toHaveStyle({ overflow: 'auto', scrollbarWidth: 'none' });
    expect(region.parentElement).toHaveStyle({ paddingBottom: '28px' });
    region.focus();
    expect(region).toHaveFocus();
    expect(within(region).getByRole('table', { name: 'Audit trail' })).toBeInTheDocument();
  });

  it('keeps the audit heading outside the scroll region and the table headers sticky', async () => {
    renderReports();

    const region = await screen.findByRole('region', { name: 'Scrollable Audit Trail' });
    const heading = screen.getByRole('heading', { name: 'Audit Trail' });
    expect(region).not.toContainElement(heading);
    expect(within(region).getByRole('columnheader', { name: 'Time' })).toHaveClass(
      'MuiTableCell-stickyHeader',
    );
  });

  it('AC-099 (US-010): timestamps render as local MMM d, HH:mm', async () => {
    renderReports();

    const table = await screen.findByRole('table', { name: 'Audit trail' });
    const timeCells = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0].textContent ?? '');
    timeCells.forEach((text) => expect(text).toMatch(/^[A-Z][a-z]{2} \d{1,2}, \d{2}:\d{2}$/));
  });

  it('AC-100 (US-010): result text colours map Allowed/Success green, Denied/Failed red, others neutral', async () => {
    renderReports();

    const table = await screen.findByRole('table', { name: 'Audit trail' });
    expect(within(table).getByText('Allowed')).toHaveStyle({
      color: CES_TOKENS.decisionAllowedText,
    });
    expect(within(table).getByText('Denied')).toHaveStyle({ color: CES_TOKENS.decisionDeniedText });
    expect(within(table).getByText('Saved')).toHaveStyle({ color: CES_TOKENS.textPrimary });
  });

  it('AC-101 (US-010): Export CSV and Export PDF show only a Coming soon toast', async () => {
    const user = userEvent.setup();
    renderReports();
    await screen.findByRole('heading', { name: 'Audit & Reports' });

    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Export PDF' }));
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();
  });

  it('AC-102 (US-010): Observability shows a Coming soon toast and carries the accessible description', async () => {
    const user = userEvent.setup();
    renderReports();
    const button = await screen.findByRole('button', { name: 'Observability Dashboard' });
    expect(button).toHaveAccessibleDescription('NewRelic observability dashboard placeholder');

    await user.click(button);
    expect(await screen.findByText('Coming soon')).toBeInTheDocument();
  });

  it('AC-095 (US-010): a 500 response hides data, shows the error with Retry, and Retry refetches', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get('/api/v1/reports', () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { title: 'Boom', detail: 'Reports unavailable' },
            { status: 500 },
          );
        }
        return HttpResponse.json(mockReportResponse);
      }),
    );
    renderReports();

    expect(await screen.findByText('Reports unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Checks run')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Checks run')).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it('AC-095 (US-010): a 400 response shows the server detail as an error', async () => {
    server.use(
      http.get('/api/v1/reports', () =>
        HttpResponse.json({ title: 'Bad Request', detail: 'Invalid dateRange' }, { status: 400 }),
      ),
    );
    renderReports();

    expect(await screen.findByText('Invalid dateRange')).toBeInTheDocument();
  });

  it('AC-098 (US-010): empty audit log shows the empty row and no load more button', async () => {
    server.use(
      http.get('/api/v1/reports', () =>
        HttpResponse.json({
          ...mockReportResponse,
          auditLog: [],
          auditLogTotalElements: 0,
          dailyChecks: [{ date: '2026-12-01', allowedCount: 0, deniedCount: 0 }],
        }),
      ),
    );
    renderReports();

    expect(await screen.findByText('No audit events found')).toBeInTheDocument();
    expect(screen.getByText('No checks in this period')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });
});
