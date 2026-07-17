import { Router, type IRouter } from "express";
import { db, documentsTable, processingJobsTable, studentsTable } from "@workspace/db";
import { eq, sql, and, gte, count } from "drizzle-orm";
import { requireAuth, logActivity } from "../lib/auth";
import { processDocumentInBackground } from "../lib/ai-processor";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  return parseInt(Array.isArray(raw) ? raw[0] : raw, 10);
}

// POST /ai/process/:documentId
router.post("/ai/process/:documentId", requireAuth, async (req, res): Promise<void> => {
  const documentId = parseId(req.params.documentId);
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, documentId));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }

  const jobId = `job_${Date.now()}_${documentId}`;
  const [job] = await db.insert(processingJobsTable).values({
    jobId, studentId: doc.studentId, documentId,
    fileName: doc.fileName, status: "queued", progress: 0,
  }).returning();

  processDocumentInBackground(job.jobId, documentId, doc).catch(() => {});
  await logActivity(req.userId, "TRIGGER_AI_PROCESSING", { studentId: doc.studentId, documentId, description: `Triggered AI for ${doc.documentType}` });

  res.status(202).json({
    jobId: job.jobId, studentId: job.studentId, documentId: job.documentId,
    fileName: job.fileName, status: job.status, progress: job.progress,
    errorMessage: job.errorMessage, createdAt: job.createdAt, completedAt: job.completedAt,
  });
});

// POST /ai/apply/:documentId — apply AI fields to student
router.post("/ai/apply/:documentId", requireAuth, async (req, res): Promise<void> => {
  const documentId = parseId(req.params.documentId);
  const { aiResultsTable } = await import("@workspace/db");
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, documentId));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }

  const [aiResult] = await db.select().from(aiResultsTable).where(eq(aiResultsTable.documentId, documentId));
  if (!aiResult) { res.status(404).json({ error: "No AI data for this document" }); return; }

  const data = (aiResult.correctedData ?? aiResult.extractedData) as Record<string, unknown>;
  const updates: Record<string, unknown> = { updatedAt: new Date() };

  // Map extracted fields to student fields by document type
  switch (doc.documentType) {
    case "Aadhaar Card":
      if (data.name) updates.name = data.name;
      if (data.dateOfBirth) updates.dateOfBirth = data.dateOfBirth;
      if (data.gender) updates.gender = data.gender;
      break;
    case "10th Marksheet":
      if (data.percentage) updates.sscScore = Number(data.percentage);
      break;
    case "12th Marksheet":
      if (data.percentage) updates.hscScore = Number(data.percentage);
      break;
    case "Graduation Marksheet":
      if (data.percentage) updates.graduationScore = Number(data.percentage);
      if (data.passingYear) updates.graduationYear = Number(data.passingYear);
      break;
    case "CET Scorecard":
      if (data.score) updates.cetScore = Number(data.score);
      updates.cetAppeared = true;
      break;
    case "ABC ID":
      if (data.abcId || data.apaarId) updates.abcId = data.abcId ?? data.apaarId;
      break;
  }

  const [student] = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, doc.studentId)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  await logActivity(req.userId, "APPLY_AI_DATA", {
    studentId: doc.studentId, documentId,
    description: `Applied AI data from ${doc.documentType} to student profile`,
  });

  res.json({ ...student, documentCount: 0, verifiedDocumentCount: 0, createdByName: null });
});

// GET /ai/queue/stats
router.get("/ai/queue/stats", requireAuth, async (_req, res): Promise<void> => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [queued] = await db.select({ cnt: count() }).from(processingJobsTable).where(eq(processingJobsTable.status, "queued"));
  const [ocrProcessing] = await db.select({ cnt: count() }).from(processingJobsTable).where(eq(processingJobsTable.status, "ocr_processing"));
  const [aiProcessing] = await db.select({ cnt: count() }).from(processingJobsTable).where(eq(processingJobsTable.status, "ai_processing"));
  const [completedToday] = await db.select({ cnt: count() }).from(processingJobsTable)
    .where(and(eq(processingJobsTable.status, "completed"), gte(processingJobsTable.createdAt, today)));
  const [failedToday] = await db.select({ cnt: count() }).from(processingJobsTable)
    .where(and(eq(processingJobsTable.status, "failed"), gte(processingJobsTable.createdAt, today)));
  res.json({
    queued: Number(queued.cnt),
    ocrProcessing: Number(ocrProcessing.cnt),
    aiProcessing: Number(aiProcessing.cnt),
    completedToday: Number(completedToday.cnt),
    failedToday: Number(failedToday.cnt),
  });
});

export default router;
