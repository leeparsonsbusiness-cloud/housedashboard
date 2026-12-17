/**
 * Turn unstructured lead text (email, Craigslist, SpareRoom, SMS, Facebook, …)
 * into the Leads-sheet fields the dashboard already displays.
 * The full paste is always kept so Raw Notes never drop context.
 */

import { PROPERTY_CATALOG } from "@/lib/sheetTransforms";

export const UNASSIGNED_PROPERTY = "Unassigned";

export const LEAD_PROPERTY_OPTIONS = [
  ...PROPERTY_CATALOG.map((p) => p.name),
  UNASSIGNED_PROPERTY,
] as const;

export const LEAD_SOURCES = [
  "PASTE",
  "EMAIL",
  "SMS",
  "FACEBOOK",
  "SPAREROOM",
  "CRAIGSLIST",
  "AIRBNB",
  "SOCIAL",
  "DIRECT",
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

/** Bot stage the screening pipeline already understands. */
export const READY_FOR_EMPLOYMENT = "Ready for Employment";

export type ParsedLeadPaste = {
  fullName: string;
  email: string;
  phone: string;
  propertyInterest: string;
  moveInDate: string;
  source: LeadSource;
  rawNotes: string;
};

export type AddLeadDraft = {
  name: string;
  email: string;
  phone: string;
  propertyInterest: string;
  moveInDate: string;
  source: string;
  rawNotes: string;
};

const VICTORY = PROPERTY_CATALOG[0].name;
const WEST = PROPERTY_CATALOG[1].name;
const FIG = PROPERTY_CATALOG[2].name;

const PROPERTY_MATCHERS: { name: string; re: RegExp }[] = [
  {
    name: VICTORY,
    re: /victory(?:\s+valley)?(?:\s+lodge)?|valley\s+glen|north\s+hollywood|\bnoho\b/i,
  },
  {
    name: FIG,
    re: /fig\s*house|figueroa/i,
  },
  {
    name: WEST,
    re: /west'?s?\s+bohemian|bohemian\s+usc|west\s+adams|usc\s+mansion|(?<![.\w])usc(?![.\w@])/i,
  },
];

const NAME_STOP =
  /^(craigslist|spareroom|spare|room|facebook|messenger|instagram|airbnb|team|support|notification|notifications|noreply|robot|bohemian|oasis|lodge|admin|info|hello|hi|hey|subject|from|sent|re|fwd|inquiry|applicant|lead|unknown|test|email|phone)$/i;

/** Management inboxes the Apps Script backend refuses to store as applicant email. */
export function isInternalManagementEmail(email: string): boolean {
  const e = email.trim().toLowerCase();
  return e === "leeparsonsbusiness@gmail.com" || e === "bohemianoasislodge@gmail.com";
}

function isSkippableEmail(email: string): boolean {
  const e = email.trim().toLowerCase();
  if (!e.includes("@")) return true;
  if (isInternalManagementEmail(e)) return true;
  if (
    e === "leeparsonsbol@gmail.com" ||
    e === "studentartisthousing@gmail.com"
  ) {
    return true;
  }
  if (/^(noreply|no-reply|mailer-daemon|notifications?|donotreply)@/.test(e)) return true;
  if (/@(spareroom\.com|craigslist\.org|facebookmail\.com|facebook\.com|fb\.com)$/i.test(e)) {
    return true;
  }
  return false;
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function extractEmails(text: string): string[] {
  const re = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const email = match[0].replace(/[>,.);:\]]+$/g, "").toLowerCase();
    if (email && !out.includes(email)) out.push(email);
  }
  return out;
}

function pickApplicantEmail(text: string): string {
  const emails = extractEmails(text);
  const labeled = text.match(
    /(?:^|\n)\s*e-?mail(?:\s+address)?\s*[:\-]\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i
  );
  if (labeled) {
    const email = labeled[1].toLowerCase();
    if (!isSkippableEmail(email)) return email;
  }
  return emails.find((email) => !isSkippableEmail(email)) || "";
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) {
    return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  }
  return raw.trim();
}

function isDateLike(raw: string): boolean {
  return /^\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}$/.test(raw.trim());
}

function extractPhone(text: string): string {
  const labeled = text.match(
    /(?:phone|mobile|cell|tel|text(?:\s+me)?|call(?:\s+me)?|reach(?:\s+me)?(?:\s+at)?)\s*(?:number|at|on|me)?\s*[:\-]?\s*(\+?\s*1?[\s.\-]?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4})/i
  );
  if (labeled && !isDateLike(labeled[1])) return normalizePhone(labeled[1]);

  const re = /(?<!\d)(?:\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}(?!\d)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (!isDateLike(match[0])) return normalizePhone(match[0]);
  }
  return "";
}

function textWithoutEmails(text: string): string {
  return text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ");
}

function earliestProperty(text: string): string {
  let best: { index: number; name: string } | null = null;
  for (const matcher of PROPERTY_MATCHERS) {
    const match = matcher.re.exec(text);
    if (match && (best === null || match.index < best.index)) {
      best = { index: match.index, name: matcher.name };
    }
  }
  return best?.name || "";
}

function matchPropertyInterest(text: string): string {
  const cleaned = textWithoutEmails(text);
  const interest =
    /(?:property(?:\s+interest)?|interested in|looking at|looking for(?:\s+a\s+room\s+at)?|room at|tour(?:ing)?(?:\s+at)?)\s*[:\-]?\s*([^\n]{0,120})/gi;
  let match: RegExpExecArray | null;
  while ((match = interest.exec(cleaned))) {
    const hit = earliestProperty(match[1] || "");
    if (hit) return hit;
  }
  return earliestProperty(cleaned) || UNASSIGNED_PROPERTY;
}

function isPlausibleMoveIn(value: string): boolean {
  return /(\d|asap|immediately|flexible|next month|this month|right away|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(
    value
  );
}

function cleanMoveIn(raw: string): string {
  let value = raw.replace(/\s+/g, " ").trim();
  value = value.split(/[.!?]/)[0].trim();
  value = value.split(/\s+(?:if|when|because|so|text|call|phone|email)\b/i)[0].trim();
  value = value
    .split(/\b(?:i|we|and|but|thanks|thank you|please|looking|my|for a|need|work)\b/i)[0]
    .trim();
  value = value.replace(/[.,;:]+$/g, "").trim();
  value = value.replace(/^(on|around|about|by|the)\s+/i, "");
  if (value.length > 40) value = value.slice(0, 40).trim();
  return value;
}

function extractMoveIn(text: string): string {
  const labeled = text.match(
    /(?:move[\s-]*in(?:\s*date)?|available(?:\s+(?:from|to move(?:\s+in)?|starting))?|start(?:ing)?(?:\s+date)?|can move(?:\s+in)?)\s*[:\-]?\s*([^\n]{2,80})/i
  );
  if (labeled) {
    const cleaned = cleanMoveIn(labeled[1]);
    if (isPlausibleMoveIn(cleaned)) return cleaned;
  }
  const keyword = text.match(/\b(ASAP|immediately|right away|flexible|next month|this month)\b/i);
  if (keyword && /move|available|start/i.test(text)) {
    return keyword[1].toLowerCase() === "asap" ? "ASAP" : keyword[1];
  }
  return "";
}

function cleanName(raw: string): string {
  let value = raw.replace(/\s+/g, " ").trim();
  value = value.split(".")[0].trim();
  value = value.replace(/[|].*$/, "").trim();
  value = value.split(
    /\s+(?=(?:e-?mail|phone|mobile|cell|tel|property|move[\s-]*in|message|notes|subject)\b)/i
  )[0];
  value = value.replace(/^["']+|["',:;]+$/g, "").trim();
  return value.split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
}

function isBadName(name: string): boolean {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return true;
  const words = parts.map((part) => part.replace(/[^A-Za-z]/g, ""));
  if (words.every((word) => NAME_STOP.test(word))) return true;
  if (words[0] && NAME_STOP.test(words[0]) && words.length <= 2) return true;
  return false;
}

function looksLikePropertyLabel(name: string): boolean {
  const hit = earliestProperty(name);
  if (!hit) return false;
  return name.trim().length < 48 && /house|lodge|mansion|victory|fig|usc|west|noho/i.test(name);
}

function acceptName(raw: string, allowSingle: boolean): boolean {
  const name = raw.trim();
  if (!name) return false;
  const parts = name.split(/\s+/);
  if (parts.length > 4) return false;
  if (parts.length < 2 && !allowSingle) return false;
  if (!parts.every((part) => /^[A-Za-z][A-Za-z.'-]*$/.test(part))) return false;
  if (isBadName(name)) return false;
  if (looksLikePropertyLabel(name)) return false;
  return true;
}

function extractName(text: string): string {
  const labeled = text.match(
    /(?:^|\n)\s*(?:full\s*name|applicant(?:\s+name)?|(?<![A-Za-z])name)\s*[:\-]\s*\n?\s*([^\n]{2,80})/i
  );
  if (labeled) {
    const name = cleanName(labeled[1]);
    if (acceptName(name, true)) return name;
  }

  const intro = text.match(
    /\b(?:[Mm]y name is|[Ii] am|[Ii]['’]m|[Tt]his is|[Ii]t is|[Ii]t['’]s)\s+([A-Z][A-Za-z'’-]+(?:\s+[A-Z][A-Za-z'’-]+){0,2})\b/
  );
  if (intro) {
    const name = cleanName(intro[1]);
    if (acceptName(name, true)) return name;
  }

  const subjectLead = text.match(
    /(?:^|\n)\s*(?:subject:\s*)?([A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.'-]+){0,2})\s+(?:is interested|wants to|inquired|applied)\b/
  );
  if (subjectLead) {
    const name = cleanName(subjectLead[1]);
    if (acceptName(name, true)) return name;
  }

  const fromHeader = text.match(/(?:^|\n)\s*from:\s*"?([^"<\n]{2,80})/i);
  if (fromHeader) {
    const name = cleanName(fromHeader[1]);
    if (acceptName(name, false)) return name;
  }

  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.length > 40) continue;
    if (/[:@]/.test(line)) continue;
    if (/^(hi|hey|hello|dear|thanks|thank you|interested|looking|saw|sent|subject|from)\b/i.test(line)) {
      continue;
    }
    const name = cleanName(line);
    if (acceptName(name, false)) return name;
  }

  return "";
}

export function detectLeadSource(text: string): LeadSource {
  const lower = text.toLowerCase();
  if (/spareroom/.test(lower)) return "SPAREROOM";
  if (/craigslist/.test(lower)) return "CRAIGSLIST";
  if (/facebook|messenger|\bfb\b/.test(lower)) return "FACEBOOK";
  if (/airbnb/.test(lower)) return "AIRBNB";
  if (/(?:^|\n)\s*(from|subject|sent):/i.test(text)) return "EMAIL";
  if (/\b(sms|text message|text me|via text)\b/i.test(text) && !/@/.test(text)) return "SMS";
  if (/@/.test(text)) return "EMAIL";
  return "PASTE";
}

export function parseLeadPaste(text: string): ParsedLeadPaste {
  const rawNotes = normalizeNewlines(text);
  const trimmed = rawNotes.trim();
  if (!trimmed) {
    return {
      fullName: "",
      email: "",
      phone: "",
      propertyInterest: UNASSIGNED_PROPERTY,
      moveInDate: "",
      source: "PASTE",
      rawNotes: "",
    };
  }

  return {
    fullName: extractName(trimmed),
    email: pickApplicantEmail(trimmed),
    phone: extractPhone(trimmed),
    propertyInterest: matchPropertyInterest(trimmed),
    moveInDate: extractMoveIn(trimmed),
    source: detectLeadSource(trimmed),
    rawNotes,
  };
}

function nameFromEmail(email: string): string {
  const local = (email.split("@")[0] || "").trim();
  if (!local || /noreply|no-reply|mailer|notification|support|admin|^info$/i.test(local)) return "";
  const words = local
    .replace(/\d+/g, " ")
    .split(/[._+-]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && /[a-z]/i.test(word));
  if (words.length === 0) return "";
  return words
    .slice(0, 3)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Sheet rows require a name. Use an explicit name, otherwise a readable
 * stand-in from email, phone, or the paste itself so a partial lead still saves.
 */
export function inferLeadName(input: {
  name: string;
  email: string;
  phone: string;
  rawNotes: string;
  now?: Date;
}): string {
  const explicit = input.name.replace(/\s+/g, " ").trim();
  if (explicit) return explicit;
  const fromEmail = nameFromEmail(input.email);
  if (fromEmail) return fromEmail;
  const phone = input.phone.trim();
  if (phone) return `Lead (${phone})`;
  if (input.rawNotes.trim()) {
    const now = input.now ?? new Date();
    const stamp = now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    return `Pasted lead · ${stamp}`;
  }
  return "";
}

export function canSubmitLead(draft: Pick<AddLeadDraft, "name" | "email" | "phone" | "rawNotes">): boolean {
  return Boolean(
    draft.name.trim() || draft.email.trim() || draft.phone.trim() || draft.rawNotes.trim()
  );
}

/**
 * Payload for Apps Script `action: "addLead"` — the live Leads sheet.
 * BackgroundStatus starts the screening bots; notified stays No until Summary Ready.
 */
export function buildAddLeadPayload(draft: AddLeadDraft): Record<string, string> {
  const name = draft.name.trim();
  const property = draft.propertyInterest.trim() || UNASSIGNED_PROPERTY;
  const rawNotes = draft.rawNotes;
  return {
    action: "addLead",
    name,
    fullName: name,
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    source: draft.source.trim() || "PASTE",
    propertyInterest: property,
    property,
    moveInDate: draft.moveInDate.trim(),
    message: rawNotes,
    notes: rawNotes,
    initialMessage: rawNotes,
    status: "New Lead",
    backgroundStatus: READY_FOR_EMPLOYMENT,
    BackgroundStatus: READY_FOR_EMPLOYMENT,
    notified: "No",
  };
}
