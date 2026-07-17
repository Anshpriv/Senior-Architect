import { Router, type IRouter } from "express";
import { db, activityLogsTable, usersTable, studentsTable } from "@workspace/db";
import { eq, sql, count, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /activity-logs
router.get("/activity-logs", requireAuth, async (req, res): Promise<void> => {
  const page = parseInt(String(req.query.page ?? "1"), 10);
  const limit = Math.min(parseInt(String(req.query.limit ?? "50"), 10), 200);
  const offset = (page - 1) * limit;
  const { userId, studentId, action } = req.query;

  const conditions = [];
  if (userId) conditions.push(eq(activityLogsTable.userId, parseInt(String(userId), 10)));
  if (studentId) conditions.push(eq(activityLogsTable.studentId, parseInt(String(studentId), 10)));
  if (action) conditions.push(eq(activityLogsTable.action, String(action)));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [logs, totalResult] = await Promise.all([
    db.select({
      id: activityLogsTable.id, userId: activityLogsTable.userId, studentId: activityLogsTable.studentId,
      documentId: activityLogsTable.documentId, action: activityLogsTable.action,
      description: activityLogsTable.description, metadata: activityLogsTable.metadata,
      createdAt: activityLogsTable.createdAt, userName: usersTable.name,
    })
      .from(activityLogsTable)
      .leftJoin(usersTable, eq(activityLogsTable.userId, usersTable.id))
      .where(whereClause)
      .orderBy(sql`${activityLogsTable.createdAt} DESC`)
      .limit(limit)
      .offset(offset),
    db.select({ cnt: count() }).from(activityLogsTable).where(whereClause),
  ]);

  // Batch fetch student names
  const studentIds = [...new Set(logs.filter(l => l.studentId).map(l => l.studentId!))];
  const studentNames = studentIds.length > 0
    ? await db.select({ id: studentsTable.id, name: studentsTable.name })
        .from(studentsTable).where(sql`id = ANY(${studentIds})`)
    : [];
  const studentNameMap = new Map(studentNames.map(s => [s.id, s.name]));

  res.json({
    logs: logs.map(l => ({
      ...l,
      userName: l.userName ?? null,
      studentName: l.studentId ? studentNameMap.get(l.studentId) ?? null : null,
    })),
    total: Number(totalResult[0].cnt),
    page,
    limit,
  });
});

export default router;
