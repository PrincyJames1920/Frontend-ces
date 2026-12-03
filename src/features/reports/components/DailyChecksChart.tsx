import { Box, Typography } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CES_TOKENS } from '../../../shared/theme/theme';
import type { DailyCheck } from '../types/reports.types';
import { PANEL_BODY_HEIGHT } from './AuditTrailTable';

const dayLabelFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/**
 * Formats a `yyyy-MM-dd` calendar date as a short label without timezone shifts.
 */
function formatDayLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return dayLabelFormatter.format(new Date(year, month - 1, day));
}

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

interface DailyChecksChartProps {
  dailyChecks: DailyCheck[];
}

/**
 * Stacked daily bar chart of Allowed and Denied checks, with a screen-reader data table alternative.
 */
export function DailyChecksChart({ dailyChecks }: DailyChecksChartProps) {
  const chartData = dailyChecks.map((day) => ({
    date: day.date,
    label: formatDayLabel(day.date),
    Allowed: day.allowedCount,
    Denied: day.deniedCount,
  }));
  const hasChecks = dailyChecks.some((day) => day.allowedCount + day.deniedCount > 0);

  return (
    <Box>
      <Typography component="h2" variant="h2" sx={{ mb: 1.5 }}>
        Entitlement Checks per day
      </Typography>

      <Box aria-hidden="true" sx={{ width: '100%', minWidth: 0, height: PANEL_BODY_HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 16, right: 16, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke={CES_TOKENS.borderSubtle} />
            <XAxis dataKey="label" tick={{ fill: CES_TOKENS.textSecondary, fontSize: 12 }} />
            <YAxis
              width={40}
              allowDecimals={false}
              domain={[0, 'auto']}
              tick={{ fill: CES_TOKENS.textSecondary, fontSize: 12 }}
            />
            <Tooltip cursor={{ fill: CES_TOKENS.surfaceSubtle }} />
            <Legend verticalAlign="bottom" iconType="square" />
            <Bar
              dataKey="Allowed"
              stackId="checks"
              fill={CES_TOKENS.reports.chartAllowed}
              isAnimationActive={false}
            />
            <Bar
              dataKey="Denied"
              stackId="checks"
              fill={CES_TOKENS.reports.chartDenied}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </Box>

      {!hasChecks && (
        <Typography component="p" sx={{ mt: 1, textAlign: 'center' }}>
          No checks in this period
        </Typography>
      )}

      <Box component="table" sx={visuallyHidden}>
        <caption>Entitlement checks per day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Allowed</th>
            <th scope="col">Denied</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((day) => (
            <tr key={day.date}>
              <td>{day.label}</td>
              <td>{day.Allowed}</td>
              <td>{day.Denied}</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}
