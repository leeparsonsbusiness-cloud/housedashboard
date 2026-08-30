"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck, Building2, User, KeyRound, ArrowRight } from "lucide-react";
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

    // Accepted PINs: "enter", "1234", empty string on button press, or "0000"
    if (cleanPin === "enter" || cleanPin === "1234" || cleanPin === "" || cleanPin === "0000") {
      toast.success(
        `Authenticated as ${selectedRole === "OWNER" ? "Property Owner" : "House Manager (Lee)"}`
      );
      onLogin(selectedRole);
    } else {
      setError("Invalid PIN. Type 'enter' or click Enter Command Center.");
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 text-center relative">
        {/* Logo & Icon */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-900/40">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">
              Co-Living Command Center
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Secure Internal Access • Property Owner & Manager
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
                ? "border-amber-500/80 bg-amber-950/40 text-white shadow-md ring-1 ring-amber-500"
                : "border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl">👑</span>
            <span className="font-bold text-sm">Property Owner</span>
            <span className="text-[10px] text-slate-400">Financials & Roster</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole("MANAGER")}
            className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
              selectedRole === "MANAGER"
                ? "border-emerald-500/80 bg-emerald-950/40 text-white shadow-md ring-1 ring-emerald-500"
                : "border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl">🛠️</span>
            <span className="font-bold text-sm">Manager (Lee)</span>
            <span className="text-[10px] text-slate-400">Leads & Work Orders</span>
          </button>
        </div>

        {/* PIN Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs text-left">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1.5 text-[11px]">
              Access PIN (Type <strong className="text-emerald-400">enter</strong> or click button)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError("");
                }}
                placeholder="Type 'enter'"
                className="w-full pl-10 pr-3 py-3 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-blue-500 text-sm font-mono"
              />
            </div>
            {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm shadow-lg shadow-blue-950/40 flex items-center justify-center gap-2 transition-all group"
          >
            <span>Enter Command Center</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>

        <div className="pt-1 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Internal system • Zero public payment portals</span>
        </div>
      </div>
    </div>
  );
};
