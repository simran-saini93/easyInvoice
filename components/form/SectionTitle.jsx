"use client";
import React from "react";

export default function SectionTitle({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 mb-4 text-blue-600 dark:text-blue-400 border-b border-blue-100 dark:border-slate-700 pb-2 transition-colors">
      <Icon size={18} />
      <h3 className="font-bold text-sm uppercase tracking-wide">{title}</h3>
    </div>
  );
}
