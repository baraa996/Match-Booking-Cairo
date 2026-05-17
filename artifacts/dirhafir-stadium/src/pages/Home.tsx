import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Star, LogOut, Clock, CheckCircle2, XCircle, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, startOfToday } from "date-fns";
import { arSA } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";

/* ── Weather for Maskana, Syria ── */
interface WeatherData { temp: number; code: number; windspeed: number; humidity: number; }

function getWeatherLabel(code: number): { label: string; emoji: string } {
  if (code === 0)  return { label: "صافٍ",        emoji: "☀️" };
  if (code <= 3)   return { label: "غائم جزئياً", emoji: "⛅" };
  if (code <= 48)  return { label: "ضبابي",        emoji: "🌫️" };
  if (code <= 67)  return { label: "ممطر",         emoji: "🌧️" };
  if (code <= 77)  return { label: "ثلجي",         emoji: "❄️" };
  if (code <= 86)  return { label: "زخات مطر",     emoji: "🌦️" };
  return                  { label: "عاصفة رعدية", emoji: "⛈️" };
}

function useWeather() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  useEffect(() => {
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=36.07&longitude=38.37" +
      "&current=temperature_2m,weathercode,windspeed_10m,relative_humidity_2m&timezone=Asia%2FDamascus"
    ).then(r => r.json()).then(d => setWeather({
      temp:      Math.round(d.current.temperature_2m),
      code:      d.current.weathercode,
      windspeed: Math.round(d.current.windspeed_10m),
      humidity:  d.current.relative_humidity_2m,
    })).catch(() => {});
  }, []);
  return weather;
}

interface Slot {
  time: string;
  endTime: string;
  booked: boolean;
  team1: string | null;
  team2: string | null;
  status: string | null;
}

interface Booking {
  id: number;
  date: string;
  time: string;
  endTime: string;
  team1: string;
  team2: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  rejectionReason: string | null;
  paymentMethod: string;
  createdAt: string;
}

function parseDT(dateStr: string, timeStr: string): number {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const [h, m] = timeStr.split(":").map(Number);
  return new Date(y, mo - 1, d, h, m, 0).getTime();
}

function fmtDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const min = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0)
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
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

function LiveMatchCard({ slot, dateStr }: { slot: Slot; dateStr: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const startMs = parseDT(dateStr, slot.time);
  const endMs = parseDT(dateStr, slot.endTime);
  const elapsed = now - startMs;
  const remaining = endMs - now;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="relative rounded-3xl overflow-hidden border border-green-500/30 bg-green-500/5 p-5"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-transparent to-transparent" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-green-400 text-xs font-bold">مباراة جارية الآن</span>
          </div>
          <span className="text-white/40 text-xs">{fmtTime12(slot.time)} – {fmtTime12(slot.endTime)}</span>
        </div>

        <div className="flex items-center justify-center gap-3 mb-4">
          <span className="text-white font-black text-base text-right flex-1 truncate">{slot.team1}</span>
          <div className="shrink-0 w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-lg">⚽</div>
          <span className="text-white font-black text-base text-left flex-1 truncate">{slot.team2}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-black/20 rounded-2xl p-3 text-center">
            <p className="text-green-400/60 text-[10px] mb-1">الوقت المنقضي</p>
            <p className="text-green-300 font-mono font-bold text-xl tracking-wider" dir="ltr">{fmtDuration(elapsed)}</p>
          </div>
          <div className="bg-black/20 rounded-2xl p-3 text-center">
            <p className="text-white/40 text-[10px] mb-1">الوقت المتبقي</p>
            <p className="text-white font-mono font-bold text-xl tracking-wider" dir="ltr">{fmtDuration(remaining)}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function NextMatchCard({ slot, dateStr }: { slot: Slot; dateStr: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const startMs = parseDT(dateStr, slot.time);
  const countdown = startMs - now;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="relative rounded-3xl overflow-hidden border border-secondary/30 bg-secondary/5 p-5"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 via-transparent to-transparent" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock size={13} className="text-secondary" />
            <span className="text-secondary text-xs font-bold">المباراة القادمة</span>
          </div>
          <span className="text-white/40 text-xs">{fmtTime12(slot.time)}</span>
        </div>

        {slot.booked ? (
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="text-white font-black text-base text-right flex-1 truncate">{slot.team1}</span>
            <div className="shrink-0 w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-lg">⚽</div>
            <span className="text-white font-black text-base text-left flex-1 truncate">{slot.team2}</span>
          </div>
        ) : (
          <p className="text-white/50 text-sm text-center mb-4">لا توجد مباراة مجدولة — الوقت متاح للحجز</p>
        )}

        <div className="bg-black/20 rounded-2xl p-3 text-center">
          <p className="text-secondary/60 text-[10px] mb-1">تبدأ بعد</p>
          <p className="text-secondary font-mono font-bold text-2xl tracking-wider" dir="ltr">{fmtDuration(countdown)}</p>
        </div>
      </div>
    </motion.div>
  );
}

const BOOKING_STATUS_CFG = {
  pending:   { label: "بانتظار الموافقة", color: "text-yellow-400",  bg: "bg-yellow-400/10 border-yellow-400/20",  icon: Clock        },
  approved:  { label: "مقبول",            color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20", icon: CheckCircle2 },
  rejected:  { label: "مرفوض",            color: "text-red-400",     bg: "bg-red-400/10 border-red-400/20",         icon: XCircle      },
  cancelled: { label: "ملغى",             color: "text-white/40",    bg: "bg-white/5 border-white/10",              icon: Ban          },
};

export default function Home() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [now, setNow] = useState(Date.now());
  const weather = useWeather();

  const handleLogout = () => { logout(); setLocation("/login"); };
  const today  = format(new Date(), "EEEE، d MMMM yyyy", { locale: arSA });
  const dateStr = format(startOfToday(), "yyyy-MM-dd");

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(iv);
  }, []);

  // Cleanup archive on mount (fire-and-forget)
  useEffect(() => {
    fetch("/api/bookings/cleanup", { method: "DELETE" }).catch(() => {});
  }, []);

  const { data } = useQuery<{ schedule: Slot[] }>({
    queryKey: ["schedule", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/schedule?date=${dateStr}`);
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    refetchInterval: 30_000,
  });

  const { data: myBookingsData } = useQuery<{ bookings: Booking[] }>({
    queryKey: ["myBookings", user?.phone],
    queryFn: async () => {
      if (!user?.phone) return { bookings: [] };
      const res = await fetch(`/api/bookings/user?phone=${encodeURIComponent(user.phone)}`);
      if (!res.ok) return { bookings: [] };
      return res.json();
    },
    enabled: !!user?.phone,
    refetchInterval: 60_000,
  });

  const slots = data?.schedule ?? [];
  const allMyBookings = myBookingsData?.bookings ?? [];

  const liveSlot = slots.find(s => {
    const startMs = parseDT(dateStr, s.time);
    const endMs = parseDT(dateStr, s.endTime);
    return s.booked && now >= startMs && now < endMs;
  }) ?? null;

  const nextSlot = slots.find(s => {
    const startMs = parseDT(dateStr, s.time);
    return startMs > now;
  }) ?? null;

  // Only the most recent booking (any status)
  const latestBooking = allMyBookings.length > 0
    ? allMyBookings.reduce((a, b) =>
        new Date(a.createdAt).getTime() >= new Date(b.createdAt).getTime() ? a : b
      )
    : null;

  return (
    <div className="min-h-screen bg-background pb-36 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full opacity-20 blur-[100px] bg-primary" />
        <div className="absolute top-40 left-0 w-[200px] h-[200px] rounded-full opacity-20 blur-[80px] bg-secondary" />
      </div>

      <div className="relative z-10">
        <header className="p-6 pb-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <p className="text-white/50 text-xs">{today}</p>
                {weather && (
                  <span className="flex items-center gap-1 bg-white/5 border border-white/8 rounded-full px-2 py-0.5">
                    <span className="text-sm leading-none">{getWeatherLabel(weather.code).emoji}</span>
                    <span className="text-white/60 text-[11px] font-semibold">{weather.temp}°</span>
                  </span>
                )}
              </div>
              <h1 className="text-white font-bold text-xl">مرحباً بكم 👋</h1>
              <p className="text-white/70 text-sm font-semibold mt-0.5">{user?.name}</p>
            </div>
            <button onClick={handleLogout}
              className="w-11 h-11 rounded-full bg-card border border-white/10 flex items-center justify-center text-white/50 hover:text-red-400 hover:border-red-400/30 transition-colors"
              data-testid="btn-logout">
              <LogOut size={18} />
            </button>
          </motion.div>
        </header>

        <main className="px-6 space-y-4 mt-2">

          {/* Hero CTA */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="relative rounded-3xl overflow-hidden bg-card border border-white/10 shadow-xl"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-secondary/20 opacity-50" />
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-primary/20 blur-3xl rounded-full" />
            <div className="p-6 relative z-10">
              <div className="inline-flex items-center gap-1.5 bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-semibold mb-4 border border-primary/20">
                <Star size={12} className="fill-primary" /> متاح للحجز
              </div>
              <h2 className="text-2xl font-bold text-white mb-2 leading-tight">احجز ملعبك<br />في ثوانٍ معدودة</h2>
              <p className="text-white/60 text-sm mb-6 max-w-[200px]">اختر التاريخ والوقت المناسب لك وفريقك وانطلق نحو الفوز.</p>
              <Link href="/book" className="inline-block">
                <Button
                  className="rounded-full border-0 font-bold px-6 h-12 shadow-lg shadow-primary/25 group text-white"
                  style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}
                  data-testid="btn-hero-book">
                  ابدأ الحجز الآن
                  <ArrowLeft className="mr-2 group-hover:-translate-x-1 transition-transform" size={18} />
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Live match */}
          {liveSlot && <LiveMatchCard slot={liveSlot} dateStr={dateStr} />}

          {/* Next match */}
          {nextSlot && <NextMatchCard slot={nextSlot} dateStr={dateStr} />}

          {/* Latest booking only */}
          {latestBooking && (() => {
            const cfg = BOOKING_STATUS_CFG[latestBooking.status];
            const Icon = cfg.icon;
            return (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
                className="bg-card border border-white/5 rounded-2xl p-4 space-y-2">
                <p className="text-white/40 text-[10px] font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={11} className="text-emerald-400" /> آخر حجز
                </p>
                <div className="flex items-center justify-between">
                  <p className="text-white font-semibold text-sm">🔵 {latestBooking.team1} <span className="text-white/30">ضد</span> {latestBooking.team2} 🔴</p>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${cfg.bg} ${cfg.color}`}>
                    <Icon size={10} /> {cfg.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-white/40">
                  <span>{format(new Date(latestBooking.date + "T00:00:00"), "d MMM yyyy", { locale: arSA })}</span>
                  <span>·</span>
                  <span className="font-mono">{fmtTime12(latestBooking.time)}</span>
                </div>
                {latestBooking.rejectionReason && (
                  <p className="text-xs text-red-400/70">سبب الرفض: {latestBooking.rejectionReason}</p>
                )}
              </motion.div>
            );
          })()}

        </main>
      </div>

      <BottomNav />
    </div>
  );
}
