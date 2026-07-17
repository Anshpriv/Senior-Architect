import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, documentsTable, processingJobsTable, studentsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { requireAuth, logActivity } from "../lib/auth";
import { processDocumentInBackground } from "../lib/ai-processor";

const router: IRouter = Router();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB per file
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".tiff", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

// POST /uploads
router.post("/uploads", requireAuth, upload.array("files", 50), async (req, res): Promise<void> => {
  const { studentId, documentTypes } = req.body;
  const files = req.files as Express.Multer.File[];

  if (!studentId) { res.status(400).json({ error: "studentId is required" }); return; }
  if (!files || files.length === 0) { res.status(400).json({ error: "No files uploaded" }); return; }

  const sid = parseInt(String(studentId), 10);
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, sid));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const types = Array.isArray(documentTypes) ? documentTypes : (documentTypes ? [documentTypes] : []);
  const jobs = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const docType = types[i] ?? "Any Other";
    const fileUrl = `/api/uploads/files/${file.filename}`;

    const [doc] = await db.insert(documentsTable).values({
      studentId: sid,
      documentType: docType,
      fileName: file.originalname,
      fileUrl,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      status: "uploaded",
      ocrStatus: "pending",
      aiStatus: "pending",
      uploadedBy: req.userId,
    }).returning();

    const jobId = `job_${Date.now()}_${doc.id}`;
    const [job] = await db.insert(processingJobsTable).values({
      jobId,
      studentId: sid,
      documentId: doc.id,
      fileName: file.originalname,
      status: "queued",
      progress: 0,
    }).returning();

    // Fire and forget background processing
    processDocumentInBackground(job.jobId, doc.id, doc).catch(() => {});

    jobs.push({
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
  }

  await logActivity(req.userId, "UPLOAD_DOCUMENTS", {
    studentId: sid,
    description: `Uploaded ${files.length} document(s) for ${student.name}`,
    metadata: { count: files.length },
  });

  res.status(202).json(jobs);
});

// Serve uploaded files
router.get("/uploads/files/:filename", requireAuth, async (req, res): Promise<void> => {
  const filename = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const filePath = path.join(uploadsDir, filename);
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: "File not found" }); return; }
  res.sendFile(filePath);
});

// GET /uploads/queue
router.get("/uploads/queue", requireAuth, async (_req, res): Promise<void> => {
  const jobs = await db.select().from(processingJobsTable)
    .where(sql`status IN ('queued','ocr_processing','ai_processing')`)
    .orderBy(sql`${processingJobsTable.createdAt} DESC`)
    .limit(100);
  res.json(jobs);
});

// GET /uploads/queue/:jobId
router.get("/uploads/queue/:jobId", requireAuth, async (req, res): Promise<void> => {
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
  const [job] = await db.select().from(processingJobsTable).where(eq(processingJobsTable.jobId, jobId));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(job);
});

export default router;
