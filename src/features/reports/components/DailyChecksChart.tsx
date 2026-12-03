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

const dayLabelFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});
const weekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

/**
 * Formats a `yyyy-MM-dd` calendar date as a short label without timezone shifts.
 */
function formatDayLabel(isoDate: string, weekday = false): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return (weekday ? weekdayFormatter : dayLabelFormatter).format(new Date(year, month - 1, day));
}

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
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
      <Typography component="h2" sx={{ mb: 1.5, fontSize: 13, fontWeight: 500 }}>
        Entitlement Checks per day
      </Typography>

      <Box
        aria-hidden="true"
        sx={{
          width: '100%',
          minWidth: 0,
          height: 336,
          boxSizing: 'border-box',
          p: 2,
          border: `1px solid ${CES_TOKENS.borderSubtle}`,
          borderRadius: '4px',
          backgroundColor: CES_TOKENS.surfaceCard,
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            maxBarSize={28}
            margin={{ top: 28, right: 16, bottom: 40, left: 8 }}
          >
            <CartesianGrid vertical={false} stroke={CES_TOKENS.borderSubtle} />
            <XAxis
              dataKey="date"
              tickFormatter={(date: string) => formatDayLabel(date, dailyChecks.length <= 7)}
              tick={{ fill: CES_TOKENS.textSecondary, fontSize: 12 }}
            />
            <YAxis
              width={40}
              allowDecimals={false}
              domain={[0, 'auto']}
              tick={{ fill: CES_TOKENS.textSecondary, fontSize: 12 }}
            />
            <Tooltip
              labelFormatter={(date) => formatDayLabel(String(date))}
              cursor={{ fill: CES_TOKENS.surfaceSubtle }}
            />
            <Legend
              verticalAlign="bottom"
              align="left"
              iconType="square"
              iconSize={10}
              wrapperStyle={{ bottom: 0, fontSize: 12 }}
              formatter={(value: string) => (
                <span style={{ color: CES_TOKENS.textPrimary }}>{value}</span>
              )}
            />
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

      <Box sx={visuallyHidden}>
        <table>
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
        </table>
      </Box>
    </Box>
  );
}
