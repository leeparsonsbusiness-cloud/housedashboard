"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const SAMPLE_CSV = `house,roomNumber,name,phone,email,monthlyRent,moveInDate,paid,notes,emergencyContact
Victory House,Room 1,Marcus Vance,(818) 555-0192,m.vance@mediaworks.la,1150,2025-10-01,Paid,Quiet professional,Parents (818) 555-0199
Victory House,Room 2,Elena Rostova,(818) 555-0144,elena.r@animstudio.com,975,2025-11-01,Paid,Animator at studio,Sibling (818) 555-0111
West Adams House,Room 1,Zachary Thorne,(818) 555-1102,zthorne@filmedit.la,1200,2026-01-15,Paid,Film editor,Father (818) 555-2233
West Adams House,Room 2,Brooke Adams,(818) 555-1144,badams@studiomedia.com,1050,2026-02-01,Not Paid,Studio coordinator,Emergency (818) 555-4455`;

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [csvText, setCsvText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "coliving_tenants_roster_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV Template downloaded.");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !csvText.trim()) {
      toast.error("Please select a CSV file or paste CSV text.");
      return;
    }

    setIsSubmitting(true);
    try {
      let res;
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("replaceExisting", String(replaceExisting));
        res = await fetch("/api/import/tenants", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/import/tenants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csvText, replaceExisting }),
        });
      }

      const data = await res.json();
      if (res.ok) {
        toast.success(`🎉 ${data.message}`);
        onSuccess();
        onClose();
      } else {
        toast.error(data.error || "Failed to import CSV.");
      }
    } catch (e) {
      toast.error("Error uploading CSV.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Bulk Real Tenant CSV Importer
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Upload your real tenant roster spreadsheet to instantly populate all 42 rooms across Victory House & West Adams House.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action strip: Download template */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-white">Need the CSV Column Format?</span>
            <p className="text-slate-400 text-[11px] mt-0.5">
              Includes columns for House, Room #, Tenant Name, Phone, Email, Rent, and Move-In Date.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-semibold flex items-center gap-1.5 shrink-0 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download CSV Template</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* File Upload Box */}
          <div>
            <label className="block font-semibold uppercase text-slate-400 mb-1.5">
              1. Upload CSV File
            </label>
            <label className="border-2 border-dashed border-slate-700 hover:border-emerald-500 bg-slate-950 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all">
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
              <span className="font-bold text-slate-200">
                {selectedFile ? selectedFile.name : "Click or drag & drop .CSV spreadsheet"}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">
                Accepts .csv exported from Excel or Google Sheets
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Or Paste CSV text */}
          <div>
            <label className="block font-semibold uppercase text-slate-400 mb-1.5">
              2. Or Paste Raw CSV Text
            </label>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="house,roomNumber,name,phone,email,monthlyRent,moveInDate..."
              className="w-full p-3 bg-slate-950 border border-slate-700 rounded-2xl text-xs text-slate-200 font-mono focus:outline-none"
            />
          </div>

          {/* Replace option checkbox */}
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center gap-2.5">
            <input
              type="checkbox"
              id="replaceExisting"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-0 bg-slate-900 border-slate-700"
            />
            <label htmlFor="replaceExisting" className="text-slate-300 text-xs cursor-pointer">
              <strong className="text-white">Clean Wipe Demo Data:</strong> Replace all current demo tenants with this uploaded spreadsheet.
            </label>
          </div>

          {/* Footer buttons */}
          <div className="border-t border-slate-800 pt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (!selectedFile && !csvText.trim())}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-950/40 disabled:opacity-50"
            >
              {isSubmitting ? "Importing & Syncing..." : "Import Real Tenants"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
