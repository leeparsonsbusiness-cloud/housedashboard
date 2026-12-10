"use client";

import React, { useMemo, useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  csvRowToTenantPayload,
  parseCsvText,
  postSheetAction,
} from "@/lib/sheetsApi";

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const SAMPLE_CSV = `Property,Room,Resident Name,Phone,Email,Monthly Rent,Move-In Date,Status,Confidential Notes,Emergency Contact
VICTORY Valley Lodge,Room 1,Marcus Vance,(818) 555-0192,m.vance@mediaworks.la,1150,2025-10-01,Active,Quiet resident,Parents (818) 555-0199
VICTORY Valley Lodge,Room 2,Elena Rostova,(818) 555-0144,elena.r@animstudio.com,975,2025-11-01,Active,Studio artist,Sibling (818) 555-0111
WEST's Bohemian USC Mansion,Room 1,Zachary Thorne,(818) 555-1102,zthorne@filmedit.la,1200,2026-01-15,Active,Film editor,Father (818) 555-2233
WEST's Bohemian USC Mansion,Room 2,Brooke Adams,(818) 555-1144,badams@studiomedia.com,1050,2026-02-01,Active,Coordinator,Emergency (818) 555-4455
Fig House,Room 1,Sofia Reyes,(323) 555-0188,sofia.r@design.co,1100,2026-03-01,Active,Designer,Sister (323) 555-0190`;

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [csvText, setCsvText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileText, setFileText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sourceText = fileText.trim() || csvText.trim();
  const previewRows = useMemo(() => {
    if (!sourceText) return [] as Record<string, unknown>[];
    try {
      return parseCsvText(sourceText).map(csvRowToTenantPayload);
    } catch {
      return [];
    }
  }, [sourceText]);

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const text = await file.text();
    setFileText(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceText) {
      toast.error("Please select a CSV file or paste spreadsheet text.");
      return;
    }
    if (previewRows.length === 0) {
      toast.error("No valid tenant rows found in the spreadsheet.");
      return;
    }

    setIsSubmitting(true);
    try {
      await postSheetAction({
        action: "bulkImportTenants",
        tenants: previewRows,
      });
      toast.success(`Imported ${previewRows.length} tenants to live Google Sheet.`);
      onSuccess();
      onClose();
      setCsvText("");
      setFileText("");
      setSelectedFile(null);
    } catch (err) {
      toast.error("Error uploading spreadsheet to live sheet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-warmstone-900 border border-warmstone-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5">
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
                Parses locally, then permanently saves tenants to the live Google Sheet.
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

        <div className="bg-warmstone-950 p-4 rounded-2xl border border-warmstone-800 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-sand-100 font-serif">Need the CSV Template?</span>
            <p className="text-warmstone-400 text-[11px] mt-0.5">
              Includes Property, Room, Resident Name, Phone, Email, Rent, and Move-In Date.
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

          <div>
            <label className="block font-semibold uppercase text-warmstone-400 mb-1.5">
              2. Or Paste Raw Spreadsheet Text
            </label>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Property,Room,Resident Name,Phone,Email,Monthly Rent,Move-In Date..."
              className="w-full p-3 bg-warmstone-950 border border-warmstone-700 rounded-2xl text-xs text-sand-100 font-mono focus:outline-none"
            />
          </div>

          {previewRows.length > 0 && (
            <div className="bg-warmstone-950 border border-warmstone-800 rounded-2xl p-3 space-y-2">
              <div className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                Preview · {previewRows.length} tenant{previewRows.length === 1 ? "" : "s"} ready to import
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {previewRows.slice(0, 12).map((row, i) => (
                  <div
                    key={i}
                    className="text-[11px] text-warmstone-300 flex flex-wrap gap-x-3 gap-y-0.5 border-b border-warmstone-900 pb-1"
                  >
                    <span className="text-sand-100 font-semibold">
                      {String(row["Resident Name"] || "—")}
                    </span>
                    <span>{String(row.Property || "")}</span>
                    <span>{String(row.Room || "")}</span>
                    <span className="font-mono">${String(row["Monthly Rent"] || 0)}</span>
                  </div>
                ))}
                {previewRows.length > 12 && (
                  <div className="text-[10px] text-warmstone-500 italic">
                    +{previewRows.length - 12} more rows…
                  </div>
                )}
              </div>
            </div>
          )}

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
              disabled={isSubmitting || previewRows.length === 0}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-sand-50 font-bold rounded-xl text-xs shadow-lg shadow-amber-950/60 border border-amber-600/40 disabled:opacity-50"
            >
              {isSubmitting ? "Importing to Live Sheet..." : "Import & Sync to Google Sheet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
