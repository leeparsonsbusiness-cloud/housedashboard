"use client";

import React, { useState } from "react";
import {
  Home,
  AlertTriangle,
  Wrench,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Upload,
  UserPlus,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface PropertiesViewProps {
  properties: any[];
  alerts: any[];
  activeRole: "OWNER" | "MANAGER";
  onSelectProperty: (property: any) => void;
  onOpenAssignPayment: (alert: any) => void;
  onOpenMaintenanceModal: (propertyId?: string) => void;
  onOpenCsvImport: () => void;
  onOpenAddTenant?: () => void;
  onRefresh: () => void;
}

export const PropertiesView: React.FC<PropertiesViewProps> = ({
  properties,
  alerts,
  activeRole,
  onSelectProperty,
  onOpenAssignPayment,
  onOpenMaintenanceModal,
  onOpenCsvImport,
  onOpenAddTenant,
  onRefresh,
}) => {
  const dismissAlert = async (alertId: string) => {
    try {
      const res = await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: alertId, isDismissed: true }),
      });
      if (res.ok) {
        toast.success("Alert dismissed.");
        onRefresh();
      }
    } catch (e) {
      toast.error("Failed to dismiss alert.");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Owner-Only Tenant Tools */}
      {activeRole === "OWNER" && (
        <div className="space-y-3">
          <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center shrink-0">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-serif font-bold text-sand-100">
                  Add Tenant Directly (Geo&apos;s Tool)
                </h3>
                <p className="text-xs text-warmstone-400 mt-0.5">
                  Create a resident on the live Google Sheet with optional field-level privacy for Manager view.
                </p>
              </div>
            </div>

            <button
              onClick={() => onOpenAddTenant?.()}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 rounded-2xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all shadow-md"
            >
              <UserPlus className="w-4 h-4 text-amber-200" />
              <span>Add Tenant</span>
            </button>
          </div>

          <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-serif font-bold text-sand-100">
                  Bulk Spreadsheet Roster & Tenant Importer (Geo&apos;s Tool)
                </h3>
                <p className="text-xs text-warmstone-400 mt-0.5">
                  Upload your property spreadsheets to automatically insert and sort tenants, room numbers, rents, and move-in dates across the entire command center.
                </p>
              </div>
            </div>

            <button
              onClick={onOpenCsvImport}
              className="px-4 py-2.5 bg-warmstone-800 hover:bg-warmstone-700 text-sand-50 border border-warmstone-700 rounded-2xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all shadow-md"
            >
              <Upload className="w-4 h-4 text-amber-200" />
              <span>Upload Spreadsheet / CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* 2-Property Visual Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight flex items-center gap-2">
              <Home className="w-6 h-6 text-amber-500" />
              <span>Bohemian Oasis Properties Portfolio</span>
            </h1>
            <p className="text-xs text-warmstone-400 mt-0.5">
              Select a property lodge below to inspect its room boxes, current occupants, and maintenance orders.
            </p>
          </div>
          <span className="text-xs text-warmstone-400 hidden sm:block font-serif italic">
            All-Inclusive Utilities • Month-to-Month Model
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {properties.map((property) => {
            const stats = property.stats || {
              totalRooms: property.totalRooms ?? property.rooms?.length ?? 0,
              occupiedCount: 5,
              vacantCount: 0,
              noticeGivenCount: 1,
              occupancyRate: 100,
              totalPotentialRent: 6500,
            };

            const isHighOccupancy = stats.occupancyRate >= 90;

            return (
              <div
                key={property.id}
                onClick={() => onSelectProperty(property)}
                className="group cursor-pointer bg-warmstone-900 border border-warmstone-800 hover:border-amber-700/60 rounded-3xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Property Image & Badges */}
                  <div className="relative h-64 w-full overflow-hidden bg-warmstone-950">
                    <img
                      src={property.imageUrl}
                      alt={property.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-warmstone-950 via-warmstone-950/30 to-transparent" />

                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-warmstone-950/80 backdrop-blur-md text-sand-100 text-xs font-bold shadow-md border border-warmstone-750">
                        {stats.totalRooms} Rooms Total
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md shadow-md ${
                          isHighOccupancy
                            ? "bg-oasis-800/90 text-sand-50 border border-oasis-600/40"
                            : "bg-amber-800/90 text-sand-50 border border-amber-600/40"
                        }`}
                      >
                        {stats.occupancyRate}% Occupancy
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-5 right-5">
                      <h2 className="text-2xl font-serif font-bold text-sand-50 tracking-wide drop-shadow-md">
                        {property.name}
                      </h2>
                      <p className="text-xs text-warmstone-300 font-medium drop-shadow-sm mt-0.5 font-sans">
                        {property.address}
                      </p>
                    </div>
                  </div>

                  {/* Property Quick Metrics */}
                  <div className="p-5 grid grid-cols-3 gap-3 border-b border-warmstone-800/80 bg-warmstone-900/90 text-xs font-sans">
                    <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center">
                      <div className="text-warmstone-400 text-[11px]">Occupied</div>
                      <div className="text-base font-extrabold text-oasis-400 mt-0.5">
                        {stats.occupiedCount} {stats.occupiedCount === 1 ? "Room" : "Rooms"}
                      </div>
                    </div>

                    <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center">
                      <div className="text-warmstone-400 text-[11px]">Vacant</div>
                      <div className="text-base font-extrabold text-terracotta-500 mt-0.5">
                        {stats.vacantCount} {stats.vacantCount === 1 ? "Room" : "Rooms"}
                      </div>
                    </div>

                    <div className="bg-warmstone-950/80 p-3 rounded-2xl border border-warmstone-800 text-center">
                      <div className="text-warmstone-400 text-[11px]">Notice Given</div>
                      <div className="text-base font-extrabold text-amber-400 mt-0.5">
                        {stats.noticeGivenCount} {stats.noticeGivenCount === 1 ? "Room" : "Rooms"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Property Footer */}
                <div className="p-4 px-5 bg-warmstone-950/60 flex items-center justify-between text-xs">
                  <div className="text-warmstone-400">
                    Monthly Target:{" "}
                    <strong className="text-sand-100 font-serif">
                      {formatCurrency(stats.totalPotentialRent)}
                    </strong>
                  </div>

                  <span className="text-amber-500 group-hover:text-amber-400 font-semibold flex items-center gap-1 transition-colors">
                    <span>Inspect {stats.totalRooms} Rooms</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Urgent Alerts Section (Underneath Property Boxes) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-warmstone-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-terracotta-500" />
            <span>High-Priority Operational Alerts ({alerts.length} Action Items)</span>
          </h2>
          <span className="text-xs text-warmstone-500">
            P1 Urgent Maintenance reports and incoming notices
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="p-6 bg-warmstone-900/60 rounded-3xl border border-warmstone-800 flex items-center gap-3 text-xs text-warmstone-400">
            <CheckCircle2 className="w-5 h-5 text-oasis-500 shrink-0" />
            <span>All systems running normally across all Bohemian Oasis lodges. Zero pending critical alerts.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((alert) => {
              const isMaintenance = alert.type === "MAINTENANCE_P1";
              const isUnmatched = alert.type === "UNMATCHED_PAYMENT";

              return (
                <div
                  key={alert.id}
                  className="p-4 bg-warmstone-900 border border-warmstone-800 hover:border-warmstone-700 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl mt-0.5 ${
                        isMaintenance
                          ? "bg-terracotta-700/20 text-terracotta-500 border border-terracotta-700/30"
                          : "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                      }`}
                    >
                      {isMaintenance ? (
                        <Wrench className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-sand-100 text-xs sm:text-sm">
                        {alert.title}
                      </h3>
                      <p className="text-xs text-warmstone-400 mt-0.5">{alert.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {isMaintenance && (
                      <button
                        onClick={() => onOpenMaintenanceModal(alert.propertyId)}
                        className="px-3 py-1.5 bg-warmstone-800 hover:bg-warmstone-700 text-sand-200 rounded-xl text-xs font-semibold transition-all border border-warmstone-700"
                      >
                        View Work Order
                      </button>
                    )}

                    {isUnmatched && activeRole === "OWNER" && (
                      <button
                        onClick={() => onOpenAssignPayment(alert)}
                        className="px-3 py-1.5 bg-amber-700 hover:bg-amber-600 text-sand-50 rounded-xl text-xs font-bold transition-all"
                      >
                        Assign Room
                      </button>
                    )}

                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="px-2.5 py-1.5 text-warmstone-500 hover:text-warmstone-300 rounded-xl text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
