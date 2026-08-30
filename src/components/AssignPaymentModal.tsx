"use client";

import React, { useState } from "react";
import { DollarSign, X, CheckCircle2, User, Building } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface AssignPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  alert?: any | null;
  transaction?: any | null;
  tenants: any[];
  onSuccess: () => void;
}

export const AssignPaymentModal: React.FC<AssignPaymentModalProps> = ({
  isOpen,
  onClose,
  alert,
  transaction,
  tenants,
  onSuccess,
}) => {
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const targetTransaction = transaction || (alert?.referenceId ? { id: alert.referenceId } : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantId) {
      toast.error("Please select a tenant to assign this payment to.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (alert) {
        // Resolve via alert endpoint
        const res = await fetch("/api/alerts", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: alert.id,
            action: "ASSIGN_PAYMENT",
            tenantId: selectedTenantId,
          }),
        });
        if (res.ok) {
          toast.success("Payment matched & urgent alert resolved!");
          onSuccess();
          onClose();
        } else {
          toast.error("Failed to assign payment.");
        }
      } else if (transaction) {
        // Assign via payments endpoint
        const res = await fetch("/api/payments", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: transaction.id,
            tenantId: selectedTenantId,
          }),
        });
        if (res.ok) {
          toast.success("Payment matched to tenant successfully!");
          onSuccess();
          onClose();
        } else {
          toast.error("Failed to assign payment.");
        }
      }
    } catch (e) {
      toast.error("Error updating payment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">
              Assign Unmatched Inbound Payment
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300">
          <p className="font-semibold text-white">Payment Details:</p>
          <p className="text-slate-400 mt-1">{alert?.message || transaction?.rawEmailSnippet || "Unmatched payment"}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Select Tenant & Room to Credit
            </label>
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Choose Tenant --</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — Room {t.room?.roomNumber || "N/A"} ({t.room?.property?.name || "Property"}) [${t.room?.monthlyRent}/mo]
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedTenantId}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-950/40 disabled:opacity-50"
            >
              {isSubmitting ? "Assigning..." : "Assign & Credit Tenant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
