import { db, bookingsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { logger } from "./logger.js";

const WHAPI_TOKEN = () => process.env.WHAPI_TOKEN ?? "";

function toWhapiRecipient(p: string) { return p.replace(/^\+/, "") + "@s.whatsapp.net"; }

async function sendWA(to: string, body: string) {
  const token = WHAPI_TOKEN();
  if (!token) return;
  try {
    const res = await fetch("https://gate.whapi.cloud/messages/text", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, body }),
    });
    if (!res.ok) logger.warn({ status: res.status }, "WA send failed in scheduler");
  } catch (err) {
    logger.warn({ err }, "WA error in scheduler");
  }
}

async function checkCompletedMatches() {
  const now = new Date();
  const pending = await db
    .select()
    .from(bookingsTable)
    .where(and(inArray(bookingsTable.status, ["approved"])));

  for (const b of pending) {
    const matchEnd = new Date(`${b.date}T${b.endTime}:00`);
    if (matchEnd <= now) {
      await db.update(bookingsTable).set({ status: "completed" }).where(eq(bookingsTable.id, b.id));
      const msg =
        `🏁 *انتهت مبارتك #${b.id}*\n` +
        `⚽ ${b.team1} 🆚 ${b.team2}\n` +
        `📅 ${b.date} | ⏰ ${b.time} — ${b.endTime}\n\n` +
        `شكراً لاستخدامكم ملعب مسكنة الرياضي 🙏`;
      await sendWA(toWhapiRecipient(b.userPhone), msg);
      logger.info({ bookingId: b.id }, "Booking auto-completed");
    }
  }
}

export function startScheduler() {
  checkCompletedMatches();
  setInterval(checkCompletedMatches, 5 * 60 * 1000);
  logger.info("Match completion scheduler started (every 5 min)");
}
