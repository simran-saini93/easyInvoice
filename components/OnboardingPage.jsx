"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { Building2, ChevronRight, ChevronLeft, AlertCircle, Upload, X, ImageIcon } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

// Uses code (USD, EUR) to match BusinessesPage and DB
const CURRENCIES = [
  { code: "USD", label: "USD — US Dollar" },
  { code: "EUR", label: "EUR — Euro" },
  { code: "GBP", label: "GBP — British Pound" },
  { code: "CAD", label: "CAD — Canadian Dollar" },
  { code: "AUD", label: "AUD — Australian Dollar" },
  { code: "BZD", label: "BZD — Belize Dollar" },
  { code: "INR", label: "INR — Indian Rupee" },
  { code: "JPY", label: "JPY — Japanese Yen" },
  { code: "SLL", label: "SLL — Sierra Leone Leone" },
  { code: "VND", label: "VND — Vietnamese Dong" },
  { code: "JOD", label: "JOD — Jordanian Dinar" },
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const inputClass = "w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600";
const labelClass = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2";

export default function OnboardingPage() {
  const router = useRouter();
  const { createBusiness, loading, error, clearError, user } = useAuthStore();
  const fileInputRef = useRef(null);

  const [step, setStep] = useState(1);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoStoragePath, setLogoStoragePath] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    currency: "USD",
    logo_type: "text",
    logo_text: "",
    logo_url: "",
    default_tax_rate: 0,
    default_discount_rate: 0,
  });

  const handleChange = (field, value) => {
    clearError();
    setUploadError("");
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");

    if (!ALLOWED_TYPES.includes(file.type)) { setUploadError("Only JPG, PNG, or WebP images are allowed."); return; }
    if (file.size > MAX_FILE_SIZE)           { setUploadError("Image must be under 5MB.");                   return; }

    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
    setUploading(true);

    try {
      const ext = file.name.split(".").pop();
      const filePath = `${user.id}/logo-${Date.now()}.${ext}`;
      if (logoStoragePath) await supabase.storage.from("logos").remove([logoStoragePath]);
      const { error: uploadErr } = await supabase.storage.from("logos").upload(filePath, file, { upsert: true });
      if (uploadErr) throw uploadErr;
      const { data } = supabase.storage.from("logos").getPublicUrl(filePath);
      setLogoStoragePath(filePath);
      setForm((prev) => ({ ...prev, logo_url: data.publicUrl }));
    } catch (err) {
      console.error("Logo upload error:", err);
      setUploadError("Upload failed. Please try again.");
      setLogoPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (logoStoragePath) {
      await supabase.storage.from("logos").remove([logoStoragePath]);
      setLogoStoragePath(null);
    }
    setLogoPreview(null);
    setForm((prev) => ({ ...prev, logo_url: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleNext = () => {
    if (!form.name.trim()) return;
    if (form.logo_type === "image" && uploading) return;
    setStep(2);
  };

  const handleSubmit = async () => {
    const result = await createBusiness({
      name:                  form.name,
      email:                 form.email,
      phone:                 form.phone,
      address:               form.address,
      currency:              form.currency, // code e.g. "USD"
      logo_type:             form.logo_type,
      logo_text:             form.logo_text || form.name,
      logo_url:              form.logo_url || null,
      default_tax_rate:      form.default_tax_rate,
      default_discount_rate: form.default_discount_rate,
    });
    if (result.success) router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <Building2 size={32} color="white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            {step === 1 ? "Set Up Your Business" : "Invoice Defaults"}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            {step === 1 ? "You can create multiple business profiles later." : "These can be changed anytime in settings."}
          </p>
        </div>

        <div className="flex items-center gap-2 justify-center mb-6">
          <div className={`h-1.5 w-10 rounded-full transition-all duration-300 ${step >= 1 ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"}`} />
          <div className={`h-1.5 w-10 rounded-full transition-all duration-300 ${step >= 2 ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"}`} />
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8">

          {error && (
            <div className="mb-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg flex items-start gap-3">
              <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* ── STEP 1 ── */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className={labelClass}>Business Name</label>
                <input type="text" value={form.name} onChange={(e) => handleChange("name", e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleNext()} placeholder="e.g. Acme Studio" autoFocus className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Email <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span></label>
                <input type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} placeholder="business@example.com" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Phone <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span></label>
                <input type="tel" value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} placeholder="+1 234 567 8900" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Address <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span></label>
                <textarea value={form.address} onChange={(e) => handleChange("address", e.target.value)} placeholder="123 Main St, City, Country" rows={2} className={`${inputClass} resize-none`} />
              </div>

              <div>
                <label className={labelClass}>Logo Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {["text", "image"].map((type) => (
                    <button key={type} onClick={() => handleChange("logo_type", type)}
                      className={`py-3 rounded-lg border text-sm font-medium transition-all ${form.logo_type === type ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}>
                      {type === "text" ? "Text Logo" : "Upload Image"}
                    </button>
                  ))}
                </div>
              </div>

              {form.logo_type === "text" && (
                <div>
                  <label className={labelClass}>Logo Text <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span></label>
                  <input type="text" value={form.logo_text} onChange={(e) => handleChange("logo_text", e.target.value)} placeholder={form.name || "ACME"} className={inputClass} />
                </div>
              )}

              {form.logo_type === "image" && (
                <div>
                  <label className={labelClass}>Logo Image</label>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileSelect} className="hidden" />
                  {uploadError && <div className="mb-3 text-sm text-red-600 dark:text-red-400 flex items-center gap-2"><AlertCircle size={16} /> {uploadError}</div>}
                  {logoPreview ? (
                    <div className="relative w-full h-36 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
                      <img src={logoPreview} alt="Logo preview" className="max-h-full max-w-full object-contain p-2" />
                      {uploading && (
                        <div className="absolute inset-0 bg-white/70 dark:bg-slate-900/70 flex items-center justify-center">
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                            <span className="text-xs text-slate-600 dark:text-slate-400">Uploading...</span>
                          </div>
                        </div>
                      )}
                      {!uploading && (
                        <button onClick={handleRemoveLogo} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-md transition-colors">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <button onClick={() => fileInputRef.current?.click()} className="w-full h-36 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50 dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-all flex flex-col items-center justify-center gap-2 group">
                      <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 flex items-center justify-center transition-colors">
                        <ImageIcon size={20} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Click to upload</p>
                        <p className="text-xs text-slate-400 dark:text-slate-600 mt-0.5">JPG, PNG, WebP — max 5MB</p>
                      </div>
                    </button>
                  )}
                  {logoPreview && !uploading && (
                    <button onClick={() => fileInputRef.current?.click()} className="mt-2 w-full py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center justify-center gap-2 transition-colors">
                      <Upload size={14} /> Change image
                    </button>
                  )}
                </div>
              )}

              <button onClick={handleNext} disabled={!form.name.trim() || uploading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white disabled:text-slate-400 font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20">
                {uploading
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Uploading...</>
                  : <>Continue <ChevronRight size={20} /></>}
              </button>
            </div>
          )}

          {/* ── STEP 2 ── */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className={labelClass}>Default Currency</label>
                <select value={form.currency} onChange={(e) => handleChange("currency", e.target.value)} className={inputClass}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white dark:bg-slate-900">{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Default Tax Rate (%)</label>
                <input type="number" min="0" max="100" step="0.1" value={form.default_tax_rate} onChange={(e) => handleChange("default_tax_rate", parseFloat(e.target.value) || 0)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Default Discount Rate (%)</label>
                <input type="number" min="0" max="100" step="0.1" value={form.default_discount_rate} onChange={(e) => handleChange("default_discount_rate", parseFloat(e.target.value) || 0)} className={inputClass} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors flex items-center justify-center gap-1">
                  <ChevronLeft size={18} /> Back
                </button>
                <button onClick={handleSubmit} disabled={loading} className="flex-[2] bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20">
                  {loading
                    ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <>Create Business <ChevronRight size={20} /></>}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-sm text-slate-500 dark:text-slate-500 mt-6">
          You can add more businesses and update these settings anytime.
        </p>
      </div>
    </div>
  );
}
  