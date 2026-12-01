import { httpRequest } from '../../../shared/api/httpClient';
import type {
  AuthResult,
  LoginConfigResponse,
  LoginRequest,
  UserProfile,
} from '../types/auth.types';

/**
 * Authenticates via mock corporate SSO (`POST /api/v1/auth/sso`).
 */
export function signInSso(): Promise<AuthResult> {
  return httpRequest<AuthResult>('/api/v1/auth/sso', {
    method: 'POST',
    skipUnauthorizedHandler: true,
  });
}

/**
 * Authenticates via administrator fallback credentials (`POST /api/v1/auth/login`).
 */
export function signInAdmin(credentials: LoginRequest): Promise<AuthResult> {
  return httpRequest<AuthResult>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
    skipUnauthorizedHandler: true,
  });
}

/**
 * Signs out the current session (`POST /api/v1/auth/logout`).
 */
export function signOut(): Promise<void> {
  return httpRequest<void>('/api/v1/auth/logout', {
    method: 'POST',
    skipUnauthorizedHandler: true,
  });
}

/**
 * Retrieves the currently authenticated user profile (`GET /api/v1/auth/me`).
 */
export function getCurrentUser(): Promise<UserProfile> {
  return httpRequest<UserProfile>('/api/v1/auth/me');
}

/**
 * Retrieves public login configuration (`GET /api/v1/auth/config`).
 */
export function getLoginConfig(): Promise<LoginConfigResponse> {
  return httpRequest<LoginConfigResponse>('/api/v1/auth/config', {
    skipUnauthorizedHandler: true,
  });
}
