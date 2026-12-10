"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Lock,
  Plus,
  X,
  DollarSign,
  Loader2,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { postSheetAction } from "@/lib/sheetsApi";

interface LedgerViewProps {
  transactions: any[];
  tenants: any[];
  onOpenAssignPayment: (transaction: any) => void;
  onRefresh: () => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  transactions,
  tenants,
  onOpenAssignPayment: _onOpenAssignPayment,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedHouse, setSelectedHouse] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Log Payment form
  const [residentName, setResidentName] = useState("");
  const [property, setProperty] = useState("VICTORY Valley Lodge");
  const [room, setRoom] = useState("Room 1");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Zelle");
  const [transferDetails, setTransferDetails] = useState("");
  const [status, setStatus] = useState("Paid");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const filteredTransactions = transactions.filter((t) => {
    const name = (t.rawSenderName || t.tenant?.name || "").toLowerCase();
    const snippet = (t.rawEmailSnippet || "").toLowerCase();
    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      snippet.includes(searchTerm.toLowerCase());

    const propName = (t.property?.name || t.propertyName || "").toLowerCase();
    const matchesHouse =
      selectedHouse === "ALL" ||
      (selectedHouse === "VICTORY" && propName.includes("victory")) ||
      (selectedHouse === "WEST" && (propName.includes("west") || propName.includes("adams")));

    const isPaid = t.status === "PAID" || t.status === "MATCHED" || t.sheetStatus === "Paid";
    const matchesStatus =
      selectedStatus === "ALL" ||
      (selectedStatus === "PAID" && isPaid) ||
      (selectedStatus === "NOT_PAID" && !isPaid);

    return matchesSearch && matchesHouse && matchesStatus;
  });

  const totalCollected = useMemo(
    () =>
      transactions
        .filter((t) => t.status === "PAID" || t.status === "MATCHED" || t.sheetStatus === "Paid")
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0),
    [transactions]
  );

  const totalUnpaid = useMemo(
    () =>
      transactions
        .filter((t) => !(t.status === "PAID" || t.status === "MATCHED" || t.sheetStatus === "Paid"))
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0),
    [transactions]
  );

  const handleToggleStatus = async (tx: any) => {
    const isPaid = tx.status === "PAID" || tx.status === "MATCHED" || tx.sheetStatus === "Paid";
    const nextStatus = isPaid ? "Unpaid" : "Paid";
    setTogglingId(tx.id);
    try {
      await postSheetAction({
        action: "updatePaymentStatus",
        id: tx.id,
        status: nextStatus,
      });
      toast.success(`Marked ${tx.rawSenderName || "payment"} as ${nextStatus}.`);
      onRefresh();
    } catch {
      toast.error("Failed to update payment status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleLogPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!residentName.trim() || !amt || amt <= 0) {
      toast.error("Resident name and a valid amount are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await postSheetAction({
        action: "logPayment",
        residentName: residentName.trim(),
        property,
        room,
        amount: amt,
        method,
        transferDetails: transferDetails.trim(),
        status,
        date,
      });
      toast.success("Payment logged to live ledger.");
      setIsLogOpen(false);
      setResidentName("");
      setAmount("");
      setTransferDetails("");
      setStatus("Paid");
      onRefresh();
    } catch {
      toast.error("Failed to log payment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillFromTenant = (tenantId: string) => {
    const t = tenants.find((x) => x.id === tenantId);
    if (!t) return;
    setResidentName(t.name || "");
    setProperty(t.propertyName || "VICTORY Valley Lodge");
    setRoom(t.roomNumber || "Room 1");
    if (t.monthlyRent) setAmount(String(t.monthlyRent));
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-500 font-serif font-bold text-xs uppercase tracking-widest">
            <Lock className="w-3.5 h-3.5" />
            <span>Geo&apos;s Financial Ledger</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Monthly Rent Collections & Payment Status
          </h1>
          <p className="text-xs text-warmstone-400">
            Live Google Sheet ledger — cash, Zelle, Venmo, and unpaid balances.
          </p>
        </div>

        <div className="flex items-center gap-3 font-sans flex-wrap">
          <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center min-w-[110px]">
            <div className="text-[10px] uppercase font-bold text-oasis-400">Collected</div>
            <div className="text-base font-serif font-extrabold text-sand-50 mt-0.5">
              {formatCurrency(totalCollected)}
            </div>
          </div>

          <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center min-w-[110px]">
            <div className="text-[10px] uppercase font-bold text-terracotta-500">Unpaid</div>
            <div className="text-base font-serif font-extrabold text-sand-50 mt-0.5">
              {formatCurrency(totalUnpaid)}
            </div>
          </div>

          <button
            onClick={() => setIsLogOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-md"
          >
            <Plus className="w-4 h-4 text-amber-200" />
            <span>Log Payment</span>
          </button>
        </div>
      </div>

      <div className="bg-warmstone-900/90 border border-warmstone-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-warmstone-500" />
          <input
            type="text"
            placeholder="Search resident name or transfer snippet..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 text-xs focus:outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-warmstone-950 border border-warmstone-700 px-3 py-1.5 rounded-xl">
            <span className="text-warmstone-500 text-[11px] font-semibold">House:</span>
            <select
              value={selectedHouse}
              onChange={(e) => setSelectedHouse(e.target.value)}
              className="bg-transparent text-sand-100 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-warmstone-900">All Lodges</option>
              <option value="VICTORY" className="bg-warmstone-900">VICTORY Valley Lodge</option>
              <option value="WEST" className="bg-warmstone-900">WEST&apos;s Bohemian USC Mansion</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-warmstone-950 border border-warmstone-700 px-3 py-1.5 rounded-xl">
            <span className="text-warmstone-500 text-[11px] font-semibold">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-sand-100 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-warmstone-900">All Statuses</option>
              <option value="PAID" className="bg-warmstone-900">Paid</option>
              <option value="NOT_PAID" className="bg-warmstone-900">Unpaid</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="touch-scroll overflow-x-auto">
          <table className="w-full text-left text-xs font-sans min-w-[720px]">
            <thead className="bg-warmstone-950/80 border-b border-warmstone-800 text-warmstone-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Resident & Room</th>
                <th className="py-3.5 px-4">Lodge Property</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Transfer Details</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-5 text-right">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warmstone-800/80">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-warmstone-500 italic">
                    No transactions found. Log a payment or wait for the live sheet payments tab.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isPaid =
                    tx.status === "PAID" || tx.status === "MATCHED" || tx.sheetStatus === "Paid";

                  return (
                    <tr key={tx.id} className="hover:bg-warmstone-850/50 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-serif font-bold text-sand-100 text-sm">
                          {tx.tenant?.name || tx.rawSenderName}
                        </div>
                        <div className="text-[11px] text-warmstone-400">
                          {tx.tenant?.room?.roomNumber || tx.roomNumber || "Suite"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-warmstone-300 font-serif">
                        {tx.property?.name || tx.propertyName || "Bohemian Lodge"}
                      </td>

                      <td className="py-3.5 px-4 text-warmstone-400">
                        {formatDate(tx.date)}
                      </td>

                      <td className="py-3.5 px-4 text-warmstone-400 max-w-xs truncate">
                        {tx.rawEmailSnippet || "—"}
                      </td>

                      <td className="py-3.5 px-4 font-serif font-bold text-sand-100 text-sm">
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-lg bg-warmstone-950 text-warmstone-300 border border-warmstone-800 text-[10px] font-mono uppercase">
                          {tx.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => handleToggleStatus(tx)}
                          disabled={togglingId === tx.id}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                            isPaid
                              ? "bg-oasis-950/60 text-oasis-300 border border-oasis-600/40 hover:bg-oasis-900"
                              : "bg-terracotta-700/20 text-terracotta-500 border border-terracotta-600/40 hover:bg-terracotta-700/30"
                          } disabled:opacity-50`}
                          title="Click to toggle Paid / Unpaid"
                        >
                          {togglingId === tx.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isPaid ? "bg-oasis-400" : "bg-terracotta-500"
                              }`}
                            />
                          )}
                          <span>{isPaid ? "Paid" : "Unpaid"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Payment Modal */}
      {isLogOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-warmstone-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-sand-100">Log Payment</h3>
                  <p className="text-xs text-warmstone-400">Cash / Zelle / Venmo manual entry → live sheet</p>
                </div>
              </div>
              <button onClick={() => setIsLogOpen(false)} className="text-warmstone-400 hover:text-sand-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogPayment} className="space-y-3 text-xs">
              {tenants.length > 0 && (
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">
                    Prefill from resident
                  </label>
                  <select
                    onChange={(e) => fillFromTenant(e.target.value)}
                    defaultValue=""
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  >
                    <option value="">Select resident…</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.propertyName} / {t.roomNumber}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Resident Name *</label>
                  <input
                    required
                    value={residentName}
                    onChange={(e) => setResidentName(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Property</label>
                  <select
                    value={property}
                    onChange={(e) => setProperty(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  >
                    <option>VICTORY Valley Lodge</option>
                    <option value="WEST's Bohemian USC Mansion">WEST's Bohemian USC Mansion</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Room</label>
                  <select
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  >
                    {["Room 1", "Room 2", "Room 3", "Room 4", "Room 5", "Room 6"].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Amount *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  >
                    <option>Cash</option>
                    <option>Zelle</option>
                    <option>Venmo</option>
                    <option>Apple Pay</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  >
                    <option>Paid</option>
                    <option>Unpaid</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold uppercase text-warmstone-400 mb-1">Transfer Details</label>
                  <input
                    value={transferDetails}
                    onChange={(e) => setTransferDetails(e.target.value)}
                    placeholder="Confirmation #, memo, sender handle…"
                    className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-warmstone-800">
                <button
                  type="button"
                  onClick={() => setIsLogOpen(false)}
                  className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-amber-700 to-amber-800 text-sand-50 font-bold rounded-xl border border-amber-600/50 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving…" : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
