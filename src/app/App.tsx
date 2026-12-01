import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoginView } from '../features/auth/components/LoginView';
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute';
import { AuthProvider, useAuth } from '../features/auth/context/AuthContext';
import { AppShell } from '../shared/components/layout/AppShell';
import { PlaceholderView } from '../shared/components/layout/PlaceholderView';
import { cesTheme } from '../shared/theme/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function RootRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? '/entitlements' : '/login'} replace />;
}

/**
 * Declarative application route tree separated from BrowserRouter for testability.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginView />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route
            path="/entitlements"
            element={
              <PlaceholderView
                title="Entitlements"
                description="Entitlements directory will be implemented in EPIC-02."
              />
            }
          />
          <Route
            path="/entitlements/new"
            element={
              <PlaceholderView
                title="Create Entitlement"
                description="Create Entitlement form will be implemented in EPIC-03."
              />
            }
          />
          <Route
            path="/entitlements/:id/edit"
            element={
              <PlaceholderView
                title="Edit Entitlement"
                description="Edit Entitlement form will be implemented in EPIC-03."
              />
            }
          />
          <Route
            path="/reports"
            element={
              <PlaceholderView
                title="Audit & Reports"
                description="Audit & Reports dashboard will be implemented in EPIC-04."
              />
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

/**
 * Root application component providing MUI theme, React Query, Auth session, and Router.
 */
export function App() {
  return (
    <ThemeProvider theme={cesTheme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
