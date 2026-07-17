import { Router, type IRouter } from "express";
import { db, documentsTable, aiResultsTable, usersTable, studentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, logActivity } from "../lib/auth";
import { processDocumentInBackground } from "../lib/ai-processor";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  return parseInt(Array.isArray(raw) ? raw[0] : raw, 10);
}

// GET /students/:id/documents
router.get("/students/:id/documents", requireAuth, async (req, res): Promise<void> => {
  const studentId = parseId(req.params.id);
  const docs = await db.select().from(documentsTable).where(eq(documentsTable.studentId, studentId));

  const enriched = await Promise.all(docs.map(async (doc) => {
    const uploader = doc.uploadedBy
      ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.uploadedBy)))[0]?.name ?? null
      : null;
    const verifier = doc.verifiedBy
      ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.verifiedBy)))[0]?.name ?? null
      : null;
    return { ...doc, uploadedByName: uploader, verifiedByName: verifier };
  }));

  res.json(enriched);
});

// GET /documents/:id
router.get("/documents/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
  const uploader = doc.uploadedBy
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.uploadedBy)))[0]?.name ?? null
    : null;
  const verifier = doc.verifiedBy
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, doc.verifiedBy)))[0]?.name ?? null
    : null;
  res.json({ ...doc, uploadedByName: uploader, verifiedByName: verifier });
});

// DELETE /documents/:id
router.delete("/documents/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
  await db.delete(documentsTable).where(eq(documentsTable.id, id));
  await logActivity(req.userId, "DELETE_DOCUMENT", {
    studentId: doc.studentId, documentId: id,
    description: `Deleted document ${doc.documentType}: ${doc.fileName}`,
  });
  res.sendStatus(204);
});

// PATCH /documents/:id/verify
router.patch("/documents/:id/verify", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { verified, notes } = req.body;
  const [doc] = await db.update(documentsTable).set({
    isVerified: verified,
    verifiedBy: req.userId,
    verifiedAt: new Date(),
    verificationNotes: notes ?? null,
    status: verified ? "verified" : "rejected",
  }).where(eq(documentsTable.id, id)).returning();
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
  await logActivity(req.userId, verified ? "VERIFY_DOCUMENT" : "REJECT_DOCUMENT", {
    studentId: doc.studentId, documentId: id,
    description: `${verified ? "Verified" : "Rejected"} document ${doc.documentType}`,
  });
  const verifier = req.userId
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.userId)))[0]?.name ?? null
    : null;
  res.json({ ...doc, uploadedByName: null, verifiedByName: verifier });
});

// GET /documents/:id/ai-data
router.get("/documents/:id/ai-data", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [result] = await db.select().from(aiResultsTable).where(eq(aiResultsTable.documentId, id));
  if (!result) { res.status(404).json({ error: "No AI data found for this document" }); return; }
  res.json(result);
});

// PATCH /documents/:id/ai-data
router.patch("/documents/:id/ai-data", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { correctedData } = req.body;
  if (!correctedData) { res.status(400).json({ error: "correctedData is required" }); return; }
  const [result] = await db.update(aiResultsTable)
    .set({ correctedData, isCorrected: true, updatedAt: new Date() })
    .where(eq(aiResultsTable.documentId, id))
    .returning();
  if (!result) { res.status(404).json({ error: "No AI data found" }); return; }
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  await logActivity(req.userId, "CORRECT_AI_DATA", {
    studentId: doc?.studentId, documentId: id,
    description: `Corrected AI extraction for ${doc?.documentType}`,
  });
  res.json(result);
});

// POST /documents/:id/reprocess
router.post("/documents/:id/reprocess", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }

  const jobId = `job_${Date.now()}_${id}`;
  const { processingJobsTable } = await import("@workspace/db");
  const [job] = await db.insert(processingJobsTable).values({
    jobId,
    studentId: doc.studentId,
    documentId: id,
    fileName: doc.fileName,
    status: "queued",
    progress: 0,
  }).returning();

  // Trigger processing in background
  processDocumentInBackground(job.jobId, id, doc).catch(() => {});

  await logActivity(req.userId, "REPROCESS_DOCUMENT", {
    studentId: doc.studentId, documentId: id,
    description: `Reprocessing document ${doc.documentType}`,
  });

  res.status(202).json({
    jobId: job.jobId,
    studentId: job.studentId,
    documentId: job.documentId,
    fileName: job.fileName,
    status: job.status,
    progress: job.progress,
    errorMessage: job.errorMessage,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
  });
});

export default router;
