"use client";

import React, { useState, useEffect } from "react";
import {
  Zap,
  CheckCircle2,
  DollarSign,
  X,
  CreditCard,
  User,
  Building,
  Smartphone,
  Banknote,
  Send,
  Sparkles,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import confetti from "canvas-confetti";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenants: any[];
  initialTenantId?: string;
  onPaymentSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  tenants,
  initialTenantId,
  onPaymentSuccess,
}) => {
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("ZELLE");
  const [referenceCode, setReferenceCode] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (initialTenantId) {
      setSelectedTenantId(initialTenantId);
      const t = tenants.find((item) => item.id === initialTenantId);
      if (t) {
        setAmount(String(t.monthlyRent));
        setReferenceCode(`${paymentMethod.slice(0, 3)}-${Math.floor(100000 + Math.random() * 900000)}`);
      }
    } else if (tenants.length > 0 && !selectedTenantId) {
      setSelectedTenantId(tenants[0].id);
      setAmount(String(tenants[0].monthlyRent));
      setReferenceCode(`${paymentMethod.slice(0, 3)}-${Math.floor(100000 + Math.random() * 900000)}`);
    }
  }, [initialTenantId, tenants, isOpen]);

  if (!isOpen) return null;

  const currentTenant = tenants.find((t) => t.id === selectedTenantId);

  const handleTenantChange = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    const t = tenants.find((item) => item.id === tenantId);
    if (t) {
      setAmount(String(t.monthlyRent));
    }
  };

  const handleMethodSelect = (method: string) => {
    setPaymentMethod(method);
    setReferenceCode(`${method.slice(0, 3)}-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleQuickAmount = (val: number) => {
    setAmount(String(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantId || !amount || parseFloat(amount) <= 0) {
      toast.error("Please select a tenant and valid rent amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: selectedTenantId,
          amount: parseFloat(amount),
          paymentMethod,
          referenceCode: referenceCode || undefined,
          notes: notes || undefined,
          loggedBy: "Owner",
        }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(`🎉 Recorded $${amount} via ${paymentMethod} for ${currentTenant?.name}!`);
        // Trigger celebratory confetti
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 },
        });
        onPaymentSuccess();
        onClose();
      } else {
        toast.error(data.error || "Failed to log payment.");
      }
    } catch (err) {
      toast.error("Error logging payment transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="absolute right-0 top-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                1-Tap Multi-Method Payment Logger
              </h2>
              <p className="text-xs text-slate-400">
                Instantly credit rent via Zelle, Venmo, Cash, or Apple Pay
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          {/* Tenant Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Select Tenant / Room
            </label>
            <select
              value={selectedTenantId}
              onChange={(e) => handleTenantChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-medium focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — Room {t.room?.roomNumber || "N/A"} ({t.property?.name || "Oak Manor"}) [${t.monthlyRent}/mo]
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method 1-Tap Buttons */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              1-Tap Payment Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "ZELLE", label: "⚡ Zelle", desc: "Instant bank" },
                { id: "VENMO", label: "📱 Venmo", desc: "@coliving" },
                { id: "CASH", label: "💵 Cash", desc: "In-person" },
                { id: "APPLE_PAY", label: "🍎 Apple Pay", desc: "Direct tap" },
              ].map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => handleMethodSelect(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    paymentMethod === m.id
                      ? "bg-emerald-500/20 border-emerald-500 text-white shadow-md shadow-emerald-950/40"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Amount & Quick Preset Buttons */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Payment Amount ($ USD)
              </label>
              {currentTenant && (
                <span className="text-xs text-slate-400">
                  Standard Rent: <strong className="text-emerald-400">${currentTenant.monthlyRent}</strong>
                </span>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">
                $
              </span>
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-base font-bold text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Presets */}
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-500">Presets:</span>
              {[850, 950, 1050, 1150, 1250].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => handleQuickAmount(preset)}
                  className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-semibold rounded-lg transition-all"
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* Reference Code & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Ref / Txn Code
              </label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="e.g. ZEL-49102"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Notes / Memo
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. August rent all-inclusive"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Summary Box */}
          {currentTenant && (
            <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
              <div>
                <span className="font-bold">{currentTenant.name}</span> will be marked as{" "}
                <strong className="text-emerald-400">On-Time (August 2026)</strong>.
              </div>
              <div className="text-right">
                <span className="font-extrabold text-white text-sm">
                  {formatCurrency(parseFloat(amount) || 0)}
                </span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-900/40 flex items-center gap-1.5 transition-all disabled:opacity-50 active:scale-95"
            >
              <Zap className="w-4 h-4" />
              <span>{isSubmitting ? "Recording..." : "Record & Post Payment"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
