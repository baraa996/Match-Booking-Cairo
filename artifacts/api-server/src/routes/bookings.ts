import { Router, type IRouter } from "express";
import { db, bookingsTable, usersTable } from "@workspace/db";
import { eq, desc, and, inArray, lt } from "drizzle-orm";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const ADMIN_PHONE = process.env.ADMIN_PHONE || "+963911111111";

function toWhapiRecipient(p: string) { return p.replace(/^\+/, "") + "@s.whatsapp.net"; }

async function sendWhatsApp(to: string, body: string): Promise<void> {
  const token = process.env.WHAPI_TOKEN;
  if (!token) throw new Error("WHAPI_TOKEN not set");
  const res = await fetch("https://gate.whapi.cloud/messages/text", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to, body }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Whapi ${res.status}: ${txt}`);
  }
}

function fmtTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const ampm = h < 12 ? "ص" : "م";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

function fmtDate(d: string): string {
  const [y, mo, day] = d.split("-");
  return `${day}-${mo}-${y}`;
}

/* ── DELETE /api/bookings/cleanup ── remove archived (rejected/cancelled) older than 48h */
router.delete("/bookings/cleanup", async (_req, res) => {
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const deleted = await db.delete(bookingsTable).where(
    and(
      inArray(bookingsTable.status, ["rejected", "cancelled"]),
      lt(bookingsTable.createdAt, cutoff),
    ),
  ).returning({ id: bookingsTable.id });
  res.json({ success: true, deleted: deleted.length });
});

/* ── GET /api/bookings/schedule?date=YYYY-MM-DD ── full day schedule */
router.get("/bookings/schedule", async (req, res) => {
  const date = req.query.date as string;
  if (!date) { res.status(400).json({ error: "date required" }); return; }

  const slots: { start: string; end: string }[] = [];
  for (let h = 7; h < 22; ) {
    const startH = Math.floor(h), startM = Math.round((h - startH) * 60);
    const endTotal = h + 1.5, endH = Math.floor(endTotal), endM = Math.round((endTotal - endH) * 60);
    slots.push({
      start: `${String(startH).padStart(2,"0")}:${String(startM).padStart(2,"0")}`,
      end:   `${String(endH).padStart(2,"0")}:${String(endM).padStart(2,"0")}`,
    });
    h += 1.5;
  }

  const rows = await db.select({
    time: bookingsTable.time, team1: bookingsTable.team1,
    team2: bookingsTable.team2, status: bookingsTable.status,
  }).from(bookingsTable).where(and(
    eq(bookingsTable.date, date),
    inArray(bookingsTable.status, ["pending", "approved"]),
  ));

  const bookedMap = new Map(rows.map(r => [r.time, r]));
  const schedule = slots.map(s => {
    const booking = bookedMap.get(s.start);
    return { time: s.start, endTime: s.end, booked: !!booking, team1: booking?.team1 ?? null, team2: booking?.team2 ?? null, status: booking?.status ?? null };
  });
  res.json({ schedule });
});

/* ── GET /api/bookings/available?date=YYYY-MM-DD ── booked times */
router.get("/bookings/available", async (req, res) => {
  const date = req.query.date as string;
  if (!date) { res.status(400).json({ error: "date required" }); return; }
  const rows = await db.select({ time: bookingsTable.time }).from(bookingsTable).where(and(
    eq(bookingsTable.date, date),
    inArray(bookingsTable.status, ["pending", "approved"]),
  ));
  res.json({ bookedTimes: rows.map(r => r.time) });
});

/* ── GET /api/bookings ── list all (admin) */
router.get("/bookings", async (_req, res) => {
  const bookings = await db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt));
  res.json({ bookings });
});

/* ── GET /api/bookings/user?phone=… ── user's own bookings */
router.get("/bookings/user", async (req, res) => {
  const phone = req.query.phone as string;
  if (!phone) { res.status(400).json({ error: "phone required" }); return; }
  const bookings = await db.select().from(bookingsTable)
    .where(eq(bookingsTable.userPhone, phone))
    .orderBy(desc(bookingsTable.createdAt));
  res.json({ bookings });
});

/* ── POST /api/bookings ── create */
router.post("/bookings", async (req, res) => {
  const {
    userPhone, dates, time, endTime, team1, team2,
    paymentMethod, invoiceNumber, isMonthly, amount, currency,
  } = req.body as {
    userPhone?: string; dates?: string[]; time?: string; endTime?: string;
    team1?: string; team2?: string; paymentMethod?: string; invoiceNumber?: string;
    isMonthly?: boolean; amount?: string; currency?: string;
  };

  if (!userPhone || !dates?.length || !time || !endTime || !team1 || !team2 || !paymentMethod) {
    res.status(400).json({ error: "بيانات الحجز غير مكتملة" }); return;
  }
  if (paymentMethod === "shamcash" && !invoiceNumber?.trim()) {
    res.status(400).json({ error: "رقم الفاتورة مطلوب للدفع عبر شام كاش" }); return;
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.phone, userPhone));
  if (!users.length) { res.status(401).json({ error: "المستخدم غير موجود" }); return; }
  const user = users[0];

  const paymentLabel = paymentMethod === "cash" ? "نقدي" : "شام كاش";
  const invoiceLine  = invoiceNumber?.trim() ? `\nرقم الفاتورة : ${invoiceNumber.trim()}` : "";
  const created: number[] = [];

  for (const date of dates) {
    const [booking] = await db.insert(bookingsTable).values({
      userPhone, userName: user.name, date, time, endTime,
      team1, team2, paymentMethod,
      invoiceNumber: invoiceNumber?.trim() || null,
      amount: amount?.trim() || null,
      currency: currency?.trim() || null,
      status: "pending",
    }).returning();
    created.push(booking.id);
  }

  req.log.info({ bookingIds: created, userPhone, isMonthly }, "Booking(s) created");

  let userMsg = "", adminMsg = "";
  if (isMonthly && dates.length > 1) {
    const dateLines = dates.map((d, i) => `📅 ${fmtDate(d)}  — رقم الحجز : #${created[i]}`).join("\n");
    userMsg  = `ملعب مسكنة الرياضي\nتم استلام طلب الحجز الشهري بنجاح ✅\n\n${team1} × ${team2}\nالوقت : ${fmtTime(time)} - ${fmtTime(endTime)}\nطريقة الدفع : ${paymentLabel}${invoiceLine}\n\nالمواعيد الأسبوعية :\n${dateLines}\n\nبانتظار موافقة المدير\nسيتم اشعارك قريباً`;
    adminMsg = `ملعب مسكنة الرياضي\nحجز شهري جديد 🏟️\n\nالمشترك : ${user.name} | ${userPhone}\n${team1} × ${team2}\nالوقت : ${fmtTime(time)} - ${fmtTime(endTime)}\nطريقة الدفع : ${paymentLabel}${invoiceLine}\n\nالمواعيد :\n${dateLines}`;
  } else {
    const date = dates[0], id = created[0];
    userMsg  = `ملعب مسكنة الرياضي\nتم استلام طلب حجزك بنجاح ✅\n\n${team1} × ${team2}\nالتاريخ : ${fmtDate(date)}\nالوقت : ${fmtTime(time)} - ${fmtTime(endTime)}\nطريقة الدفع : ${paymentLabel}${invoiceLine}\nرقم الحجز : ${id}\n\nبانتظار موافقة المدير\nسيتم اشعارك قريباً`;
    adminMsg = `ملعب مسكنة الرياضي\nحجز جديد 🏟️\n\nالمشترك : ${user.name} | ${userPhone}\n${team1} × ${team2}\nالتاريخ : ${fmtDate(date)}\nالوقت : ${fmtTime(time)} - ${fmtTime(endTime)}\nطريقة الدفع : ${paymentLabel}${invoiceLine}\nرقم الحجز : ${id}`;
  }

  const results = await Promise.allSettled([
    sendWhatsApp(toWhapiRecipient(ADMIN_PHONE), adminMsg),
    sendWhatsApp(toWhapiRecipient(userPhone), userMsg),
  ]);
  results.forEach((r, i) => { if (r.status === "rejected") logger.error({ err: r.reason }, `WA failed (${i === 0 ? "admin" : "user"})`); });

  res.json({ success: true, bookingIds: created });
});

/* ── PUT /api/bookings/:id ── full edit — NO WhatsApp notification */
router.put("/bookings/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { date, time, endTime, team1, team2, paymentMethod, invoiceNumber, amount, currency, paymentStatus, paidAmount, remainingAmount } =
    req.body as { date?: string; time?: string; endTime?: string; team1?: string; team2?: string; paymentMethod?: string; invoiceNumber?: string; amount?: string; currency?: string; paymentStatus?: string; paidAmount?: string; remainingAmount?: string; };

  if (!date || !time || !endTime || !team1 || !team2 || !paymentMethod) {
    res.status(400).json({ error: "بيانات غير مكتملة" }); return;
  }

  const existing = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!existing.length) { res.status(404).json({ error: "الحجز غير موجود" }); return; }

  const [updated] = await db.update(bookingsTable).set({
    date, time, endTime, team1, team2, paymentMethod,
    invoiceNumber: invoiceNumber?.trim() || null,
    amount: amount?.trim() || null,
    currency: currency?.trim() || null,
    paymentStatus: paymentStatus?.trim() || null,
    paidAmount: paymentStatus === "partial" ? (paidAmount?.trim() || null) : null,
    remainingAmount: paymentStatus === "partial" ? (remainingAmount?.trim() || null) : null,
  }).where(eq(bookingsTable.id, id)).returning();

  req.log.info({ bookingId: id }, "Booking updated by admin (no WA)");
  res.json({ success: true, booking: updated });
});

/* ── PATCH /api/bookings/:id ── status or markPaid */
router.patch("/bookings/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { status, reason, paymentStatus, action, paidAmount, remainingAmount } =
    req.body as { status?: string; reason?: string; paymentStatus?: string; action?: string; paidAmount?: string; remainingAmount?: string; };

  const existing = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!existing.length) { res.status(404).json({ error: "الحجز غير موجود" }); return; }

  /* markPaid — silent, no WA */
  if (action === "markPaid") {
    await db.update(bookingsTable)
      .set({ paymentStatus: "paid", paidAmount: null, remainingAmount: null })
      .where(eq(bookingsTable.id, id));
    req.log.info({ bookingId: id }, "Booking marked as paid");
    res.json({ success: true }); return;
  }

  if (!status || !["approved", "rejected", "cancelled"].includes(status)) {
    res.status(400).json({ error: "حالة غير صالحة" }); return;
  }
  if (status === "rejected" && !reason?.trim()) {
    res.status(400).json({ error: "سبب الرفض مطلوب" }); return;
  }

  const ps = status === "approved" ? (paymentStatus ?? "paid") : null;
  const pa = (status === "approved" && paymentStatus === "partial") ? (paidAmount?.trim() || null) : null;
  const ra = (status === "approved" && paymentStatus === "partial") ? (remainingAmount?.trim() || null) : null;

  const [updated] = await db.update(bookingsTable).set({
    status,
    rejectionReason: status === "rejected" ? reason!.trim() : null,
    paymentStatus: ps,
    paidAmount: pa,
    remainingAmount: ra,
  }).where(eq(bookingsTable.id, id)).returning();

  req.log.info({ bookingId: id, status, paymentStatus: ps }, "Booking status updated");

  const b = updated;
  const paymentLabel = b.paymentMethod === "cash" ? "نقدي 💵" : "شام كاش 📲";
  const cur = b.currency === "USD" ? "$" : "ل.س";
  const totalAmountLine = b.amount ? `\nالمبلغ الإجمالي : ${b.amount} ${cur}` : "";

  const payStatusLine =
    ps === "paid"
      ? `\nحالة الدفع : مدفوع بالكامل ✅${totalAmountLine}`
      : ps === "deferred"
        ? `\nحالة الدفع : آجل ⏳${totalAmountLine}\n(سيتم تسويته لاحقاً)`
        : ps === "partial"
          ? `\nحالة الدفع : جزئي 💰` +
            (b.paidAmount      ? `\nالمبلغ المدفوع    : ${b.paidAmount}`      : "") +
            (b.remainingAmount ? `\nالمتبقي للسداد    : ${b.remainingAmount}` : "")
          : totalAmountLine;

  let userMsg = "";
  if (status === "approved") {
    userMsg =
      `🏟️ *ملعب مسكنة الرياضي*\n\n` +
      `✅ تم قبول حجزك\n\n` +
      `⚽ ${b.team1} × ${b.team2}\n` +
      `📅 التاريخ : ${fmtDate(b.date)}\n` +
      `🕐 الوقت   : ${fmtTime(b.time)} - ${fmtTime(b.endTime)}\n` +
      `💳 طريقة الدفع : ${paymentLabel}` +
      `${payStatusLine}\n\n` +
      `🔖 رقم الحجز : #${b.id}\n\n` +
      `أراك في الملعب! 🎉`;
  } else if (status === "rejected") {
    userMsg =
      `🏟️ *ملعب مسكنة الرياضي*\n\n` +
      `❌ عذراً، تم رفض حجزك\n\n` +
      `⚽ ${b.team1} × ${b.team2}\n` +
      `📅 التاريخ : ${fmtDate(b.date)}\n` +
      `🕐 الوقت   : ${fmtTime(b.time)} - ${fmtTime(b.endTime)}\n` +
      `🔖 رقم الحجز : #${b.id}\n` +
      (b.rejectionReason ? `\n📌 سبب الرفض : ${b.rejectionReason}\n` : "\n") +
      `للاستفسار تواصل مع الإدارة`;
  } else {
    userMsg =
      `🏟️ *ملعب مسكنة الرياضي*\n\n` +
      `🚫 تم إلغاء حجزك\n\n` +
      `⚽ ${b.team1} × ${b.team2}\n` +
      `📅 التاريخ : ${fmtDate(b.date)}\n` +
      `🕐 الوقت   : ${fmtTime(b.time)} - ${fmtTime(b.endTime)}\n` +
      `🔖 رقم الحجز : #${b.id}\n\n` +
      `للاستفسار تواصل مع الإدارة`;
  }

  try { await sendWhatsApp(toWhapiRecipient(b.userPhone), userMsg); }
  catch (err) { logger.error({ err }, "Failed to send WA to user"); }

  res.json({ success: true, booking: updated });
});

export default router;
