import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const processingJobsTable = pgTable("processing_jobs", {
  id: serial("id").primaryKey(),
  jobId: text("job_id").notNull().unique(),
  studentId: integer("student_id").notNull(),
  documentId: integer("document_id"),
  fileName: text("file_name").notNull(),
  status: text("status", {
    enum: ["queued", "ocr_processing", "ai_processing", "completed", "failed"],
  }).notNull().default("queued"),
  progress: integer("progress").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertProcessingJobSchema = createInsertSchema(processingJobsTable).omit({ id: true, createdAt: true });
export type InsertProcessingJob = z.infer<typeof insertProcessingJobSchema>;
export type ProcessingJob = typeof processingJobsTable.$inferSelect;
