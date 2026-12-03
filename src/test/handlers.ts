import { http, HttpResponse } from 'msw';
import type {
  AuthResult,
  LoginConfigResponse,
  UserProfile,
} from '../features/auth/types/auth.types';
import type {
  ClientResponse,
  CreateEntitlementRequest,
  DeploymentResponse,
  EntitlementResponse,
  PagedEntitlementResponse,
  UpdateEntitlementRequest,
} from '../features/entitlements/types/entitlement.types';
import type { CheckEntitlementRequest } from '../features/entitlement-check/types/check.types';
import type { ReportResponse } from '../features/reports/types/reports.types';

export const mockReportResponse: ReportResponse = {
  metrics: {
    totalChecks: 1284,
    allowed: 1190,
    denied: 94,
    allowedRate: 92.7,
    deniedRate: 7.3,
    limitChanges: 18,
    activeEntitlements: 56,
  },
  dailyChecks: [
    { date: '2026-12-01', allowedCount: 150, deniedCount: 10 },
    { date: '2026-12-02', allowedCount: 0, deniedCount: 0 },
    { date: '2026-12-03', allowedCount: 210, deniedCount: 22 },
  ],
  auditLog: [
    {
      id: 'audit-1',
      timestamp: '2026-12-03T14:05:00Z',
      user: 'Bank User',
      action: 'Check 1234',
      result: 'Allowed',
      clientId: 'Qualia',
      accountNumber: '1234',
      eventType: 'CHECK',
    },
    {
      id: 'audit-2',
      timestamp: '2026-12-03T13:00:00Z',
      user: 'Admin',
      action: 'Edit 5678',
      result: 'Saved',
      clientId: 'SoftPro',
      accountNumber: '5678',
      eventType: 'EDIT',
    },
    {
      id: 'audit-3',
      timestamp: '2026-12-02T09:30:00Z',
      user: 'Bank User',
      action: 'Check 9999',
      result: 'Denied',
      clientId: 'Qualia',
      accountNumber: '9999',
      eventType: 'CHECK',
    },
  ],
  auditLogTotalElements: 4,
};

export const mockReportSecondPage: ReportResponse = {
  ...mockReportResponse,
  auditLog: [
    {
      id: 'audit-4',
      timestamp: '2026-12-01T08:15:00Z',
      user: 'Bank User',
      action: 'Sign in (SSO)',
      result: 'Success',
      clientId: null,
      accountNumber: null,
      eventType: 'SIGN_IN',
    },
  ],
};

export const mockBankUser: UserProfile = {
  displayName: 'Bank User',
  role: 'Operations',
  heldClients: ['Qualia', 'SoftPro'],
};

export const mockAdminUser: UserProfile = {
  displayName: 'Admin',
  role: 'Administrator',
  heldClients: ['Qualia', 'SoftPro'],
};

export const mockClients: ClientResponse[] = [
  {
    clientId: 'qualia',
    clientName: 'Qualia',
    channels: ['Qualia Shield'],
  },
  {
    clientId: 'softpro',
    clientName: 'SoftPro',
    channels: ['SoftPro'],
  },
];

export const mockDeployments: DeploymentResponse[] = [
  {
    deploymentId: 'D1234',
    name: 'Production',
  },
  {
    deploymentId: 'D5678',
    name: 'Staging',
  },
];

export const mockEntitlements: EntitlementResponse[] = [
  {
    id: '1234-RTP',
    client: 'Qualia',
    accountNumber: '1234',
    channel: 'Qualia Shield',
    productEligibility: ['RTP-Send'],
    paymentType: 'RTP',
    perTxnLimit: 25000,
    dailyLimit: 250000,
    deploymentId: 'D1234',
  },
  {
    id: '4567-RTP',
    client: 'Qualia',
    accountNumber: '4567',
    channel: 'Qualia Shield',
    productEligibility: ['RTP-Send', 'RTP-Receive'],
    paymentType: 'RTP',
    perTxnLimit: 20000,
    dailyLimit: 750000,
    deploymentId: 'D1234',
  },
  {
    id: '7777-RTP',
    client: 'SoftPro',
    accountNumber: '7777',
    channel: 'SoftPro',
    productEligibility: ['RTP-Send'],
    paymentType: 'RTP',
    perTxnLimit: 15000,
    dailyLimit: 500000,
    deploymentId: 'D5678',
  },
  {
    id: '8765-RTP',
    client: 'Qualia',
    accountNumber: '8765',
    channel: 'Qualia Shield',
    productEligibility: ['RTP-Receive'],
    paymentType: 'RTP',
    perTxnLimit: 10000,
    dailyLimit: 300000,
    deploymentId: null,
  },
  {
    id: '8901-RTP',
    client: 'SoftPro',
    accountNumber: '8901',
    channel: 'SoftPro',
    productEligibility: ['RTP-Send'],
    paymentType: 'RTP',
    perTxnLimit: 2500,
    dailyLimit: 250000,
    deploymentId: null,
  },
];

function sortEntitlements(
  items: EntitlementResponse[],
  sortParam: string | null,
): EntitlementResponse[] {
  if (!sortParam) {
    return items;
  }
  const [field, dir = 'asc'] = sortParam.split(',');
  const multiplier = dir === 'desc' ? -1 : 1;

  return [...items].sort((a, b) => {
    const getVal = (item: EntitlementResponse): string | number => {
      switch (field) {
        case 'client':
          return item.client;
        case 'accountNumber':
          return item.accountNumber;
        case 'channel':
          return item.channel;
        case 'productEligibility':
          return item.productEligibility.join(',');
        case 'paymentType':
          return item.paymentType;
        case 'perTxnLimit':
          return item.perTxnLimit;
        case 'dailyLimit':
          return item.dailyLimit;
        case 'deploymentId':
          return item.deploymentId ?? '';
        default:
          return item.client;
      }
    };
    const va = getVal(a);
    const vb = getVal(b);
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * multiplier;
    }
    return String(va).localeCompare(String(vb)) * multiplier;
  });
}

const createdEntitlements: EntitlementResponse[] = [...mockEntitlements];

export const handlers = [
  http.get('/api/v1/auth/config', () => {
    const body: LoginConfigResponse = { adminFallbackEnabled: true };
    return HttpResponse.json(body);
  }),

  http.post('/api/v1/auth/sso', () => {
    const body: AuthResult = {
      token: 'sso-token-123',
      user: mockBankUser,
    };
    return HttpResponse.json(body);
  }),

  http.post('/api/v1/auth/login', async ({ request }) => {
    const payload = (await request.json()) as { username?: string; password?: string };
    if (payload.username === 'admin@bank.com' && payload.password === 'valid-pass') {
      const body: AuthResult = {
        token: 'admin-token-456',
        user: mockAdminUser,
      };
      return HttpResponse.json(body);
    }

    return HttpResponse.json(
      {
        type: 'about:blank',
        title: 'Unauthorized',
        status: 401,
        detail: 'Invalid username or password',
        code: 'UNAUTHORIZED',
      },
      { status: 401 },
    );
  }),

  http.get('/api/v1/auth/me', ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'Authentication required',
          code: 'UNAUTHORIZED',
        },
        { status: 401 },
      );
    }
    return HttpResponse.json(mockBankUser);
  }),

  http.post('/api/v1/auth/logout', () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/v1/reports', ({ request }) => {
    const page = new URL(request.url).searchParams.get('page');
    return HttpResponse.json(page === '1' ? mockReportSecondPage : mockReportResponse);
  }),

  http.get('/api/v1/ref/clients', () => {
    return HttpResponse.json(mockClients);
  }),

  http.get('/api/v1/ref/deployments', () => {
    return HttpResponse.json(mockDeployments);
  }),

  http.get('/api/v1/entitlements/:id', ({ params }) => {
    const { id } = params;
    const entitlement = createdEntitlements.find((e) => e.id === id);
    if (!entitlement) {
      return HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Entitlement not found',
          code: 'NOT_FOUND',
        },
        { status: 404 },
      );
    }
    return HttpResponse.json(entitlement);
  }),

  http.post('/api/v1/entitlements/check', async ({ request }) => {
    const input = (await request.json()) as CheckEntitlementRequest;
    const entitlement = createdEntitlements.find(
      (item) => item.id === `${input.accountNumber}-${input.paymentType}`,
    );
    if (!entitlement) {
      return HttpResponse.json({
        allowed: false,
        reason: 'NO_ENTITLEMENT',
        message: `No entitlement found for account ${input.accountNumber} and payment type RTP`,
      });
    }
    if (entitlement.channel !== input.channel) {
      return HttpResponse.json({
        allowed: false,
        reason: 'NOT_ELIGIBLE',
        message: `Channel ${input.channel} not entitled`,
      });
    }
    if (!entitlement.productEligibility.includes('RTP-Send')) {
      return HttpResponse.json({
        allowed: false,
        reason: 'NOT_ELIGIBLE',
        message: 'Product RTP not eligible for this account',
      });
    }
    if (input.amount > entitlement.perTxnLimit) {
      return HttpResponse.json({
        allowed: false,
        reason: 'EXCEEDS_PER_TXN_LIMIT',
        message: `Amount ${input.amount.toFixed(2)} exceeds per-transaction limit of ${entitlement.perTxnLimit.toFixed(2)}`,
      });
    }
    const used = input.accountNumber === '1234' ? 240000 : 0;
    if (input.amount + used > entitlement.dailyLimit) {
      return HttpResponse.json({
        allowed: false,
        reason: 'EXCEEDS_DAILY_LIMIT',
        message: `Amount ${input.amount.toFixed(2)} would exceed daily limit of ${entitlement.dailyLimit.toFixed(2)} (current daily usage: ${used.toFixed(2)})`,
      });
    }
    return HttpResponse.json({ allowed: true, reason: 'ALLOWED', message: 'Transaction entitled' });
  }),

  http.post('/api/v1/entitlements', async ({ request }) => {
    const payload = (await request.json()) as CreateEntitlementRequest;

    if (!payload.client || !payload.accountNumber || !payload.channel) {
      return HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Validation Error',
          status: 400,
          detail: 'Validation failed',
          code: 'VALIDATION_ERROR',
          errors: [
            {
              field: payload.client ? 'other' : 'client',
              message: payload.client ? 'Other field' : 'client is required',
            },
          ],
        },
        { status: 400 },
      );
    }

    // Check for duplicate: same accountNumber + paymentType
    const duplicate = createdEntitlements.find(
      (e) => e.accountNumber === payload.accountNumber && e.paymentType === 'RTP',
    );
    if (duplicate) {
      return HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'An entitlement already exists for this Account and Payment Type.',
          code: 'DUPLICATE_ENTITLEMENT',
        },
        { status: 409 },
      );
    }

    const newId = `${payload.accountNumber}-RTP`;
    const created: EntitlementResponse = {
      id: newId,
      client: payload.client,
      accountNumber: payload.accountNumber,
      channel: payload.channel,
      productEligibility: payload.productEligibility,
      paymentType: 'RTP',
      perTxnLimit: payload.perTxnLimit,
      dailyLimit: payload.dailyLimit,
      deploymentId: payload.deploymentId || null,
    };
    createdEntitlements.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put('/api/v1/entitlements/:id', async ({ params, request }) => {
    const { id } = params;
    const payload = (await request.json()) as UpdateEntitlementRequest & Record<string, unknown>;

    const existingIndex = createdEntitlements.findIndex((e) => e.id === id);
    if (existingIndex === -1) {
      return HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Entitlement not found',
          code: 'NOT_FOUND',
        },
        { status: 404 },
      );
    }

    const existing = createdEntitlements[existingIndex];
    const updated: EntitlementResponse = {
      ...existing,
      channel: payload.channel ?? existing.channel,
      productEligibility: payload.productEligibility ?? existing.productEligibility,
      perTxnLimit: payload.perTxnLimit ?? existing.perTxnLimit,
      dailyLimit: payload.dailyLimit ?? existing.dailyLimit,
      deploymentId:
        'deploymentId' in payload ? (payload.deploymentId ?? null) : existing.deploymentId,
    };

    createdEntitlements[existingIndex] = updated;
    return HttpResponse.json(updated);
  }),

  http.get('/api/v1/entitlements', ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
    const client = url.searchParams.get('client') ?? '';
    const channel = url.searchParams.get('channel') ?? '';
    const paymentType = url.searchParams.get('paymentType') ?? '';
    const sort = url.searchParams.get('sort');
    const page = Number(url.searchParams.get('page') ?? '0');
    const size = Number(url.searchParams.get('size') ?? '10');

    let filtered = createdEntitlements.filter((item) => {
      if (
        search &&
        !item.accountNumber.toLowerCase().includes(search) &&
        !item.client.toLowerCase().includes(search)
      ) {
        return false;
      }
      if (client && item.client !== client) {
        return false;
      }
      if (channel && item.channel !== channel) {
        return false;
      }
      if (paymentType && item.paymentType !== paymentType) {
        return false;
      }
      return true;
    });

    filtered = sortEntitlements(filtered, sort);

    const totalElements = filtered.length;
    const totalPages = Math.ceil(totalElements / size);
    const start = page * size;
    const content = filtered.slice(start, start + size);

    const body: PagedEntitlementResponse = {
      content,
      totalElements,
      totalPages,
      number: page,
      size,
    };
    return HttpResponse.json(body);
  }),
];
