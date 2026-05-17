import { Router, type IRouter } from "express";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const otpStore = new Map<string, { code: string; expiresAt: number }>();

const ADMIN_PHONE = "0911111111";

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return "+963" + digits.slice(1);
  }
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

async function sendWhapiWhatsApp(to: string, text: string): Promise<void> {
  const token = process.env.WHAPI_TOKEN;
  if (!token) throw new Error("WHAPI_TOKEN not set");

  const response = await fetch("https://gate.whapi.cloud/messages/text", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ to, body: text }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Whapi error ${response.status}: ${body}`);
  }
}

router.post("/otp/send", async (req, res) => {
  const { phone } = req.body as { phone?: string };
  if (!phone || phone.trim().length < 9) {
    res.status(400).json({ error: "رقم الهاتف غير صحيح" });
    return;
  }

  const code = generateOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  otpStore.set(phone.trim(), { code, expiresAt });

  const isAdmin = phone.trim() === ADMIN_PHONE;
  const intlPhone = normalizePhone(phone.trim());
  const recipient = toWhapiRecipient(intlPhone);
  const message =
    `🏟️ *ملعب مسكنة الرياضي*\n\n` +
    `رمز التحقق الخاص بك:\n\n` +
    `*${code}*\n\n` +
    `⏱️ صالح لمدة 5 دقائق فقط.\nلا تشاركه مع أحد.`;

  try {
    await sendWhapiWhatsApp(recipient, message);
    req.log.info({ phone: intlPhone }, "OTP sent via WhatsApp (Whapi)");
    res.json({ success: true, message: "تم إرسال رمز التحقق عبر WhatsApp" });
  } catch (err) {
    logger.error({ err }, "Whapi WhatsApp send failed");
    res.status(500).json({ error: "فشل إرسال رمز التحقق، تأكد من الرقم وحاول مجدداً" });
  }
});

router.post("/otp/verify", (req, res) => {
  const { phone, code } = req.body as { phone?: string; code?: string };
  if (!phone || !code) {
    res.status(400).json({ error: "بيانات ناقصة" });
    return;
  }

  const entry = otpStore.get(phone.trim());
  if (!entry) {
    res.status(400).json({ error: "لم يتم طلب رمز تحقق لهذا الرقم" });
    return;
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phone.trim());
    res.status(400).json({ error: "انتهت صلاحية رمز التحقق، أعد الإرسال" });
    return;
  }
  if (entry.code !== code.trim()) {
    res.status(400).json({ error: "رمز التحقق غير صحيح" });
    return;
  }

  otpStore.delete(phone.trim());
  const role = phone.trim() === ADMIN_PHONE ? "admin" : "subscriber";
  const name = role === "admin" ? "المدير" : "مشترك";
  res.json({ success: true, role, name });
});

export default router;
