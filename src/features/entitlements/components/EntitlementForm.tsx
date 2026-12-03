import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  Grid,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  Alert,
  CircularProgress,
  Link,
  Typography,
  Stack,
  InputAdornment,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { CES_TOKENS } from '../../../shared/theme/theme';
import { useCheckEntitlement } from '../../entitlement-check/context/CheckEntitlementContext';
import {
  getClients,
  getDeployments,
  getEntitlementById,
  createEntitlement,
  updateEntitlement,
} from '../api/entitlementsApi';
import type {
  ClientResponse,
  CreateEntitlementRequest,
  DeploymentResponse,
  EntitlementResponse,
  UpdateEntitlementRequest,
} from '../types/entitlement.types';
import { ProblemDetailError } from '../../../shared/api/httpClient';

type FormMode = 'create' | 'edit';

const formLabelSx = {
  position: 'static',
  transform: 'none',
  maxWidth: 'none',
  pointerEvents: 'auto',
  mb: 0.5,
  fontSize: '14px',
  lineHeight: '20px',
} as const;

interface FormData {
  client: string;
  accountNumber: string;
  channel: string;
  paymentType: string;
  productEligibility: string[];
  perTxnLimit: string;
  dailyLimit: string;
  deploymentId?: string | null;
}

const validationSchema = z
  .object({
    client: z.string().min(1, 'Client is required'),
    accountNumber: z
      .string()
      .min(1, 'Account number is required')
      .regex(/^\d*$/, 'Account number must contain only digits'),
    channel: z.string().min(1, 'Channel is required'),
    paymentType: z.string().min(1, 'Payment type is required'),
    productEligibility: z.array(z.string()).min(1, 'At least one product must be selected'),
    perTxnLimit: z
      .string()
      .min(1, 'Per-transaction limit is required')
      .refine(
        (val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0,
        'Per-transaction limit must be greater than 0',
      )
      .refine(
        (val) => /^\d+(\.\d{1,2})?$/.test(val),
        'Per-transaction limit must have at most 2 decimal places',
      )
      .refine((val) => parseFloat(val) <= 25000, 'Per-transaction limit cannot exceed $25,000'),
    dailyLimit: z
      .string()
      .min(1, 'Daily limit is required')
      .refine(
        (val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0,
        'Daily limit must be greater than 0',
      )
      .refine(
        (val) => /^\d+(\.\d{1,2})?$/.test(val),
        'Daily limit must have at most 2 decimal places',
      ),
    deploymentId: z.string().nullable().optional(),
  })
  .refine((data) => parseFloat(data.dailyLimit) >= parseFloat(data.perTxnLimit), {
    message: 'Daily limit must be greater than or equal to per-transaction limit',
    path: ['dailyLimit'],
  });

interface EntitlementFormProps {
  mode: FormMode;
}

export function EntitlementForm({ mode }: EntitlementFormProps) {
  const navigate = useNavigate();
  const { id: entitlementId } = useParams<{ id: string }>();
  const firstInvalidFieldRef = useRef<HTMLInputElement | null>(null);
  const { open: openCheck } = useCheckEntitlement();

  const [clients, setClients] = useState<ClientResponse[] | null>(null);
  const [deployments, setDeployments] = useState<DeploymentResponse[] | null>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [isLoadingEntitlement, setIsLoadingEntitlement] = useState(false);
  const [loadedEntitlement, setLoadedEntitlement] = useState<EntitlementResponse | null>(null);
  const [submitError, setSubmitError] = useState<{
    type: 'validation' | 'duplicate' | 'server';
    code?: string;
    message: string;
  } | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    setError,
  } = useForm<FormData>({
    resolver: zodResolver(validationSchema),
    mode: 'onBlur',
    defaultValues: {
      client: '',
      accountNumber: '',
      channel: '',
      paymentType: 'RTP',
      productEligibility: [],
      perTxnLimit: '',
      dailyLimit: '',
      deploymentId: '',
    },
  });

  const clientValue = watch('client');
  const productEligibilityValue = watch('productEligibility');

  // Load reference data before hydrating the selected entitlement.
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setIsLoadingEntitlement(true);
      try {
        const [clientsData, deploymentsData] = await Promise.all([getClients(), getDeployments()]);
        if (cancelled) {
          return;
        }

        setClients(clientsData);
        setDeployments(deploymentsData);

        if (mode === 'edit' && entitlementId) {
          const entitlement = await getEntitlementById(entitlementId);
          if (cancelled) {
            return;
          }
          setLoadedEntitlement(entitlement);

          const normalizedClient = entitlement.client.trim().toLocaleLowerCase();
          const matchingClient =
            clientsData.find((client) => client.clientId === entitlement.client) ??
            clientsData.find(
              (client) => client.clientName?.trim().toLocaleLowerCase() === normalizedClient,
            ) ??
            clientsData.find(
              (client) => client.clientId?.trim().toLocaleLowerCase() === normalizedClient,
            );

          if (!matchingClient?.clientId) {
            throw new Error(
              `Unable to match entitlement client "${entitlement.client}" to an available client. The entitlement cannot be edited.`,
            );
          }

          reset({
            client: matchingClient.clientId,
            accountNumber: entitlement.accountNumber,
            channel: entitlement.channel,
            paymentType: entitlement.paymentType,
            productEligibility: entitlement.productEligibility,
            perTxnLimit: entitlement.perTxnLimit.toString(),
            dailyLimit: entitlement.dailyLimit.toString(),
            deploymentId: entitlement.deploymentId || '',
          });
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        const message = err instanceof Error ? err.message : 'Failed to load form data';
        setLoadingError(message);
      } finally {
        if (!cancelled) {
          setIsLoadingEntitlement(false);
        }
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [mode, entitlementId, reset]);

  // Filter channels based on selected client
  const selectedClient = clients?.find((c) => c.clientId === clientValue);
  const availableChannels = useMemo(() => selectedClient?.channels || [], [selectedClient]);

  // Reset channel when client changes (Create mode only)
  useEffect(() => {
    if (mode === 'create' && clientValue && !availableChannels.includes(watch('channel'))) {
      setValue('channel', '');
    }
  }, [clientValue, availableChannels, mode, watch, setValue]);

  const onSubmit = async (data: FormData) => {
    setSubmitError(null);

    try {
      if (mode === 'create') {
        const selectedClient = clients?.find((client) => client.clientId === data.client);
        if (!selectedClient?.clientName) {
          setSubmitError({
            type: 'server',
            message: 'Unable to resolve the selected client. Please reload and try again.',
          });
          return;
        }

        const payload: CreateEntitlementRequest = {
          client: selectedClient.clientName,
          accountNumber: data.accountNumber,
          channel: data.channel,
          productEligibility: data.productEligibility,
          paymentType: 'RTP',
          perTxnLimit: parseFloat(data.perTxnLimit),
          dailyLimit: parseFloat(data.dailyLimit),
          deploymentId: data.deploymentId || undefined,
        };
        await createEntitlement(payload);
        navigate('/entitlements', {
          state: { toast: 'Entitlement created successfully' },
        });
      } else if (mode === 'edit' && entitlementId) {
        const payload: UpdateEntitlementRequest = {
          channel: data.channel,
          productEligibility: data.productEligibility,
          perTxnLimit: parseFloat(data.perTxnLimit),
          dailyLimit: parseFloat(data.dailyLimit),
          deploymentId: data.deploymentId || undefined,
        };
        await updateEntitlement(entitlementId, payload);
        navigate('/entitlements', {
          state: { toast: 'Entitlement saved successfully' },
        });
      }
    } catch (err) {
      if (err instanceof ProblemDetailError) {
        if (err.code === 'VALIDATION_ERROR' && err.errors.length > 0) {
          setSubmitError({
            type: 'validation',
            message: 'Please fix the validation errors below',
          });
          err.errors.forEach((error) => {
            const fieldName = error.field as keyof FormData;
            const schema = validationSchema as unknown as {
              _def: { shape: () => Record<string, unknown> };
            };
            if (fieldName in (schema._def?.shape?.() ?? {})) {
              setError(fieldName, { message: error.message });
            }
          });
        } else if (err.code === 'DUPLICATE_ENTITLEMENT') {
          setSubmitError({
            type: 'duplicate',
            code: err.code,
            message: 'An entitlement already exists for this Account and Payment Type.',
          });
        } else {
          setSubmitError({
            type: 'server',
            message: err.detail || 'An error occurred while saving the entitlement',
          });
        }
      } else {
        setSubmitError({
          type: 'server',
          message: err instanceof Error ? err.message : 'An unexpected error occurred',
        });
      }
    }
  };

  if (isLoadingEntitlement) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadingError) {
    return (
      <Box>
        <Alert severity="error">{loadingError}</Alert>
      </Box>
    );
  }

  const isEditing = mode === 'edit';
  const pageTitle = isEditing ? 'Edit Entitlement' : 'Create Entitlement';

  return (
    <Box sx={{ minWidth: 0 }}>
      {/* Page Title */}
      <Typography
        variant="h1"
        sx={{
          fontSize: '24px',
          fontWeight: 700,
          mb: 2,
          color: CES_TOKENS.textPrimary,
        }}
      >
        {pageTitle}
      </Typography>

      {/* Breadcrumb with Check Button */}
      <Box
        sx={{
          mb: 3,
          minHeight: 36,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Link
            component="button"
            variant="body2"
            onClick={() => navigate('/entitlements')}
            sx={{
              color: CES_TOKENS.brandPrimary,
              textDecoration: 'none',
              cursor: 'pointer',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            Entitlements
          </Link>
          <Typography variant="body2" sx={{ color: CES_TOKENS.textMuted }}>
            ›
          </Typography>
          <Typography variant="body2" sx={{ color: CES_TOKENS.textPrimary }}>
            {pageTitle}
          </Typography>
        </Box>

        {/* Check Button for Edit Mode - on breadcrumb row */}
        {isEditing && (
          <Button
            type="button"
            variant="contained"
            color="success"
            disabled={!loadedEntitlement}
            onClick={(event) => {
              if (loadedEntitlement) {
                openCheck(
                  {
                    accountNumber: loadedEntitlement.accountNumber,
                    paymentType: loadedEntitlement.paymentType,
                    channel: loadedEntitlement.channel,
                  },
                  event.currentTarget,
                );
              }
            }}
            sx={{
              border: 0,
              borderRadius: '3px',
              minWidth: 90,
              height: 34,
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            Check
          </Button>
        )}
      </Box>

      {/* Duplicate Error Banner */}
      {submitError?.type === 'duplicate' && (
        <Alert
          severity="error"
          sx={{
            mb: 3,
            backgroundColor: CES_TOKENS.decisionDeniedBg,
            borderColor: CES_TOKENS.decisionDeniedBorder,
            border: `1px solid ${CES_TOKENS.decisionDeniedBorder}`,
          }}
        >
          {submitError.message}
        </Alert>
      )}

      {/* Server Error Alert */}
      {submitError?.type === 'server' && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {submitError.message}
        </Alert>
      )}

      {/* Form */}
      <Box component="form" onSubmit={handleSubmit(onSubmit)}>
        <Card
          elevation={0}
          sx={{
            p: { xs: 2, md: 4 },
            minHeight: { md: 650 },
            borderRadius: '4px',
            '& .MuiOutlinedInput-root': { height: 44 },
          }}
        >
          <Grid container columnSpacing={4} rowSpacing={3.5} sx={{ maxWidth: 864 }}>
            {/* Client */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="client"
                control={control}
                render={({ field }) => (
                  <FormControl
                    fullWidth
                    error={!!errors.client}
                    disabled={isEditing}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        backgroundColor: isEditing ? CES_TOKENS.statusDisabledBg : 'transparent',
                      },
                    }}
                  >
                    <InputLabel id="client-label" sx={formLabelSx}>
                      Client
                    </InputLabel>
                    <Select
                      labelId="client-label"
                      id="client-select"
                      {...field}
                      notched={false}
                      inputRef={(ref) => {
                        if (errors.client && !firstInvalidFieldRef.current) {
                          firstInvalidFieldRef.current = ref;
                        }
                      }}
                    >
                      {clients?.map((client) => (
                        <MenuItem key={client.clientId} value={client.clientId || ''}>
                          {client.clientName}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.client && (
                      <FormHelperText sx={{ color: '#B91C1C' }}>
                        {errors.client.message}
                      </FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Account Number */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="accountNumber"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    fullWidth
                    label="Account #"
                    type="text"
                    inputProps={{ pattern: '[0-9]*' }}
                    error={!!errors.accountNumber}
                    helperText={errors.accountNumber?.message}
                    disabled={isEditing}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        backgroundColor: isEditing ? CES_TOKENS.statusDisabledBg : 'transparent',
                      },
                    }}
                    slotProps={{
                      input: { notched: false },
                      inputLabel: { sx: formLabelSx },
                    }}
                    inputRef={(ref) => {
                      if (errors.accountNumber && !firstInvalidFieldRef.current) {
                        firstInvalidFieldRef.current = ref;
                      }
                    }}
                  />
                )}
              />
            </Grid>

            {/* Channel */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="channel"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.channel}>
                    <InputLabel id="channel-label" sx={formLabelSx}>
                      Channel
                    </InputLabel>
                    <Select
                      labelId="channel-label"
                      id="channel-select"
                      {...field}
                      notched={false}
                      disabled={!clientValue && mode === 'create'}
                      inputRef={(ref) => {
                        if (errors.channel && !firstInvalidFieldRef.current) {
                          firstInvalidFieldRef.current = ref;
                        }
                      }}
                    >
                      {availableChannels.map((channel) => (
                        <MenuItem key={channel} value={channel}>
                          {channel}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.channel && (
                      <FormHelperText sx={{ color: '#B91C1C' }}>
                        {errors.channel.message}
                      </FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Payment Type */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="paymentType"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth disabled>
                    <InputLabel id="payment-type-label" sx={formLabelSx}>
                      Payment Type
                    </InputLabel>
                    <Select
                      labelId="payment-type-label"
                      id="payment-type-select"
                      {...field}
                      notched={false}
                    >
                      <MenuItem value="RTP">RTP</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            {/* Product Eligibility */}
            <Grid item xs={12} sx={{ my: 1.5 }}>
              <Typography variant="body1" sx={{ mb: 1, fontWeight: 500 }}>
                Product Eligibility
              </Typography>
              <Stack direction="row" spacing={1}>
                {['RTP-Send', 'RTP-Receive'].map((product) => (
                  <Button
                    key={product}
                    type="button"
                    aria-pressed={productEligibilityValue?.includes(product) ?? false}
                    startIcon={product === 'RTP-Send' ? <ArrowForwardIcon /> : <ArrowBackIcon />}
                    onClick={() => {
                      const current = productEligibilityValue || [];
                      if (current.includes(product)) {
                        setValue(
                          'productEligibility',
                          current.filter((p) => p !== product),
                        );
                      } else {
                        setValue('productEligibility', [...current, product]);
                      }
                    }}
                    variant={productEligibilityValue?.includes(product) ? 'contained' : 'outlined'}
                    color="primary"
                    sx={{
                      borderRadius: '3px',
                      minHeight: 36,
                      px: 1,
                      py: 0.25,
                      fontSize: '12px',
                      borderColor: CES_TOKENS.brandPrimaryLight,
                      backgroundColor: productEligibilityValue?.includes(product)
                        ? CES_TOKENS.brandPrimaryLight
                        : CES_TOKENS.surfaceCard,
                      color: productEligibilityValue?.includes(product)
                        ? CES_TOKENS.surfaceCard
                        : CES_TOKENS.brandPrimaryLight,
                      '& .MuiButton-startIcon': {
                        mr: 0.5,
                        ml: 0,
                        '& > *:nth-of-type(1)': { fontSize: 16 },
                      },
                      '&:hover': {
                        borderColor: CES_TOKENS.brandPrimary,
                        backgroundColor: productEligibilityValue?.includes(product)
                          ? CES_TOKENS.brandPrimary
                          : CES_TOKENS.brandPrimarySubtle,
                      },
                    }}
                  >
                    {product}
                  </Button>
                ))}
              </Stack>
              {errors.productEligibility && (
                <FormHelperText sx={{ color: '#B91C1C', display: 'block', mt: 0.5 }}>
                  {errors.productEligibility.message}
                </FormHelperText>
              )}
            </Grid>

            {/* Per Transaction Limit */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="perTxnLimit"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    fullWidth
                    label="Per Transaction Limit"
                    type="number"
                    inputProps={{
                      step: '0.01',
                      min: '0',
                      pattern: '^[0-9]+(\\.[0-9]{1,2})?$',
                    }}
                    error={!!errors.perTxnLimit}
                    helperText={errors.perTxnLimit?.message}
                    slotProps={{
                      inputLabel: { sx: formLabelSx },
                      input: {
                        notched: false,
                        startAdornment: <InputAdornment position="start">$</InputAdornment>,
                      },
                    }}
                    inputRef={(ref) => {
                      if (errors.perTxnLimit && !firstInvalidFieldRef.current) {
                        firstInvalidFieldRef.current = ref;
                      }
                    }}
                  />
                )}
              />
            </Grid>

            {/* Daily Transaction Limit */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="dailyLimit"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    fullWidth
                    label="Daily Transaction Limit"
                    type="number"
                    inputProps={{
                      step: '0.01',
                      min: '0',
                      pattern: '^[0-9]+(\\.[0-9]{1,2})?$',
                    }}
                    error={!!errors.dailyLimit}
                    helperText={errors.dailyLimit?.message}
                    slotProps={{
                      inputLabel: { sx: formLabelSx },
                      input: {
                        notched: false,
                        startAdornment: <InputAdornment position="start">$</InputAdornment>,
                      },
                    }}
                    inputRef={(ref) => {
                      if (errors.dailyLimit && !firstInvalidFieldRef.current) {
                        firstInvalidFieldRef.current = ref;
                      }
                    }}
                  />
                )}
              />
            </Grid>

            {/* Deployment */}
            <Grid item xs={12} sm={6}>
              <Controller
                name="deploymentId"
                control={control}
                render={({ field }) => {
                  const hasValue = field.value !== '' && field.value !== null;
                  return (
                    <FormControl fullWidth>
                      <InputLabel id="deployment-label" shrink={hasValue} sx={formLabelSx}>
                        Deployment (Optional)
                      </InputLabel>
                      <Select
                        labelId="deployment-label"
                        id="deployment-select"
                        {...field}
                        notched={false}
                      >
                        {deployments?.map((dep) => (
                          <MenuItem
                            key={dep.deploymentId || 'none'}
                            value={dep.deploymentId === null ? '' : dep.deploymentId || ''}
                          >
                            {dep.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  );
                }}
              />
            </Grid>
          </Grid>
        </Card>

        {/* Action Buttons */}
        <Box
          sx={{
            mt: 2.5,
            display: 'flex',
            gap: 2,
            justifyContent: 'flex-end',
            alignItems: 'center',
            '& > .MuiButton-root': { minWidth: 120, height: 44 },
          }}
        >
          {/* Cancel Button */}
          <Button
            type="button"
            variant="outlined"
            onClick={() => navigate('/entitlements')}
            sx={{
              color: CES_TOKENS.brandPrimary,
              borderColor: CES_TOKENS.brandPrimary,
              '&:hover': {
                borderColor: CES_TOKENS.brandPrimaryDark,
                backgroundColor: 'rgba(0, 110, 168, 0.04)',
              },
            }}
          >
            Cancel
          </Button>

          {/* Submit Button */}
          <Button
            type="submit"
            variant="contained"
            disabled={isSubmitting}
            sx={{
              backgroundColor: CES_TOKENS.brandPrimary,
              '&:hover': {
                backgroundColor: CES_TOKENS.brandPrimaryDark,
              },
              '&:disabled': {
                backgroundColor: CES_TOKENS.statusDisabledBg,
                color: CES_TOKENS.textMuted,
              },
            }}
          >
            {isSubmitting ? (
              <>
                <CircularProgress size={16} sx={{ mr: 1 }} />
                {isEditing ? 'Saving...' : 'Creating...'}
              </>
            ) : isEditing ? (
              'Save'
            ) : (
              'Create'
            )}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
