import { http, HttpResponse } from 'msw';
import type {
  AuthResult,
  LoginConfigResponse,
  UserProfile,
} from '../features/auth/types/auth.types';
import type {
  ClientResponse,
  EntitlementResponse,
  PagedEntitlementResponse,
} from '../features/entitlements/types/entitlement.types';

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

  http.get('/api/v1/ref/clients', () => {
    return HttpResponse.json(mockClients);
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

    let filtered = mockEntitlements.filter((item) => {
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
