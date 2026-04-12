"use client";

import { useMemo }         from "react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { useClientStore }  from "@/store/useClientStore";
import { useAuthStore }    from "@/store/useAuthStore";

export default function ClientSelectDropdown() {
  const clients          = useClientStore((s) => s.clients);
  const businesses       = useAuthStore((s) => s.businesses);
  const loadClientFromDB = useInvoiceStore((s) => s.loadClientFromDB);
  const invoiceTo        = useInvoiceStore((s) => s.invoiceData.to);

  const bizMap = useMemo(
    () => Object.fromEntries(businesses.map((b) => [b.id, b.name])),
    [businesses]
  );

  const selectedId = useMemo(() => {
    if (!invoiceTo?.email) return "";
    return clients.find((c) => c.email?.toLowerCase() === invoiceTo.email.toLowerCase())?.id || "";
  }, [clients, invoiceTo?.email]);

  if (!clients.length) return null;

  return (
    <div className="mb-3">
      <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">
        Select Saved Client
      </label>
      <select
        value={selectedId}
        onChange={(e) => {
          const client = clients.find((c) => c.id === e.target.value);
          if (client) loadClientFromDB(client);
        }}
        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all appearance-none cursor-pointer"
      >
        <option value="">— Select a client to auto-fill —</option>
        {clients.map((c) => {
          const parts = [c.name];
          if (c.business_name) parts.push(c.business_name);
          if (bizMap[c.business_id]) parts.push(`(${bizMap[c.business_id]})`);
          return (
            <option key={c.id} value={c.id}>
              {parts.join(" · ")}
            </option>
          );
        })}
      </select>
    </div>
  );
}
