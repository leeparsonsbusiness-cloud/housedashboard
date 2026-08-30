"use client";

import React from "react";
import {
  Building2,
  Kanban,
  ReceiptText,
  Wrench,
  ShieldCheck,
  PhoneCall,
  Bell,
  Sparkles,
  FileSpreadsheet,
  LogOut,
  Lock,
} from "lucide-react";

interface HeaderProps {
  currentTab: "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE";
  onTabChange: (tab: "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE") => void;
  activeRole: "OWNER" | "MANAGER";
  onRoleChange: (role: "OWNER" | "MANAGER") => void;
  urgentAlertsCount: number;
  onOpenCsvImport: () => void;
  onLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onTabChange,
  activeRole,
  onRoleChange,
  urgentAlertsCount,
  onOpenCsvImport,
  onLock,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      {/* Top Hotline Strip */}
      <div className="hidden md:flex items-center justify-between px-6 py-1 bg-slate-900/80 border-b border-slate-800/60 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Inbound Payment & Lead Webhooks Active
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-slate-300">
            Manager Hotline: <strong className="text-white">(440) 714-4678 (Lee)</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">
            Internal Operations & Automated Ledger
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenCsvImport}
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 text-[11px] font-semibold transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Bulk CSV Importer</span>
          </button>
          <span className="text-slate-600">|</span>
          <span className="text-amber-400/90 font-medium flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Zero Tenant Gateway / No Checkout
          </span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <div
            onClick={() => onTabChange("PROPERTIES")}
            className="flex items-center gap-3 cursor-pointer select-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-900/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white">
                Co-Living Command
              </span>
              <p className="text-[10px] text-slate-400 -mt-0.5">Internal Operations</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
            <button
              onClick={() => onTabChange("PROPERTIES")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentTab === "PROPERTIES"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Properties</span>
              {urgentAlertsCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-rose-500 text-white rounded-full ml-0.5">
                  {urgentAlertsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onTabChange("PIPELINE")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentTab === "PIPELINE"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Leads Pipeline</span>
            </button>

            <button
              onClick={() => onTabChange("LEDGER")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentTab === "LEDGER"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>Payment Ledger</span>
            </button>

            <button
              onClick={() => onTabChange("MAINTENANCE")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentTab === "MAINTENANCE"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Maintenance</span>
            </button>
          </nav>

          {/* Role Switcher & Lock Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCsvImport}
              className="md:hidden p-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
              title="Import CSV"
            >
              <FileSpreadsheet className="w-4 h-4" />
            </button>

            <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
              <button
                onClick={() => onRoleChange("OWNER")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeRole === "OWNER"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>👑</span>
                <span className="hidden sm:inline">Owner View</span>
              </button>

              <button
                onClick={() => onRoleChange("MANAGER")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeRole === "MANAGER"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>🛠️</span>
                <span className="hidden sm:inline">Manager (Lee)</span>
              </button>
            </div>

            <button
              onClick={onLock}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl transition-all"
              title="Lock / Switch User"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
