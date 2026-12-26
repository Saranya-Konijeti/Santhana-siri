import type { Role } from '@prisma/client';

export interface AuthPrincipal {
  sub: string;
  role: Role;
  username: string;
  personId: string | null;
  forcePasswordChange: boolean;
}
