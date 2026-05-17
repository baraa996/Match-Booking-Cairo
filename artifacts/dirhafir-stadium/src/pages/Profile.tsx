import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { BottomNav } from "@/components/BottomNav";
import { AdminNav } from "@/components/AdminNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  User, Phone, Lock, Bell, BellOff, MessageCircle,
  ChevronRight, Check, RefreshCw, LogOut, Trophy, Star,
  Thermometer, Wind, Droplets,
} from "lucide-react";

/* ── Weather for Maskana, Syria ── */
interface WeatherData {
  temp: number;
  code: number;
  windspeed: number;
  humidity: number;
}

function getWeatherLabel(code: number): { label: string; emoji: string } {
  if (code === 0)                    return { label: "صافٍ",         emoji: "☀️" };
  if (code <= 3)                     return { label: "غائم جزئياً",  emoji: "⛅" };
  if (code <= 48)                    return { label: "ضبابي",         emoji: "🌫️" };
  if (code <= 67)                    return { label: "ممطر",          emoji: "🌧️" };
  if (code <= 77)                    return { label: "ثلجي",          emoji: "❄️" };
  if (code <= 86)                    return { label: "زخات مطر",      emoji: "🌦️" };
  return                                    { label: "عاصفة رعدية",  emoji: "⛈️" };
}

function useWeather() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  useEffect(() => {
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=36.07&longitude=38.37" +
      "&current=temperature_2m,weathercode,windspeed_10m,relative_humidity_2m" +
      "&timezone=Asia%2FDamascus"
    )
      .then(r => r.json())
      .then(d => setWeather({
        temp:      Math.round(d.current.temperature_2m),
        code:      d.current.weathercode,
        windspeed: Math.round(d.current.windspeed_10m),
        humidity:  d.current.relative_humidity_2m,
      }))
      .catch(() => {});
  }, []);
  return weather;
}

/* ── Loyalty stats ── */
interface UserStats {
  approvedCount: number;
  points: number;
  level: string;
  levelAr: string;
  icon: string;
  color: string;
  nextLevel: number | null;
  nextLevelAr: string | null;
  badges: { id: string; name: string; icon: string; earned: boolean }[];
}

const API = "/api";

type EditField = "name" | "phone" | "password" | null;

const ADMIN_WA = "https://wa.me/905344896894";

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const [, setLocation] = useLocation();
  const Nav = user?.role === "admin" ? AdminNav : BottomNav;
  const weather = useWeather();

  const [editField, setEditField] = useState<EditField>(null);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [notifs, setNotifs] = useState(() => localStorage.getItem("notifs") !== "off");
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    if (!user?.phone || user.role === "admin" || user.role === "subadmin") return;
    fetch(`${API}/users/stats?phone=${encodeURIComponent(user.phone)}`)
      .then(r => r.json())
      .then(d => setStats(d))
      .catch(() => {});
  }, [user?.phone]);

  const toggleNotifs = () => {
    const next = !notifs;
    setNotifs(next);
    localStorage.setItem("notifs", next ? "on" : "off");
  };

  const openEdit = (f: EditField) => {
    setEditField(f);
    setValue("");
    setError("");
    setSuccess("");
  };

  const handleSave = async () => {
    if (!editField || !value.trim()) { setError("أدخل القيمة الجديدة"); return; }
    if (editField === "name" && value.trim().length < 2) { setError("الاسم قصير جداً"); return; }
    if (editField === "password" && value.trim().length < 4) { setError("كلمة السر يجب أن تكون 4 أحرف على الأقل"); return; }
    setLoading(true); setError(""); setSuccess("");
    const r = await updateProfile(editField, value.trim());
    setLoading(false);
    if (r.success) {
      setSuccess("تم الحفظ بنجاح ✓");
      setTimeout(() => { setEditField(null); setSuccess(""); }, 1200);
    } else {
      setError(r.error || "حدث خطأ");
    }
  };

  const handleLogout = () => { logout(); setLocation("/login"); };

  const label: Record<NonNullable<EditField>, string> = {
    name: "الاسم الكامل",
    phone: "رقم الهاتف الجديد",
    password: "كلمة السر الجديدة",
  };
  const placeholder: Record<NonNullable<EditField>, string> = {
    name: "أدخل الاسم الجديد",
    phone: "مثال: +963912345678",
    password: "كلمة سر جديدة",
  };

  return (
    <div className="min-h-screen bg-background pb-28 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full opacity-15 blur-[100px] bg-primary" />
      </div>

      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-white/5 px-6 py-4 flex items-center gap-3">
        <h1 className="text-white font-bold text-xl flex-1">الملف الشخصي</h1>
      </header>

      <main className="relative z-10 px-6 py-6 space-y-4">

        {/* Avatar card */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-white/5 rounded-3xl p-5 flex items-center gap-4"
          style={{ background: "linear-gradient(135deg,rgba(16,200,120,0.07),rgba(34,120,220,0.07))" }}>
          <div className="relative">
            <div className="w-16 h-16 rounded-full flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg,#10c878,#2278dc)" }}>
              <span className="text-white font-black text-2xl">{user?.name?.[0] ?? "؟"}</span>
            </div>
            {stats && (
              <span className="absolute -bottom-1 -right-1 text-lg leading-none">{stats.icon}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white/40 text-xs font-medium mb-0.5">مرحباً بك</p>
            <p className="text-white font-bold text-xl truncate leading-tight">{user?.name}</p>
            <p className="text-white/40 text-xs font-mono mt-1" dir="ltr">{user?.phone}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                user?.role === "admin" ? "bg-primary/20 text-primary" : "bg-white/10 text-white/50"
              }`}>
                {user?.role === "admin" ? "مدير" : "مشترك"}
              </span>
              {stats && (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: `${stats.color}22`, color: stats.color }}>
                  {stats.levelAr}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Loyalty points card — subscribers only */}
        {stats && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}
            className="rounded-3xl overflow-hidden border border-white/5 relative"
            style={{ background: "linear-gradient(135deg,rgba(34,120,220,0.12),rgba(16,200,120,0.08))" }}>
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: `radial-gradient(circle at 80% 20%, ${stats.color}18 0%, transparent 60%)` }} />

            <div className="relative z-10 p-5">
              <div className="flex items-center justify-between mb-4">
                <button onClick={() => setLocation("/leaderboard")}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border"
                  style={{ color: stats.color, borderColor: `${stats.color}40`, background: `${stats.color}15` }}>
                  <Trophy size={12} />
                  المتصدرون
                </button>
                <div className="flex items-center gap-2">
                  <Star size={15} className="text-yellow-400" />
                  <p className="text-white/50 text-xs font-semibold">نقاط الولاء</p>
                </div>
              </div>

              {/* Points + Level row */}
              <div className="flex items-end justify-between mb-4">
                <div>
                  <p className="text-white/40 text-[10px] mb-0.5">المستوى الحالي</p>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{stats.icon}</span>
                    <p className="text-white font-black text-2xl leading-none"
                      style={{ color: stats.color }}>{stats.levelAr}</p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-white/40 text-[10px] mb-0.5 text-right">النقاط</p>
                  <p className="font-black text-3xl leading-none" style={{ color: stats.color }}>{stats.points}</p>
                </div>
              </div>

              {/* Progress bar */}
              {stats.nextLevel !== null && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] text-white/40">
                    <span>التالي: {stats.nextLevelAr} ({stats.nextLevel} نقطة)</span>
                    <span>{stats.points}/{stats.nextLevel}</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${Math.min(100, (stats.points / stats.nextLevel) * 100)}%`,
                        background: `linear-gradient(90deg, ${stats.color}, ${stats.color}aa)`,
                      }} />
                  </div>
                </div>
              )}

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-white/5 rounded-2xl p-3 text-center">
                  <p className="text-white font-black text-xl">{stats.approvedCount}</p>
                  <p className="text-white/40 text-[10px] mt-0.5">حجز موافق عليه</p>
                </div>
                <div className="bg-white/5 rounded-2xl p-3 text-center">
                  <p className="font-black text-xl" style={{ color: stats.color }}>{stats.points}</p>
                  <p className="text-white/40 text-[10px] mt-0.5">نقطة مكتسبة</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Badges */}
        {stats && stats.badges.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="bg-card border border-white/5 rounded-3xl p-5">
            <p className="text-white/50 text-xs font-semibold mb-3 flex items-center gap-2">
              <span>🎖️</span> شارات الإنجاز
            </p>
            <div className="grid grid-cols-5 gap-2">
              {stats.badges.map(b => (
                <div key={b.id} className="flex flex-col items-center gap-1">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all ${
                    b.earned
                      ? "bg-white/10 shadow-lg"
                      : "bg-white/3 opacity-30 grayscale"
                  }`}>
                    {b.icon}
                  </div>
                  <p className={`text-[9px] text-center leading-tight ${b.earned ? "text-white/60" : "text-white/20"}`}>
                    {b.name}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Weather card */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }}
          className="bg-card border border-white/5 rounded-3xl px-5 py-4 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-32 h-32 rounded-full opacity-10 blur-2xl bg-sky-400 pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-white/40 text-[10px] font-semibold mb-1">مسكنة · الطقس الآن</p>
              {weather ? (
                <>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-black text-white leading-none">{weather.temp}°</span>
                    <span className="text-white/50 text-sm mb-1">م</span>
                  </div>
                  <p className="text-white/60 text-sm mt-1">{getWeatherLabel(weather.code).label}</p>
                </>
              ) : (
                <div className="flex items-center gap-2 text-white/30 text-sm">
                  <RefreshCw size={13} className="animate-spin" /> جاري التحميل...
                </div>
              )}
            </div>
            <div className="text-right">
              {weather ? (
                <>
                  <div className="text-5xl mb-2">{getWeatherLabel(weather.code).emoji}</div>
                  <div className="flex flex-col gap-1 items-end">
                    <span className="flex items-center gap-1 text-[11px] text-white/40">
                      <Wind size={10} /> {weather.windspeed} كم/س
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-white/40">
                      <Droplets size={10} /> {weather.humidity}%
                    </span>
                  </div>
                </>
              ) : (
                <Thermometer size={36} className="text-white/10" />
              )}
            </div>
          </div>
        </motion.div>

        {/* Settings list */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }}
          className="bg-card border border-white/5 rounded-3xl overflow-hidden">

          <SettingRow icon={<User size={18} className="text-primary" />} label="تغيير الاسم"
            sub={user?.name} onClick={() => openEdit("name")} />
          <div className="h-px bg-white/5 mx-4" />
          <SettingRow icon={<Phone size={18} className="text-secondary" />} label="تغيير رقم الهاتف"
            sub={user?.phone} onClick={() => openEdit("phone")} />
          <div className="h-px bg-white/5 mx-4" />
          <SettingRow icon={<Lock size={18} className="text-yellow-400" />} label="تغيير كلمة السر"
            sub="••••••" onClick={() => openEdit("password")} />
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.11 }}
          className="bg-card border border-white/5 rounded-3xl overflow-hidden">
          <button onClick={toggleNotifs}
            className="w-full flex items-center gap-4 px-5 py-4 hover:bg-white/5 transition-colors">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5">
              {notifs
                ? <Bell size={18} className="text-primary" />
                : <BellOff size={18} className="text-white/40" />}
            </div>
            <div className="flex-1 text-right">
              <p className="text-white text-sm font-semibold">الإشعارات</p>
              <p className="text-white/40 text-xs">{notifs ? "مفعّلة" : "معطّلة"}</p>
            </div>
            <div className={`w-12 h-6 rounded-full transition-colors relative ${notifs ? "bg-primary" : "bg-white/10"}`}>
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${notifs ? "left-6" : "left-0.5"}`} />
            </div>
          </button>
        </motion.div>

        {/* Contact admin */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.13 }}
          className="bg-card border border-white/5 rounded-3xl overflow-hidden">
          <a href={ADMIN_WA} target="_blank" rel="noreferrer"
            className="flex items-center gap-4 px-5 py-4 hover:bg-white/5 transition-colors">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-green-500/15">
              <MessageCircle size={18} className="text-green-400" />
            </div>
            <div className="flex-1 text-right">
              <p className="text-white text-sm font-semibold">التواصل مع الإدارة</p>
              <p className="text-white/40 text-xs">WhatsApp مباشر</p>
            </div>
            <ChevronRight size={16} className="text-white/30" />
          </a>
        </motion.div>

        {/* Logout */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="mt-6">
          <button onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/10 transition-colors text-sm font-semibold">
            <LogOut size={16} />
            تسجيل الخروج
          </button>
        </motion.div>
      </main>

      {/* Edit bottom sheet */}
      <AnimatePresence>
        {editField && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setEditField(null)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-[#0f1e36] border-t border-white/10 rounded-t-3xl p-6 space-y-5 pb-10">
              <div className="w-10 h-1 rounded-full bg-white/10 mx-auto -mt-1 mb-2" />
              <h2 className="text-white font-bold text-lg text-center">{label[editField]}</h2>

              <Input
                value={value}
                autoFocus
                onChange={e => { setValue(e.target.value); setError(""); }}
                onKeyDown={e => e.key === "Enter" && handleSave()}
                placeholder={placeholder[editField]}
                type="text"
                dir={editField === "phone" ? "ltr" : "rtl"}
                className="h-14 bg-white/5 border-white/10 text-white placeholder:text-white/25 rounded-xl focus:border-primary text-center"
              />

              {error && <p className="text-red-400 text-sm text-center">{error}</p>}
              {success && (
                <p className="text-green-400 text-sm text-center flex items-center justify-center gap-1.5">
                  <Check size={15} />{success}
                </p>
              )}

              {editField === "phone" && (
                <p className="text-white/30 text-xs text-center">سيُرسل إشعار للإدارة بالرقم الجديد</p>
              )}

              <Button onClick={handleSave} disabled={loading}
                className="w-full h-13 rounded-2xl font-bold text-base border-0 text-white disabled:opacity-60"
                style={{ background: "linear-gradient(90deg,#10c878,#2278dc)" }}>
                {loading
                  ? <span className="flex items-center gap-2"><RefreshCw size={18} className="animate-spin" />جاري الحفظ...</span>
                  : "حفظ التغييرات"}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Nav />
    </div>
  );
}

function SettingRow({
  icon, label, sub, onClick, note,
}: {
  icon: React.ReactNode;
  label: string;
  sub?: string;
  onClick: () => void;
  note?: string;
}) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-4 px-5 py-4 hover:bg-white/5 transition-colors text-right">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-semibold">{label}</p>
        <p className="text-white/40 text-xs truncate">{sub}</p>
        {note && <p className="text-yellow-400/60 text-[10px] mt-0.5">{note}</p>}
      </div>
      <ChevronRight size={16} className="text-white/30 shrink-0" />
    </button>
  );
}
