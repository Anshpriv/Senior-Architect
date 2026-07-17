import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const remarksTable = pgTable("remarks", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  content: text("content").notNull(),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRemarkSchema = createInsertSchema(remarksTable).omit({ id: true, createdAt: true });
export type InsertRemark = z.infer<typeof insertRemarkSchema>;
export type Remark = typeof remarksTable.$inferSelect;
