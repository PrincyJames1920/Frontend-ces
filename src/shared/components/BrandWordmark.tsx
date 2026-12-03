import { Box } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import bankUnitedLogo from '../../assets/brand/bankunited-logo.svg';
import cesEntitlementsWordmark from '../../assets/brand/ces-entitlements-footer.svg';
import { CES_TOKENS } from '../theme/theme';

/**
 * Props for {@link BrandWordmark}.
 */
export interface BrandWordmarkProps {
  /** Optional route path; when provided, renders the wordmark as a navigation link. */
  to?: string;
  /**
   * `lockup` renders the BankUnited logo, a divider, and the "CES Entitlements" wordmark (SSO login).
   * `logo` renders the BankUnited logo only (application sidebar).
   */
  variant?: 'lockup' | 'logo';
}

/** Matches the Epic 01 dashboard reference (logo spans ~2/3 of the sidebar width). */
const LOGO_WIDTH = 160;

/**
 * Renders the BankUnited brand mark from the approved UX SVG assets.
 */
export function BrandWordmark({ to, variant = 'lockup' }: BrandWordmarkProps) {
  const renderLogo = (alt: string) => (
    <Box
      component="img"
      src={bankUnitedLogo}
      alt={alt}
      sx={{ display: 'block', width: LOGO_WIDTH, maxWidth: '100%', height: 'auto' }}
    />
  );

  const content =
    variant === 'logo' ? (
      renderLogo('BankUnited')
    ) : (
      <Box
        role="img"
        aria-label="BankUnited CES Entitlements"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
      >
        {renderLogo('')}
        <Box sx={{ width: '1.5px', height: 28, backgroundColor: '#DDDDDD', flexShrink: 0 }} />
        <Box
          component="img"
          src={cesEntitlementsWordmark}
          alt=""
          sx={{ display: 'block', width: 158, maxWidth: '100%', height: 'auto' }}
        />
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
