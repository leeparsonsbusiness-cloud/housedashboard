"use client";

import React, { useState } from "react";
import {
  CalendarCheck2,
  Plus,
  Trash2,
  Clock,
  Send,
  X,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import { postSheetAction } from "@/lib/sheetsApi";

interface MgmtReminder {
  id: string;
  title: string;
  description: string | null;
  frequency: string;
  dayOfWeek: string;
  targetEmail: string;
  isActive: boolean;
  lastSentAt: string | null;
  createdAt: string;
}

interface MgmtRemindersViewProps {
  reminders?: MgmtReminder[];
  onRefresh?: () => void;
}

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
  const [targetEmail, setTargetEmail] = useState("leeparsonsbusiness@gmail.com");

  const handleSendWeeklyEmail = async () => {
    setIsSending(true);
    try {
      await postSheetAction({
        action: "sendChecklistNow",
        targetEmail: "leeparsonsbusiness@gmail.com",
      });
      toast.success("Checklist email dispatch requested.");
      onRefresh?.();
    } catch (e) {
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

    try {
      await postSheetAction({
        action: "saveReminder",
        title: title.trim(),
        frequency,
        schedule: dayOfWeek,
        assignedEmail: targetEmail,
        description: description.trim() || undefined,
      });
      toast.success("Management duty added to live sheet.");
      setTitle("");
      setDescription("");
      setIsAddOpen(false);
      onRefresh?.();
    } catch (e) {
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
    } catch (e) {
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
    } catch (e) {
      toast.error("Failed to delete duty.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-800 rounded-3xl p-6 sm:p-7 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2 text-amber-500 font-serif font-bold text-xs uppercase tracking-widest">
            <CalendarCheck2 className="w-4 h-4" />
            <span>Geo&apos;s Command • Manager Reminders</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-sand-100 tracking-tight">
            Weekly Manager Duties & Automated Reminders
          </h1>
          <p className="text-xs text-warmstone-400 max-w-2xl leading-relaxed">
            Live sheet duties automatically dispatch via email to House Managers at{" "}
            <strong className="text-sand-200">{targetEmail}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 z-10">
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-4 py-2.5 bg-warmstone-800 hover:bg-warmstone-750 text-sand-200 border border-warmstone-700 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add New Duty</span>
          </button>

          <button
            onClick={handleSendWeeklyEmail}
            disabled={isSending}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 border border-amber-600/50 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-amber-950/60 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5 text-amber-200" />
            <span>{isSending ? "Dispatching..." : "Send Checklist Email to Manager Now"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-warmstone-400">
            Active Operating Duties ({reminders.filter((r) => r.isActive).length} Scheduled)
          </h2>
          <span className="text-xs text-warmstone-500">
            Target Manager Email: <strong className="text-sand-300">{targetEmail}</strong>
          </span>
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
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                  reminder.isActive
                    ? "bg-warmstone-900/90 border-warmstone-800 shadow-md hover:border-amber-700/60"
                    : "bg-warmstone-950/40 border-warmstone-900 opacity-60"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                          reminder.isActive
                            ? "bg-amber-950/60 text-amber-400 border border-amber-600/40"
                            : "bg-warmstone-800 text-warmstone-500"
                        }`}
                      >
                        <CalendarCheck2 className="w-4 h-4" />
                      </div>
                      <h3 className="font-serif font-bold text-sand-100 text-sm leading-snug">
                        {reminder.title}
                      </h3>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-oasis-950/60 text-oasis-300 border border-oasis-600/40 uppercase">
                      {reminder.frequency} • {reminder.dayOfWeek}
                    </span>
                  </div>

                  {reminder.description && (
                    <p className="text-xs text-warmstone-400 leading-relaxed pl-10">
                      {reminder.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-warmstone-800/80 flex items-center justify-between text-xs text-warmstone-500">
                  <div className="flex items-center gap-2 text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-warmstone-600" />
                    <span>
                      {reminder.lastSentAt
                        ? `Last dispatched: ${formatDate(reminder.lastSentAt)}`
                        : "Scheduled weekly"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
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
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-warmstone-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40 flex items-center justify-center font-bold">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-serif font-bold text-sand-100">
                    Add Management Duty
                  </h2>
                  <p className="text-xs text-warmstone-400 mt-0.5">
                    Saves permanently to the live Google Sheet reminders tab.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 text-warmstone-400 hover:text-white rounded-xl hover:bg-warmstone-800"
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
                  Task Details & Instructions (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Check paper towels, refill dish soap, test kitchen sink disposal..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3 py-2.5 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                  >
                    <option value="WEEKLY">Weekly</option>
                    <option value="BIWEEKLY">Every 2 Weeks</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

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
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-warmstone-400 mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  className="w-full px-3.5 py-2 bg-warmstone-950 border border-warmstone-700 rounded-xl text-sand-100 focus:outline-none focus:border-amber-600 text-xs"
                />
              </div>

              <div className="border-t border-warmstone-800 pt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-700 hover:bg-amber-600 text-sand-50 font-bold rounded-xl text-xs shadow-lg shadow-amber-950/50"
                >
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
