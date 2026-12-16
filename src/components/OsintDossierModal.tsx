"use client";

import React, { useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Phone,
  Scale,
  X,
  Mail,
  Send,
  Cpu,
  CalendarPlus,
  Loader2,
  FileText,
  User,
  Home,
  Calendar,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ensureTenantFromLead, postSheetAction } from "@/lib/sheetsApi";
import type { ManagerProfile } from "@/lib/auth";
import { readRiskRating, type LiveLead } from "@/components/PipelineView";

interface OsintDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: LiveLead | null;
  activeManager?: ManagerProfile | null;
  onClaimed?: (lead: LiveLead) => void;
  onRemoved?: (leadId: string) => void;
  onStatusUpdate?: (leadId: string, status: string, patch?: Partial<LiveLead>) => void;
}

function leadSheetPayload(lead: LiveLead, extra: Record<string, unknown> = {}) {
  return {
    rowNumber: lead.rowNumber || undefined,
    phone: lead.phone,
    email: lead.email,
    name: lead.name,
    ...extra,
  };
}

function riskLevelFromOsint(status?: string): string {
  if (status === "FLAGGED") return "HIGH";
  if (status === "CLEAR") return "LOW";
  if (status === "REVIEW") return "MEDIUM";
  return "";
}

function parseDossier(lead: LiveLead | null): Record<string, any> {
  if (!lead) return {};
  // Prefer live Grok OSINT report text / JSON from the sheet
  const rawReport =
    lead.grokOsintReport ||
    lead.backgroundReport ||
    lead.socialReport ||
    lead.osintDossier ||
    "";
  const ratingFromText =
    readRiskRating(lead.screeningResults) ||
    readRiskRating(lead.grokOsintReport) ||
    readRiskRating(lead.backgroundReport) ||
    readRiskRating(lead.socialReport) ||
    readRiskRating(rawReport);
  const fallbackLevel = ratingFromText || riskLevelFromOsint(lead.osintStatus) || "MEDIUM";

  if (!rawReport) {
    return {
      summary: lead.screeningResults || "Pending background check.",
      riskLevel: fallbackLevel,
    };
  }
  try {
    const parsed = typeof rawReport === "string" ? JSON.parse(rawReport) : rawReport;
    if (parsed && typeof parsed === "object") {
      return {
        ...(parsed as Record<string, any>),
        riskLevel:
          (parsed as any).riskLevel ||
          ratingFromText ||
          riskLevelFromOsint(lead.osintStatus) ||
          "MEDIUM",
      };
    }
  } catch {
    /* plain-text Grok report */
  }
  return {
    summary: String(rawReport),
    rawReport: String(rawReport),
    riskLevel: fallbackLevel,
  };
}

export const OsintDossierModal: React.FC<OsintDossierModalProps> = ({
  isOpen,
  onClose,
  lead,
  activeManager = null,
  onClaimed,
  onRemoved,
  onStatusUpdate,
}) => {
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  if (!isOpen || !lead) return null;

  const dossier = parseDossier(lead);
  const isFlagged = lead.osintStatus === "FLAGGED" || dossier.riskLevel === "HIGH";
  const isClear = lead.osintStatus === "CLEAR" || dossier.riskLevel === "LOW";
  const isReview = lead.osintStatus === "REVIEW" || dossier.riskLevel === "MEDIUM";
  const isScreening = lead.status === "RUNNING_BACKGROUND";
  const backgroundLabel = lead.backgroundStage || lead.sheetStatus;
  const alreadyClaimed = !!lead.assignedManager;
  const canClaim =
    !!activeManager &&
    lead.status !== "TOUR_SCHEDULED" &&
    lead.status !== "APPROVED" &&
    lead.status !== "DENIED";

  const handleAction = async (newStatus: string) => {
    const SHEET_STATUS: Record<string, string> = {
      NEW_LEAD: "New Lead",
      RUNNING_BACKGROUND: "Running Background",
      WAITING_TO_SCHEDULE: "Waiting to Schedule",
      TOUR_SCHEDULED: "Tour Scheduled",
      APPROVED: "Approved",
      DENIED: "Denied",
    };
    try {
      const sheetStatus = SHEET_STATUS[newStatus] || "New Lead";
      const payload: Record<string, unknown> = leadSheetPayload(lead, {
        action: "updateLead",
        status: sheetStatus,
      });
      if (newStatus === "APPROVED" && activeManager) {
        payload.assignedManager = lead.assignedManager || activeManager.name;
        payload.managerColor = lead.managerColor || activeManager.color;
      }
      const res = await postSheetAction(payload);
      if (res?.status === "error") {
        toast.error(res.error || "Failed to update status.");
        return;
      }
      toast.success(`Applicant ${lead.name} moved to ${sheetStatus}`);
      if (newStatus === "APPROVED") {
        const t = await ensureTenantFromLead({
          name: lead.name, email: lead.email, phone: lead.phone,
          propertyInterest: lead.propertyInterest, moveInDate: lead.moveInDate,
          assignedManager: lead.assignedManager || activeManager?.name,
        });
        if (t.created) toast.success(`Tenant record created for ${lead.name} — assign room/bunk`);
        else if (t.duplicate) toast.info(`${lead.name} already has a tenant record`);
        else toast.error(`Approved, but tenant auto-add failed: ${t.error}`);
      }
      onStatusUpdate?.(lead.id, newStatus, {
        status: newStatus,
        sheetStatus,
        rowNumber: Number(res?.rowNumber) || lead.rowNumber,
      });
      onClose();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleClaimTour = async () => {
    if (!activeManager) {
      toast.error("Manager session required to claim a tour.");
      return;
    }
    setIsClaiming(true);
    try {
      const res = await postSheetAction(
        leadSheetPayload(lead, {
          action: "updateLead",
          status: "Tour Scheduled",
          assignedManager: activeManager.name,
          managerColor: activeManager.color,
        })
      );
      if (res?.status === "error") {
        toast.error(res.error || "Failed to claim tour.");
        return;
      }
      const updated: LiveLead = {
        ...lead,
        status: "TOUR_SCHEDULED",
        sheetStatus: "Tour Scheduled",
        assignedManager: activeManager.name,
        managerColor: activeManager.color,
        rowNumber: Number(res?.rowNumber) || lead.rowNumber,
      };
      toast.success(`Tour claimed by ${activeManager.name} · +100 XP`);
      onClaimed?.(updated);
      onStatusUpdate?.(lead.id, "TOUR_SCHEDULED", updated);
      onClose();
    } catch {
      toast.error("Failed to claim tour. Check Apps Script deploy.");
    } finally {
      setIsClaiming(false);
    }
  };

  const handleRemoveLead = async () => {
    if (
      !confirm(
        `Remove ${lead.name} from the live pipeline? This deletes the row from Google Sheets.`
      )
    ) {
      return;
    }
    setIsRemoving(true);
    try {
      const res = await postSheetAction(
        leadSheetPayload(lead, { action: "deleteLead" })
      );
      if (res?.status === "error") {
        toast.error(res.error || "Failed to remove lead.");
        return;
      }
      toast.success(`${lead.name} removed from pipeline.`);
      onRemoved?.(lead.id);
      onClose();
    } catch {
      toast.error("Failed to remove lead. Redeploy Apps Script if needed.");
    } finally {
      setIsRemoving(false);
    }
  };

  const handleSendDossierEmail = async () => {
    setIsSendingEmail(true);
    try {
      const res = await fetch("/api/leads/send-dossier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Background dossier sent to leeparsonsbusiness@gmail.com");
      } else {
        toast.error(data.error || "Failed to send email.");
      }
    } catch {
      toast.error("Error sending email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const fullReportText =
    dossier.rawReport ||
    dossier.summary ||
    lead.grokOsintReport ||
    lead.backgroundReport ||
    lead.screeningResults ||
    "No Grok OSINT report yet — waiting on sheet sync.";

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 relative">
        <div className="flex items-start justify-between border-b border-warmstone-800 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-3 rounded-2xl border shrink-0 ${
                isFlagged
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                  : isClear
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-400 border-amber-500/40"
              }`}
            >
              {isFlagged ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-serif font-bold text-sand-100 tracking-tight truncate">
                  {lead.name}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    isFlagged
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : isClear
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        : isReview
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : isScreening
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
                            : "bg-slate-500/20 text-slate-300 border-slate-500/40"
                  }`}
                >
                  {isFlagged
                    ? "FLAGGED RISK"
                    : isClear
                      ? "CHECK COMPLETE"
                      : lead.osintStatus === "REVIEW"
                        ? "REVIEW"
                        : isScreening
                          ? "BOT SCREENING…"
                          : "PENDING"}
                </span>
                {lead.assignedManager && (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-warmstone-600 text-sand-100"
                    style={{
                      backgroundColor: `${lead.managerColor || "#3B82F6"}33`,
                      borderColor: lead.managerColor || "#3B82F6",
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: lead.managerColor || "#3B82F6" }}
                    />
                    {lead.assignedManager}
                  </span>
                )}
              </div>
              <p className="text-xs text-warmstone-400 mt-0.5">
                Live background dossier · {backgroundLabel} · {lead.source}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-warmstone-400 hover:text-sand-100 rounded-xl hover:bg-warmstone-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Applicant info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="bg-warmstone-950 p-3 rounded-2xl border border-warmstone-800 flex items-start gap-2">
            <User className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-warmstone-500 font-semibold">
                Contact
              </div>
              <p className="text-sand-100 font-semibold mt-0.5">{lead.phone}</p>
              {lead.email && <p className="text-warmstone-400 truncate">{lead.email}</p>}
            </div>
          </div>
          <div className="bg-warmstone-950 p-3 rounded-2xl border border-warmstone-800 flex items-start gap-2">
            <Home className="w-3.5 h-3.5 text-oasis-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-warmstone-500 font-semibold">
                Interest
              </div>
              <p className="text-sand-100 font-semibold mt-0.5">{lead.propertyInterest}</p>
              <p className="text-warmstone-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Move-in: {lead.moveInDate}
              </p>
            </div>
          </div>
        </div>

        {lead.initialMessage && (
          <p className="text-xs text-warmstone-300 italic bg-warmstone-950 p-3 rounded-2xl border border-warmstone-800">
            &ldquo;{lead.initialMessage}&rdquo;
          </p>
        )}

        {/* Live status strip */}
        <div className="bg-warmstone-950 p-3.5 rounded-2xl border border-warmstone-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-warmstone-300">
            <Cpu className={`w-4 h-4 ${isScreening ? "text-amber-400 animate-pulse" : "text-sky-400"}`} />
            <span>
              Background status:{" "}
              <strong className="text-sand-100">{backgroundLabel}</strong>
              {isScreening && (
                <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold animate-pulse">
                  Bot Screening…
                </span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSendDossierEmail}
            disabled={isSendingEmail}
            className="px-3.5 py-1.5 bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 rounded-xl font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSendingEmail ? "Sending…" : "Email Dossier"}</span>
          </button>
        </div>

        {/* Risk summary */}
        <div className="bg-warmstone-950 p-5 rounded-2xl border border-warmstone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-warmstone-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Risk Index</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-3xl font-extrabold ${
                  isFlagged ? "text-rose-400" : isClear ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {dossier.riskScore ||
                  (isFlagged
                    ? 90
                    : isClear
                      ? 10
                      : lead.osintStatus === "REVIEW"
                        ? 50
                        : 25)}
              </span>
              <span className="text-warmstone-500 text-sm">/ 100</span>
              <span
                className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${
                  isFlagged
                    ? "bg-rose-500/20 text-rose-400"
                    : isClear
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {dossier.riskLevel || (isFlagged ? "HIGH" : isClear ? "LOW" : "MEDIUM")} Risk
              </span>
            </div>
          </div>
          <div className="text-right sm:border-l sm:border-warmstone-800 sm:pl-6 text-xs">
            <div className="text-warmstone-400 mb-0.5 font-semibold">Recommendation</div>
            <div className="text-sand-200 font-medium max-w-xs leading-snug">
              {dossier.recommendation || "Review full Grok OSINT report below."}
            </div>
          </div>
        </div>

        {/* Phone / NSOPW / Court when structured */}
        {(dossier.carrier || dossier.isVoip !== undefined) && (
          <div className="bg-warmstone-950/60 p-4 rounded-2xl border border-warmstone-800 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold uppercase tracking-wider text-warmstone-300">
              <span className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-sky-400" />
                Reverse Phone Check
              </span>
              {dossier.isVoip ? (
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                  VoIP / Burner
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                  Verified Line
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-warmstone-900 p-2.5 rounded-xl border border-warmstone-800">
                <span className="text-warmstone-500 text-[10px]">Carrier</span>
                <p className="font-semibold text-sand-100 mt-0.5">
                  {dossier.carrier || "Unknown"}
                </p>
              </div>
              <div className="bg-warmstone-900 p-2.5 rounded-xl border border-warmstone-800">
                <span className="text-warmstone-500 text-[10px]">Phone</span>
                <p className="font-semibold text-sand-100 mt-0.5">{lead.phone}</p>
              </div>
            </div>
          </div>
        )}

        {(dossier.nsopwStatus || dossier.courtStatus) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {dossier.nsopwStatus && (
              <div className="bg-warmstone-950/60 p-4 rounded-2xl border border-warmstone-800 space-y-2">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-warmstone-300">
                  <ShieldAlert className="w-4 h-4 text-purple-400" />
                  Registry
                </div>
                <p className="text-warmstone-400 bg-warmstone-900 p-2.5 rounded-xl border border-warmstone-800">
                  {dossier.nsopwStatus}
                </p>
              </div>
            )}
            {dossier.courtStatus && (
              <div className="bg-warmstone-950/60 p-4 rounded-2xl border border-warmstone-800 space-y-2">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-warmstone-300">
                  <Scale className="w-4 h-4 text-amber-400" />
                  Civil Court
                </div>
                <p className="text-warmstone-400 bg-warmstone-900 p-2.5 rounded-xl border border-warmstone-800">
                  {dossier.courtStatus}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Full Grok OSINT report from Google Sheets */}
        <div className="bg-warmstone-950 p-4 rounded-2xl border border-warmstone-800 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-warmstone-300">
            <FileText className="w-4 h-4 text-amber-400" />
            Grok OSINT Background Report
            <span className="text-[10px] font-sans font-normal text-warmstone-500 normal-case tracking-normal">
              (live from Google Sheets)
            </span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-warmstone-300 bg-warmstone-900 p-3.5 rounded-xl border border-warmstone-800 max-h-56 overflow-y-auto leading-relaxed">
            {fullReportText}
          </pre>
        </div>

        <div className="border-t border-warmstone-800 pt-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 text-warmstone-300 rounded-xl text-xs font-semibold"
            >
              Close
            </button>
            <button
              onClick={handleRemoveLead}
              disabled={isRemoving}
              className="px-3.5 py-2 bg-warmstone-950 hover:bg-rose-950/40 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {isRemoving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              Remove Lead
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-end">
            <button
              onClick={() => handleAction("DENIED")}
              className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold"
            >
              Flag & Deny
            </button>
            <button
              onClick={() => handleAction("APPROVED")}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
            >
              Approve{activeManager ? " (+250 XP)" : ""}
            </button>
            {canClaim && (
              <button
                onClick={handleClaimTour}
                disabled={isClaiming}
                className="px-4 py-2.5 font-bold rounded-xl text-xs text-white flex items-center gap-1.5 shadow-md disabled:opacity-50 border border-white/10"
                style={{
                  background: `linear-gradient(135deg, ${activeManager?.color || "#3B82F6"}, ${activeManager?.color || "#2563EB"}cc)`,
                }}
              >
                {isClaiming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CalendarPlus className="w-3.5 h-3.5" />
                )}
                <span>
                  {alreadyClaimed && lead.assignedManager !== activeManager?.name
                    ? `Reclaim & Schedule Tour`
                    : "Claim & Schedule Tour"}
                </span>
              </button>
            )}
          </div>
        </div>

        {activeManager && (
          <p className="text-[10px] text-center text-warmstone-500 flex items-center justify-center gap-1.5">
            <Mail className="w-3 h-3" />
            Actions attributed to{" "}
            <span className="font-semibold" style={{ color: activeManager.color }}>
              {activeManager.name}
            </span>{" "}
            ({activeManager.colorLabel})
          </p>
        )}
      </div>
    </div>
  );
};
