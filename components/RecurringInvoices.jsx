"use client"

import { useState, useEffect, useCallback } from "react"
import { Repeat, Plus, Play, Pause, Trash2, ChevronLeft, ChevronRight, Mail, FileText, X, Check } from "lucide-react"
import { useAuthStore }   from "@/store/useAuthStore"
import { useClientStore } from "@/store/useClientStore"
import { supabase }       from "@/lib/supabaseClient"

const MONTHS       = ["January","February","March","April","May","June","July","August","September","October","November","December"]
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
const DAYS         = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]

const FREQ_STYLE = {
  weekly:    { pill: "bg-amber-500/20 text-amber-600 dark:text-amber-400",   dot: "bg-amber-500",   badge: "bg-amber-500/20 text-amber-600 dark:text-amber-400",   icon: "bg-amber-500/20",   iconColor: "#f59e0b", dateBg: "bg-amber-500/20",   dateText: "text-amber-600 dark:text-amber-400",   card: "bg-amber-500/10 border-amber-500/30",   cardText: "text-amber-700 dark:text-amber-300",   label: "Weekly"    },
  biweekly:  { pill: "bg-purple-500/20 text-purple-600 dark:text-purple-400", dot: "bg-purple-500",  badge: "bg-purple-500/20 text-purple-600 dark:text-purple-400", icon: "bg-purple-500/20",  iconColor: "#8b5cf6", dateBg: "bg-purple-500/20",  dateText: "text-purple-600 dark:text-purple-400",  card: "bg-purple-500/10 border-purple-500/30", cardText: "text-purple-700 dark:text-purple-300",  label: "Bi-weekly" },
  monthly:   { pill: "bg-blue-500/20 text-blue-600 dark:text-blue-400",       dot: "bg-blue-500",    badge: "bg-blue-500/20 text-blue-600 dark:text-blue-400",       icon: "bg-blue-500/20",    iconColor: "#3b82f6", dateBg: "bg-blue-500/20",    dateText: "text-blue-600 dark:text-blue-400",    card: "bg-blue-500/10 border-blue-500/30",     cardText: "text-blue-700 dark:text-blue-300",    label: "Monthly"   },
  quarterly: { pill: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500", badge: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400", icon: "bg-emerald-500/20", iconColor: "#10b981", dateBg: "bg-emerald-500/20", dateText: "text-emerald-600 dark:text-emerald-400", card: "bg-emerald-500/10 border-emerald-500/30", cardText: "text-emerald-700 dark:text-emerald-300", label: "Quarterly" },
}

function fmt(amount, currency = "$") {
  return `${currency}${Number(amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function getNextDates(startDate, frequency, count = 16) {
  const dates = []
  let cur = new Date(startDate); cur.setHours(0,0,0,0)
  const today = new Date(); today.setHours(0,0,0,0)
  while (cur < today) {
    if      (frequency === "weekly")    cur.setDate(cur.getDate() + 7)
    else if (frequency === "biweekly")  cur.setDate(cur.getDate() + 14)
    else if (frequency === "monthly")   cur.setMonth(cur.getMonth() + 1)
    else if (frequency === "quarterly") cur.setMonth(cur.getMonth() + 3)
  }
  for (let i = 0; i < count; i++) {
    dates.push(new Date(cur))
    if      (frequency === "weekly")    cur.setDate(cur.getDate() + 7)
    else if (frequency === "biweekly")  cur.setDate(cur.getDate() + 14)
    else if (frequency === "monthly")   cur.setMonth(cur.getMonth() + 1)
    else if (frequency === "quarterly") cur.setMonth(cur.getMonth() + 3)
  }
  return dates
}

// ─── New Recurring Form ───────────────────────────────────────────────────────
function NewRecurringForm({ business, clients, onSave, onClose }) {
  const [form, setForm] = useState({
    client_id: "", frequency: "monthly",
    start_date: new Date().toISOString().split("T")[0],
    delivery_method: "email", base_description: "Support Fee for {month_year}",
    total: "", currency: business?.currency || "$",
  })
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState("")

  const handleSave = async () => {
    if (!form.client_id) { setError("Please select a client"); return }
    if (!form.total || isNaN(Number(form.total))) { setError("Please enter a valid amount"); return }
    setSaving(true); setError("")
    try {
      const client = clients.find(c => c.id === form.client_id)
      const { error: err } = await supabase.from("recurring_invoices").insert({
        business_id: business.id,
        user_id: (await supabase.auth.getUser()).data.user.id,
        client_id: form.client_id, frequency: form.frequency,
        start_date: form.start_date, next_run_date: form.start_date,
        delivery_method: form.delivery_method, base_description: form.base_description,
        total: Number(form.total), currency: form.currency, status: "active",
        template_payload: {
          to: { name: client?.name || "", email: client?.email || "", address: client?.address || "" },
          description: form.base_description, total: Number(form.total),
        },
      })
      if (err) throw err
      onSave()
    } catch (err) { setError(err.message || "Failed to create") }
    finally { setSaving(false) }
  }

  const inp = "w-full px-3 py-2 text-sm bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg outline-none text-slate-900 dark:text-slate-100 focus:border-blue-500"
  const lbl = "block text-[11px] font-bold text-slate-500 dark:text-slate-500 mb-1.5 uppercase tracking-wider"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#1c2333] rounded-2xl w-full max-w-[440px] border border-slate-200 dark:border-white/10 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/5">
          <span className="text-sm font-bold text-slate-900 dark:text-white">New Recurring Invoice</span>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center border border-slate-200 dark:border-white/10 bg-transparent hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400">
            <X size={14} />
          </button>
        </div>
        <div className="p-5 flex flex-col gap-4">
          {error && <div className="text-xs text-red-500 bg-red-50 dark:bg-red-500/10 px-3 py-2 rounded-lg border border-red-200 dark:border-red-500/20">{error}</div>}
          <div>
            <label className={lbl}>Client</label>
            <select value={form.client_id} onChange={e => setForm(f => ({ ...f, client_id: e.target.value }))} className={inp}>
              <option value="">Select a client...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.business_name ? ` — ${c.business_name}` : ""}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Service Description</label>
            <input type="text" value={form.base_description} onChange={e => setForm(f => ({ ...f, base_description: e.target.value }))} className={inp} />
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {["{month}", "{month_year}", "{next_month}"].map(t => (
                <code key={t} className="text-[11px] bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded">{t}</code>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Amount</label>
              <input type="number" min="0" step="0.01" value={form.total} onChange={e => setForm(f => ({ ...f, total: e.target.value }))} placeholder="0.00" className={inp} />
            </div>
            <div>
              <label className={lbl}>Frequency</label>
              <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className={inp}>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Start Date</label>
              <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className={inp} />
            </div>
            <div>
              <label className={lbl}>Delivery</label>
              <select value={form.delivery_method} onChange={e => setForm(f => ({ ...f, delivery_method: e.target.value }))} className={inp}>
                <option value="email">Auto Email</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-white/5">
          <button onClick={onClose} className="flex-1 py-2 text-sm font-semibold text-slate-500 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-[2] py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl flex items-center justify-center gap-1.5">
            {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={13} /> Create Schedule</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Calendar ─────────────────────────────────────────────────────────────────
function RecurringCalendar({ recurring }) {
  const now = new Date()
  const [month,    setMonth]    = useState(now.getMonth())
  const [year,     setYear]     = useState(now.getFullYear())
  const [selected, setSelected] = useState(null)

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay    = new Date(year, month, 1).getDay()
  const isThisMonth = now.getMonth() === month && now.getFullYear() === year

  const eventMap = {}
  recurring.filter(r => r.status === "active").forEach(r => {
    getNextDates(r.next_run_date || r.start_date, r.frequency, 16).forEach(d => {
      if (d.getMonth() === month && d.getFullYear() === year) {
        const day = d.getDate()
        if (!eventMap[day]) eventMap[day] = []
        eventMap[day].push(r)
      }
    })
  })

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1) } else setMonth(m => m-1); setSelected(null) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1) } else setMonth(m => m+1); setSelected(null) }
  const selectedEvents = selected ? (eventMap[selected] || []) : []

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">

      {/* NAV */}
      <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-white/5">
        <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5">
          <ChevronLeft size={15} />
        </button>
        <span className="font-semibold text-sm text-slate-900 dark:text-white">{MONTHS[month]} {year}</span>
        <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5">
          <ChevronRight size={15} />
        </button>
      </div>

      {/* LEGEND */}
      <div className="flex gap-5 px-5 py-3 border-b border-slate-100 dark:border-white/5 text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-white/[0.015] flex-wrap">
        {Object.entries(FREQ_STYLE).map(([key, f]) => (
          <div key={key} className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${f.dot}`} />
            {f.label}
          </div>
        ))}
      </div>

      {/* DAY HEADERS */}
      <div className="grid grid-cols-7 px-4 pt-3 text-[10px] uppercase text-slate-400 dark:text-slate-500 font-bold tracking-wider">
        {DAYS.map(d => <div key={d} className="text-center pb-2">{d}</div>)}
      </div>

      {/* CALENDAR GRID */}
      <div className="grid grid-cols-7 gap-1 p-4">
        {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} />)}
        {Array(daysInMonth).fill(null).map((_, i) => {
          const day    = i + 1
          const events = eventMap[day] || []
          const isToday = isThisMonth && day === now.getDate()
          const isSel   = selected === day
          const hasEvt  = events.length > 0

          return (
            <div
              key={day}
              onClick={() => hasEvt && setSelected(isSel ? null : day)}
              className={`min-h-[70px] rounded-xl p-2 transition-all border
                ${isSel
                  ? "bg-blue-500/10 border-blue-500/30"
                  : hasEvt
                    ? "hover:bg-slate-50 dark:hover:bg-white/5 border-transparent hover:border-slate-200 dark:hover:border-white/10 cursor-pointer"
                    : "border-transparent cursor-default"
                }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold
                ${isToday
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 dark:text-slate-500"
                }`}>
                {day}
              </div>
              <div className="flex flex-col gap-[2px] mt-1">
                {events.slice(0, 2).map((ev, ei) => {
                  const f    = FREQ_STYLE[ev.frequency] || FREQ_STYLE.monthly
                  const name = (ev.template_payload?.to?.name || "Client").split(" ")[0]
                  return (
                    <div key={ei} className={`text-[9px] font-bold px-1 py-[2px] rounded flex items-center gap-1 ${f.pill}`}>
                      <span className={`w-[5px] h-[5px] rounded-full flex-shrink-0 ${f.dot}`} />
                      {name}
                    </div>
                  )
                })}
                {events.length > 2 && <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold">+{events.length - 2}</span>}
              </div>
            </div>
          )
        })}
      </div>

      {/* SELECTED DAY PANEL */}
      {selected && (
        <div className="border-t border-slate-100 dark:border-white/5 p-5 bg-slate-50 dark:bg-white/[0.02]">
          <div className="text-xs uppercase text-slate-400 dark:text-slate-500 font-bold mb-3">
            {MONTHS_SHORT[month]} {selected} — {selectedEvents.length} invoice{selectedEvents.length !== 1 ? "s" : ""} scheduled
          </div>
          {selectedEvents.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500">No invoices scheduled</p>
          ) : selectedEvents.map((ev, i) => {
            const f = FREQ_STYLE[ev.frequency] || FREQ_STYLE.monthly
            return (
              <div key={i} className={`flex justify-between items-center rounded-xl p-3 border mb-2 last:mb-0 ${f.card}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${f.dot}`} />
                  <div>
                    <div className={`font-semibold text-sm ${f.cardText}`}>{ev.template_payload?.to?.name || "Client"}</div>
                    <div className={`text-xs opacity-70 ${f.cardText}`}>{ev.base_description}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-mono font-bold ${f.cardText}`}>{fmt(ev.total, ev.currency)}</div>
                  <div className={`text-xs opacity-60 capitalize ${f.cardText}`}>{f.label}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function RecurringStats({ recurring, currency }) {
  const active  = recurring.filter(r => r.status === "active")
  const paused  = recurring.filter(r => r.status === "paused")
  const monthly = active.filter(r => r.frequency === "monthly").reduce((s, r) => s + Number(r.total || 0), 0)
  const thisMonth = (() => {
    const n = new Date()
    const start = new Date(n.getFullYear(), n.getMonth(), 1)
    const end   = new Date(n.getFullYear(), n.getMonth() + 1, 0)
    let count = 0
    active.forEach(r => getNextDates(r.next_run_date || r.start_date, r.frequency, 16).forEach(d => { if (d >= start && d <= end) count++ }))
    return count
  })()

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 text-xs text-slate-400 dark:text-slate-500 font-bold uppercase">Overview</div>
      <div className="grid grid-cols-2 gap-2 p-4">
        <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3">
          <div className="text-xl font-extrabold text-blue-500">{active.length}</div>
          <div className="text-xs text-slate-400 dark:text-slate-500">Active</div>
        </div>
        <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3">
          <div className="text-xl font-extrabold text-emerald-500">{thisMonth}</div>
          <div className="text-xs text-slate-400 dark:text-slate-500">This Month</div>
        </div>
        <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3">
          <div className="text-xl font-extrabold text-purple-500">{fmt(monthly, currency)}</div>
          <div className="text-xs text-slate-400 dark:text-slate-500">Monthly Rev</div>
        </div>
        <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3">
          <div className="text-xl font-extrabold text-amber-500">{paused.length}</div>
          <div className="text-xs text-slate-400 dark:text-slate-500">Paused</div>
        </div>
      </div>
    </div>
  )
}

// ─── Upcoming ─────────────────────────────────────────────────────────────────
function UpcomingList({ recurring }) {
  const today = new Date(); today.setHours(0,0,0,0)
  const upcoming = []
  recurring.filter(r => r.status === "active").forEach(r => {
    getNextDates(r.next_run_date || r.start_date, r.frequency, 4).forEach(d => upcoming.push({ ...r, _date: d }))
  })
  upcoming.sort((a, b) => a._date - b._date)
  const next = upcoming.filter(u => u._date >= today).slice(0, 6)

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden flex-1">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 text-xs text-slate-400 dark:text-slate-500 font-bold uppercase">Upcoming</div>
      {next.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-400 dark:text-slate-500">No upcoming invoices</div>
      ) : next.map((r, i) => {
        const f   = FREQ_STYLE[r.frequency] || FREQ_STYLE.monthly
        const day = r._date.getDate()
        const mon = MONTHS_SHORT[r._date.getMonth()].toUpperCase()
        return (
          <div key={i} className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer last:border-b-0">
            <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${f.dateBg}`}>
              <span className={`text-[9px] font-bold ${f.dateText}`}>{mon}</span>
              <span className={`font-bold text-sm ${f.dateText}`}>{day}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{r.template_payload?.to?.name || "Client"}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500">{f.label}</div>
            </div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{r.currency}{Number(r.total).toFixed(2)}</div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Schedules list ───────────────────────────────────────────────────────────
function SchedulesList({ recurring, onToggle, onDelete }) {
  const active   = recurring.filter(r => r.status === "active")
  const inactive = recurring.filter(r => r.status !== "active")

  const Row = ({ r, dimmed = false }) => {
    const f = FREQ_STYLE[r.frequency] || FREQ_STYLE.monthly
    return (
      <div className={`flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors last:border-b-0 ${dimmed ? "opacity-50" : ""}`}>
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${f.icon}`}>
            <Repeat size={15} style={{ color: f.iconColor }} />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">{r.template_payload?.to?.name || "Client"}</div>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${f.badge}`}>{f.label}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                {r.delivery_method === "email" ? <Mail size={10} /> : <FileText size={10} />}
                {r.delivery_method === "email" ? "Auto email" : "Draft"}
                {r.next_run_date && ` · Next ${new Date(r.next_run_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="font-mono font-semibold text-slate-900 dark:text-white">{fmt(r.total, r.currency)}</span>
          <button
            onClick={e => { e.stopPropagation(); onToggle(r.id, r.status) }}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-amber-50 dark:hover:bg-amber-500/20 flex items-center justify-center text-slate-400 hover:text-amber-500 transition-colors"
          >
            {r.status === "active" ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete(r.id) }}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-red-50 dark:hover:bg-red-500/20 flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 text-xs uppercase text-slate-400 dark:text-slate-500 font-bold">Active Schedules</div>
      {active.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-3">
            <Repeat size={20} className="text-slate-400 dark:text-slate-500" />
          </div>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No active schedules</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Create a recurring invoice to get started</p>
        </div>
      ) : active.map(r => <Row key={r.id} r={r} />)}
      {inactive.length > 0 && (
        <>
          <div className="px-5 py-3 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/[0.015] text-xs uppercase text-slate-400 dark:text-slate-500 font-bold">Paused / Cancelled</div>
          {inactive.map(r => <Row key={r.id} r={r} dimmed />)}
        </>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function RecurringInvoices() {
  const business = useAuthStore(s => s.business)
  const clients  = useClientStore(s => s.clients).filter(c => c.business_id === business?.id)

  const [recurring, setRecurring] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showForm,  setShowForm]  = useState(false)

  const currency = business?.currency || "$"

  const load = useCallback(async () => {
    if (!business) return
    setLoading(true)
    try {
      const { data, error } = await supabase.from("recurring_invoices").select("*")
        .eq("business_id", business.id).order("created_at", { ascending: false })
      if (error) throw error
      setRecurring(data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [business])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!business?.id) return
    const ch = supabase.channel(`recurring:${business.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "recurring_invoices", filter: `business_id=eq.${business.id}` }, () => load())
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [business?.id, load])

  const toggleStatus = async (id, current) => {
    await supabase.from("recurring_invoices").update({ status: current === "active" ? "paused" : "active" }).eq("id", id)
  }
  const handleDelete = async (id) => {
    if (!confirm("Delete this schedule? All future invoices will stop.")) return
    await supabase.from("recurring_invoices").delete().eq("id", id)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-65px)]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400 dark:text-slate-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-5 md:p-6 flex flex-col gap-5">

      {showForm && (
        <NewRecurringForm business={business} clients={clients}
          onSave={() => { setShowForm(false); load() }}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* HEADER */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2 text-slate-900 dark:text-white">
            <Repeat size={20} className="text-blue-500" /> Recurring Invoices
          </h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Automate your repeating billing schedules</p>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-xl text-sm font-bold text-white transition-colors flex items-center gap-2">
          <Plus size={15} /> New Schedule
        </button>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5">
        <RecurringCalendar recurring={recurring} />
        <div className="flex flex-col gap-4">
          <RecurringStats recurring={recurring} currency={currency} />
          <UpcomingList recurring={recurring} />
        </div>
      </div>

      {/* SCHEDULES LIST */}
      <SchedulesList recurring={recurring} onToggle={toggleStatus} onDelete={handleDelete} />

    </div>
  )
}