"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, KeyRound, ArrowRight, Home, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AppRole,
  AuthSession,
  StaffProfile,
  getManagerDirectory,
  normalizePublicStaffRow,
  resolveLoginFromPin,
  sessionFromStaff,
  verifyOwnerPin,
} from "@/lib/auth";
import { fetchActiveStaff, verifyStaffPin } from "@/lib/sheetsApi";

// House + contact overlay for staff chips (Staff sheet holds name/role/color/PIN;
// house/phone live here until the Apps Script backend serves them).
const STAFF_DIRECTORY: Record<string, { house: string; phone: string; email: string }> = {
  "Lee": { house: "Victory House", phone: "440-714-4678", email: "leeparsonsbusiness@gmail.com" },
  "Brian Felton": { house: "Victory House", phone: "818-943-1914", email: "thebrianhustle@gmail.com" },
  "Saul Clicker": { house: "Fig House", phone: "", email: "iam.nonso@icloud.com" },
  "Latrell W": { house: "Fig House", phone: "904-574-5077", email: "latrellwhite003@gmail.com" },
  "Matt Sable": { house: "West Adams", phone: "(310) 995-7622", email: "sablesixx@gmail.com" },
  "Chenadu Nwoko": { house: "West Adams", phone: "872 - 294-4188", email: "chinejunwoko@gmail.com" },
  "Alanna Bryant": { house: "West Adams", phone: "323-492-2336", email: "alannabryant@gmail.com" },
  "Eric": { house: "Fig House", phone: "", email: "" },
};

interface PinLoginModalProps {
  onLogin: (session: AuthSession) => void;
  mode?: "login" | "elevate";
  onCancelElevate?: () => void;
}

export const PinLoginModal: React.FC<PinLoginModalProps> = ({
  onLogin,
  mode = "login",
  onCancelElevate,
}) => {
  const [pin, setPin] = useState("");
  const [selectedRole, setSelectedRole] = useState<AppRole>(
    mode === "elevate" ? "OWNER" : "MANAGER"
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [staffDirectory, setStaffDirectory] = useState<StaffProfile[]>([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [contactFor, setContactFor] = useState<string | null>(null);
  const isElevate = mode === "elevate";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStaffLoading(true);
      try {
        const rows = await fetchActiveStaff();
        if (cancelled) return;
        const normalized = rows
          .map((r, i) => normalizePublicStaffRow(r, i))
          .filter((s): s is StaffProfile => !!s && s.active !== false);
        if (normalized.length > 0) {
          setStaffDirectory(normalized);
        } else {
          // Fallback chips from env directory (managers only)
          setStaffDirectory(
            getManagerDirectory().map((m) => ({
              id: m.id,
              name: m.name,
              role: "MANAGER" as const,
              color: m.color,
              colorLabel: m.colorLabel,
              active: true,
            }))
          );
        }
      } catch {
        if (!cancelled) {
          setStaffDirectory(
            getManagerDirectory().map((m) => ({
              id: m.id,
              name: m.name,
              role: "MANAGER" as const,
              color: m.color,
              colorLabel: m.colorLabel,
              active: true,
            }))
          );
        }
      } finally {
        if (!cancelled) setStaffLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const managerChips = staffDirectory.filter((s) => s.role === "MANAGER");

  const finishLogin = (session: AuthSession, preferredRole?: AppRole) => {
    if (preferredRole && session.role !== preferredRole) {
      if (preferredRole === "OWNER") {
        setError("That PIN belongs to a Manager. Select Manager, or enter an Owner PIN.");
        return;
      }
      setError("That PIN is an Owner PIN. Select Geo's View, or enter a Manager PIN.");
      return;
    }

    if (isElevate && session.role !== "OWNER") {
      setError("Incorrect Owner PIN. Financials remain locked.");
      return;
    }

    if (session.role === "OWNER") {
      toast.success(
        `Owner access granted — ${session.staff?.name || "Geo"}'s View unlocked.`
      );
    } else {
      toast.success(`Authenticated as ${session.staff?.name || session.manager?.name || "Manager"}`);
    }
    onLogin(session);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim();
    if (!cleanPin) {
      setError("Enter your PIN.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Primary: match against active Staff rows in Google Sheets
      const result = await verifyStaffPin(cleanPin);
      if (result?.status === "success" && result.staff) {
        const staff = normalizePublicStaffRow(result.staff);
        if (staff) {
          finishLogin(sessionFromStaff(staff), isElevate ? "OWNER" : selectedRole);
          return;
        }
      }

      // Fallback: local env PINs if Staff tab / Apps Script is unavailable
      if (isElevate) {
        if (verifyOwnerPin(cleanPin)) {
          finishLogin(resolveLoginFromPin(cleanPin)!);
          return;
        }
        setError(
          result?.error ||
            "Incorrect Owner PIN. Financials remain locked."
        );
        return;
      }

      const fallback = resolveLoginFromPin(cleanPin);
      if (fallback) {
        finishLogin(fallback, selectedRole);
        return;
      }

      setError(result?.error || "Invalid or inactive PIN.");
    } catch {
      const fallback = resolveLoginFromPin(cleanPin);
      if (fallback) {
        if (isElevate && fallback.role !== "OWNER") {
          setError("Incorrect Owner PIN. Financials remain locked.");
        } else {
          finishLogin(fallback, isElevate ? "OWNER" : selectedRole);
        }
      } else {
        setError("Could not reach Staff directory. Check Apps Script deploy.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-warmstone-950/95 backdrop-blur-md safe-area-pad">
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-oasis-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-700 to-amber-900 flex items-center justify-center text-sand-100 shadow-lg shadow-amber-950/50 border border-amber-600/30">
            {isElevate ? (
              <Lock className="w-7 h-7 text-sand-200" />
            ) : (
              <Home className="w-7 h-7 text-sand-200" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-serif font-bold text-sand-100 tracking-wide">
              {isElevate ? "OWNER PIN REQUIRED" : "BOHEMIAN OASIS LODGE"}
            </h1>
            <p className="text-xs text-warmstone-400 mt-0.5 tracking-wider uppercase font-sans">
              {isElevate
                ? "Enter an Owner PIN from the Staff sheet"
                : "Staff directory · Property Operations"}
            </p>
          </div>
        </div>

        {!isElevate && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setSelectedRole("OWNER");
                setError("");
              }}
              className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                selectedRole === "OWNER"
                  ? "border-amber-600/80 bg-amber-950/40 text-sand-100 shadow-md ring-1 ring-amber-600"
                  : "border-warmstone-800 bg-warmstone-950/60 text-warmstone-400 hover:text-sand-200"
              }`}
            >
              <span className="text-2xl">👑</span>
              <span className="font-bold text-sm text-sand-100">Geo&apos;s View</span>
              <span className="text-[10px] text-warmstone-400">Financials, Reminders & Docs</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole("MANAGER");
                setError("");
              }}
              className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                selectedRole === "MANAGER"
                  ? "border-oasis-600/80 bg-oasis-950/40 text-sand-100 shadow-md ring-1 ring-oasis-600"
                  : "border-warmstone-800 bg-warmstone-950/60 text-warmstone-400 hover:text-sand-200"
              }`}
            >
              <span className="text-2xl">🛠️</span>
              <span className="font-bold text-sm text-sand-100">Manager</span>
              <span className="text-[10px] text-warmstone-400">Leads & Work Orders</span>
            </button>
          </div>
        )}

        {!isElevate && selectedRole === "MANAGER" && (
          <div className="flex flex-wrap justify-center gap-2 text-[10px] min-h-[28px]">
            {staffLoading ? (
              <span className="inline-flex items-center gap-1.5 text-warmstone-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                Loading Staff…
              </span>
            ) : managerChips.length === 0 ? (
              <span className="text-warmstone-500">No active managers in Staff sheet</span>
            ) : (
              managerChips.map((m) => {
                const dir = STAFF_DIRECTORY[m.name];
                const open = contactFor === m.id;
                return (
                  <span key={m.id} className="inline-flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setContactFor(open ? null : m.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-warmstone-700 bg-warmstone-950 text-warmstone-300 hover:border-warmstone-500 transition-colors"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: m.color }}
                      />
                      {m.name}{dir?.house ? ` · ${dir.house}` : ""}
                    </button>
                    {open && (
                      <span className="mt-1.5 block rounded-xl border border-warmstone-700 bg-warmstone-950 px-3 py-2 text-left text-[11px] leading-relaxed text-warmstone-300">
                        <span className="block font-bold text-sand-100">{m.name}</span>
                        {dir?.house && <span className="block">House: {dir.house}</span>}
                        {dir?.phone ? (
                          <a className="block text-amber-400" href={`tel:${dir.phone}`}>Call/Text: {dir.phone}</a>
                        ) : (
                          <span className="block text-warmstone-500">Phone: not on file</span>
                        )}
                        {(dir?.email || m.email) ? (
                          <a className="block text-amber-400 break-all" href={`mailto:${dir?.email || m.email}`}>{dir?.email || m.email}</a>
                        ) : (
                          <span className="block text-warmstone-500">Email: not on file</span>
                        )}
                      </span>
                    )}
                  </span>
                );
              })
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs text-left">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1.5 text-[11px]">
              {isElevate
                ? "Owner Access Passcode"
                : selectedRole === "OWNER"
                  ? "Owner PIN (Staff)"
                  : "Manager PIN (Staff)"}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-warmstone-500" />
              <input
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError("");
                }}
                placeholder={isElevate ? "Enter Owner PIN" : "Enter PIN"}
                disabled={isSubmitting}
                className="w-full pl-10 pr-3 py-3 bg-warmstone-950 border border-warmstone-800 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-sm font-mono placeholder:text-warmstone-600 tracking-widest disabled:opacity-60"
              />
            </div>
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-sm shadow-lg shadow-amber-950/60 flex items-center justify-center gap-2 transition-all group border border-amber-600/40 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking Staff…</span>
              </>
            ) : (
              <>
                <span>{isElevate ? "Unlock Geo's View" : "Enter Command Center"}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-amber-200" />
              </>
            )}
          </button>

          {isElevate && onCancelElevate && (
            <button
              type="button"
              onClick={onCancelElevate}
              className="w-full py-2.5 text-warmstone-400 hover:text-sand-200 text-xs font-semibold"
            >
              Stay in Manager view
            </button>
          )}
        </form>

        <div className="pt-1 text-[11px] text-warmstone-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-oasis-500" />
          <span>Staff PINs · Google Sheet · Active only</span>
        </div>
      </div>
    </div>
  );
};
