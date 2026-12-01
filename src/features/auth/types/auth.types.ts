/**
 * Authenticated user profile returned by `/api/v1/auth/*`.
 */
export interface UserProfile {
  displayName: string;
  role: string;
  heldClients: string[];
}

/**
 * Authentication response containing the opaque Bearer token and user profile.
 */
export interface AuthResult {
  token: string;
  user: UserProfile;
}

/**
 * Public login configuration returned by `GET /api/v1/auth/config`.
 */
export interface LoginConfigResponse {
  adminFallbackEnabled: boolean;
}

/**
 * Administrator fallback credentials payload for `POST /api/v1/auth/login`.
 */
export interface LoginRequest {
  username: string;
  password: string;
}
