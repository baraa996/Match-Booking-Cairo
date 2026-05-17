import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { AdminNav } from "@/components/AdminNav";
import {
  Calendar, CheckCircle2, XCircle, Clock, Users,
  BarChart2, Trophy, Plus, LogOut, RefreshCw,
  Banknote, Wallet, Receipt, Ban, Pencil, X,
  Archive, DollarSign, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const API = "/api";

interface Booking {
  id: number;
  userPhone: string;
  userName: string;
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
  status: "pending" | "approved" | "rejected" | "cancelled";
  rejectionReason: string | null;
  createdAt: string;
}

const statusConfig = {
  pending:   { label: "بانتظار الموافقة", color: "text-yellow-400",  bg: "bg-yellow-400/10 border-yellow-400/20"  },
  approved:  { label: "مقبول",            color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
  rejected:  { label: "مرفوض",            color: "text-red-400",     bg: "bg-red-400/10 border-red-400/20"         },
  cancelled: { label: "ملغى",             color: "text-white/40",    bg: "bg-white/5 border-white/10"              },
};

function formatDate(d: string) {
  try { return format(new Date(d), "d MMM yyyy", { locale: arSA }); } catch { return d; }
}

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

const TIME_SLOTS: { start: string; end: string }[] = [];
for (let h = 7; h < 22; ) {
  const sh = Math.floor(h), sm = Math.round((h - sh) * 60);
  const et = h + 1.5, eh = Math.floor(et), em = Math.round((et - eh) * 60);
  TIME_SLOTS.push({
    start: `${String(sh).padStart(2,"0")}:${String(sm).padStart(2,"0")}`,
    end:   `${String(eh).padStart(2,"0")}:${String(em).padStart(2,"0")}`,
  });
  h += 1.5;
}

async function patchBooking(id: number, status: string, extra?: { reason?: string; paymentStatus?: string; action?: string; paidAmount?: string; remainingAmount?: string }) {
  const res = await fetch(`${API}/bookings/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, ...extra }),
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || "خطأ"); }
}

async function markPaid(id: number) {
  await fetch(`${API}/bookings/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "markPaid" }),
  });
}

async function putBooking(id: number, data: Partial<Booking & EditState>) {
  const res = await fetch(`${API}/bookings/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || "خطأ"); }
}

async function fetchBookings(): Promise<Booking[]> {
  const res = await fetch(`${API}/bookings`);
  if (!res.ok) throw new Error("فشل تحميل الحجوزات");
  return (await res.json()).bookings;
}

interface EditState {
  date: string; time: string; endTime: string;
  team1: string; team2: string;
  paymentMethod: string; invoiceNumber: string;
  amount: string; currency: string;
  paymentStatus: string; paidAmount: string; remainingAmount: string;
}

function EditModal({ booking, onClose, onSave, saving }: {
  booking: Booking; onClose: () => void;
  onSave: (data: EditState) => void; saving: boolean;
}) {
  const [form, setForm] = useState<EditState>({
    date: booking.date, time: booking.time, endTime: booking.endTime,
    team1: booking.team1, team2: booking.team2,
    paymentMethod: booking.paymentMethod, invoiceNumber: booking.invoiceNumber ?? "",
    amount: booking.amount ?? "", currency: booking.currency ?? "SYP",
    paymentStatus: booking.paymentStatus ?? "",
    paidAmount: booking.paidAmount ?? "",
    remainingAmount: booking.remainingAmount ?? "",
  });
  const [err, setErr] = useState("");
  const set = (k: keyof EditState, v: string) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        className="w-full max-w-lg bg-[#0d1f35] border border-white/10 rounded-t-3xl flex flex-col"
        style={{ maxHeight: "90dvh" }}>

        {/* Header — fixed */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
          <h2 className="text-white font-bold text-base">تعديل الحجز #{booking.id}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/50 hover:text-white"><X size={16} /></button>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 px-5 pb-2 space-y-4">
          <div className="bg-white/5 rounded-xl px-4 py-2.5 text-xs text-white/50 flex justify-between">
            <span>{booking.userName}</span>
            <span dir="ltr" className="font-mono">{booking.userPhone}</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-white/60 text-xs font-semibold">التاريخ</label>
            <input type="date" value={form.date} onChange={e => set("date", e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary/50" />
          </div>

          <div className="space-y-1.5">
            <label className="text-white/60 text-xs font-semibold">الوقت (90 دقيقة)</label>
            <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto">
              {TIME_SLOTS.map(s => {
                const active = s.start === form.time;
                return (
                  <button key={s.start} type="button" onClick={() => { set("time", s.start); set("endTime", s.end); }}
                    className={`py-2 rounded-xl text-[11px] font-bold border transition-all ${active ? "border-primary text-white" : "border-white/10 text-white/40 hover:border-white/30"}`}
                    style={active ? { background: "linear-gradient(135deg,rgba(16,200,120,0.2),rgba(34,120,220,0.2))" } : {}}>
                    {fmtTime12(s.start)}<br /><span className="opacity-60">{fmtTime12(s.end)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-white/60 text-xs font-semibold">الفريقان</label>
            <input value={form.team1} onChange={e => set("team1", e.target.value)} placeholder="الفريق الأول"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-primary/50" />
            <input value={form.team2} onChange={e => set("team2", e.target.value)} placeholder="الفريق الثاني"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-primary/50" />
          </div>

          <div className="space-y-2">
            <label className="text-white/60 text-xs font-semibold">طريقة الدفع</label>
            <div className="grid grid-cols-2 gap-2">
              {[{ v: "cash", label: "نقدي", icon: "💵" }, { v: "shamcash", label: "شام كاش", icon: "📲" }].map(opt => (
                <button key={opt.v} type="button" onClick={() => set("paymentMethod", opt.v)}
                  className={`py-3 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${form.paymentMethod === opt.v ? "border-primary text-white" : "border-white/10 text-white/40 hover:border-white/30"}`}
                  style={form.paymentMethod === opt.v ? { background: "rgba(16,200,120,0.1)" } : {}}>
                  {opt.icon} {opt.label}
                </button>
              ))}
            </div>
            {form.paymentMethod === "shamcash" && (
              <input value={form.invoiceNumber} onChange={e => set("invoiceNumber", e.target.value)} placeholder="رقم الفاتورة"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-primary/50" />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-white/60 text-xs font-semibold">المبلغ الإجمالي <span className="text-white/30 font-normal">(اختياري)</span></label>
            <div className="flex gap-2">
              <div className="flex rounded-xl border border-white/10 overflow-hidden bg-white/5 flex-shrink-0">
                {[{ v: "SYP", label: "ل.س" }, { v: "USD", label: "$" }].map(c => (
                  <button key={c.v} type="button" onClick={() => set("currency", c.v)}
                    className={`px-3 py-2.5 text-xs font-bold transition-colors ${form.currency === c.v ? (c.v === "SYP" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400") : "text-white/40 hover:text-white/70"}`}>
                    {c.label}
                  </button>
                ))}
              </div>
              <input value={form.amount} onChange={e => set("amount", e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder={form.currency === "SYP" ? "مثال: 337500" : "مثال: 25"}
                dir="ltr" inputMode="decimal"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-primary/50 font-mono" />
            </div>
          </div>

          {/* Payment status */}
          <div className="space-y-2">
            <label className="text-white/60 text-xs font-semibold">حالة الدفع <span className="text-white/30 font-normal">(اختياري)</span></label>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { v: "paid",     label: "مدفوع ✅",  active: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
                { v: "deferred", label: "آجل ⏳",    active: "bg-orange-400/20 text-orange-400 border-orange-400/30"   },
                { v: "partial",  label: "جزئي 💰",   active: "bg-purple-400/20 text-purple-400 border-purple-400/30"   },
              ] as const).map(opt => (
                <button key={opt.v} type="button"
                  onClick={() => set("paymentStatus", form.paymentStatus === opt.v ? "" : opt.v)}
                  className={`py-2 rounded-xl text-[11px] font-bold border transition-all ${form.paymentStatus === opt.v ? opt.active : "bg-white/5 text-white/40 border-white/10 hover:border-white/25"}`}>
                  {opt.label}
                </button>
              ))}
            </div>

            {form.paymentStatus === "partial" && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-white/40 text-[10px] font-semibold block mb-1">المبلغ المدفوع</label>
                  <input value={form.paidAmount} onChange={e => set("paidAmount", e.target.value)}
                    placeholder="مثال: 10 $" dir="ltr"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-white/20 focus:outline-none focus:border-purple-400/50 font-mono" />
                </div>
                <div>
                  <label className="text-white/40 text-[10px] font-semibold block mb-1">المتبقي للسداد</label>
                  <input value={form.remainingAmount} onChange={e => set("remainingAmount", e.target.value)}
                    placeholder="مثال: 15 $" dir="ltr"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-white/20 focus:outline-none focus:border-purple-400/50 font-mono" />
                </div>
              </motion.div>
            )}
          </div>

          {err && <p className="text-red-400 text-xs text-center pb-1">{err}</p>}
        </div>

        {/* Sticky footer buttons — always visible */}
        <div className="flex gap-3 px-5 py-4 border-t border-white/8 bg-[#0d1f35] flex-shrink-0">
          <button onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-bold bg-white/5 text-white/60 border border-white/10 hover:bg-white/10 transition-colors">
            إلغاء
          </button>
          <button onClick={() => {
            if (!form.team1.trim() || !form.team2.trim()) { setErr("اسم الفريقين مطلوب"); return; }
            onSave(form);
          }} disabled={saving}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-white border-0 flex items-center justify-center gap-2 transition-opacity disabled:opacity-60"
            style={{ background: "linear-gradient(90deg,#10c878,#2278dc)" }}>
            {saving ? <RefreshCw size={15} className="animate-spin" /> : <Pencil size={15} />}
            حفظ التعديلات
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function AdminHome() {
  const { user, logout, canDo } = useAuth();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"active" | "archive">("active");
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [rejectingId,  setRejectingId]  = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError,  setRejectError]  = useState("");
  const [approvingId,      setApprovingId]      = useState<number | null>(null);
  const [approvalPay,      setApprovalPay]      = useState<"paid" | "deferred" | "partial">("paid");
  const [approvalPaidAmt,  setApprovalPaidAmt]  = useState("");
  const [approvalRemAmt,   setApprovalRemAmt]   = useState("");
  const [approvalCurrency, setApprovalCurrency] = useState<"SYP" | "USD">("SYP");
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editSaving,     setEditSaving]     = useState(false);

  const canApproveReject = canDo("approveReject");
  const canEditCancel    = canDo("editCancel");

  const { data: bookings = [], isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["bookings"],
    queryFn: fetchBookings,
    refetchInterval: 30_000,
  });

  const mutation = useMutation({
    mutationFn: ({ id, status, extra }: { id: number; status: string; extra?: { reason?: string; paymentStatus?: string; paidAmount?: string; remainingAmount?: string } }) =>
      patchBooking(id, status, extra),
    onMutate: ({ id }) => setActionLoading(id),
    onSettled: () => { setActionLoading(null); qc.invalidateQueries({ queryKey: ["bookings"] }); },
  });

  const markPaidMutation = useMutation({
    mutationFn: (id: number) => markPaid(id),
    onMutate: (id) => setActionLoading(id),
    onSettled: () => { setActionLoading(null); qc.invalidateQueries({ queryKey: ["bookings"] }); },
  });

  const handleApproveConfirm = (id: number) => {
    const cur = approvalCurrency === "SYP" ? "ل.س" : "$";
    const extra: { paymentStatus: string; paidAmount?: string; remainingAmount?: string } = {
      paymentStatus: approvalPay,
    };
    if (approvalPay === "partial") {
      extra.paidAmount      = approvalPaidAmt.trim() ? `${approvalPaidAmt.trim()} ${cur}` : undefined;
      extra.remainingAmount = approvalRemAmt.trim()  ? `${approvalRemAmt.trim()} ${cur}`  : undefined;
    }
    mutation.mutate({ id, status: "approved", extra });
    setApprovingId(null); setApprovalPay("paid"); setApprovalPaidAmt(""); setApprovalRemAmt("");
  };

  const handleRejectSubmit = (id: number) => {
    if (!rejectReason.trim()) { setRejectError("يجب كتابة سبب الرفض"); return; }
    mutation.mutate({ id, status: "rejected", extra: { reason: rejectReason.trim() } });
    setRejectingId(null); setRejectReason(""); setRejectError("");
  };

  const handleCancel = (id: number) => {
    if (!confirm("هل تريد إلغاء هذا الحجز؟ سيتم إشعار المشترك.")) return;
    mutation.mutate({ id, status: "cancelled" });
  };

  const handleEditSave = async (data: EditState) => {
    if (!editingBooking) return;
    setEditSaving(true);
    try { await putBooking(editingBooking.id, data); qc.invalidateQueries({ queryKey: ["bookings"] }); setEditingBooking(null); }
    catch (e) { alert((e as Error).message); }
    finally { setEditSaving(false); }
  };

  const handleLogout = () => { logout(); setLocation("/login"); };

  // 48h cutoff for archive
  const cutoff48h = Date.now() - 48 * 60 * 60 * 1000;

  const activeBookings  = bookings.filter(b => b.status === "pending" || b.status === "approved");
  const archiveBookings = bookings.filter(b =>
    (b.status === "rejected" || b.status === "cancelled") &&
    new Date(b.createdAt).getTime() > cutoff48h
  );

  const displayed = activeTab === "active" ? activeBookings : archiveBookings;

  const stats = {
    total:     bookings.length,
    pending:   bookings.filter(b => b.status === "pending").length,
    approved:  bookings.filter(b => b.status === "approved").length,
    cancelled: bookings.filter(b => b.status === "cancelled").length,
  };

  return (
    <div className="min-h-screen bg-background pb-36 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full opacity-15 blur-[100px] bg-primary" />
        <div className="absolute top-60 left-0 w-56 h-56 rounded-full opacity-15 blur-[80px] bg-secondary" />
      </div>

      <AnimatePresence>
        {editingBooking && (
          <EditModal booking={editingBooking} onClose={() => setEditingBooking(null)} onSave={handleEditSave} saving={editSaving} />
        )}
      </AnimatePresence>

      <header className="p-6 pb-4 relative z-10">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-yellow-400/15 text-yellow-400 px-3 py-1 rounded-full text-xs font-bold mb-2 border border-yellow-400/20">
              <Trophy size={12} /> {user?.role === "subadmin" ? "مشرف" : "لوحة المدير"}
            </div>
            <h1 className="text-white font-bold text-xl">مرحباً، {user?.name}</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => refetch()}
              className={`w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:border-white/30 transition-colors ${isFetching ? "animate-spin" : ""}`}>
              <RefreshCw size={16} />
            </button>
            <button onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-red-400 hover:border-red-400/30 transition-colors">
              <LogOut size={18} />
            </button>
          </div>
        </motion.div>
      </header>

      <div className="px-6 relative z-10 space-y-5">

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3">
          {[
            { label: "إجمالي",  value: stats.total,    icon: BarChart2,    color: "text-white" },
            { label: "بانتظار", value: stats.pending,   icon: Clock,        color: "text-yellow-400" },
            { label: "مقبول",   value: stats.approved,  icon: CheckCircle2, color: "text-emerald-400" },
            { label: "ملغى",    value: stats.cancelled, icon: Ban,          color: "text-white/40" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-card/50 border border-white/5 rounded-2xl p-4 flex flex-col gap-2">
              <Icon size={18} className={color} />
              <p className="text-white font-bold text-xl">{isLoading ? "—" : value}</p>
              <p className="text-white/40 text-xs">{label}</p>
            </div>
          ))}
        </motion.div>

        {/* Quick action */}
        {(user?.role === "admin" || canDo("editCancel")) && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Link href="/book">
              <Button className="w-full h-12 rounded-2xl font-bold border-0 text-white flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                <Plus size={18} /> إضافة حجز جديد
              </Button>
            </Link>
          </motion.div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 bg-white/5 rounded-2xl p-1">
          <button onClick={() => setActiveTab("active")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === "active" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70"}`}>
            المباريات النشطة
            {stats.pending > 0 && <span className="mr-1.5 bg-yellow-400 text-black text-[10px] font-black px-1.5 py-0.5 rounded-full">{stats.pending}</span>}
          </button>
          <button onClick={() => setActiveTab("archive")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === "archive" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70"}`}>
            <Archive size={14} /> الأرشيف
            {archiveBookings.length > 0 && <span className="bg-white/20 text-white/70 text-[10px] font-black px-1.5 py-0.5 rounded-full">{archiveBookings.length}</span>}
          </button>
        </div>

        {activeTab === "archive" && (
          <div className="bg-white/3 border border-white/8 rounded-xl px-3 py-2 text-[11px] text-white/30 flex items-center gap-2">
            <Archive size={11} className="text-white/20" />
            يتم مسح الأرشيف تلقائياً بعد 48 ساعة
          </div>
        )}

        {isLoading && <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-36 rounded-2xl bg-card/50 border border-white/5 animate-pulse" />)}</div>}
        {isError && (
          <div className="text-center py-12 text-red-400 space-y-3">
            <XCircle size={40} className="mx-auto opacity-50" />
            <p>فشل تحميل الحجوزات</p>
            <button onClick={() => refetch()} className="text-sm text-white/50 underline">إعادة المحاولة</button>
          </div>
        )}
        {!isLoading && !isError && displayed.length === 0 && (
          <div className="text-center py-16 text-white/30">
            <Users size={44} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">{activeTab === "active" ? "لا توجد مباريات نشطة" : "الأرشيف فارغ"}</p>
          </div>
        )}

        <div className="space-y-3 pb-2">
          <AnimatePresence>
            {displayed.map((b, i) => {
              const sc = statusConfig[b.status] ?? statusConfig.pending;
              const isProcessing = actionLoading === b.id;
              const isRejectOpen  = rejectingId  === b.id;
              const isApproveOpen = approvingId  === b.id;
              const isDeferred    = b.paymentStatus === "deferred" || b.paymentStatus === "partial";

              return (
                <motion.div key={b.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.04 }}
                  className="bg-card border border-white/5 rounded-2xl p-4 space-y-3 relative overflow-hidden">

                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-white font-bold">{b.userName}</p>
                      <p className="text-white/40 text-xs font-mono mt-0.5" dir="ltr">{b.userPhone}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${sc.bg} ${sc.color}`}>{sc.label}</span>
                      {b.status === "approved" && (() => {
                        const ps = b.paymentStatus;
                        if (ps === "deferred") return (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 bg-orange-400/15 text-orange-400 border border-orange-400/20">
                            <AlertCircle size={9} /> آجل
                          </span>
                        );
                        if (ps === "partial") return (
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 bg-purple-400/15 text-purple-400 border border-purple-400/20">
                              💰 جزئي
                            </span>
                            {(b.paidAmount || b.remainingAmount) && (
                              <span className="text-[9px] text-white/30 font-mono">
                                {b.paidAmount ? `✅ ${b.paidAmount}` : ""} {b.remainingAmount ? `⏳ ${b.remainingAmount}` : ""}
                              </span>
                            )}
                          </div>
                        );
                        return (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 bg-emerald-400/10 text-emerald-400 border border-emerald-400/20">
                            <CheckCircle2 size={9} /> مدفوع
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Teams */}
                  <div className="bg-white/5 rounded-xl px-3 py-2 text-sm text-center font-semibold text-white/90">
                    🔵 {b.team1} <span className="text-white/30 mx-1">ضد</span> {b.team2} 🔴
                  </div>

                  {/* Details */}
                  <div className="flex flex-wrap gap-3 text-xs text-white/50">
                    <div className="flex items-center gap-1"><Calendar size={12} className="text-secondary" /><span>{formatDate(b.date)}</span></div>
                    <div className="flex items-center gap-1"><Clock size={12} className="text-primary" /><span className="font-mono">{b.time} — {b.endTime}</span></div>
                    <div className="flex items-center gap-1">
                      {b.paymentMethod === "cash"
                        ? <><Banknote size={12} className="text-green-400" /><span>نقدي</span></>
                        : <><Wallet size={12} className="text-blue-400" /><span>شام كاش</span></>}
                    </div>
                    {b.invoiceNumber && <div className="flex items-center gap-1"><Receipt size={12} className="text-purple-400" /><span className="font-mono">{b.invoiceNumber}</span></div>}
                  </div>

                  {b.rejectionReason && (
                    <div className="bg-red-400/8 border border-red-400/20 rounded-xl px-3 py-2 text-xs text-red-300">
                      <span className="font-bold text-red-400">سبب الرفض: </span>{b.rejectionReason}
                    </div>
                  )}

                  <p className="text-white/20 text-[10px] font-mono">#{b.id} · {new Date(b.createdAt).toLocaleDateString("ar-SY")}</p>

                  {/* ── Pending actions ── */}
                  {b.status === "pending" && (
                    <div className="space-y-2 pt-1">
                      {canEditCancel && (
                        <button onClick={() => setEditingBooking(b)}
                          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-blue-400/10 text-blue-300 border border-blue-400/20 hover:bg-blue-400/20 transition-colors">
                          <Pencil size={13} /> تعديل التفاصيل
                        </button>
                      )}

                      {canApproveReject && !isApproveOpen && !isRejectOpen && (
                        <div className="flex gap-2">
                          <button onClick={() => { setApprovingId(b.id); setApprovalPay("paid"); }}
                            disabled={isProcessing}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/25 transition-colors disabled:opacity-50">
                            <CheckCircle2 size={14} /> قبول
                          </button>
                          <button onClick={() => { setRejectingId(b.id); setRejectError(""); setRejectReason(""); }}
                            disabled={isProcessing}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-red-400/10 text-red-400 border border-red-400/20 hover:bg-red-400/20 transition-colors disabled:opacity-50">
                            <XCircle size={14} /> رفض
                          </button>
                        </div>
                      )}

                      {/* Approval flow */}
                      {canApproveReject && isApproveOpen && (
                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                          className="space-y-2.5 border border-emerald-500/20 rounded-xl p-3 bg-emerald-400/5">
                          <p className="text-emerald-400 text-xs font-bold">حالة الدفع</p>

                          {/* 3 options */}
                          <div className="grid grid-cols-3 gap-1.5">
                            {([
                              { v: "paid"     as const, label: "مدفوع ✅",  active: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
                              { v: "deferred" as const, label: "آجل ⏳",    active: "bg-orange-400/20 text-orange-400 border-orange-400/30"   },
                              { v: "partial"  as const, label: "جزئي 💰",   active: "bg-purple-400/20 text-purple-400 border-purple-400/30"   },
                            ] as const).map(opt => (
                              <button key={opt.v}
                                onClick={() => { setApprovalPay(opt.v); setApprovalPaidAmt(""); setApprovalRemAmt(""); }}
                                className={`py-2 rounded-xl text-[11px] font-bold border transition-all ${approvalPay === opt.v ? opt.active : "bg-white/5 text-white/40 border-white/10 hover:border-white/25"}`}>
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          {/* Partial inputs */}
                          {approvalPay === "partial" && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                              className="space-y-2 pt-1">
                              {/* Currency */}
                              <div className="flex rounded-xl border border-white/10 overflow-hidden bg-white/5 w-fit">
                                {([{ v: "SYP" as const, label: "ل.س" }, { v: "USD" as const, label: "$" }] as const).map(c => (
                                  <button key={c.v} type="button" onClick={() => setApprovalCurrency(c.v)}
                                    className={`px-4 py-1.5 text-xs font-bold transition-colors ${approvalCurrency === c.v ? (c.v === "SYP" ? "bg-emerald-500/20 text-emerald-400" : "bg-blue-500/20 text-blue-400") : "text-white/40 hover:text-white/70"}`}>
                                    {c.label}
                                  </button>
                                ))}
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-white/40 text-[10px] font-semibold block mb-1">المبلغ المدفوع</label>
                                  <input value={approvalPaidAmt}
                                    onChange={e => setApprovalPaidAmt(e.target.value.replace(/[^0-9.]/g, ""))}
                                    placeholder="0" dir="ltr" inputMode="decimal"
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm font-mono placeholder-white/20 focus:outline-none focus:border-purple-400/50" />
                                </div>
                                <div>
                                  <label className="text-white/40 text-[10px] font-semibold block mb-1">المتبقي للسداد</label>
                                  <input value={approvalRemAmt}
                                    onChange={e => setApprovalRemAmt(e.target.value.replace(/[^0-9.]/g, ""))}
                                    placeholder="0" dir="ltr" inputMode="decimal"
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm font-mono placeholder-white/20 focus:outline-none focus:border-purple-400/50" />
                                </div>
                              </div>
                            </motion.div>
                          )}

                          <div className="flex gap-2 pt-1">
                            <button onClick={() => handleApproveConfirm(b.id)} disabled={isProcessing}
                              className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors disabled:opacity-50">
                              {isProcessing ? <RefreshCw size={13} className="animate-spin mx-auto" /> : "تأكيد القبول وإشعار المشترك"}
                            </button>
                            <button onClick={() => setApprovingId(null)}
                              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 text-white/50 border border-white/10 hover:bg-white/10">
                              إلغاء
                            </button>
                          </div>
                        </motion.div>
                      )}

                      {/* Reject flow */}
                      {canApproveReject && isRejectOpen && (
                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                          className="space-y-2 border border-red-400/20 rounded-xl p-3 bg-red-400/5">
                          <p className="text-red-400 text-xs font-bold">اكتب سبب الرفض</p>
                          <textarea value={rejectReason} onChange={e => { setRejectReason(e.target.value); setRejectError(""); }}
                            placeholder="مثال: الوقت محجوز مسبقاً..." rows={2}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 resize-none focus:outline-none focus:border-red-400/40" />
                          {rejectError && <p className="text-red-400 text-[11px]">{rejectError}</p>}
                          <div className="flex gap-2">
                            <button onClick={() => handleRejectSubmit(b.id)} disabled={isProcessing}
                              className="flex-1 py-2 rounded-xl text-xs font-bold bg-red-400/15 text-red-400 border border-red-400/30 hover:bg-red-400/25 disabled:opacity-50">
                              {isProcessing ? <RefreshCw size={13} className="animate-spin mx-auto" /> : "تأكيد الرفض وإشعار المشترك"}
                            </button>
                            <button onClick={() => setRejectingId(null)}
                              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 text-white/50 border border-white/10 hover:bg-white/10">
                              إلغاء
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* ── Approved actions ── */}
                  {b.status === "approved" && (
                    <div className="space-y-2 pt-1">
                      {isDeferred && (
                        <button onClick={() => markPaidMutation.mutate(b.id)} disabled={isProcessing}
                          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/25 transition-colors disabled:opacity-50">
                          {isProcessing ? <RefreshCw size={14} className="animate-spin" /> : <DollarSign size={14} />}
                          تحويل إلى مدفوع
                        </button>
                      )}
                      <div className="flex gap-2">
                        {canEditCancel && (
                          <>
                            <button onClick={() => setEditingBooking(b)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-blue-400/10 text-blue-300 border border-blue-400/20 hover:bg-blue-400/20 transition-colors">
                              <Pencil size={13} /> تعديل
                            </button>
                            <button onClick={() => handleCancel(b.id)} disabled={isProcessing}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-orange-400/10 text-orange-400 border border-orange-400/20 hover:bg-orange-400/20 transition-colors disabled:opacity-50">
                              {isProcessing ? <RefreshCw size={14} className="animate-spin" /> : <Ban size={14} />}
                              إلغاء الحجز
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      <AdminNav />
    </div>
  );
}
