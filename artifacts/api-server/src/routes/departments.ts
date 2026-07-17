import { Router, type IRouter } from "express";
import { db, departmentsTable, studentsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth, requireAdmin, logActivity } from "../lib/auth";

const router: IRouter = Router();

// GET /departments
router.get("/departments", requireAuth, async (req, res): Promise<void> => {
  const depts = await db.select().from(departmentsTable).orderBy(departmentsTable.name);
  const counts = await db.select({ departmentId: studentsTable.departmentId, cnt: count() })
    .from(studentsTable).groupBy(studentsTable.departmentId);
  const countMap = new Map(counts.map(c => [c.departmentId, Number(c.cnt)]));
  res.json(depts.map(d => ({ ...d, studentCount: countMap.get(d.id) ?? 0 })));
});

// POST /departments
router.post("/departments", requireAdmin, async (req, res): Promise<void> => {
  const { name, code } = req.body;
  if (!name || !code) { res.status(400).json({ error: "name and code are required" }); return; }
  const [dept] = await db.insert(departmentsTable).values({ name, code }).returning();
  await logActivity(req.userId, "CREATE_DEPARTMENT", { description: `Created department ${name}` });
  res.status(201).json({ ...dept, studentCount: 0 });
});

// PATCH /departments/:id
router.patch("/departments/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const { name, code } = req.body;
  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (code) updates.code = code;
  const [dept] = await db.update(departmentsTable).set(updates).where(eq(departmentsTable.id, id)).returning();
  if (!dept) { res.status(404).json({ error: "Department not found" }); return; }
  res.json({ ...dept, studentCount: 0 });
});

// DELETE /departments/:id
router.delete("/departments/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(departmentsTable).where(eq(departmentsTable.id, id));
  res.sendStatus(204);
});

export default router;
