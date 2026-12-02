import { useEffect, useRef, useState, type FormEvent } from 'react';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';
import { CES_TOKENS } from '../../../shared/theme/theme';

/**
 * Props for {@link CheckEntitlementModal}.
 */
export interface CheckEntitlementModalProps {
  open: boolean;
  accountNumber: string;
  paymentType: string;
  onClose: () => void;
}

/**
 * Reusable 400px Check Entitlement modal shell pre-filled from the triggering row
 * or edit view (AC-041). Simulation evaluation is deferred to EPIC-04.
 */
export function CheckEntitlementModal({
  open,
  accountNumber,
  paymentType,
  onClose,
}: CheckEntitlementModalProps) {
  const [accountInput, setAccountInput] = useState(accountNumber);
  const [amountInput, setAmountInput] = useState('');
  const [showEpicNotice, setShowEpicNotice] = useState(false);
  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setAccountInput(accountNumber);
      setAmountInput('');
      setShowEpicNotice(false);
      const frame = window.requestAnimationFrame(() => {
        amountRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [open, accountNumber, paymentType]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowEpicNotice(true);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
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
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
          },
        },
      }}
    >
      <DialogTitle
        id="check-entitlement-dialog-title"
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
        Check Entitlement
        <IconButton
          type="button"
          aria-label="Close"
          onClick={onClose}
          size="small"
          sx={{ color: CES_TOKENS.textSecondary }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Box
          component="form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <TextField
            id="check-account-number"
            label="Account #"
            size="small"
            fullWidth
            value={accountInput}
            onChange={(e) => setAccountInput(e.target.value)}
            inputProps={{ inputMode: 'numeric' }}
          />

          <TextField
            id="check-payment-type"
            label="Payment Type"
            size="small"
            fullWidth
            value={paymentType}
            InputProps={{ readOnly: true }}
            inputProps={{ 'aria-readonly': true }}
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: CES_TOKENS.statusDisabledBg,
                cursor: 'not-allowed',
              },
              '& .MuiOutlinedInput-input': {
                color: CES_TOKENS.textSecondary,
                cursor: 'not-allowed',
              },
            }}
          />

          <TextField
            id="check-amount"
            label="Amount"
            size="small"
            fullWidth
            inputRef={amountRef}
            placeholder="0.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start" sx={{ color: CES_TOKENS.textSecondary }}>
                  $
                </InputAdornment>
              ),
            }}
            inputProps={{ inputMode: 'decimal' }}
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ height: 38, mt: 0.5 }}
          >
            Check
          </Button>

          {showEpicNotice && (
            <Alert severity="info" role="status" sx={{ mt: 0.5 }}>
              Check simulation available in EPIC-04
            </Alert>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
