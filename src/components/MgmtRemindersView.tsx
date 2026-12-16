"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  Plus,
  Trash2,
  Clock,
  Send,
  X,
  Calendar,
  Loader2,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import { fetchActiveStaff, postSheetAction } from "@/lib/sheetsApi";

interface MgmtReminder {
  id: string;
  title: string;
  description: string | null;
  frequency: string;
  dayOfWeek: string;
  timeOfDay?: string;
  targetEmail: string;
  isActive: boolean;
  lastSentAt: string | null;
  createdAt: string;
}

interface MgmtRemindersViewProps {
  reminders?: MgmtReminder[];
  onRefresh?: () => void;
}

const FALLBACK_MANAGER_EMAILS: { name: string; email: string }[] = [
  { name: "Lee", email: "leeparsonsbusiness@gmail.com" },
  { name: "Lodge Ops", email: "bohemianoasislodge@gmail.com" },
];

const TIME_OPTIONS = [
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
];

export const MgmtRemindersView: React.FC<MgmtRemindersViewProps> = ({
  reminders = [],
  onRefresh,
}) => {
  const [isSending, setIsSending] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("WEEKLY");
  const [dayOfWeek, setDayOfWeek] = useState("MONDAY");
  const [timeOfDay, setTimeOfDay] = useState("09:00");
  const [selectedEmails, setSelectedEmails] = useState<string[]>([
    "leeparsonsbusiness@gmail.com",
  ]);
  const [customEmail, setCustomEmail] = useState("");
  const [emailOptions, setEmailOptions] = useState(FALLBACK_MANAGER_EMAILS);
  const [emailMenuOpen, setEmailMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const staff = await fetchActiveStaff();
        if (cancelled) return;
        const fromSheet = staff
          .map((s: any) => ({
            name: String(s.name || "Staff"),
            email: String(s.email || "").trim(),
          }))
          .filter((s: { email: string }) => !!s.email);
        const merged = [...FALLBACK_MANAGER_EMAILS];
        fromSheet.forEach((s: { name: string; email: string }) => {
          if (!merged.some((m) => m.email.toLowerCase() === s.email.toLowerCase())) {
            merged.push(s);
          }
        });
        setEmailOptions(merged);
        // Default: every manager gets Geo's reminders unless he unchecks them
        setSelectedEmails(merged.map((m) => m.email));
      } catch {
        /* keep fallbacks */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedLabel = useMemo(() => {
    if (selectedEmails.length === 0) return "Select recipients…";
    if (selectedEmails.length === 1) return selectedEmails[0];
    return `${selectedEmails.length} recipients selected`;
  }, [selectedEmails]);

  const toggleEmail = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const addCustomEmail = () => {
    const clean = customEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      toast.error("Enter a valid email.");
      return;
    }
    if (!selectedEmails.includes(clean)) {
      setSelectedEmails((prev) => [...prev, clean]);
    }
    if (!emailOptions.some((o) => o.email.toLowerCase() === clean)) {
      setEmailOptions((prev) => [...prev, { name: clean.split("@")[0], email: clean }]);
    }
    setCustomEmail("");
  };

  const handleSendWeeklyEmail = async () => {
    setIsSending(true);
    try {
      await postSheetAction({
        action: "sendChecklistNow",
        targetEmail: selectedEmails.join(", ") || "leeparsonsbusiness@gmail.com",
      });
      toast.success("Checklist email dispatch requested.");
      onRefresh?.();
    } catch {
      toast.error("Error sending management reminder email.");
    } finally {
      setIsSending(false);
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a duty title.");
      return;
    }
    if (selectedEmails.length === 0) {
      toast.error("Select at least one recipient email.");
      return;
    }

    const schedule =
      frequency === "DAILY" ? timeOfDay : `${dayOfWeek}${timeOfDay ? ` @ ${timeOfDay}` : ""}`;

    try {
      await postSheetAction({
        action: "saveReminder",
        title: title.trim(),
        frequency,
        schedule,
        timeOfDay,
        assignedEmail: selectedEmails.join(", "),
        description: description.trim() || undefined,
      });
      toast.success("Management duty added to live sheet.");
      setTitle("");
      setDescription("");
      setFrequency("WEEKLY");
      setDayOfWeek("MONDAY");
      setTimeOfDay("09:00");
      setIsAddOpen(false);
      onRefresh?.();
    } catch {
      toast.error("Error creating management duty.");
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await postSheetAction({
        action: "toggleReminder",
        id,
        active: !currentStatus,
      });
      toast.success(!currentStatus ? "Duty activated." : "Duty paused.");
      onRefresh?.();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await postSheetAction({
        action: "deleteReminder",
        id,
      });
      toast.success("Duty removed.");
      onRefresh?.();
    } catch {
      toast.error("Failed to delete duty.");
    }
  };

  const resetAndClose = () => {
    setIsAddOpen(false);
    setEmailMenuOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-5 sm:p-7 shadow-xl flex flex-col gap-4 relative overflow-hidden">
        <div className="space-y-1.5 z-10 min-w-0">
          <div className="flex items-center gap-2 text-amber-500 font-serif font-bold text-xs uppercase tracking-widest">
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
            <span>Geo&apos;s Command • Manager Reminders</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Manager Duties & Automated Reminders
          </h1>
          <p className="text-xs text-warmstone-400 max-w-2xl leading-relaxed">
            Duties dispatch to one or more manager emails on a weekly or daily schedule.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 z-10">
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-4 py-2.5 bg-warmstone-800 hover:bg-warmstone-750 text-sand-200 border border-warmstone-700 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add New Duty</span>
          </button>

          <button
            onClick={handleSendWeeklyEmail}
            disabled={isSending}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-950/60 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span className="text-center">
              {isSending ? "Dispatching..." : "Send Checklist Email Now"}
            </span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-warmstone-400">
            Active Operating Duties ({reminders.filter((r) => r.isActive).length} Scheduled)
          </h2>
        </div>

        {reminders.length === 0 ? (
          <div className="p-8 bg-warmstone-900/60 rounded-3xl border border-dashed border-warmstone-800 text-center text-xs text-warmstone-500 space-y-2">
            <Calendar className="w-8 h-8 mx-auto text-warmstone-600" />
            <p>No management duties configured yet. Click &quot;Add New Duty&quot; above to create one.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between space-y-4 min-w-0 ${
                  reminder.isActive
                    ? "bg-warmstone-900/90 border-warmstone-800 shadow-md hover:border-amber-700/60"
                    : "bg-warmstone-950/40 border-warmstone-900 opacity-60"
                }`}
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 shrink-0 rounded-xl flex items-center justify-center font-bold text-xs ${
                          reminder.isActive
                            ? "bg-amber-950/60 text-amber-400 border border-amber-600/40"
                            : "bg-warmstone-800 text-warmstone-500"
                        }`}
                      >
                        <CalendarCheck2 className="w-4 h-4" />
                      </div>
                      <h3 className="font-serif font-bold text-sand-100 text-sm leading-snug truncate">
                        {reminder.title}
                      </h3>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-oasis-950/60 text-oasis-300 border border-oasis-600/40 uppercase shrink-0">
                      {reminder.frequency}
                      {reminder.timeOfDay ? ` · ${reminder.timeOfDay}` : ""}
                      {reminder.frequency !== "DAILY" ? ` · ${reminder.dayOfWeek}` : ""}
                    </span>
                  </div>

                  {reminder.description && (
                    <p className="text-xs text-warmstone-400 leading-relaxed pl-10">
                      {reminder.description}
                    </p>
                  )}
                  <p className="text-[10px] text-warmstone-500 pl-10 break-all">
                    To: {reminder.targetEmail}
                  </p>
                </div>

                <div className="pt-3 border-t border-warmstone-800/80 flex items-center justify-between gap-2 text-xs text-warmstone-500">
                  <div className="flex items-center gap-2 text-[11px] min-w-0">
                    <Clock className="w-3.5 h-3.5 text-warmstone-600 shrink-0" />
                    <span className="truncate">
                      {reminder.lastSentAt
                        ? `Last: ${formatDate(reminder.lastSentAt)}`
                        : reminder.frequency === "DAILY"
                          ? `Daily at ${reminder.timeOfDay || "09:00"}`
                          : "Scheduled"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleActive(reminder.id, reminder.isActive)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        reminder.isActive
                          ? "bg-warmstone-800 text-warmstone-300 border-warmstone-700 hover:text-white"
                          : "bg-amber-950/40 text-amber-400 border-amber-600/30"
                      }`}
                    >
                      {reminder.isActive ? "Pause" : "Activate"}
                    </button>

                    <button
                      onClick={() => handleDelete(reminder.id)}
                      className="p-1 text-warmstone-600 hover:text-rose-400 rounded-lg hover:bg-warmstone-800 transition-colors"
                      title="Delete duty"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-60 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl space-y-5 safe-area-pad">
            <div className="flex items-start justify-between border-b border-warmstone-800 pb-4 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 shrink-0 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center font-bold">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-serif font-bold text-sand-100">
                    Add Management Duty
                  </h2>
                  <p className="text-xs text-warmstone-400 mt-0.5">
                    Saves to the live Google Sheet reminders tab.
                  </p>
                </div>
              </div>
              <button
                onClick={resetAndClose}
                className="p-1.5 text-warmstone-400 hover:text-white rounded-xl hover:bg-warmstone-800 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReminder} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                  Duty Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekly Kitchen Deep Clean & Supply Restock"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                  Task Details (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Check paper towels, refill dish soap..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="BIWEEKLY">Every 2 Weeks</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                    Time of Day
                  </label>
                  <select
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value)}
                    className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {frequency !== "DAILY" && (
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                    Day of Week
                  </label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                  >
                    <option value="MONDAY">Monday</option>
                    <option value="TUESDAY">Tuesday</option>
                    <option value="WEDNESDAY">Wednesday</option>
                    <option value="THURSDAY">Thursday</option>
                    <option value="FRIDAY">Friday</option>
                    <option value="SATURDAY">Saturday</option>
                    <option value="SUNDAY">Sunday</option>
                  </select>
                </div>
              )}

              <div className="relative">
                <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                  Recipients (multi-select)
                </label>
                <button
                  type="button"
                  onClick={() => setEmailMenuOpen((v) => !v)}
                  className="w-full px-3.5 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 text-left text-xs flex items-center justify-between gap-2"
                >
                  <span className="truncate">{selectedLabel}</span>
                  <span className="text-warmstone-500 shrink-0">{emailMenuOpen ? "▴" : "▾"}</span>
                </button>

                {emailMenuOpen && (
                  <div className="mt-2 w-full bg-warmstone-950 border border-warmstone-700 rounded-xl shadow-xl overflow-hidden">
                    <div className="max-h-44 overflow-y-auto divide-y divide-warmstone-800">
                      {emailOptions.map((opt) => {
                        const selected = selectedEmails.includes(opt.email);
                        return (
                          <button
                            key={opt.email}
                            type="button"
                            onClick={() => toggleEmail(opt.email)}
                            className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-warmstone-900"
                          >
                            <span className="min-w-0">
                              <span className="block text-sand-100 font-semibold truncate">
                                {opt.name}
                              </span>
                              <span className="block text-[10px] text-warmstone-400 truncate">
                                {opt.email}
                              </span>
                            </span>
                            {selected && <Check className="w-4 h-4 text-oasis-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="p-2 border-t border-warmstone-800 flex gap-2">
                      <input
                        type="email"
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        placeholder="Add another email…"
                        className="flex-1 min-w-0 px-2.5 py-2 bg-warmstone-900 border border-warmstone-700 rounded-lg text-sand-100 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addCustomEmail}
                        className="px-3 py-2 bg-warmstone-800 text-sand-100 rounded-lg text-xs font-semibold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {selectedEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedEmails.map((email) => (
                      <button
                        key={email}
                        type="button"
                        onClick={() => toggleEmail(email)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-950/40 text-amber-200 border border-amber-700/40 text-[10px] max-w-full"
                      >
                        <span className="truncate">{email}</span>
                        <X className="w-3 h-3 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-warmstone-800 pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2.5 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-700 hover:bg-amber-600 text-sand-50 font-bold rounded-xl text-xs shadow-lg shadow-amber-950/50 flex items-center justify-center gap-2"
                >
                  <Loader2 className="w-3.5 h-3.5 hidden" />
                  Save Management Duty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
