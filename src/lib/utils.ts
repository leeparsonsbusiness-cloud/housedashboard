import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPhone(phone: string): string {
  const cleaned = ("" + phone).replace(/\D/g, "");
  const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
  if (match) {
    return `(${match[1]}) ${match[2]}-${match[3]}`;
  }
  return phone;
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "N/A";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getReliabilityBadgeMeta(badge: string) {
  switch (badge) {
    case "ON_TIME":
      return {
        label: "On-Time",
        color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
        dot: "bg-emerald-500",
        description: "Consistently pays on or before the 1st",
      };
    case "GRACE_PERIOD":
      return {
        label: "Grace Period",
        color: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
        dot: "bg-amber-500",
        description: "Pays within 5-day grace window",
      };
    case "CHRONIC_LATE":
      return {
        label: "Chronic Late",
        color: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
        dot: "bg-orange-500",
        description: "Frequent delays past the 5th (requires manual follow-up)",
      };
    case "DELINQUENT":
      return {
        label: "Delinquent",
        color: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
        dot: "bg-rose-500",
        description: "Past due > 10 days or active unpaid balance",
      };
    default:
      return {
        label: badge,
        color: "bg-slate-500/15 text-slate-700 dark:text-slate-400 border-slate-500/30",
        dot: "bg-slate-500",
        description: "Standard status",
      };
  }
}

export function getUrgencyBadgeMeta(urgency: string) {
  switch (urgency) {
    case "P1_EMERGENCY":
      return {
        label: "P1 Emergency",
        color: "bg-rose-600/15 text-rose-700 dark:text-rose-400 border-rose-600/30 font-semibold",
        badgeColor: "bg-rose-600 text-white",
        pulse: true,
      };
    case "P2_URGENT":
      return {
        label: "P2 Urgent",
        color: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
        badgeColor: "bg-amber-500 text-white",
        pulse: false,
      };
    case "P3_ROUTINE":
    default:
      return {
        label: "P3 Routine",
        color: "bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30",
        badgeColor: "bg-sky-500 text-white",
        pulse: false,
      };
  }
}

export function getScreeningBadgeMeta(badge: string, riskLevel?: string) {
  switch (badge) {
    case "VERIFIED":
      return {
        label: "Verified Clean",
        color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
        icon: "ShieldCheck",
      };
    case "FLAGGED":
      return {
        label: "Flagged Risk",
        color: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30 font-bold",
        icon: "AlertTriangle",
      };
    case "INCOMPLETE":
    default:
      return {
        label: "Incomplete / Review",
        color: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
        icon: "Clock",
      };
  }
}
