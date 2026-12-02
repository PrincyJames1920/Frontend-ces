import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { useAuth } from '../../auth/context/AuthContext';
import { CheckEntitlementModal } from '../../entitlement-check/components/CheckEntitlementModal';
import { useClientsQuery, useEntitlementsQuery } from '../hooks/useEntitlements';
import type {
  EntitlementResponse,
  EntitlementSortField,
  SortDirection,
} from '../types/entitlement.types';
import { DirectoryPagination } from './DirectoryPagination';
import { EntitlementTable } from './EntitlementTable';
import { FilterPopover, type DirectoryFilters } from './FilterPopover';

const DEFAULT_FILTERS: DirectoryFilters = {
  client: '',
  channel: '',
  paymentType: '',
};

const PAGE_SIZE = 10;

/**
 * Entitlements directory screen (`/entitlements`) providing search, held-client
 * filtering, 9-column sorting, numbered paging, Edit navigation, and Check modal trigger.
 */
export function EntitlementsDirectoryView() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filters, setFilters] = useState<DirectoryFilters>(DEFAULT_FILTERS);
  const [sortField, setSortField] = useState<EntitlementSortField>('client');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(0);

  const [filterOpen, setFilterOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  const [checkTarget, setCheckTarget] = useState<{
    accountNumber: string;
    paymentType: string;
  } | null>(null);

  const queryParams = useMemo(
    () => ({
      search: appliedSearch || undefined,
      client: filters.client || undefined,
      channel: filters.channel || undefined,
      paymentType: filters.paymentType || undefined,
      sort: `${sortField},${sortDirection}`,
      page,
      size: PAGE_SIZE,
    }),
    [appliedSearch, filters, sortField, sortDirection, page],
  );

  const { data, isLoading, isFetching, isError, error } = useEntitlementsQuery(queryParams);
  const { data: allClients = [] } = useClientsQuery();

  const heldClientsList = useMemo(() => {
    const held = user?.heldClients ?? [];
    if (held.length === 0) {
      return [];
    }
    return allClients.filter((c) => held.includes(c.clientName) || held.includes(c.clientId));
  }, [allClients, user?.heldClients]);

  const hasActiveFilters = Boolean(filters.client || filters.channel || filters.paymentType);

  function handleSearchSubmit() {
    setAppliedSearch(searchInput.trim());
    setPage(0);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSearchSubmit();
    }
  }

  function handleApplyFilters(nextFilters: DirectoryFilters) {
    setFilters(nextFilters);
    setPage(0);
  }

  function handleClearPopoverFilters() {
    setFilters(DEFAULT_FILTERS);
    setPage(0);
  }

  function handleClearAllFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setFilters(DEFAULT_FILTERS);
    setPage(0);
  }

  function handleSortChange(field: EntitlementSortField) {
    if (field === sortField) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setPage(0);
  }

  function handleEdit(entitlement: EntitlementResponse) {
    navigate(`/entitlements/${entitlement.id}/edit`);
  }

  function handleCheck(entitlement: EntitlementResponse) {
    setCheckTarget({
      accountNumber: entitlement.accountNumber,
      paymentType: entitlement.paymentType,
    });
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h1">Entitlements</Typography>
        <Button
          type="button"
          variant="contained"
          color="primary"
          onClick={() => navigate('/entitlements/new')}
          sx={{ height: 36 }}
        >
          + Create Entitlement
        </Button>
      </Box>

      <Card
        elevation={0}
        sx={{
          borderRadius: '12px',
          border: `1px solid ${CES_TOKENS.borderSubtle}`,
          boxShadow: CES_TOKENS.shadowCard,
          backgroundColor: CES_TOKENS.surfaceCard,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            p: 2,
            borderBottom: `1px solid ${CES_TOKENS.borderSubtle}`,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <TextField
            size="small"
            placeholder="Search account or client"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            inputProps={{ 'aria-label': 'Search account or client' }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <IconButton
                    type="button"
                    size="small"
                    aria-label="Search"
                    onClick={handleSearchSubmit}
                    edge="start"
                    sx={{ color: CES_TOKENS.textSecondary }}
                  >
                    <SearchRoundedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{
              width: 300,
              '& .MuiOutlinedInput-root': {
                height: 36,
                borderRadius: '6px',
              },
            }}
          />

          <IconButton
            ref={filterButtonRef}
            type="button"
            aria-label="Filters"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((prev) => !prev)}
            sx={{
              width: 36,
              height: 36,
              borderRadius: '6px',
              border: `1px solid ${CES_TOKENS.borderDefault}`,
              color: hasActiveFilters ? CES_TOKENS.brandPrimary : CES_TOKENS.textSecondary,
              '&:hover': {
                color: CES_TOKENS.brandPrimary,
                backgroundColor: CES_TOKENS.surfaceSubtle,
              },
            }}
          >
            <Badge variant="dot" color="primary" invisible={!hasActiveFilters}>
              <FilterListRoundedIcon fontSize="small" />
            </Badge>
          </IconButton>
        </Box>

        {isError && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error instanceof Error ? error.message : 'Failed to load entitlements'}
          </Alert>
        )}

        <EntitlementTable
          rows={data?.content ?? []}
          isLoading={isLoading}
          isFetching={isFetching}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          onEdit={handleEdit}
          onCheck={handleCheck}
          onClearAllFilters={handleClearAllFilters}
        />

        <DirectoryPagination
          page={data?.number ?? page}
          totalPages={data?.totalPages ?? 0}
          onPageChange={setPage}
        />
      </Card>

      <FilterPopover
        open={filterOpen}
        anchorEl={filterButtonRef.current}
        clients={heldClientsList}
        appliedFilters={filters}
        onClose={() => setFilterOpen(false)}
        onApply={handleApplyFilters}
        onClear={handleClearPopoverFilters}
      />

      <CheckEntitlementModal
        open={Boolean(checkTarget)}
        accountNumber={checkTarget?.accountNumber ?? ''}
        paymentType={checkTarget?.paymentType ?? ''}
        onClose={() => setCheckTarget(null)}
      />
    </Box>
  );
}
