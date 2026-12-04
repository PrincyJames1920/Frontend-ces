import {
  Box,
  Chip,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import cesEntitlementsFooter from '../../../assets/brand/ces-entitlements-footer.svg';
import { CES_TOKENS } from '../../theme/theme';
import { BrandWordmark } from '../BrandWordmark';

export const SIDEBAR_WIDTH = 240;

/**
 * Permanent 240px left navigation sidebar rendered inside {@link AppShell} (AD-15).
 */
export function Sidebar() {
  const location = useLocation();
  const isEntitlementsActive = location.pathname.startsWith('/entitlements');
  const isReportsActive = location.pathname === '/reports';

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: SIDEBAR_WIDTH,
          boxSizing: 'border-box',
          backgroundColor: CES_TOKENS.sidebarBackground,
          borderRight: `1px solid ${CES_TOKENS.sidebarBorder}`,
        },
      }}
    >
      <Box
        sx={{
          height: 64,
          px: 2.5,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <BrandWordmark to="/entitlements" variant="logo" />
      </Box>

      <List component="nav" aria-label="Main navigation" sx={{ px: 1.5, py: 2, gap: 0.5 }}>
        <ListItem disablePadding sx={{ mb: 0.5 }}>
          <ListItemButton
            component={RouterLink}
            to="/entitlements"
            selected={isEntitlementsActive}
            aria-current={isEntitlementsActive ? 'page' : undefined}
            sx={{
              height: 40,
              px: 1.5,
              borderRadius: '6px',
              borderLeft: isEntitlementsActive
                ? `3px solid ${CES_TOKENS.brandPrimary}`
                : '3px solid transparent',
              color: isEntitlementsActive ? CES_TOKENS.brandPrimary : CES_TOKENS.textSecondary,
              backgroundColor: isEntitlementsActive ? CES_TOKENS.brandPrimarySubtle : 'transparent',
              '&.Mui-selected': {
                backgroundColor: CES_TOKENS.brandPrimarySubtle,
                color: CES_TOKENS.brandPrimary,
              },
              '&.Mui-selected:hover': {
                backgroundColor: CES_TOKENS.sidebarHover,
              },
              '&:hover': {
                backgroundColor: CES_TOKENS.sidebarHover,
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 34,
                color: isEntitlementsActive ? CES_TOKENS.brandPrimary : CES_TOKENS.textSecondary,
              }}
            >
              <AssignmentOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Entitlements"
              primaryTypographyProps={{
                fontSize: '0.875rem',
                fontWeight: isEntitlementsActive ? 600 : 500,
              }}
            />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding sx={{ mb: 0.5 }}>
          <ListItemButton
            component={RouterLink}
            to="/reports"
            selected={isReportsActive}
            aria-current={isReportsActive ? 'page' : undefined}
            sx={{
              height: 40,
              px: 1.5,
              borderRadius: '6px',
              borderLeft: isReportsActive
                ? `3px solid ${CES_TOKENS.brandPrimary}`
                : '3px solid transparent',
              color: isReportsActive ? CES_TOKENS.brandPrimary : CES_TOKENS.textSecondary,
              backgroundColor: isReportsActive ? CES_TOKENS.brandPrimarySubtle : 'transparent',
              '&.Mui-selected': {
                backgroundColor: CES_TOKENS.brandPrimarySubtle,
                color: CES_TOKENS.brandPrimary,
              },
              '&.Mui-selected:hover': {
                backgroundColor: CES_TOKENS.sidebarHover,
              },
              '&:hover': {
                backgroundColor: CES_TOKENS.sidebarHover,
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 34,
                color: isReportsActive ? CES_TOKENS.brandPrimary : CES_TOKENS.textSecondary,
              }}
            >
              <AssessmentOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Audit & Reports"
              primaryTypographyProps={{
                fontSize: '0.875rem',
                fontWeight: isReportsActive ? 600 : 500,
              }}
            />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding sx={{ cursor: 'not-allowed' }}>
          <ListItemButton
            disabled
            aria-disabled="true"
            sx={{
              height: 40,
              px: 1.5,
              borderRadius: '6px',
              borderLeft: '3px solid transparent',
              color: CES_TOKENS.textMuted,
              '&.Mui-disabled': {
                opacity: 1,
                color: CES_TOKENS.textMuted,
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 34, color: CES_TOKENS.textMuted }}>
              <AccountTreeOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Workflow (V2)"
              primaryTypographyProps={{
                fontSize: '0.875rem',
                fontWeight: 500,
                color: CES_TOKENS.textMuted,
              }}
            />
            <Chip
              label="V2"
              size="small"
              sx={{
                height: 20,
                fontSize: '0.625rem',
                fontWeight: 600,
                backgroundColor: CES_TOKENS.borderSubtle,
                color: CES_TOKENS.textSecondary,
              }}
            />
          </ListItemButton>
        </ListItem>
      </List>

      <Box component="footer" sx={{ mt: 'auto', px: 2.5, py: 3 }}>
        <Box
          component="img"
          src={cesEntitlementsFooter}
          alt="CES Entitlements"
          sx={{ display: 'block', width: 160, maxWidth: '100%', height: 'auto' }}
        />
      </Box>
    </Drawer>
  );
}
