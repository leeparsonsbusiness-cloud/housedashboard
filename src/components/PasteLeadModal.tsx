"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  LEAD_PROPERTY_OPTIONS,
  LEAD_SOURCES,
  type AddLeadDraft,
  type LeadSource,
  canSubmitLead,
  inferLeadName,
  parseLeadPaste,
} from "@/lib/parseLeadPaste";

const SOURCE_LABELS: Record<LeadSource, string> = {
  PASTE: "Pasted note",
  EMAIL: "Email",
  SMS: "SMS",
  FACEBOOK: "Facebook",
  SPAREROOM: "SpareRoom",
  CRAIGSLIST: "Craigslist",
  AIRBNB: "Airbnb",
  SOCIAL: "Social",
  DIRECT: "Direct / website",
};

type FieldKey = "name" | "email" | "phone" | "propertyInterest" | "moveInDate" | "source";

interface PasteLeadModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (draft: AddLeadDraft) => Promise<boolean>;
}

const fieldClass =
  "w-full min-h-11 px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-base text-sand-100 focus:outline-none focus:border-amber-700";

export const PasteLeadModal: React.FC<PasteLeadModalProps> = ({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const [rawText, setRawText] = useState("");
  const [overrides, setOverrides] = useState<Partial<Record<FieldKey, string>>>({});

  const parsed = useMemo(() => parseLeadPaste(rawText), [rawText]);

  const name = overrides.name ?? parsed.fullName;
  const email = overrides.email ?? parsed.email;
  const phone = overrides.phone ?? parsed.phone;
  const propertyInterest = overrides.propertyInterest ?? parsed.propertyInterest;
  const moveInDate = overrides.moveInDate ?? parsed.moveInDate;
  const source = overrides.source ?? parsed.source;

  const savedName = inferLeadName({ name, email, phone, rawNotes: rawText });
  const ready = canSubmitLead({ name, email, phone, rawNotes: rawText });

  useEffect(() => {
    if (!isOpen) {
      setRawText("");
      setOverrides({});
      return;
    }
    const timer = window.setTimeout(() => pasteRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const setField = (key: FieldKey, value: string) => {
    setOverrides((prev) => ({ ...prev, [key]: value }));
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    const el = event.currentTarget;
    const start = el.selectionStart ?? rawText.length;
    const end = el.selectionEnd ?? rawText.length;
    const next = rawText.slice(0, start) + pasted + rawText.slice(end);
    const replacedMost =
      rawText.trim().length === 0 || pasted.trim().length >= Math.max(20, rawText.trim().length * 0.6);
    setRawText(next);
    if (replacedMost) setOverrides({});
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || isSubmitting) {
      toast.error("Paste a message, or add a name, email, or phone.");
      return;
    }
    const ok = await onSubmit({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      propertyInterest,
      moveInDate: moveInDate.trim(),
      source,
      rawNotes: rawText,
    });
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="paste-lead-title"
        className="bg-warmstone-900 border border-warmstone-700 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl max-h-[100dvh] sm:max-h-[92vh] flex flex-col shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 border-b border-warmstone-800">
          <div>
            <h3
              id="paste-lead-title"
              className="text-base font-serif font-bold text-sand-100 flex items-center gap-2"
            >
              <ClipboardPaste className="w-5 h-5 text-amber-400 shrink-0" />
              Add Lead
            </h3>
            <p className="text-[11px] text-warmstone-400 mt-1">
              Paste from email, Craigslist, SpareRoom, SMS, or Facebook. The full paste is saved as Raw Notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 text-warmstone-400 hover:text-sand-100 text-lg"
            aria-label="Close add lead"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5">
            <div>
              <label htmlFor="paste-lead-raw" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                Paste lead
              </label>
              <textarea
                id="paste-lead-raw"
                ref={pasteRef}
                rows={7}
                value={rawText}
                onChange={(event) => setRawText(event.target.value)}
                onPaste={handlePaste}
                placeholder={"Paste the whole message here.\n\nName: Jordan Hale\nEmail: jordan@email.com\nPhone: (818) 555-0199\nLooking at Fig House. Move-in June 15."}
                className={`${fieldClass} min-h-36 resize-y`}
              />
            </div>

            <p className="text-[11px] text-warmstone-400">
              {rawText.trim()
                ? "Check the fields below, then add the lead. Anything you change sticks."
                : "Or fill the fields yourself. A name, email, phone, or pasted message is enough."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="paste-lead-name" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Full Name
                </label>
                <input
                  id="paste-lead-name"
                  type="text"
                  value={name}
                  onChange={(event) => setField("name", event.target.value)}
                  placeholder="Not found — optional"
                  autoComplete="name"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="paste-lead-phone" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Phone
                </label>
                <input
                  id="paste-lead-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setField("phone", event.target.value)}
                  placeholder="(818) 555-0199"
                  autoComplete="tel"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="paste-lead-email" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Email
                </label>
                <input
                  id="paste-lead-email"
                  type="email"
                  value={email}
                  onChange={(event) => setField("email", event.target.value)}
                  placeholder="name@email.com"
                  autoComplete="email"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="paste-lead-movein" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Move-In Date
                </label>
                <input
                  id="paste-lead-movein"
                  type="text"
                  value={moveInDate}
                  onChange={(event) => setField("moveInDate", event.target.value)}
                  placeholder="June 15, ASAP…"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="paste-lead-property" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Property Interest
                </label>
                <select
                  id="paste-lead-property"
                  value={propertyInterest}
                  onChange={(event) => setField("propertyInterest", event.target.value)}
                  className={fieldClass}
                >
                  {LEAD_PROPERTY_OPTIONS.map((property) => (
                    <option key={property} value={property}>
                      {property}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="paste-lead-source" className="block text-[11px] font-semibold uppercase text-warmstone-400 mb-1">
                  Source
                </label>
                <select
                  id="paste-lead-source"
                  value={source}
                  onChange={(event) => setField("source", event.target.value)}
                  className={fieldClass}
                >
                  {LEAD_SOURCES.map((item) => (
                    <option key={item} value={item}>
                      {SOURCE_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {savedName && (
              <p className="text-[11px] text-sand-200 bg-warmstone-950 border border-warmstone-800 rounded-xl px-3 py-2">
                Saves as <span className="font-semibold text-amber-300">{savedName}</span>
                {name.trim() ? "" : " — type a name above if you know it."} Managers see the full paste in Raw Notes.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-4 sm:px-5 py-3 border-t border-warmstone-800 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!ready || isSubmitting}
              className="min-h-11 px-5 py-2 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 font-bold rounded-xl text-sm shadow-md disabled:opacity-50 inline-flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardPaste className="w-4 h-4" />}
              {isSubmitting ? "Adding…" : "Add to Pipeline"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
