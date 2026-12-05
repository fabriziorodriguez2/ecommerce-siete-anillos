import type { AdminSessionPayload } from "@/modules/auth/session-token";

type AuthorizableUser = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  passwordChangedAt: Date;
};

function authorizeAdminSession(payload: AdminSessionPayload, user: AuthorizableUser | null) {
  if (!user || !user.isActive) return null;
  if (user.id !== payload.sub || user.email !== payload.email) return null;
  if (user.passwordChangedAt.toISOString() !== payload.passwordChangedAt) return null;

  return { id: user.id, email: user.email, name: user.name };
}

export { authorizeAdminSession, type AuthorizableUser };
