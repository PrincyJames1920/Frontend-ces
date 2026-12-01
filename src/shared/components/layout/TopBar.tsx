import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../features/auth/context/AuthContext';
import { CES_TOKENS } from '../../theme/theme';

/**
 * Props for {@link TopBar}.
 */
export interface TopBarProps {
  /** Callback invoked when placeholder controls ("Search...", bell) are triggered. */
  onShowComingSoon: () => void;
}

function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Persistent 64px global header bar with placeholder search/notifications and user sign-out menu.
 */
export function TopBar({ onShowComingSoon }: TopBarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const displayName = user?.displayName?.trim() || 'Bank User';
  const roleLabel = user?.role ?? '';

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      onShowComingSoon();
    }
  }

  function handleMenuOpen(event: MouseEvent<HTMLButtonElement>) {
    setMenuAnchor(event.currentTarget);
  }

  function handleMenuClose() {
    setMenuAnchor(null);
  }

  async function handleSignOut() {
    handleMenuClose();
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        height: 64,
        backgroundColor: CES_TOKENS.surfaceCard,
        borderBottom: `1px solid ${CES_TOKENS.borderSubtle}`,
        color: CES_TOKENS.textPrimary,
      }}
    >
      <Toolbar
        sx={{
          minHeight: '64px !important',
          px: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <TextField
          placeholder="Search..."
          size="small"
          onClick={onShowComingSoon}
          onKeyDown={handleSearchKeyDown}
          inputProps={{ readOnly: true, 'aria-label': 'Global search' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" sx={{ color: CES_TOKENS.textMuted }} />
              </InputAdornment>
            ),
          }}
          sx={{
            width: 320,
            '& .MuiOutlinedInput-root': {
              height: 36,
              backgroundColor: CES_TOKENS.surfaceSubtle,
              borderRadius: '6px',
              '& fieldset': {
                borderColor: CES_TOKENS.borderSubtle,
              },
            },
          }}
        />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton
            type="button"
            aria-label="Notifications"
            onClick={onShowComingSoon}
            sx={{ color: CES_TOKENS.textSecondary }}
          >
            <NotificationsNoneOutlinedIcon />
          </IconButton>

          <Button
            type="button"
            onClick={handleMenuOpen}
            aria-haspopup="menu"
            aria-expanded={Boolean(menuAnchor)}
            endIcon={<KeyboardArrowDownRoundedIcon sx={{ color: CES_TOKENS.textSecondary }} />}
            sx={{
              color: CES_TOKENS.textPrimary,
              px: 1,
              py: 0.5,
              textTransform: 'none',
              '&:hover': {
                backgroundColor: CES_TOKENS.surfaceSubtle,
              },
            }}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                mr: 1.25,
                backgroundColor: CES_TOKENS.brandPrimarySubtle,
                color: CES_TOKENS.brandPrimary,
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              {getInitials(displayName)}
            </Avatar>
            <Box sx={{ textAlign: 'left', lineHeight: 1.2 }}>
              <Typography
                component="span"
                sx={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: CES_TOKENS.textPrimary,
                }}
              >
                {displayName}
              </Typography>
              {roleLabel && (
                <Typography
                  component="span"
                  sx={{
                    display: 'block',
                    fontSize: '0.75rem',
                    color: CES_TOKENS.textSecondary,
                  }}
                >
                  {roleLabel}
                </Typography>
              )}
            </Box>
          </Button>

          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            <MenuItem onClick={() => void handleSignOut()}>Sign out</MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
