/** Role / multi-manager PIN directory for Bohemian Oasis. */

export type AppRole = "OWNER" | "MANAGER";

export type ManagerProfile = {
  id: string;
  name: string;
  pin: string;
  /** Hex accent used for badges / XP bar */
  color: string;
  /** Short label for UI chips */
  colorLabel: string;
};

export type AuthSession = {
  role: AppRole;
  manager?: ManagerProfile | null;
};

export function getOwnerPin(): string {
  return (process.env.NEXT_PUBLIC_OWNER_PIN || "2026").trim();
}

/** Legacy single manager pin — still accepted as Lee if directory env not set. */
export function getManagerPin(): string {
  return (process.env.NEXT_PUBLIC_MANAGER_PIN || "1234").trim();
}

/**
 * Manager directory.
 * Override via NEXT_PUBLIC_MANAGERS_JSON:
 * [{"id":"lee","name":"Lee","pin":"1234","color":"#3B82F6","colorLabel":"Blue"}, ...]
 */
export function getManagerDirectory(): ManagerProfile[] {
  const raw = process.env.NEXT_PUBLIC_MANAGERS_JSON;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m: any, i: number) => ({
          id: String(m.id || `mgr-${i}`),
          name: String(m.name || `Manager ${i + 1}`),
          pin: String(m.pin || "").trim(),
          color: String(m.color || "#3B82F6"),
          colorLabel: String(m.colorLabel || "Blue"),
        }));
      }
    } catch {
      /* fall through to defaults */
    }
  }

  return [
    {
      id: "lee",
      name: "Lee",
      pin: getManagerPin() || "1234",
      color: "#3B82F6",
      colorLabel: "Blue",
    },
    {
      id: "manager2",
      name: "Manager 2",
      pin: (process.env.NEXT_PUBLIC_MANAGER2_PIN || "5678").trim(),
      color: "#A855F7",
      colorLabel: "Purple",
    },
  ];
}

export function findManagerByPin(pin: string): ManagerProfile | null {
  const clean = String(pin || "").trim();
  if (!clean) return null;
  return getManagerDirectory().find((m) => m.pin === clean) || null;
}

export function verifyOwnerPin(pin: string): boolean {
  return String(pin || "").trim() === getOwnerPin();
}

export function resolveLoginFromPin(pin: string): AuthSession | null {
  const clean = String(pin || "").trim();
  if (!clean) return null;
  if (verifyOwnerPin(clean)) {
    return { role: "OWNER", manager: null };
  }
  const manager = findManagerByPin(clean);
  if (manager) {
    return { role: "MANAGER", manager };
  }
  return null;
}

/** @deprecated — prefer resolveLoginFromPin / findManagerByPin */
export function verifyPin(pin: string, role: AppRole): boolean {
  const clean = String(pin || "").trim();
  if (!clean) return false;
  if (role === "OWNER") return verifyOwnerPin(clean);
  return !!findManagerByPin(clean);
}

/** @deprecated */
export function resolveRoleFromPin(pin: string): AppRole | null {
  return resolveLoginFromPin(pin)?.role ?? null;
}

export const AUTH_STORAGE = {
  auth: "coliving_auth",
  role: "coliving_role",
  arcade: "bo_arcade_mode",
  managerId: "bo_manager_id",
  managerName: "bo_manager_name",
  managerColor: "bo_manager_color",
  managerColorLabel: "bo_manager_color_label",
} as const;

export function persistManagerSession(manager: ManagerProfile | null | undefined) {
  if (typeof window === "undefined") return;
  if (!manager) {
    sessionStorage.removeItem(AUTH_STORAGE.managerId);
    sessionStorage.removeItem(AUTH_STORAGE.managerName);
    sessionStorage.removeItem(AUTH_STORAGE.managerColor);
    sessionStorage.removeItem(AUTH_STORAGE.managerColorLabel);
    return;
  }
  sessionStorage.setItem(AUTH_STORAGE.managerId, manager.id);
  sessionStorage.setItem(AUTH_STORAGE.managerName, manager.name);
  sessionStorage.setItem(AUTH_STORAGE.managerColor, manager.color);
  sessionStorage.setItem(AUTH_STORAGE.managerColorLabel, manager.colorLabel);
}

export function loadManagerSession(): ManagerProfile | null {
  if (typeof window === "undefined") return null;
  const id = sessionStorage.getItem(AUTH_STORAGE.managerId);
  const name = sessionStorage.getItem(AUTH_STORAGE.managerName);
  const color = sessionStorage.getItem(AUTH_STORAGE.managerColor);
  const colorLabel = sessionStorage.getItem(AUTH_STORAGE.managerColorLabel);
  if (!id || !name || !color) return null;
  return {
    id,
    name,
    pin: "",
    color,
    colorLabel: colorLabel || "Blue",
  };
}
