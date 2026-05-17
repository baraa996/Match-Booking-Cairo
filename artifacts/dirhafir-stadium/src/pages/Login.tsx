import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft, Shield, ChevronRight, RefreshCw,
  ChevronDown, Lock, User, Phone, KeyRound,
} from "lucide-react";

const SYRIA_FLAG_SRC =
  "data:image/svg+xml," +
  "%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='15' viewBox='0 0 22 15'%3E" +
  "%3Crect width='22' height='5' y='0' fill='%23007A3D'/%3E" +
  "%3Crect width='22' height='5' y='5' fill='%23ffffff'/%3E" +
  "%3Crect width='22' height='5' y='10' fill='%23000000'/%3E" +
  "%3Cpolygon points='5.5,6.2 5.82,7.06 6.74,7.1 6.02,7.67 6.26,8.55 5.5,8.05 4.74,8.55 4.98,7.67 4.26,7.1 5.18,7.06' fill='%23CE1126'/%3E" +
  "%3Cpolygon points='11,6.2 11.32,7.06 12.24,7.1 11.52,7.67 11.76,8.55 11,8.05 10.24,8.55 10.48,7.67 9.76,7.1 10.68,7.06' fill='%23CE1126'/%3E" +
  "%3Cpolygon points='16.5,6.2 16.82,7.06 17.74,7.1 17.02,7.67 17.26,8.55 16.5,8.05 15.74,8.55 15.98,7.67 15.26,7.1 15.68,7.06' fill='%23CE1126'/%3E" +
  "%3C/svg%3E";

function SyriaFlag() {
  return (
    <span className="text-xl leading-none" style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
      <img
        src={SYRIA_FLAG_SRC}
        alt="سوريا"
        width={22}
        height={15}
        style={{ borderRadius: 3, display: "block" }}
      />
    </span>
  );
}

const COUNTRIES = [
  { code: "+963", flag: "SY", name: "سوريا",    placeholder: "09XXXXXXXX" },
  { code: "+966", flag: "🇸🇦", name: "السعودية", placeholder: "05XXXXXXXX" },
  { code: "+971", flag: "🇦🇪", name: "الإمارات", placeholder: "05XXXXXXXX" },
  { code: "+962", flag: "🇯🇴", name: "الأردن",   placeholder: "07XXXXXXXX" },
  { code: "+961", flag: "🇱🇧", name: "لبنان",    placeholder: "03XXXXXXX"  },
  { code: "+964", flag: "🇮🇶", name: "العراق",   placeholder: "07XXXXXXXX" },
  { code: "+965", flag: "🇰🇼", name: "الكويت",   placeholder: "9XXXXXXX"   },
  { code: "+974", flag: "🇶🇦", name: "قطر",      placeholder: "3XXXXXXX"   },
  { code: "+973", flag: "🇧🇭", name: "البحرين",  placeholder: "3XXXXXXX"   },
  { code: "+968", flag: "🇴🇲", name: "عمان",     placeholder: "9XXXXXXX"   },
  { code: "+20",  flag: "🇪🇬", name: "مصر",      placeholder: "010XXXXXXXX"},
  { code: "+212", flag: "🇲🇦", name: "المغرب",   placeholder: "06XXXXXXXX" },
  { code: "+90",  flag: "🇹🇷", name: "تركيا",    placeholder: "05XXXXXXXX" },
  { code: "+49",  flag: "🇩🇪", name: "ألمانيا",  placeholder: "015XXXXXXXX"},
  { code: "+46",  flag: "🇸🇪", name: "السويد",   placeholder: "07XXXXXXXX" },
  { code: "+44",  flag: "🇬🇧", name: "بريطانيا", placeholder: "07XXXXXXXX" },
  { code: "+1",   flag: "🇺🇸", name: "أمريكا",   placeholder: "2XXXXXXXXX" },
];

type Tab  = "login" | "register";
type Step = "form" | "otp" | "done" | "forgot";

function CountryPicker({
  country, setCountry, onPhoneReset,
}: {
  country: typeof COUNTRIES[0];
  setCountry: (c: typeof COUNTRIES[0]) => void;
  onPhoneReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(o => !o)}
        className="h-14 px-3 rounded-xl border border-white/10 bg-white/5 text-white flex items-center gap-1.5 hover:bg-white/10 transition-colors min-w-[90px]">
        {country.flag === "SY"
          ? <SyriaFlag />
          : <span className="text-xl leading-none">{country.flag}</span>}
        <span className="text-sm font-mono text-white/80">{country.code}</span>
        <ChevronDown size={14} className={`text-white/50 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.15 }}
            className="absolute top-16 left-0 z-50 w-52 rounded-2xl border border-white/10 overflow-hidden shadow-2xl"
            style={{ background: "rgba(10,22,40,0.97)", backdropFilter: "blur(20px)" }}>
            <div className="max-h-64 overflow-y-auto">
              {COUNTRIES.map(c => (
                <button key={c.code + c.name} type="button"
                  onClick={() => { setCountry(c); setOpen(false); onPhoneReset(); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/10 transition-colors ${
                    country.code === c.code && country.name === c.name ? "bg-primary/15 text-primary" : "text-white"}`}>
                  {c.flag === "SY"
                    ? <SyriaFlag />
                    : <span className="text-xl">{c.flag}</span>}
                  <span className="text-sm flex-1">{c.name}</span>
                  <span className="text-xs font-mono text-white/50">{c.code}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Login() {
  const { login, registerSendOtp, registerVerify, forgotPassword } = useAuth();
  const [, setLocation] = useLocation();

  const [tab,  setTab]  = useState<Tab>("login");
  const [step, setStep] = useState<Step>("form");

  const [country,  setCountry]  = useState(COUNTRIES[0]);
  const [phone,    setPhone]    = useState("");
  const [name,     setName]     = useState("");
  const [password, setPassword] = useState("");
  const [otp,      setOtp]      = useState("");
  const [devPwd,   setDevPwd]   = useState("");
  const [info,     setInfo]     = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [timer,    setTimer]    = useState(0);

  const fullPhone = `${country.code}${phone.replace(/^0/, "")}`;

  const startTimer = () => {
    setTimer(60);
    const iv = setInterval(() => setTimer(p => { if (p <= 1) { clearInterval(iv); return 0; } return p - 1; }), 1000);
  };

  const switchTab = (t: Tab) => { setTab(t); setStep("form"); setError(""); setInfo(""); setDevPwd(""); setOtp(""); };

  const [remember, setRemember] = useState(false);

  const handleLogin = async () => {
    if (phone.trim().length < 7) { setError("أدخل رقم هاتف صحيح"); return; }
    if (!password.trim()) { setError("أدخل كلمة السر"); return; }
    setLoading(true); setError("");
    const r = await login(fullPhone, password.trim(), remember);
    setLoading(false);
    if (r.success) setLocation("/home");
    else setError(r.error || "بيانات غير صحيحة");
  };

  const handleForgot = async () => {
    if (phone.trim().length < 7) { setError("أدخل رقم هاتفك أولاً"); return; }
    setLoading(true); setError(""); setInfo("");
    const r = await forgotPassword(fullPhone);
    setLoading(false);
    if (r.success) {
      setInfo("✅ تم إرسال كلمة السر عبر WhatsApp");
      if (r.devPassword) setDevPwd(r.devPassword);
      setStep("form");
    } else {
      setError(r.error || "فشل إرسال كلمة السر");
    }
  };

  const handleSendOtp = async () => {
    if (name.trim().length < 2) { setError("أدخل اسمك الكامل"); return; }
    if (phone.trim().length < 7) { setError("أدخل رقم هاتف صحيح"); return; }
    setLoading(true); setError("");
    const r = await registerSendOtp(fullPhone, name.trim());
    setLoading(false);
    if (r.success) { setStep("otp"); startTimer(); }
    else setError(r.error || "فشل إرسال الرمز");
  };

  const handleVerify = async () => {
    if (otp.length < 4) { setError("أدخل رمز التحقق المكون من 4 أرقام"); return; }
    setLoading(true); setError("");
    const r = await registerVerify(fullPhone, otp.trim());
    setLoading(false);
    if (r.success) { setStep("done"); if (r.password) setDevPwd(r.password); }
    else setError(r.error || "رمز غير صحيح");
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setOtp(""); setError(""); setLoading(true);
    const r = await registerSendOtp(fullPhone, name.trim());
    setLoading(false);
    if (r.success) { startTimer(); }
    else setError(r.error || "فشل إعادة الإرسال");
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "linear-gradient(160deg, #0a1628 0%, #0d2240 40%, #0f3060 70%, #1a4a8a 100%)" }}>
      <div className="absolute -top-32 -right-20 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(34,120,220,0.18) 0%, transparent 70%)" }} />
      <div className="absolute bottom-20 -left-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(16,200,120,0.12) 0%, transparent 70%)" }} />

      {/* Header */}
      <div className="p-6 pt-14 z-10">
        {step === "otp" && (
          <button onClick={() => { setStep("form"); setOtp(""); setError(""); }}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white mb-4">
            <ChevronRight size={20} />
          </button>
        )}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center gap-4 mb-8"
        >
          {/* Logo */}
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="relative"
          >
            {/* outer spinning glow ring */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="absolute -inset-3 rounded-full blur-md"
              style={{ background: "conic-gradient(from 0deg, #10c878, #2278dc, #a855f7, #10c878)", opacity: 0.45 }}
            />
            {/* pulse ring */}
            <motion.div
              animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0, 0.35] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
              className="absolute -inset-2 rounded-full"
              style={{ background: "radial-gradient(circle, #10c878 0%, transparent 70%)" }}
            />
            {/* logo circle */}
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center relative border-2"
              style={{
                background: "linear-gradient(145deg, #1a4a8a, #0d2240)",
                borderColor: "rgba(16,200,120,0.5)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.5), 0 0 24px rgba(16,200,120,0.25)",
              }}
            >
              <motion.svg
                width="44" height="44" viewBox="0 0 64 64" fill="none"
                animate={{ rotate: [0, 3, -3, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <circle cx="32" cy="32" r="28" stroke="#10c878" strokeWidth="2.5" fill="none" opacity="0.6"/>
                <polygon points="32,12 38,20 35,28 29,28 26,20" fill="white" opacity="0.9"/>
                <polygon points="48,24 52,32 46,38 40,36 40,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
                <polygon points="16,24 12,32 18,38 24,36 24,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
                <polygon points="38,44 42,52 32,54 22,52 26,44 32,40" fill="rgba(255,255,255,0.5)" opacity="0.6"/>
              </motion.svg>
            </div>
          </motion.div>

          <div className="text-center">
            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-white font-black text-2xl"
            >
              ملعب مسكنة الرياضي
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-white/50 text-sm mt-1"
            >
              منصة حجز المباريات
            </motion.p>
          </div>
        </motion.div>
      </div>

      <div className="flex-1 flex flex-col z-10 px-6">
        <AnimatePresence mode="wait">

          {/* ───── DONE (after register) ───── */}
          {step === "done" && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }} className="rounded-3xl border border-white/10 p-6 space-y-5 text-center"
              style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(12px)" }}>
              <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
                <span className="text-3xl">✅</span>
              </div>
              <div>
                <h2 className="text-white font-bold text-xl">تم إنشاء حسابك!</h2>
                <p className="text-white/50 text-sm mt-1">تم إرسال كلمة السر عبر WhatsApp</p>
              </div>
              {devPwd && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3">
                  <p className="text-green-400/70 text-xs mb-1">كلمة السر (وضع التطوير)</p>
                  <p className="text-green-300 font-mono font-bold text-xl tracking-widest">{devPwd}</p>
                </div>
              )}
              <Button onClick={() => setLocation("/home")}
                className="w-full h-14 rounded-full font-bold text-base border-0 text-white"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                الدخول إلى التطبيق
              </Button>
            </motion.div>
          )}

          {/* ───── OTP STEP ───── */}
          {step === "otp" && (
            <motion.div key="otp" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }} className="rounded-3xl border border-white/10 p-6 space-y-5"
              style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(12px)" }}>
              <div>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                  <Shield size={20} className="text-primary" />
                </div>
                <h2 className="text-white font-bold text-xl">رمز التحقق</h2>
                <p className="text-white/50 text-sm">
                  تم الإرسال إلى <span className="text-white font-mono" dir="ltr">{fullPhone}</span>
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-white/70 text-sm font-medium">الرمز المكون من 4 أرقام</label>
                <Input type="tel" inputMode="numeric" maxLength={4} value={otp} autoFocus dir="ltr"
                  onChange={e => { setOtp(e.target.value.replace(/\D/g, "")); setError(""); }}
                  onKeyDown={e => e.key === "Enter" && handleVerify()}
                  placeholder="• • • •"
                  className="h-16 bg-white/5 border-white/10 text-white text-center text-2xl font-bold tracking-[0.5em] placeholder:text-white/20 rounded-xl focus:border-primary" />
                {error && <p className="text-red-400 text-xs text-center">{error}</p>}
              </div>
              <Button onClick={handleVerify} disabled={loading || otp.length < 4}
                className="w-full h-14 rounded-full font-bold text-base border-0 text-white disabled:opacity-50"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                {loading ? <span className="flex items-center gap-2"><RefreshCw size={18} className="animate-spin" />جاري التحقق...</span> : "تأكيد الدخول"}
              </Button>
              <div className="flex flex-col items-center gap-2">
                <button onClick={handleResend} disabled={timer > 0 || loading}
                  className="text-sm disabled:text-white/30 text-primary flex items-center gap-1">
                  <RefreshCw size={14} />
                  {timer > 0 ? `إعادة الإرسال بعد ${timer}ث` : "إعادة إرسال الرمز"}
                </button>
              </div>
            </motion.div>
          )}

          {/* ───── MAIN FORM ───── */}
          {step === "form" && (
            <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }} className="rounded-3xl border border-white/10 p-6 space-y-5"
              style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(12px)" }}>

              {/* Tabs */}
              <div className="flex rounded-2xl bg-white/5 p-1 gap-1">
                {(["login", "register"] as Tab[]).map(t => (
                  <button key={t} onClick={() => switchTab(t)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      tab === t ? "bg-primary text-white shadow" : "text-white/50 hover:text-white/80"}`}>
                    {t === "login" ? "تسجيل الدخول" : "إنشاء حساب"}
                  </button>
                ))}
              </div>

              {info && <p className="text-green-400 text-sm text-center bg-green-500/10 border border-green-500/20 rounded-xl py-2">{info}</p>}
              {devPwd && tab === "login" && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-2 text-center">
                  <p className="text-yellow-400/70 text-xs">كلمة السر (وضع التطوير)</p>
                  <p className="text-yellow-300 font-mono font-bold text-lg tracking-widest">{devPwd}</p>
                </div>
              )}

              {/* Name (register only) */}
              {tab === "register" && (
                <div className="space-y-1">
                  <label className="text-white/70 text-sm font-medium">الاسم الكامل</label>
                  <div className="relative">
                    <User size={17} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" />
                    <Input value={name} onChange={e => { setName(e.target.value); setError(""); }}
                      placeholder="أدخل اسمك الكامل"
                      className="h-13 bg-white/5 border-white/10 text-white placeholder:text-white/25 rounded-xl pr-9 focus:border-primary" />
                  </div>
                </div>
              )}

              {/* Phone */}
              <div className="space-y-1">
                <label className="text-white/70 text-sm font-medium">رقم الهاتف</label>
                <div className="flex gap-2" dir="ltr">
                  <CountryPicker country={country} setCountry={setCountry} onPhoneReset={() => { setPhone(""); setError(""); }} />
                  <Input type="tel" inputMode="numeric" value={phone} dir="ltr"
                    onChange={e => { setPhone(e.target.value); setError(""); }}
                    placeholder={country.placeholder}
                    onKeyDown={e => { if (e.key === "Enter") { tab === "login" ? handleLogin() : handleSendOtp(); } }}
                    className="h-14 flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/25 rounded-xl focus:border-primary" />
                </div>
              </div>

              {/* Password (login only) */}
              {tab === "login" && (
                <div className="space-y-1">
                  <label className="text-white/70 text-sm font-medium">كلمة السر</label>
                  <div className="relative">
                    <Lock size={17} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40" />
                    <Input type="text" inputMode="text" value={password}
                      onChange={e => { setPassword(e.target.value); setError(""); }}
                      onKeyDown={e => e.key === "Enter" && handleLogin()}
                      placeholder="أدخل كلمة السر"
                      className="h-14 bg-white/5 border-white/10 text-white placeholder:text-white/25 rounded-xl pr-9 focus:border-primary font-mono tracking-widest" />
                  </div>
                </div>
              )}

              {/* Remember me (login only) */}
              {tab === "login" && (
                <button type="button" onClick={() => setRemember(r => !r)}
                  className="flex items-center gap-2 text-sm text-white/60 hover:text-white/80 transition-colors w-fit">
                  <div className={`w-5 h-5 rounded-md border transition-colors flex items-center justify-center ${remember ? "bg-primary border-primary" : "border-white/20 bg-white/5"}`}>
                    {remember && <span className="text-white text-xs font-bold">✓</span>}
                  </div>
                  تذكرني — الدخول تلقائياً في المرات القادمة
                </button>
              )}

              {error && <p className="text-red-400 text-xs">{error}</p>}

              {/* Main button */}
              <Button disabled={loading}
                onClick={tab === "login" ? handleLogin : handleSendOtp}
                className="w-full h-14 rounded-full font-bold text-base border-0 text-white disabled:opacity-60"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                {loading ? (
                  <span className="flex items-center gap-2"><RefreshCw size={18} className="animate-spin" />جاري المعالجة...</span>
                ) : tab === "login" ? (
                  <span className="flex items-center gap-2">دخول <ArrowLeft size={18} /></span>
                ) : (
                  <span className="flex items-center gap-2">إرسال رمز التحقق <Phone size={18} /></span>
                )}
              </Button>

              {/* Forgot password */}
              {tab === "login" && (
                <button onClick={() => { setStep("forgot"); setError(""); setInfo(""); }}
                  className="w-full text-center text-white/40 text-sm hover:text-primary transition-colors flex items-center justify-center gap-1">
                  <KeyRound size={14} />
                  نسيت كلمة السر؟
                </button>
              )}
            </motion.div>
          )}

          {/* ───── FORGOT PASSWORD ───── */}
          {step === "forgot" && (
            <motion.div key="forgot" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }} className="rounded-3xl border border-white/10 p-6 space-y-5"
              style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(12px)" }}>
              <div>
                <button onClick={() => { setStep("form"); setError(""); setDevPwd(""); }}
                  className="w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white mb-4">
                  <ChevronRight size={20} />
                </button>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                  <KeyRound size={20} className="text-primary" />
                </div>
                <h2 className="text-white font-bold text-xl">استعادة كلمة السر</h2>
                <p className="text-white/50 text-sm">سنرسل كلمة السر عبر WhatsApp</p>
              </div>

              <div className="space-y-1">
                <label className="text-white/70 text-sm font-medium">رقم الهاتف المسجّل</label>
                <div className="flex gap-2" dir="ltr">
                  <CountryPicker country={country} setCountry={setCountry} onPhoneReset={() => setPhone("")} />
                  <Input type="tel" inputMode="numeric" value={phone} dir="ltr"
                    onChange={e => { setPhone(e.target.value); setError(""); }}
                    placeholder={country.placeholder}
                    onKeyDown={e => e.key === "Enter" && handleForgot()}
                    className="h-14 flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/25 rounded-xl focus:border-primary" />
                </div>
              </div>

              {error && <p className="text-red-400 text-xs">{error}</p>}
              {devPwd && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-center">
                  <p className="text-yellow-400/70 text-xs mb-1">كلمة السر (وضع التطوير)</p>
                  <p className="text-yellow-300 font-mono font-bold text-xl tracking-widest">{devPwd}</p>
                </div>
              )}

              <Button onClick={handleForgot} disabled={loading}
                className="w-full h-14 rounded-full font-bold text-base border-0 text-white disabled:opacity-60"
                style={{ background: "linear-gradient(90deg, #10c878, #2278dc)" }}>
                {loading
                  ? <span className="flex items-center gap-2"><RefreshCw size={18} className="animate-spin" />جاري الإرسال...</span>
                  : <span className="flex items-center gap-2">إرسال كلمة السر <ArrowLeft size={18} /></span>}
              </Button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      <div className="p-6 text-center z-10">
        <p className="text-white/20 text-xs">جميع الحقوق محفوظة © 2025 — أبو البراء</p>
      </div>
    </div>
  );
}
