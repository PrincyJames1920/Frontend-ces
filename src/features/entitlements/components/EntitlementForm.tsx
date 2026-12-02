import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  Container,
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
  Chip,
  Stack,
  InputAdornment,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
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
      <Container maxWidth="md" sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  if (loadingError) {
    return (
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Alert severity="error">{loadingError}</Alert>
      </Container>
    );
  }

  const isEditing = mode === 'edit';
  const pageTitle = isEditing ? 'Edit Entitlement' : 'Create Entitlement';

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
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
            startIcon={
              <CheckCircleIcon
                sx={{
                  color: '#0B7A07',
                  fontSize: '20px',
                }}
              />
            }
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
              color: '#0B7A07',
              fontWeight: 600,
              textTransform: 'capitalize',
              '&:hover': {
                backgroundColor: 'rgba(11, 122, 7, 0.08)',
              },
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
      <Card
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        sx={{
          p: 2,
          borderRadius: 1,
          boxShadow: CES_TOKENS.shadowCard,
        }}
      >
        <Grid container spacing={2}>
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
                    backgroundColor: isEditing ? CES_TOKENS.statusDisabledBg : 'transparent',
                  }}
                >
                  <InputLabel id="client-label">Client</InputLabel>
                  <Select
                    labelId="client-label"
                    id="client-select"
                    {...field}
                    label="Client"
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
                  label="Account Number"
                  type="text"
                  inputProps={{ pattern: '[0-9]*' }}
                  error={!!errors.accountNumber}
                  helperText={errors.accountNumber?.message}
                  disabled={isEditing}
                  sx={{
                    backgroundColor: isEditing ? CES_TOKENS.statusDisabledBg : 'transparent',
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
                  <InputLabel id="channel-label">Channel</InputLabel>
                  <Select
                    labelId="channel-label"
                    id="channel-select"
                    {...field}
                    label="Channel"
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
                  <InputLabel id="payment-type-label">Payment Type</InputLabel>
                  <Select
                    labelId="payment-type-label"
                    id="payment-type-select"
                    {...field}
                    label="Payment Type"
                  >
                    <MenuItem value="RTP">RTP</MenuItem>
                  </Select>
                </FormControl>
              )}
            />
          </Grid>

          {/* Product Eligibility */}
          <Grid item xs={12}>
            <Typography variant="body1" sx={{ mb: 1, fontWeight: 500 }}>
              Product Eligibility
            </Typography>
            <Stack direction="row" spacing={1}>
              {['RTP-Send', 'RTP-Receive'].map((product) => (
                <Chip
                  key={product}
                  label={product}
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
                  variant={productEligibilityValue?.includes(product) ? 'filled' : 'outlined'}
                  color={productEligibilityValue?.includes(product) ? 'primary' : 'default'}
                  sx={{ cursor: 'pointer' }}
                />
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
                  label="Per-Transaction Limit"
                  type="number"
                  inputProps={{
                    step: '0.01',
                    min: '0',
                    pattern: '^[0-9]+(\\.[0-9]{1,2})?$',
                  }}
                  error={!!errors.perTxnLimit}
                  helperText={errors.perTxnLimit?.message}
                  slotProps={{
                    input: {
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
                  label="Daily Limit"
                  type="number"
                  inputProps={{
                    step: '0.01',
                    min: '0',
                    pattern: '^[0-9]+(\\.[0-9]{1,2})?$',
                  }}
                  error={!!errors.dailyLimit}
                  helperText={errors.dailyLimit?.message}
                  slotProps={{
                    input: {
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
                    <InputLabel id="deployment-label" shrink={hasValue}>
                      Deployment (Optional)
                    </InputLabel>
                    <Select
                      labelId="deployment-label"
                      id="deployment-select"
                      {...field}
                      label="Deployment (Optional)"
                      notched={hasValue}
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

        {/* Action Buttons */}
        <Box
          sx={{
            mt: 4,
            display: 'flex',
            gap: 2,
            justifyContent: 'flex-end',
            alignItems: 'center',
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
      </Card>
    </Container>
  );
}
