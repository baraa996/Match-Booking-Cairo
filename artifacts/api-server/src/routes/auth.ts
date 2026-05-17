import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, subAdminsTable } from "@workspace/db";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const ADMIN_PHONE = process.env.ADMIN_PHONE || "+963911111111";

const pendingRegistrations = new Map<
  string,
  { name: string; code: string; expiresAt: number }
>();

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) return "+963" + digits.slice(1);
  if (digits.startsWith("963")) return "+" + digits;
  if (digits.startsWith("+")) return phone;
  return "+" + digits;
}

function toWhapiRecipient(intlPhone: string): string {
  return intlPhone.replace(/^\+/, "") + "@s.whatsapp.net";
}

function generateOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

async function sendWhatsApp(to: string, text: string): Promise<void> {
  const token = "aqJ0OlfKddIvNJH01f9rOrIzNZqlJsfY";
  if (!token) throw new Error("WHAPI_TOKEN not set");
  const res = await fetch("https://gate.whapi.cloud/messages/text", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to, body: text }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Whapi error ${res.status}: ${body}`);
  }
}

async function sendSMS(to: string, text: string): Promise<void> {
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from  = process.env.TWILIO_PHONE_NUMBER;
  if (!sid || !token || !from) throw new Error("Twilio credentials not set");

  const params = new URLSearchParams({ To: to, From: from, Body: text });
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
      },
      body: params.toString(),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Twilio error ${res.status}: ${body}`);
  }
}

/* Try WhatsApp first; if it fails fall back to SMS */
async function sendNotification(intlPhone: string, text: string, log: typeof logger): Promise<"whatsapp" | "sms"> {
  try {
    await sendWhatsApp(toWhapiRecipient(intlPhone), text);
    return "whatsapp";
  } catch (waErr) {
    const waMsg = waErr instanceof Error ? waErr.message : String(waErr);
    log.warn({ waErrMsg: waMsg }, "WhatsApp failed, falling back to SMS");
    const smsText = text.replace(/\*/g, "").replace(/_/g, "").replace(/\n\n/g, "\n").trim();
    try {
      await sendSMS(intlPhone, smsText);
      return "sms";
    } catch (smsErr) {
      const smsMsg = smsErr instanceof Error ? smsErr.message : String(smsErr);
      log.error({ smsErrMsg: smsMsg }, "SMS also failed");
      throw smsErr;
    }
  }
}

router.post("/auth/register/send-otp", async (req, res) => {
  const { phone, name } = req.body as { phone?: string; name?: string };
  if (!phone || phone.trim().length < 9) {
    res.status(400).json({ error: "رقم الهاتف غير صحيح" });
    return;
  }
  if (!name || name.trim().length < 2) {
    res.status(400).json({ error: "أدخل الاسم الكامل" });
    return;
  }

  const intlPhone = normalizePhone(phone.trim());

  const existing = await db.select().from(usersTable).where(eq(usersTable.phone, intlPhone));
  if (existing.length > 0) {
    res.status(400).json({ error: "هذا الرقم مسجّل بالفعل، يمكنك تسجيل الدخول" });
    return;
  }

  const code = generateOtp();
  pendingRegistrations.set(intlPhone, { name: name.trim(), code, expiresAt: Date.now() + 5 * 60 * 1000 });

  const message =
    `🏟️ *ملعب مسكنة الرياضي*\n\n` +
    `مرحباً ${name.trim()}!\nرمز التحقق لإنشاء حسابك:\n\n` +
    `*${code}*\n\n` +
    `⏱️ صالح لمدة 5 دقائق فقط.`;

  try {
    const channel = await sendNotification(intlPhone, message, logger);
    req.log.info({ phone: intlPhone, channel }, "Registration OTP sent");
    const via = channel === "sms" ? "SMS" : "WhatsApp";
    res.json({ success: true, message: `تم إرسال رمز التحقق عبر ${via}` });
  } catch (err) {
    logger.error({ err }, "OTP send failed via all channels");
    res.status(500).json({ error: "فشل إرسال رمز التحقق، تأكد من الرقم وحاول مجدداً" });
  }
});

router.post("/auth/register/verify", async (req, res) => {
  const { phone, code } = req.body as { phone?: string; code?: string };
  if (!phone || !code) {
    res.status(400).json({ error: "بيانات ناقصة" });
    return;
  }

  const intlPhone = normalizePhone(phone.trim());
  const pending = pendingRegistrations.get(intlPhone);

  if (!pending) {
    res.status(400).json({ error: "لم يتم طلب رمز تحقق لهذا الرقم" });
    return;
  }
  if (Date.now() > pending.expiresAt) {
    pendingRegistrations.delete(intlPhone);
    res.status(400).json({ error: "انتهت صلاحية رمز التحقق، أعد الإرسال" });
    return;
  }
  if (pending.code !== code.trim()) {
    res.status(400).json({ error: "رمز التحقق غير صحيح" });
    return;
  }

  pendingRegistrations.delete(intlPhone);

  const password = generatePassword();
  const role = intlPhone === ADMIN_PHONE ? "admin" : "subscriber";

  try {
    await db.insert(usersTable).values({
      name: pending.name,
      phone: intlPhone,
      password,
      role,
    });
  } catch {
    res.status(400).json({ error: "هذا الرقم مسجّل بالفعل" });
    return;
  }

  const welcomeMsg =
    `✅ *تم تفعيل حسابك في ملعب مسكنة الرياضي!*\n\n` +
    `👤 الاسم: ${pending.name}\n` +
    `📱 الرقم: ${intlPhone}\n` +
    `🔐 كلمة السر: *${password}*\n\n` +
    `احتفظ بها لتسجيل الدخول مستقبلاً.`;

  try {
    await sendNotification(intlPhone, welcomeMsg, logger);
  } catch (err) {
    logger.warn({ err }, "Failed to send welcome message (account created anyway)");
  }

  req.log.info({ phone: intlPhone, role }, "User registered");
  res.json({ success: true, user: { name: pending.name, phone: intlPhone, role }, password });
});

router.post("/auth/login", async (req, res) => {
  const { phone, password } = req.body as { phone?: string; password?: string };
  if (!phone || !password) {
    res.status(400).json({ error: "أدخل رقم الهاتف وكلمة السر" });
    return;
  }

  const intlPhone = normalizePhone(phone.trim());

  // Check regular users first
  const rows = await db.select().from(usersTable).where(eq(usersTable.phone, intlPhone));
  if (rows.length > 0) {
    const user = rows[0];
    if (user.password !== password.trim()) {
      res.status(401).json({ error: "كلمة السر غير صحيحة" }); return;
    }
    req.log.info({ phone: intlPhone, role: user.role }, "User logged in");
    res.json({ success: true, user: { name: user.name, phone: intlPhone, role: user.role } });
    return;
  }

  // Check sub-admins
  const saRows = await db.select().from(subAdminsTable).where(eq(subAdminsTable.phone, intlPhone));
  if (saRows.length > 0) {
    const sa = saRows[0];
    if (sa.password !== password.trim()) {
      res.status(401).json({ error: "كلمة السر غير صحيحة" }); return;
    }
    let permissions = {};
    try { permissions = JSON.parse(sa.permissions); } catch { /* */ }
    req.log.info({ phone: intlPhone, role: "subadmin" }, "Sub-admin logged in");
    res.json({ success: true, user: { name: sa.name, phone: intlPhone, role: "subadmin", permissions } });
    return;
  }

  res.status(401).json({ error: "الرقم غير مسجّل، أنشئ حساباً أولاً" });
});

router.post("/auth/forgot-password", async (req, res) => {
  const { phone } = req.body as { phone?: string };
  if (!phone) {
    res.status(400).json({ error: "أدخل رقم الهاتف" });
    return;
  }

  const intlPhone = normalizePhone(phone.trim());
  const rows = await db.select().from(usersTable).where(eq(usersTable.phone, intlPhone));

  if (rows.length === 0) {
    res.status(404).json({ error: "هذا الرقم غير مسجّل" });
    return;
  }

  const user = rows[0];
  const message =
    `🔐 *ملعب مسكنة الرياضي — كلمة السر*\n\n` +
    `مرحباً ${user.name}!\n` +
    `كلمة السر الخاصة بك: *${user.password}*`;

  const devMode = process.env.NODE_ENV === "development";

  try {
    const channel = await sendNotification(intlPhone, message, logger);
    req.log.info({ phone: intlPhone, channel }, "Password sent");
    const via = channel === "sms" ? "SMS" : "WhatsApp";
    res.json({ success: true, message: `تم إرسال كلمة السر عبر ${via}` });
  } catch (err) {
    logger.error({ err }, "Failed to send password via all channels");
    if (devMode) {
      res.json({ success: true, message: "وضع التطوير", devPassword: user.password });
    } else {
      res.status(500).json({ error: "فشل إرسال كلمة السر، حاول مجدداً" });
    }
  }
});

/* ── PATCH /api/auth/profile ── update name, phone, or password */
router.patch("/auth/profile", async (req, res) => {
  const { phone, field, value } = req.body as {
    phone?: string;
    field?: "name" | "phone" | "password";
    value?: string;
  };

  if (!phone || !field || !value?.trim()) {
    res.status(400).json({ error: "بيانات غير مكتملة" });
    return;
  }

  const intlPhone = normalizePhone(phone.trim());
  const rows = await db.select().from(usersTable).where(eq(usersTable.phone, intlPhone));
  if (rows.length === 0) {
    res.status(404).json({ error: "المستخدم غير موجود" });
    return;
  }

  const user = rows[0];
  const devMode = process.env.NODE_ENV === "development";

  if (field === "name") {
    await db.update(usersTable).set({ name: value.trim() }).where(eq(usersTable.phone, intlPhone));
    const msg =
      `📋 *ملعب مسكنة الرياضي — تحديث بيانات*\n\n` +
      `المشترك: ${intlPhone}\n` +
      `طلب تغيير الاسم من: *${user.name}*\n` +
      `إلى: *${value.trim()}*`;
    try { await sendWhatsApp(toWhapiRecipient(ADMIN_PHONE), msg); } catch (e) {
      if (!devMode) { req.log.warn({ e }, "Failed to notify admin of name change"); }
    }
    res.json({ success: true, updated: { name: value.trim() } });

  } else if (field === "phone") {
    const newPhone = normalizePhone(value.trim());
    const existing = await db.select().from(usersTable).where(eq(usersTable.phone, newPhone));
    if (existing.length > 0) {
      res.status(409).json({ error: "هذا الرقم مسجّل مسبقاً" });
      return;
    }
    await db.update(usersTable).set({ phone: newPhone }).where(eq(usersTable.phone, intlPhone));
    const msg =
      `📋 *ملعب مسكنة الرياضي — تحديث بيانات*\n\n` +
      `المشترك: *${user.name}*\n` +
      `طلب تغيير رقمه من: *${intlPhone}*\n` +
      `إلى: *${newPhone}*`;
    try { await sendWhatsApp(toWhapiRecipient(ADMIN_PHONE), msg); } catch (e) {
      if (!devMode) { req.log.warn({ e }, "Failed to notify admin of phone change"); }
    }
    res.json({ success: true, updated: { phone: newPhone } });

  } else if (field === "password") {
    await db.update(usersTable).set({ password: value.trim() }).where(eq(usersTable.phone, intlPhone));
    res.json({ success: true });

  } else {
    res.status(400).json({ error: "حقل غير صالح" });
  }
});

export default router;
