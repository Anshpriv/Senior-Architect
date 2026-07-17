import { Router, type IRouter } from "express";
import { db, studentsTable, documentsTable } from "@workspace/db";
import { ilike, or, sql, count, eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /search
router.get("/search", requireAuth, async (req, res): Promise<void> => {
  const q = String(req.query.q ?? "").trim();
  const limit = Math.min(parseInt(String(req.query.limit ?? "10"), 10), 50);

  if (!q) { res.json([]); return; }

  const pattern = `%${q}%`;
  const students = await db.select().from(studentsTable)
    .where(or(
      ilike(studentsTable.name, pattern),
      ilike(studentsTable.phone, pattern),
      ilike(studentsTable.email, pattern),
      ilike(studentsTable.abcId, pattern),
      ilike(studentsTable.faculty, pattern),
      ilike(studentsTable.category, pattern),
    ))
    .limit(limit);

  if (students.length === 0) { res.json([]); return; }

  const ids = students.map(s => s.id);
  const docCounts = await db.select({ studentId: documentsTable.studentId, cnt: count() })
    .from(documentsTable).where(sql`student_id = ANY(${ids})`).groupBy(documentsTable.studentId);
  const docCountMap = new Map(docCounts.map(d => [d.studentId, Number(d.cnt)]));

  res.json(students.map(s => ({
    id: s.id, name: s.name, phone: s.phone, email: s.email,
    abcId: s.abcId, faculty: s.faculty, category: s.category,
    status: s.status, documentCount: docCountMap.get(s.id) ?? 0,
  })));
});

export default router;
