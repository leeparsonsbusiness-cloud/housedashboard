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
} from "lucide-react";
import { toast } from "sonner";
import { fetchDashboard, postSheetAction } from "@/lib/sheetsApi";

/** Sheet Status labels → Kanban column IDs */
const STATUS_TO_COLUMN: Record<string, string> = {
  "New Lead": "NEW_LEAD",
  "Running Background": "RUNNING_BACKGROUND",
  "Waiting to Schedule": "WAITING_TO_SCHEDULE",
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
    label: "New Lead",
    color: "border-amber-700/40 bg-amber-950/30 text-amber-300",
    desc: "Inbound inquiries & auto-responses",
  },
  {
    id: "RUNNING_BACKGROUND",
    label: "Running Background",
    color: "border-terracotta-600/40 bg-terracotta-700/10 text-terracotta-500",
    desc: "OSINT carrier & court check in progress",
  },
  {
    id: "WAITING_TO_SCHEDULE",
    label: "Waiting to Schedule",
    color: "border-sand-400/30 bg-warmstone-850 text-sand-300",
    desc: "Clean background; awaiting walkthrough time",
  },
  {
    id: "TOUR_SCHEDULED",
    label: "Tour Scheduled",
    color: "border-oasis-600/40 bg-oasis-950/40 text-oasis-300",
    desc: "In-person tour booked with Lee",
  },
  {
    id: "APPROVED",
    label: "Approved",
    color: "border-oasis-500/40 bg-oasis-900/40 text-oasis-300",
    desc: "Toured & approved for lease",
  },
  {
    id: "DENIED",
    label: "Denied",
    color: "border-warmstone-600/50 bg-warmstone-900 text-warmstone-400",
    desc: "Flagged or rejected",
  },
];

export type LiveLead = {
  id: string;
  rowNumber: number;
  name: string;
  email: string;
  phone: string;
  status: string; // column id
  sheetStatus: string;
  source: string;
  initialMessage: string;
  propertyInterest: string;
  moveInDate: string;
  screeningResults: string;
  timestamp: string;
  osintStatus?: string;
  osintDossier?: string;
};

interface PipelineViewProps {
  onOpenDossier: (lead: LiveLead) => void;
  onLeadStatusChange?: (lead: LiveLead, newStatus: string) => void;
}

function mapSheetStatusToColumn(status: unknown): string {
  const raw = String(status || "").trim();
  return STATUS_TO_COLUMN[raw] || "NEW_LEAD";
}

function normalizeLead(raw: any): LiveLead {
  const sheetStatus = String(raw.Status || "").trim() || "New Lead";
  const columnId = mapSheetStatusToColumn(sheetStatus);
  const name = raw["Full Name"] || raw.name || "Unknown";
  const email = raw.Email || raw.email || "";
  const phone = raw.Phone || raw.phone || "Not provided";
  const screening = raw["Screening Results"] || raw.screeningResults || "Pending";
  const notes = raw["Raw Notes"] || raw.initialMessage || "";

  let osintStatus = "INCOMPLETE";
  const screeningLower = String(screening).toLowerCase();
  if (screeningLower.includes("flag") || screeningLower.includes("fail")) {
    osintStatus = "FLAGGED";
  } else if (
    screeningLower.includes("clear") ||
    screeningLower.includes("pass") ||
    screeningLower.includes("approved")
  ) {
    osintStatus = "CLEAR";
  }

  return {
    id: String(raw.rowNumber ?? raw.id ?? `${name}-${email}`),
    rowNumber: Number(raw.rowNumber) || 0,
    name,
    email,
    phone,
    status: columnId,
    sheetStatus: COLUMN_TO_STATUS[columnId] || "New Lead",
    source: email.includes("spareroom")
      ? "SPAREROOM"
      : email.includes("craigslist")
        ? "CRAIGSLIST"
        : "INBOUND",
    initialMessage: notes,
    propertyInterest: raw["Property Interest"] || raw.propertyInterest || "General",
    moveInDate: raw["Move In Date"] || raw.moveInDate || "Flexible",
    screeningResults: screening,
    timestamp: raw.Timestamp || raw.timestamp || "",
    osintStatus,
    osintDossier: JSON.stringify({
      riskLevel: osintStatus === "FLAGGED" ? "HIGH" : osintStatus === "CLEAR" ? "LOW" : "MEDIUM",
      summary: screening,
      propertyInterest: raw["Property Interest"] || "",
      moveInDate: raw["Move In Date"] || "",
      rawNotes: notes,
    }),
  };
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  onOpenDossier,
  onLeadStatusChange,
}) => {
  const [leads, setLeads] = useState<LiveLead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Form states (local ingest helper — kept for V1 ops)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("SPAREROOM");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const syncLeads = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false;
    if (!silent) setIsSyncing(true);
    try {
      const data = await fetchDashboard();
      if (data?.status === "success") {
        setLeads(data.leads.map(normalizeLead));
        setLastSyncedAt(new Date());
        if (!silent) toast.success(`Synced ${data.leads.length} live leads`);
      } else if (!silent) {
        toast.error("Unexpected response from leads endpoint.");
      }
    } catch (err) {
      console.error(err);
      if (!silent) toast.error("Failed to sync leads from live pipeline.");
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    syncLeads({ silent: true });
    const interval = setInterval(() => syncLeads({ silent: true }), 30000);
    return () => clearInterval(interval);
  }, [syncLeads]);

  const xpStats = useMemo(() => {
    const loggedXp = leads.length * 100;
    const approvedBonus = leads.filter((l) => l.status === "APPROVED").length * 250;
    const totalXp = loggedXp + approvedBonus;
    const level = Math.floor(totalXp / 500) + 1;
    const xpIntoLevel = totalXp % 500;
    const progress = Math.min(100, (xpIntoLevel / 500) * 100);
    return { totalXp, level, xpIntoLevel, progress, nextLevelAt: 500 };
  }, [leads]);

  const persistStatus = async (lead: LiveLead, newColumnId: string) => {
    const newSheetStatus = COLUMN_TO_STATUS[newColumnId] || "New Lead";
    const previous = leads;

    // Optimistic UI
    const updated: LiveLead = {
      ...lead,
      status: newColumnId,
      sheetStatus: newSheetStatus,
    };
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? updated : l)));
    onLeadStatusChange?.(updated, newColumnId);

    try {
      await postSheetAction({
        action: "updateLead",
        rowNumber: lead.rowNumber,
        status: newSheetStatus,
      });
      const stageObj = PIPELINE_STAGES.find((s) => s.id === newColumnId);
      toast.success(`Moved ${lead.name} → ${stageObj?.label || newSheetStatus}`);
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
    await persistStatus(lead, targetStage);
  };

  const handleMoveViaSelect = async (leadId: string, newStage: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStage) return;
    await persistStatus(lead, newStage);
  };

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error("Name and Phone number are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/webhooks/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, source, message }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Lead ingested! Auto-responder SMS dispatched to ${phone}`);
        setIsAddLeadModalOpen(false);
        setName("");
        setPhone("");
        setEmail("");
        setMessage("");
      } else {
        toast.error(data.error || "Failed to create lead.");
      }
    } catch {
      toast.error("Error creating lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateMonthlyReset = async () => {
    if (
      !confirm(
        "Simulate 1st of Month Pipeline Reset? This will archive all Approved and Denied cards in the local archive and clear local pipeline history."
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

  return (
    <div className="space-y-6">
      {/* Manager Ops XP Bar */}
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-700 to-terracotta-600 flex items-center justify-center border border-amber-600/40 shadow-md">
              <Trophy className="w-4.5 h-4.5 text-sand-100" />
            </div>
            <div>
              <div className="text-xs font-serif font-bold text-sand-100 flex items-center gap-2">
                Manager Ops XP
                <span className="px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/40 text-[10px] font-sans font-bold">
                  LVL {xpStats.level}
                </span>
              </div>
              <p className="text-[10px] text-warmstone-400 mt-0.5">
                100 XP per lead logged · 250 XP bonus per Approved · level up every 500 XP
              </p>
            </div>
          </div>
          <div className="text-right font-sans">
            <div className="text-sm font-extrabold text-amber-400 tabular-nums">
              {xpStats.totalXp.toLocaleString()} XP
            </div>
            <div className="text-[10px] text-warmstone-500">
              {xpStats.xpIntoLevel} / {xpStats.nextLevelAt} to next level
            </div>
          </div>
        </div>
        <div className="h-2.5 rounded-full bg-warmstone-950 border border-warmstone-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-800 via-amber-600 to-terracotta-500 transition-all duration-500 ease-out"
            style={{ width: `${xpStats.progress}%` }}
          />
        </div>
      </div>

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
            Live Google Sheet sync · drag applicants across stages as they clear checks, tours, and approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => syncLeads()}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 text-sand-100 border border-warmstone-700 font-bold rounded-xl text-xs transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-amber-400 ${isSyncing ? "animate-spin" : ""}`} />
            <span>Sync Leads</span>
          </button>

          <button
            onClick={() => setIsAddLeadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 font-bold rounded-xl text-xs shadow-md shadow-amber-950/40 transition-all"
          >
            <Plus className="w-4 h-4 text-amber-200" />
            <span>Ingest Inbound Lead</span>
          </button>

          <button
            onClick={handleSimulateMonthlyReset}
            disabled={isResetting}
            className="flex items-center gap-2 px-3.5 py-2 bg-warmstone-950 hover:bg-warmstone-800 text-warmstone-300 border border-warmstone-800 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
            title="Archives Approved/Denied applicants in local archive"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
            <span>Simulate 1st of Month Reset</span>
          </button>
        </div>
      </div>

      {/* Loading */}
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
            The Google Sheet pipeline is empty. New inbound inquiries will appear here automatically —
            or hit Sync Leads after adding rows to the sheet.
          </p>
          <button
            onClick={() => syncLeads()}
            className="mt-2 px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 border border-warmstone-700 text-sand-100 rounded-xl text-xs font-semibold flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            Sync Leads
          </button>
        </div>
      ) : (
        /* 6-Column horizontal-scroll Kanban */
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
                          const isDragging = draggedLeadId === lead.id;

                          return (
                            <div
                              key={lead.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, lead.id)}
                              className={`bg-warmstone-950 p-3.5 rounded-2xl border transition-all cursor-grab active:cursor-grabbing hover:border-warmstone-600 hover:shadow-lg space-y-2 group relative ${
                                isDragging
                                  ? "opacity-40 scale-95 border-amber-500"
                                  : isFlagged
                                    ? "border-terracotta-600/40 shadow-terracotta-950/20"
                                    : "border-warmstone-800"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="px-2 py-0.5 rounded-full bg-warmstone-900 border border-warmstone-800 text-warmstone-400 text-[10px] font-semibold">
                                  {lead.source}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isFlagged
                                      ? "bg-terracotta-700/20 text-terracotta-500 border-terracotta-600/30"
                                      : isClear
                                        ? "bg-oasis-800/30 text-oasis-300 border-oasis-600/30"
                                        : "bg-amber-950/40 text-amber-300 border-amber-700/30"
                                  }`}
                                >
                                  {isFlagged ? "Flagged" : isClear ? "Clear" : "Pending"}
                                </span>
                              </div>

                              <div onClick={() => onOpenDossier(lead)} className="cursor-pointer">
                                <div className="flex items-center justify-between gap-1">
                                  <h4 className="text-sm font-bold text-sand-100 group-hover:text-amber-400 transition-colors truncate">
                                    {lead.name}
                                  </h4>
                                  <GripVertical className="w-3.5 h-3.5 text-warmstone-600 group-hover:text-warmstone-400 shrink-0" />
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
                                <p
                                  onClick={() => onOpenDossier(lead)}
                                  className="text-[10px] text-warmstone-300 italic line-clamp-2 bg-warmstone-900/60 p-2 rounded-xl border border-warmstone-900 cursor-pointer"
                                >
                                  &ldquo;{lead.initialMessage}&rdquo;
                                </p>
                              )}

                              <div className="pt-2 border-t border-warmstone-900 flex items-center justify-between gap-1 text-[10px]">
                                <button
                                  onClick={() => onOpenDossier(lead)}
                                  className="text-amber-400 hover:text-amber-300 font-semibold"
                                >
                                  View Dossier
                                </button>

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

      {/* Ingest Inbound Lead Modal */}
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
    </div>
  );
};
