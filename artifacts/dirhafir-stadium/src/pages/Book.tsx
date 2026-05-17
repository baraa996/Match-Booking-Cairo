import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BottomNav } from "@/components/BottomNav";
import { AdminNav } from "@/components/AdminNav";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowRight, Calendar as CalendarIcon, Clock, Users,
  CheckCircle2, Copy, Check, Banknote, Wallet, Lock,
  Repeat, Heart, Share2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { format, addDays } from "date-fns";
import { arSA } from "date-fns/locale";

const FAV_KEY        = "maskanah_fav_times";
const SHAM_CASH_QR   = "/shamcash-qr.jpg";
const SHAM_CASH_CODE = "20dc9013ef24f5a75884575d803433d4";
const API = "/api";

const TIMES = (() => {
  const list: string[] = [];
  let minutes = 7 * 60;
  while (minutes <= 22 * 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    list.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    minutes += 90;
  }
  return list;
})();

function calcEndTime(start: string): string {
  const [hh, mm] = start.split(":").map(Number);
  const total = hh * 60 + mm + 90;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function formatArabicDate(d: string): string {
  try { return format(new Date(d), "EEEE، d MMMM yyyy", { locale: arSA }); } catch { return d; }
}

function formatTime12(t: string): string {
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

export default function Book() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const Nav = user?.role === "admin" ? AdminNav : BottomNav;

  const today   = new Date();
  const minDate = format(today, "yyyy-MM-dd");
  const maxDate = format(addDays(today, 90), "yyyy-MM-dd");

  const [step,       setStep]       = useState(1);
  const [date,       setDate]       = useState(minDate);
  const [time,       setTime]       = useState(TIMES[9]);
  const [team1,      setTeam1]      = useState("");
  const [team2,      setTeam2]      = useState("");
  const [payment,    setPayment]    = useState<"cash" | "shamcash" | "">("");
  const [invoice,    setInvoice]    = useState("");
  const [amount,     setAmount]     = useState("");
  const [currency,   setCurrency]   = useState<"SYP" | "USD">("SYP");
  const [copied,     setCopied]     = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [bookingIds, setBookingIds] = useState<number[]>([]);
  const [isMonthly,  setIsMonthly]  = useState(false);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);

  // Favourites — localStorage
  const [favTimes, setFavTimes] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"); } catch { return []; }
  });

  const toggleFav = (t: string) => {
    setFavTimes(prev => {
      const next = prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t];
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  };

  const endTime = calcEndTime(time);

  // Compute 4 weekly dates for monthly booking
  const monthlyDates = isMonthly
    ? Array.from({ length: 4 }, (_, i) =>
        format(addDays(new Date(date), i * 7), "yyyy-MM-dd"))
    : [date];

  // Fetch booked times whenever date changes
  useEffect(() => {
    fetch(`${API}/bookings/available?date=${date}`)
      .then(r => r.json())
      .then(d => setBookedTimes(d.bookedTimes ?? []))
      .catch(() => setBookedTimes([]));
  }, [date]);

  // If current selected time becomes booked, auto-select first free slot
  useEffect(() => {
    if (bookedTimes.includes(time)) {
      const free = TIMES.find(t => !bookedTimes.includes(t));
      if (free) setTime(free);
    }
  }, [bookedTimes]);

  const copyCode = () => {
    navigator.clipboard.writeText(SHAM_CASH_CODE).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submitBooking = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPhone: user?.phone,
          dates: monthlyDates,
          time,
          endTime,
          team1,
          team2,
          paymentMethod: payment,
          invoiceNumber: payment === "shamcash" ? invoice : undefined,
          amount: amount.trim() || undefined,
          currency: amount.trim() ? currency : undefined,
          isMonthly,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "حدث خطأ، حاول مجدداً"); return; }
      setBookingIds(data.bookingIds ?? []);
      setStep(4);
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  const goNext = () => {
    setError("");
    if (step === 2) {
      if (payment === "shamcash") setStep(3);
      else submitBooking();
    } else if (step === 3) {
      submitBooking();
    } else {
      setStep(s => s + 1);
    }
  };

  const goBack = () => {
    setError("");
    if (step === 1) setLocation("/home");
    else if (step === 3) setStep(2);
    else setStep(s => s - 1);
  };

  const resetForm = () => {
    setStep(1); setTeam1(""); setTeam2(""); setPayment("");
    setInvoice(""); setAmount(""); setCurrency("SYP");
    setBookingIds([]); setError(""); setIsMonthly(false);
  };

  const totalSteps = payment === "shamcash" ? 3 : 2;
  const stepLabels = payment === "shamcash"
    ? ["التاريخ والوقت", "التفاصيل", "الدفع"]
    : ["التاريخ والوقت", "التفاصيل"];

  return (
    <div className="min-h-screen bg-background pb-36">
      {/* Header */}
      <header className="p-6 pb-4 sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-white/5">
        <div className="flex items-center gap-4">
          <button onClick={goBack}
            className="w-10 h-10 rounded-full bg-card border border-white/10 flex items-center justify-center text-white hover:bg-white/5 transition-colors">
            <ArrowRight size={20} />
          </button>
          <h1 className="text-white font-bold text-xl">حجز جديد</h1>
        </div>
        {step < 4 && (
          <div className="mt-4 space-y-2">
            <div className="flex gap-2">
              {Array.from({ length: totalSteps }, (_, i) => (
                <div key={i}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i + 1 <= step ? "bg-primary" : "bg-white/10"}`} />
              ))}
            </div>
            <p className="text-white/40 text-xs text-center">
              {stepLabels[step - 1]} — الخطوة {step} من {totalSteps}
            </p>
          </div>
        )}
      </header>

      <main className="p-6">
        <AnimatePresence mode="wait">

          {/* ── Step 1: Date + Time ── */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">

              {/* Date */}
              <div className="space-y-3">
                <Label className="text-white/80 text-sm font-semibold flex items-center gap-2">
                  <CalendarIcon size={16} className="text-primary" /> تاريخ المباراة
                </Label>
                <input type="date" value={date} min={minDate} max={maxDate}
                  onChange={e => setDate(e.target.value)}
                  className="w-full h-14 rounded-xl border border-white/10 bg-card text-white px-4 text-base focus:outline-none focus:border-primary transition-colors"
                  style={{ colorScheme: "dark" }} dir="ltr" />
                {date && <p className="text-white/50 text-sm text-center">{formatArabicDate(date)}</p>}
              </div>

              {/* Favourites quick-picker */}
              {favTimes.length > 0 && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-yellow-500/5 border border-yellow-500/20 rounded-2xl p-4">
                  <p className="text-yellow-400/80 text-xs font-bold mb-2.5 flex items-center gap-1.5">
                    <Heart size={12} className="fill-yellow-400 text-yellow-400" /> أوقاتك المفضلة
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {favTimes.map(t => (
                      <button key={t}
                        onClick={() => !bookedTimes.includes(t) && setTime(t)}
                        disabled={bookedTimes.includes(t)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          bookedTimes.includes(t)
                            ? "bg-red-500/10 border-red-500/20 text-red-400/50 line-through cursor-not-allowed"
                            : time === t
                              ? "bg-yellow-500/20 border-yellow-500 text-yellow-300"
                              : "bg-white/5 border-white/10 text-white/70 hover:border-yellow-500/40"
                        }`}>
                        {formatTime12(t)}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Time slots */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-white/80 text-sm font-semibold flex items-center gap-2">
                    <Clock size={16} className="text-secondary" /> وقت البداية (90 دقيقة)
                  </Label>
                  <div className="flex items-center gap-2 text-xs text-white/40">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                    محجوز
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {TIMES.map(t => {
                    const isBooked   = bookedTimes.includes(t);
                    const isSelected = time === t && !isBooked;
                    const isFav      = favTimes.includes(t);
                    return (
                      <button key={t}
                        onClick={() => !isBooked && setTime(t)}
                        disabled={isBooked}
                        className={`py-3 rounded-xl border text-center transition-all flex flex-col items-center gap-0.5 relative
                          ${isBooked
                            ? "bg-red-500/10 border-red-500/30 text-red-400/60 cursor-not-allowed"
                            : isSelected
                              ? "bg-secondary/80 text-white border-secondary shadow-lg shadow-secondary/20"
                              : "bg-card border-white/5 text-white/70 hover:bg-white/5"}`}>
                        {isBooked && (
                          <Lock size={10} className="absolute top-1.5 left-1.5 text-red-400/50" />
                        )}
                        {!isBooked && (
                          <button
                            onClick={e => { e.stopPropagation(); toggleFav(t); }}
                            className="absolute top-1.5 left-1.5 p-0.5 rounded-md hover:bg-white/10 transition-colors">
                            <Heart size={10} className={isFav ? "fill-yellow-400 text-yellow-400" : "text-white/20"} />
                          </button>
                        )}
                        <span className="text-sm font-bold leading-tight">{formatTime12(t)}</span>
                        <span className={`text-[10px] ${isSelected ? "text-white/70" : isBooked ? "text-red-400/40" : "text-white/30"}`}>
                          ← {formatTime12(calcEndTime(t))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Monthly toggle */}
              <button
                onClick={() => setIsMonthly(v => !v)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${
                  isMonthly
                    ? "bg-primary/15 border-primary text-primary"
                    : "bg-card border-white/10 text-white/60 hover:bg-white/5"}`}>
                <div className="flex items-center gap-3">
                  <Repeat size={20} />
                  <div className="text-right">
                    <p className="font-bold text-sm">حجز شهري</p>
                    <p className={`text-xs mt-0.5 ${isMonthly ? "text-primary/70" : "text-white/30"}`}>
                      نفس اليوم ونفس الوقت لمدة 4 أسابيع
                    </p>
                  </div>
                </div>
                <div className={`w-11 h-6 rounded-full transition-all relative ${isMonthly ? "bg-primary" : "bg-white/10"}`}>
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isMonthly ? "right-1" : "left-1"}`} />
                </div>
              </button>

              {/* Monthly preview */}
              {isMonthly && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-primary/5 border border-primary/20 rounded-2xl p-4 space-y-2">
                  <p className="text-primary text-xs font-bold mb-3">📅 المواعيد الأربعة</p>
                  {monthlyDates.map((d, i) => (
                    <div key={d} className="flex justify-between text-sm">
                      <span className="text-white/70">{formatArabicDate(d)}</span>
                      <span className="text-white/40 text-xs">الأسبوع {i + 1}</span>
                    </div>
                  ))}
                </motion.div>
              )}

              <Button onClick={() => setStep(2)}
                className="w-full rounded-full h-14 text-base font-bold border-0 text-white"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                التالي
              </Button>
            </motion.div>
          )}

          {/* ── Step 2: Teams + Payment ── */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">

              {/* Summary */}
              <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-2 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
                <h3 className="text-white/60 text-xs border-b border-white/10 pb-2">ملخص الموعد</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-white font-mono font-bold">{formatTime12(time)} - {formatTime12(endTime)}</span>
                  <span className="text-white/50">الوقت</span>
                </div>
                {isMonthly ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-primary font-semibold text-xs">4 أسابيع متتالية</span>
                    <span className="text-white/50">الحجز الشهري</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-sm">
                    <span className="text-white font-semibold">{formatArabicDate(date)}</span>
                    <span className="text-white/50">التاريخ</span>
                  </div>
                )}
              </div>

              {/* Teams */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-white/80">🔵 الفريق الأول</Label>
                  <div className="relative">
                    <Users className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" size={18} />
                    <Input value={team1} onChange={e => setTeam1(e.target.value)}
                      placeholder="مثال: شباب مسكنة"
                      className="bg-card border-white/10 h-14 pl-4 pr-10 text-white placeholder:text-white/30 rounded-xl focus:border-primary" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-white/80">🔴 الفريق الثاني</Label>
                  <div className="relative">
                    <Users className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" size={18} />
                    <Input value={team2} onChange={e => setTeam2(e.target.value)}
                      placeholder="مثال: نسور الفرات"
                      className="bg-card border-white/10 h-14 pl-4 pr-10 text-white placeholder:text-white/30 rounded-xl focus:border-primary" />
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="space-y-3">
                <Label className="text-white/80 text-sm font-semibold">طريقة الدفع</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPayment("cash")}
                    className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                      payment === "cash"
                        ? "bg-green-500/15 border-green-500 text-green-400 shadow-lg shadow-green-500/10"
                        : "bg-card border-white/10 text-white/60 hover:bg-white/5"}`}>
                    <Banknote size={26} />
                    <span className="font-bold text-sm">نقدي</span>
                  </button>
                  <button onClick={() => setPayment("shamcash")}
                    className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                      payment === "shamcash"
                        ? "bg-blue-500/15 border-blue-500 text-blue-400 shadow-lg shadow-blue-500/10"
                        : "bg-card border-white/10 text-white/60 hover:bg-white/5"}`}>
                    <Wallet size={26} />
                    <span className="font-bold text-sm">شام كاش</span>
                  </button>
                </div>
              </div>

              {/* Amount */}
              {payment && (
                <div className="space-y-2">
                  <Label className="text-white/80 text-sm font-semibold">المبلغ المدفوع <span className="text-white/30 font-normal">(اختياري)</span></Label>
                  <div className="flex gap-2">
                    <div className="flex rounded-xl border border-white/10 overflow-hidden bg-card">
                      <button onClick={() => setCurrency("SYP")}
                        className={`px-3 py-2 text-xs font-bold transition-colors ${currency === "SYP" ? "bg-emerald-500/20 text-emerald-400" : "text-white/40 hover:text-white/70"}`}>
                        ل.س
                      </button>
                      <div className="w-px bg-white/10" />
                      <button onClick={() => setCurrency("USD")}
                        className={`px-3 py-2 text-xs font-bold transition-colors ${currency === "USD" ? "bg-blue-500/20 text-blue-400" : "text-white/40 hover:text-white/70"}`}>
                        $
                      </button>
                    </div>
                    <Input value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                      placeholder={currency === "SYP" ? "مثال: 50000" : "مثال: 10"}
                      dir="ltr" type="text" inputMode="decimal"
                      className="flex-1 bg-card border-white/10 h-11 px-4 text-white placeholder:text-white/30 rounded-xl focus:border-primary font-mono" />
                  </div>
                </div>
              )}

              {error && <p className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 rounded-xl p-3">{error}</p>}

              <Button onClick={goNext}
                disabled={!team1.trim() || !team2.trim() || !payment || loading}
                className="w-full rounded-full h-14 text-base font-bold border-0 text-white disabled:opacity-50"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                {loading ? "جاري الإرسال..." : payment === "shamcash" ? "التالي — ادفع عبر شام كاش" : "تأكيد الحجز"}
              </Button>
            </motion.div>
          )}

          {/* ── Step 3: Sham Cash ── */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">

              <div className="text-center space-y-1">
                <h2 className="text-white font-bold text-lg">ادفع عبر شام كاش</h2>
                <p className="text-white/50 text-sm">امسح الباركود أو انسخ الكود أدناه</p>
              </div>

              <div className="flex justify-center">
                <div className="rounded-3xl overflow-hidden border-4 border-white shadow-2xl shadow-blue-500/20" style={{ maxWidth: 260 }}>
                  <img src={SHAM_CASH_QR} alt="شام كاش باركود" className="w-full h-auto object-contain bg-white" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white/70 text-sm">كود الباركود</Label>
                <div className="flex items-center gap-2">
                  <Input readOnly value={SHAM_CASH_CODE} dir="ltr"
                    className="bg-card border-white/10 text-white/80 rounded-xl h-12 font-mono text-xs flex-1"
                    onFocus={e => e.target.select()} />
                  <button onClick={copyCode}
                    className={`h-12 px-4 rounded-xl border flex items-center gap-1.5 font-bold text-sm transition-all flex-shrink-0 ${
                      copied ? "bg-green-500/20 border-green-500 text-green-400" : "bg-card border-white/10 text-white/60 hover:bg-white/10"}`}>
                    {copied ? <><Check size={16} />تم!</> : <><Copy size={16} />نسخ</>}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-white/80 font-semibold">رقم الفاتورة <span className="text-red-400">*</span></Label>
                <p className="text-white/40 text-xs">أدخل رقم الفاتورة بعد إتمام الدفع من تطبيق شام كاش</p>
                <Input value={invoice} onChange={e => setInvoice(e.target.value)}
                  placeholder="مثال: 123456789" dir="ltr"
                  className="bg-card border-white/10 h-14 px-4 text-white placeholder:text-white/30 rounded-xl focus:border-primary font-mono" />
              </div>

              {error && <p className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 rounded-xl p-3">{error}</p>}

              <Button onClick={goNext} disabled={!invoice.trim() || loading}
                className="w-full rounded-full h-14 text-base font-bold border-0 text-white disabled:opacity-50"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                {loading ? "جاري الإرسال..." : "إرسال وانتظار الموافقة"}
              </Button>
            </motion.div>
          )}

          {/* ── Step 4: Done ── */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center py-8 text-center space-y-6">

              <div className="relative w-28 h-28 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-primary/30 animate-ping" />
                <div className="absolute inset-2 rounded-full border-4 border-primary/20 animate-pulse" />
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center relative z-10">
                  <CheckCircle2 className="text-primary w-8 h-8" />
                </div>
              </div>

              <div className="space-y-3 w-full">
                <h2 className="text-2xl font-bold text-white">تم إرسال الطلب!</h2>
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl px-5 py-4">
                  <p className="text-yellow-300 font-bold text-sm">⏳ بانتظار موافقة المدير</p>
                  <p className="text-yellow-400/60 text-xs mt-1">سيتم إشعارك قريباً عبر WhatsApp</p>
                </div>
              </div>

              {/* Booking details card */}
              <div className="w-full bg-card border border-white/10 rounded-2xl p-5 text-right space-y-3">
                <p className="text-white/50 text-xs border-b border-white/10 pb-2">تفاصيل الحجز</p>

                <div className="flex justify-between text-sm">
                  <span className="text-white font-semibold">{team1} × {team2}</span>
                  <span className="text-white/50">الفريقان</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white font-mono font-semibold">{formatTime12(time)} - {formatTime12(endTime)}</span>
                  <span className="text-white/50">الوقت</span>
                </div>
                {isMonthly ? (
                  <div className="space-y-1.5 border-t border-white/5 pt-2">
                    <div className="flex justify-between text-xs text-white/50 mb-2">
                      <span>الحجز الشهري (4 أسابيع)</span>
                    </div>
                    {monthlyDates.map((d, i) => (
                      <div key={d} className="flex justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-white/60">{formatArabicDate(d)}</span>
                          {bookingIds[i] && <span className="text-white/30 font-mono text-xs">#{bookingIds[i]}</span>}
                        </div>
                        <span className="text-white/40 text-xs">أسبوع {i + 1}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-white font-semibold">{formatArabicDate(date)}</span>
                      <span className="text-white/50">التاريخ</span>
                    </div>
                    {bookingIds[0] && (
                      <div className="flex justify-between text-sm">
                        <span className="text-white font-mono font-semibold">#{bookingIds[0]}</span>
                        <span className="text-white/50">رقم الحجز</span>
                      </div>
                    )}
                  </>
                )}

                <div className="flex justify-between text-sm border-t border-white/5 pt-2">
                  <span className="text-white font-semibold">{payment === "cash" ? "نقدي" : "شام كاش"}</span>
                  <span className="text-white/50">الدفع</span>
                </div>
                {invoice && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white font-mono font-semibold">{invoice}</span>
                    <span className="text-white/50">رقم الفاتورة</span>
                  </div>
                )}
              </div>

              <div className="w-full space-y-3 pt-2">
                {/* Share via WhatsApp */}
                <button
                  onClick={() => {
                    const msg = encodeURIComponent(
                      `📋 تفاصيل الحجز:\n` +
                      `⚽ ${team1} × ${team2}\n` +
                      `📅 ${isMonthly ? "حجز شهري (4 أسابيع)" : monthlyDates[0]}\n` +
                      `🕐 ${formatTime12(time)} ← ${formatTime12(endTime)}\n` +
                      `💳 ${payment === "cash" ? "نقدي" : "شام كاش"}\n` +
                      `#${bookingIds[0] ?? "—"} — ملعب مسكنة الرياضي`
                    );
                    window.open(`https://wa.me/?text=${msg}`, "_blank");
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/15 transition-colors text-sm font-bold">
                  <Share2 size={16} />
                  مشاركة تفاصيل الحجز عبر WhatsApp
                </button>

                <Button onClick={resetForm}
                  className="w-full rounded-full h-14 border-0 text-white font-bold"
                  style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                  حجز جديد
                </Button>
                <Button onClick={() => setLocation("/home")}
                  className="w-full rounded-full h-14 border border-white/10 bg-card hover:bg-white/5 text-white">
                  العودة للرئيسية
                </Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
      <Nav />
    </div>
  );
}
