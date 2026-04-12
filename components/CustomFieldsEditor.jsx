"use client";

/**
 * CustomFieldsEditor
 * ──────────────────
 * Reusable component for managing custom fields on businesses and clients.
 * Supports text, url, number, date field types.
 *
 * Props:
 *   fields   — array of { label, value, type }
 *   onChange — (updatedFields) => void
 */

import { useState } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";

// ─── Field type config ────────────────────────────────────────────────────────

export const FIELD_TYPES = [
  { value: "text",   label: "Text",   placeholder: "e.g. GB123456"          },
  { value: "url",    label: "URL",    placeholder: "e.g. https://acme.com"  },
  { value: "number", label: "Number", placeholder: "e.g. 42"                },
  { value: "date",   label: "Date",   placeholder: ""                        },
];

// ─── Single field row ─────────────────────────────────────────────────────────

function FieldRow({ field, index, onChange, onRemove }) {
  const typeConfig = FIELD_TYPES.find((t) => t.value === field.type) || FIELD_TYPES[0];

  return (
    <div className="flex items-start gap-2 group">
      {/* Drag handle (visual only for now) */}
      <div className="flex-shrink-0 mt-2.5 text-slate-300 dark:text-white/20 cursor-grab">
        <GripVertical size={14} />
      </div>

      {/* Label */}
      <div className="flex-1 min-w-0">
        <input
          type="text"
          value={field.label}
          onChange={(e) => onChange(index, "label", e.target.value)}
          placeholder="Field label"
          className="inp text-[12px] mb-1.5"
        />
        {/* Value input — type-aware */}
        <input
          type={field.type === "url" ? "url" : field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          value={field.value}
          onChange={(e) => onChange(index, "value", e.target.value)}
          placeholder={typeConfig.placeholder}
          className="inp text-[12px]"
        />
      </div>

      {/* Type selector */}
      <div className="flex-shrink-0 w-24">
        <select
          value={field.type}
          onChange={(e) => onChange(index, "type", e.target.value)}
          className="inp text-[12px] px-2"
        >
          {FIELD_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="flex-shrink-0 mt-1.5 w-7 h-7 flex items-center justify-center rounded-lg border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/[.06] hover:bg-red-100 dark:hover:bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition-all"
      >
        <Trash2 size={12} />
      </button>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function CustomFieldsEditor({ fields = [], onChange }) {
  const handleChange = (index, key, value) => {
    const updated = fields.map((f, i) =>
      i === index ? { ...f, [key]: value } : f
    );
    onChange(updated);
  };

  const handleAdd = () => {
    onChange([
      ...fields,
      { label: "", value: "", type: "text" },
    ]);
  };

  const handleRemove = (index) => {
    onChange(fields.filter((_, i) => i !== index));
  };

  return (
    <div>
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold uppercase tracking-[.06em] text-slate-400">
          Custom Fields
        </p>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
        >
          <Plus size={12} strokeWidth={2.5} /> Add Field
        </button>
      </div>

      {/* Fields list */}
      {fields.length === 0 ? (
        <button
          type="button"
          onClick={handleAdd}
          className="w-full py-4 border-2 border-dashed border-slate-200 dark:border-white/[.07] rounded-xl text-slate-400 text-[12px] font-medium hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/[.04] transition-all"
        >
          + Add custom field
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          {fields.map((field, i) => (
            <FieldRow
              key={i}
              field={field}
              index={i}
              onChange={handleChange}
              onRemove={handleRemove}
            />
          ))}

          {/* Add another */}
          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors self-start"
          >
            <Plus size={13} strokeWidth={2.5} /> Add another field
          </button>
        </div>
      )}
    </div>
  );
}