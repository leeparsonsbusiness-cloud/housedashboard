"use client";

import React from "react";
import {
  Home,
  Kanban,
  ReceiptText,
  Wrench,
  BellRing,
  Lock,
  CalendarCheck2,
} from "lucide-react";

interface HeaderProps {
  currentTab: "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE" | "REMINDERS";
  onTabChange: (tab: "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE" | "REMINDERS") => void;
  activeRole: "OWNER" | "MANAGER";
  onRoleChange: (role: "OWNER" | "MANAGER") => void;
  urgentAlertsCount: number;
  onLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onTabChange,
  activeRole,
  onRoleChange,
  urgentAlertsCount,
  onLock,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-warmstone-800 bg-warmstone-950/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Brand */}
          <div
            onClick={() => onTabChange("PROPERTIES")}
            className="flex items-center gap-3 cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-700 to-amber-900 flex items-center justify-center text-sand-100 shadow-md shadow-amber-950/40 border border-amber-600/30 shrink-0">
              <Home className="w-5 h-5 text-sand-200" />
            </div>
            <div>
              <span className="font-serif font-bold text-base tracking-wide text-sand-100">
                BOHEMIAN OASIS
              </span>
              <p className="text-[10px] uppercase font-sans tracking-widest text-amber-500/90 -mt-0.5 font-semibold">
                Lodge Management
              </p>
            </div>
          </div>

          {/* Navigation Links (Role-aware) */}
          <nav className="flex items-center p-1 bg-warmstone-900 border border-warmstone-800 rounded-2xl">
            <button
              onClick={() => onTabChange("PROPERTIES")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                currentTab === "PROPERTIES"
                  ? "bg-amber-800/80 text-sand-50 shadow-sm border border-amber-600/40"
                  : "text-warmstone-400 hover:text-sand-200"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Properties</span>
              {urgentAlertsCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-terracotta-600 text-white rounded-full ml-0.5">
                  {urgentAlertsCount}
                </span>
              )}
            </button>

            {/* Manager Leads Pipeline */}
            {activeRole === "MANAGER" && (
              <button
                onClick={() => onTabChange("PIPELINE")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  currentTab === "PIPELINE"
                    ? "bg-amber-800/80 text-sand-50 shadow-sm border border-amber-600/40"
                    : "text-warmstone-400 hover:text-sand-200"
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Leads Pipeline</span>
              </button>
            )}

            {/* Owner Only: MGMT Reminders */}
            {activeRole === "OWNER" && (
              <button
                onClick={() => onTabChange("REMINDERS")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  currentTab === "REMINDERS"
                    ? "bg-amber-800/80 text-sand-50 shadow-sm border border-amber-600/40"
                    : "text-warmstone-400 hover:text-sand-200"
                }`}
              >
                <CalendarCheck2 className="w-3.5 h-3.5" />
                <span>MGMT Reminders</span>
              </button>
            )}

            {/* Owner Only: Payment Ledger */}
            {activeRole === "OWNER" && (
              <button
                onClick={() => onTabChange("LEDGER")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  currentTab === "LEDGER"
                    ? "bg-amber-800/80 text-sand-50 shadow-sm border border-amber-600/40"
                    : "text-warmstone-400 hover:text-sand-200"
                }`}
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>Payment Ledger</span>
              </button>
            )}

            <button
              onClick={() => onTabChange("MAINTENANCE")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                currentTab === "MAINTENANCE"
                  ? "bg-amber-800/80 text-sand-50 shadow-sm border border-amber-600/40"
                  : "text-warmstone-400 hover:text-sand-200"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Maintenance</span>
            </button>
          </nav>

          {/* Role Switcher & Lock Button */}
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 bg-warmstone-900 border border-warmstone-800 rounded-2xl">
              <button
                onClick={() => {
                  onRoleChange("OWNER");
                  if (currentTab === "PIPELINE") onTabChange("PROPERTIES");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeRole === "OWNER"
                    ? "bg-amber-950/60 text-amber-300 border border-amber-600/50 shadow-sm"
                    : "text-warmstone-400 hover:text-sand-200"
                }`}
              >
                <span>👑</span>
                <span className="hidden sm:inline">Owner View</span>
              </button>

              <button
                onClick={() => {
                  onRoleChange("MANAGER");
                  if (currentTab === "LEDGER" || currentTab === "REMINDERS") onTabChange("PROPERTIES");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeRole === "MANAGER"
                    ? "bg-oasis-950/60 text-oasis-300 border border-oasis-600/50 shadow-sm"
                    : "text-warmstone-400 hover:text-sand-200"
                }`}
              >
                <span>🛠️</span>
                <span className="hidden sm:inline">Manager (Lee)</span>
              </button>
            </div>

            <button
              onClick={onLock}
              className="p-2 bg-warmstone-900 hover:bg-warmstone-800 border border-warmstone-800 text-warmstone-400 hover:text-sand-200 rounded-2xl transition-all"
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
