"use client";

import React, { useState } from "react";
import {
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Calendar,
  Wrench,
  Camera,
  Plus,
  PhoneCall,
  Search,
  ExternalLink,
  CheckCircle,
  FileText,
  DollarSign,
  Zap,
  Radio,
  Sparkles,
  Layers,
  Building,
} from "lucide-react";
import { formatCurrency, formatDate, getUrgencyBadgeMeta, getScreeningBadgeMeta } from "@/lib/utils";
import { toast } from "sonner";

interface ManagerDashboardProps {
  leads: any[];
  tickets: any[];
  currentProperty: string;
  onOpenWebhookModal: () => void;
  onOpenMaintenanceModal: (ticket?: any) => void;
  onOpenDossierModal: (lead: any) => void;
  onOpenPhotoLogsModal: () => void;
  onRefreshData: () => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  leads,
  tickets,
  currentProperty,
  onOpenWebhookModal,
  onOpenMaintenanceModal,
  onOpenDossierModal,
  onOpenPhotoLogsModal,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<"LEADS" | "MAINTENANCE" | "PHOTOS">("LEADS");
  const [selectedLeadStatus, setSelectedLeadStatus] = useState<string>("ALL");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [isScreeningId, setIsScreeningId] = useState<string | null>(null);

  // Filter leads
  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      (l.email && l.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      selectedLeadStatus === "ALL" || l.status === selectedLeadStatus;

    return matchesSearch && matchesStatus;
  });

  // Filter tickets
  const filteredTickets = tickets.filter((t) => {
    const matchesUrgency = selectedUrgency === "ALL" || t.urgency === selectedUrgency;
    const matchesSearch =
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.vendorAssigned && t.vendorAssigned.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesUrgency && matchesSearch;
  });

  const handleQuickScreen = async (lead: any) => {
    setIsScreeningId(lead.id);
    toast.info(`Running automated OSINT background triage on ${lead.name}...`);
    try {
      const res = await fetch("/api/screen/applicant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`OSINT triage completed: Risk Score ${data.screening?.riskScore || data.dossier?.riskScore}/100 (${data.screening?.riskLevel || data.dossier?.riskLevel})`);
        onRefreshData();
      } else {
        toast.error(data.error || "Screening failed.");
      }
    } catch (e) {
      toast.error("Error executing screening API.");
    } finally {
      setIsScreeningId(null);
    }
  };

  const updateLeadStatus = async (leadId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Lead status updated to ${newStatus}`);
        onRefreshData();
      }
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  const updateTicketStatus = async (ticketId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/maintenance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ticketId, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Ticket marked as ${newStatus}`);
        onRefreshData();
      }
    } catch (e) {
      toast.error("Failed to update ticket.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner for Manager (Lee) */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900/90 to-cyan-950/40 border border-emerald-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <span>🛠️</span> Manager Operations Command (Lee)
              </span>
              <span className="text-slate-400 text-xs">
                Hotline: <strong className="text-slate-200">(440) 714-4678</strong>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Inbound Lead Ingestion & Property Maintenance Board
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Automated applicant screening (VoIP detection, NSOPW & Civil Court triage), tour logistics, move-in/out inspections, and P1-P3 work order execution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onOpenWebhookModal}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-indigo-950/40"
            >
              <Radio className="w-4 h-4 text-indigo-200" />
              <span>Simulate Inbound Lead</span>
            </button>
            <button
              onClick={() => onOpenMaintenanceModal()}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-emerald-950/40"
            >
              <Plus className="w-4 h-4" />
              <span>New Work Order</span>
            </button>
            <button
              onClick={onOpenPhotoLogsModal}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium transition-all"
            >
              <Camera className="w-4 h-4 text-sky-400" />
              <span>Photo Logs</span>
            </button>
          </div>
        </div>
      </div>

      {/* Manager Tab Navigation */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("LEADS")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "LEADS"
                ? "bg-blue-600 text-white shadow-md shadow-blue-900/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Applicant Leads & OSINT Triage</span>
            <span className="px-2 py-0.2 bg-blue-950 text-blue-300 rounded-full text-xs font-bold ml-1">
              {leads.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("MAINTENANCE")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "MAINTENANCE"
                ? "bg-amber-600 text-white shadow-md shadow-amber-900/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Maintenance Work Orders</span>
            <span className="px-2 py-0.2 bg-amber-950 text-amber-300 rounded-full text-xs font-bold ml-1">
              {tickets.filter((t) => t.status !== "RESOLVED").length} Open
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="relative hidden sm:block">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={activeTab === "LEADS" ? "Search applicants..." : "Search work orders..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 w-56"
          />
        </div>
      </div>

      {/* TAB 1: INBOUND LEADS & OSINT SCREENING */}
      {activeTab === "LEADS" && (
        <div className="space-y-6">
          {/* Status Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              {[
                { id: "ALL", label: "All Leads" },
                { id: "NEW", label: "New Inbound" },
                { id: "AUTO_RESPONDED", label: "Auto-Responded" },
                { id: "TOUR_SCHEDULED", label: "Tour Scheduled" },
                { id: "SCREENING", label: "In Screening" },
                { id: "APPROVED", label: "Approved" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setSelectedLeadStatus(filter.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedLeadStatus === filter.id
                      ? "bg-slate-800 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>Automated NSOPW + Civil Court Screening Active</span>
              </span>
            </div>
          </div>

          {/* Leads Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLeads.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-slate-900/40 border border-slate-800 rounded-2xl">
                <p className="text-slate-400">No leads match your current criteria.</p>
                <button
                  onClick={onOpenWebhookModal}
                  className="mt-3 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Simulate an Inbound Webhook Lead</span>
                </button>
              </div>
            ) : (
              filteredLeads.map((lead) => {
                const dossier = lead.dossier;
                const badgeMeta = dossier
                  ? getScreeningBadgeMeta(dossier.screeningBadge, dossier.riskLevel)
                  : { label: "Needs Triage", color: "bg-slate-800 text-slate-400 border-slate-700" };

                return (
                  <div
                    key={lead.id}
                    className={`bg-slate-900/90 border rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all hover:border-slate-600 ${
                      dossier?.riskLevel === "HIGH"
                        ? "border-rose-500/40 hover:border-rose-500"
                        : "border-slate-800"
                    }`}
                  >
                    <div>
                      {/* Card Header: Platform Source & OSINT Badge */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[11px] font-semibold tracking-wide">
                          {lead.source}
                        </span>

                        {dossier ? (
                          <button
                            onClick={() => onOpenDossierModal(lead)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeMeta.color} hover:opacity-90 transition-all`}
                            title="Click to view full OSINT Dossier breakdown"
                          >
                            <span>Risk: {dossier.riskScore}/100</span>
                            <span>•</span>
                            <span>{badgeMeta.label}</span>
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs">
                            Not Screened
                          </span>
                        )}
                      </div>

                      {/* Applicant Contact */}
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {lead.name}
                      </h3>
                      <div className="text-xs text-slate-400 space-y-0.5 mt-1">
                        <p className="flex items-center gap-1.5">
                          <span className="text-slate-500">Phone:</span>
                          <strong className="text-slate-200">{lead.phone}</strong>
                          {dossier?.lineType && (
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                                dossier.isVoipFlag
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {dossier.lineType}
                            </span>
                          )}
                        </p>
                        {lead.email && (
                          <p className="truncate">
                            <span className="text-slate-500">Email:</span> {lead.email}
                          </p>
                        )}
                      </div>

                      {/* Inquiry Snippet */}
                      <div className="mt-3 p-2.5 bg-slate-950/80 rounded-xl border border-slate-800/80 text-xs text-slate-300 italic">
                        "{lead.inquiryMessage}"
                      </div>

                      {/* Auto-Responder Banner */}
                      {lead.autoResponseSent && (
                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                          <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Auto-responder sent (directing to Lee at (440) 714-4678)
                          </span>
                        </div>
                      )}

                      {/* Tour Info if Scheduled */}
                      {lead.tourDate && (
                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-sky-300 bg-sky-500/10 px-2.5 py-1 rounded-lg border border-sky-500/20">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>Tour: {formatDate(lead.tourDate)}</span>
                        </div>
                      )}

                      {/* Risk Warnings if High */}
                      {dossier?.riskLevel === "HIGH" && (
                        <div className="mt-2.5 p-2 bg-rose-950/40 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">High Risk Detected</p>
                            <p className="text-[11px] text-rose-300/80">
                              Eviction records or public registry markers found. Do not sign without owner approval.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Card Footer Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {dossier ? (
                          <button
                            onClick={() => onOpenDossierModal(lead)}
                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                            <span>View Dossier</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleQuickScreen(lead)}
                            disabled={isScreeningId === lead.id}
                            className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-all disabled:opacity-50"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>{isScreeningId === lead.id ? "Screening..." : "Run OSINT"}</span>
                          </button>
                        )}
                      </div>

                      {/* Status Selector Dropdown */}
                      <select
                        value={lead.status}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                        className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-2 py-1 focus:outline-none"
                      >
                        <option value="NEW">New</option>
                        <option value="AUTO_RESPONDED">Auto-Responded</option>
                        <option value="TOUR_SCHEDULED">Tour Scheduled</option>
                        <option value="SCREENING">Screening</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MANAGER-ONLY MAINTENANCE BOARD */}
      {activeTab === "MAINTENANCE" && (
        <div className="space-y-6">
          {/* Priority filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              {[
                { id: "ALL", label: "All Urgencies" },
                { id: "P1_EMERGENCY", label: "🔴 P1 Emergency" },
                { id: "P2_URGENT", label: "🟡 P2 Urgent" },
                { id: "P3_ROUTINE", label: "🔵 P3 Routine" },
              ].map((u) => (
                <button
                  key={u.id}
                  onClick={() => setSelectedUrgency(u.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedUrgency === u.id
                      ? "bg-slate-800 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => onOpenMaintenanceModal()}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Maintenance Ticket</span>
            </button>
          </div>

          {/* Tickets List / Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTickets.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-slate-900/40 border border-slate-800 rounded-2xl text-slate-400">
                No maintenance tickets found.
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const urgencyMeta = getUrgencyBadgeMeta(ticket.urgency);
                const isResolved = ticket.status === "RESOLVED";

                return (
                  <div
                    key={ticket.id}
                    className={`bg-slate-900/90 border rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all ${
                      ticket.urgency === "P1_EMERGENCY" && !isResolved
                        ? "border-rose-600/50 shadow-rose-950/30"
                        : "border-slate-800"
                    }`}
                  >
                    <div>
                      {/* Urgency & Status Badges */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${urgencyMeta.color}`}
                        >
                          {ticket.urgency === "P1_EMERGENCY" && !isResolved && (
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                          )}
                          <span>{urgencyMeta.label}</span>
                        </span>

                        <span
                          className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                            isResolved
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {ticket.status.replace("_", " ")}
                        </span>
                      </div>

                      {/* Ticket Title & Location */}
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {ticket.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        {ticket.property?.name || "Property"} •{" "}
                        {ticket.room ? `Room ${ticket.room.roomNumber}` : "Common Areas"}
                      </p>

                      {/* Description */}
                      <p className="mt-3 text-xs text-slate-300 line-clamp-3 leading-relaxed">
                        {ticket.description}
                      </p>

                      {/* Vendor & Cost Accounting */}
                      <div className="mt-4 p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Assigned Vendor:</span>
                          <strong className="text-slate-200">
                            {ticket.vendorAssigned || "Unassigned"}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Estimated Cost:</span>
                          <span className="text-slate-300">
                            {ticket.costEstimate ? formatCurrency(ticket.costEstimate) : "TBD"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Actual Invoiced:</span>
                          <strong className="text-emerald-400">
                            {ticket.actualCost ? formatCurrency(ticket.actualCost) : "Pending Invoice"}
                          </strong>
                        </div>
                      </div>

                      {/* Manager Notes */}
                      {ticket.managerNotes && (
                        <div className="mt-2.5 text-[11px] text-amber-300/90 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                          <span className="font-semibold">Manager Note:</span> {ticket.managerNotes}
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenMaintenanceModal(ticket)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-all"
                      >
                        Edit / Add Invoice
                      </button>

                      <button
                        onClick={() =>
                          updateTicketStatus(ticket.id, isResolved ? "OPEN" : "RESOLVED")
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isResolved
                            ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                            : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/30"
                        }`}
                      >
                        {isResolved ? "Re-open" : "Mark Resolved"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
