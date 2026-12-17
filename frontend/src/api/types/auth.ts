export type StaffRole = "worker" | "admin" | "superadmin";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RefreshRequest {
  refresh: string;
}

export interface ChangeRoleRequest {
  role: StaffRole;
}

export interface CreateWorkerRequest {
  username: string;
  password: string;
}

//--------------------------------
// Responses

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface AccessToken {
  access: string;
}

export interface Me {
  id: number;
  username: string;
  role: StaffRole;
}
