"use client";

import React, { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { postSheetAction } from "@/lib/sheetsApi";
import {
  HiddenFieldKey,
  HIDDEN_FIELD_KEYS,
  HIDDEN_FIELD_LABELS,
  serializeHiddenFields,
  toggleHiddenField,
} from "@/lib/tenantVisibility";
import { FieldVisibilityToggle } from "./FieldVisibilityToggle";
import { PROPERTY_NAMES } from "@/lib/sheetTransforms";

interface AddTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProperty?: string;
  defaultRoom?: string;
}

const PROPERTIES = [...PROPERTY_NAMES];
const ROOMS = ["Room 1", "Room 2", "Room 3", "Room 4", "Room 5", "Room 6"];

export const AddTenantModal: React.FC<AddTenantModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultProperty = "VICTORY Valley Lodge",
  defaultRoom = "Room 1",
}) => {
  const [name, setName] = useState("");
  const [property, setProperty] = useState(defaultProperty);
  const [room, setRoom] = useState(defaultRoom);
  const [monthlyRent, setMonthlyRent] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [moveInDate, setMoveInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [leaseUrl, setLeaseUrl] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  // Default: nothing hidden — visible to Manager until Geo toggles off
  const [hiddenFields, setHiddenFields] = useState<HiddenFieldKey[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleVisibilityToggle = (key: HiddenFieldKey, hide: boolean) => {
    setHiddenFields((prev) => toggleHiddenField(prev, key, hide));
  };

  const reset = () => {
    setName("");
    setProperty(defaultProperty);
    setRoom(defaultRoom);
    setMonthlyRent("");
    setSecurityDeposit("");
    setMoveInDate(new Date().toISOString().slice(0, 10));
    setPhone("");
    setEmail("");
    setLeaseUrl("");
    setPrivateNotes("");
    setHiddenFields([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Resident name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await postSheetAction({
        action: "addTenant",
        name: name.trim(),
        property,
        room,
        monthlyRent: Number(monthlyRent) || 0,
        securityDeposit: Number(securityDeposit) || 0,
        moveInDate,
        phone: phone.trim(),
        email: email.trim(),
        leaseUrl: leaseUrl.trim(),
        privateNotes: privateNotes.trim(),
        hiddenFields: serializeHiddenFields(hiddenFields),
        status: "Active",
      });
      toast.success(`${name.trim()} added to live sheet.`);
      reset();
      onSuccess();
      onClose();
    } catch {
      toast.error("Failed to add tenant to Google Sheet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const FieldLabel = ({
    text,
    fieldKey,
  }: {
    text: string;
    fieldKey?: HiddenFieldKey;
  }) => (
    <div className="flex items-center justify-between mb-1">
      <label className="block font-semibold uppercase tracking-wider text-warmstone-400 text-[10px]">
        {text}
      </label>
      {fieldKey && (
        <FieldVisibilityToggle
          fieldKey={fieldKey}
          hidden={hiddenFields.includes(fieldKey)}
          onToggle={handleVisibilityToggle}
        />
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto modal-scroll p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between border-b border-warmstone-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-sand-100">Add Tenant</h2>
              <p className="text-xs text-warmstone-400 mt-0.5">
                Saves directly to the live Google Sheet. Use the eye toggles to hide fields from Manager.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-warmstone-400 hover:text-sand-100 rounded-xl hover:bg-warmstone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Privacy legend */}
        <div className="p-3 rounded-2xl bg-warmstone-950 border border-warmstone-800 text-[11px] text-warmstone-400 space-y-1.5">
          <p>
            <strong className="text-sand-200">Default:</strong> all fields are visible to Manager unless you toggle them off.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {HIDDEN_FIELD_KEYS.map((key) => (
              <span
                key={key}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] ${
                  hiddenFields.includes(key)
                    ? "border-terracotta-600/40 text-terracotta-500"
                    : "border-oasis-600/30 text-oasis-300"
                }`}
              >
                {HIDDEN_FIELD_LABELS[key]}
                <FieldVisibilityToggle
                  fieldKey={key}
                  hidden={hiddenFields.includes(key)}
                  onToggle={handleVisibilityToggle}
                />
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs font-sans">
          <div>
            <FieldLabel text="Resident Name *" />
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jessica Liu"
              className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel text="Property" />
              <select
                value={property}
                onChange={(e) => setProperty(e.target.value)}
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
              >
                {PROPERTIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel text="Room / Bed" />
              <select
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
              >
                {ROOMS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel text="Monthly Rent" fieldKey="monthlyRent" />
              <input
                type="number"
                min="0"
                step="0.01"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                placeholder="1150"
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
              />
            </div>
            <div>
              <FieldLabel text="Security Deposit" fieldKey="securityDeposit" />
              <input
                type="number"
                min="0"
                step="0.01"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                placeholder="1150"
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div>
            <FieldLabel text="Move-In Date" />
            <input
              type="date"
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel text="Phone" fieldKey="contactInfo" />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(818) 555-0199"
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
              />
            </div>
            <div>
              <FieldLabel text="Email" fieldKey="contactInfo" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div>
            <FieldLabel text="Lease Agreement Link / PDF URL" fieldKey="leaseUrl" />
            <input
              value={leaseUrl}
              onChange={(e) => setLeaseUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <FieldLabel text="Private Notes" fieldKey="privateNotes" />
            <textarea
              rows={3}
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder="Internal notes for Geo…"
              className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600"
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-warmstone-500 border border-dashed border-warmstone-800 rounded-xl px-3 py-2">
            <span>Payment History visibility for Manager</span>
            <FieldVisibilityToggle
              fieldKey="paymentHistory"
              hidden={hiddenFields.includes("paymentHistory")}
              onToggle={handleVisibilityToggle}
              compact={false}
            />
          </div>

          <div className="border-t border-warmstone-800 pt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-xs border border-amber-600/50 disabled:opacity-50"
            >
              {isSubmitting ? "Saving…" : "Add Tenant to Live Sheet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
