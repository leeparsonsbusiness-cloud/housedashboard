"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { PropertiesView } from "@/components/PropertiesView";
import { PipelineView } from "@/components/PipelineView";
import { LedgerView } from "@/components/LedgerView";
import { MaintenanceView } from "@/components/MaintenanceView";
import { MgmtRemindersView } from "@/components/MgmtRemindersView";
import { PropertyDrawer } from "@/components/PropertyDrawer";
import { OsintDossierModal } from "@/components/OsintDossierModal";
import { AssignPaymentModal } from "@/components/AssignPaymentModal";
import { CsvImportModal } from "@/components/CsvImportModal";
import { PinLoginModal } from "@/components/PinLoginModal";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<"PROPERTIES" | "PIPELINE" | "LEDGER" | "MAINTENANCE" | "REMINDERS">("PROPERTIES");
  const [activeRole, setActiveRole] = useState<"OWNER" | "MANAGER">("MANAGER");

  // Data states
  const [properties, setProperties] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals / Drawers
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);
  const [selectedLeadForDossier, setSelectedLeadForDossier] = useState<any | null>(null);
  const [assignAlert, setAssignAlert] = useState<any | null>(null);
  const [assignTransaction, setAssignTransaction] = useState<any | null>(null);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState<boolean>(false);

  // Check auth session on mount
  useEffect(() => {
    const savedAuth = typeof window !== "undefined" ? sessionStorage.getItem("coliving_auth") : null;
    const savedRole = typeof window !== "undefined" ? (sessionStorage.getItem("coliving_role") as any) : null;
    if (savedAuth === "true") {
      setIsAuthenticated(true);
      if (savedRole) setActiveRole(savedRole);
    }
    setAuthChecked(true);
  }, []);

  const handleLogin = (role: "OWNER" | "MANAGER") => {
    setIsAuthenticated(true);
    setActiveRole(role);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("coliving_auth", "true");
      sessionStorage.setItem("coliving_role", role);
    }
  };

  const handleLock = () => {
    setIsAuthenticated(false);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("coliving_auth");
    }
  };

  const fetchAllData = async () => {
    try {
      const [propsRes, alertsRes, leadsRes, ticketsRes, paymentsRes, tenantsRes] =
        await Promise.all([
          fetch("/api/properties").then((r) => r.json()),
          fetch("/api/alerts").then((r) => r.json()),
          fetch("/api/leads").then((r) => r.json()),
          fetch("/api/maintenance").then((r) => r.json()),
          fetch("/api/payments").then((r) => r.json()),
          fetch("/api/tenants").then((r) => r.json()),
        ]);

      if (propsRes.success) {
        setProperties(propsRes.properties);
        if (selectedProperty) {
          const updated = propsRes.properties.find((p: any) => p.id === selectedProperty.id);
          if (updated) setSelectedProperty(updated);
        }
      }
      if (alertsRes.success) setAlerts(alertsRes.alerts);
      if (leadsRes.success) setLeads(leadsRes.leads);
      if (ticketsRes.success) setTickets(ticketsRes.tickets);
      if (paymentsRes.success) setTransactions(paymentsRes.transactions);
      if (tenantsRes.success) setTenants(tenantsRes.tenants);
    } catch (e) {
      console.error("Error loading dashboard data:", e);
      toast.error("Failed to load command center data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    }
  }, [isAuthenticated]);

  const handleOpenAssignPaymentFromAlert = (alert: any) => {
    setAssignAlert(alert);
    setAssignTransaction(null);
  };

  const handleOpenAssignPaymentFromTransaction = (transaction: any) => {
    setAssignTransaction(transaction);
    setAssignAlert(null);
  };

  if (!authChecked) {
    return <div className="min-h-screen bg-warmstone-950" />;
  }

  if (!isAuthenticated) {
    return <PinLoginModal onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-warmstone-950 text-sand-100 flex flex-col selection:bg-amber-800/40 selection:text-sand-100">
      {/* Top Navigation */}
      <Header
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        activeRole={activeRole}
        onRoleChange={(role) => {
          setActiveRole(role);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("coliving_role", role);
          }
        }}
        urgentAlertsCount={alerts.length}
        onLock={handleLock}
      />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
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
            onOpenAssignPayment={handleOpenAssignPaymentFromAlert}
            onOpenMaintenanceModal={(propId) => setCurrentTab("MAINTENANCE")}
            onOpenCsvImport={() => setIsCsvImportOpen(true)}
            onRefresh={fetchAllData}
          />
        ) : currentTab === "PIPELINE" && activeRole === "MANAGER" ? (
          <PipelineView
            leads={leads}
            onOpenDossier={(lead) => setSelectedLeadForDossier(lead)}
            onRefresh={fetchAllData}
          />
        ) : currentTab === "REMINDERS" && activeRole === "OWNER" ? (
          <MgmtRemindersView />
        ) : currentTab === "LEDGER" && activeRole === "OWNER" ? (
          <LedgerView
            transactions={transactions}
            tenants={tenants}
            onOpenAssignPayment={handleOpenAssignPaymentFromTransaction}
            onRefresh={fetchAllData}
          />
        ) : (
          <MaintenanceView
            tickets={tickets}
            properties={properties}
            activeRole={activeRole}
            onRefresh={fetchAllData}
          />
        )}
      </main>

      {/* Property Detail Slide-Over Modal / Drawer */}
      <PropertyDrawer
        isOpen={!!selectedProperty}
        onClose={() => setSelectedProperty(null)}
        property={selectedProperty}
        activeRole={activeRole}
        onRefresh={fetchAllData}
        onOpenMaintenanceModal={() => {
          setSelectedProperty(null);
          setCurrentTab("MAINTENANCE");
        }}
      />

      {/* OSINT Dossier Modal */}
      <OsintDossierModal
        isOpen={!!selectedLeadForDossier}
        onClose={() => setSelectedLeadForDossier(null)}
        lead={selectedLeadForDossier}
        onStatusUpdate={() => fetchAllData()}
      />

      {/* Assign Unmatched Payment Modal */}
      <AssignPaymentModal
        isOpen={!!assignAlert || !!assignTransaction}
        onClose={() => {
          setAssignAlert(null);
          setAssignTransaction(null);
        }}
        alert={assignAlert}
        transaction={assignTransaction}
        tenants={tenants}
        onSuccess={fetchAllData}
      />

      {/* Bulk CSV Importer Modal (Triggered from Owner Dashboard) */}
      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        onSuccess={fetchAllData}
      />
    </div>
  );
}
