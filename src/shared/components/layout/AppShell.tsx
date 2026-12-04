import { useEffect, useState } from 'react';
import { Alert, Box, Snackbar } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { CheckEntitlementProvider } from '../../../features/entitlement-check/context/CheckEntitlementProvider';
import { CES_TOKENS } from '../../theme/theme';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import type { ShellOutletContext } from './shellContext';

interface LocationState {
  toast?: string;
}

/**
 * Persistent desktop application shell wrapping all authenticated views (AD-15).
 */
export function AppShell() {
  const [comingSoonOpen, setComingSoonOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string } | null>(null);
  const location = useLocation();

  useEffect(() => {
    const toastMessage = (location.state as LocationState)?.toast;
    if (toastMessage) {
      setSnackbar({ open: true, message: toastMessage });
      // Clear the toast state from location to prevent it from showing again on navigation
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [location]);

  return (
    <CheckEntitlementProvider>
      <Box
        sx={{
          display: 'flex',
          minHeight: '100vh',
          backgroundColor: CES_TOKENS.canvasBackground,
        }}
      >
        <Sidebar />

        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <TopBar onShowComingSoon={() => setComingSoonOpen(true)} />

          <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
            <Outlet
              context={
                { showComingSoon: () => setComingSoonOpen(true) } satisfies ShellOutletContext
              }
            />
          </Box>
        </Box>

        <Snackbar
          open={comingSoonOpen}
          autoHideDuration={3000}
          onClose={() => setComingSoonOpen(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            severity="info"
            variant="filled"
            onClose={() => setComingSoonOpen(false)}
            sx={{ backgroundColor: CES_TOKENS.brandPrimary }}
          >
            Coming soon
          </Alert>
        </Snackbar>

        {snackbar && (
          <Snackbar
            open={snackbar.open}
            autoHideDuration={3000}
            onClose={() => setSnackbar(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <Alert
              severity="success"
              variant="filled"
              onClose={() => setSnackbar(null)}
              sx={{ backgroundColor: '#0B7A07' }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        )}
      </Box>
    </CheckEntitlementProvider>
  );
}
