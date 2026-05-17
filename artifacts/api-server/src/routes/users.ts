import { Router, type IRouter } from "express";
import { db, bookingsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

/* ── Points & level logic ── */
export function computeLevel(approvedCount: number): {
  level: string; levelAr: string; icon: string; color: string;
  points: number; nextLevel: number | null; nextLevelAr: string | null;
} {
  const points = approvedCount * 10;
  if (points >= 150) return { level: "gold",   levelAr: "ذهبي",  icon: "🥇", color: "#F59E0B", points, nextLevel: null,   nextLevelAr: null };
  if (points >= 50)  return { level: "silver", levelAr: "فضي",   icon: "🥈", color: "#94A3B8", points, nextLevel: 150, nextLevelAr: "ذهبي" };
  return               { level: "bronze", levelAr: "برونزي", icon: "🥉", color: "#CD7F32", points, nextLevel: 50,  nextLevelAr: "فضي"  };
}

export function computeBadges(approvedCount: number): { id: string; name: string; icon: string; earned: boolean }[] {
  return [
    { id: "first",    name: "أول خطوة",    icon: "🎯", earned: approvedCount >= 1  },
    { id: "five",     name: "لاعب نشيط",   icon: "⭐", earned: approvedCount >= 5  },
    { id: "ten",      name: "محترف",        icon: "🏆", earned: approvedCount >= 10 },
    { id: "twenty",   name: "نجم الملعب",   icon: "💎", earned: approvedCount >= 20 },
    { id: "thirty",   name: "أسطورة",       icon: "🔥", earned: approvedCount >= 30 },
  ];
}

/* ── GET /api/users/stats?phone=... ── */
router.get("/users/stats", async (req, res) => {
  const phone = req.query.phone as string;
  if (!phone) { res.status(400).json({ error: "phone required" }); return; }

  const userBookings = await db
    .select()
    .from(bookingsTable)
    .where(and(eq(bookingsTable.userPhone, phone), eq(bookingsTable.status, "approved")));

  const approvedCount = userBookings.length;
  const levelData = computeLevel(approvedCount);
  const badges    = computeBadges(approvedCount);

  res.json({ approvedCount, ...levelData, badges });
});

/* ── GET /api/leaderboard ── top 10 users by approved bookings ── */
router.get("/leaderboard", async (_req, res) => {
  const approved = await db
    .select({
      userName: bookingsTable.userName,
      userPhone: bookingsTable.userPhone,
    })
    .from(bookingsTable)
    .where(eq(bookingsTable.status, "approved"));

  const counts: Record<string, { name: string; count: number }> = {};
  for (const b of approved) {
    if (!counts[b.userPhone]) counts[b.userPhone] = { name: b.userName, count: 0 };
    counts[b.userPhone].count++;
  }

  const sorted = Object.entries(counts)
    .map(([phone, { name, count }]) => ({ phone: phone.slice(-4), name, count, points: count * 10, ...computeLevel(count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  res.json({ leaderboard: sorted });
});

export default router;
