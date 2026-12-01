export const AUTH_TOKEN_STORAGE_KEY = 'ces_auth_token';

/**
 * Field-level validation error entry returned in RFC 9457 ProblemDetail payloads.
 */
export interface ProblemFieldError {
  field: string;
  message: string;
}

/**
 * RFC 9457 ProblemDetail payload extended with CES `code`, `correlationId`, and `errors`.
 */
export interface ProblemDetailPayload {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  correlationId?: string;
  errors?: ProblemFieldError[];
}

/**
 * Typed error thrown by {@link httpRequest} when the server responds with a non-2xx status.
 */
export class ProblemDetailError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly correlationId?: string;
  readonly errors: ProblemFieldError[];

  constructor(status: number, payload: ProblemDetailPayload) {
    const message = payload.detail || payload.title || `HTTP ${status}`;
    super(message);
    this.name = 'ProblemDetailError';
    this.status = status;
    this.code = payload.code ?? 'HTTP_ERROR';
    this.detail = message;
    this.correlationId = payload.correlationId;
    this.errors = payload.errors ?? [];
  }
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a callback invoked when a protected endpoint returns HTTP 401.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

/**
 * Reads the persisted Bearer token from `sessionStorage`.
 */
export function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Persists or clears the Bearer token in `sessionStorage`.
 */
export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

/**
 * Options for {@link httpRequest}.
 */
export interface HttpRequestOptions extends RequestInit {
  /** Skip clearing session and invoking unauthorizedHandler on 401 (used by login). */
  skipUnauthorizedHandler?: boolean;
}

/**
 * Centralized fetch wrapper attaching `Authorization: Bearer <token>`,
 * parsing RFC 9457 ProblemDetail errors, and handling 401 session expiry.
 */
export async function httpRequest<T>(url: string, options: HttpRequestOptions = {}): Promise<T> {
  const { skipUnauthorizedHandler = false, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...rest,
    headers,
  });

  if (response.status === 401 && !skipUnauthorizedHandler) {
    setStoredToken(null);
    unauthorizedHandler?.();
  }

  if (!response.ok) {
    let payload: ProblemDetailPayload = {};
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('json')) {
      try {
        const parsed: unknown = await response.json();
        if (parsed && typeof parsed === 'object') {
          payload = parsed as ProblemDetailPayload;
        }
      } catch {
        payload = {};
      }
    }
    throw new ProblemDetailError(response.status, payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
