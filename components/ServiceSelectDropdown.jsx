"use client";

import { useState, useMemo }    from "react";
import { Briefcase, ChevronDown, Plus } from "lucide-react";
import { useServiceStore }  from "@/store/useServiceStore";
import { useInvoiceStore }  from "@/store/useInvoiceStore";
import { useAuthStore }     from "@/store/useAuthStore";

/**
 * ServiceSelectDropdown
 *
 * Renders a styled "Quick insert service" selector above the line items list.
 * On selection it calls addItem + pre-fills description + rate, then resets.
 */
export default function ServiceSelectDropdown() {
  const { services }  = useServiceStore();
  const { business }  = useAuthStore();
  const addItem       = useInvoiceStore((s) => s.addItem);
  const updateItem    = useInvoiceStore((s) => s.updateItem);
  const invoiceData   = useInvoiceStore((s) => s.invoiceData);
  const currency      = useInvoiceStore((s) => s.currency);

  const [selected, setSelected] = useState("");

  // Only show if there are services for the active business
  const relevantServices = useMemo(
    () => services.filter((s) => s.business_id === business?.id),
    [services, business?.id]
  );

  if (!relevantServices.length) return null;

  const handleSelect = (e) => {
    const serviceId = e.target.value;
    if (!serviceId) return;

    const service = relevantServices.find((s) => s.id === serviceId);
    if (!service) return;

    // Check if last item is empty — if so, fill it; otherwise add new
    const items = invoiceData.items;
    const lastItem = items[items.length - 1];
    const lastIsEmpty = lastItem && !lastItem.description && (!lastItem.rate || lastItem.rate == 0);

    if (lastIsEmpty) {
      updateItem(lastItem.id, "description", service.name);
      updateItem(lastItem.id, "rate",        String(service.rate));
    } else {
      // addItem creates a new empty item and returns its id via store
      // We need to add then update — use a small trick via store state
      addItem();
      // After addItem the last item in the store is the new one
      setTimeout(() => {
        const updatedItems = useInvoiceStore.getState().invoiceData.items;
        const newItem = updatedItems[updatedItems.length - 1];
        if (newItem) {
          useInvoiceStore.getState().updateItem(newItem.id, "description", service.name);
          useInvoiceStore.getState().updateItem(newItem.id, "rate",        String(service.rate));
        }
      }, 0);
    }

    setSelected(""); // reset picker
  };

  return (
    <div className="mb-4">
      <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">
        Quick Insert {business?.item_label || "Service"}
      </label>
      <div className="relative">
        <Briefcase
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
        <select
          value={selected}
          onChange={handleSelect}
          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl pl-8 pr-9 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all appearance-none cursor-pointer"
        >
          <option value="">— Select a {business?.item_label?.toLowerCase() || "service"} to add as line item —</option>
          {relevantServices.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {currency}{Number(s.rate).toFixed(2)}
              {s.description ? ` — ${s.description}` : ""}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
      </div>
    </div>
  );
}
