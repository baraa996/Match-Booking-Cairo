import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BottomNav } from "@/components/BottomNav";
import { AdminNav } from "@/components/AdminNav";
import { useAuth } from "@/context/AuthContext";
import { MapPin, ChevronRight, ChevronLeft, Timer, Clock } from "lucide-react";
import { format, addDays, startOfToday } from "date-fns";
import { arSA } from "date-fns/locale";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface Slot {
  time: string;
  endTime: string;
  booked: boolean;
  team1: string | null;
  team2: string | null;
  status: string | null;
}

function parseDateTimeToMs(dateStr: string, timeStr: string): number {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const [h, m] = timeStr.split(":").map(Number);
  return new Date(y, mo - 1, d, h, m, 0).getTime();
}

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const min = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0) return `${String(h).padStart(2,"0")}:${String(min).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  return `${String(min).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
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

function LiveTimer({ startMs, endMs }: { startMs: number; endMs: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const elapsed = now - startMs;
  const remaining = endMs - now;
  return (
    <div className="flex flex-col items-end gap-0.5">
      <div className="flex items-center gap-1 text-green-400 font-mono font-bold text-xs">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
        {formatDuration(elapsed)}
      </div>
      <p className="text-white/30 text-[10px]">متبقٍ: {formatDuration(remaining)}</p>
    </div>
  );
}

function Countdown({ targetMs }: { targetMs: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const diff = targetMs - now;
  if (diff <= 0) return null;
  return (
    <div className="flex items-center gap-1 text-secondary font-mono font-bold text-xs">
      <Timer size={11} className="text-secondary" />
      {formatDuration(diff)}
    </div>
  );
}

export default function Schedule() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(startOfToday());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(iv);
  }, []);

  const Nav = user?.role === "admin" ? AdminNav : BottomNav;
  const dateStr = format(currentDate, "yyyy-MM-dd");
  const isToday = dateStr === format(startOfToday(), "yyyy-MM-dd");

  const { data, isLoading } = useQuery<{ schedule: Slot[] }>({
    queryKey: ["schedule", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/schedule?date=${dateStr}`);
      if (!res.ok) throw new Error("فشل التحميل");
      return res.json();
    },
    refetchInterval: 30_000,
  });

  const slots = data?.schedule ?? [];

  const nextBooked = isToday
    ? slots.find(s => {
        const startMs = parseDateTimeToMs(dateStr, s.time);
        return !s.booked && startMs > now;
      })
    : null;

  const formatDate = (d: Date) => format(d, "EEEE، d MMMM", { locale: arSA });

  return (
    <div className="min-h-screen bg-background pb-36">

      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-white/5">
        <div className="p-6 pb-3 flex items-center justify-between">
          <h1 className="text-white font-bold text-xl">جدول المباريات</h1>
          {isToday && (
            <div className="flex items-center gap-1.5 text-xs text-white/40">
              <Clock size={13} className="text-primary" />
              <span>{format(new Date(), "HH:mm")}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 px-6 pb-4">
          <button
            onClick={() => setCurrentDate(d => { const n = new Date(d); n.setDate(n.getDate() - 1); return n; })}
            className="w-9 h-9 rounded-full bg-card border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/5 transition-colors shrink-0"
          >
            <ChevronRight size={18} />
          </button>
          <div className="flex-1 text-center">
            <p className="text-white font-bold text-base">{formatDate(currentDate)}</p>
            <p className="text-white/40 text-xs mt-0.5">{format(currentDate, "yyyy")}</p>
          </div>
          <button
            onClick={() => setCurrentDate(d => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; })}
            className="w-9 h-9 rounded-full bg-card border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/5 transition-colors shrink-0"
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto px-6 pb-4 snap-x hide-scrollbar">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(startOfToday(), i);
            const ds = format(d, "yyyy-MM-dd");
            const isActive = ds === dateStr;
            const DAY_NAMES = ["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
            return (
              <button
                key={i}
                onClick={() => setCurrentDate(d)}
                className={`snap-center shrink-0 flex flex-col items-center gap-0.5 px-2 py-2.5 rounded-2xl border text-xs transition-all ${
                  isActive ? "border-primary text-white font-bold" : "bg-card border-white/5 text-white/50 hover:bg-white/5"
                }`}
                style={{ minWidth: 52, ...(isActive ? { background: "linear-gradient(135deg,rgba(16,200,120,0.2),rgba(34,120,220,0.2))" } : {}) }}
              >
                <span className="font-bold text-sm">{format(d, "d")}</span>
                <span className="text-[9px] opacity-70 whitespace-nowrap">{DAY_NAMES[d.getDay()]}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="p-6 space-y-3">
        {isLoading && (
          <div className="text-center py-12 text-white/40">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p>جاري التحميل...</p>
          </div>
        )}

        {!isLoading && slots.length === 0 && (
          <div className="text-center py-16 text-white/30">
            <p className="text-4xl mb-3">📅</p>
            <p>لا توجد بيانات لهذا اليوم</p>
          </div>
        )}

        {slots.map((slot, i) => {
          const startMs = parseDateTimeToMs(dateStr, slot.time);
          const endMs   = parseDateTimeToMs(dateStr, slot.endTime);
          const isLive   = isToday && now >= startMs && now < endMs;
          const isPast   = isToday && now >= endMs;
          const isNext   = isToday && nextBooked?.time === slot.time;

          return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              key={slot.time}
              className={`border rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden transition-all ${
                isLive
                  ? "bg-green-500/10 border-green-500/30"
                  : isPast && !slot.booked
                  ? "bg-card/40 border-white/5 opacity-50"
                  : slot.booked
                  ? "bg-card border-white/5"
                  : isNext
                  ? "bg-secondary/10 border-secondary/30"
                  : "bg-card border-white/5"
              }`}
            >
              {isLive && (
                <div className="absolute top-0 right-0 w-20 h-20 bg-green-400/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
              )}

              <div className="w-20 text-center border-l border-white/10 pl-3 shrink-0">
                <p className="text-white font-mono font-bold text-sm">{fmtTime12(slot.time)}</p>
                <p className="text-white/30 text-[10px] mt-0.5">{fmtTime12(slot.endTime)}</p>
              </div>

              <div className="flex-1 min-w-0">
                {slot.booked ? (
                  <>
                    <div className="flex items-center gap-1.5 mb-1">
                      <MapPin size={11} className="text-white/30 shrink-0" />
                      <span className="text-white/40 text-xs">
                        {slot.status === "pending" ? "بانتظار الموافقة" : "محجوز"}
                      </span>
                    </div>
                    <p className="text-white font-bold text-sm truncate">
                      {slot.team1} × {slot.team2}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-primary font-bold text-sm">متاح للحجز</p>
                    {isNext && (
                      <p className="text-secondary/70 text-xs mt-0.5">الوقت التالي المتاح</p>
                    )}
                  </>
                )}
              </div>

              <div className="shrink-0 flex flex-col items-end gap-1">
                {isLive ? (
                  <LiveTimer startMs={startMs} endMs={endMs} />
                ) : isNext && !slot.booked ? (
                  <Countdown targetMs={startMs} />
                ) : slot.booked ? (
                  <div className="bg-white/5 text-white/50 px-3 py-1.5 rounded-full text-xs font-semibold border border-white/5">
                    محجوز
                  </div>
                ) : isPast ? (
                  <div className="text-white/20 text-xs">انتهى</div>
                ) : (
                  <Link href="/book">
                    <div className="bg-primary/20 text-primary px-3 py-1.5 rounded-full text-xs font-bold border border-primary/20 cursor-pointer hover:bg-primary/30 transition-colors">
                      احجز
                    </div>
                  </Link>
                )}
              </div>
            </motion.div>
          );
        })}
      </main>

      <Nav />
    </div>
  );
}
