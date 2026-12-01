import { http, HttpResponse } from 'msw';
import type {
  AuthResult,
  LoginConfigResponse,
  UserProfile,
} from '../features/auth/types/auth.types';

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
];
