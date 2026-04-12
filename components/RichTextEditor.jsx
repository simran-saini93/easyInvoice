"use client";

import React, { useRef, useEffect, useCallback } from "react";
import {
  Bold, Italic, List, ListOrdered, Minus,
  AlignLeft, AlignCenter, AlignRight, Undo, Redo,
} from "lucide-react";

// ─── Toolbar button ───────────────────────────────────────────────
function ToolBtn({ onClick, active, title, children }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      className={[
        "w-7 h-7 rounded flex items-center justify-center transition-colors",
        active
          ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
          : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 self-center" />;
}

// ─── RichTextEditor ───────────────────────────────────────────────
export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Start typing…",
  minHeight = 80,
  label,
}) {
  const editorRef = useRef(null);
  const isInternalUpdate = useRef(false);

  // Sync external value → editor (only when not typing)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalUpdate.current) { isInternalUpdate.current = false; return; }
    if (el.innerHTML !== value) el.innerHTML = value;
  }, [value]);

  const exec = useCallback((cmd, val = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    // Fire onChange after command
    setTimeout(() => {
      if (editorRef.current) {
        isInternalUpdate.current = true;
        onChange?.(editorRef.current.innerHTML);
      }
    }, 0);
  }, [onChange]);

  const handleInput = useCallback(() => {
    isInternalUpdate.current = true;
    onChange?.(editorRef.current?.innerHTML ?? "");
  }, [onChange]);

  const isActive = (cmd) => {
    try { return document.queryCommandState(cmd); } catch { return false; }
  };

  const ICON_SIZE = 13;

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all bg-white dark:bg-slate-900">

      {label && (
        <div className="px-3 pt-2.5 pb-0">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex-wrap">

        {/* Undo / Redo */}
        <ToolBtn onClick={() => exec("undo")} title="Undo"><Undo size={ICON_SIZE} /></ToolBtn>
        <ToolBtn onClick={() => exec("redo")} title="Redo"><Redo size={ICON_SIZE} /></ToolBtn>

        <Sep />

        {/* Bold / Italic */}
        <ToolBtn onClick={() => exec("bold")} active={isActive("bold")} title="Bold"><Bold size={ICON_SIZE} /></ToolBtn>
        <ToolBtn onClick={() => exec("italic")} active={isActive("italic")} title="Italic"><Italic size={ICON_SIZE} /></ToolBtn>

        <Sep />

        {/* Lists */}
        <ToolBtn onClick={() => exec("insertUnorderedList")} active={isActive("insertUnorderedList")} title="Bullet list">
          <List size={ICON_SIZE} />
        </ToolBtn>
        <ToolBtn onClick={() => exec("insertOrderedList")} active={isActive("insertOrderedList")} title="Numbered list">
          <ListOrdered size={ICON_SIZE} />
        </ToolBtn>

        <Sep />

        {/* Align */}
        <ToolBtn onClick={() => exec("justifyLeft")} active={isActive("justifyLeft")} title="Align left"><AlignLeft size={ICON_SIZE} /></ToolBtn>
        <ToolBtn onClick={() => exec("justifyCenter")} active={isActive("justifyCenter")} title="Align center"><AlignCenter size={ICON_SIZE} /></ToolBtn>
        <ToolBtn onClick={() => exec("justifyRight")} active={isActive("justifyRight")} title="Align right"><AlignRight size={ICON_SIZE} /></ToolBtn>

        <Sep />

        {/* Horizontal rule */}
        <ToolBtn onClick={() => exec("insertHorizontalRule")} title="Divider"><Minus size={ICON_SIZE} /></ToolBtn>

      </div>

      {/* ── Editable area ── */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className={[
          "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 outline-none",
          "leading-relaxed",
          // Placeholder via CSS
          "empty:before:content-[attr(data-placeholder)]",
          "empty:before:text-slate-400 dark:empty:before:text-slate-600",
          "empty:before:pointer-events-none",
          // List styles
          "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1",
          "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1",
          "[&_li]:my-0.5",
          "[&_b]:font-bold [&_strong]:font-bold",
          "[&_i]:italic [&_em]:italic",
          "[&_hr]:border-slate-200 [&_hr]:my-2",
        ].join(" ")}
      />
    </div>
  );
}