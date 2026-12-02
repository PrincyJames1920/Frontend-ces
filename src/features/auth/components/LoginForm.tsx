import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useQuery } from '@tanstack/react-query';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ProblemDetailError } from '../../../shared/api/httpClient';
import { BrandWordmark } from '../../../shared/components/BrandWordmark';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { getLoginConfig, signInAdmin, signInSso } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import type { AuthResult } from '../types/auth.types';
import { SignInProgress, type SignInProgressPhase } from './SignInProgress';

export const MIN_AUTH_PROGRESS_MS = 600;
export const SUCCESS_REDIRECT_DELAY_MS = 800;

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function validateLoginValues(
  values: LoginFormValues,
):
  | { values: LoginFormValues; errors: Record<string, never> }
  | { values: Record<string, never>; errors: FieldErrors<LoginFormValues> } {
  const parsed = loginSchema.safeParse(values);
  if (parsed.success) {
    return { values: parsed.data, errors: {} };
  }

  const errors: FieldErrors<LoginFormValues> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if ((field === 'username' || field === 'password') && !errors[field]) {
      errors[field] = { type: 'validation', message: issue.message };
    }
  }
  return { values: {}, errors };
}

function waitMs(ms: number, timersRef: { current: number[] }): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((timerId) => timerId !== id);
      resolve();
    }, ms);
    timersRef.current.push(id);
  });
}

/**
 * Props for {@link LoginForm}.
 */
export interface LoginFormProps {
  /** Override minimum "Authenticating..." duration (defaults to 600ms per AD-16). */
  minAuthProgressMs?: number;
  /** Override success verification tick duration (defaults to 800ms per AD-16). */
  successRedirectDelayMs?: number;
}

/**
 * Two-mode authentication form supporting corporate SSO and administrator fallback login.
 */
export function LoginForm({
  minAuthProgressMs = MIN_AUTH_PROGRESS_MS,
  successRedirectDelayMs = SUCCESS_REDIRECT_DELAY_MS,
}: LoginFormProps) {
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [progressPhase, setProgressPhase] = useState<SignInProgressPhase | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotMessage, setShowForgotMessage] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const { data: loginConfig, isLoading: isConfigLoading } = useQuery({
    queryKey: ['auth', 'config'],
    queryFn: getLoginConfig,
    retry: false,
  });

  const adminFallbackEnabled = !isConfigLoading && (loginConfig?.adminFallbackEnabled ?? true);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: {
      username: '',
      password: '',
    },
    resolver: async (values) => validateLoginValues(values),
  });

  async function runAuthFlow(action: () => Promise<AuthResult>, isAdminLogin: boolean) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setAuthError(null);
    setShowForgotMessage(false);
    const startedAt = Date.now();
    setProgressPhase('authenticating');

    try {
      const result = await action();
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, minAuthProgressMs - elapsed);
      await waitMs(remaining, timersRef);
      if (!mountedRef.current) return;

      setProgressPhase('success');
      await waitMs(successRedirectDelayMs, timersRef);
      if (!mountedRef.current) return;

      establishSession(result);
      navigate('/entitlements', { replace: true });
    } catch (error) {
      if (!mountedRef.current) return;
      setProgressPhase(null);
      if (isAdminLogin && error instanceof ProblemDetailError && error.status === 401) {
        setAuthError('Invalid username or password');
      } else if (error instanceof Error && error.message) {
        setAuthError(error.message);
      } else {
        setAuthError('Unable to sign in. Please try again.');
      }
    } finally {
      inFlightRef.current = false;
    }
  }

  function handleSsoClick() {
    void runAuthFlow(() => signInSso(), false);
  }

  function onAdminSubmit(values: LoginFormValues) {
    void runAuthFlow(() => signInAdmin(values), true);
  }

  const authErrorAlert = authError ? (
    <Alert
      severity="error"
      sx={{
        mt: adminFallbackEnabled ? 0 : 2,
        mb: adminFallbackEnabled ? 2 : 0,
        backgroundColor: CES_TOKENS.decisionDeniedBg,
        border: `1px solid ${CES_TOKENS.decisionDeniedBorder}`,
        color: CES_TOKENS.decisionDeniedText,
        '& .MuiAlert-icon': {
          color: CES_TOKENS.decisionDeniedText,
        },
      }}
    >
      {authError}
    </Alert>
  ) : null;

  if (progressPhase) {
    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <BrandWordmark />
        <SignInProgress phase={progressPhase} />
        <Typography variant="caption" sx={{ color: CES_TOKENS.textSecondary, textAlign: 'center' }}>
          Authorized bank users only; Activity is logged
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Box>
        <Box sx={{ mb: 2.5 }}>
          <BrandWordmark />
        </Box>

        <Typography
          component="h1"
          sx={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: CES_TOKENS.textPrimary,
            mb: 2.5,
          }}
        >
          Sign in with your Corporate Account
        </Typography>

        <Button
          type="button"
          variant="contained"
          color="primary"
          fullWidth
          endIcon={<ArrowForwardRoundedIcon />}
          onClick={handleSsoClick}
          sx={{
            height: 42,
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          Sign in with corporate SSO
        </Button>

        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 1,
            color: CES_TOKENS.textSecondary,
            lineHeight: 1.4,
          }}
        >
          You will be redirected to your organization&apos;s identity provider (SAML 2.0/OIDC).
        </Typography>

        {!adminFallbackEnabled && authErrorAlert}

        {adminFallbackEnabled && (
          <>
            <Divider sx={{ my: 2.5 }}>
              <Typography
                component="span"
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  color: CES_TOKENS.textSecondary,
                  px: 1,
                }}
              >
                OR
              </Typography>
            </Divider>

            {authErrorAlert}

            <Box component="form" noValidate onSubmit={handleSubmit(onAdminSubmit)}>
              <TextField
                id="login-username"
                label="Username"
                placeholder="user@bank.com"
                fullWidth
                size="small"
                autoComplete="username"
                error={Boolean(errors.username)}
                helperText={errors.username?.message}
                FormHelperTextProps={{ id: 'login-username-helper-text' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonOutlineRoundedIcon
                        fontSize="small"
                        sx={{ color: CES_TOKENS.textSecondary }}
                      />
                    </InputAdornment>
                  ),
                }}
                inputProps={{
                  'aria-describedby': errors.username ? 'login-username-helper-text' : undefined,
                }}
                sx={{ mb: 2 }}
                {...register('username')}
              />

              <TextField
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                size="small"
                autoComplete="current-password"
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                FormHelperTextProps={{ id: 'login-password-helper-text' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon fontSize="small" sx={{ color: CES_TOKENS.textSecondary }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showPassword ? (
                          <VisibilityOffOutlinedIcon fontSize="small" />
                        ) : (
                          <VisibilityOutlinedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                inputProps={{
                  'aria-describedby': errors.password ? 'login-password-helper-text' : undefined,
                }}
                sx={{ mb: 2 }}
                {...register('password')}
              />

              <Button
                type="submit"
                variant="contained"
                color="secondary"
                fullWidth
                sx={{
                  height: 42,
                  backgroundColor: CES_TOKENS.signInDark,
                  '&:hover': {
                    backgroundColor: CES_TOKENS.signInDarkHover,
                  },
                }}
              >
                Sign In
              </Button>

              <Box sx={{ mt: 1.25, textAlign: 'left' }}>
                <Link
                  component="button"
                  type="button"
                  variant="caption"
                  underline="hover"
                  onClick={() => setShowForgotMessage(true)}
                  sx={{
                    color: CES_TOKENS.brandPrimary,
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Forgot Password?
                </Link>
              </Box>

              {showForgotMessage && (
                <Typography
                  role="status"
                  variant="caption"
                  sx={{
                    display: 'block',
                    mt: 1,
                    color: CES_TOKENS.textPrimary,
                    backgroundColor: CES_TOKENS.brandPrimarySubtle,
                    borderRadius: 1,
                    px: 1.5,
                    py: 0.75,
                  }}
                >
                  Please contact your system administrator.
                </Typography>
              )}
            </Box>
          </>
        )}
      </Box>

      <Typography
        variant="caption"
        sx={{
          mt: 2.5,
          color: CES_TOKENS.textSecondary,
          textAlign: 'center',
        }}
      >
        Authorized bank users only; Activity is logged
      </Typography>
    </Box>
  );
}
