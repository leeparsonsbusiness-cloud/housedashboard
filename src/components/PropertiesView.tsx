"use client";

import React, { useState } from "react";
import {
  Building2,
  AlertTriangle,
  Wrench,
  DollarSign,
  Calendar,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  Clock,
  Sparkles,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface PropertiesViewProps {
  properties: any[];
  alerts: any[];
  onSelectProperty: (property: any) => void;
  onOpenAssignPayment: (alert: any) => void;
  onOpenMaintenanceModal: (propertyId?: string) => void;
  onRefresh: () => void;
}

export const PropertiesView: React.FC<PropertiesViewProps> = ({
  properties,
  alerts,
  onSelectProperty,
  onOpenAssignPayment,
  onOpenMaintenanceModal,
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
    <div className="space-y-8">
      {/* 2-Property Visual Grid (Top Section) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Building2 className="w-6 h-6 text-blue-400" />
              <span>Co-Living Properties Portfolio</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a property card below to inspect its live room matrix, tenants, and work orders.
            </p>
          </div>
          <span className="text-xs text-slate-400 hidden sm:block">
            All-Inclusive Utilities • Month-to-Month Model
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {properties.map((property) => {
            const stats = property.stats || {
              totalRooms: property.totalRooms,
              occupiedCount: 20,
              vacantCount: 1,
              noticeGivenCount: 1,
              occupancyRate: 95,
              totalPotentialRent: 22000,
            };

            const isHighOccupancy = stats.occupancyRate >= 90;

            return (
              <div
                key={property.id}
                onClick={() => onSelectProperty(property)}
                className="group cursor-pointer bg-slate-900/90 border border-slate-800 hover:border-blue-500/50 rounded-3xl overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-blue-950/20 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Property Image & Badges */}
                  <div className="relative h-60 w-full overflow-hidden bg-slate-950">
                    <img
                      src={property.imageUrl}
                      alt={property.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />

                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-blue-600/90 backdrop-blur-md text-white text-xs font-bold shadow-md">
                        {property.totalRooms} Rooms Total
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md shadow-md ${
                          isHighOccupancy
                            ? "bg-emerald-600/90 text-white"
                            : "bg-amber-600/90 text-white"
                        }`}
                      >
                        {stats.occupancyRate}% Occupied
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4">
                      <h2 className="text-2xl font-extrabold text-white tracking-tight drop-shadow-md">
                        {property.name}
                      </h2>
                      <p className="text-xs text-slate-300 font-medium drop-shadow-sm mt-0.5">
                        {property.address}
                      </p>
                    </div>
                  </div>

                  {/* Property Quick Metrics */}
                  <div className="p-5 grid grid-cols-3 gap-3 border-b border-slate-800/80 bg-slate-900/60 text-xs">
                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-center">
                      <div className="text-slate-400 text-[11px]">Occupied</div>
                      <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                        {stats.occupiedCount} Rooms
                      </div>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-center">
                      <div className="text-slate-400 text-[11px]">Vacant</div>
                      <div className="text-base font-extrabold text-rose-400 mt-0.5">
                        {stats.vacantCount} Rooms
                      </div>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-center">
                      <div className="text-slate-400 text-[11px]">Notice Given</div>
                      <div className="text-base font-extrabold text-amber-400 mt-0.5">
                        {stats.noticeGivenCount} Rooms
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Action Strip */}
                <div className="p-4 bg-slate-950 flex items-center justify-between text-xs">
                  <div className="text-slate-400">
                    Monthly Rent Tally:{" "}
                    <strong className="text-white">
                      {formatCurrency(stats.totalPotentialRent)}
                    </strong>
                  </div>

                  <span className="flex items-center gap-1 text-blue-400 group-hover:text-blue-300 font-bold transition-colors">
                    <span>Inspect Property</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Urgent Alerts Section (Directly Below the 2 Property Cards) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span>High-Priority Operational Alerts</span>
                {alerts.length > 0 && (
                  <span className="px-2 py-0.2 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-bold">
                    {alerts.length} Action Items
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                P1 Urgent Maintenance reports, unmatched incoming rent payments, and upcoming move-out notices
              </p>
            </div>
          </div>
        </div>

        {/* Alerts Feed */}
        {alerts.length === 0 ? (
          <div className="py-8 text-center bg-slate-950/40 rounded-2xl border border-slate-800 text-xs text-slate-400">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
            <span>Zero pending urgent alerts. Portfolio operating smoothly!</span>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const isMaintenance = alert.type === "MAINTENANCE_P1";
              const isUnmatched = alert.type === "UNMATCHED_PAYMENT";
              const isNotice = alert.type === "EXPIRING_NOTICE";

              return (
                <div
                  key={alert.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-all ${
                    isMaintenance
                      ? "bg-rose-950/30 border-rose-500/40"
                      : isUnmatched
                      ? "bg-amber-950/30 border-amber-500/40"
                      : "bg-blue-950/30 border-blue-500/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        isMaintenance
                          ? "bg-rose-500/20 text-rose-400"
                          : isUnmatched
                          ? "bg-amber-500/20 text-amber-400"
                          : "bg-blue-500/20 text-blue-400"
                      }`}
                    >
                      {isMaintenance ? (
                        <Wrench className="w-4 h-4" />
                      ) : isUnmatched ? (
                        <DollarSign className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>

                    <div>
                      <div className="font-bold text-white text-sm tracking-tight flex items-center gap-2">
                        <span>{alert.title}</span>
                      </div>
                      <p className="text-slate-300 mt-0.5 leading-relaxed">{alert.message}</p>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Logged: {formatDate(alert.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Alert Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {isUnmatched && (
                      <button
                        onClick={() => onOpenAssignPayment(alert)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-950/30 transition-all"
                      >
                        Assign to Room
                      </button>
                    )}

                    {isMaintenance && (
                      <button
                        onClick={() => onOpenMaintenanceModal(alert.propertyId)}
                        className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs shadow-md shadow-rose-950/30 transition-all"
                      >
                        View Work Order
                      </button>
                    )}

                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all"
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
