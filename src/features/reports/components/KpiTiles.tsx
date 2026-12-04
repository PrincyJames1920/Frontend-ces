import { Box, Typography } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { CES_TOKENS } from '../../../shared/theme/theme';
import type { ReportMetrics } from '../types/reports.types';

interface KpiTilesProps {
  metrics: ReportMetrics;
}

interface TileDefinition {
  label: string;
  value: number;
  accent: string;
  background: string;
}

/**
 * Four summary tiles for the Audit & Reports screen: Checks run, Allowed, Denied, Limit changes.
 */
export function KpiTiles({ metrics }: KpiTilesProps) {
  const tiles: TileDefinition[] = [
    {
      label: 'Checks run',
      value: metrics.totalChecks,
      accent: CES_TOKENS.reports.checks,
      background: CES_TOKENS.reports.checksBg,
    },
    {
      label: 'Allowed',
      value: metrics.allowed,
      accent: CES_TOKENS.reports.allowed,
      background: CES_TOKENS.reports.allowedBg,
    },
    {
      label: 'Denied',
      value: metrics.denied,
      accent: CES_TOKENS.reports.denied,
      background: CES_TOKENS.reports.deniedBg,
    },
    {
      label: 'Limit changes',
      value: metrics.limitChanges,
      accent: CES_TOKENS.reports.changes,
      background: CES_TOKENS.reports.changesBg,
    },
  ];

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
        gap: 2,
      }}
    >
      {tiles.map((tile) => (
        <Box
          key={tile.label}
          sx={{
            p: 2.5,
            borderRadius: '12px',
            border: `1px solid ${tile.accent}`,
            backgroundColor: tile.background,
            boxShadow: CES_TOKENS.shadowCard,
            position: 'relative',
          }}
        >
          <TrendingUpIcon
            aria-hidden="true"
            sx={{ position: 'absolute', top: 12, right: 12, fontSize: 18, color: tile.accent }}
          />
          <Typography
            component="p"
            sx={{
              fontSize: '1.75rem',
              fontWeight: 700,
              lineHeight: 1.2,
              color: CES_TOKENS.textPrimary,
            }}
          >
            {tile.value.toLocaleString('en-US')}
          </Typography>
          <Typography component="p" sx={{ mt: 0.5, fontWeight: 600, color: tile.accent }}>
            {tile.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
