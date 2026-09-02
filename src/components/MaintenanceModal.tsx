"use client";

import React, { useState, useEffect } from "react";
import { Wrench, X, AlertTriangle, Building, Check, Send } from "lucide-react";
import { toast } from "sonner";

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket?: any | null;
  properties: any[];
  activeRole: "OWNER" | "MANAGER";
  onSuccess: () => void;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({
  isOpen,
  onClose,
  ticket,
  properties,
  activeRole,
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState("");
  const [roomNumber, setRoomNumber] = useState("Room 1");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [urgency, setUrgency] = useState("P3_ROUTINE");
  const [category, setCategory] = useState("GENERAL");
  const [status, setStatus] = useState("OPEN");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (ticket) {
      setPropertyId(ticket.propertyId || "");
      setRoomNumber(ticket.roomNumber || "Room 1");
      setTitle(ticket.title || "");
      setDescription(ticket.description || "");
      setUrgency(ticket.urgency || "P3_ROUTINE");
      setCategory(ticket.category || "GENERAL");
      setStatus(ticket.status || "OPEN");
    } else {
      if (properties.length > 0) setPropertyId(properties[0].id);
      setRoomNumber("Room 1");
      setTitle("");
      setDescription("");
      setUrgency("P3_ROUTINE");
      setCategory("GENERAL");
      setStatus("OPEN");
    }
  }, [ticket, properties, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !propertyId) {
      toast.error("Please fill in property, title, and issue description.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (ticket?.id) {
        // Owner status update
        const res = await fetch("/api/maintenance", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: ticket.id,
            status,
          }),
        });
        if (res.ok) {
          toast.success("Work order status updated.");
          onSuccess();
          onClose();
        } else {
          toast.error("Failed to update work order.");
        }
      } else {
        // New Work order creation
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
            submittedBy: activeRole === "MANAGER" ? "MANAGER" : "OWNER",
          }),
        });

        if (res.ok) {
          if (activeRole === "MANAGER") {
            toast.success("✅ Work order submitted! An immediate email notification has been dispatched to the Property Owner.");
          } else {
            toast.success("Work order logged successfully.");
          }
          onSuccess();
          onClose();
        } else {
          toast.error("Failed to create work order.");
        }
      }
    } catch (e) {
      toast.error("Error submitting work order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 relative">
        <div className="flex items-start justify-between border-b border-warmstone-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-sand-100">
                {ticket
                  ? activeRole === "OWNER"
                    ? "Manage Work Order"
                    : "Work Order Details"
                  : activeRole === "MANAGER"
                  ? "Submit Work Order to Owner"
                  : "Log Maintenance Work Order"}
              </h2>
              <p className="text-xs text-warmstone-400 mt-0.5">
                {activeRole === "MANAGER"
                  ? "Dispatches an instant email notification directly to the Property Owner."
                  : "Review, assign status, or mark completed."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-warmstone-400 hover:text-sand-100 rounded-xl hover:bg-warmstone-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          {/* Urgency Picker */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1.5">
              Priority Urgency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "P1_URGENT", label: "🔴 P1 Urgent", desc: "Leak / Heat / Lock" },
                { id: "P2_MEDIUM", label: "🟡 P2 Medium", desc: "Appliance / Fixture" },
                { id: "P3_ROUTINE", label: "🟢 P3 Routine", desc: "Minor Cosmetic" },
              ].map((p) => (
                <button
                  type="button"
                  key={p.id}
                  disabled={!!ticket && activeRole !== "OWNER"}
                  onClick={() => setUrgency(p.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    urgency === p.id
                      ? "border-amber-600 bg-amber-950/50 text-sand-100 ring-1 ring-amber-600"
                      : "border-warmstone-800 bg-warmstone-950 text-warmstone-400 hover:text-sand-200"
                  }`}
                >
                  <div className="font-bold text-xs">{p.label}</div>
                  <div className="text-[10px] text-warmstone-500 mt-0.5">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Property & Room Pickers */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                Property Lodge
              </label>
              <select
                disabled={!!ticket && activeRole !== "OWNER"}
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 text-sand-100 rounded-xl text-xs focus:outline-none focus:border-amber-600"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                Target Room Box
              </label>
              <select
                disabled={!!ticket && activeRole !== "OWNER"}
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 text-sand-100 rounded-xl text-xs focus:outline-none focus:border-amber-600"
              >
                <option value="Common Areas">Common Areas / Kitchen</option>
                <option value="Room 1">Room 1</option>
                <option value="Room 2">Room 2</option>
                <option value="Room 3">Room 3</option>
                <option value="Room 4">Room 4</option>
                <option value="Room 5">Room 5</option>
                <option value="Room 6">Room 6</option>
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
              Issue Title *
            </label>
            <input
              type="text"
              required
              disabled={!!ticket && activeRole !== "OWNER"}
              placeholder="e.g. Zone 2 AC Fan Stalled"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
              Description & Details *
            </label>
            <textarea
              rows={3}
              required
              disabled={!!ticket && activeRole !== "OWNER"}
              placeholder="Describe what is occurring, tenant report notes, or technician access details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
            />
          </div>

          {/* Owner Status Control (When Editing Existing Ticket) */}
          {ticket && activeRole === "OWNER" && (
            <div className="p-3.5 bg-warmstone-950 rounded-2xl border border-warmstone-800 space-y-2">
              <label className="block font-semibold uppercase tracking-wider text-amber-400 text-[11px]">
                Owner Work Order Status Control
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 bg-warmstone-900 border border-warmstone-700 text-sand-100 rounded-xl text-xs focus:outline-none focus:border-amber-600"
              >
                <option value="OPEN">Open / In Review</option>
                <option value="IN_PROGRESS">In Progress (Technician Dispatched)</option>
                <option value="RESOLVED">Resolved / Completed</option>
              </select>
            </div>
          )}

          {ticket && activeRole === "MANAGER" && (
            <div className="p-3.5 bg-warmstone-950 rounded-2xl border border-warmstone-800">
              <span className="text-warmstone-400 text-xs">Current Status on Owner's Dashboard:</span>
              <div className="font-bold text-amber-400 mt-0.5">
                {ticket.status === "RESOLVED" ? "🟢 Completed / Resolved" : "🟡 Submitted / In Review"}
              </div>
            </div>
          )}

          <div className="border-t border-warmstone-800 pt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>

            {(!ticket || activeRole === "OWNER") && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-xs shadow-lg shadow-amber-950/60 flex items-center gap-2 border border-amber-600/40 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-amber-200" />
                <span>
                  {isSubmitting
                    ? "Processing..."
                    : ticket
                    ? "Update Order Status"
                    : activeRole === "MANAGER"
                    ? "Submit & Email Owner"
                    : "Save Work Order"}
                </span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
