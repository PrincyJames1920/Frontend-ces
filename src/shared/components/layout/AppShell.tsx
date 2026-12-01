import { useState } from 'react';
import { Alert, Box, Snackbar } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { CES_TOKENS } from '../../theme/theme';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/**
 * Persistent desktop application shell wrapping all authenticated views (AD-15).
 */
export function AppShell() {
  const [comingSoonOpen, setComingSoonOpen] = useState(false);

  return (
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
          <Outlet />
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
    </Box>
  );
}
