/**
 * Normalize Google Sheet rows into the shapes the Bohemian Oasis UI expects.
 */

import {
  HiddenFieldKey,
  parseHiddenFields,
} from "@/lib/tenantVisibility";

export const PROPERTY_CATALOG = [
  {
    id: "victory",
    name: "VICTORY Valley Lodge",
    roomCount: 6,
    match: (name: string) => /victory/i.test(name),
    address: "11420 Burbank Blvd, Valley Glen / North Hollywood, CA 91601",
    imageUrl:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "west",
    name: "WEST's Bohemian USC Mansion",
    roomCount: 12,
    match: (name: string) => /west|adams|usc/i.test(name),
    address: "5230 Magnolia Blvd, West Adams / Los Angeles, CA 90018",
    imageUrl: "/properties/west-adams.jpg",
  },
  {
    id: "fig",
    name: "Fig House",
    roomCount: 7,
    match: (name: string) => /fig/i.test(name),
    address: "Los Angeles, CA",
    imageUrl: "/properties/fig-house.jpg",
  },
] as const;

/** Canonical property names for dropdowns (Add Tenant, Lead Intake, filters). */
export const PROPERTY_NAMES = PROPERTY_CATALOG.map((p) => p.name);

export function resolvePropertyMeta(propertyName: string) {
  const found = PROPERTY_CATALOG.find((p) => p.match(propertyName || ""));
  return found || PROPERTY_CATALOG[0];
}

function pick(row: any, ...keys: string[]): any {
  if (!row || typeof row !== "object") return undefined;
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "") return row[key];
    const found = Object.keys(row).find((k) => k.toLowerCase() === key.toLowerCase());
    if (found && row[found] !== undefined && row[found] !== null && row[found] !== "") {
      return row[found];
    }
  }
  return undefined;
}

export function normalizeTenantStatus(raw: unknown): "ACTIVE" | "NOTICE_GIVEN" | "PAST" {
  const s = String(raw || "Active").trim().toUpperCase().replace(/\s+/g, "_");
  if (s.includes("NOTICE")) return "NOTICE_GIVEN";
  if (s.includes("PAST") || s.includes("MOVED") || s.includes("INACTIVE")) return "PAST";
  return "ACTIVE";
}

export function normalizeRoomLabel(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s) return "Room 1";
  if (/^room\s*\d+/i.test(s)) {
    const n = s.replace(/\D/g, "");
    return `Room ${n || "1"}`;
  }
  if (/^\d+$/.test(s)) return `Room ${s}`;
  return s;
}

export function parseDocLinks(raw: unknown): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export type UiTenant = {
  id: string;
  name: string;
  phone: string;
  email: string;
  moveInDate: string;
  monthlyRent: number;
  securityDeposit: number;
  leaseUrl: string;
  status: "ACTIVE" | "NOTICE_GIVEN" | "PAST";
  emergencyContact: string;
  notes: string;
  documents: string; // JSON string for existing UI
  propertyName: string;
  roomNumber: string;
  roomId: string;
  propertyId: string;
  hiddenFields: HiddenFieldKey[];
  paymentHistory: any[];
};

export function normalizeTenant(row: any): UiTenant {
  const propertyName = String(pick(row, "Property", "property", "house") || "VICTORY Valley Lodge");
  const meta = resolvePropertyMeta(propertyName);
  const roomNumber = normalizeRoomLabel(
    pick(row, "Room", "room", "roomNumber", "Room/Bed", "Bed")
  );
  const docs = parseDocLinks(pick(row, "Doc Links", "DocLinks", "documents", "Documents"));
  const leaseUrl = String(
    pick(row, "Lease Agreement", "leaseUrl", "Lease URL", "LeaseAgreement") || ""
  );
  // If lease URL present but not in docs, surface as a doc card
  const mappedDocs = docs.map((d: any, i: number) => ({
    id: d.id || d.url || `${i}-${d.name || "doc"}`,
    name: d.name || d.fileName || "Document",
    type: d.category || d.type || "OTHER",
    category: d.category || d.type || "OTHER",
    url: d.url || "#",
    size: d.size || "",
    verified: true,
    uploadDate: d.uploadedAt || d.uploadDate || "",
  }));
  if (leaseUrl && !mappedDocs.some((d) => d.url === leaseUrl)) {
    mappedDocs.unshift({
      id: `lease-${leaseUrl}`,
      name: "Lease Agreement",
      type: "LEASE_AGREEMENT",
      category: "LEASE_AGREEMENT",
      url: leaseUrl,
      size: "",
      verified: true,
      uploadDate: "",
    });
  }

  const id = String(
    pick(row, "ID", "Id", "id") ||
      `${meta.id}-${roomNumber}-${pick(row, "Resident Name", "name")}`
  );

  let paymentHistory: any[] = [];
  const rawHistory = pick(row, "Payment History", "paymentHistory");
  if (Array.isArray(rawHistory)) paymentHistory = rawHistory;
  else if (rawHistory) {
    try {
      const parsed = JSON.parse(String(rawHistory));
      if (Array.isArray(parsed)) paymentHistory = parsed;
    } catch {
      paymentHistory = [];
    }
  }

  return {
    id,
    name: String(pick(row, "Resident Name", "name", "residentName") || "Unknown"),
    phone: String(pick(row, "Phone", "phone") || ""),
    email: String(pick(row, "Email", "email") || ""),
    moveInDate: String(pick(row, "Move-In Date", "moveInDate", "Move In Date") || ""),
    monthlyRent: Number(pick(row, "Monthly Rent", "monthlyRent", "rent") || 0) || 0,
    securityDeposit:
      Number(pick(row, "Security Deposit", "securityDeposit", "deposit") || 0) || 0,
    leaseUrl,
    status: normalizeTenantStatus(pick(row, "Status", "status")),
    emergencyContact: String(pick(row, "Emergency Contact", "emergencyContact") || ""),
    notes: String(
      pick(row, "Confidential Notes", "privateNotes", "notes", "Notes") || ""
    ),
    documents: JSON.stringify(mappedDocs),
    propertyName: meta.name,
    roomNumber,
    roomId: `${meta.id}-${roomNumber}`,
    propertyId: meta.id,
    hiddenFields: parseHiddenFields(pick(row, "HiddenFields", "Hidden Fields", "hiddenFields")),
    paymentHistory,
  };
}

export function buildPropertiesFromTenants(tenantRows: any[], maintenanceRows: any[] = []) {
  const tenants = tenantRows.map(normalizeTenant);
  const tickets = maintenanceRows.map(normalizeMaintenance);

  return PROPERTY_CATALOG.map((meta) => {
    const propertyTenants = tenants.filter((t) => t.propertyId === meta.id);
    // Room boxes match each house's sheet: catalog roomCount is the floor,
    // and any higher room a tenant row references extends the grid automatically.
    const tenantRoomNumbers = propertyTenants
      .map((t) => parseInt(String(t.roomNumber).replace(/\D/g, ""), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    const roomTotal = Math.max(meta.roomCount, ...tenantRoomNumbers, 0);
    const rooms = Array.from({ length: roomTotal }, (_, i) => {
      const roomNumber = `Room ${i + 1}`;
      const roomTenants = propertyTenants.filter((t) => t.roomNumber === roomNumber);
      const activeOrNotice = roomTenants.filter((t) => t.status !== "PAST");
      const hasNotice = activeOrNotice.some((t) => t.status === "NOTICE_GIVEN");
      const monthlyRent = activeOrNotice.reduce((sum, t) => sum + (t.monthlyRent || 0), 0);

      let status: "OCCUPIED" | "VACANT" | "NOTICE_GIVEN" = "VACANT";
      if (activeOrNotice.length === 0) status = "VACANT";
      else if (hasNotice) status = "NOTICE_GIVEN";
      else status = "OCCUPIED";

      return {
        id: `${meta.id}-${roomNumber}`,
        roomNumber,
        monthlyRent,
        status,
        tenants: roomTenants,
        tickets: tickets.filter(
          (t) => t.propertyId === meta.id && t.roomNumber === roomNumber
        ),
      };
    });

    const occupiedCount = rooms.filter((r) => r.status === "OCCUPIED").length;
    const vacantCount = rooms.filter((r) => r.status === "VACANT").length;
    const noticeGivenCount = rooms.filter((r) => r.status === "NOTICE_GIVEN").length;
    const activeTenantsCount = propertyTenants.filter((t) => t.status === "ACTIVE").length;
    const totalPotentialRent = rooms.reduce((sum, r) => sum + r.monthlyRent, 0);
    const occupancyRate =
      rooms.length > 0
        ? Math.round(((occupiedCount + noticeGivenCount) / rooms.length) * 100)
        : 0;

    const maintenanceTickets = tickets.filter(
      (t) => t.propertyId === meta.id && t.status !== "RESOLVED"
    );

    return {
      id: meta.id,
      name: meta.name,
      address: meta.address,
      imageUrl: meta.imageUrl,
      totalRooms: rooms.length,
      rooms,
      maintenanceTickets,
      paymentTransactions: [],
      urgentAlerts: [],
      stats: {
        totalRooms: rooms.length,
        totalTenants: propertyTenants.filter((t) => t.status !== "PAST").length,
        occupiedCount,
        vacantCount,
        noticeGivenCount,
        activeTenantsCount,
        occupancyRate,
        totalPotentialRent,
        totalCollectedRent: 0,
      },
    };
  });
}

export function normalizePayment(row: any) {
  const propertyName = String(pick(row, "Property", "property") || "");
  const meta = resolvePropertyMeta(propertyName);
  const statusRaw = String(pick(row, "Status", "status") || "Unpaid").toUpperCase();
  const isPaid = statusRaw.includes("PAID") && !statusRaw.includes("UN");

  return {
    id: String(pick(row, "ID", "Id", "id") || Math.random()),
    date: pick(row, "Date", "date") || null,
    rawSenderName: String(pick(row, "Resident Name", "residentName", "name") || "Unknown"),
    amount: Number(pick(row, "Amount", "amount") || 0) || 0,
    paymentMethod: String(pick(row, "Method", "method", "paymentMethod") || "OTHER").toUpperCase(),
    rawEmailSnippet: String(pick(row, "Transfer Details", "transferDetails", "details") || ""),
    status: isPaid ? "PAID" : "NOT_PAID",
    sheetStatus: isPaid ? "Paid" : "Unpaid",
    property: { id: meta.id, name: meta.name },
    tenant: {
      name: String(pick(row, "Resident Name", "residentName", "name") || "Unknown"),
      room: { roomNumber: normalizeRoomLabel(pick(row, "Room", "room")) },
    },
    propertyName: meta.name,
    roomNumber: normalizeRoomLabel(pick(row, "Room", "room")),
  };
}

export function normalizeMaintenancePriority(raw: unknown): string {
  const s = String(raw || "P3 Routine").toUpperCase();
  if (s.includes("P1") || s.includes("URGENT") || s.includes("EMERGENCY")) return "P1_URGENT";
  if (s.includes("P2") || s.includes("MEDIUM")) return "P2_MEDIUM";
  return "P3_ROUTINE";
}

export function priorityToSheetLabel(priority: string): string {
  if (priority === "P1_URGENT") return "P1 Urgent";
  if (priority === "P2_MEDIUM") return "P2 Medium";
  return "P3 Routine";
}

export function normalizeMaintenanceStatus(raw: unknown): string {
  const s = String(raw || "OPEN").toUpperCase().replace(/_/g, " ").trim();
  if (s.includes("RESOLVE") || s.includes("COMPLETE") || s.includes("DONE")) return "RESOLVED";
  if (s.includes("PROGRESS")) return "IN_PROGRESS";
  return "OPEN";
}

export function statusToSheetLabel(status: string): string {
  if (status === "RESOLVED") return "RESOLVED";
  if (status === "IN_PROGRESS" || status === "IN PROGRESS") return "IN PROGRESS";
  return "OPEN";
}

export function normalizeMaintenance(row: any) {
  const propertyName = String(pick(row, "Property", "property") || "");
  const meta = resolvePropertyMeta(propertyName);
  return {
    id: String(pick(row, "ID", "Id", "id") || Math.random()),
    createdAt: pick(row, "Date", "date", "createdAt") || new Date().toISOString(),
    propertyId: meta.id,
    property: { id: meta.id, name: meta.name },
    roomNumber: (() => {
      const rawRoom = pick(row, "Room", "room");
      if (!rawRoom) return "Common Areas";
      const label = String(rawRoom).trim();
      if (/common/i.test(label)) return "Common Areas";
      return normalizeRoomLabel(label);
    })(),
    title: String(pick(row, "Title", "title") || "Work Order"),
    description: String(pick(row, "Description", "description") || ""),
    urgency: normalizeMaintenancePriority(pick(row, "Priority", "priority", "urgency")),
    status: normalizeMaintenanceStatus(pick(row, "Status", "status")),
    category: "GENERAL",
  };
}

export function normalizeReminder(row: any) {
  const activeRaw = pick(row, "Active", "active", "isActive");
  const isActive =
    activeRaw === true ||
    String(activeRaw || "true").toLowerCase() === "true" ||
    String(activeRaw).toLowerCase() === "yes" ||
    String(activeRaw) === "1";

  const frequency = String(pick(row, "Frequency", "frequency") || "WEEKLY").toUpperCase();
  const scheduleRaw = String(pick(row, "Schedule", "schedule", "dayOfWeek") || "MONDAY");
  const timeOfDay = String(pick(row, "Time", "time", "timeOfDay") || "").trim();
  const dayOfWeek =
    frequency === "DAILY"
      ? "DAILY"
      : scheduleRaw.split("@")[0].trim().toUpperCase() || "MONDAY";

  return {
    id: String(pick(row, "ID", "Id", "id") || Math.random()),
    title: String(pick(row, "Title", "title") || "Duty"),
    description: String(pick(row, "Description", "description") || "") || null,
    frequency,
    dayOfWeek,
    timeOfDay: timeOfDay || (scheduleRaw.includes("@") ? scheduleRaw.split("@")[1]?.trim() : ""),
    targetEmail: String(
      pick(row, "Assigned Email", "assignedEmail", "targetEmail") ||
        "leeparsonsbusiness@gmail.com"
    ),
    isActive,
    lastSentAt: pick(row, "Last Sent", "lastSent", "lastSentAt") || null,
    createdAt: new Date().toISOString(),
  };
}

export function deriveAlertsFromLive(tickets: any[], payments: any[]) {
  const alerts: any[] = [];

  tickets
    .filter((t) => t.urgency === "P1_URGENT" && t.status !== "RESOLVED")
    .forEach((t) => {
      alerts.push({
        id: `maint-${t.id}`,
        type: "MAINTENANCE_P1",
        title: `P1 Urgent — ${t.title}`,
        message: `${t.property?.name || "Lodge"} · ${t.roomNumber}: ${t.description}`,
        propertyId: t.propertyId,
        isDismissed: false,
      });
    });

  return alerts;
}
