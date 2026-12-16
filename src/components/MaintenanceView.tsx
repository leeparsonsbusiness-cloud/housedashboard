"use client";

import React, { useState } from "react";
import {
  Wrench,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  User,
  DollarSign,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { MaintenanceModal } from "./MaintenanceModal";
import { postSheetAction } from "@/lib/sheetsApi";
import { toast } from "sonner";

interface MaintenanceViewProps {
  tickets: any[];
  properties: any[];
  activeRole: "OWNER" | "MANAGER";
  requestedBy?: string;
  onRefresh: () => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  tickets,
  properties,
  activeRole,
  requestedBy,
  onRefresh,
}) => {
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [filterProperty, setFilterProperty] = useState<string>("ALL");
  const [filterUrgency, setFilterUrgency] = useState<string>("ALL");

  const filteredTickets = tickets.filter((t) => t.status !== "RESOLVED").filter((t) => {
    if (filterProperty !== "ALL" && t.propertyId !== filterProperty) return false;
    if (filterUrgency !== "ALL" && t.urgency !== filterUrgency) return false;
    return true;
  });

  const handleComplete = async (e: React.MouseEvent, ticket: any) => {
    e.stopPropagation();
    if (!window.confirm(`Mark "${ticket.title}" complete? It will be removed from the dashboard.`)) return;
    try {
      await postSheetAction({ action: "updateWorkOrder", id: ticket.id, status: "RESOLVED" });
      toast.success("Maintenance complete — removed from dashboard.");
      onRefresh();
    } catch {
      toast.error("Could not complete work order.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Banner */}
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-500 font-serif font-bold text-xs uppercase tracking-widest">
            <Wrench className="w-4 h-4" />
            <span>Bohemian Oasis Lodge Maintenance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Property Work Orders & Emergency Repairs
          </h1>
          <p className="text-xs text-warmstone-400">
            {activeRole === "MANAGER"
              ? "Submit maintenance issues directly to the Property Owner. Owner receives an instant email dispatch upon submission."
              : "Review incoming work orders from managers, assign vendors, and track repair completions."}
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedTicket(null);
            setIsModalOpen(true);
          }}
          className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 rounded-2xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all shadow-lg shadow-amber-950/60"
        >
          <Plus className="w-4 h-4 text-amber-200" />
          <span>{activeRole === "MANAGER" ? "Submit Work Order to Owner" : "Log Work Order"}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-warmstone-900/90 border border-warmstone-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
        <div className="flex items-center gap-2 text-warmstone-400">
          <Filter className="w-4 h-4 text-amber-500" />
          <span className="font-semibold">Filter Work Orders:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterProperty}
            onChange={(e) => setFilterProperty(e.target.value)}
            className="px-3 py-1.5 bg-warmstone-950 border border-warmstone-700 text-sand-100 rounded-xl text-xs focus:outline-none"
          >
            <option value="ALL">All Lodges</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className="px-3 py-1.5 bg-warmstone-950 border border-warmstone-700 text-sand-100 rounded-xl text-xs focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="P1_URGENT">🔴 P1 Urgent</option>
            <option value="P2_MEDIUM">🟡 P2 Medium</option>
            <option value="P3_ROUTINE">🟢 P3 Routine</option>
          </select>
        </div>
      </div>

      {/* Tickets Grid */}
      <div className="space-y-3">
        {filteredTickets.length === 0 ? (
          <div className="p-8 bg-warmstone-900/40 rounded-3xl border border-dashed border-warmstone-800 text-center text-xs text-warmstone-500">
            No work orders match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTickets.map((ticket) => {
              const isP1 = ticket.urgency === "P1_URGENT";
              const isResolved = ticket.status === "RESOLVED";

              return (
                <div
                  key={ticket.id}
                  onClick={() => {
                    setSelectedTicket(ticket);
                    setIsModalOpen(true);
                  }}
                  className={`p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between space-y-4 group shadow-md ${
                    isP1
                      ? "border-terracotta-600/50 bg-warmstone-900/95 hover:border-terracotta-500"
                      : "border-warmstone-800 bg-warmstone-900 hover:border-amber-700/60"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isP1
                                ? "bg-terracotta-700/20 text-terracotta-400 border border-terracotta-700/40"
                                : ticket.urgency === "P2_MEDIUM"
                                ? "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                                : "bg-oasis-950/40 text-oasis-300 border border-oasis-600/30"
                            }`}
                          >
                            {(ticket.urgency || "P3_ROUTINE").replace("_", " ")}
                          </span>
                          <span className="text-xs text-warmstone-400 font-serif">
                            {ticket.property?.name}
                          </span>
                        </div>

                        <h3 className="font-serif font-bold text-sand-100 text-base mt-1 group-hover:text-amber-300 transition-colors">
                          {ticket.title}
                        </h3>
                      </div>

                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-xl ${
                          isResolved
                            ? "bg-oasis-950/60 text-oasis-300 border border-oasis-600/40"
                            : "bg-amber-950/40 text-amber-400 border border-amber-600/40"
                        }`}
                      >
                        {activeRole === "MANAGER"
                          ? isResolved
                            ? "Completed"
                            : "Submitted / In Review"
                          : ticket.status}
                      </span>
                    </div>

                    <p className="text-xs text-warmstone-400 leading-relaxed line-clamp-2">
                      {ticket.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-warmstone-800/80 flex items-center justify-between text-xs text-warmstone-500 font-sans">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-warmstone-600" />
                      <span>{formatDate(ticket.createdAt)}</span>
                      <span>•</span>
                      <span>Target: {ticket.roomNumber || "Common Areas"}</span>
                    </div>

                    {activeRole === "OWNER" && (
                      <button
                        onClick={(e) => handleComplete(e, ticket)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                    )}
                    <span className="text-amber-500 group-hover:text-amber-400 font-semibold flex items-center gap-0.5">
                      <span>{activeRole === "OWNER" ? "Manage Order" : "View Status"}</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Maintenance Create / Update Modal */}
      <MaintenanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        ticket={selectedTicket}
        properties={properties}
        activeRole={activeRole}
        requestedBy={requestedBy}
        onSuccess={onRefresh}
      />
    </div>
  );
};
