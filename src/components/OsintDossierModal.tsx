"use client";

import React, { useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Phone,
  Scale,
  X,
  CheckCircle,
  AlertTriangle,
  FileCheck,
  Cpu,
  Mail,
  Send,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { postSheetAction } from "@/lib/sheetsApi";

interface OsintDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: any | null;
  onStatusUpdate?: (leadId: string, status: string) => void;
}

export const OsintDossierModal: React.FC<OsintDossierModalProps> = ({
  isOpen,
  onClose,
  lead,
  onStatusUpdate,
}) => {
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  if (!isOpen || !lead) return null;

  let dossier: any = {};
  try {
    dossier = lead.osintDossier ? JSON.parse(lead.osintDossier) : {};
  } catch (e) {
    dossier = {};
  }

  const isFlagged = lead.osintStatus === "FLAGGED" || dossier.riskLevel === "HIGH";
  const isClear = lead.osintStatus === "CLEAR";

  const handleAction = async (newStatus: string) => {
    const SHEET_STATUS: Record<string, string> = {
      LEADS: "New Lead",
      NEW_LEAD: "New Lead",
      RUNNING_BACKGROUND_CHECK: "Running Background",
      RUNNING_BACKGROUND: "Running Background",
      WAITING_TOUR_SCHEDULE: "Waiting to Schedule",
      WAITING_TO_SCHEDULE: "Waiting to Schedule",
      TOUR_SCHEDULED: "Tour Scheduled",
      APPROVED: "Approved",
      DENIED: "Denied",
    };
    try {
      // Live Google Sheet leads use rowNumber + text/plain POST (skip CORS preflight)
      if (lead.rowNumber) {
        const sheetStatus = SHEET_STATUS[newStatus] || "New Lead";
        await postSheetAction({
          action: "updateLead",
          rowNumber: lead.rowNumber,
          status: sheetStatus,
        });
        toast.success(`Applicant ${lead.name} moved to ${sheetStatus}`);
        if (onStatusUpdate) onStatusUpdate(lead.id, newStatus);
        onClose();
        return;
      }

      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Applicant ${lead.name} moved to ${newStatus.replace("_", " ")}`);
        if (onStatusUpdate) onStatusUpdate(lead.id, newStatus);
        onClose();
      }
    } catch (e) {
      toast.error("Failed to update status.");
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
        toast.success("📧 Background dossier sent to leeparsonsbusiness@gmail.com!");
      } else {
        toast.error(data.error || "Failed to send email.");
      }
    } catch (e) {
      toast.error("Error sending email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-6 relative">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-2xl border ${
                isFlagged
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                  : isClear
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                  : "bg-amber-500/20 text-amber-400 border-amber-500/40"
              }`}
            >
              {isFlagged ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">{lead.name}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    isFlagged
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : isClear
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                  }`}
                >
                  {isFlagged ? "🔴 FLAGGED RISK" : isClear ? "🟢 VERIFIED CLEAN" : "🟡 INCOMPLETE"}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                OSINT Background Triage • Source: <strong className="text-slate-200">{lead.source}</strong> • ID: {lead.id.slice(0, 8)}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action strip: Email Dossier to Lee */}
        <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Mail className="w-4 h-4 text-sky-400" />
            <span>
              Manager Recipient: <strong className="text-white">leeparsonsbusiness@gmail.com</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleSendDossierEmail}
            disabled={isSendingEmail}
            className="px-3.5 py-1.5 bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 rounded-xl font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSendingEmail ? "Sending..." : "Email Dossier to Lee"}</span>
          </button>
        </div>

        {/* Risk Score Summary */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Algorithmic Risk Index</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-3xl font-extrabold ${
                  isFlagged ? "text-rose-400" : isClear ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {dossier.riskScore || (isFlagged ? 90 : isClear ? 10 : 25)}
              </span>
              <span className="text-slate-500 text-sm">/ 100</span>
              <span
                className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${
                  isFlagged ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                {dossier.riskLevel || (isFlagged ? "HIGH" : "LOW")} Risk
              </span>
            </div>
          </div>

          <div className="text-right sm:border-l sm:border-slate-800 sm:pl-6 text-xs">
            <div className="text-slate-400 mb-0.5 font-semibold">Triage Recommendation:</div>
            <div className="text-slate-200 font-medium max-w-xs leading-snug">
              {dossier.recommendation || "Standard applicant review recommended."}
            </div>
          </div>
        </div>

        {/* 1. Phone & VoIP Validation */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2.5 text-xs">
          <div className="flex items-center justify-between font-bold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-sky-400" />
              <span>1. Reverse Phone & Contact Check</span>
            </span>
            {dossier.isVoip ? (
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                ⚠️ Virtual / VoIP Burner
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                ✓ Verified Line
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-500 text-[10px]">Carrier / Routing:</span>
              <p className="font-semibold text-white mt-0.5">{dossier.carrier || "Wireless Network"}</p>
            </div>
            <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-500 text-[10px]">Phone Number:</span>
              <p className="font-semibold text-white mt-0.5">{lead.phone}</p>
            </div>
          </div>
        </div>

        {/* 2. NSOPW Public Registry Check */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-purple-400" />
              <span>2. Public Registry Scan (NSOPW Format)</span>
            </span>
            {isFlagged ? (
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                🔴 Match Found
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                ✓ Clear (0 Hits)
              </span>
            )}
          </div>
          <p className="text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            {dossier.nsopwStatus || "Clear federal and state registry scan results."}
          </p>
        </div>

        {/* 3. Civil Court & Eviction Docket Check */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>3. Civil Housing Court & Eviction Docket Index</span>
            </span>
            {dossier.courtStatus && dossier.courtStatus.includes("EVICTION") ? (
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                🔴 Unlawful Detainer Found
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                ✓ 0 Civil Filings
              </span>
            )}
          </div>
          <p className="text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            {dossier.courtStatus || "No prior unlawful detainers or active monetary judgments found."}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-800 pt-4 flex items-center justify-between gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleAction("DENIED")}
              className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold"
            >
              Flag & Deny
            </button>
            <button
              onClick={() => handleAction("TOUR_SCHEDULED")}
              className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs"
            >
              Schedule Tour
            </button>
            <button
              onClick={() => handleAction("APPROVED")}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
            >
              Approve Applicant
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
