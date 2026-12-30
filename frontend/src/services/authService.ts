import { apiClient, type ApiUser } from './apiClient';

const TOKEN_STORAGE_KEY = 'moveplay_ai_jwt_token_v1';

/**
 * Manages JWT token persistence & auth flows for the MovePlay AI FastAPI backend.
 * Never stores plaintext passwords or backend secrets in the browser.
 */
class AuthService {
  constructor() {
    apiClient.setTokenGetter(() => this.getToken());
  }

  public getToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  public isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  private setToken(token: string | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors cleanly
    }
  }

  public async register(input: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    fitnessGoal?: string;
  }): Promise<ApiUser> {
    const res = await apiClient.register(input);
    this.setToken(res.access_token);
    return res.user;
  }

  public async login(identifier: string, password: string): Promise<ApiUser> {
    const res = await apiClient.login(identifier, password);
    this.setToken(res.access_token);
    return res.user;
  }

  public async logout(): Promise<void> {
    try {
      if (apiClient.isBackendConfigured() && this.getToken()) {
        await apiClient.logout();
      }
    } finally {
      this.setToken(null);
    }
  }
}

export const authService = new AuthService();
