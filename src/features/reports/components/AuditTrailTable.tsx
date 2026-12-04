import {
  Alert,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { formatAuditTimestamp } from '../../../shared/utils/formatters';
import { CES_TOKENS } from '../../../shared/theme/theme';
import type { AuditLogEntry } from '../types/reports.types';

/** Height of the Audit Trail frame, including its bottom inset. */
export const PANEL_BODY_HEIGHT = 280;

interface AuditTrailTableProps {
  rows: AuditLogEntry[];
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: Error | null;
  onLoadMore: () => void;
}

/**
 * Returns the text colour for an audit result: green for Allowed/Success, red for Denied/Failed, neutral otherwise.
 */
function resultColor(result: string): string {
  const normalized = result.trim().toLowerCase();
  if (normalized === 'allowed' || normalized === 'success') {
    return CES_TOKENS.decisionAllowedText;
  }
  if (normalized === 'denied' || normalized === 'failed') {
    return CES_TOKENS.decisionDeniedText;
  }
  return CES_TOKENS.textPrimary;
}

/**
 * Audit Trail table (Time, User, Action, Result) with newest-first rows and Load more paging.
 */
export function AuditTrailTable({
  rows,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: AuditTrailTableProps) {
  return (
    <Box>
      <Typography component="h2" sx={{ mb: 1.5, fontSize: 13, fontWeight: 500 }}>
        Audit Trail
      </Typography>

      <Box
        sx={{
          height: PANEL_BODY_HEIGHT,
          boxSizing: 'border-box',
          pb: 3.5,
          border: `1px solid ${CES_TOKENS.borderSubtle}`,
          borderRadius: '4px',
          backgroundColor: CES_TOKENS.surfaceCard,
          overflow: 'hidden',
        }}
      >
        <TableContainer
          role="region"
          aria-label="Scrollable Audit Trail"
          tabIndex={0}
          sx={{
            height: '100%',
            overflow: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          <Table size="small" stickyHeader aria-label="Audit trail">
            <TableHead
              sx={{
                '& .MuiTableCell-head': {
                  backgroundColor: CES_TOKENS.surfaceCard,
                  color: CES_TOKENS.textSecondary,
                  fontSize: 12,
                  fontWeight: 400,
                  padding: '16px 12px',
                  whiteSpace: 'nowrap',
                },
              }}
            >
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Result</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                    No audit events found
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id} sx={{ height: 48 }}>
                  <TableCell>
                    <time dateTime={row.timestamp}>{formatAuditTimestamp(row.timestamp)}</time>
                  </TableCell>
                  <TableCell>{row.user}</TableCell>
                  <TableCell>{row.action}</TableCell>
                  <TableCell sx={{ color: resultColor(row.result), fontWeight: 600 }}>
                    {row.result}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {loadMoreError && (
        <Alert
          severity="error"
          sx={{ mt: 2 }}
          action={
            <Button color="inherit" size="small" onClick={onLoadMore}>
              Retry
            </Button>
          }
        >
          {loadMoreError.message || 'Failed to load more audit events'}
        </Alert>
      )}

      {hasMore && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button
            type="button"
            variant="outlined"
            color="primary"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? 'Loading…' : 'Load more'}
          </Button>
        </Box>
      )}
    </Box>
  );
}
