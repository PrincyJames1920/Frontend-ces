import { Alert, Box, Button, Card, Skeleton, Typography } from '@mui/material';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useAuth } from '../../auth/context/AuthContext';
import { useClientsQuery } from '../../entitlements/hooks/useEntitlements';
import type { ClientResponse } from '../../entitlements/types/entitlement.types';
import { useShellContext } from '../../../shared/components/layout/shellContext';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { useReportsQuery } from '../hooks/useReportsQuery';
import { AuditTrailTable } from './AuditTrailTable';
import { DailyChecksChart } from './DailyChecksChart';
import { KpiTiles } from './KpiTiles';
import { ReportsFilterBar } from './ReportsFilterBar';

const OBSERVABILITY_DESCRIPTION_ID = 'reports-observability-description';

const exportButtonSx = {
  height: 36,
  px: 2,
  borderRadius: '4px',
  fontSize: 13,
  fontWeight: 500,
  textTransform: 'none',
  boxShadow: 'none',
  whiteSpace: 'nowrap',
  '&:hover': { boxShadow: 'none' },
} as const;

const cardSx = {
  p: 2.5,
  borderRadius: '12px',
  border: `1px solid ${CES_TOKENS.borderSubtle}`,
  boxShadow: CES_TOKENS.shadowCard,
  backgroundColor: CES_TOKENS.surfaceCard,
} as const;

/**
 * Audit & Reports dashboard (`/reports`). Filters apply only on Apply; tiles, chart, and table all
 * render from the same `GET /api/v1/reports` response.
 */
export function ReportsDashboardView() {
  const { showComingSoon } = useShellContext();
  const { user } = useAuth();
  const {
    draftFilters,
    updateDraft,
    apply,
    data,
    rows,
    hasMore,
    loadMore,
    isLoadingMore,
    loadMoreError,
    isLoading,
    isError,
    error,
    retry,
  } = useReportsQuery();
  const { data: allClients = [] } = useClientsQuery();

  const heldClients = allClients.filter((client: ClientResponse) => {
    const held = user?.heldClients ?? [];
    return (
      (client.clientName !== undefined && held.includes(client.clientName)) ||
      (client.clientId !== undefined && held.includes(client.clientId))
    );
  });

  const observabilityButton = (
    <Box>
      <Button
        type="button"
        variant="contained"
        color="primary"
        fullWidth
        onClick={showComingSoon}
        aria-describedby={OBSERVABILITY_DESCRIPTION_ID}
        sx={{ height: 40, textTransform: 'none' }}
      >
        Observability Dashboard
      </Button>
      <span id={OBSERVABILITY_DESCRIPTION_ID} hidden>
        NewRelic observability dashboard placeholder
      </span>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h1">Audit & Reports</Typography>
          <Typography variant="caption">
            Entitlement checks, allow and deny outcomes, and limit changes
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            type="button"
            variant="contained"
            color="success"
            startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
            onClick={showComingSoon}
            sx={exportButtonSx}
          >
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outlined"
            color="success"
            startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
            onClick={showComingSoon}
            sx={exportButtonSx}
          >
            Export PDF
          </Button>
        </Box>
      </Box>

      <Card elevation={0} sx={cardSx}>
        <ReportsFilterBar
          filters={draftFilters}
          clients={heldClients}
          onChange={updateDraft}
          onSearch={apply}
        />
      </Card>

      {isLoading && (
        <Box
          aria-busy="true"
          aria-live="polite"
          sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <Skeleton variant="rounded" height={112} />
          <Skeleton variant="rounded" height={320} />
          <Skeleton variant="rounded" height={240} />
        </Box>
      )}

      {isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={retry}>
              Retry
            </Button>
          }
        >
          {error instanceof Error ? error.message : 'Failed to load audit reports'}
        </Alert>
      )}

      {data && !isError && (
        <>
          <KpiTiles metrics={data.metrics} />

          <Box
            sx={{
              display: 'grid',
              gap: 2.5,
              gridTemplateColumns: 'minmax(0, 1fr)',
              '@media (min-width:1000px)': { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' },
            }}
          >
            <Card elevation={0} sx={{ ...cardSx, minWidth: 0, overflow: 'hidden' }}>
              <DailyChecksChart dailyChecks={data.dailyChecks} />
            </Card>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <Card elevation={0} sx={{ ...cardSx, minWidth: 0 }}>
                <AuditTrailTable
                  rows={rows}
                  hasMore={hasMore}
                  isLoadingMore={isLoadingMore}
                  loadMoreError={loadMoreError}
                  onLoadMore={loadMore}
                />
              </Card>
              {observabilityButton}
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
}
