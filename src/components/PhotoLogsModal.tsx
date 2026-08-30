"use client";

import React, { useState } from "react";
import { Camera, X, Plus, Calendar, Building, Sparkles, Image as ImageIcon } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface PhotoLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: any[];
  rooms: any[];
}

export const PhotoLogsModal: React.FC<PhotoLogsModalProps> = ({
  isOpen,
  onClose,
  properties,
  rooms,
}) => {
  const [photoList, setPhotoList] = useState([
    {
      id: "p1",
      property: "House 1 (Oak Manor)",
      roomNumber: "101",
      type: "MOVE_IN",
      url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&auto=format&fit=crop&q=80",
      caption: "Room 101 Move-in Baseline: Hardwood floors pristine, mattress protector installed.",
      loggedBy: "Lee (Manager)",
      date: "2026-08-01",
    },
    {
      id: "p2",
      property: "House 1 (Oak Manor)",
      roomNumber: "204",
      type: "TURNOVER_READY",
      url: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80",
      caption: "Room 204 Turnover Condition: Walls patched, curtains laundered, ready for inspection.",
      loggedBy: "Lee (Manager)",
      date: "2026-08-25",
    },
    {
      id: "p3",
      property: "House 2 (Highland Haven)",
      roomNumber: "208",
      type: "INSPECTION",
      url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&auto=format&fit=crop&q=80",
      caption: "Room 208 Turnover: Fresh Sherwin-Williams Alabaster paint applied by painter.",
      loggedBy: "Lee (Manager)",
      date: "2026-08-28",
    },
  ]);

  const [selectedTypeFilter, setSelectedTypeFilter] = useState("ALL");

  if (!isOpen) return null;

  const filtered = photoList.filter(
    (p) => selectedTypeFilter === "ALL" || p.type === selectedTypeFilter
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl border border-sky-500/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Move-In / Move-Out Condition & Photo Logs
              </h2>
              <p className="text-xs text-slate-400">
                Turnaround condition records, damage timestamps, and baseline verification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter */}
        <div className="flex items-center justify-between">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {[
              { id: "ALL", label: "All Logs" },
              { id: "MOVE_IN", label: "Move-In Baselines" },
              { id: "TURNOVER_READY", label: "Turnover Ready" },
              { id: "INSPECTION", label: "Routine Inspection" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedTypeFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedTypeFilter === f.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-400">
            {filtered.length} Photo records
          </span>
        </div>

        {/* Photo Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((photo) => (
            <div
              key={photo.id}
              className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-lg flex flex-col justify-between"
            >
              <div className="relative h-48 w-full bg-slate-900 overflow-hidden group">
                <img
                  src={photo.url}
                  alt={photo.caption}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider">
                  {photo.type.replace("_", " ")}
                </div>
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-slate-300 text-[10px]">
                  Room #{photo.roomNumber}
                </div>
              </div>

              <div className="p-4 space-y-2">
                <div className="text-xs font-bold text-white">
                  {photo.property} • Room {photo.roomNumber}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {photo.caption}
                </p>
                <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Logged by: {photo.loggedBy}</span>
                  <span>{formatDate(photo.date)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
          >
            Close Gallery
          </button>
        </div>
      </div>
    </div>
  );
};
