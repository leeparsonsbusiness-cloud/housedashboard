"use client";

import React, { useState } from "react";
import {
  X,
  Building,
  BedDouble,
  User,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  AlertTriangle,
  Wrench,
  Edit2,
  Check,
  Search,
  Plus,
  FileText,
  FileCheck,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Clock,
  Upload,
  Trash2,
  Users,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface PropertyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  property: any | null;
  onRefresh: () => void;
  onOpenMaintenanceModal: (propertyId: string) => void;
}

export const PropertyDrawer: React.FC<PropertyDrawerProps> = ({
  isOpen,
  onClose,
  property,
  onRefresh,
  onOpenMaintenanceModal,
}) => {
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [selectedTenant, setSelectedTenant] = useState<any | null>(null);
  const [editingNotes, setEditingNotes] = useState<string>("");
  const [isEditingNotes, setIsEditingNotes] = useState<boolean>(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState<boolean>(false);
  const [moveOutDate, setMoveOutDate] = useState<string>("2026-09-01");

  // File Upload states
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docCategory, setDocCategory] = useState("LEASE_AGREEMENT");
  const [customDocName, setCustomDocName] = useState("");
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);

  if (!isOpen || !property) return null;

  // Ensure exactly 6 rooms sorted: Room 1, Room 2, Room 3, Room 4, Room 5, Room 6
  const rawRooms = property.rooms || [];
  const rooms = [...rawRooms].sort((a: any, b: any) => {
    const numA = parseInt(a.roomNumber.replace(/\D/g, "")) || 0;
    const numB = parseInt(b.roomNumber.replace(/\D/g, "")) || 0;
    return numA - numB;
  });

  const tickets = property.maintenanceTickets || [];

  // When room is selected, find active room tickets
  const roomTickets = selectedRoom
    ? tickets.filter(
        (t: any) =>
          t.roomNumber === selectedRoom.roomNumber ||
          t.roomNumber?.toLowerCase() === selectedRoom.roomNumber.toLowerCase() ||
          t.roomId === selectedRoom.id
      )
    : [];

  const handleSelectRoom = (room: any) => {
    setSelectedRoom(room);
  };

  const handleSelectTenant = (tenant: any) => {
    setSelectedTenant(tenant);
    setEditingNotes(tenant.notes || "");
    setIsEditingNotes(false);
  };

  const handleSaveTenantNotes = async () => {
    if (!selectedTenant) return;
    try {
      const res = await fetch("/api/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedTenant.id, notes: editingNotes }),
      });
      if (res.ok) {
        toast.success("Tenant notes saved.");
        setSelectedTenant({ ...selectedTenant, notes: editingNotes });
        setIsEditingNotes(false);
        onRefresh();
      } else {
        toast.error("Failed to save notes.");
      }
    } catch (e) {
      toast.error("Error updating notes.");
    }
  };

  const handleLogNotice = async () => {
    if (!selectedTenant) return;
    try {
      const res = await fetch("/api/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTenant.id,
          status: "NOTICE_GIVEN",
          moveOutDate,
        }),
      });
      if (res.ok) {
        toast.success(`Move-out notice recorded for ${selectedTenant.name}`);
        setSelectedTenant({
          ...selectedTenant,
          status: "NOTICE_GIVEN",
          moveOutDate,
        });
        setNoticeModalOpen(false);
        onRefresh();
      } else {
        toast.error("Failed to update notice.");
      }
    } catch (e) {
      toast.error("Error updating notice.");
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUploadFile || !selectedTenant) {
      toast.error("Please select a file to upload.");
      return;
    }

    setIsUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedUploadFile);
      formData.append("tenantId", selectedTenant.id);
      formData.append("docType", docCategory);
      if (customDocName) formData.append("customName", customDocName);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        toast.success("Document uploaded successfully!");
        setSelectedTenant({
          ...selectedTenant,
          documents: JSON.stringify(data.documents),
        });
        setSelectedUploadFile(null);
        setCustomDocName("");
        onRefresh();
      } else {
        toast.error(data.error || "Failed to upload document.");
      }
    } catch (err) {
      toast.error("Error uploading file.");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!selectedTenant) return;
    try {
      const res = await fetch(
        `/api/upload?tenantId=${selectedTenant.id}&docId=${encodeURIComponent(docId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok) {
        toast.success("Document removed.");
        setSelectedTenant({
          ...selectedTenant,
          documents: JSON.stringify(data.documents),
        });
        onRefresh();
      } else {
        toast.error("Failed to delete document.");
      }
    } catch (e) {
      toast.error("Error removing file.");
    }
  };

  let parsedDocs: any[] = [];
  try {
    parsedDocs = selectedTenant?.documents ? JSON.parse(selectedTenant.documents) : [];
  } catch (e) {
    parsedDocs = [];
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border-l border-slate-750 w-full max-w-4xl h-full flex flex-col justify-between shadow-2xl overflow-hidden relative">
        {/* Drawer Top Header */}
        <div className="p-6 border-b border-slate-800 bg-slate-950/90 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-4">
            <img
              src={property.imageUrl}
              alt={property.name}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">{property.name}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
                  6 Room Units Total
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-500" />
                <span>{property.address}</span>
              </p>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-300">
                <span>
                  Occupancy:{" "}
                  <strong className="text-emerald-400">
                    {property.stats?.totalTenants || 21} Active Residents
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Monthly Target:{" "}
                  <strong className="text-white">
                    {formatCurrency(property.stats?.totalPotentialRent || 0)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. WORK ORDERS AT THE TOP */}
          <div className="bg-slate-950 p-5 rounded-3xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <span>Property Maintenance & Work Orders ({tickets.length})</span>
              </h3>
              <button
                onClick={() => onOpenMaintenanceModal(property.id)}
                className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log New Work Order</span>
              </button>
            </div>

            {tickets.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2">
                No active work orders for {property.name}. Everything is operating smoothly.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tickets.map((t: any) => {
                  const isP1 = t.urgency === "P1_URGENT";
                  return (
                    <div
                      key={t.id}
                      className={`p-3 rounded-2xl border bg-slate-900/90 text-xs space-y-1.5 ${
                        isP1 ? "border-rose-500/40" : "border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white truncate">{t.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isP1
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {t.urgency.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{t.description}</p>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
                        <span>{t.roomNumber ? `Target: ${t.roomNumber}` : "Common Areas"}</span>
                        <span>{formatDate(t.createdAt)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. EXACTLY 6 BOXES (Room 1, Room 2, Room 3, Room 4, Room 5, Room 6) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-blue-400" />
                  <span>Rooms Portfolio (Select a Room Box to View Tenants)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any room box (Room 1 thru Room 6) to open the list of tenants in that room.
                </p>
              </div>
              <span className="text-xs text-slate-400 font-semibold">6 Units Total</span>
            </div>

            {/* Exactly 6 Room Boxes Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {rooms.slice(0, 6).map((room: any) => {
                const isSelected = selectedRoom?.id === room.id;
                const isVacant = room.status === "VACANT";
                const isNoticeGiven = room.status === "NOTICE_GIVEN";
                const tenantsList = room.tenants || (room.tenant ? [room.tenant] : []);

                return (
                  <button
                    key={room.id}
                    onClick={() => handleSelectRoom(room)}
                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between h-32 relative group ${
                      isSelected
                        ? "border-blue-500 bg-blue-950/50 shadow-xl shadow-blue-950/50 ring-2 ring-blue-500 scale-[1.02]"
                        : isVacant
                        ? "border-rose-500/30 bg-rose-950/20 hover:border-rose-500/60"
                        : isNoticeGiven
                        ? "border-amber-500/30 bg-amber-950/20 hover:border-amber-500/60"
                        : "border-slate-800 bg-slate-950/90 hover:border-slate-700 hover:bg-slate-900/80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-white tracking-tight">{room.roomNumber}</span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isVacant
                            ? "bg-rose-500"
                            : isNoticeGiven
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                      />
                    </div>

                    <div className="text-xs space-y-0.5">
                      <div className="font-bold text-slate-200 flex items-center gap-1">
                        <Users className="w-3 h-3 text-blue-400" />
                        <span>{tenantsList.length} {tenantsList.length === 1 ? "Tenant" : "Tenants"}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {formatCurrency(room.monthlyRent)}/mo
                      </div>
                    </div>

                    <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                      {room.status.replace("_", " ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. SELECTED ROOM: LIST OF TENANTS IN THIS ROOM */}
          {selectedRoom && (
            <div className="bg-slate-950 p-6 rounded-3xl border border-blue-500/50 space-y-5 animate-in fade-in">
              {/* Room Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-black">
                    <BedDouble className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-black text-white">{selectedRoom.roomNumber}</h4>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          selectedRoom.status === "VACANT"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : selectedRoom.status === "NOTICE_GIVEN"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {selectedRoom.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Total Room Rent: <strong className="text-white">{formatCurrency(selectedRoom.monthlyRent)}/mo</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedRoom(null)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 rounded-xl border border-slate-800"
                >
                  Close Room
                </button>
              </div>

              {/* List of Tenants residing in this room */}
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>Tenants in {selectedRoom.roomNumber} (Click a Tenant to View Info & Documents)</span>
                </h5>

                {(() => {
                  const tenantsInRoom = selectedRoom.tenants || (selectedRoom.tenant ? [selectedRoom.tenant] : []);

                  if (tenantsInRoom.length === 0) {
                    return (
                      <div className="p-6 bg-slate-900/40 rounded-2xl border border-dashed border-slate-800 text-xs text-slate-400 italic text-center">
                        This room is currently vacant. Ready for incoming approved tenant.
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {tenantsInRoom.map((t: any) => {
                        const isNotice = t.status === "NOTICE_GIVEN";

                        return (
                          <div
                            key={t.id}
                            onClick={() => handleSelectTenant(t)}
                            className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-blue-500/70 cursor-pointer transition-all flex flex-col justify-between group shadow-md hover:shadow-xl hover:shadow-blue-950/20 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-sm">
                                  {t.name.charAt(0)}
                                </div>
                                <div>
                                  <h6 className="font-bold text-white text-sm group-hover:text-blue-300 transition-colors">
                                    {t.name}
                                  </h6>
                                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                                    <Phone className="w-3 h-3 text-slate-500" />
                                    <span>{t.phone}</span>
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isNotice
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                }`}
                              >
                                {isNotice ? "Notice Given" : "Active"}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                              <span>Move-In: {formatDate(t.moveInDate)}</span>
                              <span className="text-blue-400 group-hover:text-blue-300 font-semibold flex items-center gap-0.5">
                                <span>Inspect Profile</span>
                                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Maintenance History for this Room */}
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <span>Maintenance History for {selectedRoom.roomNumber}</span>
                </h5>
                {roomTickets.length === 0 ? (
                  <p className="text-xs text-slate-500 italic bg-slate-900/40 p-3 rounded-2xl border border-slate-900">
                    No repair tickets recorded for {selectedRoom.roomNumber}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {roomTickets.map((t: any) => (
                      <div
                        key={t.id}
                        className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-white">{t.title}</div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.description}</p>
                        </div>
                        <span className="text-[10px] text-slate-500">{formatDate(t.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <span>Internal Operations • Victory House & West Adams House</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-semibold transition-all"
          >
            Close Drawer
          </button>
        </div>
      </div>

      {/* 4. TENANT PROFILE POPUP / MODAL (Name, Move-In Date, Important Documents + Real Uploads) */}
      {selectedTenant && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-6 relative">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-white tracking-tight">
                      {selectedTenant.name}
                    </h2>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        selectedTenant.status === "NOTICE_GIVEN"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      }`}
                    >
                      {selectedTenant.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tenant Profile • {selectedRoom?.roomNumber || "Room"} ({property.name})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedTenant(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tenant Basic Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Phone</span>
                <p className="font-semibold text-white mt-0.5 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-sky-400" />
                  <span>{selectedTenant.phone}</span>
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Email</span>
                <p className="font-semibold text-white mt-0.5 truncate flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-sky-400" />
                  <span className="truncate">{selectedTenant.email}</span>
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Move-In Date</span>
                <p className="font-semibold text-white mt-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{formatDate(selectedTenant.moveInDate)}</span>
                </p>
              </div>

              {selectedTenant.moveOutDate && (
                <div className="bg-slate-950 p-3 rounded-2xl border border-amber-500/40 col-span-full">
                  <span className="text-amber-400 text-[10px] uppercase font-bold">Move-Out Notice</span>
                  <p className="font-semibold text-white mt-0.5">
                    Expected Departure: {formatDate(selectedTenant.moveOutDate)}
                  </p>
                </div>
              )}
            </div>

            {/* Emergency Contact */}
            {selectedTenant.emergencyContact && (
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-xs text-slate-300">
                <span className="font-semibold text-slate-400">Emergency Contact:</span>{" "}
                <span className="text-white font-medium">{selectedTenant.emergencyContact}</span>
              </div>
            )}

            {/* IMPORTANT DOCUMENTS SECTION (Live Upload & Viewing) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verified Tenant Documents ({parsedDocs.length})</span>
                </h3>
              </div>

              {/* Upload Document Form */}
              <form
                onSubmit={handleUploadDocument}
                className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5 text-xs"
              >
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-blue-400" />
                  <span>+ Upload Real Document (Lease PDF, Photo ID, Pay Stub)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    >
                      <option value="LEASE_AGREEMENT">Month-to-Month Lease</option>
                      <option value="GOVERNMENT_ID">Government Photo ID</option>
                      <option value="PROOF_OF_INCOME">Proof of Income / Pay Stub</option>
                      <option value="HOUSE_RULES">House Rules Addendum</option>
                      <option value="OTHER">Other Document</option>
                    </select>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Custom Label (Optional)"
                      value={customDocName}
                      onChange={(e) => setCustomDocName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      id={`doc-file-${selectedTenant.id}`}
                      accept=".pdf,.png,.jpg,.jpeg,.docx"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSelectedUploadFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <label
                      htmlFor={`doc-file-${selectedTenant.id}`}
                      className="flex-1 bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-300 rounded-xl px-2.5 py-1.5 text-xs truncate cursor-pointer text-center"
                    >
                      {selectedUploadFile ? selectedUploadFile.name : "Choose File"}
                    </label>

                    <button
                      type="submit"
                      disabled={isUploadingDoc || !selectedUploadFile}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs disabled:opacity-40 shrink-0"
                    >
                      {isUploadingDoc ? "Saving..." : "Upload"}
                    </button>
                  </div>
                </div>
              </form>

              {/* Documents List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {parsedDocs.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-slate-500 italic bg-slate-950/50 rounded-2xl border border-slate-800">
                    No documents uploaded yet for this tenant.
                  </div>
                ) : (
                  parsedDocs.map((doc: any, idx: number) => {
                    const isRealUrl = doc.url && doc.url !== "#";

                    return (
                      <div
                        key={doc.id || idx}
                        className="p-3 bg-slate-950 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all flex items-start justify-between gap-2 group"
                      >
                        <div
                          onClick={() => {
                            if (isRealUrl) {
                              window.open(doc.url, "_blank");
                            } else {
                              toast.info(`Viewing record for: ${doc.name}`);
                            }
                          }}
                          className="flex items-start gap-2.5 cursor-pointer flex-1"
                        >
                          <FileText className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-white text-xs leading-snug group-hover:text-blue-300 flex items-center gap-1">
                              <span>{doc.name}</span>
                              {isRealUrl && <ExternalLink className="w-3 h-3 text-slate-500" />}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                              <span className="text-emerald-400 font-semibold">✓ Verified</span>
                              <span>•</span>
                              <span>{doc.size || "PDF"}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id || doc.url)}
                          className="p-1 text-slate-600 hover:text-rose-400 rounded-lg hover:bg-slate-900 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Inline Notes & Move Out Notice Logger */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Internal Manager Notes</span>
                {!isEditingNotes ? (
                  <button
                    onClick={() => setIsEditingNotes(true)}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Notes</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveTenantNotes}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
                    >
                      Save Notes
                    </button>
                    <button
                      onClick={() => setIsEditingNotes(false)}
                      className="px-2.5 py-1 bg-slate-800 text-slate-400 rounded-lg text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {isEditingNotes ? (
                <textarea
                  rows={3}
                  value={editingNotes}
                  onChange={(e) => setEditingNotes(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none"
                />
              ) : (
                <p className="text-xs text-slate-300 italic bg-slate-900 p-3 rounded-xl border border-slate-900">
                  "{selectedTenant.notes || "No notes recorded."}"
                </p>
              )}
            </div>

            {/* Modal Actions */}
            <div className="border-t border-slate-800 pt-4 flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedTenant(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Close Profile
              </button>

              {selectedTenant.status !== "NOTICE_GIVEN" && (
                <button
                  onClick={() => setNoticeModalOpen(true)}
                  className="px-3.5 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition-all"
                >
                  Log Move-Out Notice
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Move Out Notice Modal */}
      {noticeModalOpen && selectedTenant && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-white">
              Log Move-Out Notice: {selectedTenant.name}
            </h3>
            <p className="text-xs text-slate-400">
              Set expected departure date. The room will be flagged as <strong>Notice Given</strong>.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Move-Out Date
              </label>
              <input
                type="date"
                value={moveOutDate}
                onChange={(e) => setMoveOutDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setNoticeModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleLogNotice}
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl"
              >
                Record Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
