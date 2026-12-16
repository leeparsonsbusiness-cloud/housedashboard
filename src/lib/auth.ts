/** Role / Staff-directory auth for Bohemian Oasis (Google Sheet "Staff" tab). */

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

/** Public staff row from the Staff sheet (never includes PIN). */
export type StaffProfile = {
  id: string;
  name: string;
  role: AppRole;
  color: string;
  colorLabel: string;
  active?: boolean;
  email?: string;
};

export type AuthSession = {
  role: AppRole;
  /** Logged-in staff identity (Name + Color from Staff tab). */
  staff: StaffProfile | null;
  /** Present when role is MANAGER — used for tour claim / XP attribution. */
  manager?: ManagerProfile | null;
};

export function getOwnerPin(): string {
  return (process.env.NEXT_PUBLIC_OWNER_PIN || "2026").trim();
}

/** Legacy single manager pin — still accepted as Lee if Staff sheet unavailable. */
export function getManagerPin(): string {
  return (process.env.NEXT_PUBLIC_MANAGER_PIN || "1234").trim();
}

const COLOR_LABELS: Record<string, string> = {
  "#3B82F6": "Blue",
  "#A855F7": "Purple",
  "#8B5CF6": "Violet",
  "#D97706": "Amber",
  "#EA580C": "Orange",
  "#22C55E": "Green",
  "#10B981": "Emerald",
  "#EF4444": "Red",
  "#F43F5E": "Rose",
  "#64748B": "Slate",
  "#14B8A6": "Teal",
};

export function colorLabelFromColor(color: string, fallback?: string): string {
  if (fallback && fallback.trim() && !fallback.trim().startsWith("#")) return fallback.trim();
  const hex = String(color || "").trim().toUpperCase();
  return COLOR_LABELS[hex] || hex || "Blue";
}

export function staffToManagerProfile(staff: StaffProfile): ManagerProfile {
  return {
    id: staff.id,
    name: staff.name,
    pin: "",
    color: staff.color,
    colorLabel: colorLabelFromColor(staff.color, staff.colorLabel),
  };
}

export function sessionFromStaff(staff: StaffProfile): AuthSession {
  const role = staff.role === "OWNER" ? "OWNER" : "MANAGER";
  const profile: StaffProfile = {
    ...staff,
    role,
    colorLabel: colorLabelFromColor(staff.color, staff.colorLabel),
  };
  return {
    role,
    staff: profile,
    manager: role === "MANAGER" ? staffToManagerProfile(profile) : null,
  };
}

/**
 * Local fallback manager directory (used only if Staff sheet is unreachable).
 * Override via NEXT_PUBLIC_MANAGERS_JSON.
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
          colorLabel: colorLabelFromColor(m.color, m.colorLabel),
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

/** Offline / env fallback when Staff sheet verifyPin is unavailable. */
export function resolveLoginFromPin(pin: string): AuthSession | null {
  const clean = String(pin || "").trim();
  if (!clean) return null;
  if (verifyOwnerPin(clean)) {
    const staff: StaffProfile = {
      id: "owner-geo",
      name: "Geo",
      role: "OWNER",
      color: "#D97706",
      colorLabel: "Amber",
    };
    return { role: "OWNER", staff, manager: null };
  }
  const manager = findManagerByPin(clean);
  if (manager) {
    const staff: StaffProfile = {
      id: manager.id,
      name: manager.name,
      role: "MANAGER",
      color: manager.color,
      colorLabel: manager.colorLabel,
    };
    return { role: "MANAGER", staff, manager };
  }
  return null;
}

/** @deprecated — prefer Staff sheet verifyPin */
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
  /** @deprecated arcade mode removed — key cleared on boot */
  arcade: "bo_arcade_mode",
  managerId: "bo_manager_id",
  managerName: "bo_manager_name",
  managerColor: "bo_manager_color",
  managerColorLabel: "bo_manager_color_label",
  staffId: "bo_staff_id",
  staffName: "bo_staff_name",
  staffColor: "bo_staff_color",
  staffColorLabel: "bo_staff_color_label",
  staffRole: "bo_staff_role",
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
    colorLabel: colorLabelFromColor(color, colorLabel || ""),
  };
}

export function persistStaffSession(staff: StaffProfile | null | undefined) {
  if (typeof window === "undefined") return;
  if (!staff) {
    sessionStorage.removeItem(AUTH_STORAGE.staffId);
    sessionStorage.removeItem(AUTH_STORAGE.staffName);
    sessionStorage.removeItem(AUTH_STORAGE.staffColor);
    sessionStorage.removeItem(AUTH_STORAGE.staffColorLabel);
    sessionStorage.removeItem(AUTH_STORAGE.staffRole);
    return;
  }
  sessionStorage.setItem(AUTH_STORAGE.staffId, staff.id);
  sessionStorage.setItem(AUTH_STORAGE.staffName, staff.name);
  sessionStorage.setItem(AUTH_STORAGE.staffColor, staff.color);
  sessionStorage.setItem(AUTH_STORAGE.staffColorLabel, staff.colorLabel);
  sessionStorage.setItem(AUTH_STORAGE.staffRole, staff.role);
}

export function loadStaffSession(): StaffProfile | null {
  if (typeof window === "undefined") return null;
  const id = sessionStorage.getItem(AUTH_STORAGE.staffId);
  const name = sessionStorage.getItem(AUTH_STORAGE.staffName);
  const color = sessionStorage.getItem(AUTH_STORAGE.staffColor);
  const colorLabel = sessionStorage.getItem(AUTH_STORAGE.staffColorLabel);
  const role = sessionStorage.getItem(AUTH_STORAGE.staffRole) as AppRole | null;
  if (!id || !name || !color || (role !== "OWNER" && role !== "MANAGER")) return null;
  return {
    id,
    name,
    role,
    color,
    colorLabel: colorLabelFromColor(color, colorLabel || ""),
  };
}

export function normalizePublicStaffRow(raw: any, index = 0): StaffProfile | null {
  if (!raw) return null;
  const name = String(raw.name || raw.Name || "").trim();
  if (!name) return null;
  const roleRaw = String(raw.role || raw.Role || "").trim().toUpperCase();
  const role: AppRole = roleRaw === "OWNER" ? "OWNER" : "MANAGER";
  const color = String(raw.color || raw.Color || "#3B82F6").trim() || "#3B82F6";
  const colorLabel = String(
    colorLabelFromColor(color, String(raw.colorLabel || raw.ColorLabel || ""))
  ).trim();
  const email = String(raw.email || raw.Email || "").trim();
  return {
    id: String(raw.id || `staff-${index}`),
    name,
    role,
    color,
    colorLabel,
    active: raw.active !== false,
    ...(email ? { email } : {}),
  };
}
