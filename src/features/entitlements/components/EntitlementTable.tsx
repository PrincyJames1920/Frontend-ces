import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
} from '@mui/material';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { formatCurrency } from '../../../shared/utils/formatters';
import type {
  EntitlementResponse,
  EntitlementSortField,
  SortDirection,
} from '../types/entitlement.types';

/**
 * Props for {@link EntitlementTable}.
 */
export interface EntitlementTableProps {
  rows: EntitlementResponse[];
  isLoading: boolean;
  isFetching: boolean;
  sortField: EntitlementSortField;
  sortDirection: SortDirection;
  onSortChange: (field: EntitlementSortField) => void;
  onEdit: (entitlement: EntitlementResponse) => void;
  onCheck: (entitlement: EntitlementResponse, trigger: HTMLElement) => void;
  selectedCheckId: string | null;
  onClearAllFilters: () => void;
}

interface ColumnDef {
  field: EntitlementSortField;
  label: string;
}

const SORTABLE_COLUMNS: ColumnDef[] = [
  { field: 'client', label: 'Client' },
  { field: 'accountNumber', label: 'Account' },
  { field: 'channel', label: 'Channel' },
  { field: 'productEligibility', label: 'Product Eligibility' },
  { field: 'paymentType', label: 'Payment Type' },
  { field: 'perTxnLimit', label: 'Per Transaction Limit' },
  { field: 'dailyLimit', label: 'Daily limit' },
  { field: 'deploymentId', label: 'Deployment' },
];

/**
 * 9-column sortable entitlements directory table with USD formatting,
 * deployment badges, Edit/Check row actions, and empty state (AC-035..AC-041).
 */
export function EntitlementTable({
  rows,
  isLoading,
  isFetching,
  sortField,
  sortDirection,
  onSortChange,
  onEdit,
  onCheck,
  selectedCheckId,
  onClearAllFilters,
}: EntitlementTableProps) {
  return (
    <TableContainer sx={{ position: 'relative' }}>
      {isFetching && !isLoading && (
        <LinearProgress
          aria-label="Refreshing entitlements"
          sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2 }}
        />
      )}

      <Table aria-label="Entitlements directory">
        <TableHead>
          <TableRow sx={{ height: 40 }}>
            {SORTABLE_COLUMNS.map((column) => {
              const active = sortField === column.field;
              return (
                <TableCell
                  key={column.field}
                  sortDirection={active ? sortDirection : false}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  <TableSortLabel
                    active={active}
                    direction={active ? sortDirection : 'asc'}
                    onClick={() => onSortChange(column.field)}
                  >
                    {column.label}
                  </TableSortLabel>
                </TableCell>
              );
            })}
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              Actions
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={9} sx={{ height: 160, textAlign: 'center' }}>
                <CircularProgress size={32} aria-label="Loading entitlements" />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} sx={{ height: 160, textAlign: 'center' }}>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ color: CES_TOKENS.textSecondary, fontWeight: 500 }}
                  >
                    No entitlements found
                  </Typography>
                  <Button type="button" variant="text" onClick={onClearAllFilters}>
                    Clear all filters
                  </Button>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                hover
                selected={row.id === selectedCheckId}
                sx={{
                  height: 48,
                  '&.Mui-selected, &.Mui-selected:hover': {
                    backgroundColor: CES_TOKENS.brandPrimary,
                    '& .MuiTableCell-body, & .MuiIconButton-root': {
                      color: '#FFFFFF',
                    },
                  },
                  '& .MuiTableCell-body': {
                    borderBottom: `1px solid ${CES_TOKENS.statusDisabledBg}`,
                    py: 1,
                    px: 2,
                  },
                }}
              >
                <TableCell>{row.client}</TableCell>
                <TableCell>{row.accountNumber}</TableCell>
                <TableCell>{row.channel}</TableCell>
                <TableCell>
                  {row.productEligibility.length > 0 ? (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {row.productEligibility.map((product, index) => (
                        <Chip
                          key={`${product}-${index}`}
                          label={product}
                          size="small"
                          sx={{
                            backgroundColor: CES_TOKENS.brandPrimarySubtle,
                            color: CES_TOKENS.brandPrimary,
                            fontWeight: 500,
                            fontSize: '0.75rem',
                          }}
                        />
                      ))}
                    </Box>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>{row.paymentType}</TableCell>
                <TableCell>{formatCurrency(row.perTxnLimit)}</TableCell>
                <TableCell>{formatCurrency(row.dailyLimit)}</TableCell>
                <TableCell>
                  {row.deploymentId ? (
                    <Chip
                      label={row.deploymentId}
                      size="small"
                      sx={{
                        borderRadius: '4px',
                        backgroundColor: CES_TOKENS.statusDisabledBg,
                        color: CES_TOKENS.textPrimary,
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                      }}
                    />
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title="Edit Entitlement">
                    <IconButton
                      type="button"
                      size="small"
                      aria-label={`Edit entitlement ${row.id}`}
                      onClick={() => onEdit(row)}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '4px',
                        color: CES_TOKENS.textSecondary,
                        '&:hover': {
                          color: CES_TOKENS.brandPrimary,
                          backgroundColor: CES_TOKENS.statusDisabledBg,
                        },
                      }}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Check Entitlement">
                    <IconButton
                      type="button"
                      size="small"
                      aria-label={`Check entitlement ${row.id}`}
                      onClick={(event) => onCheck(row, event.currentTarget)}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '4px',
                        color: CES_TOKENS.textSecondary,
                        '&:hover': {
                          color: '#0B7A07',
                          backgroundColor: CES_TOKENS.statusDisabledBg,
                        },
                      }}
                    >
                      <ShieldOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
