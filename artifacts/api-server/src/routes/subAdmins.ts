import { Router, type IRouter } from "express";
import { db, subAdminsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function parsePerms(raw: string) {
  try { return JSON.parse(raw); } catch { return {}; }
}

/* GET /api/sub-admins */
router.get("/sub-admins", async (_req, res) => {
  const rows = await db.select().from(subAdminsTable).orderBy(subAdminsTable.createdAt);
  res.json({
    subAdmins: rows.map(r => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      permissions: parsePerms(r.permissions),
      createdAt: r.createdAt,
    })),
  });
});

/* POST /api/sub-admins */
router.post("/sub-admins", async (req, res) => {
  const { name, phone, password, permissions } = req.body as {
    name?: string; phone?: string; password?: string;
    permissions?: Record<string, boolean>;
  };
  if (!name?.trim() || !phone?.trim() || !password?.trim()) {
    res.status(400).json({ error: "جميع الحقول مطلوبة" }); return;
  }
  const existing = await db.select().from(subAdminsTable).where(eq(subAdminsTable.phone, phone.trim()));
  if (existing.length) { res.status(409).json({ error: "هذا الرقم مسجّل مسبقاً" }); return; }

  const [row] = await db.insert(subAdminsTable).values({
    name: name.trim(),
    phone: phone.trim(),
    password: password.trim(),
    permissions: JSON.stringify(permissions ?? {}),
  }).returning();

  res.json({ success: true, subAdmin: { id: row.id, name: row.name, phone: row.phone, permissions: parsePerms(row.permissions) } });
});

/* PATCH /api/sub-admins/:id — update permissions */
router.patch("/sub-admins/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { permissions } = req.body as { permissions?: Record<string, boolean> };
  if (!permissions) { res.status(400).json({ error: "بيانات ناقصة" }); return; }
  await db.update(subAdminsTable)
    .set({ permissions: JSON.stringify(permissions) })
    .where(eq(subAdminsTable.id, id));
  res.json({ success: true });
});

/* DELETE /api/sub-admins/:id */
router.delete("/sub-admins/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(subAdminsTable).where(eq(subAdminsTable.id, id));
  res.json({ success: true });
});

export default router;
