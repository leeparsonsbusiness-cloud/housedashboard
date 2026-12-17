"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  RotateCcw,
  Phone,
  Mail,
  PhoneCall,
  GripVertical,
  RefreshCw,
  Loader2,
  Trophy,
  Inbox,
  Home,
  Calendar,
  ClipboardPaste,
} from "lucide-react";
import { toast } from "sonner";
import { ensureTenantFromLead, fetchDashboard, postSheetAction } from "@/lib/sheetsApi";
import { OsintDossierModal } from "@/components/OsintDossierModal";
import { PasteLeadModal } from "@/components/PasteLeadModal";
import type { AppRole, ManagerProfile } from "@/lib/auth";
import { PROPERTY_NAMES } from "@/lib/sheetTransforms";
import {
  buildAddLeadPayload,
  inferLeadName,
  isInternalManagementEmail,
  type AddLeadDraft,
} from "@/lib/parseLeadPaste";

/** Sheet Status labels → Kanban column IDs */
const STATUS_TO_COLUMN: Record<string, string> = {
  "New Lead": "NEW_LEAD",
  "New Inquiry": "NEW_LEAD",
  "Running Background": "RUNNING_BACKGROUND",
  "Waiting to Schedule": "WAITING_TO_SCHEDULE",
  "Check Complete": "WAITING_TO_SCHEDULE",
  "Tour Scheduled": "TOUR_SCHEDULED",
  Approved: "APPROVED",
  Denied: "DENIED",
};

const COLUMN_TO_STATUS: Record<string, string> = {
  NEW_LEAD: "New Lead",
  RUNNING_BACKGROUND: "Running Background",
  WAITING_TO_SCHEDULE: "Waiting to Schedule",
  TOUR_SCHEDULED: "Tour Scheduled",
  APPROVED: "Approved",
  DENIED: "Denied",
};

const PIPELINE_STAGES = [
  {
    id: "NEW_LEAD",
    label: "New Inquiry",
    color: "border-slate-500/50 bg-slate-900/50 text-slate-300",
    accent: "#64748B",
    desc: "Inbound inquiries awaiting triage",
  },
  {
    id: "RUNNING_BACKGROUND",
    label: "Running Background",
    color: "border-amber-500/50 bg-amber-950/40 text-amber-300",
    accent: "#F59E0B",
    desc: "Grok OSINT bot screening in progress",
  },
  {
    id: "WAITING_TO_SCHEDULE",
    label: "Check Complete",
    color: "border-emerald-500/50 bg-emerald-950/40 text-emerald-300",
    accent: "#10B981",
    desc: "Background clear — ready to claim a tour",
  },
  {
    id: "TOUR_SCHEDULED",
    label: "Tour Scheduled",
    color: "border-blue-500/50 bg-blue-950/40 text-blue-300",
    accent: "#3B82F6",
    desc: "In-person tour booked with a manager",
  },
  {
    id: "APPROVED",
    label: "Approved",
    color: "border-green-500/50 bg-green-950/40 text-green-300",
    accent: "#22C55E",
    desc: "Toured & approved for lease",
  },
  {
    id: "DENIED",
    label: "Denied",
    color: "border-warmstone-600/50 bg-warmstone-900 text-warmstone-400",
    accent: "#78716C",
    desc: "Flagged or rejected",
  },
];

export type LiveLead = {
  id: string;
  rowNumber: number;
  name: string;
  email: string;
  phone: string;
  status: string;
  sheetStatus: string;
  /** Bot progress from BackgroundStatus (e.g. Summary Ready) — not manager Status */
  backgroundStage?: string;
  source: string;
  initialMessage: string;
  propertyInterest: string;
  moveInDate: string;
  screeningResults: string;
  timestamp: string;
  osintStatus?: string;
  osintDossier?: string;
  grokOsintReport?: string;
  backgroundReport?: string;
  socialReport?: string;
  assignedManager?: string;
  managerColor?: string;
};

interface PipelineViewProps {
  activeManager?: ManagerProfile | null;
  activeRole?: AppRole;
  onOpenDossier?: (lead: LiveLead) => void;
  onLeadStatusChange?: (lead: LiveLead, newStatus: string) => void;
}

function mapSheetStatusToColumn(status: unknown): string {
  const raw = String(status || "").trim();
  return STATUS_TO_COLUMN[raw] || "NEW_LEAD";
}

function pickField(raw: any, ...keys: string[]): string {
  for (const key of keys) {
    if (raw[key] !== undefined && raw[key] !== null && String(raw[key]).trim() !== "") {
      return String(raw[key]);
    }
  }
  return "";
}

function resolveRowNumber(raw: any): number {
  const candidates = [
    raw.rowNumber,
    raw.RowNumber,
    raw["Row Number"],
    raw._row,
    raw.__row,
  ];
  for (const c of candidates) {
    const n = Number(c);
    if (Number.isFinite(n) && n >= 2) return Math.floor(n);
  }
  const idNum = Number(raw.id);
  if (Number.isFinite(idNum) && idNum >= 2 && Number.isInteger(idNum)) return idNum;
  return 0;
}

/** Reads "Risk rating: Medium", "Preliminary Risk Rating: High", "Risk level: Low", etc. */
export function readRiskRating(text: unknown): "" | "LOW" | "MEDIUM" | "HIGH" {
  const m = String(text || "").match(
    /risk\s*(?:rating|level|index)\s*[:\-]\s*(low|medium|moderate|high)/i
  );
  if (!m) return "";
  const v = m[1].toLowerCase();
  if (v === "moderate") return "MEDIUM";
  return v.toUpperCase() as "LOW" | "MEDIUM" | "HIGH";
}

function botStage(raw: any): string {
  return pickField(
    raw,
    "BackgroundStatus",
    "Background Status",
    "backgroundStatus",
    "Bot Status"
  );
}

/** Status values a manager sets from the dashboard. These always win. */
const MANAGER_STAGES = ["Tour Scheduled", "Approved", "Denied"];

function pipelineStatus(raw: any): string {
  const status = String(raw.Status || "").trim();
  if (MANAGER_STAGES.includes(status)) return status;
  const stage = botStage(raw);
  if (stage === "Summary Ready") return "Waiting to Schedule";
  if (
    ["Ready for Employment", "Employment Complete", "Social Complete"].includes(stage)
  ) {
    return "Running Background";
  }
  return status || "New Lead";
}

function normalizeLead(raw: any): LiveLead {
  const resolvedStatus = pipelineStatus(raw);
  const columnId = mapSheetStatusToColumn(resolvedStatus);
  const name = raw["Full Name"] || raw.name || "Unknown";
  const email = raw.Email || raw.email || "";
  const phone = raw.Phone || raw.phone || "Not provided";
  const rowNumber = resolveRowNumber(raw);
  const screening =
    pickField(raw, "Screening Results", "screeningResults") || "Pending";
  const notes = pickField(raw, "Raw Notes", "initialMessage", "Notes", "Message");
  const backgroundReport = pickField(
    raw,
    "BackgroundReport",
    "Background Report",
    "Background Check Report"
  );
  const socialReport = pickField(raw, "SocialReport", "Social Report");
  const grokReport = pickField(
    raw,
    "Grok OSINT Report",
    "Grok Report",
    "OSINT Report",
    "grokOsintReport",
    "osintDossier"
  );
  const reportText = [screening, grokReport, backgroundReport, socialReport]
    .filter(Boolean)
    .join("\n");

  const rating =
    readRiskRating(screening) ||
    readRiskRating(grokReport) ||
    readRiskRating(backgroundReport) ||
    readRiskRating(raw["BackgroundReport"]) ||
    readRiskRating(socialReport) ||
    readRiskRating(raw["SocialReport"]) ||
    readRiskRating(reportText);

  let osintStatus = "INCOMPLETE";
  if (rating === "HIGH") osintStatus = "FLAGGED";
  else if (rating === "LOW") osintStatus = "CLEAR";
  else if (rating === "MEDIUM") osintStatus = "REVIEW";
  else if (columnId === "RUNNING_BACKGROUND") osintStatus = "INCOMPLETE";

  const riskLevel =
    rating ||
    (osintStatus === "FLAGGED"
      ? "HIGH"
      : osintStatus === "CLEAR"
        ? "LOW"
        : osintStatus === "REVIEW"
          ? "MEDIUM"
          : "");

  const stage = botStage(raw);

  return {
    id: String(rowNumber || raw.id || `${name}-${email}-${phone}`),
    rowNumber,
    name,
    email,
    phone,
    status: columnId,
    sheetStatus: COLUMN_TO_STATUS[columnId] || "New Lead",
    backgroundStage: stage || "Not started",
    source: email.includes("spareroom")
      ? "SPAREROOM"
      : email.includes("craigslist")
        ? "CRAIGSLIST"
        : pickField(raw, "Source", "source") || "INBOUND",
    initialMessage: notes,
    propertyInterest:
      pickField(raw, "Property Interest", "propertyInterest") || "General",
    moveInDate: pickField(raw, "Move In Date", "Move-In Date", "moveInDate") || "Flexible",
    screeningResults: screening,
    timestamp: pickField(raw, "Timestamp", "timestamp"),
    osintStatus,
    osintDossier: grokReport || backgroundReport
      ? grokReport || backgroundReport
      : JSON.stringify({
          riskLevel: riskLevel || "MEDIUM",
          summary: screening,
          propertyInterest: pickField(raw, "Property Interest"),
          moveInDate: pickField(raw, "Move In Date", "Move-In Date"),
          rawNotes: notes,
        }),
    grokOsintReport: grokReport,
    backgroundReport,
    socialReport,
    assignedManager: pickField(raw, "AssignedManager", "Assigned Manager", "assignedManager"),
    managerColor: pickField(raw, "ManagerColor", "Manager Color", "managerColor"),
  };
}

function computeManagerXp(leads: LiveLead[], managerName?: string | null) {
  if (!managerName) {
    return { totalXp: 0, level: 1, xpIntoLevel: 0, progress: 0, nextLevelAt: 500, tours: 0, approved: 0 };
  }
  const mine = leads.filter(
    (l) => (l.assignedManager || "").toLowerCase() === managerName.toLowerCase()
  );
  const tours = mine.filter(
    (l) => l.status === "TOUR_SCHEDULED" || l.status === "APPROVED"
  ).length;
  const approved = mine.filter((l) => l.status === "APPROVED").length;
  const totalXp = tours * 100 + approved * 250;
  const level = Math.floor(totalXp / 500) + 1;
  const xpIntoLevel = totalXp % 500;
  const progress = Math.min(100, (xpIntoLevel / 500) * 100);
  return { totalXp, level, xpIntoLevel, progress, nextLevelAt: 500, tours, approved };
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  activeManager = null,
  activeRole = "MANAGER",
  onOpenDossier,
  onLeadStatusChange,
}) => {
  const [leads, setLeads] = useState<LiveLead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [isPasteLeadOpen, setIsPasteLeadOpen] = useState(false);
  const [isPasteSubmitting, setIsPasteSubmitting] = useState(false);
  const [justAddedName, setJustAddedName] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<LiveLead | null>(null);
  const knownLeadIds = React.useRef<Set<string> | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("SPAREROOM");
  const [propertyInterest, setPropertyInterest] = useState<string>(
    PROPERTY_NAMES[0] || "VICTORY Valley Lodge"
  );
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const syncLeads = useCallback(async (opts?: { silent?: boolean; quietNew?: boolean }): Promise<LiveLead[] | null> => {
    const silent = opts?.silent ?? false;
    if (!silent) setIsSyncing(true);
    try {
      const data = await fetchDashboard("manager");
      if (data?.status === "success") {
        const normalized = data.leads.map(normalizeLead);
        // Push alert: toast + browser notification when a new lead lands
        if (knownLeadIds.current && !opts?.quietNew) {
          normalized
            .filter((l) => !knownLeadIds.current!.has(l.id))
            .forEach((l) => {
              toast.success(`New lead: ${l.name}${l.propertyInterest ? ` — ${l.propertyInterest}` : ""}`);
              if (typeof Notification !== "undefined" && Notification.permission === "granted") {
                new Notification("New BOL lead", { body: `${l.name} just hit the pipeline. Claim the tour!` });
              }
            });
        }
        knownLeadIds.current = new Set(normalized.map((l) => l.id));
        setLeads(normalized);
        setLastSyncedAt(new Date());
        if (!silent) toast.success(`Synced ${data.leads.length} live leads`);
        // Backup: ask Apps Script to email any Summary Ready leads not yet notified
        void postSheetAction({ action: "checkLeadNotifications" }).catch(() => {});
        return normalized;
      } else if (!silent) {
        toast.error("Unexpected response from leads endpoint.");
      }
      return null;
    } catch (err) {
      console.error(err);
      if (!silent) toast.error("Failed to sync leads from live pipeline.");
      return null;
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }
    syncLeads({ silent: true });
    const interval = setInterval(() => syncLeads({ silent: true }), 30000);
    return () => clearInterval(interval);
  }, [syncLeads]);

  useEffect(() => {
    if (!highlightId) return;
    const timer = window.setTimeout(() => setHighlightId(null), 8000);
    const escaped =
      typeof CSS !== "undefined" && CSS.escape ? CSS.escape(highlightId) : highlightId;
    document.querySelector(`[data-lead-id="${escaped}"]`)?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  const xpStats = useMemo(
    () => computeManagerXp(leads, activeManager?.name),
    [leads, activeManager?.name]
  );

  const openDossier = (lead: LiveLead) => {
    setSelectedLead(lead);
    onOpenDossier?.(lead);
  };

  const persistStatus = async (
    lead: LiveLead,
    newColumnId: string,
    extra?: { assignedManager?: string; managerColor?: string }
  ) => {
    const newSheetStatus = COLUMN_TO_STATUS[newColumnId] || "New Lead";
    const previous = leads;

    const updated: LiveLead = {
      ...lead,
      status: newColumnId,
      sheetStatus: newSheetStatus,
      ...(extra?.assignedManager !== undefined
        ? { assignedManager: extra.assignedManager }
        : {}),
      ...(extra?.managerColor !== undefined ? { managerColor: extra.managerColor } : {}),
    };
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? updated : l)));
    onLeadStatusChange?.(updated, newColumnId);

    try {
      const res = await postSheetAction({
        action: "updateLead",
        rowNumber: lead.rowNumber || undefined,
        phone: lead.phone,
        email: lead.email,
        name: lead.name,
        status: newSheetStatus,
        ...(extra?.assignedManager
          ? {
              assignedManager: extra.assignedManager,
              managerColor: extra.managerColor,
            }
          : {}),
      });
      if (res?.status === "error") {
        setLeads(previous);
        toast.error(res.error || "Failed to update lead status. Reverted.");
        return;
      }
      if (res?.rowNumber) {
        setLeads((prev) =>
          prev.map((l) =>
            l.id === lead.id ? { ...l, rowNumber: Number(res.rowNumber) || l.rowNumber } : l
          )
        );
      }
      const stageObj = PIPELINE_STAGES.find((s) => s.id === newColumnId);
      toast.success(`Moved ${lead.name} → ${stageObj?.label || newSheetStatus}`);
      if (newColumnId === "APPROVED") {
        const t = await ensureTenantFromLead({
          name: lead.name, email: lead.email, phone: lead.phone,
          propertyInterest: lead.propertyInterest, moveInDate: lead.moveInDate,
          assignedManager: extra?.assignedManager || lead.assignedManager,
        });
        if (t.created) toast.success(`Tenant record created for ${lead.name} — assign room/bunk`);
        else if (t.duplicate) toast.info(`${lead.name} already has a tenant record`);
        else toast.error(`Approved, but tenant auto-add failed: ${t.error}`);
      }
    } catch (err) {
      console.error(err);
      setLeads(previous);
      toast.error("Failed to update lead status. Reverted.");
    }
  };

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.setData("text/plain", leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stageId) setDragOverStage(stageId);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    setDragOverStage(null);
    const leadId = e.dataTransfer.getData("text/plain") || draggedLeadId;
    setDraggedLeadId(null);
    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === targetStage) return;

    const extras =
      targetStage === "TOUR_SCHEDULED" && activeManager
        ? { assignedManager: activeManager.name, managerColor: activeManager.color }
        : undefined;
    await persistStatus(lead, targetStage, extras);
  };

  const handleMoveViaSelect = async (leadId: string, newStage: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStage) return;
    const extras =
      newStage === "TOUR_SCHEDULED" && activeManager
        ? { assignedManager: activeManager.name, managerColor: activeManager.color }
        : undefined;
    await persistStatus(lead, newStage, extras);
  };

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error("Name and Phone number are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Sheet upsert with phone/email dedupe (bot-safe)
      const sheetRes = await postSheetAction({
        action: "addLead",
        name,
        phone,
        email,
        source,
        message,
        propertyInterest,
        status: "New Lead",
      });
      if (sheetRes?.duplicate) {
        toast.message("Lead already exists — skipped duplicate.");
      } else if (sheetRes?.status === "error") {
        toast.error(sheetRes.error || "Failed to save lead to sheet.");
        return;
      } else {
        toast.success(`Lead saved to live pipeline.`);
      }

      // Best-effort local webhook (SMS / OSINT) — never creates sheet duplicates
      try {
        await fetch("/api/webhooks/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, email, source, message, propertyInterest }),
        });
      } catch {
        /* sheet is source of truth */
      }

      setIsAddLeadModalOpen(false);
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
      setPropertyInterest(PROPERTY_NAMES[0] || "VICTORY Valley Lodge");
      await syncLeads({ silent: true });
    } catch {
      toast.error("Error creating lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasteLead = async (draft: AddLeadDraft): Promise<boolean> => {
    if (isInternalManagementEmail(draft.email)) {
      toast.error(
        "That email belongs to house management, so it can't be saved as the lead email. Clear it — the full paste still goes in Raw Notes."
      );
      return false;
    }

    const savedName = inferLeadName({
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      rawNotes: draft.rawNotes,
    });
    if (!savedName) {
      toast.error("Paste a message, or add a name, email, or phone.");
      return false;
    }

    setIsPasteSubmitting(true);
    try {
      const sheetRes = await postSheetAction(
        buildAddLeadPayload({
          ...draft,
          name: savedName,
        })
      );
      if (sheetRes?.status === "error") {
        toast.error(sheetRes.error || "Couldn't save that lead to the live pipeline.");
        return false;
      }

      if (sheetRes?.duplicate) {
        toast.message(`${savedName} is already in the pipeline — no duplicate row added.`);
      } else {
        toast.success(
          `${savedName} is in the live pipeline under Running Background. House managers can see it now.`
        );
        setJustAddedName(savedName);
      }
      const refreshed = await syncLeads({ silent: true, quietNew: true });
      const email = draft.email.trim().toLowerCase();
      const phoneDigits = draft.phone.replace(/\D/g, "");
      const found = (refreshed || []).find((lead) => {
        if (email && lead.email.trim().toLowerCase() === email) return true;
        const leadPhone = lead.phone.replace(/\D/g, "");
        if (phoneDigits.length >= 7 && leadPhone.endsWith(phoneDigits.slice(-10))) return true;
        return lead.name.trim().toLowerCase() === savedName.toLowerCase();
      });
      setHighlightId(found?.id ?? null);
      if (!refreshed) {
        toast.message("Lead saved. Hit Sync Leads if it isn't on the board yet.");
      }
      return true;
    } catch {
      toast.error("Couldn't reach the live pipeline. Try again.");
      return false;
    } finally {
      setIsPasteSubmitting(false);
    }
  };

  const isOwner = activeRole === "OWNER";

  const handleClearAllLeads = async () => {
    if (
      !confirm(
        "Remove ALL leads from the Google Sheet pipeline? This clears test/real rows and cannot be undone."
      )
    ) {
      return;
    }
    setIsClearing(true);
    try {
      const res = await postSheetAction({ action: "clearAllLeads" });
      if (res?.status === "error") {
        toast.error(res.error || "Failed to clear leads.");
        return;
      }
      toast.success(`Cleared ${res?.cleared ?? "all"} leads from the sheet.`);
      setLeads([]);
      await syncLeads({ silent: true });
    } catch {
      toast.error("Failed to clear leads. Redeploy Apps Script if needed.");
    } finally {
      setIsClearing(false);
    }
  };

  const handleSimulateMonthlyReset = async () => {
    if (
      !confirm(
        "Simulate 1st of Month Pipeline Reset? This archives Approved/Denied cards in the local archive."
      )
    ) {
      return;
    }

    setIsResetting(true);
    try {
      const res = await fetch("/api/pipeline/reset", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Pipeline reset completed.");
        await syncLeads({ silent: true });
      } else {
        toast.error(data.error || "Reset failed.");
      }
    } catch {
      toast.error("Error running reset.");
    } finally {
      setIsResetting(false);
    }
  };

  const managerBarStyle = activeManager
    ? {
        background: `linear-gradient(90deg, ${activeManager.color}, ${activeManager.color}99)`,
      }
    : undefined;

  return (
    <div className="space-y-6">
      {/* Per-manager Ops XP Bar */}
      {!isOwner && (
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center border shadow-md"
              style={{
                background: activeManager
                  ? `linear-gradient(135deg, ${activeManager.color}, ${activeManager.color}99)`
                  : undefined,
                borderColor: activeManager?.color || undefined,
                ...(activeManager
                  ? {}
                  : {
                      backgroundImage: "linear-gradient(to top right, #b45309, #c2410c)",
                    }),
              }}
            >
              <Trophy className="w-4 h-4 text-sand-100" />
            </div>
            <div>
              <div className="text-xs font-serif font-bold text-sand-100 flex items-center gap-2 flex-wrap">
                {activeManager ? `${activeManager.name}'s Ops XP` : "Manager Ops XP"}
                {activeManager && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans font-bold border"
                    style={{
                      color: activeManager.color,
                      borderColor: `${activeManager.color}66`,
                      backgroundColor: `${activeManager.color}22`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: activeManager.color }}
                    />
                    {activeManager.colorLabel}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/40 text-[10px] font-sans font-bold">
                  LVL {xpStats.level}
                </span>
              </div>
              <p className="text-[10px] text-warmstone-400 mt-0.5">
                +100 XP per tour claimed · +250 XP when Approved · level up every 500 XP
                {activeManager
                  ? ` · ${xpStats.tours} tours · ${xpStats.approved} approved`
                  : ""}
              </p>
            </div>
          </div>
          <div className="text-right font-sans">
            <div
              className="text-sm font-extrabold tabular-nums"
              style={{ color: activeManager?.color || "#FBBF24" }}
            >
              {xpStats.totalXp.toLocaleString()} XP
            </div>
            <div className="text-[10px] text-warmstone-500">
              {xpStats.xpIntoLevel} / {xpStats.nextLevelAt} to next level
            </div>
          </div>
        </div>
        <div className="h-2.5 rounded-full bg-warmstone-950 border border-warmstone-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${xpStats.progress}%`,
              ...(managerBarStyle || {
                backgroundImage:
                  "linear-gradient(to right, #92400e, #d97706, #ea580c)",
              }),
            }}
          />
        </div>
      </div>
      )}

      {/* Pipeline Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-warmstone-900 p-5 rounded-3xl border border-warmstone-800 shadow-xl">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-700/40 text-xs font-semibold">
              Live 6-Stage Intake Funnel
            </span>
            <span className="text-xs text-warmstone-400">
              {lastSyncedAt
                ? `Last sync ${lastSyncedAt.toLocaleTimeString()}`
                : "Connecting to live sheet…"}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Applicant Leads, Background Checks & Tour Pipeline
          </h1>
          <p className="text-xs text-warmstone-400 mt-0.5">
            {isOwner
              ? "Paste a lead from email, Craigslist, SpareRoom, SMS, or Facebook. Managers see it on this board right away."
              : `${["Claim the tour, fill the house. Every empty bunk is money sleeping.", "Fast replies win good tenants.", "Tours today, tenants tomorrow.", "Small follow-ups, big occupancy."][new Date().getDate() % 4]} · Click any card for the live dossier.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => setIsPasteLeadOpen(true)}
            className="flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 w-full sm:w-auto bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 font-bold rounded-xl text-sm shadow-md shadow-amber-950/40 transition-all"
          >
            <ClipboardPaste className="w-4 h-4 text-amber-200" />
            <span>Add Lead</span>
          </button>

          <button
            onClick={() => syncLeads()}
            disabled={isSyncing}
            className="flex items-center justify-center gap-2 min-h-11 px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 text-sand-100 border border-warmstone-700 font-bold rounded-xl text-xs transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-amber-400 ${isSyncing ? "animate-spin" : ""}`} />
            <span>Sync Leads</span>
          </button>

          {!isOwner && (
            <>
              <button
                onClick={() => setIsAddLeadModalOpen(true)}
                className="flex items-center gap-2 min-h-11 px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 text-sand-100 border border-warmstone-700 font-bold rounded-xl text-xs transition-all"
              >
                <Plus className="w-4 h-4 text-amber-200" />
                <span>Ingest Inbound Lead</span>
              </button>

              <button
                onClick={handleClearAllLeads}
                disabled={isClearing}
                className="flex items-center gap-2 min-h-11 px-3.5 py-2 bg-rose-950/40 hover:bg-rose-950/70 text-rose-300 border border-rose-700/40 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
                title="Delete every lead row from the live Google Sheet"
              >
                {isClearing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{isClearing ? "Clearing…" : "Clear All Leads"}</span>
              </button>

              <button
                onClick={handleSimulateMonthlyReset}
                disabled={isResetting}
                className="flex items-center gap-2 min-h-11 px-3.5 py-2 bg-warmstone-950 hover:bg-warmstone-800 text-warmstone-300 border border-warmstone-800 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
                title="Archives Approved/Denied applicants in local archive"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
                <span>Simulate 1st of Month Reset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {justAddedName && (
        <div className="flex items-start justify-between gap-3 px-4 py-3 rounded-2xl border border-emerald-700/40 bg-emerald-950/40 text-emerald-100 text-sm">
          <p>
            <strong className="font-semibold">{justAddedName}</strong> is in the live pipeline
            under Running Background, so house managers can see it now.
          </p>
          <button
            type="button"
            onClick={() => setJustAddedName(null)}
            className="min-h-11 min-w-11 text-emerald-200/80 hover:text-emerald-50"
            aria-label="Dismiss confirmation"
          >
            ✕
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 text-warmstone-400">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
          <p className="text-sm font-serif">Syncing live leads pipeline…</p>
        </div>
      ) : leads.length === 0 ? (
        <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 bg-warmstone-900/60 border border-dashed border-warmstone-800 rounded-3xl text-warmstone-400 p-10">
          <Inbox className="w-10 h-10 text-warmstone-600" />
          <h3 className="text-base font-serif font-bold text-sand-200">No live leads yet</h3>
          <p className="text-xs text-center max-w-md">
            The Google Sheet pipeline is empty. Paste a lead, or hit Sync Leads after new rows land in the sheet.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => setIsPasteLeadOpen(true)}
              className="mt-2 min-h-11 px-4 py-2 bg-gradient-to-r from-amber-700 to-amber-800 text-sand-50 border border-amber-600/50 rounded-xl text-sm font-semibold flex items-center gap-2"
            >
              <ClipboardPaste className="w-4 h-4" />
              Add Lead
            </button>
            <button
              onClick={() => syncLeads()}
              className="mt-2 min-h-11 px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 border border-warmstone-700 text-sand-100 rounded-xl text-xs font-semibold flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              Sync Leads
            </button>
          </div>
        </div>
      ) : (
        <div className="touch-scroll overflow-x-auto pb-4 -mx-1 px-1 snap-x snap-mandatory">
          <div className="flex gap-3.5 min-w-max">
            {PIPELINE_STAGES.map((stage) => {
              const stageLeads = leads.filter((l) => l.status === stage.id);
              const isOver = dragOverStage === stage.id;

              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => handleDragOver(e, stage.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, stage.id)}
                  className={`rounded-3xl p-3.5 min-h-[480px] sm:min-h-[520px] min-w-[260px] w-[260px] snap-start flex flex-col justify-between transition-all duration-200 border shrink-0 ${
                    isOver
                      ? "border-amber-500 bg-amber-950/30 ring-2 ring-amber-600/40"
                      : "border-warmstone-800 bg-warmstone-900/70"
                  }`}
                >
                  <div>
                    <div className={`p-3 rounded-2xl border ${stage.color} mb-3`}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-tight whitespace-nowrap">
                          {stage.label}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-warmstone-950/90 text-sand-100 text-[11px] font-black shrink-0">
                          {stageLeads.length}
                        </span>
                      </div>
                      <p className="text-[10px] text-warmstone-400 mt-1 line-clamp-2">{stage.desc}</p>
                    </div>

                    <div className="space-y-2.5">
                      {stageLeads.length === 0 ? (
                        <div
                          className={`py-12 text-center text-xs rounded-2xl border border-dashed transition-all ${
                            isOver
                              ? "border-amber-500 text-amber-300 bg-amber-950/20"
                              : "border-warmstone-800/80 text-warmstone-600"
                          }`}
                        >
                          Drag here
                        </div>
                      ) : (
                        stageLeads.map((lead) => {
                          const isFlagged = lead.osintStatus === "FLAGGED";
                          const isClear = lead.osintStatus === "CLEAR";
                          const isReview = lead.osintStatus === "REVIEW";
                          const isDragging = draggedLeadId === lead.id;
                          const isScreening = lead.status === "RUNNING_BACKGROUND";

                          return (
                            <div
                              key={lead.id}
                              data-lead-id={lead.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, lead.id)}
                              onClick={() => openDossier(lead)}
                              className={`bg-warmstone-950 p-3.5 rounded-2xl border transition-all cursor-pointer hover:border-warmstone-600 hover:shadow-lg space-y-2 group relative ${
                                highlightId === lead.id
                                  ? "ring-2 ring-emerald-400 border-emerald-400"
                                  : isDragging
                                  ? "opacity-40 scale-95 border-amber-500"
                                  : isFlagged
                                    ? "border-terracotta-600/40 shadow-terracotta-950/20"
                                    : lead.managerColor
                                      ? ""
                                      : "border-warmstone-800"
                              }`}
                              style={
                                lead.managerColor
                                  ? { borderColor: `${lead.managerColor}66` }
                                  : undefined
                              }
                            >
                              <div className="flex items-center justify-between gap-1 flex-wrap">
                                <span className="px-2 py-0.5 rounded-full bg-warmstone-900 border border-warmstone-800 text-warmstone-400 text-[10px] font-semibold">
                                  {lead.source}
                                </span>
                                <div className="flex items-center gap-1">
                                  {isScreening && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse">
                                      Bot Screening…
                                    </span>
                                  )}
                                  {!isScreening && (
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        isFlagged
                                          ? "bg-terracotta-700/20 text-terracotta-500 border-terracotta-600/30"
                                          : isClear
                                            ? "bg-emerald-800/30 text-emerald-300 border-emerald-600/30"
                                            : isReview
                                              ? "bg-amber-800/30 text-amber-300 border-amber-600/30"
                                              : "bg-slate-800/40 text-slate-300 border-slate-600/30"
                                      }`}
                                    >
                                      {isFlagged
                                        ? "Flagged"
                                        : isClear
                                          ? "Clear"
                                          : isReview
                                            ? "Review"
                                            : "Pending"}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {lead.assignedManager && (
                                <span
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                                  style={{
                                    color: lead.managerColor || "#93C5FD",
                                    borderColor: `${lead.managerColor || "#3B82F6"}66`,
                                    backgroundColor: `${lead.managerColor || "#3B82F6"}22`,
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ backgroundColor: lead.managerColor || "#3B82F6" }}
                                  />
                                  {lead.assignedManager}
                                </span>
                              )}

                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <h4 className="text-sm font-bold text-sand-100 group-hover:text-amber-400 transition-colors truncate">
                                    {lead.name}
                                  </h4>
                                  <GripVertical
                                    className="w-3.5 h-3.5 text-warmstone-600 group-hover:text-warmstone-400 shrink-0 cursor-grab"
                                    onMouseDown={(e) => e.stopPropagation()}
                                  />
                                </div>

                                <div className="text-[11px] text-warmstone-400 mt-1 space-y-0.5">
                                  <p className="flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-warmstone-500 shrink-0" />
                                    <span className="truncate">{lead.phone}</span>
                                  </p>
                                  {lead.email && (
                                    <p className="flex items-center gap-1 truncate">
                                      <Mail className="w-3 h-3 text-warmstone-500 shrink-0" />
                                      <span className="truncate">{lead.email}</span>
                                    </p>
                                  )}
                                  {lead.propertyInterest && (
                                    <p className="flex items-center gap-1 truncate">
                                      <Home className="w-3 h-3 text-warmstone-500 shrink-0" />
                                      <span className="truncate">{lead.propertyInterest}</span>
                                    </p>
                                  )}
                                  {lead.moveInDate && (
                                    <p className="flex items-center gap-1 truncate">
                                      <Calendar className="w-3 h-3 text-warmstone-500 shrink-0" />
                                      <span className="truncate">Move-in: {lead.moveInDate}</span>
                                    </p>
                                  )}
                                </div>
                              </div>

                              {lead.initialMessage && (
                                <p className="text-[10px] text-warmstone-300 italic line-clamp-2 bg-warmstone-900/60 p-2 rounded-xl border border-warmstone-900">
                                  &ldquo;{lead.initialMessage}&rdquo;
                                </p>
                              )}

                              <div
                                className="pt-2 border-t border-warmstone-900 flex items-center justify-between gap-1 text-[10px]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => openDossier(lead)}
                                  className="text-amber-400 hover:text-amber-300 font-semibold"
                                >
                                  Open Dossier
                                </button>
                                {lead.status !== "APPROVED" && lead.status !== "DENIED" && (
                                  <button
                                    onClick={() => {
                                      if (confirm(`Approve ${lead.name}? This auto-sends the application email and creates their tenant record.`)) {
                                        void persistStatus(lead, "APPROVED", activeManager ? { assignedManager: lead.assignedManager || activeManager.name, managerColor: lead.managerColor || activeManager.color } : undefined);
                                      }
                                    }}
                                    className="px-2 py-0.5 rounded-full bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold"
                                  >
                                    Approve
                                  </button>
                                )}

                                <select
                                  value={lead.status}
                                  onChange={(e) => handleMoveViaSelect(lead.id, e.target.value)}
                                  className="bg-warmstone-900 border border-warmstone-700 text-[10px] text-warmstone-300 rounded px-1.5 py-0.5 focus:outline-none max-w-[110px]"
                                >
                                  {PIPELINE_STAGES.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="pt-3 text-center text-[10px] font-bold uppercase tracking-wider text-warmstone-600 whitespace-nowrap">
                    {stage.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <OsintDossierModal
        isOpen={!!selectedLead}
        onClose={() => setSelectedLead(null)}
        lead={selectedLead}
        activeManager={activeManager}
        onClaimed={(updated) => {
          setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
          setSelectedLead(null);
        }}
        onRemoved={(leadId) => {
          setLeads((prev) => prev.filter((l) => l.id !== leadId));
          setSelectedLead(null);
        }}
        onStatusUpdate={(leadId, status, patch) => {
          setLeads((prev) =>
            prev.map((l) =>
              l.id === leadId
                ? {
                    ...l,
                    status,
                    sheetStatus: COLUMN_TO_STATUS[status] || l.sheetStatus,
                    ...patch,
                  }
                : l
            )
          );
          if (status === "APPROVED" && activeManager) {
            toast.success(`+250 XP for ${activeManager.name}`);
          }
        }}
      />

      {isAddLeadModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-warmstone-800 pb-3">
              <h3 className="text-base font-serif font-bold text-sand-100 flex items-center gap-2">
                <Plus className="w-5 h-5 text-amber-400" />
                <span>Ingest Inbound Lead & Run OSINT</span>
              </h3>
              <button
                onClick={() => setIsAddLeadModalOpen(false)}
                className="text-warmstone-400 hover:text-sand-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddLead} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                    Applicant Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jessica Liu"
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. (818) 555-0199"
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. jessica.liu@med.edu"
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                    Lead Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none"
                  >
                    <option value="SPAREROOM">SpareRoom</option>
                    <option value="AIRBNB">Airbnb</option>
                    <option value="CRAIGSLIST">Craigslist</option>
                    <option value="SOCIAL">Social Media</option>
                    <option value="DIRECT">Direct Website / Sign</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                  Property Interest
                </label>
                <select
                  value={propertyInterest}
                  onChange={(e) => setPropertyInterest(e.target.value)}
                  className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none"
                >
                  {PROPERTY_NAMES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                  Inbound Inquiry Message
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Looking for a 6-month stay in NoHo..."
                  className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-700"
                />
              </div>

              <div className="p-3 bg-warmstone-950 rounded-xl border border-warmstone-800 text-[11px] text-warmstone-300">
                <span className="font-semibold text-oasis-400 flex items-center gap-1 mb-1">
                  <PhoneCall className="w-3 h-3" /> Auto-Response dispatched to applicant:
                </span>
                <p className="italic text-warmstone-400 font-mono">
                  &ldquo;Hi {name || "[Name]"}, thanks for your interest in the room! To schedule an
                  in-person tour, please call or text Lee directly at (440) 714-4678. Looking forward
                  to speaking with you!&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-warmstone-800">
                <button
                  type="button"
                  onClick={() => setIsAddLeadModalOpen(false)}
                  className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 font-bold rounded-xl text-xs shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? "Ingesting & Screening..." : "Ingest & Send Auto-Reply"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PasteLeadModal
        isOpen={isPasteLeadOpen}
        isSubmitting={isPasteSubmitting}
        onClose={() => setIsPasteLeadOpen(false)}
        onSubmit={handlePasteLead}
      />
    </div>
  );
};
