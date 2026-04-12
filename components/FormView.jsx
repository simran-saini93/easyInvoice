"use client";

import React, { useRef } from "react";
import {
  Plus,
  Trash2,
  ArrowRight,
  Image as ImageIcon,
  Type,
  Upload,
  X,
  Calendar,
  Briefcase,
  User,
  FileText,
  Settings,
  CheckSquare,
  Square,
  List,
  ChevronDown,
} from "lucide-react";

import { useInvoiceStore } from "@/store/useInvoiceStore";
import { translations } from "@/lib/i18n";

import InputGroup from "./form/InputGroup";
import SectionTitle from "./form/SectionTitle";
import ClientSelectDropdown from "@/components/ClientSelectDropdown";
import ServiceSelectDropdown from "@/components/ServiceSelectDropdown";
import RichTextEditor from "@/components/RichTextEditor";


export default function FormView() {
  const fileInputRef = useRef(null);

  const lang = useInvoiceStore((s) => s.lang);
  const t = (k) => translations[lang]?.[k] || k;

  const invoiceData = useInvoiceStore((s) => s.invoiceData);
  const currency = useInvoiceStore((s) => s.currency);

  const updateInvoiceField = useInvoiceStore((s) => s.updateInvoiceField);
  const updatePartyField = useInvoiceStore((s) => s.updatePartyField);
  const updateLogo = useInvoiceStore((s) => s.updateLogo);

  const savedServices = useInvoiceStore((s) => s.savedServices);
  const addItem = useInvoiceStore((s) => s.addItem);
  const deleteItem = useInvoiceStore((s) => s.deleteItem);
  const updateItem = useInvoiceStore((s) => s.updateItem);

  const generateInvoice = useInvoiceStore((s) => s.generateInvoice);
  const clearErrors = useInvoiceStore((s) => s.clearErrors);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // lightweight size check
    if (file.size > 2 * 1024 * 1024) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      updateLogo("image", reader.result);
      updateLogo("type", "image");
      clearErrors();
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Branding / Logo */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={ImageIcon} title={t("logoBranding")} />

        <div className="flex gap-4 mb-4">
          <button
            onClick={() => {
              updateLogo("type", "text");
              clearErrors();
            }}
            className={[
              "flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-colors",
              invoiceData.logo.type === "text"
                ? "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400"
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700",
            ].join(" ")}
          >
            <Type size={16} /> {t("textLogo")}
          </button>

          <button
            onClick={() => {
              updateLogo("type", "image");
              clearErrors();
            }}
            className={[
              "flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-colors",
              invoiceData.logo.type === "image"
                ? "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400"
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700",
            ].join(" ")}
          >
            <ImageIcon size={16} /> {t("imageLogo")}
          </button>
        </div>

        {invoiceData.logo.type === "text" && (
          <InputGroup
            label={t("textLogo")}
            value={invoiceData.logo.text}
            onChange={(v) => updateLogo("text", v)}
            placeholder={t("logoTextPlaceholder")}
            errorKey="logo.text"
          />
        )}

        {invoiceData.logo.type === "image" && (
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-6 text-center hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors relative">
            {invoiceData.logo.image ? (
              <div className="relative inline-block group">
                <img src={invoiceData.logo.image} alt="Logo Preview" className="h-20 object-contain mx-auto" />
                <button
                  onClick={() => updateLogo("image", null)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer">
                <Upload className="mx-auto text-slate-400 mb-2" size={24} />
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{t("uploadLogo")}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{t("uploadFormat")}</p>
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </div>
        )}
      </div>

      {/* Header Info */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={Calendar} title={t("invoiceDetails")} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputGroup
            label={t("invoiceNumber")}
            value={invoiceData.invoiceNumber}
            onChange={(v) => updateInvoiceField("invoiceNumber", v)}
            placeholder="INV-001"
            errorKey="invoiceNumber"
          />
          <InputGroup
            label={t("date")}
            type="date"
            value={invoiceData.date}
            onChange={(v) => updateInvoiceField("date", v)}
            errorKey="date"
          />
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 transition-colors">
          <button
            onClick={() => updateInvoiceField("showDueDate", !invoiceData.showDueDate)}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {invoiceData.showDueDate ? (
              <CheckSquare className="text-blue-600 dark:text-blue-400" size={20} />
            ) : (
              <Square className="text-slate-400 dark:text-slate-500" size={20} />
            )}
            {t("addDueDate")}
          </button>

          {invoiceData.showDueDate && (
            <div className="mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <InputGroup
                label={t("dueDate")}
                type="date"
                value={invoiceData.dueDate}
                onChange={(v) => updateInvoiceField("dueDate", v)}
                errorKey="dueDate"
              />
            </div>
          )}
        </div>
      </div>

      {/* From */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={Briefcase} title={t("from")} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputGroup
            label={t("businessName")}
            value={invoiceData.from.name}
            onChange={(v) => updatePartyField("from", "name", v)}
            placeholder={t("businessPlaceholder")}
            errorKey="from.name"
          />
          <InputGroup
            label={t("email")}
            type="email"
            value={invoiceData.from.email}
            onChange={(v) => updatePartyField("from", "email", v)}
            placeholder={t("emailPlaceholder")}
            errorKey="from.email"
          />
          <InputGroup
            label={t("phone")}
            value={invoiceData.from.phone}
            onChange={(v) => updatePartyField("from", "phone", v)}
            placeholder={t("phonePlaceholder")}
          />
          <InputGroup
            label={t("address")}
            value={invoiceData.from.address}
            onChange={(v) => updatePartyField("from", "address", v)}
            placeholder={t("addressPlaceholder")}
          />
        </div>
      </div>

      {/* To - Added Business Name & Customer ID */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={User} title={t("billTo")} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ClientSelectDropdown />
          <InputGroup
            label={t("clientName")}
            value={invoiceData.to.name}
            onChange={(v) => updatePartyField("to", "name", v)}
            placeholder={t("clientPlaceholder")}
            errorKey="to.name"
          />
          <InputGroup
            label="Business Name"
            value={invoiceData.to.businessName}
            onChange={(v) => updatePartyField("to", "businessName", v)}
            placeholder="Business/Company Name"
          />
          <InputGroup
            label={t("email")}
            type="email"
            value={invoiceData.to.email}
            onChange={(v) => updatePartyField("to", "email", v)}
            placeholder={t("emailPlaceholder")}
            errorKey="to.email"
          />
          <InputGroup
            label="Customer ID"
            value={invoiceData.to.customerId}
            onChange={(v) => updatePartyField("to", "customerId", v)}
            placeholder="CUST-001"
          />
          <InputGroup
            label={t("phone")}
            value={invoiceData.to.phone}
            onChange={(v) => updatePartyField("to", "phone", v)}
            placeholder={t("phonePlaceholder")}
          />
          <InputGroup
            label={t("address")}
            value={invoiceData.to.address}
            onChange={(v) => updatePartyField("to", "address", v)}
            placeholder={t("addressPlaceholder")}
          />
        </div>
      </div>

      {/* Items */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={FileText} title={t("lineItems")} />
          <ServiceSelectDropdown />
        <div className="space-y-4">
          {invoiceData.items.map((item, index) => {
            const basePath = `items.${index}`;

            return (
              <div
                key={item.id}
                className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 relative group transition-colors"
              >
                <div className="absolute -right-2 -top-2">
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="bg-white dark:bg-slate-800 text-red-500 p-1.5 rounded-full shadow-md hover:bg-red-50 dark:hover:bg-red-900/30 border border-slate-100 dark:border-slate-600 transition-colors"
                    disabled={invoiceData.items.length === 1}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-12 md:col-span-6">
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">{t("description")}</label>

                      {item.isCustom && (
                        <button
                          onClick={() => updateItem(item.id, "toggleCustom", null)}
                          className="text-blue-500 hover:text-blue-700 text-xs flex items-center gap-1"
                        >
                          <List size={12} /> List
                        </button>
                      )}
                    </div>

                    {!item.isCustom && savedServices.length > 0 ? (
                      <div className="relative">
                        <select
                          value={savedServices.some((s) => s.name === item.description) ? item.description : ""}
                          onChange={(e) => updateItem(item.id, "description", e.target.value)}
                          className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-blue-500 text-sm text-slate-700 dark:text-slate-100 appearance-none"
                        >
                          <option value="" disabled>
                            {t("selectService")}
                          </option>
                          {savedServices.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name} ({currency}
                              {s.rate})
                            </option>
                          ))}
                          <option value="__custom__" className="font-bold text-blue-600">
                            {t("customService")}
                          </option>
                        </select>
                        <ChevronDown size={16} className="absolute right-3 top-2.5 text-slate-400 pointer-events-none" />
                      </div>
                    ) : (
                      <InputGroup
                        label=""
                        value={item.description}
                        onChange={(v) => updateItem(item.id, "description", v)}
                        placeholder={t("itemPlaceholder")}
                        errorKey={`${basePath}.description`}
                      />
                    )}
                  </div>

                  <div className="col-span-4 md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t("qty")}</label>
                    <input
                      type="number"
                      min="1"
                      className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-blue-500 text-sm text-center text-slate-700 dark:text-slate-100"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                      suppressHydrationWarning
                    />
                  </div>

                  <div className="col-span-4 md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t("rate")}</label>
                    <input
                      type="number"
                      min="0"
                      className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-blue-500 text-sm text-right text-slate-700 dark:text-slate-100"
                      value={item.rate}
                      onChange={(e) => updateItem(item.id, "rate", e.target.value)}
                      suppressHydrationWarning
                    />
                  </div>

                  <div className="col-span-4 md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t("amount")}</label>
                    <div className="w-full p-2 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-sm text-right font-medium text-slate-600 dark:text-slate-300">
                      {(item.quantity * item.rate).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            onClick={addItem}
            className="w-full py-3 border-2 border-dashed border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700 transition-all font-medium flex items-center justify-center gap-2"
            suppressHydrationWarning
          >
            <Plus size={18} /> {t("addNewItem")}
          </button>
        </div>
      </div>

      {/* Settings & totals */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <SectionTitle icon={Settings} title={t("settingsNotes")} />
        <div className="space-y-4">

          {/* Row 1 — Tax & Discount */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{t("taxRate")}</label>
              <input
                type="number"
                value={invoiceData.taxRate}
                onChange={(e) => updateInvoiceField("taxRate", e.target.value)}
                className="w-20 p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right text-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                suppressHydrationWarning
              />
            </div>
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{t("discount")}</label>
              <input
                type="number"
                value={invoiceData.discountRate}
                onChange={(e) => updateInvoiceField("discountRate", e.target.value)}
                className="w-20 p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right text-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                suppressHydrationWarning
              />
            </div>
          </div>

          {/* Row 2 — Notes full width */}
          <RichTextEditor
            label={t("notesPlaceholder") || "Notes"}
            value={invoiceData.notes}
            onChange={(html) => updateInvoiceField("notes", html)}
            placeholder={t("notesPlaceholder") || "Add notes for your client…"}
            minHeight={96}
          />

          {/* Row 3 — Terms full width */}
          <RichTextEditor
            label={t("termsPlaceholder") || "Terms & Conditions"}
            value={invoiceData.terms}
            onChange={(html) => updateInvoiceField("terms", html)}
            placeholder={t("termsPlaceholder") || "Payment terms, late fees, etc…"}
            minHeight={96}
          />

        </div>
      </div>

      {/* Floating submit */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 z-40 md:static md:bg-transparent md:border-none md:p-0 transition-colors">
        <button
          onClick={() => {
            window.scrollTo(0, 0);
            generateInvoice();
          }}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          suppressHydrationWarning
        >
          {t("generateInvoice")} <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
