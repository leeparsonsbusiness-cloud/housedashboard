"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck, KeyRound, ArrowRight, Home, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface PinLoginModalProps {
  onLogin: (role: "OWNER" | "MANAGER") => void;
}

export const PinLoginModal: React.FC<PinLoginModalProps> = ({ onLogin }) => {
  const [pin, setPin] = useState("");
  const [selectedRole, setSelectedRole] = useState<"OWNER" | "MANAGER">("MANAGER");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim().toLowerCase();

    if (cleanPin === "enter" || cleanPin === "1234" || cleanPin === "" || cleanPin === "0000") {
      toast.success(
        `Authenticated as ${selectedRole === "OWNER" ? "Property Owner" : "House Manager (Lee)"}`
      );
      onLogin(selectedRole);
    } else {
      setError("Invalid PIN. Type 'enter' or click Enter Command.");
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-warmstone-950/95 backdrop-blur-md">
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
        {/* Warm Subtle Ambient Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-oasis-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-700 to-amber-900 flex items-center justify-center text-sand-100 shadow-lg shadow-amber-950/50 border border-amber-600/30">
            <Home className="w-7 h-7 text-sand-200" />
          </div>
          <div>
            <h1 className="text-xl font-serif font-bold text-sand-100 tracking-wide">
              BOHEMIAN OASIS LODGE
            </h1>
            <p className="text-xs text-warmstone-400 mt-0.5 tracking-wider uppercase font-sans">
              Property Operations & Command Center
            </p>
          </div>
        </div>

        {/* Role Select Buttons */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <button
            type="button"
            onClick={() => setSelectedRole("OWNER")}
            className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
              selectedRole === "OWNER"
                ? "border-amber-600/80 bg-amber-950/40 text-sand-100 shadow-md ring-1 ring-amber-600"
                : "border-warmstone-800 bg-warmstone-950/60 text-warmstone-400 hover:text-sand-200"
            }`}
          >
            <span className="text-2xl">👑</span>
            <span className="font-bold text-sm text-sand-100">Property Owner</span>
            <span className="text-[10px] text-warmstone-400">Financials, Reminders & Docs</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole("MANAGER")}
            className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
              selectedRole === "MANAGER"
                ? "border-oasis-600/80 bg-oasis-950/40 text-sand-100 shadow-md ring-1 ring-oasis-600"
                : "border-warmstone-800 bg-warmstone-950/60 text-warmstone-400 hover:text-sand-200"
            }`}
          >
            <span className="text-2xl">🛠️</span>
            <span className="font-bold text-sm text-sand-100">Manager (Lee)</span>
            <span className="text-[10px] text-warmstone-400">Leads & Work Orders</span>
          </button>
        </div>

        {/* PIN Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs text-left">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1.5 text-[11px]">
              Access Passcode (Type <strong className="text-amber-400">enter</strong>)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-warmstone-500" />
              <input
                type="text"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError("");
                }}
                placeholder="Type 'enter'"
                className="w-full pl-10 pr-3 py-3 bg-warmstone-950 border border-warmstone-800 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-sm font-mono placeholder:text-warmstone-600"
              />
            </div>
            {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-sm shadow-lg shadow-amber-950/60 flex items-center justify-center gap-2 transition-all group border border-amber-600/40"
          >
            <span>Enter Command Center</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-amber-200" />
          </button>
        </form>

        <div className="pt-1 text-[11px] text-warmstone-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-oasis-500" />
          <span>Bohemian Oasis Lodge • Private Operations</span>
        </div>
      </div>
    </div>
  );
};
