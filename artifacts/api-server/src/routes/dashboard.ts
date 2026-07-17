import { Router, type IRouter } from "express";
import { db, studentsTable, documentsTable, processingJobsTable, activityLogsTable, departmentsTable, usersTable } from "@workspace/db";
import { count, eq, and, gte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /dashboard/stats
router.get("/dashboard/stats", requireAuth, async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalStudents] = await db.select({ cnt: count() }).from(studentsTable);
  const [verifiedStudents] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.status, "verified"));
  const [pendingStudents] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.status, "pending"));
  const [rejectedStudents] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.status, "rejected"));
  const [incompleteStudents] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.status, "incomplete"));
  const [totalDocuments] = await db.select({ cnt: count() }).from(documentsTable);
  const [todayUploads] = await db.select({ cnt: count() }).from(documentsTable).where(gte(documentsTable.createdAt, today));
  const [processingQueue] = await db.select({ cnt: count() }).from(processingJobsTable).where(
    sql`status IN ('queued','ocr_processing','ai_processing')`
  );
  const [totalDepartments] = await db.select({ cnt: count() }).from(departmentsTable);

  // Students missing documents: less than 5 documents
  const studentDocCounts = await db
    .select({ studentId: documentsTable.studentId, cnt: count() })
    .from(documentsTable)
    .groupBy(documentsTable.studentId);
  const studentsWithDocs = new Set(studentDocCounts.filter(s => Number(s.cnt) >= 5).map(s => s.studentId));
  const allStudentIds = await db.select({ id: studentsTable.id }).from(studentsTable);
  const missingDocuments = allStudentIds.filter(s => !studentsWithDocs.has(s.id)).length;

  res.json({
    totalStudents: Number(totalStudents.cnt),
    todayUploads: Number(todayUploads.cnt),
    verifiedStudents: Number(verifiedStudents.cnt),
    pendingStudents: Number(pendingStudents.cnt),
    rejectedStudents: Number(rejectedStudents.cnt),
    incompleteStudents: Number(incompleteStudents.cnt),
    totalDocuments: Number(totalDocuments.cnt),
    missingDocuments,
    processingQueue: Number(processingQueue.cnt),
    totalDepartments: Number(totalDepartments.cnt),
  });
});

// GET /dashboard/weekly-uploads
router.get("/dashboard/weekly-uploads", requireAuth, async (_req, res): Promise<void> => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const [uploads] = await db.select({ cnt: count() }).from(documentsTable)
      .where(and(gte(documentsTable.createdAt, d), sql`${documentsTable.createdAt} < ${next}`));
    const [processed] = await db.select({ cnt: count() }).from(documentsTable)
      .where(and(gte(documentsTable.createdAt, d), sql`${documentsTable.createdAt} < ${next}`, sql`status IN ('ai_done','verified')`));
    result.push({ day: days[d.getDay()], uploads: Number(uploads.cnt), processed: Number(processed.cnt) });
  }
  res.json(result);
});

// GET /dashboard/department-admissions
router.get("/dashboard/department-admissions", requireAuth, async (_req, res): Promise<void> => {
  const depts = await db.select().from(departmentsTable);
  const result = [];
  for (const dept of depts) {
    const [total] = await db.select({ cnt: count() }).from(studentsTable).where(eq(studentsTable.departmentId, dept.id));
    const [verified] = await db.select({ cnt: count() }).from(studentsTable).where(and(eq(studentsTable.departmentId, dept.id), eq(studentsTable.status, "verified")));
    const [pending] = await db.select({ cnt: count() }).from(studentsTable).where(and(eq(studentsTable.departmentId, dept.id), eq(studentsTable.status, "pending")));
    result.push({ department: dept.name, total: Number(total.cnt), verified: Number(verified.cnt), pending: Number(pending.cnt) });
  }
  res.json(result);
});

// GET /dashboard/recent-activity
router.get("/dashboard/recent-activity", requireAuth, async (req, res): Promise<void> => {
  const limit = parseInt(String(req.query.limit ?? "10"), 10);
  const logs = await db.select({
    id: activityLogsTable.id,
    userId: activityLogsTable.userId,
    studentId: activityLogsTable.studentId,
    documentId: activityLogsTable.documentId,
    action: activityLogsTable.action,
    description: activityLogsTable.description,
    metadata: activityLogsTable.metadata,
    createdAt: activityLogsTable.createdAt,
    userName: usersTable.name,
  })
    .from(activityLogsTable)
    .leftJoin(usersTable, eq(activityLogsTable.userId, usersTable.id))
    .orderBy(sql`${activityLogsTable.createdAt} DESC`)
    .limit(limit);

  const studentNames = new Map<number, string>();
  if (logs.some(l => l.studentId)) {
    const ids = [...new Set(logs.filter(l => l.studentId).map(l => l.studentId!))];
    const students = await db.select({ id: studentsTable.id, name: studentsTable.name })
      .from(studentsTable).where(sql`id = ANY(${ids})`);
    students.forEach(s => studentNames.set(s.id, s.name));
  }

  res.json(logs.map(l => ({
    ...l,
    studentName: l.studentId ? studentNames.get(l.studentId) ?? null : null,
  })));
});

// GET /dashboard/admission-trends
router.get("/dashboard/admission-trends", requireAuth, async (_req, res): Promise<void> => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const result = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const [cnt] = await db.select({ cnt: count() }).from(studentsTable)
      .where(and(gte(studentsTable.createdAt, d), sql`${studentsTable.createdAt} < ${next}`));
    result.push({ month: months[d.getMonth()], admissions: Number(cnt.cnt) });
  }
  res.json(result);
});

export default router;
