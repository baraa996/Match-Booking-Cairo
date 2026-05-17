import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AdminNav } from "@/components/AdminNav";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import {
  format,
  startOfDay, endOfDay,
  startOfWeek, endOfWeek,
  startOfMonth, endOfMonth,
  startOfYear, endOfYear,
  isWithinInterval,
} from "date-fns";
import { arSA } from "date-fns/locale";
import {
  TrendingUp, DollarSign, Banknote,
  Calendar, Clock, RefreshCw, Trophy, Pencil, X, Check, AlertCircle,
} from "lucide-react";

const DEFAULT_USD  = 25;
const LS_RATE_KEY  = "maskanah_syp_rate";
const DEFAULT_RATE = 13_500;

interface Booking {
  id: number;
  userName: string;
  userPhone: string;
  date: string;
  time: string;
  endTime: string;
  team1: string;
  team2: string;
  paymentMethod: string;
  invoiceNumber: string | null;
  amount: string | null;
  currency: string | null;
  paymentStatus: string | null;
  paidAmount: string | null;
  remainingAmount: string | null;
  status: string;
  createdAt: string;
}

type Period = "daily" | "weekly" | "monthly" | "yearly";
const PERIODS: { key: Period; label: string }[] = [
  { key: "daily",   label: "يومي"   },
  { key: "weekly",  label: "أسبوعي" },
  { key: "monthly", label: "شهري"   },
  { key: "yearly",  label: "سنوي"   },
];

function fmtTime12(t: string): string {
  const [h, m] = t.split(":").map(Number);
  let period: string;
  if (h < 5)       period = "فجراً";
  else if (h < 12) period = "صباحاً";
  else if (h < 15) period = "ظهراً";
  else if (h < 18) period = "عصراً";
  else             period = "مساءً";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const mm  = m === 0 ? "" : `:${String(m).padStart(2, "0")}`;
  return `${h12}${mm} ${period}`;
}

function getInterval(period: Period) {
  const now = new Date();
  switch (period) {
    case "daily":   return { start: startOfDay(now),   end: endOfDay(now)   };
    case "weekly":  return { start: startOfWeek(now, { weekStartsOn: 6 }), end: endOfWeek(now, { weekStartsOn: 6 }) };
    case "monthly": return { start: startOfMonth(now), end: endOfMonth(now) };
    case "yearly":  return { start: startOfYear(now),  end: endOfYear(now)  };
  }
}

function periodLabel(period: Period) {
  const now = new Date();
  switch (period) {
    case "daily":   return format(now, "EEEE، d MMMM yyyy", { locale: arSA });
    case "weekly":  return `أسبوع ${format(now, "d MMM", { locale: arSA })}`;
    case "monthly": return format(now, "MMMM yyyy", { locale: arSA });
    case "yearly":  return format(now, "yyyy");
  }
}

function resolveBooking(b: Booking, rate: number): { usd: number; syp: number; isDefault: boolean } {
  const raw = parseFloat(b.amount ?? "") || 0;
  const cur = (b.currency ?? "").toUpperCase();
  if (raw > 0 && cur === "USD") return { usd: raw,            syp: 0,           isDefault: false };
  if (raw > 0 && cur === "SYP") return { usd: 0,             syp: raw,         isDefault: false };
  if (b.paymentMethod === "cash") return { usd: 0, syp: DEFAULT_USD * rate, isDefault: true };
  return { usd: DEFAULT_USD, syp: 0, isDefault: true };
}

export default function AdminStats() {
  const { canDo, user } = useAuth();
  const canEditRate = user?.role === "admin" || canDo("editRate");

  const [period, setPeriod] = useState<Period>("daily");
  const [rate, setRate] = useState<number>(() => {
    const saved = localStorage.getItem(LS_RATE_KEY);
    return saved ? (parseInt(saved) || DEFAULT_RATE) : DEFAULT_RATE;
  });
  const [editingRate, setEditingRate] = useState(false);
  const [rateInput,   setRateInput]   = useState("");

  const saveRate = () => {
    const n = parseInt(rateInput.replace(/[^0-9]/g, ""));
    if (!n || n < 100) return;
    setRate(n); localStorage.setItem(LS_RATE_KEY, String(n)); setEditingRate(false);
  };

  const { data: bookings = [], isLoading, refetch, isFetching } = useQuery<Booking[]>({
    queryKey: ["bookings"],
    queryFn: async () => { const res = await fetch("/api/bookings"); if (!res.ok) throw new Error(); return (await res.json()).bookings; },
    refetchInterval: 60_000,
  });

  const approved = useMemo(() => bookings.filter(b => b.status === "approved"), [bookings]);
  const interval = useMemo(() => getInterval(period), [period]);
  const filtered = useMemo(() => approved.filter(b => isWithinInterval(new Date(b.date + "T00:00:00"), interval)), [approved, interval]);

  const periodUSD = useMemo(() => filtered.reduce((s, b) => s + resolveBooking(b, rate).usd, 0), [filtered, rate]);
  const periodSYP = useMemo(() => filtered.reduce((s, b) => s + resolveBooking(b, rate).syp, 0), [filtered, rate]);
  const totalUSD  = useMemo(() => approved.reduce((s, b) => s + resolveBooking(b, rate).usd, 0), [approved, rate]);
  const totalSYP  = useMemo(() => approved.reduce((s, b) => s + resolveBooking(b, rate).syp, 0), [approved, rate]);

  // Deferred + partial (debt) bookings
  const deferred = useMemo(() => approved.filter(b => b.paymentStatus === "deferred" || b.paymentStatus === "partial"), [approved]);
  const deferredUSD = useMemo(() => deferred.reduce((s, b) => {
    if (b.paymentStatus === "partial" && b.remainingAmount) {
      const v = parseFloat(b.remainingAmount);
      if (!isNaN(v) && b.remainingAmount.includes("$")) return s + v;
      return s;
    }
    return s + resolveBooking(b, rate).usd;
  }, 0), [deferred, rate]);
  const deferredSYP = useMemo(() => deferred.reduce((s, b) => {
    if (b.paymentStatus === "partial" && b.remainingAmount) {
      const v = parseFloat(b.remainingAmount);
      if (!isNaN(v) && !b.remainingAmount.includes("$")) return s + v;
      return s;
    }
    return s + resolveBooking(b, rate).syp;
  }, 0), [deferred, rate]);

  return (
    <div className="min-h-screen bg-background pb-28 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full opacity-10 blur-[80px] bg-primary" />
        <div className="absolute bottom-40 right-0 w-56 h-56 rounded-full opacity-10 blur-[80px] bg-secondary" />
      </div>

      <header className="p-6 pb-3 relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-primary/15 text-primary px-3 py-1 rounded-full text-xs font-bold mb-2 border border-primary/20">
              <TrendingUp size={12} /> الإحصائيات المالية
            </div>
            <h1 className="text-white font-bold text-xl">التقارير</h1>
          </div>
          <button onClick={() => refetch()}
            className={`w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors ${isFetching ? "animate-spin" : ""}`}>
            <RefreshCw size={16} />
          </button>
        </div>
      </header>

      <div className="px-6 space-y-4 relative z-10">

        {/* Period selector */}
        <div className="flex gap-1 bg-white/5 rounded-2xl p-1">
          {PERIODS.map(p => (
            <button key={p.key} onClick={() => setPeriod(p.key)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${period === p.key ? "text-white" : "text-white/40 hover:text-white/70"}`}
              style={period === p.key ? { background: "linear-gradient(90deg,rgba(16,200,120,0.25),rgba(34,120,220,0.25))" } : {}}>
              {p.label}
            </button>
          ))}
        </div>

        <p className="text-white/40 text-xs text-center">{periodLabel(period)}</p>

        {/* Matches count */}
        <div className="bg-card/50 border border-white/5 rounded-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white/60 text-sm"><Trophy size={15} className="text-yellow-400" /><span>مباريات مقبولة في الفترة</span></div>
          <span className="text-white font-black text-xl">{isLoading ? "—" : filtered.length}</span>
        </div>

        {/* Financial cards */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-4 space-y-2.5 border border-blue-500/20 relative overflow-hidden"
            style={{ background: "linear-gradient(135deg,rgba(34,120,220,0.13),rgba(34,120,220,0.04))" }}>
            <div className="absolute top-0 right-0 w-16 h-16 rounded-full bg-blue-400/10 blur-2xl" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-blue-500/20 flex items-center justify-center"><DollarSign size={14} className="text-blue-400" /></div>
              <span className="text-blue-400 text-xs font-bold">دولار</span>
            </div>
            <div>
              <p className="text-white font-black text-2xl" dir="ltr">{isLoading ? "—" : `$${periodUSD.toLocaleString()}`}</p>
              <p className="text-blue-400/50 text-[10px] mt-0.5">هذه الفترة</p>
            </div>
            <div className="border-t border-white/5 pt-1.5">
              <p className="text-white/30 text-[10px]">إجمالي كل الوقت</p>
              <p className="text-white/50 font-bold text-xs">${totalUSD.toLocaleString()}</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="rounded-2xl p-4 space-y-2.5 border border-emerald-500/20 relative overflow-hidden"
            style={{ background: "linear-gradient(135deg,rgba(16,200,120,0.13),rgba(16,200,120,0.04))" }}>
            <div className="absolute top-0 left-0 w-16 h-16 rounded-full bg-emerald-400/10 blur-2xl" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-emerald-500/20 flex items-center justify-center"><Banknote size={14} className="text-emerald-400" /></div>
              <span className="text-emerald-400 text-xs font-bold">ليرة سورية</span>
            </div>
            <div>
              <p className="text-white font-black text-lg leading-tight">{isLoading ? "—" : `${periodSYP.toLocaleString("ar-SY")} ل.س`}</p>
              <p className="text-emerald-400/50 text-[10px] mt-0.5">هذه الفترة</p>
            </div>
            <div className="border-t border-white/5 pt-1.5">
              <p className="text-white/30 text-[10px]">إجمالي كل الوقت</p>
              <p className="text-white/50 font-bold text-xs">{totalSYP.toLocaleString("ar-SY")} ل.س</p>
            </div>
          </motion.div>
        </div>

        {/* Debt section */}
        {deferred.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-4 space-y-3 border border-orange-400/25 relative overflow-hidden"
            style={{ background: "linear-gradient(135deg,rgba(251,146,60,0.1),rgba(251,146,60,0.03))" }}>
            <div className="absolute top-0 left-0 w-16 h-16 rounded-full bg-orange-400/10 blur-2xl" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-orange-400/20 flex items-center justify-center"><AlertCircle size={14} className="text-orange-400" /></div>
                <span className="text-orange-400 text-sm font-bold">المبالغ الآجلة (ديون)</span>
              </div>
              <span className="text-orange-400/70 text-xs font-bold">{deferred.length} حجز</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {deferredUSD > 0 && (
                <div className="bg-orange-400/8 border border-orange-400/15 rounded-xl px-3 py-2 text-center">
                  <p className="text-orange-300 font-black text-lg" dir="ltr">${deferredUSD.toLocaleString()}</p>
                  <p className="text-orange-400/50 text-[10px]">دولار</p>
                </div>
              )}
              {deferredSYP > 0 && (
                <div className="bg-orange-400/8 border border-orange-400/15 rounded-xl px-3 py-2 text-center">
                  <p className="text-orange-300 font-black text-base leading-tight">{deferredSYP.toLocaleString("ar-SY")} ل.س</p>
                  <p className="text-orange-400/50 text-[10px]">ليرة سورية</p>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              {deferred.map(b => {
                const r = resolveBooking(b, rate);
                const isPartial = b.paymentStatus === "partial";
                return (
                  <div key={b.id} className="flex items-start justify-between text-xs border-t border-orange-400/10 pt-1.5 gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-white/70 font-semibold">{b.userName}</p>
                        {isPartial && <span className="text-[9px] text-purple-400 border border-purple-400/20 rounded px-1 bg-purple-400/8">جزئي</span>}
                      </div>
                      <p className="text-white/30 font-mono">{format(new Date(b.date + "T00:00:00"), "d MMM", { locale: arSA })} · {fmtTime12(b.time)}</p>
                      {isPartial && (b.paidAmount || b.remainingAmount) && (
                        <p className="text-white/25 text-[9px] mt-0.5">
                          {b.paidAmount ? `✅ ${b.paidAmount}` : ""}
                          {b.paidAmount && b.remainingAmount ? "  " : ""}
                          {b.remainingAmount ? `⏳ ${b.remainingAmount}` : ""}
                        </p>
                      )}
                    </div>
                    <span className="text-orange-400 font-bold flex-shrink-0">
                      {isPartial
                        ? (b.remainingAmount ?? "—")
                        : r.syp > 0 ? `${r.syp.toLocaleString("ar-SY")} ل.س` : `$${r.usd}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Exchange rate editor */}
        <div className="bg-white/3 border border-white/8 rounded-2xl px-4 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs text-white/40">سعر الصرف المعتمد</div>
            {canEditRate && !editingRate && (
              <button onClick={() => { setRateInput(String(rate)); setEditingRate(true); }}
                className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors border border-white/10 rounded-lg px-2.5 py-1 hover:border-white/30">
                <Pencil size={11} /> تعديل
              </button>
            )}
            {canEditRate && editingRate && (
              <div className="flex items-center gap-1.5">
                <button onClick={() => setEditingRate(false)} className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white/70"><X size={13} /></button>
                <button onClick={saveRate} className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 hover:bg-emerald-500/30"><Check size={13} /></button>
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {!editingRate ? (
              <motion.div key="display" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2">
                <span className="text-white font-black text-lg" dir="ltr">1$ = {rate.toLocaleString("ar-SY")} ل.س</span>
              </motion.div>
            ) : (
              <motion.div key="edit" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2">
                <span className="text-white/50 text-sm flex-shrink-0">1$ =</span>
                <input value={rateInput} onChange={e => setRateInput(e.target.value.replace(/[^0-9]/g, ""))}
                  onKeyDown={e => e.key === "Enter" && saveRate()} dir="ltr" autoFocus inputMode="numeric"
                  className="flex-1 bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-primary/60" placeholder="13500" />
                <span className="text-white/50 text-sm flex-shrink-0">ل.س</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 text-[10px] text-white/25 pt-0.5">
            <span>نقدي بدون مبلغ → {(DEFAULT_USD * rate).toLocaleString("ar-SY")} ل.س</span>
            <span>·</span>
            <span>شام كاش بدون مبلغ → ${DEFAULT_USD}</span>
          </div>
        </div>

        {/* Separator */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-white/5" />
          <span className="text-white/30 text-xs flex items-center gap-1.5"><Calendar size={11} /> تفاصيل المباريات</span>
          <div className="flex-1 h-px bg-white/5" />
        </div>

        {isLoading && <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-28 rounded-2xl bg-card/50 animate-pulse" />)}</div>}

        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-14 text-white/30">
            <Calendar size={36} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">لا توجد مباريات في هذه الفترة</p>
          </div>
        )}

        <div className="space-y-2 pb-2">
          {filtered.map((b, i) => {
            const resolved  = resolveBooking(b, rate);
            const isSYP     = resolved.syp > 0;
            const isDeferred = b.paymentStatus === "deferred";
            return (
              <motion.div key={b.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="bg-card border border-white/5 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-white font-bold text-sm">🔵 {b.team1} <span className="text-white/30 mx-0.5">×</span> {b.team2} 🔴</p>
                  <span className="text-[10px] font-mono text-white/25 flex-shrink-0">#{b.id}</span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-white/50">
                  <span className="flex items-center gap-1"><Calendar size={11} className="text-secondary" />{format(new Date(b.date + "T00:00:00"), "d MMM yyyy", { locale: arSA })}</span>
                  <span className="flex items-center gap-1"><Clock size={11} className="text-primary" />{fmtTime12(b.time)} — {fmtTime12(b.endTime)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/5 pt-2">
                  <div className="flex items-center gap-2">
                    <span className="text-white/40 text-xs">{b.userName}</span>
                    {resolved.isDefault && <span className="text-white/20 text-[9px] border border-white/10 rounded px-1.5 py-0.5">افتراضي</span>}
                    {isDeferred && <span className="text-orange-400 text-[9px] border border-orange-400/20 rounded px-1.5 py-0.5 bg-orange-400/8">آجل</span>}
                  </div>
                  {isSYP
                    ? <span className="text-emerald-400 font-black text-base">{resolved.syp.toLocaleString("ar-SY")} ل.س</span>
                    : <span className="text-blue-400 font-black text-base">${resolved.usd.toLocaleString()}</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <AdminNav />
    </div>
  );
}
