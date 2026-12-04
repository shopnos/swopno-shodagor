import type { User } from "firebase/auth";

export type UserRole = "super_admin" | "manager" | "packer" | "customer";

export type AuthenticatedUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole | null;
  emailVerified: boolean;
};

export function isUserRole(value: unknown): value is UserRole {
  return (
    value === "super_admin" ||
    value === "manager" ||
    value === "packer" ||
    value === "customer"
  );
}

/** Convert a Firebase user and verified ID-token claims into app-safe data. */
export async function toAuthenticatedUser(user: User): Promise<AuthenticatedUser> {
  const token = await user.getIdTokenResult();
  const roleClaim: unknown = token.claims.role;

  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role: isUserRole(roleClaim) ? roleClaim : null,
    emailVerified: user.emailVerified,
  };
}
