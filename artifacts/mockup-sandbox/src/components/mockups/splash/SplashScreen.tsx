import { useEffect, useState } from "react";

export function SplashScreen() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(timer); return 100; }
        return p + 2;
      });
    }, 40);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      dir="rtl"
      style={{
        fontFamily: "'Cairo', sans-serif",
        minHeight: "100vh",
        background: "linear-gradient(160deg, #0a1628 0%, #0d2240 40%, #0f3060 70%, #1a4a8a 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "48px 24px 36px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
      `}</style>

      {/* Decorative background circles */}
      <div style={{
        position: "absolute", top: -120, right: -80,
        width: 340, height: 340, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(34,120,220,0.18) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", bottom: 80, left: -100,
        width: 280, height: 280, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(16,200,120,0.12) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", top: "40%", left: "50%", transform: "translate(-50%, -50%)",
        width: 500, height: 500, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 60%)",
        pointerEvents: "none",
      }} />

      {/* Stadium field lines decoration */}
      <div style={{
        position: "absolute", bottom: 160, left: 0, right: 0,
        height: 120, opacity: 0.06, pointerEvents: "none",
        display: "flex", flexDirection: "column", gap: 18,
      }}>
        {[0,1,2,3,4].map(i => (
          <div key={i} style={{ height: 1, background: "white", marginInline: i * 16 }} />
        ))}
      </div>

      {/* Top section */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        {/* Badge */}
        <div style={{
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 24,
          padding: "6px 18px",
          color: "rgba(255,255,255,0.7)",
          fontSize: 12,
          letterSpacing: 1,
          fontWeight: 600,
        }}>
          🏟️ منصة الحجز الرياضي
        </div>
      </div>

      {/* Center content */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, flex: 1, justifyContent: "center" }}>

        {/* Logo circle */}
        <div style={{ position: "relative" }}>
          {/* Outer glow ring */}
          <div style={{
            position: "absolute", inset: -12,
            borderRadius: "50%",
            background: "conic-gradient(from 0deg, #10c878, #2278dc, #10c878)",
            opacity: 0.35,
            filter: "blur(8px)",
          }} />
          {/* Ring */}
          <div style={{
            position: "absolute", inset: -6,
            borderRadius: "50%",
            border: "2px solid transparent",
            background: "linear-gradient(135deg, #10c878, #2278dc) border-box",
            WebkitMask: "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "destination-out",
          }} />
          {/* Main circle */}
          <div style={{
            width: 120, height: 120, borderRadius: "50%",
            background: "linear-gradient(145deg, #1a4a8a, #0d2240)",
            border: "2px solid rgba(16,200,120,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)",
            position: "relative",
          }}>
            {/* Football icon */}
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="#10c878" strokeWidth="2.5" fill="none" opacity="0.6"/>
              <circle cx="32" cy="32" r="28" stroke="white" strokeWidth="1.5" fill="none" opacity="0.3"/>
              {/* Pentagon patches */}
              <polygon points="32,12 38,20 35,28 29,28 26,20" fill="white" opacity="0.9"/>
              <polygon points="48,24 52,32 46,38 40,36 40,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
              <polygon points="16,24 12,32 18,38 24,36 24,28" fill="rgba(255,255,255,0.6)" opacity="0.7"/>
              <polygon points="38,44 42,52 32,54 22,52 26,44 32,40" fill="rgba(255,255,255,0.5)" opacity="0.6"/>
              {/* Seam lines */}
              <line x1="32" y1="28" x2="32" y2="40" stroke="rgba(255,255,255,0.4)" strokeWidth="1"/>
              <line x1="29" y1="28" x2="26" y2="36" stroke="rgba(255,255,255,0.3)" strokeWidth="1"/>
              <line x1="35" y1="28" x2="38" y2="36" stroke="rgba(255,255,255,0.3)" strokeWidth="1"/>
            </svg>
          </div>
        </div>

        {/* App name */}
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 10 }}>
          <h1 style={{
            color: "white",
            fontSize: 30,
            fontWeight: 900,
            lineHeight: 1.3,
            letterSpacing: 0.5,
            textShadow: "0 2px 12px rgba(0,0,0,0.4)",
          }}>
            ملعب مسكنة الرياضي
          </h1>
          <div style={{
            width: 60, height: 3,
            background: "linear-gradient(90deg, #10c878, #2278dc)",
            borderRadius: 4,
            margin: "0 auto",
          }} />
          <p style={{
            color: "rgba(255,255,255,0.6)",
            fontSize: 15,
            fontWeight: 400,
            letterSpacing: 0.3,
          }}>
            منصة حجز المباريات الرياضية
          </p>
        </div>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          {["⚽ حجز سريع", "📅 جدول المباريات", "🏆 بطولات"].map((item, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 20,
              padding: "5px 14px",
              color: "rgba(255,255,255,0.75)",
              fontSize: 12,
              fontWeight: 600,
            }}>
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom section */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, width: "100%" }}>

        {/* Loading bar */}
        <div style={{ width: "100%", maxWidth: 240 }}>
          <div style={{
            height: 4, borderRadius: 4,
            background: "rgba(255,255,255,0.1)",
            overflow: "hidden",
          }}>
            <div style={{
              height: "100%",
              width: `${progress}%`,
              borderRadius: 4,
              background: "linear-gradient(90deg, #10c878, #2278dc)",
              transition: "width 0.1s linear",
              boxShadow: "0 0 8px rgba(16,200,120,0.6)",
            }} />
          </div>
          <p style={{
            textAlign: "center",
            color: "rgba(255,255,255,0.4)",
            fontSize: 11,
            marginTop: 8,
            fontWeight: 400,
          }}>
            {progress < 100 ? "جاري التحميل..." : "مرحباً بك!"}
          </p>
        </div>

        {/* Copyright */}
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
        }}>
          <div style={{
            width: 40, height: 1,
            background: "rgba(255,255,255,0.15)",
            margin: "0 auto 8px",
          }} />
          <p style={{
            color: "rgba(255,255,255,0.35)",
            fontSize: 11,
            fontWeight: 400,
            letterSpacing: 0.3,
          }}>
            جميع الحقوق محفوظة © 2025
          </p>
          <p style={{
            color: "rgba(255,255,255,0.5)",
            fontSize: 12,
            fontWeight: 600,
          }}>
            أبو البراء
          </p>
        </div>
      </div>
    </div>
  );
}
