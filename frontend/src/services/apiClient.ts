import type { DifficultyLevel, GameId } from '../types';
import type { GameSessionRecord, LeaderboardEntry, UserProfile } from '../types/analyticsTypes';

const configuredBaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '')
    : '';

export interface ApiUser {
  id: number;
  username: string;
  email: string;
  display_name: string;
  bio: string;
  fitness_goal: string;
  is_active: boolean;
  created_at: string;
}

export interface ApiAuthResponse {
  access_token: string;
  token_type: string;
  expires_at: string;
  user: ApiUser;
}

export interface ApiUserStats {
  user_id: number;
  total_games_played: number;
  total_score: number;
  highest_score: number;
  total_duration_seconds: number;
  total_jumps: number;
  total_squats: number;
  total_move_left: number;
  total_move_right: number;
  average_accuracy: number | null;
  best_score_by_game: Record<GameId, number>;
  updated_at: string;
}

interface ApiGameSession {
  id: number;
  user_id: number;
  game_id: GameId;
  game_title: string;
  difficulty: DifficultyLevel;
  score: number;
  duration_seconds: number;
  jumps: number;
  squats: number;
  move_left: number;
  move_right: number;
  movement_accuracy: number | null;
  orbs_collected: number | null;
  obstacles_cleared: number | null;
  reps_completed: number | null;
  stability_percent: number | null;
  played_at: string;
}

interface ApiLeaderboardRow {
  rank: number;
  username: string;
  display_name: string;
  total_score: number;
  best_score: number;
  games_played: number;
  game_id: string | null;
}

function mapApiUser(u: ApiUser): UserProfile {
  return {
    username: u.username,
    displayName: u.display_name,
    bio: u.bio,
    fitnessGoal: u.fitness_goal,
    createdAt: u.created_at,
  };
}

function mapApiSession(s: ApiGameSession): GameSessionRecord {
  return {
    id: String(s.id),
    gameId: s.game_id,
    gameTitle: s.game_title,
    score: s.score,
    durationSeconds: s.duration_seconds,
    difficulty: s.difficulty,
    playedAt: s.played_at,
    jumps: s.jumps,
    squats: s.squats,
    moveLeft: s.move_left,
    moveRight: s.move_right,
    movementAccuracy: s.movement_accuracy,
    orbsCollected: s.orbs_collected ?? undefined,
    obstaclesCleared: s.obstacles_cleared ?? undefined,
    repsCompleted: s.reps_completed ?? undefined,
    stabilityPercent: s.stability_percent ?? undefined,
  };
}

/**
 * Reusable FastAPI backend client for MovePlay AI.
 * Sends strictly gameplay telemetry & profile metadata — never webcam videos or secrets.
 */
class MovePlayApiClient {
  public readonly baseUrl: string = configuredBaseUrl;
  private tokenGetter: () => string | null = () => null;

  public setTokenGetter(getter: () => string | null): void {
    this.tokenGetter = getter;
  }

  public isBackendConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  private async request<T>(path: string, init?: RequestInit, requireAuth = false): Promise<T> {
    if (!this.isBackendConfigured()) {
      throw new Error('Backend URL is not configured (set VITE_API_BASE_URL to connect).');
    }

    const token = this.tokenGetter();
    if (requireAuth && !token) {
      throw new Error('Sign in required to perform this action.');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
      });
    } catch {
      throw new Error(
        'Cannot reach the MovePlay AI backend server. Check your connection or continue in local mode.'
      );
    }

    if (!response.ok) {
      let detail = `API request failed (${response.status})`;
      try {
        const errBody = (await response.json()) as { detail?: string };
        if (typeof errBody.detail === 'string') {
          detail = errBody.detail;
        }
      } catch {
        // Ignore JSON parse errors on non-JSON error responses
      }
      throw new Error(detail);
    }

    return (await response.json()) as T;
  }

  // Auth endpoints
  public async register(payload: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    fitnessGoal?: string;
  }): Promise<ApiAuthResponse> {
    return this.request<ApiAuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: payload.username,
        email: payload.email,
        password: payload.password,
        display_name: payload.displayName,
        fitness_goal: payload.fitnessGoal ?? '',
      }),
    });
  }

  public async login(identifier: string, password: string): Promise<ApiAuthResponse> {
    return this.request<ApiAuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
  }

  public async logout(): Promise<void> {
    await this.request<{ message: string }>('/api/v1/auth/logout', { method: 'POST' }, true);
  }

  public async getMe(): Promise<UserProfile> {
    const user = await this.request<ApiUser>('/api/v1/auth/me', undefined, true);
    return mapApiUser(user);
  }

  // User profile & stats
  public async updateProfile(patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'fitnessGoal'>>): Promise<UserProfile> {
    const user = await this.request<ApiUser>(
      '/api/v1/users/me',
      {
        method: 'PUT',
        body: JSON.stringify({
          display_name: patch.displayName,
          bio: patch.bio,
          fitness_goal: patch.fitnessGoal,
        }),
      },
      true
    );
    return mapApiUser(user);
  }

  public async getMyStats(): Promise<ApiUserStats> {
    return this.request<ApiUserStats>('/api/v1/users/me/stats', undefined, true);
  }

  // Game sessions & scores
  public async recordGameSession(session: Omit<GameSessionRecord, 'id' | 'playedAt'>): Promise<GameSessionRecord> {
    const saved = await this.request<ApiGameSession>(
      '/api/v1/games/sessions',
      {
        method: 'POST',
        body: JSON.stringify({
          game_id: session.gameId,
          game_title: session.gameTitle,
          difficulty: session.difficulty,
          score: Math.round(session.score),
          duration_seconds: Math.max(1, Math.round(session.durationSeconds)),
          jumps: Math.max(0, session.jumps ?? 0),
          squats: Math.max(0, session.squats ?? 0),
          move_left: Math.max(0, session.moveLeft ?? 0),
          move_right: Math.max(0, session.moveRight ?? 0),
          movement_accuracy: session.movementAccuracy,
          orbs_collected: session.orbsCollected ?? null,
          obstacles_cleared: session.obstaclesCleared ?? null,
          reps_completed: session.repsCompleted ?? null,
          stability_percent: session.stabilityPercent ?? null,
        }),
      },
      true
    );
    return mapApiSession(saved);
  }

  public async fetchGameHistory(gameId?: GameId, limit = 50): Promise<GameSessionRecord[]> {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (gameId) qs.set('game_id', gameId);
    const rows = await this.request<ApiGameSession[]>(`/api/v1/games/sessions?${qs.toString()}`, undefined, true);
    return rows.map(mapApiSession);
  }

  // Leaderboard (public read, optional game mode filter)
  public async fetchLeaderboard(
    gameId?: GameId,
    limit = 20,
    currentUsername?: string
  ): Promise<LeaderboardEntry[]> {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (gameId) qs.set('game_id', gameId);
    const rows = await this.request<ApiLeaderboardRow[]>(`/api/v1/leaderboard?${qs.toString()}`);
    return rows.map((row) => ({
      rank: row.rank,
      username: row.username,
      displayName: row.display_name,
      totalScore: row.total_score,
      bestScore: row.best_score,
      gamesPlayed: row.games_played,
      isCurrentUser: Boolean(currentUsername && row.username === currentUsername),
    }));
  }
}

export const apiClient = new MovePlayApiClient();
