import { useEffect, useRef } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { CES_TOKENS } from '../../../shared/theme/theme';

/**
 * Progress phase displayed inside the login card during authentication (PRD-035, AD-16).
 */
export type SignInProgressPhase = 'authenticating' | 'success';

/**
 * Props for {@link SignInProgress}.
 */
export interface SignInProgressProps {
  phase: SignInProgressPhase;
}

/**
 * Displays deterministic sign-in progress states ("Authenticating..." spinner -> green success tick)
 * with polite live-region announcements.
 */
export function SignInProgress({ phase }: SignInProgressProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.focus();
  }, [phase]);

  const isSuccess = phase === 'success';

  return (
    <Box
      ref={containerRef}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        py: 6,
        px: 2,
        outline: 'none',
      }}
    >
      {isSuccess ? (
        <Box
          aria-hidden="true"
          sx={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            backgroundColor: CES_TOKENS.decisionAllowedText,
            boxShadow: `0 0 0 8px ${CES_TOKENS.decisionAllowedRing}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
          }}
        >
          <CheckRoundedIcon sx={{ color: '#FFFFFF', fontSize: 32 }} />
        </Box>
      ) : (
        <CircularProgress
          size={48}
          thickness={4}
          aria-label="Authenticating"
          sx={{ color: CES_TOKENS.brandPrimary, mb: 3 }}
        />
      )}

      <Typography
        variant="h2"
        sx={{
          fontSize: '1.125rem',
          fontWeight: 600,
          color: CES_TOKENS.textPrimary,
          mb: 1,
        }}
      >
        {isSuccess ? 'You are successfully logged in...' : 'Authenticating...'}
      </Typography>

      <Typography
        variant="body1"
        sx={{
          fontSize: '0.875rem',
          color: CES_TOKENS.textSecondary,
        }}
      >
        {isSuccess ? 'Redirecting to Entitlements...' : 'Verifying your organization account'}
      </Typography>
    </Box>
  );
}
