"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/Header";
import { PropertiesView } from "@/components/PropertiesView";
import { PipelineView } from "@/components/PipelineView";
import { LedgerView } from "@/components/LedgerView";
import { MaintenanceView } from "@/components/MaintenanceView";
import { MgmtRemindersView } from "@/components/MgmtRemindersView";
import { PropertyDrawer } from "@/components/PropertyDrawer";
import { CsvImportModal } from "@/components/CsvImportModal";
import { AddTenantModal } from "@/components/AddTenantModal";
import { PinLoginModal } from "@/components/PinLoginModal";
import { Loader2, CloudOff } from "lucide-react";
import { toast } from "sonner";
import { fetchDashboard } from "@/lib/sheetsApi";
import {
  buildPropertiesFromTenants,
  deriveAlertsFromLive,
  normalizeMaintenance,
  normalizeReminder,
  normalizeTenant,
} from "@/lib/sheetTransforms";
import {
  AUTH_STORAGE,
  AppRole,
  AuthSession,
  ManagerProfile,
  loadManagerSession,
  persistManagerSession,
  persistStaffSession,
} from "@/lib/auth";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<
    "PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE" | "REMINDERS"
  >("PROPERTIES");
  const [activeRole, setActiveRole] = useState<AppRole>("MANAGER");
  const [activeManager, setActiveManager] = useState<ManagerProfile | null>(null);
  const [elevatePromptOpen, setElevatePromptOpen] = useState(false);

  // Live sheet data
  const [properties, setProperties] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [backendPending, setBackendPending] = useState(false);
  const [missingModules, setMissingModules] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals / Drawers
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState<boolean>(false);
  const [isAddTenantOpen, setIsAddTenantOpen] = useState<boolean>(false);

  useEffect(() => {
    const savedAuth =
      typeof window !== "undefined" ? sessionStorage.getItem(AUTH_STORAGE.auth) : null;
    const savedRole =
      typeof window !== "undefined"
        ? (sessionStorage.getItem(AUTH_STORAGE.role) as AppRole | null)
        : null;
    if (savedAuth === "true") {
      setIsAuthenticated(true);
      if (savedRole === "OWNER" || savedRole === "MANAGER") setActiveRole(savedRole);
      if (savedRole === "MANAGER") {
        setActiveManager(loadManagerSession());
      }
    }
    // Clear any leftover arcade session flag
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(AUTH_STORAGE.arcade);
    }
    setAuthChecked(true);
  }, []);

  const persistRole = (role: AppRole) => {
    setActiveRole(role);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(AUTH_STORAGE.role, role);
    }
  };

  const handleLogin = (session: AuthSession) => {
    setIsAuthenticated(true);
    persistRole(session.role);
    setElevatePromptOpen(false);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(AUTH_STORAGE.auth, "true");
    }
    persistStaffSession(session.staff);
    if (session.role === "MANAGER" && session.manager) {
      setActiveManager(session.manager);
      persistManagerSession(session.manager);
    } else {
      setActiveManager(null);
      persistManagerSession(null);
    }
    if (session.role === "MANAGER" && (currentTab === "LEDGER" || currentTab === "REMINDERS")) {
      setCurrentTab("PROPERTIES");
    }
    if (session.role === "OWNER" && currentTab === "PIPELINE") {
      setCurrentTab("PROPERTIES");
    }
  };

  const handleLock = () => {
    setIsAuthenticated(false);
    setElevatePromptOpen(false);
    setSelectedProperty(null);
    setActiveManager(null);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(AUTH_STORAGE.auth);
      persistManagerSession(null);
      persistStaffSession(null);
    }
  };

  const handleRoleChange = (role: AppRole) => {
    if (role === activeRole) return;

    if (role === "OWNER" && activeRole === "MANAGER") {
      setElevatePromptOpen(true);
      return;
    }

    if (role === "MANAGER" && activeRole === "OWNER") {
      const saved = loadManagerSession();
      if (!saved) {
        setIsAuthenticated(false);
        sessionStorage.removeItem(AUTH_STORAGE.auth);
        toast.info("Enter your Manager PIN so tours & XP are attributed correctly.");
        return;
      }
      setActiveManager(saved);
    }

    persistRole(role);
    if (role === "MANAGER" && (currentTab === "LEDGER" || currentTab === "REMINDERS")) {
      setCurrentTab("PROPERTIES");
    }
    if (role === "OWNER" && currentTab === "PIPELINE") {
      setCurrentTab("PROPERTIES");
      setActiveManager(null);
    }
  };

  const fetchAllData = useCallback(async () => {
    try {
      const roleParam = activeRole === "OWNER" ? "owner" : "manager";
      const data = await fetchDashboard(roleParam);

      // Payments are intentionally disabled — ignore payments missing from backend
      const missing = (data.missingModules || []).filter((m) => m !== "payments");
      setBackendPending(missing.length > 0);
      setMissingModules(missing);

      const uiTenants = data.tenants.map(normalizeTenant);
      const uiTickets = data.maintenance.map(normalizeMaintenance);
      const uiReminders = data.reminders.map(normalizeReminder);
      const uiProperties = buildPropertiesFromTenants(data.tenants, data.maintenance).map(
        (prop) => ({
          ...prop,
          paymentTransactions: [],
          stats: {
            ...prop.stats,
            totalCollectedRent: 0,
          },
        })
      );

      setTenants(uiTenants);
      setTickets(uiTickets);
      setReminders(uiReminders);
      setProperties(uiProperties);
      setAlerts(deriveAlertsFromLive(uiTickets, []));

      setSelectedProperty((prev: any | null) => {
        if (!prev) return prev;
        return uiProperties.find((p) => p.id === prev.id) || prev;
      });
    } catch (e) {
      console.error("Error loading live dashboard data:", e);
      toast.error("Failed to sync live lodge data from Google Sheets.");
      setProperties(buildPropertiesFromTenants([], []));
      setTenants([]);
      setTickets([]);
      setReminders([]);
      setBackendPending(true);
      setMissingModules(["tenants", "maintenance", "reminders"]);
    } finally {
      setIsLoading(false);
    }
  }, [activeRole]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    }
  }, [isAuthenticated, activeRole, fetchAllData]);

  if (!authChecked) {
    return <div className="min-h-screen bg-warmstone-950" />;
  }

  if (!isAuthenticated) {
    return <PinLoginModal onLogin={handleLogin} mode="login" />;
  }

  return (
    <div className="min-h-screen bg-[var(--bo-bg)] text-[var(--bo-text)] flex flex-col selection:bg-amber-800/40 selection:text-sand-100">
      {elevatePromptOpen && (
        <PinLoginModal
          mode="elevate"
          onLogin={handleLogin}
          onCancelElevate={() => setElevatePromptOpen(false)}
        />
      )}

      <Header
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        activeRole={activeRole}
        activeManager={activeManager}
        onRoleChange={handleRoleChange}
        urgentAlertsCount={alerts.length}
        onLock={handleLock}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-4 overflow-x-hidden">
        {backendPending && (
          <div className="flex items-start gap-3 px-4 py-3 rounded-2xl border border-amber-700/40 bg-amber-950/40 text-amber-200 text-xs">
            <CloudOff className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
            <div>
              <strong className="font-semibold">Sync pending backend update.</strong>{" "}
              Live sheet currently returns leads only
              {missingModules.length > 0 ? ` — waiting on: ${missingModules.join(", ")}` : ""}.
              Those modules will populate automatically once the Apps Script response includes them.
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-warmstone-400">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-sm font-serif">Loading Bohemian Oasis Lodge Command...</p>
          </div>
        ) : currentTab === "PROPERTIES" ? (
          <PropertiesView
            properties={properties}
            alerts={alerts}
            activeRole={activeRole}
            onSelectProperty={(prop) => setSelectedProperty(prop)}
            onOpenAssignPayment={() => {
              toast.info("Payments & Ledger — Coming Soon");
              setCurrentTab("LEDGER");
            }}
            onOpenMaintenanceModal={() => setCurrentTab("MAINTENANCE")}
            onOpenCsvImport={() => setIsCsvImportOpen(true)}
            onOpenAddTenant={() => setIsAddTenantOpen(true)}
            onRefresh={fetchAllData}
          />
        ) : currentTab === "PIPELINE" && activeRole === "MANAGER" ? (
          <PipelineView activeManager={activeManager} />
        ) : currentTab === "REMINDERS" && activeRole === "OWNER" ? (
          <MgmtRemindersView reminders={reminders} onRefresh={fetchAllData} />
        ) : currentTab === "LEDGER" && activeRole === "OWNER" ? (
          <LedgerView />
        ) : (
          <MaintenanceView
            tickets={tickets}
            properties={properties}
            activeRole={activeRole}
            requestedBy={activeRole === "OWNER" ? "Geo (Owner)" : activeManager?.name}
            onRefresh={fetchAllData}
          />
        )}
      </main>

      <PropertyDrawer
        isOpen={!!selectedProperty}
        onClose={() => setSelectedProperty(null)}
        property={selectedProperty}
        activeRole={activeRole}
        payments={[]}
        onRefresh={fetchAllData}
        onOpenMaintenanceModal={() => {
          setSelectedProperty(null);
          setCurrentTab("MAINTENANCE");
        }}
        onOpenAddTenant={() => setIsAddTenantOpen(true)}
      />

      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        onSuccess={fetchAllData}
      />

      <AddTenantModal
        isOpen={isAddTenantOpen}
        onClose={() => setIsAddTenantOpen(false)}
        onSuccess={fetchAllData}
        defaultProperty={selectedProperty?.name}
      />
    </div>
  );
}
