/** Role PIN helpers — values come from NEXT_PUBLIC_* env with local defaults. */

export type AppRole = "OWNER" | "MANAGER";

export function getOwnerPin(): string {
  return (process.env.NEXT_PUBLIC_OWNER_PIN || "2026").trim();
}

export function getManagerPin(): string {
  return (process.env.NEXT_PUBLIC_MANAGER_PIN || "1234").trim();
}

export function verifyPin(pin: string, role: AppRole): boolean {
  const clean = String(pin || "").trim();
  if (!clean) return false;
  if (role === "OWNER") return clean === getOwnerPin();
  return clean === getManagerPin();
}

/** Resolve role from PIN alone (Owner PIN wins if both somehow match). */
export function resolveRoleFromPin(pin: string): AppRole | null {
  const clean = String(pin || "").trim();
  if (!clean) return null;
  if (clean === getOwnerPin()) return "OWNER";
  if (clean === getManagerPin()) return "MANAGER";
  return null;
}

export const AUTH_STORAGE = {
  auth: "coliving_auth",
  role: "coliving_role",
  arcade: "bo_arcade_mode",
} as const;
