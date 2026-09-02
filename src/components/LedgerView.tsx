"use client";

import React, { useState } from "react";
import {
  ReceiptText,
  Search,
  CheckCircle2,
  AlertCircle,
  Building,
  User,
  DollarSign,
  Calendar,
  Filter,
  Lock,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface LedgerViewProps {
  transactions: any[];
  tenants: any[];
  onOpenAssignPayment: (transaction: any) => void;
  onRefresh: () => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  transactions,
  tenants,
  onOpenAssignPayment,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedHouse, setSelectedHouse] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.rawSenderName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.tenant?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.rawEmailSnippet?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesHouse =
      selectedHouse === "ALL" ||
      t.property?.name?.toLowerCase().includes(selectedHouse.toLowerCase()) ||
      (selectedHouse === "VICTORY" && t.property?.name?.toLowerCase().includes("victory")) ||
      (selectedHouse === "WEST" && (t.property?.name?.toLowerCase().includes("west") || t.property?.name?.toLowerCase().includes("adams")));

    const isPaid = t.status === "PAID" || t.status === "MATCHED";
    const matchesStatus =
      selectedStatus === "ALL" ||
      (selectedStatus === "PAID" && isPaid) ||
      (selectedStatus === "NOT_PAID" && !isPaid);

    return matchesSearch && matchesHouse && matchesStatus;
  });

  const totalCollected = transactions
    .filter((t) => t.status === "PAID" || t.status === "MATCHED")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalUnpaid = transactions
    .filter((t) => t.status === "NOT_PAID")
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Ledger Header */}
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-500 font-serif font-bold text-xs uppercase tracking-widest">
            <Lock className="w-3.5 h-3.5" />
            <span>Owner Financial Ledger</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Monthly Rent Collections & Payment Status
          </h1>
          <p className="text-xs text-warmstone-400">
            Internal financial review of verified inbound bank transfers and unpaid resident balances.
          </p>
        </div>

        {/* Stats Summary Pills */}
        <div className="flex items-center gap-3 font-sans">
          <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center min-w-[110px]">
            <div className="text-[10px] uppercase font-bold text-oasis-400">Collected</div>
            <div className="text-base font-serif font-extrabold text-sand-50 mt-0.5">
              {formatCurrency(totalCollected)}
            </div>
          </div>

          <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center min-w-[110px]">
            <div className="text-[10px] uppercase font-bold text-terracotta-400">Unpaid</div>
            <div className="text-base font-serif font-extrabold text-sand-50 mt-0.5">
              {formatCurrency(totalUnpaid)}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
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
          {/* House Filter */}
          <div className="flex items-center gap-1.5 bg-warmstone-950 border border-warmstone-700 px-3 py-1.5 rounded-xl">
            <span className="text-warmstone-500 text-[11px] font-semibold">House:</span>
            <select
              value={selectedHouse}
              onChange={(e) => setSelectedHouse(e.target.value)}
              className="bg-transparent text-sand-100 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-warmstone-900">All Lodges</option>
              <option value="VICTORY" className="bg-warmstone-900">VICTORY Valley Lodge</option>
              <option value="WEST" className="bg-warmstone-900">WEST's Bohemian USC Mansion</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-warmstone-950 border border-warmstone-700 px-3 py-1.5 rounded-xl">
            <span className="text-warmstone-500 text-[11px] font-semibold">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-sand-100 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-warmstone-900">All Statuses</option>
              <option value="PAID" className="bg-warmstone-900">Paid 🟢</option>
              <option value="NOT_PAID" className="bg-warmstone-900">Not Paid 🔴</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-warmstone-950/80 border-b border-warmstone-800 text-warmstone-400 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Resident & Room</th>
                <th className="py-3.5 px-4">Lodge Property</th>
                <th className="py-3.5 px-4">Transfer Details</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-5 text-right">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warmstone-800/80">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-warmstone-500 italic">
                    No transactions found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isPaid = tx.status === "PAID" || tx.status === "MATCHED";

                  return (
                    <tr key={tx.id} className="hover:bg-warmstone-850/50 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-serif font-bold text-sand-100 text-sm">
                          {tx.tenant?.name || tx.rawSenderName}
                        </div>
                        <div className="text-[11px] text-warmstone-400">
                          {tx.tenant?.room?.roomNumber || "Suite"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-warmstone-300 font-serif">
                        {tx.property?.name || "Bohemian Lodge"}
                      </td>

                      <td className="py-3.5 px-4 text-warmstone-400 max-w-xs truncate">
                        {tx.rawEmailSnippet || "Bank transfer notification verified"}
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
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                            isPaid
                              ? "bg-oasis-950/60 text-oasis-300 border border-oasis-600/40"
                              : "bg-terracotta-950/40 text-terracotta-400 border border-terracotta-600/40"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPaid ? "bg-oasis-400" : "bg-terracotta-500"
                            }`}
                          />
                          <span>{isPaid ? "Paid" : "Not Paid"}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
