import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { BottomNav } from "@/components/BottomNav";
import { AdminNav } from "@/components/AdminNav";
import { ArrowRight, Trophy, RefreshCw } from "lucide-react";

const API = "/api";

interface Entry {
  phone: string;
  name: string;
  count: number;
  points: number;
  levelAr: string;
  icon: string;
  color: string;
}

export default function Leaderboard() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const Nav = user?.role === "admin" ? AdminNav : BottomNav;

  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/leaderboard`)
      .then(r => r.json())
      .then(d => setEntries(d.leaderboard ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const medal = (i: number) => {
    if (i === 0) return "🥇";
    if (i === 1) return "🥈";
    if (i === 2) return "🥉";
    return `${i + 1}`;
  };

  return (
    <div className="min-h-screen bg-background pb-28 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-72 h-72 rounded-full opacity-10 blur-[100px] bg-yellow-400" />
      </div>

      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-white/5 px-6 py-4 flex items-center gap-3">
        <button onClick={() => setLocation("/profile")}
          className="w-9 h-9 rounded-full bg-card border border-white/10 flex items-center justify-center text-white hover:bg-white/5 transition-colors">
          <ArrowRight size={18} />
        </button>
        <Trophy size={20} className="text-yellow-400" />
        <h1 className="text-white font-bold text-xl flex-1">لوحة المتصدرين</h1>
      </header>

      <main className="relative z-10 px-6 py-6 space-y-3">

        {loading ? (
          <div className="flex items-center justify-center py-20 text-white/30 gap-2">
            <RefreshCw size={18} className="animate-spin" />
            <span className="text-sm">جاري التحميل...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20 text-white/30">
            <Trophy size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-sm">لا يوجد حجوزات موافق عليها بعد</p>
          </div>
        ) : (
          <>
            {/* Top 3 podium */}
            {entries.length >= 3 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-end justify-center gap-3 py-4 mb-2">
                {/* 2nd */}
                <PodiumCard entry={entries[1]} rank={2} height="h-24" />
                {/* 1st */}
                <PodiumCard entry={entries[0]} rank={1} height="h-32" />
                {/* 3rd */}
                <PodiumCard entry={entries[2]} rank={3} height="h-20" />
              </motion.div>
            )}

            {/* Full list */}
            <div className="space-y-2">
              {entries.map((entry, i) => (
                <motion.div key={entry.phone}
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                    i === 0
                      ? "bg-yellow-500/10 border-yellow-500/30"
                      : i === 1
                        ? "bg-slate-500/10 border-slate-500/20"
                        : i === 2
                          ? "bg-orange-500/10 border-orange-500/20"
                          : "bg-card border-white/5"}`}>
                  <div className="w-9 text-center font-black text-lg">
                    {typeof medal(i) === "string" && medal(i).length > 2
                      ? <span className="text-white/40 text-base">{medal(i)}</span>
                      : <span>{medal(i)}</span>}
                  </div>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-lg"
                    style={{ background: `${entry.color}22`, border: `1.5px solid ${entry.color}55` }}>
                    {entry.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold text-sm truncate">{entry.name}</p>
                    <p className="text-white/40 text-xs">{entry.levelAr} • {entry.points} نقطة</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-white font-black text-lg leading-none">{entry.count}</p>
                    <p className="text-white/30 text-[10px]">حجز</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </main>

      <Nav />
    </div>
  );
}

function PodiumCard({ entry, rank, height }: { entry: Entry; rank: number; height: string }) {
  const rankColors: Record<number, string> = { 1: "#F59E0B", 2: "#94A3B8", 3: "#CD7F32" };
  const color = rankColors[rank] ?? "#fff";

  return (
    <div className="flex flex-col items-center gap-1 flex-1 max-w-[90px]">
      <span className="text-lg">{rank === 1 ? "👑" : rank === 2 ? "🥈" : "🥉"}</span>
      <div className="w-10 h-10 rounded-full flex items-center justify-center text-base font-black text-white"
        style={{ background: `${color}33`, border: `2px solid ${color}66` }}>
        {entry.name[0]}
      </div>
      <p className="text-white text-xs font-bold text-center truncate w-full px-1">{entry.name.split(" ")[0]}</p>
      <p className="text-[10px]" style={{ color }}>{entry.count} حجز</p>
      <div className={`w-full ${height} rounded-t-xl flex items-end justify-center pb-2`}
        style={{ background: `${color}22`, border: `1px solid ${color}33` }}>
        <span className="text-white font-black text-sm">{rank}</span>
      </div>
    </div>
  );
}
