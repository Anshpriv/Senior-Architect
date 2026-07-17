import { Router, type IRouter } from "express";
import { db, studentsTable, documentsTable, activityLogsTable, remarksTable, usersTable } from "@workspace/db";
import { eq, and, sql, count, ilike, or } from "drizzle-orm";
import { requireAuth, logActivity } from "../lib/auth";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  return parseInt(Array.isArray(raw) ? raw[0] : raw, 10);
}

// GET /students
router.get("/students", requireAuth, async (req, res): Promise<void> => {
  const page = parseInt(String(req.query.page ?? "1"), 10);
  const limit = Math.min(parseInt(String(req.query.limit ?? "20"), 10), 100);
  const offset = (page - 1) * limit;
  const { search, status, departmentId, faculty, category, year } = req.query;

  const conditions = [];
  if (status) conditions.push(sql`${studentsTable.status} = ${String(status)}`);
  if (departmentId) conditions.push(eq(studentsTable.departmentId, parseInt(String(departmentId), 10)));
  if (faculty) conditions.push(eq(studentsTable.faculty, String(faculty)));
  if (category) conditions.push(eq(studentsTable.category, String(category)));
  if (year) conditions.push(eq(studentsTable.graduationYear, parseInt(String(year), 10)));

  const searchCond = search ? or(
    ilike(studentsTable.name, `%${search}%`),
    ilike(studentsTable.phone, `%${search}%`),
    ilike(studentsTable.email, `%${search}%`),
    ilike(studentsTable.abcId, `%${search}%`),
  ) : undefined;

  const allConditions = [...conditions, ...(searchCond ? [searchCond] : [])];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const whereClause = allConditions.length > 0 ? (and as any)(...allConditions) : undefined;

  const baseQuery = db.select().from(studentsTable);
  const baseCount = db.select({ cnt: count() }).from(studentsTable);
  const query = whereClause ? baseQuery.where(whereClause) : baseQuery;
  const countQuery = whereClause ? baseCount.where(whereClause) : baseCount;

  const [students, totalResult] = await Promise.all([
    (query as any).orderBy(sql`${studentsTable.createdAt} DESC`).limit(limit).offset(offset),
    countQuery,
  ]);

  // Get document counts
  const studentIds = students.map((s: any) => s.id);
  const docCounts = studentIds.length > 0
    ? await db.select({ studentId: documentsTable.studentId, total: count(), verified: count() })
      .from(documentsTable)
      .where(sql`student_id = ANY(${studentIds})`)
      .groupBy(documentsTable.studentId)
    : [];
  const docCountMap = new Map(docCounts.map((d: any) => [d.studentId, { total: Number(d.total) }]));

  const verifiedCounts = studentIds.length > 0
    ? await db.select({ studentId: documentsTable.studentId, cnt: count() })
      .from(documentsTable)
      .where(and(sql`student_id = ANY(${studentIds})`, eq(documentsTable.isVerified, true)))
      .groupBy(documentsTable.studentId)
    : [];
  const verifiedCountMap = new Map(verifiedCounts.map((d: any) => [d.studentId, Number(d.cnt)]));

  // Get user names for createdBy
  const creatorIds = [...new Set(students.filter((s: any) => s.createdBy).map((s: any) => s.createdBy))];
  const creators = creatorIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(sql`id = ANY(${creatorIds})`)
    : [];
  const creatorMap = new Map(creators.map(c => [c.id, c.name]));

  res.json({
    students: students.map((s: any) => ({
      ...s,
      documentCount: docCountMap.get(s.id)?.total ?? 0,
      verifiedDocumentCount: verifiedCountMap.get(s.id) ?? 0,
      createdByName: s.createdBy ? creatorMap.get(s.createdBy) ?? null : null,
    })),
    total: Number(totalResult[0].cnt),
    page,
    limit,
  });
});

// POST /students
router.post("/students", requireAuth, async (req, res): Promise<void> => {
  const { name, ...rest } = req.body;
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const [student] = await db.insert(studentsTable).values({ name, ...rest, createdBy: req.userId }).returning();
  await logActivity(req.userId, "CREATE_STUDENT", { studentId: student.id, description: `Created student ${name}` });
  res.status(201).json({ ...student, documentCount: 0, verifiedDocumentCount: 0, createdByName: null });
});

// GET /students/:id
router.get("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const [documents, remarks, activity, docCount, verifiedCount] = await Promise.all([
    db.select().from(documentsTable).where(eq(documentsTable.studentId, id)).orderBy(sql`${documentsTable.createdAt} DESC`),
    db.select({
      id: remarksTable.id, studentId: remarksTable.studentId, content: remarksTable.content,
      createdBy: remarksTable.createdBy, createdAt: remarksTable.createdAt, createdByName: usersTable.name,
    }).from(remarksTable).leftJoin(usersTable, eq(remarksTable.createdBy, usersTable.id))
      .where(eq(remarksTable.studentId, id)).orderBy(sql`${remarksTable.createdAt} DESC`),
    db.select({
      id: activityLogsTable.id, action: activityLogsTable.action, description: activityLogsTable.description,
      createdAt: activityLogsTable.createdAt, userId: activityLogsTable.userId,
      studentId: activityLogsTable.studentId, documentId: activityLogsTable.documentId,
      metadata: activityLogsTable.metadata, userName: usersTable.name,
    }).from(activityLogsTable).leftJoin(usersTable, eq(activityLogsTable.userId, usersTable.id))
      .where(eq(activityLogsTable.studentId, id)).orderBy(sql`${activityLogsTable.createdAt} DESC`).limit(50),
    db.select({ cnt: count() }).from(documentsTable).where(eq(documentsTable.studentId, id)),
    db.select({ cnt: count() }).from(documentsTable).where(and(eq(documentsTable.studentId, id), eq(documentsTable.isVerified, true))),
  ]);

  const createdByName = student.createdBy
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, student.createdBy)))[0]?.name ?? null
    : null;

  const docsWithNames = await Promise.all(documents.map(async (doc) => {
    const uploader = doc.uploadedBy
      ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.uploadedBy)))[0]?.name ?? null
      : null;
    const verifier = doc.verifiedBy
      ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.verifiedBy)))[0]?.name ?? null
      : null;
    return { ...doc, uploadedByName: uploader, verifiedByName: verifier };
  }));

  res.json({
    student: {
      ...student,
      documentCount: Number(docCount[0].cnt),
      verifiedDocumentCount: Number(verifiedCount[0].cnt),
      createdByName,
    },
    documents: docsWithNames,
    remarks: remarks.map(r => ({ ...r, createdByName: r.createdByName ?? null })),
    recentActivity: activity.map(a => ({
      ...a, studentName: student.name, userName: a.userName ?? null,
    })),
  });
});

// PATCH /students/:id
router.patch("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const updates = { ...req.body, updatedAt: new Date() };
  const [student] = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, id)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  await logActivity(req.userId, "UPDATE_STUDENT", { studentId: id, description: `Updated student ${student.name}` });
  res.json({ ...student, documentCount: 0, verifiedDocumentCount: 0, createdByName: null });
});

// DELETE /students/:id
router.delete("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  await logActivity(req.userId, "DELETE_STUDENT", { description: `Deleted student ${student.name}` });
  res.sendStatus(204);
});

// PATCH /students/:id/archive
router.patch("/students/:id/archive", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { archived } = req.body;
  const status = archived ? "archived" : "pending";
  const [student] = await db.update(studentsTable).set({ status, updatedAt: new Date() }).where(eq(studentsTable.id, id)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  await logActivity(req.userId, archived ? "ARCHIVE_STUDENT" : "UNARCHIVE_STUDENT", { studentId: id, description: `${archived ? "Archived" : "Unarchived"} student ${student.name}` });
  res.json({ ...student, documentCount: 0, verifiedDocumentCount: 0, createdByName: null });
});

// PATCH /students/:id/status
router.patch("/students/:id/status", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { status, reason } = req.body;
  if (!status) { res.status(400).json({ error: "status is required" }); return; }
  const updates: any = { status, updatedAt: new Date() };
  if (reason) updates.cancellationReason = reason;
  const [student] = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, id)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  await logActivity(req.userId, "STATUS_CHANGE", { studentId: id, description: `Status changed to ${status}` });
  res.json({ ...student, documentCount: 0, verifiedDocumentCount: 0, createdByName: null });
});

// POST /students/:id/remarks
router.post("/students/:id/remarks", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { content } = req.body;
  if (!content) { res.status(400).json({ error: "content is required" }); return; }
  const [remark] = await db.insert(remarksTable).values({ studentId: id, content, createdBy: req.userId }).returning();
  await logActivity(req.userId, "ADD_REMARK", { studentId: id, description: "Added remark" });
  const creator = req.userId
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.userId)))[0]?.name ?? null
    : null;
  res.status(201).json({ ...remark, createdByName: creator });
});

// GET /students/:id/activity
router.get("/students/:id/activity", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, id));
  const logs = await db.select({
    id: activityLogsTable.id, action: activityLogsTable.action, description: activityLogsTable.description,
    createdAt: activityLogsTable.createdAt, userId: activityLogsTable.userId,
    studentId: activityLogsTable.studentId, documentId: activityLogsTable.documentId,
    metadata: activityLogsTable.metadata, userName: usersTable.name,
  }).from(activityLogsTable).leftJoin(usersTable, eq(activityLogsTable.userId, usersTable.id))
    .where(eq(activityLogsTable.studentId, id)).orderBy(sql`${activityLogsTable.createdAt} DESC`);
  res.json(logs.map(l => ({ ...l, studentName: student?.name ?? null, userName: l.userName ?? null })));
});

export default router;
