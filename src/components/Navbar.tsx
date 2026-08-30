"use client";

import React from "react";
import {
  Building2,
  ShieldAlert,
  UserCheck,
  Zap,
  PlusCircle,
  Radio,
  SlidersHorizontal,
  Home,
  Layers,
  Sparkles,
  PhoneCall,
} from "lucide-react";

interface NavbarProps {
  currentProperty: string; // 'all' | 'house-1' | 'house-2'
  onPropertyChange: (property: string) => void;
  activeRole: "OWNER" | "MANAGER";
  onRoleChange: (role: "OWNER" | "MANAGER") => void;
  onOpenPaymentModal: () => void;
  onOpenWebhookModal: () => void;
  onOpenMaintenanceModal: () => void;
  onOpenScreenModal: () => void;
  stats?: any;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentProperty,
  onPropertyChange,
  activeRole,
  onRoleChange,
  onOpenPaymentModal,
  onOpenWebhookModal,
  onOpenMaintenanceModal,
  onOpenScreenModal,
  stats,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      {/* Top Banner / Ticker */}
      <div className="hidden md:flex items-center justify-between px-6 py-1.5 bg-gradient-to-r from-blue-950/40 via-slate-900/60 to-indigo-950/40 border-b border-slate-800/50 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Inbound Webhook: Active
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-slate-300">
            <PhoneCall className="w-3 h-3 text-sky-400" />
            Auto-Responder Hotline: <strong className="text-white">(440) 714-4678 (Lee)</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">
            Model: <span className="text-indigo-300">All-Inclusive Month-to-Month Utilities</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          {stats?.overview && (
            <>
              <span className="text-slate-300">
                Occupancy:{" "}
                <strong className="text-emerald-400">
                  {stats.overview.occupiedRooms}/{stats.overview.totalRooms} ({stats.overview.occupancyRate}%)
                </strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-300">
                Collected:{" "}
                <strong className="text-emerald-400">
                  ${stats.overview.totalCashCollected.toLocaleString()}
                </strong>{" "}
                / ${stats.overview.targetMonthlyRevenue.toLocaleString()}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                  Co-Living Command
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full">
                  42 Rooms
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">Multi-Property Portfolio Ops</p>
            </div>
          </div>

          {/* Property Selector Switcher */}
          <div className="flex items-center p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
            <button
              onClick={() => onPropertyChange("all")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentProperty === "all"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All (42)</span>
            </button>
            <button
              onClick={() => onPropertyChange("house-1")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentProperty === "house-1"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>House 1 (22)</span>
            </button>
            <button
              onClick={() => onPropertyChange("house-2")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentProperty === "house-2"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>House 2 (20)</span>
            </button>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5">
            {/* Role Switcher */}
            <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
              <button
                onClick={() => onRoleChange("OWNER")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeRole === "OWNER"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Financials, Delinquency Badges, 1-Tap Payments, Vacancy Loss"
              >
                <span>👑</span>
                <span className="hidden md:inline font-semibold">Owner View</span>
              </button>
              <button
                onClick={() => onRoleChange("MANAGER")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeRole === "MANAGER"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Lead Dossiers, OSINT Public Screening, Tours, Maintenance P1-P3"
              >
                <span>🛠️</span>
                <span className="hidden md:inline font-semibold">Manager (Lee)</span>
              </button>
            </div>

            {/* Quick Action Buttons */}
            <div className="hidden lg:flex items-center gap-2">
              <button
                onClick={onOpenPaymentModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>1-Tap Pay</span>
              </button>

              <button
                onClick={onOpenWebhookModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-indigo-100 border border-indigo-500/30 text-xs font-medium transition-all"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Sim Webhook</span>
              </button>

              <button
                onClick={onOpenMaintenanceModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Work Order</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
