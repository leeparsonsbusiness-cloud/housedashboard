"use client";

import React, { useState } from "react";
import {
  Radio,
  X,
  Zap,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Building,
  PhoneCall,
  Code2,
} from "lucide-react";
import { toast } from "sonner";

interface WebhookSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: any[];
  onSuccess: () => void;
}

const PRESETS = [
  {
    name: "Clean Healthcare Worker (Zillow)",
    source: "ZILLOW",
    applicantName: "Brianna Davis, RN",
    phone: "(216) 401-8842",
    email: "brianna.davis@clevelandclinic.org",
    message: "Hi, I am starting a travel nursing contract at Cleveland Clinic on Sept 15th. Is House 1 Room 304 still available?",
  },
  {
    name: "Burner VoIP Number (Craigslist)",
    source: "CRAIGSLIST",
    applicantName: "Rick 'Viper' Vance",
    phone: "(888) 555-0000",
    email: "temporary99@trashmail.com",
    message: "Need immediate move-in today cash in hand no paperwork.",
  },
  {
    name: "Civil Eviction Flag (Facebook)",
    source: "FACEBOOK",
    applicantName: "Brandon Evictson",
    phone: "(440) 555-1111",
    email: "brandon.e@gmail.com",
    message: "Looking for a furnished room in Lakewood ASAP. Can move this weekend.",
  },
];

export const WebhookSimulatorModal: React.FC<WebhookSimulatorModalProps> = ({
  isOpen,
  onClose,
  properties,
  onSuccess,
}) => {
  const [source, setSource] = useState<string>("ZILLOW");
  const [name, setName] = useState<string>("Brianna Davis, RN");
  const [phone, setPhone] = useState<string>("(216) 401-8842");
  const [email, setEmail] = useState<string>("brianna.davis@clevelandclinic.org");
  const [message, setMessage] = useState<string>(
    "Hi, I am starting a travel nursing contract at Cleveland Clinic on Sept 15th. Is House 1 Room 304 still available?"
  );
  const [propertyId, setPropertyId] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastResponse, setLastResponse] = useState<any | null>(null);

  if (!isOpen) return null;

  const loadPreset = (preset: typeof PRESETS[0]) => {
    setSource(preset.source);
    setName(preset.applicantName);
    setPhone(preset.phone);
    setEmail(preset.email);
    setMessage(preset.message);
  };

  const handleFireWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error("Applicant name and phone number are required.");
      return;
    }

    setIsLoading(true);
    setLastResponse(null);

    try {
      const res = await fetch("/api/webhooks/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          name,
          phone,
          email: email || undefined,
          message,
          propertyId: propertyId || undefined,
          autoScreen: true,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setLastResponse(data);
        toast.success(`Webhook ingested! Auto-responder SMS dispatched to ${phone}`);
        onSuccess();
      } else {
        toast.error(data.error || "Webhook failed to process.");
      }
    } catch (err) {
      toast.error("Error firing webhook request.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 relative animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Inbound Webhook & Auto-Responder Sandbox
              </h2>
              <p className="text-xs text-slate-400">
                POST /api/webhooks/leads with automated Lee hotline response & OSINT triage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Quick Test Scenarios
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PRESETS.map((p, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => loadPreset(p)}
                className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-xl text-left transition-all"
              >
                <div className="text-xs font-bold text-white truncate">{p.name}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{p.source} • {p.phone}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Webhook Payload Form */}
        <form onSubmit={handleFireWebhook} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Platform Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              >
                <option value="ZILLOW">Zillow Rentals</option>
                <option value="FACEBOOK">Facebook Marketplace</option>
                <option value="CRAIGSLIST">Craigslist Rooms & Shares</option>
                <option value="FURNISHED_FINDER">Furnished Finder</option>
                <option value="DIRECT">Direct Website / Text</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Target Property (Optional)
              </label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              >
                <option value="">Auto-Assign / General Inquiry</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Applicant Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Inbound Inquiry Message
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
              <span>Auto-response directs caller to Lee at <strong>(440) 714-4678</strong></span>
            </span>

            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-950/40 flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isLoading ? "Ingesting & Screening..." : "Fire Webhook Trigger"}</span>
            </button>
          </div>
        </form>

        {/* Live Response Box */}
        {lastResponse && (
          <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-500/40 space-y-3 text-xs animate-in fade-in">
            <div className="flex items-center justify-between text-emerald-400 font-bold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>200 OK — Inbound Webhook Processed Successfully</span>
              </span>
              <span className="text-[10px] text-slate-400">
                Lead ID: {lastResponse.lead?.id}
              </span>
            </div>

            {/* Auto-Responder Preview */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
              <div className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
                <span>📱 Dispatched SMS Auto-Response:</span>
              </div>
              <div className="p-2 bg-slate-950 rounded-lg text-slate-100 font-mono text-xs">
                {lastResponse.autoResponse?.content}
              </div>
            </div>

            {/* Automated OSINT Result */}
            {lastResponse.dossier && (
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                <div className="text-slate-400 text-[11px] font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                    <span>Automated Background OSINT Triage:</span>
                  </span>
                  <span
                    className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                      lastResponse.dossier.riskLevel === "HIGH"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    Risk Score: {lastResponse.dossier.riskScore}/100 ({lastResponse.dossier.riskLevel})
                  </span>
                </div>
                <div className="text-slate-300 text-[11px]">
                  Carrier: <strong>{lastResponse.dossier.phoneCarrier}</strong> ({lastResponse.dossier.lineType}) • NSOPW: {lastResponse.dossier.nsopwStatus} • Civil Courts: {lastResponse.dossier.civilCourtStatus}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
