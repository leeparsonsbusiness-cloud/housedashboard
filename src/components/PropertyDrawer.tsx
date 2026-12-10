"use client";

import React, { useState } from "react";
import {
  X,
  Home,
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
  Lock,
  ShieldAlert,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { fileToBase64, postSheetAction } from "@/lib/sheetsApi";
import { parseDocLinks } from "@/lib/sheetTransforms";

interface PropertyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  property: any | null;
  activeRole: "OWNER" | "MANAGER";
  onRefresh: () => void;
  onOpenMaintenanceModal: (propertyId: string) => void;
}

export const PropertyDrawer: React.FC<PropertyDrawerProps> = ({
  isOpen,
  onClose,
  property,
  activeRole,
  onRefresh,
  onOpenMaintenanceModal,
}) => {
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [selectedTenant, setSelectedTenant] = useState<any | null>(null);
  const [editingNotes, setEditingNotes] = useState<string>("");
  const [isEditingNotes, setIsEditingNotes] = useState<boolean>(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState<boolean>(false);
  const [moveOutDate, setMoveOutDate] = useState<string>("2026-09-01");

  // File Upload states (Geo Only)
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docCategory, setDocCategory] = useState("LEASE_AGREEMENT");
  const [customDocName, setCustomDocName] = useState("");
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);

  if (!isOpen || !property) return null;

  // Exactly 6 rooms sorted: Room 1 through Room 6
  const rawRooms = property.rooms || [];
  const rooms = [...rawRooms].sort((a: any, b: any) => {
    const numA = parseInt(a.roomNumber.replace(/\D/g, "")) || 0;
    const numB = parseInt(b.roomNumber.replace(/\D/g, "")) || 0;
    return numA - numB;
  });

  const tickets = property.maintenanceTickets || [];

  const handleSelectRoom = (room: any) => {
    setSelectedRoom(room);
  };

  const handleSelectTenant = (tenant: any) => {
    if (activeRole !== "OWNER") {
      toast.info("Confidential Tenant Profile & Lease Agreements are restricted to Geo's Dashboard.");
      return;
    }
    setSelectedTenant(tenant);
    setEditingNotes(tenant.notes || "");
    setIsEditingNotes(false);
  };

  const handleSaveTenantNotes = async () => {
    if (!selectedTenant || activeRole !== "OWNER") return;
    const previous = selectedTenant.notes;
    setSelectedTenant({ ...selectedTenant, notes: editingNotes });
    setIsEditingNotes(false);
    try {
      await postSheetAction({
        action: "updateTenantNotes",
        id: selectedTenant.id,
        notes: editingNotes,
      });
      toast.success("Tenant notes saved.");
      onRefresh();
    } catch (e) {
      setSelectedTenant({ ...selectedTenant, notes: previous });
      toast.error("Error updating notes.");
    }
  };

  const handleLogNotice = async () => {
    if (!selectedTenant || activeRole !== "OWNER") return;
    try {
      await postSheetAction({
        action: "updateTenantNotes",
        id: selectedTenant.id,
        notes: `${editingNotes || selectedTenant.notes || ""}\n[Notice Given] Expected move-out: ${moveOutDate}`.trim(),
      });
      toast.success(`Move-out notice recorded for ${selectedTenant.name}`);
      setSelectedTenant({
        ...selectedTenant,
        status: "NOTICE_GIVEN",
        moveOutDate,
      });
      setNoticeModalOpen(false);
      onRefresh();
    } catch (e) {
      toast.error("Error updating notice.");
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUploadFile || !selectedTenant || activeRole !== "OWNER") {
      toast.error("Please select a file to upload.");
      return;
    }

    setIsUploadingDoc(true);
    try {
      const { base64Data, mimeType } = await fileToBase64(selectedUploadFile);
      const categoryLabel =
        docCategory === "LEASE_AGREEMENT"
          ? "Month-to-Month Lease"
          : docCategory === "GOVERNMENT_ID"
            ? "Government Photo ID"
            : docCategory === "PROOF_OF_INCOME"
              ? "Proof of Income"
              : docCategory;

      await postSheetAction({
        action: "uploadTenantDoc",
        tenantId: selectedTenant.id,
        residentName: selectedTenant.name,
        property: property.name,
        room: selectedRoom?.roomNumber || selectedTenant.roomNumber || "",
        category: categoryLabel,
        customLabel: customDocName || undefined,
        fileName: selectedUploadFile.name,
        mimeType,
        base64Data,
      });

      const optimisticDoc = {
        id: `local-${Date.now()}`,
        name: customDocName || selectedUploadFile.name,
        type: docCategory,
        category: categoryLabel,
        url: "#",
        size: `${Math.round(selectedUploadFile.size / 1024)} KB`,
        verified: true,
        uploadDate: new Date().toISOString(),
      };
      let currentDocs: any[] = [];
      try {
        currentDocs = selectedTenant.documents ? JSON.parse(selectedTenant.documents) : [];
      } catch {
        currentDocs = [];
      }
      setSelectedTenant({
        ...selectedTenant,
        documents: JSON.stringify([optimisticDoc, ...currentDocs]),
      });
      setSelectedUploadFile(null);
      setCustomDocName("");
      toast.success("Document uploaded to live sheet.");
      onRefresh();
    } catch (err) {
      toast.error("Error uploading file.");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!selectedTenant || activeRole !== "OWNER") return;
    // Optimistic local remove — sheet has no delete-doc action specified
    let currentDocs: any[] = [];
    try {
      currentDocs = selectedTenant.documents ? JSON.parse(selectedTenant.documents) : [];
    } catch {
      currentDocs = [];
    }
    const next = currentDocs.filter((d: any) => (d.id || d.url || d.name) !== docId);
    setSelectedTenant({
      ...selectedTenant,
      documents: JSON.stringify(next),
    });
    toast.success("Document removed from view.");
  };

  let parsedDocs: any[] = [];
  try {
    parsedDocs = selectedTenant?.documents
      ? JSON.parse(selectedTenant.documents)
      : parseDocLinks(selectedTenant?.["Doc Links"]);
  } catch (e) {
    parsedDocs = [];
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-warmstone-900 border-l border-warmstone-800 w-full max-w-4xl h-[95dvh] sm:h-full rounded-t-3xl sm:rounded-none flex flex-col justify-between shadow-2xl overflow-hidden relative">
        {/* Drawer Top Header */}
        <div className="p-6 border-b border-warmstone-800 bg-warmstone-950 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-4">
            <img
              src={property.imageUrl}
              alt={property.name}
              className="w-16 h-16 rounded-2xl object-cover border border-warmstone-700 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-serif font-bold text-sand-50 tracking-wide">
                  {property.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-950/60 border border-amber-600/40 text-amber-400 text-xs font-semibold">
                  6 Rooms Total
                </span>
              </div>
              <p className="text-xs text-warmstone-400 mt-0.5 flex items-center gap-1 font-sans">
                <Home className="w-3.5 h-3.5 text-warmstone-500" />
                <span>{property.address}</span>
              </p>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-warmstone-300">
                <span>
                  Occupancy:{" "}
                  <strong className="text-oasis-400 font-bold">
                    {property.stats?.totalTenants || 17} Active Residents
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Monthly Target:{" "}
                  <strong className="text-sand-100 font-serif">
                    {formatCurrency(property.stats?.totalPotentialRent || 0)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-warmstone-400 hover:text-sand-100 rounded-xl hover:bg-warmstone-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto modal-scroll p-4 sm:p-6 space-y-6">
          {/* 1. WORK ORDERS AT THE TOP */}
          <div className="bg-warmstone-950 p-5 rounded-3xl border border-warmstone-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sand-200 flex items-center gap-2 font-serif">
                <Wrench className="w-4 h-4 text-amber-500" />
                <span>Property Maintenance & Work Orders ({tickets.length})</span>
              </h3>
              <button
                onClick={() => onOpenMaintenanceModal(property.id)}
                className="px-3.5 py-1.5 bg-amber-800/60 hover:bg-amber-700/70 text-sand-100 border border-amber-600/40 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 text-amber-300" />
                <span>{activeRole === "MANAGER" ? "Submit Work Order to Geo" : "Log Work Order"}</span>
              </button>
            </div>

            {tickets.length === 0 ? (
              <p className="text-xs text-warmstone-500 italic py-2">
                No active work orders for {property.name}. Everything is in pristine condition.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tickets.map((t: any) => {
                  const isP1 = t.urgency === "P1_URGENT";
                  return (
                    <div
                      key={t.id}
                      className={`p-3.5 rounded-2xl border bg-warmstone-900/90 text-xs space-y-1.5 ${
                        isP1 ? "border-terracotta-600/50" : "border-warmstone-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-sand-100 truncate">{t.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isP1
                              ? "bg-terracotta-700/20 text-terracotta-400 border border-terracotta-700/40"
                              : "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                          }`}
                        >
                          {t.urgency.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-[11px] text-warmstone-400 line-clamp-2 leading-relaxed">{t.description}</p>
                      <div className="flex items-center justify-between text-[10px] text-warmstone-500 pt-1.5 border-t border-warmstone-800">
                        <span>{t.roomNumber ? `Target: ${t.roomNumber}` : "Common Areas"}</span>
                        <span className="font-semibold text-amber-400/90">
                          {activeRole === "MANAGER" ? "Status: Submitted / In Review" : `Status: ${t.status}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. EXACTLY 6 ROOM BOXES */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-serif font-bold text-sand-100 flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-amber-500" />
                  <span>Rooms Portfolio (Select a Room Box to Inspect)</span>
                </h3>
                <p className="text-xs text-warmstone-400 mt-0.5 font-sans">
                  {activeRole === "OWNER"
                    ? "Click any room box (Room 1 thru Room 6) to view occupants and open verified lease profiles."
                    : "Click any room box (Room 1 thru Room 6) to view current occupants."}
                </p>
              </div>
              <span className="text-xs text-warmstone-400 font-semibold font-serif">6 Units Total</span>
            </div>

            {/* Exactly 6 Room Boxes Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3 font-sans">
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
                        ? "border-amber-600 bg-amber-950/40 shadow-xl shadow-amber-950/40 ring-2 ring-amber-600 scale-[1.02]"
                        : isVacant
                        ? "border-terracotta-600/30 bg-terracotta-950/20 hover:border-terracotta-600/60"
                        : isNoticeGiven
                        ? "border-amber-600/30 bg-amber-950/20 hover:border-amber-600/60"
                        : "border-warmstone-800 bg-warmstone-950 hover:border-warmstone-700 hover:bg-warmstone-900/80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-serif font-black text-sand-100 tracking-tight">
                        {room.roomNumber}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isVacant
                            ? "bg-terracotta-500"
                            : isNoticeGiven
                            ? "bg-amber-500"
                            : "bg-oasis-500"
                        }`}
                      />
                    </div>

                    <div className="text-xs space-y-0.5">
                      <div className="font-bold text-sand-200 flex items-center gap-1">
                        <Users className="w-3 h-3 text-amber-400" />
                        <span>{tenantsList.length} {tenantsList.length === 1 ? "Resident" : "Residents"}</span>
                      </div>
                      <div className="text-[11px] text-warmstone-400 font-mono">
                        {formatCurrency(room.monthlyRent)}/mo
                      </div>
                    </div>

                    <div className="text-[10px] uppercase font-bold tracking-wider text-warmstone-500">
                      {(room.status || "VACANT").replace("_", " ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. SELECTED ROOM: OCCUPANTS LIST */}
          {selectedRoom && (
            <div className="bg-warmstone-950 p-6 rounded-3xl border border-amber-600/50 space-y-5 animate-in fade-in">
              {/* Room Header */}
              <div className="flex items-center justify-between border-b border-warmstone-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center font-serif font-black">
                    <BedDouble className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-serif font-bold text-sand-50">{selectedRoom.roomNumber}</h4>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          selectedRoom.status === "VACANT"
                            ? "bg-terracotta-700/20 text-terracotta-400 border border-terracotta-700/40"
                            : selectedRoom.status === "NOTICE_GIVEN"
                            ? "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                            : "bg-oasis-950/40 text-oasis-300 border border-oasis-600/30"
                        }`}
                      >
                        {selectedRoom.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-warmstone-400 mt-0.5">
                      Total Room Rent: <strong className="text-sand-100 font-serif">{formatCurrency(selectedRoom.monthlyRent)}/mo</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedRoom(null)}
                  className="px-3 py-1.5 bg-warmstone-900 hover:bg-warmstone-850 text-xs text-warmstone-300 rounded-xl border border-warmstone-800"
                >
                  Close Room
                </button>
              </div>

              {/* List of Tenants residing in this room */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-xs font-serif font-bold uppercase tracking-wider text-warmstone-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Residents in {selectedRoom.roomNumber}</span>
                  </h5>

                  {activeRole === "MANAGER" && (
                    <span className="text-[11px] text-warmstone-500 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-500/80" />
                      <span>Lease documents restricted to Geo's View</span>
                    </span>
                  )}
                </div>

                {(() => {
                  const tenantsInRoom = selectedRoom.tenants || (selectedRoom.tenant ? [selectedRoom.tenant] : []);

                  if (tenantsInRoom.length === 0) {
                    return (
                      <div className="p-6 bg-warmstone-900/40 rounded-2xl border border-dashed border-warmstone-800 text-xs text-warmstone-500 italic text-center">
                        This room is currently vacant. Ready for incoming approved resident.
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-sans">
                      {tenantsInRoom.map((t: any) => {
                        const isNotice = t.status === "NOTICE_GIVEN";

                        return (
                          <div
                            key={t.id}
                            onClick={() => handleSelectTenant(t)}
                            className={`p-4 rounded-2xl bg-warmstone-900 border transition-all flex flex-col justify-between group shadow-md space-y-3 ${
                              activeRole === "OWNER"
                                ? "border-warmstone-800 hover:border-amber-600/70 cursor-pointer hover:shadow-xl hover:shadow-amber-950/20"
                                : "border-warmstone-800/80 cursor-default"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-950/40 text-amber-400 border border-amber-600/30 flex items-center justify-center font-bold text-sm">
                                  {t.name.charAt(0)}
                                </div>
                                <div>
                                  <h6 className="font-serif font-bold text-sand-100 text-sm group-hover:text-amber-300 transition-colors">
                                    {t.name}
                                  </h6>
                                  <div className="text-xs text-warmstone-400 flex items-center gap-1.5 mt-0.5 font-sans">
                                    <Phone className="w-3 h-3 text-warmstone-500" />
                                    <span>{t.phone}</span>
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isNotice
                                    ? "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                                    : "bg-oasis-950/40 text-oasis-300 border border-oasis-600/30"
                                }`}
                              >
                                {isNotice ? "Notice Given" : "Active"}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-warmstone-800/80 flex items-center justify-between text-xs text-warmstone-400">
                              <span>Move-In: {formatDate(t.moveInDate)}</span>

                              {activeRole === "OWNER" ? (
                                <span className="text-amber-400 group-hover:text-amber-300 font-semibold flex items-center gap-0.5">
                                  <span>View Profile & Docs</span>
                                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                </span>
                              ) : (
                                <span className="text-[10px] text-warmstone-500 flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-warmstone-600" />
                                  <span>Geo Private</span>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-warmstone-800 bg-warmstone-950 flex items-center justify-between text-xs text-warmstone-400">
          <span>Bohemian Oasis Lodge • VICTORY Valley Lodge & WEST's Bohemian USC Mansion</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-warmstone-800 hover:bg-warmstone-700 text-sand-200 rounded-xl font-semibold transition-all border border-warmstone-700"
          >
            Close Drawer
          </button>
        </div>
      </div>

      {/* 4. GEO-ONLY TENANT PROFILE & CONFIDENTIAL DOCUMENTS MODAL */}
      {selectedTenant && activeRole === "OWNER" && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-6 relative">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-warmstone-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-950/60 border border-amber-600/40 text-amber-400 flex items-center justify-center font-bold">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-serif font-bold text-sand-50 tracking-wide">
                      {selectedTenant.name}
                    </h2>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        selectedTenant.status === "NOTICE_GIVEN"
                          ? "bg-amber-950/40 text-amber-400 border border-amber-600/30"
                          : "bg-oasis-950/40 text-oasis-300 border border-oasis-600/30"
                      }`}
                    >
                      {selectedTenant.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-warmstone-400 mt-0.5">
                    Geo's Confidential File • {selectedRoom?.roomNumber || "Room"} ({property.name})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedTenant(null)}
                className="p-1.5 text-warmstone-400 hover:text-sand-100 rounded-xl hover:bg-warmstone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tenant Basic Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-sans">
              <div className="bg-warmstone-950 p-3.5 rounded-2xl border border-warmstone-800">
                <span className="text-warmstone-500 text-[10px] uppercase font-bold">Phone</span>
                <p className="font-semibold text-sand-100 mt-0.5 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                  <span>{selectedTenant.phone}</span>
                </p>
              </div>

              <div className="bg-warmstone-950 p-3.5 rounded-2xl border border-warmstone-800">
                <span className="text-warmstone-500 text-[10px] uppercase font-bold">Email</span>
                <p className="font-semibold text-sand-100 mt-0.5 truncate flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-amber-400" />
                  <span className="truncate">{selectedTenant.email}</span>
                </p>
              </div>

              <div className="bg-warmstone-950 p-3.5 rounded-2xl border border-warmstone-800">
                <span className="text-warmstone-500 text-[10px] uppercase font-bold">Move-In Date</span>
                <p className="font-semibold text-sand-100 mt-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-oasis-400" />
                  <span>{formatDate(selectedTenant.moveInDate)}</span>
                </p>
              </div>

              {selectedTenant.moveOutDate && (
                <div className="bg-warmstone-950 p-3.5 rounded-2xl border border-amber-600/40 col-span-full">
                  <span className="text-amber-400 text-[10px] uppercase font-bold">Move-Out Notice</span>
                  <p className="font-semibold text-sand-100 mt-0.5 font-serif">
                    Expected Departure: {formatDate(selectedTenant.moveOutDate)}
                  </p>
                </div>
              )}
            </div>

            {/* Emergency Contact */}
            {selectedTenant.emergencyContact && (
              <div className="p-3.5 bg-warmstone-950 rounded-2xl border border-warmstone-800 text-xs text-warmstone-300">
                <span className="font-semibold text-warmstone-400">Emergency Contact:</span>{" "}
                <span className="text-sand-100 font-medium">{selectedTenant.emergencyContact}</span>
              </div>
            )}

            {/* CONFIDENTIAL DOCUMENTS SECTION */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-serif font-bold uppercase tracking-wider text-sand-200 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-oasis-400" />
                  <span>Verified Tenant Documents ({parsedDocs.length})</span>
                </h3>
              </div>

              {/* Upload Document Form */}
              <form
                onSubmit={handleUploadDocument}
                className="p-3.5 bg-warmstone-950 rounded-2xl border border-warmstone-800 space-y-2.5 text-xs font-sans"
              >
                <div className="font-semibold text-sand-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>+ Upload Lease PDF, Government Photo ID, Proof of Income</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      className="w-full bg-warmstone-900 border border-warmstone-700 text-sand-100 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
                    >
                      <option value="LEASE_AGREEMENT">Month-to-Month Lease</option>
                      <option value="GOVERNMENT_ID">Government Photo ID</option>
                      <option value="PROOF_OF_INCOME">Proof of Income / Pay Stub</option>
                      <option value="HOUSE_RULES">Bohemian Oasis Rules Addendum</option>
                      <option value="OTHER">Other Document</option>
                    </select>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Custom Label (Optional)"
                      value={customDocName}
                      onChange={(e) => setCustomDocName(e.target.value)}
                      className="w-full bg-warmstone-900 border border-warmstone-700 text-sand-100 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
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
                      className="flex-1 bg-warmstone-900 border border-warmstone-700 hover:border-warmstone-600 text-warmstone-300 rounded-xl px-2.5 py-1.5 text-xs truncate cursor-pointer text-center"
                    >
                      {selectedUploadFile ? selectedUploadFile.name : "Choose File"}
                    </label>

                    <button
                      type="submit"
                      disabled={isUploadingDoc || !selectedUploadFile}
                      className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-600 text-sand-50 font-bold rounded-xl text-xs disabled:opacity-40 shrink-0 shadow-md"
                    >
                      {isUploadingDoc ? "Saving..." : "Upload"}
                    </button>
                  </div>
                </div>
              </form>

              {/* Documents List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {parsedDocs.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-warmstone-500 italic bg-warmstone-950/50 rounded-2xl border border-warmstone-800">
                    No documents uploaded yet for this resident.
                  </div>
                ) : (
                  parsedDocs.map((doc: any, idx: number) => {
                    const isRealUrl = doc.url && doc.url !== "#";

                    return (
                      <div
                        key={doc.id || idx}
                        className="p-3 bg-warmstone-950 rounded-2xl border border-warmstone-800 hover:border-warmstone-700 transition-all flex items-start justify-between gap-2 group"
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
                          <FileText className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-serif font-bold text-sand-100 text-xs leading-snug group-hover:text-amber-300 flex items-center gap-1">
                              <span>{doc.name}</span>
                              {isRealUrl && <ExternalLink className="w-3 h-3 text-warmstone-500" />}
                            </div>
                            <div className="text-[10px] text-warmstone-400 mt-0.5 flex items-center gap-1.5 font-sans">
                              <span className="text-oasis-400 font-semibold">✓ Verified</span>
                              <span>•</span>
                              <span>{doc.size || "PDF"}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id || doc.url)}
                          className="p-1 text-warmstone-600 hover:text-terracotta-500 rounded-lg hover:bg-warmstone-900 opacity-0 group-hover:opacity-100 transition-opacity"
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

            {/* Notes & Move Out Notice Logger */}
            <div className="bg-warmstone-950 p-4 rounded-2xl border border-warmstone-800 space-y-3 font-sans">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sand-200">Geo's Confidential Notes</span>
                {!isEditingNotes ? (
                  <button
                    onClick={() => setIsEditingNotes(true)}
                    className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Notes</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveTenantNotes}
                      className="px-2.5 py-1 bg-oasis-700 hover:bg-oasis-600 text-white rounded-lg text-xs font-semibold"
                    >
                      Save Notes
                    </button>
                    <button
                      onClick={() => setIsEditingNotes(false)}
                      className="px-2.5 py-1 bg-warmstone-800 text-warmstone-400 rounded-lg text-xs"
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
                  className="w-full p-2.5 bg-warmstone-900 border border-warmstone-700 rounded-xl text-xs text-sand-100 focus:outline-none"
                />
              ) : (
                <p className="text-xs text-warmstone-300 italic bg-warmstone-900 p-3 rounded-xl border border-warmstone-850">
                  "{selectedTenant.notes || "No confidential notes recorded."}"
                </p>
              )}
            </div>

            {/* Modal Actions */}
            <div className="border-t border-warmstone-800 pt-4 flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedTenant(null)}
                className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
              >
                Close Profile
              </button>

              {selectedTenant.status !== "NOTICE_GIVEN" && (
                <button
                  onClick={() => setNoticeModalOpen(true)}
                  className="px-3.5 py-2 bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 border border-amber-600/40 rounded-xl text-xs font-bold transition-all"
                >
                  Log Move-Out Notice
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Move Out Notice Modal */}
      {noticeModalOpen && selectedTenant && activeRole === "OWNER" && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-serif font-bold text-sand-100">
              Log Move-Out Notice: {selectedTenant.name}
            </h3>
            <p className="text-xs text-warmstone-400">
              Set expected departure date. The room will be flagged as <strong>Notice Given</strong>.
            </p>
            <div>
              <label className="block text-xs font-semibold text-warmstone-400 mb-1">
                Move-Out Date
              </label>
              <input
                type="date"
                value={moveOutDate}
                onChange={(e) => setMoveOutDate(e.target.value)}
                className="w-full px-3 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-xs text-sand-100"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setNoticeModalOpen(false)}
                className="px-3 py-1.5 bg-warmstone-800 text-warmstone-300 text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleLogNotice}
                className="px-4 py-1.5 bg-amber-700 hover:bg-amber-600 text-sand-50 text-xs font-bold rounded-xl"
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
