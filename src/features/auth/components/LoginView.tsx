import { Box, Typography } from '@mui/material';
import { Navigate } from 'react-router-dom';
import { BrandWordmark } from '../../../shared/components/BrandWordmark';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { useAuth } from '../context/AuthContext';
import { LoginForm } from './LoginForm';

/**
 * Two-panel desktop authentication view (`#login`).
 * Redirects authenticated users deterministically to `/entitlements`.
 */
export function LoginView() {
  const { isAuthenticated, isHydrating } = useAuth();

  if (!isHydrating && isAuthenticated) {
    return <Navigate to="/entitlements" replace />;
  }

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        backgroundColor: CES_TOKENS.canvasBackground,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
      }}
    >
      <Box sx={{ width: 1040, maxWidth: '100%', mb: 4 }}>
        <BrandWordmark variant="lockup" />
      </Box>

      <Box
        sx={{
          width: 1040,
          maxWidth: '100%',
          minHeight: 600,
          borderRadius: '12px',
          boxShadow: CES_TOKENS.shadowCard,
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          backgroundColor: CES_TOKENS.surfaceCard,
        }}
      >
        <Box sx={{ p: 5, backgroundColor: CES_TOKENS.surfaceCard }}>
          <LoginForm />
        </Box>

        <Box
          sx={{
            p: 5,
            backgroundColor: CES_TOKENS.sidebarBackground,
            borderLeft: `1px solid ${CES_TOKENS.sidebarBorder}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <Box
            component="svg"
            aria-hidden="true"
            viewBox="0 0 220 180"
            sx={{ width: 220, height: 180, mb: 3 }}
          >
            <circle cx="110" cy="90" r="76" fill="#E0F2FE" />
            <circle cx="110" cy="90" r="54" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
            <path
              d="M110 46L74 61.5V88C74 110.5 89.4 130.7 110 137C130.6 130.7 146 110.5 146 88V61.5L110 46Z"
              fill={CES_TOKENS.brandPrimary}
            />
            <path
              d="M97 92L106 101L125 81"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Box>

          <Typography
            variant="h2"
            sx={{
              fontSize: '1.25rem',
              fontWeight: 600,
              color: CES_TOKENS.textPrimary,
              maxWidth: 280,
            }}
          >
            Secure access for a better Experience
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
