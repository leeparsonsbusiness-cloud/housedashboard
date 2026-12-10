/** Per-field privacy keys stored in Google Sheet `HiddenFields` (comma-separated). */

export const HIDDEN_FIELD_KEYS = [
  "leaseUrl",
  "securityDeposit",
  "monthlyRent",
  "paymentHistory",
  "contactInfo",
  "privateNotes",
] as const;

export type HiddenFieldKey = (typeof HIDDEN_FIELD_KEYS)[number];

export const HIDDEN_FIELD_LABELS: Record<HiddenFieldKey, string> = {
  leaseUrl: "Lease Agreement",
  securityDeposit: "Security Deposit",
  monthlyRent: "Monthly Rent",
  paymentHistory: "Payment History",
  contactInfo: "Contact Info (Phone/Email)",
  privateNotes: "Private Notes",
};

/** Sheet / API field names stripped for manager role (mirrors Code.gs). */
export const HIDDEN_FIELD_SHEET_MAP: Record<HiddenFieldKey, string[]> = {
  leaseUrl: ["Lease Agreement", "leaseUrl", "Lease URL", "Doc Links"],
  securityDeposit: ["Security Deposit", "securityDeposit"],
  monthlyRent: ["Monthly Rent", "monthlyRent"],
  paymentHistory: ["Payment History", "paymentHistory"],
  contactInfo: ["Phone", "Email", "phone", "email"],
  privateNotes: ["Confidential Notes", "privateNotes", "notes", "Notes"],
};

export function parseHiddenFields(raw: unknown): HiddenFieldKey[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((x) => String(x).trim())
      .filter((x): x is HiddenFieldKey =>
        (HIDDEN_FIELD_KEYS as readonly string[]).includes(x)
      );
  }
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter((x): x is HiddenFieldKey =>
      (HIDDEN_FIELD_KEYS as readonly string[]).includes(x)
    );
}

export function serializeHiddenFields(fields: HiddenFieldKey[]): string {
  return [...new Set(fields)].join(",");
}

export function isFieldHidden(
  hiddenFields: HiddenFieldKey[] | string | undefined,
  key: HiddenFieldKey
): boolean {
  const list = Array.isArray(hiddenFields)
    ? hiddenFields
    : parseHiddenFields(hiddenFields);
  return list.includes(key);
}

export function toggleHiddenField(
  current: HiddenFieldKey[],
  key: HiddenFieldKey,
  hide: boolean
): HiddenFieldKey[] {
  if (hide) return [...new Set([...current, key])];
  return current.filter((k) => k !== key);
}
