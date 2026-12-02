import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Popover,
  Select,
  Typography,
} from '@mui/material';
import { CES_TOKENS } from '../../../shared/theme/theme';
import type { ClientResponse } from '../types/entitlement.types';

/**
 * Filter criteria managed by {@link FilterPopover}.
 */
export interface DirectoryFilters {
  client: string;
  channel: string;
  paymentType: string;
}

/**
 * Props for {@link FilterPopover}.
 */
export interface FilterPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  clients: ClientResponse[];
  clientsError?: string | null;
  appliedFilters: DirectoryFilters;
  onClose: () => void;
  onApply: (filters: DirectoryFilters) => void;
  onClear: () => void;
}

const EMPTY_FILTERS: DirectoryFilters = {
  client: '',
  channel: '',
  paymentType: '',
};

/**
 * 320px multi-criteria filter popover for Client, Channel (cascading from Client),
 * and Payment Type (`All`, `RTP`) with `Clear Filters` and `Apply` actions (AC-034).
 */
export function FilterPopover({
  open,
  anchorEl,
  clients,
  clientsError,
  appliedFilters,
  onClose,
  onApply,
  onClear,
}: FilterPopoverProps) {
  const [draft, setDraft] = useState<DirectoryFilters>(appliedFilters);

  useEffect(() => {
    if (open) {
      setDraft(appliedFilters);
    }
  }, [open, appliedFilters]);

  const availableChannels = useMemo(() => {
    if (draft.client) {
      const selected = clients.find(
        (c) => c.clientName === draft.client || c.clientId === draft.client,
      );
      return selected ? selected.channels : [];
    }
    const unique = new Set<string>();
    for (const c of clients) {
      for (const ch of c.channels) {
        unique.add(ch);
      }
    }
    return Array.from(unique);
  }, [clients, draft.client]);

  function handleClientChange(nextClient: string) {
    setDraft((prev) => ({
      ...prev,
      client: nextClient,
      channel: '',
    }));
  }

  function handleClear() {
    setDraft(EMPTY_FILTERS);
    onClear();
    onClose();
  }

  function handleApply() {
    onApply(draft);
    onClose();
  }

  const safeClientValue = clients.some((c) => c.clientName === draft.client) ? draft.client : '';
  const safeChannelValue = availableChannels.includes(draft.channel) ? draft.channel : '';
  const safePaymentTypeValue = draft.paymentType === 'RTP' ? 'RTP' : '';

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      PaperProps={{
        sx: {
          width: 320,
          p: 2.5,
          mt: 1,
          borderRadius: '10px',
          border: `1px solid ${CES_TOKENS.borderSubtle}`,
          boxShadow: CES_TOKENS.shadowDropdown,
        },
      }}
    >
      <Typography
        variant="subtitle1"
        sx={{ fontWeight: 600, color: CES_TOKENS.textPrimary, mb: 1.5 }}
      >
        Filters
      </Typography>
      <Divider sx={{ mb: 2 }} />

      {clientsError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {clientsError}
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <FormControl fullWidth size="small">
          <InputLabel id="filter-client-label" shrink>
            Client
          </InputLabel>
          <Select
            labelId="filter-client-label"
            id="filter-client-select"
            label="Client"
            displayEmpty
            value={safeClientValue}
            onChange={(e) => handleClientChange(e.target.value)}
          >
            <MenuItem value="">All Clients</MenuItem>
            {clients.map((c) => (
              <MenuItem key={c.clientId} value={c.clientName}>
                {c.clientName}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth size="small">
          <InputLabel id="filter-channel-label" shrink>
            Channel
          </InputLabel>
          <Select
            labelId="filter-channel-label"
            id="filter-channel-select"
            label="Channel"
            displayEmpty
            value={safeChannelValue}
            onChange={(e) => setDraft((prev) => ({ ...prev, channel: e.target.value }))}
          >
            <MenuItem value="">All Channels</MenuItem>
            {availableChannels.map((ch) => (
              <MenuItem key={ch} value={ch}>
                {ch}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth size="small">
          <InputLabel id="filter-payment-type-label" shrink>
            Payment Type
          </InputLabel>
          <Select
            labelId="filter-payment-type-label"
            id="filter-payment-type-select"
            label="Payment Type"
            displayEmpty
            value={safePaymentTypeValue}
            onChange={(e) => setDraft((prev) => ({ ...prev, paymentType: e.target.value }))}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="RTP">RTP</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button
          type="button"
          variant="text"
          onClick={handleClear}
          sx={{
            color: CES_TOKENS.textSecondary,
            px: 1,
            '&:hover': { color: CES_TOKENS.textPrimary, backgroundColor: 'transparent' },
          }}
        >
          Clear Filters
        </Button>
        <Button
          type="button"
          variant="contained"
          color="primary"
          onClick={handleApply}
          sx={{ height: 32, px: 2 }}
        >
          Apply
        </Button>
      </Box>
    </Popover>
  );
}
