import { createTheme } from '@mui/material/styles';

/**
 * Design tokens from ux/ux-system-ces-entitlements/DESIGN.md.
 */
export const CES_TOKENS = {
  brandPrimary: '#006EA8',
  brandPrimaryLight: '#0994DC',
  brandPrimaryDark: '#004F7A',
  brandPrimarySubtle: '#E0F2FE',
  sidebarBackground: '#EDF9FF',
  sidebarBorder: '#D4EDFC',
  sidebarHover: '#E2F2FE',
  canvasBackground: '#F2F6FA',
  surfaceCard: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  borderDefault: '#CBD5E1',
  borderSubtle: '#E2E8F0',
  signInDark: '#536577',
  signInDarkHover: '#3E4D5B',
  decisionAllowedBg: '#F0FDF4',
  decisionAllowedBorder: '#BBF7D0',
  decisionAllowedText: '#15803D',
  decisionAllowedRing: '#A7E388',
  decisionDeniedBg: '#FEF2F2',
  decisionDeniedBorder: '#FECACA',
  decisionDeniedText: '#B91C1C',
  statusDisabledBg: '#F1F5F9',
  shadowCard: '0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.04)',
  shadowDropdown: '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.06)',
  shadowModal: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  reports: {
    checks: '#15803D',
    checksBg: '#FFFFFF',
    allowed: '#006EA8',
    allowedBg: '#F0FAFF',
    denied: '#B91C1C',
    deniedBg: '#FFF8F9',
    changes: '#B45309',
    changesBg: '#FFFFFF',
    chartAllowed: '#0994DC',
    chartDenied: '#FF2563',
  },
} as const;

/**
 * Material UI v6 theme generated 1:1 from DESIGN.md section 4 tokens (AD-13).
 */
export const cesTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#006EA8',
      light: '#0994DC',
      dark: '#004F7A',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#536577',
      dark: '#3E4D5B',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#0B7A07',
      light: '#F0FDF4',
      dark: '#085F05',
      contrastText: '#FFFFFF',
    },
    error: {
      main: '#B91C1C',
      light: '#FEF2F2',
      dark: '#991B1B',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F2F6FA',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1E293B',
      secondary: '#64748B',
      disabled: '#94A3B8',
    },
    divider: '#E2E8F0',
    action: {
      hover: '#F8FAFC',
      selected: '#E0F2FE',
      disabled: '#94A3B8',
      disabledBackground: '#F1F5F9',
    },
  },
  typography: {
    fontFamily: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'sans-serif',
    ].join(','),
    h1: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.33, color: '#1E293B' },
    h2: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.33, color: '#1E293B' },
    h3: { fontSize: '1.0rem', fontWeight: 600, lineHeight: 1.37, color: '#1E293B' },
    body1: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.43, color: '#1E293B' },
    body2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.43, color: '#64748B' },
    caption: { fontSize: '0.75rem', fontWeight: 500, lineHeight: 1.33, color: '#64748B' },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem' },
  },
  shape: {
    borderRadius: 6,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          boxShadow: 'none',
          padding: '8px 16px',
          '&:hover': { boxShadow: 'none' },
        },
        containedPrimary: {
          backgroundColor: '#006EA8',
          '&:hover': { backgroundColor: '#004F7A' },
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderBottom: '2px solid #E2E8F0',
          '& .MuiTableCell-head': {
            fontWeight: 600,
            fontSize: '0.8125rem',
            color: '#64748B',
            padding: '10px 16px',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: '#F8FAFC' },
          '&.Mui-selected': {
            backgroundColor: '#E0F2FE !important',
            '& .MuiTableCell-body': { color: '#006EA8', fontWeight: 600 },
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          fontWeight: 500,
        },
      },
    },
  },
});
