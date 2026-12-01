import { Box, CircularProgress } from '@mui/material';
import { Navigate, Outlet } from 'react-router-dom';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard redirecting unauthenticated users to `/login` (AC-018).
 */
export function ProtectedRoute() {
  const { isAuthenticated, isHydrating } = useAuth();

  if (isHydrating) {
    return (
      <Box
        role="status"
        aria-label="Restoring session"
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: CES_TOKENS.canvasBackground,
        }}
      >
        <CircularProgress size={36} sx={{ color: CES_TOKENS.brandPrimary }} />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
