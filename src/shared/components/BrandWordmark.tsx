import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { CES_TOKENS } from '../theme/theme';

/**
 * Props for {@link BrandWordmark}.
 */
export interface BrandWordmarkProps {
  /** Optional route path; when provided, renders the wordmark as a navigation link. */
  to?: string;
}

/**
 * Renders the "CES Entitlements" wordmark with an inline #006EA8 shield/bank SVG emblem.
 */
export function BrandWordmark({ to }: BrandWordmarkProps) {
  const content = (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        component="svg"
        aria-hidden="true"
        viewBox="0 0 28 28"
        sx={{ width: 28, height: 28, flexShrink: 0 }}
      >
        <path
          d="M14 2L4 6.2V13.4C4 19.6 8.3 25.1 14 26.8C19.7 25.1 24 19.6 24 13.4V6.2L14 2Z"
          fill={CES_TOKENS.brandPrimary}
        />
        <path
          d="M9.5 12.2H18.5M10.5 12.2V17.2M14 12.2V17.2M17.5 12.2V17.2M8.8 18.8H19.2"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </Box>
      <Typography
        component="span"
        sx={{
          fontSize: '1.125rem',
          fontWeight: 700,
          color: CES_TOKENS.textPrimary,
          letterSpacing: '-0.01em',
          lineHeight: 1.2,
        }}
      >
        CES Entitlements
      </Typography>
    </Box>
  );

  if (to) {
    return (
      <Box
        component={RouterLink}
        to={to}
        sx={{
          textDecoration: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          borderRadius: 1,
          '&:focus-visible': {
            outline: `2px solid ${CES_TOKENS.brandPrimary}`,
            outlineOffset: 3,
          },
        }}
      >
        {content}
      </Box>
    );
  }

  return content;
}
