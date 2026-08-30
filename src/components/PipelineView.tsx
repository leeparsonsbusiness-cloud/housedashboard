"use client";

import React, { useState } from "react";
import {
  Kanban,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Plus,
  RotateCcw,
  User,
  Phone,
  Mail,
  Calendar,
  Send,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  XCircle,
  Radio,
  GripVertical,
  Activity,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface PipelineViewProps {
  leads: any[];
  onOpenDossier: (lead: any) => void;
  onRefresh: () => void;
}

const PIPELINE_STAGES = [
  {
    id: "LEADS",
    label: "Leads",
    color: "border-blue-500/30 bg-blue-950/20 text-blue-300",
    badge: "bg-blue-600/20 text-blue-400",
    desc: "Inbound inquiries & auto-responses",
  },
  {
    id: "RUNNING_BACKGROUND_CHECK",
    label: "Running Background Check",
    color: "border-purple-500/30 bg-purple-950/20 text-purple-300",
    badge: "bg-purple-600/20 text-purple-400",
    desc: "OSINT carrier & court check in progress",
  },
  {
    id: "WAITING_TOUR_SCHEDULE",
    label: "Waiting to Schedule Tour",
    color: "border-amber-500/30 bg-amber-950/20 text-amber-300",
    badge: "bg-amber-600/20 text-amber-400",
    desc: "Clean background; awaiting walkthrough time",
  },
  {
    id: "TOUR_SCHEDULED",
    label: "Tour Scheduled",
    color: "border-sky-500/30 bg-sky-950/20 text-sky-300",
    badge: "bg-sky-600/20 text-sky-400",
    desc: "In-person tour booked with Lee",
  },
  {
    id: "APPROVED",
    label: "Approved",
    color: "border-emerald-500/30 bg-emerald-950/20 text-emerald-300",
    badge: "bg-emerald-600/20 text-emerald-400",
    desc: "Toured & approved for lease",
  },
  {
    id: "DENIED",
    label: "Denied",
    color: "border-rose-500/30 bg-rose-950/20 text-rose-300",
    badge: "bg-rose-600/20 text-rose-400",
    desc: "Flagged or rejected",
  },
];

export const PipelineView: React.FC<PipelineViewProps> = ({
  leads,
  onOpenDossier,
  onRefresh,
}) => {
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("SPAREROOM");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.setData("text/plain", leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stageId) {
      setDragOverStage(stageId);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    setDragOverStage(null);
    const leadId = e.dataTransfer.getData("text/plain") || draggedLeadId;
    if (!leadId) return;

    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, status: targetStage }),
      });
      if (res.ok) {
        const stageObj = PIPELINE_STAGES.find((s) => s.id === targetStage);
        toast.success(`Applicant moved to ${stageObj?.label || targetStage}`);
        onRefresh();
      } else {
        toast.error("Failed to move applicant.");
      }
    } catch (err) {
      toast.error("Error updating applicant stage.");
    } finally {
      setDraggedLeadId(null);
    }
  };

  const handleMoveViaSelect = async (leadId: string, newStage: string) => {
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, status: newStage }),
      });
      if (res.ok) {
        const stageObj = PIPELINE_STAGES.find((s) => s.id === newStage);
        toast.success(`Applicant moved to ${stageObj?.label || newStage}`);
        onRefresh();
      }
    } catch (e) {
      toast.error("Failed to move applicant.");
    }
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
        onRefresh();
      } else {
        toast.error(data.error || "Failed to create lead.");
      }
    } catch (e) {
      toast.error("Error creating lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateMonthlyReset = async () => {
    if (
      !confirm(
        "Simulate 1st of Month Pipeline Reset? This will archive all Approved and Denied cards and clear the pipeline for the new month intake."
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
        onRefresh();
      } else {
        toast.error(data.error || "Reset failed.");
      }
    } catch (e) {
      toast.error("Error running reset.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pipeline Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-semibold">
              6-Stage Drag-and-Drop Intake Funnel
            </span>
            <span className="text-xs text-slate-400">
              Active Month: <strong className="text-slate-200">August 2026</strong>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Applicant Leads, Background Checks & Tour Pipeline
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Drag applicants across stages as they complete background checks, tours, and approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddLeadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-950/40 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Ingest Inbound Lead</span>
          </button>

          <button
            onClick={handleSimulateMonthlyReset}
            disabled={isResetting}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
            title="Archives Approved/Denied applicants and resets active funnel for 1st of month"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
            <span>Simulate 1st of Month Reset</span>
          </button>
        </div>
      </div>

      {/* 6-Column Drag and Drop Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.status === stage.id);
          const isOver = dragOverStage === stage.id;

          return (
            <div
              key={stage.id}
              onDragOver={(e) => handleDragOver(e, stage.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, stage.id)}
              className={`rounded-3xl p-3.5 min-h-[520px] flex flex-col justify-between transition-all duration-200 border ${
                isOver
                  ? "border-blue-400 bg-blue-950/40 ring-2 ring-blue-500/50"
                  : "border-slate-800 bg-slate-900/60"
              }`}
            >
              <div>
                {/* Column Header */}
                <div className={`p-3 rounded-2xl border ${stage.color} mb-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-tight truncate">
                      {stage.label}
                    </h3>
                    <span className="px-2 py-0.2 rounded-full bg-slate-950/90 text-white text-[11px] font-black shrink-0">
                      {stageLeads.length}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{stage.desc}</p>
                </div>

                {/* Cards Container */}
                <div className="space-y-2.5">
                  {stageLeads.length === 0 ? (
                    <div
                      className={`py-12 text-center text-xs rounded-2xl border border-dashed transition-all ${
                        isOver
                          ? "border-blue-400 text-blue-300 bg-blue-950/20"
                          : "border-slate-800/80 text-slate-600"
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
                          className={`bg-slate-950 p-3.5 rounded-2xl border transition-all cursor-grab active:cursor-grabbing hover:border-slate-600 hover:shadow-lg space-y-2 group relative ${
                            isDragging
                              ? "opacity-40 scale-95 border-blue-500"
                              : isFlagged
                              ? "border-rose-500/40 shadow-rose-950/20"
                              : "border-slate-800"
                          }`}
                        >
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-1">
                            <span className="px-2 py-0.2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-semibold">
                              {lead.source}
                            </span>

                            <span
                              className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                                isFlagged
                                  ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                                  : isClear
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                  : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                              }`}
                            >
                              {isFlagged ? "🔴 Flagged" : isClear ? "🟢 Clear" : "🟡 Incomplete"}
                            </span>
                          </div>

                          {/* Applicant Info (Click to view dossier) */}
                          <div onClick={() => onOpenDossier(lead)} className="cursor-pointer">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                                {lead.name}
                              </h4>
                              <GripVertical className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                            </div>

                            <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                              <p className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                                <span>{lead.phone}</span>
                              </p>
                              {lead.email && (
                                <p className="flex items-center gap-1 truncate">
                                  <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                                  <span className="truncate">{lead.email}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Inquiry snippet */}
                          {lead.initialMessage && (
                            <p
                              onClick={() => onOpenDossier(lead)}
                              className="text-[10px] text-slate-300 italic line-clamp-2 bg-slate-900/60 p-2 rounded-xl border border-slate-900 cursor-pointer"
                            >
                              "{lead.initialMessage}"
                            </p>
                          )}

                          {/* Fast Move Selector (for touch or quick transition) */}
                          <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-1 text-[10px]">
                            <button
                              onClick={() => onOpenDossier(lead)}
                              className="text-blue-400 hover:text-blue-300 font-semibold"
                            >
                              View Dossier
                            </button>

                            <select
                              value={lead.status}
                              onChange={(e) => handleMoveViaSelect(lead.id, e.target.value)}
                              className="bg-slate-900 border border-slate-700 text-[10px] text-slate-300 rounded px-1.5 py-0.5 focus:outline-none"
                            >
                              <option value="LEADS">Leads</option>
                              <option value="RUNNING_BACKGROUND_CHECK">Background</option>
                              <option value="WAITING_TOUR_SCHEDULE">Wait Tour</option>
                              <option value="TOUR_SCHEDULED">Tour Booked</option>
                              <option value="APPROVED">Approved</option>
                              <option value="DENIED">Denied</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-600">
                {stage.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ingest Inbound Lead Modal */}
      {isAddLeadModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-400" />
                <span>Ingest Inbound Lead & Run OSINT</span>
              </h3>
              <button
                onClick={() => setIsAddLeadModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddLead} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-400 mb-1">
                    Applicant Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jessica Liu"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase text-slate-400 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. (818) 555-0199"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-400 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. jessica.liu@med.edu"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase text-slate-400 mb-1">
                    Lead Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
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
                <label className="block font-semibold uppercase text-slate-400 mb-1">
                  Inbound Inquiry Message
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Looking for a 6-month stay in NoHo..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              {/* Auto-response preview */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-300">
                <span className="font-semibold text-emerald-400 flex items-center gap-1 mb-1">
                  <PhoneCall className="w-3 h-3" /> Auto-Response dispatched to applicant:
                </span>
                <p className="italic text-slate-400 font-mono">
                  "Hi {name || "[Name]"}, thanks for your interest in the room! To schedule an in-person tour, please call or text Lee directly at (440) 714-4678. Looking forward to speaking with you!"
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddLeadModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-950/40 disabled:opacity-50"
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
