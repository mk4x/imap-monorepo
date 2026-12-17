import apiRequest from "../client";
import { authStorage } from "../authStorage";
import { ENDPOINTS } from "../endpoints";
import type {
  LoginRequest,
  RefreshRequest,
  TokenPair,
  AccessToken,
  Me,
  ChangeRoleRequest,
  CreateWorkerRequest,
} from "../types/auth";

export const authService = {
  // Login service
  login: async (creds: LoginRequest): Promise<TokenPair> => {
    return apiRequest<TokenPair>(ENDPOINTS.auth.login, {
      method: "POST",
      body: JSON.stringify(creds),
      _skipAuth: true,
    });
  },

  logout(): void {
    authStorage.clear();
  },

  // Refresh service
  refresh: async (refreshToken: RefreshRequest): Promise<AccessToken> => {
    return apiRequest<AccessToken>(ENDPOINTS.auth.refresh, {
      method: "POST",
      body: JSON.stringify(refreshToken),
    });
  },

  // User info
  getMe: async (): Promise<Me> => {
    return apiRequest<Me>(ENDPOINTS.auth.me, {
      method: "GET",
    });
  },

  listUsers: async (): Promise<Me[]> => {
    return apiRequest<Me[]>(ENDPOINTS.staff.listUsers, {
      method: "GET",
    });
  },

  createWorker: async (creds: CreateWorkerRequest): Promise<Me> => {
    return apiRequest<Me>(ENDPOINTS.staff.createWorker, {
      method: "POST",
      body: JSON.stringify(creds),
    });
  },

  changeRole: async (id: number, role: ChangeRoleRequest): Promise<Me> => {
    return apiRequest<Me>(ENDPOINTS.staff.changeRole(id), {
      method: "PATCH",
      body: JSON.stringify(role),
    });
  },
};
