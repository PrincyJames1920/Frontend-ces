import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import {
  getStoredToken,
  httpRequest,
  ProblemDetailError,
  registerUnauthorizedHandler,
  setStoredToken,
} from './httpClient';
import { server } from '../../test/server';

describe('httpClient (US-002)', () => {
  it('attaches Bearer token from sessionStorage and parses JSON response', async () => {
    setStoredToken('test-bearer');
    expect(getStoredToken()).toBe('test-bearer');

    let capturedAuth: string | null = null;
    server.use(
      http.get('/api/v1/test-ok', ({ request }) => {
        capturedAuth = request.headers.get('Authorization');
        return HttpResponse.json({ ok: true });
      }),
    );

    const data = await httpRequest<{ ok: boolean }>('/api/v1/test-ok');
    expect(capturedAuth).toBe('Bearer test-bearer');
    expect(data).toEqual({ ok: true });
  });

  it('parses ProblemDetailError and invokes unauthorized handler on 401 for protected calls', async () => {
    setStoredToken('expired-token');
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    server.use(
      http.get('/api/v1/test-401', () => {
        return HttpResponse.json(
          {
            status: 401,
            code: 'UNAUTHORIZED',
            detail: 'Token expired',
            correlationId: 'corr-1',
          },
          { status: 401 },
        );
      }),
    );

    await expect(httpRequest('/api/v1/test-401')).rejects.toBeInstanceOf(ProblemDetailError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(getStoredToken()).toBeNull();

    registerUnauthorizedHandler(null);
  });

  it('skips unauthorized handler when skipUnauthorizedHandler is true', async () => {
    setStoredToken('keep-token');
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    server.use(
      http.post('/api/v1/test-login-401', () => {
        return HttpResponse.json(
          { status: 401, code: 'UNAUTHORIZED', detail: 'Invalid username or password' },
          { status: 401 },
        );
      }),
    );

    await expect(
      httpRequest('/api/v1/test-login-401', { method: 'POST', skipUnauthorizedHandler: true }),
    ).rejects.toMatchObject({
      status: 401,
      detail: 'Invalid username or password',
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(getStoredToken()).toBe('keep-token');

    registerUnauthorizedHandler(null);
  });

  it('returns undefined for 204 No Content and empty-body 200 responses', async () => {
    server.use(
      http.post('/api/v1/test-204', () => new HttpResponse(null, { status: 204 })),
      http.get('/api/v1/test-empty-200', () => new HttpResponse('', { status: 200 })),
    );

    await expect(httpRequest('/api/v1/test-204', { method: 'POST' })).resolves.toBeUndefined();
    await expect(httpRequest('/api/v1/test-empty-200')).resolves.toBeUndefined();
  });

  it('handles non-JSON and null-JSON error responses without throwing TypeError', async () => {
    server.use(
      http.get('/api/v1/test-text-error', () => {
        return new HttpResponse('Bad Gateway', {
          status: 502,
          headers: { 'Content-Type': 'text/plain' },
        });
      }),
      http.get('/api/v1/test-null-json-error', () => {
        return new HttpResponse('null', {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    await expect(httpRequest('/api/v1/test-text-error')).rejects.toMatchObject({
      status: 502,
      detail: 'HTTP 502',
    });
    await expect(httpRequest('/api/v1/test-null-json-error')).rejects.toMatchObject({
      status: 500,
      detail: 'HTTP 500',
    });
  });
});
