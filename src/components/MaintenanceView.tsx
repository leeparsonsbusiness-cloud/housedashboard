"use client";

import React, { useState } from "react";
import {
  Wrench,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface MaintenanceViewProps {
  tickets: any[];
  properties: any[];
  onRefresh: () => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  tickets,
  properties,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Form states
  const [propertyId, setPropertyId] = useState(properties[0]?.id || "");
  const [roomNumber, setRoomNumber] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [urgency, setUrgency] = useState("P3_ROUTINE");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filtered = tickets.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.property?.name && t.property.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesUrgency = urgencyFilter === "ALL" || t.urgency === urgencyFilter;
    const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;

    return matchesSearch && matchesUrgency && matchesStatus;
  });

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !title || !description) {
      toast.error("Please fill in required fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          roomNumber,
          title,
          description,
          category,
          urgency,
        }),
      });
      if (res.ok) {
        toast.success("Maintenance ticket logged!");
        setIsNewModalOpen(false);
        setTitle("");
        setDescription("");
        setRoomNumber("");
        onRefresh();
      } else {
        toast.error("Failed to log ticket.");
      }
    } catch (e) {
      toast.error("Error creating ticket.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (ticketId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/maintenance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ticketId, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Ticket marked as ${newStatus}`);
        onRefresh();
      }
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold">
              Property Maintenance
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Work Orders & Rapid Repairs Board
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            P1 Urgent emergency dispatches, vendor assignments, and turnover repair tracking.
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs shadow-md shadow-amber-950/40 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Log Work Order</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search work orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none w-60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            {["ALL", "P1_URGENT", "P2_MEDIUM", "P3_ROUTINE"].map((u) => (
              <button
                key={u}
                onClick={() => setUrgencyFilter(u)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  urgencyFilter === u ? "bg-slate-800 text-white" : "text-slate-400"
                }`}
              >
                {u === "ALL" ? "All Urgencies" : u.replace("_", " ")}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            {["ALL", "OPEN", "RESOLVED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  statusFilter === s ? "bg-slate-800 text-white" : "text-slate-400"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-slate-900/40 rounded-3xl border border-slate-800 text-xs text-slate-500">
            No work orders matching your filters.
          </div>
        ) : (
          filtered.map((ticket) => {
            const isP1 = ticket.urgency === "P1_URGENT";
            const isResolved = ticket.status === "RESOLVED";

            return (
              <div
                key={ticket.id}
                className={`bg-slate-900/90 border rounded-3xl p-5 shadow-lg flex flex-col justify-between transition-all ${
                  isP1 && !isResolved
                    ? "border-rose-500/50 shadow-rose-950/20"
                    : "border-slate-800"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1.5 ${
                        isP1
                          ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                          : ticket.urgency === "P2_MEDIUM"
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                          : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                      }`}
                    >
                      {isP1 && !isResolved && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                      )}
                      <span>{ticket.urgency.replace("_", " ")}</span>
                    </span>

                    <span className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-[10px] text-slate-400 font-semibold uppercase">
                      {ticket.category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white tracking-tight">
                    {ticket.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {ticket.property?.name || "Property"} • {ticket.roomNumber ? `Room #${ticket.roomNumber}` : "Common Areas"}
                  </p>

                  <p className="text-xs text-slate-300 leading-relaxed mt-3 bg-slate-950 p-3 rounded-2xl border border-slate-900">
                    {ticket.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[10px] text-slate-500">
                    Logged: {formatDate(ticket.createdAt)}
                  </span>

                  <button
                    onClick={() => updateStatus(ticket.id, isResolved ? "OPEN" : "RESOLVED")}
                    className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                      isResolved
                        ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md"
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

      {/* Log Work Order Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Wrench className="w-5 h-5 text-amber-400" />
              <span>Log Maintenance Work Order</span>
            </h3>

            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Property
                  </label>
                  <select
                    value={propertyId}
                    onChange={(e) => setPropertyId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Room Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. 104"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  >
                    <option value="PLUMBING">Plumbing</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="APPLIANCE">Appliance</option>
                    <option value="GENERAL">General</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Urgency Priority
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  >
                    <option value="P1_URGENT">🔴 P1 Urgent (Emergency Alert)</option>
                    <option value="P2_MEDIUM">🟡 P2 Medium</option>
                    <option value="P3_ROUTINE">🔵 P3 Routine</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-400 mb-1">
                  Issue Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Main water shutoff valve leak"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-400 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe exact symptoms and safety notes..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? "Logging..." : "Create Work Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
