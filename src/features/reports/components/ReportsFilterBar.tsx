import type { FormEvent } from 'react';
import { Box, Button, IconButton, MenuItem, TextField } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import type { ClientResponse } from '../../entitlements/types/entitlement.types';
import { CES_TOKENS } from '../../../shared/theme/theme';
import type { ReportDateRange, ReportEventType, ReportFilters } from '../types/reports.types';

const DATE_RANGE_OPTIONS: { value: ReportDateRange; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: 'today', label: 'Today' },
  { value: '30d', label: 'Last 30 days' },
];

const EVENT_TYPE_OPTIONS: { value: ReportEventType | ''; label: string }[] = [
  { value: '', label: 'All events' },
  { value: 'SIGN_IN', label: 'Sign in' },
  { value: 'SIGN_OUT', label: 'Sign out' },
  { value: 'CHECK', label: 'Check' },
  { value: 'CREATE', label: 'Create' },
  { value: 'EDIT', label: 'Edit' },
];

// Fields are 36px with a 4px radius. Labels are `hidden` so they never render above the inputs; their text still
// provides the accessible name through aria-labelledby.
const fieldSx = {
  flex: '1 1 160px',
  minWidth: 0,
  '& .MuiOutlinedInput-root': {
    height: 36,
    borderRadius: '4px',
    fontSize: 13,
    backgroundColor: CES_TOKENS.surfaceCard,
    color: CES_TOKENS.textPrimary,
    '& fieldset': { borderColor: CES_TOKENS.borderDefault },
    '&:hover fieldset': { borderColor: CES_TOKENS.textSecondary },
    '&.Mui-focused fieldset': { borderColor: CES_TOKENS.brandPrimary },
  },
  '& .MuiSelect-select, & .MuiOutlinedInput-input': {
    display: 'flex',
    alignItems: 'center',
    height: '100%',
    py: 0,
    boxSizing: 'border-box',
  },
  '& input::placeholder': { color: CES_TOKENS.textMuted, opacity: 1 },
} as const;

function placeholder(text: string) {
  return (
    <Box component="span" sx={{ color: CES_TOKENS.textMuted }}>
      {text}
    </Box>
  );
}

interface ReportsFilterBarProps {
  filters: ReportFilters;
  clients: ClientResponse[];
  onChange: (patch: Partial<ReportFilters>) => void;
  onSearch: () => void;
}

/**
 * Filter strip for the Audit & Reports screen. Client, Account # and Event Type start empty and show
 * placeholders. Edits only update the draft; Search or Enter applies them.
 */
export function ReportsFilterBar({ filters, clients, onChange, onSearch }: ReportsFilterBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch();
  }

  const clientNames = clients
    .map((client) => client.clientName)
    .filter((name): name is string => Boolean(name));

  return (
    <Box
      component="form"
      role="search"
      aria-label="Audit report filters"
      onSubmit={handleSubmit}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 2,
        '@media (min-width:1000px)': {
          display: 'grid',
          gridTemplateColumns: '36px repeat(4, minmax(0, 1fr)) 108px',
        },
      }}
    >
      <IconButton
        aria-label="More filters"
        sx={{
          width: 36,
          height: 36,
          borderRadius: '4px',
          border: `1px solid ${CES_TOKENS.borderDefault}`,
          backgroundColor: CES_TOKENS.brandPrimarySubtle,
          color: CES_TOKENS.textSecondary,
        }}
      >
        <TuneIcon fontSize="small" />
      </IconButton>

      <span id="reports-date-range-label" hidden>
        Date Range
      </span>
      <TextField
        select
        id="reports-date-range"
        size="small"
        value={filters.dateRange}
        SelectProps={{ labelId: 'reports-date-range-label' }}
        onChange={(e) => onChange({ dateRange: e.target.value as ReportDateRange })}
        sx={fieldSx}
      >
        {DATE_RANGE_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <span id="reports-client-label" hidden>
        Client
      </span>
      <TextField
        select
        id="reports-client"
        size="small"
        value={filters.client}
        SelectProps={{
          labelId: 'reports-client-label',
          displayEmpty: true,
          renderValue: (selected) => (selected ? String(selected) : placeholder('Client')),
        }}
        onChange={(e) => onChange({ client: e.target.value })}
        sx={fieldSx}
      >
        <MenuItem value="">All clients</MenuItem>
        {clientNames.map((name) => (
          <MenuItem key={name} value={name}>
            {name}
          </MenuItem>
        ))}
      </TextField>

      <span id="reports-account-label" hidden>
        Account #
      </span>
      <TextField
        id="reports-account"
        size="small"
        value={filters.account}
        placeholder="Account #"
        onChange={(e) => onChange({ account: e.target.value.replace(/\D/g, '') })}
        inputProps={{
          inputMode: 'numeric',
          pattern: '[0-9]*',
          'aria-labelledby': 'reports-account-label',
        }}
        sx={fieldSx}
      />

      <span id="reports-event-type-label" hidden>
        Event Type
      </span>
      <TextField
        select
        id="reports-event-type"
        size="small"
        value={filters.eventType}
        SelectProps={{
          labelId: 'reports-event-type-label',
          displayEmpty: true,
          renderValue: (selected) =>
            selected
              ? (EVENT_TYPE_OPTIONS.find((option) => option.value === selected)?.label ?? '')
              : placeholder('Event Type'),
        }}
        onChange={(e) => onChange({ eventType: e.target.value as ReportEventType | '' })}
        sx={fieldSx}
      >
        {EVENT_TYPE_OPTIONS.map((option) => (
          <MenuItem key={option.label} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <Button
        type="submit"
        variant="outlined"
        color="primary"
        sx={{
          height: 36,
          borderRadius: '4px',
          fontSize: 13,
          px: 2.5,
          textTransform: 'none',
        }}
      >
        Search
      </Button>
    </Box>
  );
}
