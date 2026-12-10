"use client";

import React, { useState } from "react";
import {
  Home,
  Kanban,
  ReceiptText,
  Wrench,
  Lock,
  CalendarCheck2,
  Globe,
  Menu,
  X,
} from "lucide-react";
import { PUBLIC_WEBSITE_URL } from "@/lib/site";

type Tab = "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE" | "REMINDERS";

interface HeaderProps {
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
  activeRole: "OWNER" | "MANAGER";
  activeManager?: { name: string; color: string; colorLabel?: string } | null;
  onRoleChange: (role: "OWNER" | "MANAGER") => void;
  urgentAlertsCount: number;
  onLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onTabChange,
  activeRole,
  activeManager = null,
  onRoleChange,
  urgentAlertsCount,
  onLock,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (tab: Tab) => {
    onTabChange(tab);
    setMobileOpen(false);
  };

  const navBtn = (
    tab: Tab,
    label: string,
    icon: React.ReactNode,
    show = true,
    fullWidth = false
  ) => {
    if (!show) return null;
    return (
      <button
        key={tab}
        onClick={() => go(tab)}
        className={`flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
          fullWidth ? "w-full justify-start" : ""
        } ${
          currentTab === tab
            ? "bg-[var(--bo-nav-active)] text-[var(--bo-text)] shadow-sm border border-[var(--bo-accent-border)]"
            : "text-[var(--bo-muted)] hover:text-[var(--bo-text)]"
        }`}
      >
        {icon}
        <span>{label}</span>
        {tab === "PROPERTIES" && urgentAlertsCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-terracotta-600 text-white rounded-full">
            {urgentAlertsCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--bo-border)] bg-[var(--bo-header-bg)] backdrop-blur-md safe-area-top">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 min-w-0">
          <div
            onClick={() => go("PROPERTIES")}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none min-w-0 shrink"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-[var(--bo-accent-from)] to-[var(--bo-accent-to)] flex items-center justify-center text-[var(--bo-text)] shadow-md border border-[var(--bo-accent-border)] shrink-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.png" alt="" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="font-[family-name:var(--bo-display-font)] font-bold text-sm sm:text-base tracking-wide text-[var(--bo-text)] block truncate">
                BOHEMIAN OASIS
              </span>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[var(--bo-accent)] -mt-0.5 font-semibold truncate">
                Lodge Management
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center p-1 bg-[var(--bo-nav-bg)] border border-[var(--bo-border)] rounded-2xl max-w-[52%] overflow-x-auto touch-scroll">
            {navBtn("PROPERTIES", "Properties", <Home className="w-3.5 h-3.5" />)}
            {navBtn(
              "PIPELINE",
              "Leads Pipeline",
              <Kanban className="w-3.5 h-3.5" />,
              activeRole === "MANAGER"
            )}
            {navBtn(
              "REMINDERS",
              "MGMT Reminders",
              <CalendarCheck2 className="w-3.5 h-3.5" />,
              activeRole === "OWNER"
            )}
            {navBtn(
              "LEDGER",
              "Payment Ledger",
              <ReceiptText className="w-3.5 h-3.5" />,
              activeRole === "OWNER"
            )}
            {navBtn("MAINTENANCE", "Maintenance", <Wrench className="w-3.5 h-3.5" />)}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center p-0.5 sm:p-1 bg-[var(--bo-nav-bg)] border border-[var(--bo-border)] rounded-2xl">
              <button
                onClick={() => onRoleChange("OWNER")}
                className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                  activeRole === "OWNER"
                    ? "bg-amber-950/60 text-amber-300 border border-amber-600/50 shadow-sm"
                    : "text-[var(--bo-muted)] hover:text-[var(--bo-text)]"
                }`}
                title="Geo's View"
              >
                <span>👑</span>
                <span className="hidden md:inline">Geo&apos;s View</span>
              </button>

              <button
                onClick={() => {
                  onRoleChange("MANAGER");
                }}
                className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                  activeRole === "MANAGER"
                    ? "bg-oasis-950/60 text-oasis-300 border border-oasis-600/50 shadow-sm"
                    : "text-[var(--bo-muted)] hover:text-[var(--bo-text)]"
                }`}
                title={activeManager?.name ? `Manager · ${activeManager.name}` : "Manager"}
              >
                {activeRole === "MANAGER" && activeManager?.color ? (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: activeManager.color }}
                  />
                ) : (
                  <span>🛠️</span>
                )}
                <span className="hidden md:inline">
                  {activeRole === "MANAGER" && activeManager?.name
                    ? activeManager.name
                    : "Manager"}
                </span>
              </button>
            </div>

            <button
              onClick={onLock}
              className="p-2 bg-[var(--bo-nav-bg)] hover:opacity-90 border border-[var(--bo-border)] text-[var(--bo-muted)] hover:text-[var(--bo-text)] rounded-2xl transition-all"
              title="Lock session"
              aria-label="Lock session"
            >
              <Lock className="w-4 h-4" />
            </button>

            <a
              href={PUBLIC_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-[var(--bo-nav-bg)] hover:opacity-90 border border-[var(--bo-border)] text-[var(--bo-muted)] hover:text-[var(--bo-text)] rounded-2xl text-xs font-semibold transition-all"
              title="Public website — Bohemian Oasis Lodge"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--bo-accent)]" />
              <span className="hidden md:inline">Website</span>
            </a>

            <button
              type="button"
              className="lg:hidden p-2 bg-[var(--bo-nav-bg)] border border-[var(--bo-border)] text-[var(--bo-muted)] hover:text-[var(--bo-text)] rounded-2xl"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="hidden sm:block lg:hidden pb-2.5 -mx-1">
          <nav className="flex items-center gap-1 p-1 bg-[var(--bo-nav-bg)] border border-[var(--bo-border)] rounded-2xl overflow-x-auto touch-scroll">
            {navBtn("PROPERTIES", "Properties", <Home className="w-3.5 h-3.5" />)}
            {navBtn(
              "PIPELINE",
              "Leads",
              <Kanban className="w-3.5 h-3.5" />,
              activeRole === "MANAGER"
            )}
            {navBtn(
              "REMINDERS",
              "Reminders",
              <CalendarCheck2 className="w-3.5 h-3.5" />,
              activeRole === "OWNER"
            )}
            {navBtn(
              "LEDGER",
              "Ledger",
              <ReceiptText className="w-3.5 h-3.5" />,
              activeRole === "OWNER"
            )}
            {navBtn("MAINTENANCE", "Maintenance", <Wrench className="w-3.5 h-3.5" />)}
          </nav>
        </div>
      </div>

      {mobileOpen && (
        <div className="sm:hidden border-t border-[var(--bo-border)] bg-[var(--bo-header-bg)] px-3 py-3 space-y-1 animate-in fade-in">
          {navBtn("PROPERTIES", "Properties", <Home className="w-4 h-4" />, true, true)}
          {navBtn(
            "PIPELINE",
            "Leads Pipeline",
            <Kanban className="w-4 h-4" />,
            activeRole === "MANAGER",
            true
          )}
          {navBtn(
            "REMINDERS",
            "MGMT Reminders",
            <CalendarCheck2 className="w-4 h-4" />,
            activeRole === "OWNER",
            true
          )}
          {navBtn(
            "LEDGER",
            "Payment Ledger",
            <ReceiptText className="w-4 h-4" />,
            activeRole === "OWNER",
            true
          )}
          {navBtn("MAINTENANCE", "Maintenance", <Wrench className="w-4 h-4" />, true, true)}
          <a
            href={PUBLIC_WEBSITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--bo-muted)] w-full"
          >
            <Globe className="w-4 h-4 text-[var(--bo-accent)]" />
            Public Website
          </a>
        </div>
      )}
    </header>
  );
};
