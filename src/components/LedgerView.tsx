"use client";

import React, { useState } from "react";
import {
  ReceiptText,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Radio,
  Building,
  User,
  DollarSign,
  Download,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface LedgerViewProps {
  transactions: any[];
  tenants: any[];
  onOpenAssignPayment?: (transaction: any) => void;
  onRefresh: () => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  transactions,
  tenants,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [houseFilter, setHouseFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);
  const [simName, setSimName] = useState("Elena Rostova");
  const [simAmount, setSimAmount] = useState("975");
  const [simMethod, setSimMethod] = useState("ZELLE");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Extract available property names for house filter
  const houseOptions = Array.from(
    new Set(
      transactions
        .map((t) => t.property?.name || t.tenant?.room?.property?.name)
        .filter(Boolean)
    )
  );

  const filtered = transactions.filter((t) => {
    const tenantName = t.tenant?.name || "";
    const rawName = t.rawSenderName || "";
    const propertyName = t.property?.name || t.tenant?.room?.property?.name || "";
    const roomNum = t.tenant?.room?.roomNumber || "";

    const matchesSearch =
      tenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rawName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      propertyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      roomNum.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase());

    const isPaid = t.status === "PAID" || t.status === "MATCHED";
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "PAID" && isPaid) ||
      (statusFilter === "NOT_PAID" && !isPaid);

    const matchesHouse = houseFilter === "ALL" || propertyName === houseFilter;

    return matchesSearch && matchesStatus && matchesHouse;
  });

  const paidCount = transactions.filter((t) => t.status === "PAID" || t.status === "MATCHED").length;
  const notPaidCount = transactions.filter((t) => t.status === "NOT_PAID" || t.status === "UNASSIGNED").length;
  const totalPaidSum = transactions
    .filter((t) => t.status === "PAID" || t.status === "MATCHED")
    .reduce((acc, t) => acc + t.amount, 0);

  const handleSimulatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/webhooks/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawSenderName: simName,
          amount: parseFloat(simAmount),
          paymentMethod: simMethod,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.matched) {
          toast.success(`🎉 ${data.message}`);
        } else {
          toast.warning(`⚠️ ${data.message}`);
        }
        setIsSimModalOpen(false);
        onRefresh();
      } else {
        toast.error("Failed to simulate payment.");
      }
    } catch (e) {
      toast.error("Error firing payment webhook.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
              Internal Payment Ledger
            </span>
            <span className="text-xs text-slate-400">
              Total Verified Paid: <strong className="text-emerald-400">{formatCurrency(totalPaidSum)}</strong>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Tenant Payment & Up-To-Date Status Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            View active collection status, filter by houses, and check who is Paid vs Not Paid for the active cycle.
          </p>
        </div>

        <button
          onClick={() => setIsSimModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/80 hover:bg-indigo-600 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-950/40 transition-all self-start sm:self-auto"
        >
          <Radio className="w-4 h-4" />
          <span>Simulate Payment Ingestion</span>
        </button>
      </div>

      {/* Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tenant, room, or platform..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none w-64"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* House Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Building className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={houseFilter}
              onChange={(e) => setHouseFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none font-medium"
            >
              <option value="ALL">All Houses (Oakwood & Magnolia)</option>
              {houseOptions.map((house: any) => (
                <option key={house} value={house}>
                  {house}
                </option>
              ))}
            </select>
          </div>

          {/* Paid / Not Paid Status Filter */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            {[
              { id: "ALL", label: `All (${transactions.length})` },
              { id: "PAID", label: `🟢 Paid (${paidCount})` },
              { id: "NOT_PAID", label: `🔴 Not Paid (${notPaidCount})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === f.id ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ledger Table (Clean View of Who's Up to Date — No Action Buttons) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Tenant Name</th>
                <th className="py-3.5 px-4 font-semibold">House & Room</th>
                <th className="py-3.5 px-4 font-semibold">Monthly Rent</th>
                <th className="py-3.5 px-4 font-semibold">Payment Platform</th>
                <th className="py-3.5 px-4 font-semibold">Payment Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Date Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No payment records found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const isPaid = t.status === "PAID" || t.status === "MATCHED";
                  const propertyName = t.property?.name || t.tenant?.room?.property?.name || "Oakwood Residence";
                  const roomNum = t.tenant?.room?.roomNumber || "N/A";

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-sm">
                          {t.tenant?.name || t.rawSenderName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Sender: {t.rawSenderName}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">
                          {propertyName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {roomNum}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-white text-sm">
                          {formatCurrency(t.amount)}
                        </div>
                        <div className="text-[10px] text-slate-500">Cycle: {t.month}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-800 font-semibold text-[11px] text-slate-300">
                          {t.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                            isPaid
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                              : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{isPaid ? "Paid" : "Not Paid"}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right text-slate-400 font-medium">
                        {formatDate(t.transactionDate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inbound Payment Simulator */}
      {isSimModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-indigo-400" />
              <span>Simulate Inbound Payment Notification</span>
            </h3>
            <p className="text-xs text-slate-400">
              Parses the sender name and updates the tenant to <strong>Paid</strong>.
            </p>

            <form onSubmit={handleSimulatePayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-400 mb-1">
                  Sender Name on Payment
                </label>
                <input
                  type="text"
                  required
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    required
                    value={simAmount}
                    onChange={(e) => setSimAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-1">
                    Platform
                  </label>
                  <select
                    value={simMethod}
                    onChange={(e) => setSimMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
                  >
                    <option value="ZELLE">Zelle</option>
                    <option value="VENMO">Venmo</option>
                    <option value="CASH_APP">Cash App</option>
                    <option value="APPLE_PAY">Apple Pay</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSimModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-950/40"
                >
                  {isSubmitting ? "Processing..." : "Process Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
