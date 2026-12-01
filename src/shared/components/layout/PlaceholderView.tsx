import { Paper, Typography } from '@mui/material';
import { CES_TOKENS } from '../../theme/theme';

/**
 * Props for {@link PlaceholderView}.
 */
export interface PlaceholderViewProps {
  title: string;
  description: string;
}

/**
 * Minimal placeholder route view rendered inside {@link AppShell} until feature epics land.
 */
export function PlaceholderView({ title, description }: PlaceholderViewProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: '12px',
        border: `1px solid ${CES_TOKENS.borderSubtle}`,
        boxShadow: CES_TOKENS.shadowCard,
      }}
    >
      <Typography variant="h1" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body1" color="text.secondary">
        {description}
      </Typography>
    </Paper>
  );
}
