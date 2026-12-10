"use client";

import React from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  HiddenFieldKey,
  HIDDEN_FIELD_LABELS,
} from "@/lib/tenantVisibility";

interface FieldVisibilityToggleProps {
  fieldKey: HiddenFieldKey;
  hidden: boolean;
  onToggle: (fieldKey: HiddenFieldKey, hide: boolean) => void;
  /** Compact icon-only next to a field label */
  compact?: boolean;
  disabled?: boolean;
}

export const FieldVisibilityToggle: React.FC<FieldVisibilityToggleProps> = ({
  fieldKey,
  hidden,
  onToggle,
  compact = true,
  disabled = false,
}) => {
  const label = HIDDEN_FIELD_LABELS[fieldKey];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle(fieldKey, !hidden);
      }}
      title={
        hidden
          ? `Hidden from Manager — click to show ${label}`
          : `Visible to Manager — click to hide ${label}`
      }
      className={`inline-flex items-center gap-1 rounded-lg border transition-all disabled:opacity-40 ${
        hidden
          ? "border-terracotta-600/40 bg-terracotta-700/10 text-terracotta-500"
          : "border-oasis-600/40 bg-oasis-950/40 text-oasis-300"
      } ${compact ? "p-1" : "px-2 py-1 text-[10px] font-semibold"}`}
    >
      {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      {!compact && <span>{hidden ? "Hidden" : "Visible"}</span>}
    </button>
  );
};
