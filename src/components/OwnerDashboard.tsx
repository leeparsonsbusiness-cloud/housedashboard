"use client";

import React, { useState } from "react";
import {
  DollarSign,
  TrendingUp,
  AlertCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap,
  CreditCard,
  Building,
  ArrowUpRight,
  Download,
  Calendar,
  Search,
  Filter,
  Receipt,
  Smartphone,
  Banknote,
  Send,
  Sparkles,
} from "lucide-react";
import { formatCurrency, formatDate, getReliabilityBadgeMeta } from "@/lib/utils";
import { toast } from "sonner";

interface OwnerDashboardProps {
  stats: any;
  tenants: any[];
  payments: any[];
  currentProperty: string;
  onOpenPaymentModal: (tenantId?: string) => void;
  onRefreshData: () => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  stats,
  tenants,
  payments,
  currentProperty,
  onOpenPaymentModal,
  onRefreshData,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBadgeFilter, setSelectedBadgeFilter] = useState<string>("ALL");
  const [reminderModalTenant, setReminderModalTenant] = useState<any | null>(null);

  const overview = stats?.overview || {
    targetMonthlyRevenue: 43450,
    totalCashCollected: 38200,
    collectionPercentage: 87.9,
    vacancyLoss: 2840,
    outstandingBalance: 2410,
    totalRooms: 42,
    occupiedRooms: 38,
    occupancyRate: 90.5,
  };

  const paymentMethods = stats?.paymentMethodStats || {};

  // Filter tenants
  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.room?.roomNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.phone.includes(searchTerm);

    const matchesBadge =
      selectedBadgeFilter === "ALL" || t.reliabilityBadge === selectedBadgeFilter;

    return matchesSearch && matchesBadge;
  });

  const exportPaymentsCsv = () => {
    if (!payments || payments.length === 0) {
      toast.error("No payments to export.");
      return;
    }
    const headers = ["ID", "Tenant", "Room", "Property", "Amount", "Method", "Date", "Period", "RefCode", "Status"];
    const rows = payments.map((p) => [
      p.id,
      `"${p.tenant?.name || ""}"`,
      p.room?.roomNumber || "",
      `"${p.property?.name || ""}"`,
      p.amount,
      p.paymentMethod,
      new Date(p.date).toISOString().split("T")[0],
      p.periodMonth,
      p.referenceCode || "",
      p.status,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `co-living-payments-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Payments exported as CSV successfully.");
  };

  const sendReminderNotice = (tenant: any) => {
    const sms = `Hi ${tenant.name}, friendly reminder from Oak/Highland Management: Your monthly all-inclusive rent of $${tenant.monthlyRent} for Room ${tenant.room?.roomNumber || ""} is currently pending. Please send via Zelle/Venmo/Apple Pay or contact Lee at (440) 714-4678. Thank you!`;
    navigator.clipboard.writeText(sms);
    toast.success(`Copied reminder text for ${tenant.name} to clipboard!`);
    setReminderModalTenant(null);
  };

  return (
    <div className="space-y-8">
      {/* Top Header Banner for Owner */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900/90 to-blue-950/40 border border-amber-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <span>👑</span> Owner Executive Dashboard
              </span>
              <span className="text-slate-400 text-xs">
                Active Period: <strong className="text-slate-200">August 2026</strong>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {currentProperty === "all"
                ? "Portfolio Cash Flow & Revenue Control"
                : currentProperty === "house-1"
                ? "House 1 (Oak Manor - 22 Rooms) Financials"
                : "House 2 (Highland Haven - 20 Rooms) Financials"}
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Real-time cash collections, vacancy loss mitigation, multi-method payment ledger, and automated tenant reliability tracking.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onOpenPaymentModal()}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-900/30 text-sm transition-all transform active:scale-95"
            >
              <Zap className="w-4 h-4 text-emerald-200" />
              <span>1-Tap Multi-Method Pay</span>
            </button>
            <button
              onClick={exportPaymentsCsv}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-sm font-medium transition-all"
              title="Export Payment Ledger"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Cash Collected vs Target */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Cash Collected
            </span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-white">
              {formatCurrency(overview.totalCashCollected)}
            </div>
            <div className="flex items-center justify-between text-xs mt-1">
              <span className="text-slate-400">
                Target: {formatCurrency(overview.targetMonthlyRevenue)}
              </span>
              <span className="font-bold text-emerald-400">{overview.collectionPercentage}%</span>
            </div>
            {/* Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2 mt-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, overview.collectionPercentage)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Vacancy Loss Calculator */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Vacancy & Turnover Loss
            </span>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-rose-400">
              {formatCurrency(overview.vacancyLoss)}
              <span className="text-xs font-normal text-slate-400 ml-1">/mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>
                {overview.totalRooms - overview.occupiedRooms} Unoccupied Rooms
              </span>
              <span className="text-rose-400 font-semibold">
                {overview.targetMonthlyRevenue > 0
                  ? ((overview.vacancyLoss / overview.targetMonthlyRevenue) * 100).toFixed(1)
                  : 0}
                % Yield Gap
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Based on month-to-month all-inclusive room rates
            </p>
          </div>
        </div>

        {/* Card 3: Outstanding Unpaid Balance */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Outstanding Unpaid Rent
            </span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-amber-400">
              {formatCurrency(overview.outstandingBalance)}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>
                {(stats?.delinquencyCounts?.DELINQUENT || 0) +
                  (stats?.delinquencyCounts?.CHRONIC_LATE || 0)}{" "}
                Overdue Accounts
              </span>
              <span className="text-amber-400 font-semibold">Action Required</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-300/80 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>Auto-reminder queue ready</span>
            </div>
          </div>
        </div>

        {/* Card 4: Occupancy & Room Status */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Portfolio Occupancy
            </span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-white">
              {overview.occupiedRooms}
              <span className="text-lg font-normal text-slate-400"> / {overview.totalRooms}</span>
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>Occupancy Rate</span>
              <span className="text-blue-400 font-bold">{overview.occupancyRate}%</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" /> {overview.occupiedRooms} Active
              <span className="inline-block w-2 h-2 rounded-full bg-rose-500" /> {overview.vacantRooms || 2} Vacant
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500" /> {overview.turnoverRooms || 1} Turnover
            </div>
          </div>
        </div>
      </div>

      {/* Payment Methods Breakdown Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-sky-400" />
          <span>Multi-Method Cash Flow Distribution (Current Month)</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { key: "ZELLE", name: "Zelle", icon: "⚡", color: "from-purple-600/20 to-purple-900/10 border-purple-500/30 text-purple-300" },
            { key: "VENMO", name: "Venmo", icon: "📱", color: "from-sky-600/20 to-sky-900/10 border-sky-500/30 text-sky-300" },
            { key: "APPLE_PAY", name: "Apple Pay", icon: "🍎", color: "from-slate-600/20 to-slate-900/10 border-slate-500/30 text-slate-300" },
            { key: "CASH", name: "Cash / In-Person", icon: "💵", color: "from-emerald-600/20 to-emerald-900/10 border-emerald-500/30 text-emerald-300" },
            { key: "BANK_TRANSFER", name: "ACH / Wire", icon: "🏦", color: "from-blue-600/20 to-blue-900/10 border-blue-500/30 text-blue-300" },
          ].map((m) => {
            const data = paymentMethods[m.key] || { count: 0, total: 0 };
            return (
              <div
                key={m.key}
                className={`p-3 rounded-xl border bg-gradient-to-b ${m.color} transition-all`}
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 font-medium text-slate-200">
                    <span>{m.icon}</span> {m.name}
                  </span>
                  <span className="text-[11px] bg-slate-800/80 px-1.5 py-0.5 rounded text-slate-300">
                    {data.count} txns
                  </span>
                </div>
                <div className="text-lg font-bold text-white mt-1.5">
                  {formatCurrency(data.total)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Delinquency & Reliability Tracker Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>📋</span> Tenant Delinquency & Reliability Tracker
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live payment status, chronic delay records, and 1-tap SMS reminder generator.
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search tenant or room..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 w-48 sm:w-56"
              />
            </div>

            {/* Badge Filters */}
            <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-xs">
              {[
                { id: "ALL", label: "All Tenants" },
                { id: "ON_TIME", label: "🟢 On-Time" },
                { id: "GRACE_PERIOD", label: "🟡 Grace" },
                { id: "CHRONIC_LATE", label: "🟠 Chronic Late" },
                { id: "DELINQUENT", label: "🔴 Delinquent" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setSelectedBadgeFilter(filter.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    selectedBadgeFilter === filter.id
                      ? "bg-slate-800 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Tenant</th>
                <th className="py-3 px-4 font-semibold">Room & Property</th>
                <th className="py-3 px-4 font-semibold">Rent (All-Inclusive)</th>
                <th className="py-3 px-4 font-semibold">Reliability Badge</th>
                <th className="py-3 px-4 font-semibold">August Status</th>
                <th className="py-3 px-4 font-semibold text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No tenants found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => {
                  const badgeMeta = getReliabilityBadgeMeta(t.reliabilityBadge);
                  const augustPayment = t.payments?.find(
                    (p: any) => p.periodMonth === "2026-08" && p.status === "COMPLETED"
                  );
                  const isPaid = !!augustPayment;

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{t.name}</div>
                        <div className="text-slate-400 text-[11px] flex items-center gap-1">
                          <span>{t.phone}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-200">
                          Room {t.room?.roomNumber || "N/A"}
                          <span className="text-slate-400 text-[11px] ml-1">
                            ({t.room?.roomType || "Private Suite"})
                          </span>
                        </div>
                        <div className="text-slate-400 text-[11px]">
                          {t.property?.name || "Oak Manor"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">
                          {formatCurrency(t.monthlyRent)}
                          <span className="text-slate-500 text-[10px] font-normal">/mo</span>
                        </div>
                        <div className="text-[10px] text-slate-400">Due: 1st of month</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${badgeMeta.color}`}
                          title={badgeMeta.description}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badgeMeta.dot}`} />
                          {badgeMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {isPaid ? (
                          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              Paid ({augustPayment.paymentMethod}) on {formatDate(augustPayment.date)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-amber-400 font-medium">
                            <Clock className="w-4 h-4" />
                            <span>Unpaid ($ {t.monthlyRent} overdue)</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onOpenPaymentModal(t.id)}
                            className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold transition-all"
                            title="Record Payment via Zelle/Venmo/Cash/Apple Pay"
                          >
                            + Log Pay
                          </button>
                          {!isPaid && (
                            <button
                              onClick={() => setReminderModalTenant(t)}
                              className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-medium transition-all"
                              title="Send or Copy SMS Reminder"
                            >
                              SMS Notice
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reminder Preview Modal */}
      {reminderModalTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-amber-400" />
                <span>Rent Overdue Notice: {reminderModalTenant.name}</span>
              </h3>
              <button
                onClick={() => setReminderModalTenant(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 font-mono space-y-2 leading-relaxed">
              <p className="text-slate-500">To: {reminderModalTenant.phone}</p>
              <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 text-slate-100">
                Hi {reminderModalTenant.name}, friendly reminder from Oak/Highland Management: Your monthly all-inclusive rent of ${reminderModalTenant.monthlyRent} for Room {reminderModalTenant.room?.roomNumber || ""} is currently pending. Please send via Zelle/Venmo/Apple Pay or contact Lee directly at (440) 714-4678. Thank you!
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setReminderModalTenant(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => sendReminderNotice(reminderModalTenant)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-amber-900/30"
              >
                <span>Copy SMS to Clipboard</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
