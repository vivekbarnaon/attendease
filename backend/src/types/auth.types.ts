import type { Role } from "../generated/prisma/enums.js";

export interface SafeDepartment {
  id: string;
  name: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  department: SafeDepartment | null;
  designation: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthTokenPayload {
  sub: string;
  role: Role;
  tokenVersion: number;
}
