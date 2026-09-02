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
VICTORY Valley Lodge,Room 1,Marcus Vance,(818) 555-0192,m.vance@mediaworks.la,1150,2025-10-01,Paid,Quiet resident,Parents (818) 555-0199
VICTORY Valley Lodge,Room 2,Elena Rostova,(818) 555-0144,elena.r@animstudio.com,975,2025-11-01,Paid,Studio artist,Sibling (818) 555-0111
WEST's Bohemian USC Mansion,Room 1,Zachary Thorne,(818) 555-1102,zthorne@filmedit.la,1200,2026-01-15,Paid,Film editor,Father (818) 555-2233
WEST's Bohemian USC Mansion,Room 2,Brooke Adams,(818) 555-1144,badams@studiomedia.com,1050,2026-02-01,Not Paid,Coordinator,Emergency (818) 555-4455`;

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
    link.setAttribute("download", "bohemian_oasis_roster_template.csv");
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
      toast.error("Please select a CSV file or paste spreadsheet text.");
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
        toast.error(data.error || "Failed to import spreadsheet.");
      }
    } catch (e) {
      toast.error("Error uploading spreadsheet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-warmstone-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-600/40">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-serif font-bold text-sand-100 tracking-tight">
                Bulk Spreadsheet Roster Importer (Owner Tool)
              </h2>
              <p className="text-xs text-warmstone-400 mt-0.5">
                Upload spreadsheets to automatically sort and insert residents across VICTORY Valley Lodge & WEST's Bohemian USC Mansion.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-warmstone-400 hover:text-white rounded-xl hover:bg-warmstone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action strip: Download template */}
        <div className="bg-warmstone-950 p-4 rounded-2xl border border-warmstone-800 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-sand-100 font-serif">Need the CSV Template?</span>
            <p className="text-warmstone-400 text-[11px] mt-0.5">
              Includes columns for House, Room #, Resident Name, Phone, Email, Rent, and Move-In Date.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3.5 py-1.5 bg-warmstone-800 hover:bg-warmstone-700 text-sand-200 rounded-xl font-semibold flex items-center gap-1.5 shrink-0 transition-all border border-warmstone-700"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Download Template</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          {/* File Upload Box */}
          <div>
            <label className="block font-semibold uppercase text-warmstone-400 mb-1.5">
              1. Upload Spreadsheet / CSV File
            </label>
            <label className="border-2 border-dashed border-warmstone-700 hover:border-amber-600 bg-warmstone-950 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all">
              <Upload className="w-8 h-8 text-amber-500 mb-2" />
              <span className="font-bold text-sand-200">
                {selectedFile ? selectedFile.name : "Click or drag & drop .CSV spreadsheet"}
              </span>
              <span className="text-[11px] text-warmstone-500 mt-1">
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
            <label className="block font-semibold uppercase text-warmstone-400 mb-1.5">
              2. Or Paste Raw Spreadsheet Text
            </label>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="house,roomNumber,name,phone,email,monthlyRent,moveInDate..."
              className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-2xl text-xs text-sand-100 font-mono focus:outline-none"
            />
          </div>

          {/* Replace option checkbox */}
          <div className="p-3 bg-warmstone-950 rounded-2xl border border-warmstone-800 flex items-center gap-2.5">
            <input
              type="checkbox"
              id="replaceExisting"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="w-4 h-4 rounded text-amber-600 focus:ring-0 bg-warmstone-900 border-warmstone-700"
            />
            <label htmlFor="replaceExisting" className="text-warmstone-300 text-xs cursor-pointer">
              <strong className="text-sand-100">Clean Wipe Demo Data:</strong> Replace all current demo residents with this uploaded spreadsheet.
            </label>
          </div>

          {/* Footer buttons */}
          <div className="border-t border-warmstone-800 pt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-warmstone-800 text-warmstone-300 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (!selectedFile && !csvText.trim())}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-xs shadow-lg shadow-amber-950/60 border border-amber-600/40 disabled:opacity-50"
            >
              {isSubmitting ? "Importing & Sorting..." : "Import & Insert Data"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
