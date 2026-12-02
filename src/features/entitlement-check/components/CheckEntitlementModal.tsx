import { zodResolver } from '@hookform/resolvers/zod';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { ProblemDetailError } from '../../../shared/api/httpClient';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { formatCurrency } from '../../../shared/utils/formatters';
import { useCheckMutation } from '../hooks/useCheckMutation';
import type { CheckEntitlementResponse, CheckEntitlementTarget } from '../types/check.types';

const TIMEOUT_MS = 10000;
const SYSTEM_ERROR = 'System error / missing entitlement data';
const AMOUNT_ERROR =
  'Enter a positive amount with at most 2 decimal places that can be represented without rounding';

function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const plain = trimmed.replace(/,/g, '');
  const [whole, fraction = ''] = plain.split('.');
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (cents <= 0n || cents > BigInt(Number.MAX_SAFE_INTEGER)) {
    return null;
  }
  const amount = Number(plain);
  const [serializedWhole, serializedFraction = ''] = String(amount).split('.');
  if (
    serializedFraction.length > 2 ||
    BigInt(serializedWhole) * 100n + BigInt(serializedFraction.padEnd(2, '0')) !== cents ||
    BigInt(Math.round(amount * 100)) !== cents
  ) {
    return null;
  }
  return amount;
}

const schema = z.object({
  accountNumber: z
    .string()
    .min(1, 'Account number is required')
    .regex(/^\d+$/, 'Account number must contain only digits'),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((value) => parseAmount(value) !== null, {
      message: AMOUNT_ERROR,
    }),
});

const responseSchema = z.object({
  allowed: z.boolean(),
  reason: z.enum([
    'NO_ENTITLEMENT',
    'NOT_ELIGIBLE',
    'EXCEEDS_PER_TXN_LIMIT',
    'EXCEEDS_DAILY_LIMIT',
    'ALLOWED',
    'SYSTEM_ERROR',
  ]),
  message: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface CheckEntitlementModalProps {
  target: CheckEntitlementTarget | null;
  onClose: () => void;
  onExited: () => void;
}

/** Reusable, accessible check form hosted by the authenticated application shell. */
export function CheckEntitlementModal({ target, onClose, onExited }: CheckEntitlementModalProps) {
  const { mutateAsync, isPending } = useCheckMutation();
  const [result, setResult] = useState<CheckEntitlementResponse | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const revisionRef = useRef(0);
  const submittingRef = useRef(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    setFocus,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { accountNumber: '', amount: '' },
  });

  useEffect(() => {
    if (!target) {
      return;
    }
    reset({ accountNumber: target.accountNumber, amount: '' });
    setResult(null);
    setFormError(null);
    setCompleted(false);
    const frame = window.requestAnimationFrame(() => setFocus('amount'));
    return () => {
      window.cancelAnimationFrame(frame);
      revisionRef.current += 1;
      requestRef.current?.abort();
    };
  }, [target, reset, setFocus]);

  function invalidate() {
    revisionRef.current += 1;
    requestRef.current?.abort();
    setResult(null);
    setFormError(null);
    setCompleted(false);
  }

  async function submit(values: FormValues) {
    if (!target || submittingRef.current) {
      return;
    }
    const amount = parseAmount(values.amount);
    if (amount === null) {
      setError('amount', { message: AMOUNT_ERROR });
      return;
    }
    if (target.paymentType !== 'RTP' || !target.channel.trim()) {
      setFormError('The selected entitlement has an invalid payment type or channel.');
      return;
    }

    setFocus('amount');
    submittingRef.current = true;
    const controller = new AbortController();
    requestRef.current = controller;
    const revision = ++revisionRef.current;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setFormError(null);
    setResult(null);

    try {
      const response = await mutateAsync({
        accountNumber: values.accountNumber,
        amount,
        target,
        signal: controller.signal,
      });
      if (revision !== revisionRef.current) {
        return;
      }
      if (timedOut) {
        setResult({ allowed: false, reason: 'SYSTEM_ERROR', message: SYSTEM_ERROR });
        setCompleted(true);
        return;
      }
      const parsed = responseSchema.safeParse(response);
      if (
        !parsed.success ||
        (parsed.data.allowed && parsed.data.reason !== 'ALLOWED') ||
        (!parsed.data.allowed && parsed.data.reason === 'ALLOWED')
      ) {
        setResult({ allowed: false, reason: 'SYSTEM_ERROR', message: SYSTEM_ERROR });
      } else {
        setResult(parsed.data);
      }
      setCompleted(true);
    } catch (error) {
      if (revision !== revisionRef.current || (controller.signal.aborted && !timedOut)) {
        return;
      }
      if (error instanceof ProblemDetailError && error.status === 401) {
        return;
      }
      if (error instanceof ProblemDetailError && error.status === 400) {
        if (/^amount\b/i.test(error.detail)) {
          setError('amount', { message: error.detail });
        } else if (/^accountNumber\b/i.test(error.detail)) {
          setError('accountNumber', { message: error.detail });
        } else {
          setFormError(error.detail);
        }
      } else if (timedOut || !(error instanceof ProblemDetailError) || error.status >= 500) {
        setResult({ allowed: false, reason: 'SYSTEM_ERROR', message: SYSTEM_ERROR });
        setCompleted(true);
      } else {
        setFormError(error.detail);
      }
    } finally {
      window.clearTimeout(timeout);
      if (requestRef.current === controller) {
        requestRef.current = null;
      }
      submittingRef.current = false;
    }
  }

  function close() {
    invalidate();
    onClose();
  }

  const allowed = result?.allowed ?? false;
  return (
    <Dialog
      open={Boolean(target)}
      onClose={close}
      disableRestoreFocus
      TransitionProps={{ onExited }}
      aria-labelledby="check-entitlement-dialog-title"
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 400,
          maxWidth: 'calc(100vw - 32px)',
          borderRadius: '12px',
          p: 3,
          boxShadow: CES_TOKENS.shadowModal,
        },
      }}
      slotProps={{ backdrop: { sx: { backgroundColor: 'rgba(15, 23, 42, 0.55)' } } }}
    >
      <DialogTitle
        id="check-entitlement-heading"
        sx={{
          p: 0,
          mb: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '1.125rem',
          fontWeight: 600,
          color: CES_TOKENS.textPrimary,
        }}
      >
        <span id="check-entitlement-dialog-title">Check Entitlement</span>
        <IconButton type="button" aria-label="Close" onClick={close} size="small">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 0, overflow: 'visible' }}>
        <Box component="form" onSubmit={handleSubmit(submit)} noValidate>
          {result && (
            <Box
              role="status"
              aria-live="polite"
              aria-label={`Result: ${allowed ? 'ALLOWED' : 'DENIED'}`}
              sx={{
                display: 'flex',
                gap: 1.5,
                p: 1.5,
                mb: 2,
                borderRadius: '8px',
                border: `1px solid ${allowed ? CES_TOKENS.decisionAllowedBorder : CES_TOKENS.decisionDeniedBorder}`,
                backgroundColor: allowed
                  ? CES_TOKENS.decisionAllowedBg
                  : CES_TOKENS.decisionDeniedBg,
                color: allowed ? CES_TOKENS.decisionAllowedText : CES_TOKENS.decisionDeniedText,
              }}
            >
              <Box
                sx={{
                  pr: 1.5,
                  borderRight: `1px solid ${allowed ? CES_TOKENS.decisionAllowedBorder : CES_TOKENS.decisionDeniedBorder}`,
                }}
              >
                {allowed ? (
                  <CheckCircleOutlineIcon aria-hidden="true" />
                ) : (
                  <WarningAmberRoundedIcon aria-hidden="true" />
                )}
              </Box>
              <Box>
                <Typography component="div" sx={{ fontWeight: 700, color: 'inherit' }}>
                  {allowed ? 'ALLOWED' : 'DENIED'}
                </Typography>
                <Typography component="div" variant="body2" sx={{ color: CES_TOKENS.textPrimary }}>
                  {result.message}
                </Typography>
              </Box>
            </Box>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Controller
              name="accountNumber"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <Box>
                  <Typography
                    component="label"
                    htmlFor="check-account-number"
                    variant="body2"
                    sx={{ display: 'block', mb: 0.5 }}
                  >
                    Account #
                  </Typography>
                  <TextField
                    {...field}
                    inputRef={ref}
                    id="check-account-number"
                    size="small"
                    fullWidth
                    error={Boolean(errors.accountNumber)}
                    helperText={errors.accountNumber?.message}
                    inputProps={{ inputMode: 'numeric' }}
                    onChange={(event) => {
                      invalidate();
                      field.onChange(event);
                    }}
                  />
                </Box>
              )}
            />
            <Box>
              <Typography
                component="span"
                id="check-payment-type-label"
                variant="body2"
                sx={{ display: 'block', mb: 0.5 }}
              >
                Payment Type
              </Typography>
              <FormControl size="small" fullWidth disabled>
                <Select
                  id="check-payment-type"
                  labelId="check-payment-type-label"
                  value="RTP"
                  aria-readonly="true"
                >
                  <MenuItem value="RTP">RTP</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Controller
              name="amount"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <Box>
                  <Typography
                    component="label"
                    htmlFor="check-amount"
                    variant="body2"
                    sx={{ display: 'block', mb: 0.5 }}
                  >
                    Amount
                  </Typography>
                  <TextField
                    {...field}
                    inputRef={ref}
                    id="check-amount"
                    size="small"
                    fullWidth
                    placeholder="0.00"
                    error={Boolean(errors.amount)}
                    helperText={errors.amount?.message}
                    inputProps={{ inputMode: 'decimal' }}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    }}
                    onChange={(event) => {
                      invalidate();
                      field.onChange(event);
                    }}
                    onBlur={() => {
                      field.onBlur();
                      const amount = parseAmount(field.value);
                      if (amount !== null) {
                        const formatted = formatCurrency(amount).slice(1);
                        setValue('amount', formatted.includes('.') ? formatted : `${formatted}.00`);
                      }
                    }}
                  />
                </Box>
              )}
            />
            {formError && <FormHelperText error>{formError}</FormHelperText>}
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={isPending || completed}
              sx={{ height: 38, mt: 0.5 }}
            >
              {isPending ? <CircularProgress size={20} aria-label="Checking" /> : 'Check'}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
