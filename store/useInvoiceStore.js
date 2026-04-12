"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { invoiceSchema }           from "@/lib/invoiceSchema";
import { safeNumber, getCurrentDate, addDays } from "@/lib/utils";
import { generateInvoiceNumber }   from "@/lib/generators/invoiceNumberGenerator";
import { createInvoice, commitInvoice } from "@/lib/operations/invoiceOperations";

// ─── Default factory ──────────────────────────────────────────────────────────

const defaultInvoice = (invoiceNumber = "INV-001") => ({
  invoiceNumber,
  date:                getCurrentDate(),
  dueDate:             addDays(getCurrentDate(), 14),
  showDueDate:         false,
  customInvoiceNumber: false,
  logo:  { type: "text", text: "MyBrand", image: null },
  from:  { name: "", email: "", address: "", phone: "", customFields: [] },
  to:    { name: "", email: "", address: "", phone: "", businessName: "", customerId: "", customFields: [] },
  items: [{ id: Date.now(), description: "", quantity: 1, rate: 0, isCustom: true }],
  taxRate:      0,
  discountRate: 0,
  notes:  "",
  terms:  "",
  footer: "",
});

// ─── Store ────────────────────────────────────────────────────────────────────

export const useInvoiceStore = create(
  persist(
    (set, get) => ({
      // ── UI ──────────────────────────────────────────────────────────────────
      step:              "form",
      printLayout:       "a4",
      isDarkMode:        false,
      lang:              "en",
      showLangMenu:      false,
      activeSettingsTab: "main",

      // ── Currency / numbering ────────────────────────────────────────────────
      currency:       "$",
      invoicePrefix:  "INV",
      invoiceCounter: 0,

      // ── Invoice data ─────────────────────────────────────────────────────────
      invoiceData: defaultInvoice(),

      // ── Local saved services ─────────────────────────────────────────────────
      savedServices: [],
      newService:    { name: "", rate: "" },

      // ── DB state ─────────────────────────────────────────────────────────────
      currentInvoiceId: null,
      invoiceCommitted: false,
      invoiceSaving:    false,
      invoiceError:     null,

      // ── Validation ───────────────────────────────────────────────────────────
      errors: {},

      // ══════════════════════════════════════════════════════════════════════════
      // UI ACTIONS
      // ══════════════════════════════════════════════════════════════════════════

      setStep:               (v)   => set({ step: v }),
      setPrintLayout:        (v)   => set({ printLayout: v }),
      toggleTheme:           ()    => set((s) => ({ isDarkMode: !s.isDarkMode })),
      setLang:               (v)   => set({ lang: v }),
      setShowLangMenu:       (v)   => set({ showLangMenu: v }),
      setActiveSettingsTab:  (v)   => set({ activeSettingsTab: v }),
      setCurrency:           (v)   => set({ currency: v }),
      clearErrors:           ()    => set({ errors: {} }),
      clearInvoiceError:     ()    => set({ invoiceError: null }),

      // ══════════════════════════════════════════════════════════════════════════
      // INVOICE NUMBERING
      // ══════════════════════════════════════════════════════════════════════════

      setInvoicePrefix:  (v) => set({ invoicePrefix: v }),
      setInvoiceCounter: (v) => set({ invoiceCounter: v }),

      /**
       * Sync invoice defaults from the active business.
       * Called on mount and whenever the active business changes.
       */
      syncFromBusiness: (business) => {
        if (!business) return;
        const prefix  = business.invoice_prefix  || "INV";
        const counter = business.invoice_counter || 0;
        const nextNum = generateInvoiceNumber(prefix, counter);

        set((s) => ({
          invoicePrefix:  prefix,
          invoiceCounter: counter,
          currency:       business.currency || "$",
          invoiceData: {
            ...s.invoiceData,
            invoiceNumber: s.invoiceData.customInvoiceNumber
              ? s.invoiceData.invoiceNumber
              : nextNum,
            logo: business.logo_image_url
              ? { type: "image", image: business.logo_image_url, text: "" }
              : s.invoiceData.logo,
            from: {
              name:         business.name    || "",
              email:        business.email   || "",
              phone:        business.phone   || "",
              address:      business.address || "",
              // Carry business custom fields into the invoice From section
              customFields: Array.isArray(business.custom_fields)
                ? business.custom_fields
                : [],
            },
            taxRate:      business.default_tax_rate      ?? s.invoiceData.taxRate,
            discountRate: business.default_discount_rate ?? s.invoiceData.discountRate,
          },
        }));
      },

      generateNextInvoiceNumber: () => {
        const { invoicePrefix, invoiceCounter } = get();
        const nextNumber = generateInvoiceNumber(invoicePrefix, invoiceCounter);
        set((s) => ({
          invoiceData: { ...s.invoiceData, invoiceNumber: nextNumber, customInvoiceNumber: false },
        }));
        return nextNumber;
      },

      incrementInvoiceCounter: () =>
        set((s) => ({ invoiceCounter: s.invoiceCounter + 1 })),

      toggleCustomInvoiceNumber: (v) =>
        set((s) => ({ invoiceData: { ...s.invoiceData, customInvoiceNumber: v } })),

      // ══════════════════════════════════════════════════════════════════════════
      // INVOICE DATA ACTIONS
      // ══════════════════════════════════════════════════════════════════════════

      updateInvoiceField: (field, value) =>
        set((s) => ({ invoiceData: { ...s.invoiceData, [field]: value } })),

      updatePartyField: (section, field, value) =>
        set((s) => ({
          invoiceData: {
            ...s.invoiceData,
            [section]: { ...s.invoiceData[section], [field]: value },
          },
        })),

      updateLogo: (field, value) =>
        set((s) => ({
          invoiceData: { ...s.invoiceData, logo: { ...s.invoiceData.logo, [field]: value } },
        })),

      /**
       * Update a custom field on from or to section.
       * section: "from" | "to"
       * index: number
       * key: "label" | "value" | "type"
       */
      updateCustomField: (section, index, key, value) =>
        set((s) => {
          const fields = [...(s.invoiceData[section].customFields || [])];
          fields[index] = { ...fields[index], [key]: value };
          return {
            invoiceData: {
              ...s.invoiceData,
              [section]: { ...s.invoiceData[section], customFields: fields },
            },
          };
        }),

      setCustomFields: (section, fields) =>
        set((s) => ({
          invoiceData: {
            ...s.invoiceData,
            [section]: { ...s.invoiceData[section], customFields: fields },
          },
        })),

      /**
       * Load a DB client into the Bill To section (including custom fields).
       */
      loadClientFromDB: (client) => {
        if (!client) return;
        set((s) => ({
          invoiceData: {
            ...s.invoiceData,
            to: {
              name:         client.name          || "",
              email:        client.email         || "",
              phone:        client.phone         || "",
              address:      client.address       || "",
              businessName: client.business_name || "",
              customerId:   client.customer_id   || "",
              customFields: Array.isArray(client.custom_fields)
                ? client.custom_fields
                : [],
            },
          },
        }));
      },

      // ══════════════════════════════════════════════════════════════════════════
      // LINE ITEMS
      // ══════════════════════════════════════════════════════════════════════════

      addItem: () =>
        set((s) => ({
          invoiceData: {
            ...s.invoiceData,
            items: [
              ...s.invoiceData.items,
              { id: Date.now(), description: "", quantity: 1, rate: 0, isCustom: s.savedServices.length === 0 },
            ],
          },
        })),

      deleteItem: (id) =>
        set((s) => ({
          invoiceData: { ...s.invoiceData, items: s.invoiceData.items.filter((x) => x.id !== id) },
        })),

      updateItem: (id, field, value) => {
        const { savedServices } = get();
        set((s) => ({
          invoiceData: {
            ...s.invoiceData,
            items: s.invoiceData.items.map((item) => {
              if (item.id !== id) return item;
              if (field === "description") {
                if (value === "__custom__") return { ...item, description: "", rate: 0, isCustom: true };
                const svc = savedServices.find((sv) => sv.name === value);
                if (svc) return { ...item, description: svc.name, rate: safeNumber(svc.rate), isCustom: false };
                return { ...item, description: value };
              }
              if (field === "toggleCustom") return { ...item, isCustom: !item.isCustom };
              if (field === "quantity")     return { ...item, quantity: safeNumber(value) };
              if (field === "rate")         return { ...item, rate:     safeNumber(value) };
              return { ...item, [field]: value };
            }),
          },
        }));
      },

      // ══════════════════════════════════════════════════════════════════════════
      // SAVED SERVICES
      // ══════════════════════════════════════════════════════════════════════════

      setNewServiceField: (field, value) =>
        set((s) => ({ newService: { ...s.newService, [field]: value } })),

      addService: () => {
        const { newService } = get();
        if (!newService.name?.trim()) return;
        set((s) => ({
          savedServices: [
            ...s.savedServices,
            { id: Date.now(), name: newService.name.trim(), rate: safeNumber(newService.rate) },
          ],
          newService: { name: "", rate: "" },
        }));
      },

      deleteService: (id) =>
        set((s) => ({ savedServices: s.savedServices.filter((x) => x.id !== id) })),

      // ══════════════════════════════════════════════════════════════════════════
      // CALCULATIONS
      // ══════════════════════════════════════════════════════════════════════════

      subtotal: () =>
        get().invoiceData.items.reduce(
          (sum, item) => sum + safeNumber(item.quantity) * safeNumber(item.rate), 0
        ),
      tax:      () => { const { invoiceData, subtotal } = get(); return subtotal() * (safeNumber(invoiceData.taxRate)      / 100); },
      discount: () => { const { invoiceData, subtotal } = get(); return subtotal() * (safeNumber(invoiceData.discountRate) / 100); },
      total:    () => { const { subtotal, tax, discount } = get(); return subtotal() + tax() - discount(); },

      // ══════════════════════════════════════════════════════════════════════════
      // VALIDATION
      // ══════════════════════════════════════════════════════════════════════════

      validateInvoice: () => {
        const data = get().invoiceData;
        const normalized = {
          ...data,
          taxRate:      safeNumber(data.taxRate),
          discountRate: safeNumber(data.discountRate),
          items: data.items.map((x) => ({ ...x, quantity: safeNumber(x.quantity), rate: safeNumber(x.rate) })),
        };
        const res = invoiceSchema.safeParse(normalized);
        if (res.success) { set({ errors: {}, invoiceData: normalized }); return { ok: true }; }
        const errors = {};
        for (const issue of res.error.issues) errors[issue.path.join(".")] = issue.message;
        set({ errors });
        return { ok: false, errors };
      },

      generateInvoice: () => {
        const v = get().validateInvoice();
        if (!v.ok) return false;
        set({ step: "preview" });
        return true;
      },

      // ══════════════════════════════════════════════════════════════════════════
      // DB: SAVE + COMMIT
      // ══════════════════════════════════════════════════════════════════════════

      saveInvoice: async ({ businessId, clientId, userId }) => {
        const { currentInvoiceId, invoiceData, currency, printLayout } = get();
        if (currentInvoiceId) return currentInvoiceId;

        set({ invoiceSaving: true, invoiceError: null });
        try {
          const record = await createInvoice({ invoiceData, businessId, clientId: clientId || null, userId, currency, printLayout });
          set({ currentInvoiceId: record.id, invoiceSaving: false });
          return record.id;
        } catch (err) {
          console.error("saveInvoice:", err);
          set({ invoiceSaving: false, invoiceError: err.message || "Failed to save invoice" });
          return null;
        }
      },

      commitInvoice: async ({ businessId }) => {
        const { currentInvoiceId, invoiceCommitted } = get();
        if (!currentInvoiceId) { console.warn("commitInvoice called before saveInvoice"); return; }
        if (invoiceCommitted)   return;

        try {
          const { alreadyCommitted } = await commitInvoice({ invoiceId: currentInvoiceId, businessId });
          // Never increment here — counter increments only when starting a NEW invoice
          set({ invoiceCommitted: true });
        } catch (err) {
          console.error("commitInvoice:", err);
          set({ invoiceError: err.message || "Failed to commit invoice" });
        }
      },

      // ══════════════════════════════════════════════════════════════════════════
      // RESET
      // ══════════════════════════════════════════════════════════════════════════

      resetInvoice: () => {
        const { invoicePrefix, invoiceCounter, invoiceCommitted } = get();
        // Only increment if the current invoice was actually committed/used
        const nextCounter = invoiceCommitted ? invoiceCounter + 1 : invoiceCounter;
        set({
          invoiceData:      defaultInvoice(generateInvoiceNumber(invoicePrefix, nextCounter)),
          invoiceCounter:   nextCounter,
          errors:           {},
          currentInvoiceId: null,
          invoiceCommitted: false,
          invoiceError:     null,
        });
      },

      startNewInvoice: () => {
        const { invoicePrefix, invoiceCounter, invoiceCommitted } = get();
        // Only increment if the current invoice was actually committed/used
        const nextCounter = invoiceCommitted ? invoiceCounter + 1 : invoiceCounter;
        set({
          invoiceData:      defaultInvoice(generateInvoiceNumber(invoicePrefix, nextCounter)),
          invoiceCounter:   nextCounter,
          errors:           {},
          step:             "form",
          currentInvoiceId: null,
          invoiceCommitted: false,
          invoiceError:     null,
        });
      },
    }),

    {
      name: "easyinvoice_store_v1",
      partialize: (s) => ({
        savedServices:  s.savedServices,
        lang:           s.lang,
        isDarkMode:     s.isDarkMode,
        currency:       s.currency,
        invoicePrefix:  s.invoicePrefix,
        invoiceCounter: s.invoiceCounter,
        invoiceData:    s.invoiceData,
        currentInvoiceId: null,  // never persist DB state
        invoiceCommitted: false,
      }),
    }
  )
);
