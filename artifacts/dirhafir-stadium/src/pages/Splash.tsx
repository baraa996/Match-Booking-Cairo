import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";

const STORAGE_KEY = "maskanah_user";

export default function Splash() {
  const [progress, setProgress] = useState(0);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          const saved = localStorage.getItem(STORAGE_KEY);
          const target = saved ? "/home" : "/login";
          setTimeout(() => setLocation(target), 200);
          return 100;
        }
        return p + 2;
      });
    }, 40);
    return () => clearInterval(timer);
  }, [setLocation]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
      className="min-h-screen flex flex-col items-center justify-between py-12 px-6 relative overflow-hidden"
      style={{
        background: "linear-gradient(160deg, #0a1628 0%, #0d2240 40%, #0f3060 70%, #1a4a8a 100%)",
      }}
    >
      {/* Decorative background circles */}
      <div className="absolute -top-30 -right-20 w-[340px] h-[340px] rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(34,120,220,0.18) 0%, transparent 70%)"
      }} />
      <div className="absolute bottom-20 -left-25 w-[280px] h-[280px] rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(16,200,120,0.12) 0%, transparent 70%)"
      }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 60%)"
      }} />

      {/* Stadium field lines decoration */}
      <div className="absolute bottom-40 left-0 right-0 h-30 opacity-[0.06] pointer-events-none flex flex-col gap-[18px]">
        {[0,1,2,3,4].map(i => (
          <div key={i} className="h-px bg-white" style={{ marginInline: i * 16 }} />
        ))}
      </div>

      {/* Top section */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex flex-col items-center gap-2"
      >
        <div className="bg-white/10 border border-white/15 rounded-full px-5 py-1.5 text-white/70 text-xs tracking-wider font-semibold">
          🏟️ منصة الحجز الرياضي
        </div>
      </motion.div>

      {/* Center content */}
      <div className="flex flex-col items-center gap-7 flex-1 justify-center relative z-10 w-full">

        {/* Logo circle */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.5, delay: 0.4 }}
          className="relative"
        >
          <div className="absolute -inset-3 rounded-full opacity-35 blur-[8px]" style={{
            background: "conic-gradient(from 0deg, #10c878, #2278dc, #10c878)"
          }} />
          <div className="absolute -inset-1.5 rounded-full border-2 border-transparent" style={{
            background: "linear-gradient(135deg, #10c878, #2278dc) border-box",
            WebkitMask: "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "destination-out",
          }} />
          <div className="w-[120px] h-[120px] rounded-full flex items-center justify-center relative" style={{
            background: "linear-gradient(145deg, #1a4a8a, #0d2240)",
            border: "2px solid rgba(16,200,120,0.4)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)",
          }}>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="#10c878" strokeWidth="2.5" fill="none" opacity="0.6"/>
              <circle cx="32" cy="32" r="28" stroke="white" strokeWidth="1.5" fill="none" opacity="0.3"/>
              <polygon points="32,12 38,20 35,28 29,28 26,20" fill="white" opacity="0.9"/>
              <polygon points="48,24 52,32 46,38 40,36 40,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
              <polygon points="16,24 12,32 18,38 24,36 24,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
              <polygon points="38,44 42,52 32,54 22,52 26,44 32,40" fill="rgba(255,255,255,0.5)" opacity="0.6"/>
              <line x1="32" y1="28" x2="32" y2="40" stroke="rgba(255,255,255,0.4)" strokeWidth="1"/>
              <line x1="29" y1="28" x2="26" y2="36" stroke="rgba(255,255,255,0.3)" strokeWidth="1"/>
              <line x1="35" y1="28" x2="38" y2="36" stroke="rgba(255,255,255,0.3)" strokeWidth="1"/>
            </svg>
          </div>
        </motion.div>

        {/* App name */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center flex flex-col gap-2.5 w-full"
        >
          <h1 className="text-white text-3xl font-black leading-tight tracking-wide" style={{
            textShadow: "0 2px 12px rgba(0,0,0,0.4)",
          }}>
            ملعب مسكنة الرياضي
          </h1>
          <div className="w-[60px] h-[3px] rounded mx-auto" style={{
            background: "linear-gradient(90deg, #10c878, #2278dc)",
          }} />
          <p className="text-white/60 text-[15px] font-normal tracking-wide">
            منصة حجز المباريات الرياضية
          </p>
        </motion.div>

        {/* Feature pills */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex gap-2.5 flex-wrap justify-center"
        >
          {["⚽ حجز سريع", "📅 جدول المباريات", "🏆 بطولات"].map((item, i) => (
            <div key={i} className="bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-white/80 text-xs font-semibold">
              {item}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Bottom section */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="flex flex-col items-center gap-5 w-full z-10"
      >
        {/* Loading bar */}
        <div className="w-full max-w-[240px]">
          <div className="h-1 rounded bg-white/10 overflow-hidden relative">
            <div className="h-full rounded absolute right-0" style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #10c878, #2278dc)",
              transition: "width 0.1s linear",
              boxShadow: "0 0 8px rgba(16,200,120,0.6)",
            }} />
          </div>
          <p className="text-center text-white/40 text-[11px] mt-2 font-normal">
            {progress < 100 ? "جاري التحميل..." : "مرحباً بك!"}
          </p>
        </div>

        {/* Copyright */}
        <div className="flex flex-col items-center gap-1">
          <div className="w-10 h-px bg-white/15 mb-2 mx-auto" />
          <p className="text-white/35 text-[11px] font-normal tracking-wide">
            جميع الحقوق محفوظة © 2025
          </p>
          <p className="text-white/50 text-xs font-semibold">
            أبو البراء
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
