/**
 * Centralized Google Apps Script backend client for Bohemian Oasis.
 * Uses plain GET (no custom headers) and text/plain POSTs to avoid CORS preflight.
 */

export const DEFAULT_APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwp7wKLlfP6Hnc-kEW5Whu2sMruJ8n5VJzWgUH3SJd2zLsDvID_JuYosO5pYizkvC8PoQ/exec";

export function getAppsScriptUrl(): string {
  return (
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_APPS_SCRIPT_URL) ||
    DEFAULT_APPS_SCRIPT_URL
  );
}

export function getApiSecret(): string | undefined {
  const secret =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_SECRET : undefined;
  return secret && String(secret).trim() ? String(secret).trim() : undefined;
}

function withTokenQuery(url: string): string {
  const token = getApiSecret();
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

export type SheetDashboard = {
  status: string;
  leads: any[];
  tenants: any[];
  payments: any[];
  maintenance: any[];
  reminders: any[];
  /** Active Staff directory (no PINs) when Apps Script returns it */
  staff: any[];
  /** True when one or more ops arrays were missing from the response */
  backendPending: boolean;
  missingModules: string[];
};

function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

/** Unified GET — never attach custom headers. Pass role so Apps Script can strip HiddenFields for managers. */
export async function fetchDashboard(
  role: "owner" | "manager" = "owner"
): Promise<SheetDashboard> {
  let url = withTokenQuery(getAppsScriptUrl());
  const sep = url.includes("?") ? "&" : "?";
  url = `${url}${sep}role=${encodeURIComponent(role)}`;
  const res = await fetch(url);
  const data = await res.json();

  const missingModules: string[] = [];
  if (data.tenants === undefined) missingModules.push("tenants");
  // Payments intentionally disabled — never treat as a pending backend module
  if (data.maintenance === undefined) missingModules.push("maintenance");
  if (data.reminders === undefined) missingModules.push("reminders");

  return {
    status: data.status || "success",
    leads: asArray(data.leads),
    tenants: asArray(data.tenants),
    payments: [], // payment tracking disabled
    maintenance: asArray(data.maintenance),
    reminders: asArray(data.reminders),
    staff: asArray(data.staff),
    backendPending: missingModules.length > 0,
    missingModules,
  };
}

/** Public active Staff directory from the Staff sheet (Name, Role, Color — no PINs). */
export async function fetchActiveStaff(): Promise<any[]> {
  let url = withTokenQuery(getAppsScriptUrl());
  const sep = url.includes("?") ? "&" : "?";
  url = `${url}${sep}view=staff`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (Array.isArray(data.staff)) return data.staff;
    return [];
  } catch {
    return [];
  }
}

/**
 * Match a PIN against active Staff rows server-side.
 * Returns { status, staff } without ever sending the Staff PIN list to the client.
 */
export async function verifyStaffPin(pin: string): Promise<{
  status: string;
  staff?: any;
  error?: string;
}> {
  return postSheetAction({
    action: "verifyPin",
    pin: String(pin || "").trim(),
  });
}

/** Unified POST mutation — text/plain body to skip CORS preflight. */
export async function postSheetAction(payload: Record<string, unknown>): Promise<any> {
  const url = getAppsScriptUrl();
  const token = getApiSecret();
  const body = token ? { ...payload, token } : payload;

  const res = await fetch(url, {
    redirect: "follow",
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
  });

  // Apps Script often returns opaque/redirect responses; try parse when possible
  try {
    const text = await res.text();
    if (!text) return { status: "success" };
    try {
      return JSON.parse(text);
    } catch {
      return { status: "success", raw: text };
    }
  } catch {
    return { status: "success" };
  }
}

export function fileToBase64(file: File): Promise<{ base64Data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64Data = result.includes(",") ? result.split(",")[1] : result;
      resolve({ base64Data, mimeType: file.type || "application/octet-stream" });
    };
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function parseCsvText(csvText: string): Record<string, string>[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = (cols[i] ?? "").trim();
    });
    return row;
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/** Map a parsed CSV row into the sheet tenant shape expected by bulkImportTenants. */
export function csvRowToTenantPayload(row: Record<string, string>): Record<string, unknown> {
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const found = Object.keys(row).find((rk) => rk.toLowerCase() === k.toLowerCase());
      if (found && row[found] !== undefined) return row[found];
    }
    return "";
  };

  return {
    Property: get("Property", "house", "Lodge", "property"),
    Room: get("Room", "roomNumber", "room"),
    "Resident Name": get("Resident Name", "name", "residentName"),
    Phone: get("Phone", "phone"),
    Email: get("Email", "email"),
    "Move-In Date": get("Move-In Date", "moveInDate", "move-in date"),
    "Monthly Rent": Number(get("Monthly Rent", "monthlyRent", "rent") || 0) || 0,
    Status: get("Status", "paid") || "Active",
    "Emergency Contact": get("Emergency Contact", "emergencyContact"),
    "Confidential Notes": get("Confidential Notes", "notes"),
    "Security Deposit": Number(get("Security Deposit", "securityDeposit") || 0) || 0,
    HiddenFields: get("HiddenFields", "hiddenFields") || "",
  };
}

/**
 * Auto-create a tenant record when a lead is Approved (pipeline order:
 * claim -> tour -> approve -> application/background -> tenant).
 * Dedupes against existing tenants by email, phone, or name+property.
 */
export async function ensureTenantFromLead(lead: {
  name: string;
  email?: string;
  phone?: string;
  propertyInterest?: string;
  moveInDate?: string;
  assignedManager?: string;
}): Promise<{ created: boolean; duplicate?: boolean; error?: string }> {
  try {
    const interest = String(lead.propertyInterest || "");
    const property = /victory/i.test(interest)
      ? "VICTORY Valley Lodge"
      : /fig/i.test(interest)
        ? "Fig House"
        : /west|adams|bohemian|usc/i.test(interest)
          ? "WEST's Bohemian USC Mansion"
          : interest || "Unassigned";
    const roomMatch = interest.match(/room\s*(\d+)/i);
    const rentMatch = interest.match(/\$\s?(\d{3,4})/);
    const email = String(lead.email || "").trim().toLowerCase();
    const phoneDigits = String(lead.phone || "").replace(/\D/g, "");
    const dash = await fetchDashboard("owner");
    const exists = dash.tenants.some((t: any) => {
      const tEmail = String(t.Email || t.email || "").trim().toLowerCase();
      const tPhone = String(t.Phone || t.phone || "").replace(/\D/g, "");
      const tName = String(t["Resident Name"] || t.name || "").trim().toLowerCase();
      if (email && tEmail && email === tEmail) return true;
      if (phoneDigits.length >= 10 && tPhone.endsWith(phoneDigits.slice(-10))) return true;
      return tName === lead.name.trim().toLowerCase() && String(t.Property || "") === property;
    });
    if (exists) return { created: false, duplicate: true };
    const res = await postSheetAction({
      action: "addTenant",
      name: lead.name,
      email: lead.email || "",
      phone: lead.phone || "",
      property,
      room: roomMatch ? `Room ${roomMatch[1]}` : "Unassigned",
      moveInDate: lead.moveInDate || "",
      monthlyRent: rentMatch ? Number(rentMatch[1]) : 0,
      status: "Active",
      privateNotes: `Auto-created on lead approval${lead.assignedManager ? ` by ${lead.assignedManager}` : ""}. Assign room/bunk, deposit, and contract.`,
      hiddenFields: "privateNotes,monthlyRent,securityDeposit,paymentHistory,leaseUrl",
    });
    if (res?.status === "success") return { created: true };
    return { created: false, error: res?.error || "addTenant failed" };
  } catch (err) {
    return { created: false, error: String(err) };
  }
}
