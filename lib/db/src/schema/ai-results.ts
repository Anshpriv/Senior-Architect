import { pgTable, serial, text, boolean, timestamp, integer, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiResultsTable = pgTable("ai_results", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull(),
  documentType: text("document_type").notNull(),
  extractedData: jsonb("extracted_data"),
  confidenceScore: real("confidence_score").notNull().default(0),
  ocrText: text("ocr_text"),
  correctedData: jsonb("corrected_data"),
  isCorrected: boolean("is_corrected").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAiResultSchema = createInsertSchema(aiResultsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAiResult = z.infer<typeof insertAiResultSchema>;
export type AiResult = typeof aiResultsTable.$inferSelect;
