"use client";

import React, { useState, useEffect } from "react";
import { Wrench, X, AlertTriangle, DollarSign, Upload, Building, Check } from "lucide-react";
import { toast } from "sonner";

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket?: any | null;
  properties: any[];
  rooms: any[];
  onSuccess: () => void;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({
  isOpen,
  onClose,
  ticket,
  properties,
  rooms,
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [urgency, setUrgency] = useState("P3_ROUTINE");
  const [vendorAssigned, setVendorAssigned] = useState("");
  const [costEstimate, setCostEstimate] = useState("");
  const [actualCost, setActualCost] = useState("");
  const [managerNotes, setManagerNotes] = useState("");
  const [status, setStatus] = useState("OPEN");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (ticket) {
      setPropertyId(ticket.propertyId || "");
      setRoomId(ticket.roomId || "");
      setTitle(ticket.title || "");
      setDescription(ticket.description || "");
      setUrgency(ticket.urgency || "P3_ROUTINE");
      setVendorAssigned(ticket.vendorAssigned || "");
      setCostEstimate(ticket.costEstimate ? String(ticket.costEstimate) : "");
      setActualCost(ticket.actualCost ? String(ticket.actualCost) : "");
      setManagerNotes(ticket.managerNotes || "");
      setStatus(ticket.status || "OPEN");
    } else {
      if (properties.length > 0) setPropertyId(properties[0].id);
      setRoomId("");
      setTitle("");
      setDescription("");
      setUrgency("P3_ROUTINE");
      setVendorAssigned("Handyman Lee");
      setCostEstimate("");
      setActualCost("");
      setManagerNotes("");
      setStatus("OPEN");
    }
  }, [ticket, properties, isOpen]);

  if (!isOpen) return null;

  const filteredRooms = rooms.filter((r) => !propertyId || r.propertyId === propertyId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !propertyId) {
      toast.error("Please fill in all required work order fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (ticket?.id) {
        // Update existing
        const res = await fetch("/api/maintenance", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: ticket.id,
            status,
            vendorAssigned: vendorAssigned || undefined,
            costEstimate: costEstimate ? parseFloat(costEstimate) : undefined,
            actualCost: actualCost ? parseFloat(actualCost) : undefined,
            managerNotes: managerNotes || undefined,
          }),
        });
        if (res.ok) {
          toast.success("Maintenance work order updated successfully.");
          onSuccess();
          onClose();
        } else {
          toast.error("Failed to update work order.");
        }
      } else {
        // Create new
        const res = await fetch("/api/maintenance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            propertyId,
            roomId: roomId || undefined,
            title,
            description,
            urgency,
            vendorAssigned: vendorAssigned || undefined,
            costEstimate: costEstimate ? parseFloat(costEstimate) : undefined,
            reportedBy: "Manager (Lee)",
          }),
        });
        if (res.ok) {
          toast.success("New maintenance work order logged.");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {ticket ? "Update Maintenance Work Order" : "Log Maintenance Work Order"}
              </h2>
              <p className="text-xs text-slate-400">
                P1-P3 priority dispatch, vendor assignment & expense tracking
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Priority / Urgency Picker */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Priority Urgency Tag
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "P1_EMERGENCY", label: "🔴 P1 Emergency", desc: "Flood / Heat loss" },
                { id: "P2_URGENT", label: "🟡 P2 Urgent", desc: "Lock / Appliance" },
                { id: "P3_ROUTINE", label: "🔵 P3 Routine", desc: "Cosmetic / Filter" },
              ].map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setUrgency(p.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    urgency === p.id
                      ? p.id === "P1_EMERGENCY"
                        ? "bg-rose-500/20 border-rose-500 text-white font-bold"
                        : p.id === "P2_URGENT"
                        ? "bg-amber-500/20 border-amber-500 text-white font-bold"
                        : "bg-sky-500/20 border-sky-500 text-white font-bold"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div className="text-xs">{p.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Property and Room */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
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
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Room (Optional)
              </label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              >
                <option value="">Common Area / General</option>
                {filteredRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.roomNumber} ({r.roomType})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Issue Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water leak under 2nd floor sink"
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Description & Details
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact symptoms, location, and safety notes..."
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Vendor Assignment & Expense Tracking */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Assigned Vendor
              </label>
              <input
                type="text"
                value={vendorAssigned}
                onChange={(e) => setVendorAssigned(e.target.value)}
                placeholder="e.g. Apex Plumbing"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Estimated Cost ($)
              </label>
              <input
                type="number"
                step="any"
                value={costEstimate}
                onChange={(e) => setCostEstimate(e.target.value)}
                placeholder="350.00"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Actual Invoiced ($)
              </label>
              <input
                type="number"
                step="any"
                value={actualCost}
                onChange={(e) => setActualCost(e.target.value)}
                placeholder="320.00"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Status if editing */}
          {ticket && (
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Ticket Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              >
                <option value="OPEN">Open (Pending Vendor)</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="WAITING_PARTS">Waiting on Parts</option>
                <option value="RESOLVED">Resolved / Completed</option>
              </select>
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-lg shadow-amber-900/30 transition-all disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : ticket ? "Update Work Order" : "Create Work Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
