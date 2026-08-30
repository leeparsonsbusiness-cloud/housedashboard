"use client";

import React, { useState } from "react";
import {
  BedDouble,
  User,
  DollarSign,
  Bath,
  CheckCircle2,
  AlertCircle,
  Clock,
  Wrench,
  Sparkles,
  Zap,
  Filter,
  Layers,
  ArrowRight,
} from "lucide-react";
import { formatCurrency, getReliabilityBadgeMeta } from "@/lib/utils";
import { toast } from "sonner";

interface RoomGridProps {
  rooms: any[];
  currentProperty: string;
  onOpenPaymentModal: (tenantId?: string) => void;
  onRefreshData: () => void;
}

export const RoomGrid: React.FC<RoomGridProps> = ({
  rooms,
  currentProperty,
  onOpenPaymentModal,
  onRefreshData,
}) => {
  const [floorFilter, setFloorFilter] = useState<number | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);

  // Group rooms by Property
  const filteredRooms = rooms.filter((r) => {
    const matchesFloor = floorFilter === "ALL" || r.floor === floorFilter;
    const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
    return matchesFloor && matchesStatus;
  });

  const house1Rooms = filteredRooms.filter((r) => r.property?.code === "house-1");
  const house2Rooms = filteredRooms.filter((r) => r.property?.code === "house-2");

  const changeRoomStatus = async (roomId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Room status updated to ${newStatus}`);
        onRefreshData();
      }
    } catch (e) {
      toast.error("Failed to update room status.");
    }
  };

  const renderRoomCard = (room: any) => {
    const isOccupied = room.status === "OCCUPIED" && room.tenant;
    const isVacant = room.status === "VACANT";
    const isTurnover = room.status === "TURNOVER";
    const isMaintenance = room.status === "MAINTENANCE";

    const tenant = room.tenant;
    const badgeMeta = tenant ? getReliabilityBadgeMeta(tenant.reliabilityBadge) : null;

    let borderClass = "border-slate-800 hover:border-slate-600";
    let bgClass = "bg-slate-900/90";
    let statusPill = "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";

    if (isVacant) {
      borderClass = "border-rose-500/30 hover:border-rose-500";
      bgClass = "bg-rose-950/20";
      statusPill = "bg-rose-500/20 text-rose-300 border-rose-500/30";
    } else if (isTurnover) {
      borderClass = "border-amber-500/30 hover:border-amber-500";
      bgClass = "bg-amber-950/20";
      statusPill = "bg-amber-500/20 text-amber-300 border-amber-500/30";
    } else if (isMaintenance) {
      borderClass = "border-indigo-500/30 hover:border-indigo-500";
      bgClass = "bg-indigo-950/20";
      statusPill = "bg-indigo-500/20 text-indigo-300 border-indigo-500/30";
    }

    return (
      <div
        key={room.id}
        className={`rounded-2xl border ${borderClass} ${bgClass} p-4 shadow-md transition-all flex flex-col justify-between group`}
      >
        <div>
          {/* Top Row: Room Number & Status */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-white tracking-tight">
                #{room.roomNumber}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Floor {room.floor}
              </span>
            </div>

            <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${statusPill}`}>
              {room.status}
            </span>
          </div>

          {/* Room Type & Bath */}
          <div className="text-xs text-slate-300 font-medium flex items-center justify-between">
            <span>{room.roomType}</span>
            {room.hasPrivateBath ? (
              <span className="flex items-center gap-1 text-sky-400 text-[11px]" title="Private Bath Attached">
                <Bath className="w-3 h-3" /> Private
              </span>
            ) : (
              <span className="text-slate-500 text-[10px]">Shared Bath</span>
            )}
          </div>

          {/* Rent Amount */}
          <div className="mt-2 text-sm font-bold text-white flex items-center justify-between">
            <span>{formatCurrency(room.baseRent)}<span className="text-slate-500 text-[10px] font-normal">/mo</span></span>
            <span className="text-[10px] text-emerald-400/80 bg-emerald-500/10 px-1.5 py-0.2 rounded">All-Inclusive</span>
          </div>

          {/* Tenant Section */}
          {isOccupied && tenant ? (
            <div className="mt-3 p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white truncate">{tenant.name}</span>
                {badgeMeta && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold border ${badgeMeta.color}`}>
                    {badgeMeta.label}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 truncate">{tenant.phone}</div>
            </div>
          ) : (
            <div className="mt-3 p-3 bg-slate-950/50 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
              {isVacant
                ? "⚠️ Vacant Room (Loss: $" + room.baseRent + "/mo)"
                : isTurnover
                ? "🔄 In Turnover / Cleaning"
                : "🔧 Maintenance Hold"}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
          {isOccupied && tenant ? (
            <button
              onClick={() => onOpenPaymentModal(tenant.id)}
              className="w-full py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all"
            >
              <Zap className="w-3 h-3 text-emerald-400" />
              <span>Log Rent Pay</span>
            </button>
          ) : (
            <select
              value={room.status}
              onChange={(e) => changeRoomStatus(room.id, e.target.value)}
              className="w-full py-1 px-2 bg-slate-950 border border-slate-700 text-xs text-slate-300 rounded-lg focus:outline-none"
            >
              <option value="VACANT">Mark Vacant</option>
              <option value="TURNOVER">Mark Turnover</option>
              <option value="OCCUPIED">Mark Occupied</option>
              <option value="MAINTENANCE">Mark Maintenance</option>
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-blue-400" />
            <span>Multi-Property Visual Room Matrix (42 Total Rooms)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Real-time occupancy status, monthly utility inclusion rates, and room-level fast actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Status Filter */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: "ALL", label: "All" },
              { id: "OCCUPIED", label: "Occupied" },
              { id: "VACANT", label: "Vacant" },
              { id: "TURNOVER", label: "Turnover" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  statusFilter === f.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Floor Filter */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: "ALL", label: "All Floors" },
              { id: 1, label: "Floor 1" },
              { id: 2, label: "Floor 2" },
              { id: 3, label: "Floor 3" },
            ].map((f) => (
              <button
                key={String(f.id)}
                onClick={() => setFloorFilter(f.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  floorFilter === f.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* House 1 Grid (22 Rooms) */}
      {(currentProperty === "all" || currentProperty === "house-1") && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                House 1: Oak Manor Co-Living
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
                22 Rooms Total
              </span>
            </div>
            <span className="text-xs text-slate-400">14208 Detroit Ave, Lakewood OH</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {house1Rooms.map(renderRoomCard)}
          </div>
        </div>
      )}

      {/* House 2 Grid (20 Rooms) */}
      {(currentProperty === "all" || currentProperty === "house-2") && (
        <div className="space-y-3 pt-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                House 2: Highland Haven Suites
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
                20 Rooms Total
              </span>
            </div>
            <span className="text-xs text-slate-400">2085 Coventry Rd, Cleveland Heights OH</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {house2Rooms.map(renderRoomCard)}
          </div>
        </div>
      )}
    </div>
  );
};
