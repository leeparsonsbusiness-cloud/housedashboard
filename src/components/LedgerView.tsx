"use client";

import React from "react";
import { ReceiptText, Construction } from "lucide-react";

interface LedgerViewProps {
  transactions?: any[];
  tenants?: any[];
  onOpenAssignPayment?: (transaction: any) => void;
  onRefresh?: () => void;
}

/** Payment tracking is disabled — Ledger shows a Coming Soon placeholder only. */
export const LedgerView: React.FC<LedgerViewProps> = () => {
  return (
    <div className="min-h-[50vh] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-warmstone-900 border border-warmstone-800 rounded-3xl p-8 sm:p-10 shadow-xl text-center space-y-5">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-warmstone-950 border border-warmstone-700 flex items-center justify-center">
          <ReceiptText className="w-8 h-8 text-amber-400" />
        </div>
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-amber-400/90">
            Owner tools
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-sand-100 tracking-tight">
            Payments &amp; Ledger — Coming Soon
          </h1>
          <p className="text-sm text-warmstone-400 leading-relaxed max-w-md mx-auto">
            Payment email parsing and ledger tracking are turned off for now. Rent
            collection and assignment tools will return here in a future update —
            the rest of the lodge command center stays fully live.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-warmstone-950 border border-warmstone-700 text-xs text-warmstone-300">
          <Construction className="w-3.5 h-3.5 text-amber-500" />
          Payments tab not synced · tracking disabled
        </div>
      </div>
    </div>
  );
};
