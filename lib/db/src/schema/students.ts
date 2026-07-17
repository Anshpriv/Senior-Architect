import { pgTable, serial, text, boolean, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  srNo: integer("sr_no"),
  faculty: text("faculty"),
  name: text("name").notNull(),
  motherName: text("mother_name"),
  gender: text("gender"),
  dateOfBirth: text("date_of_birth"),
  phone: text("phone"),
  parentPhone: text("parent_phone"),
  email: text("email"),
  category: text("category"),
  caste: text("caste"),
  minority: boolean("minority"),
  huOhu: text("hu_ohu"),
  msOms: text("ms_oms"),
  abcId: text("abc_id"),
  workingRegular: text("working_regular"),
  admissionCancelled: boolean("admission_cancelled"),
  cancellationReason: text("cancellation_reason"),
  sscScore: real("ssc_score"),
  hscScore: real("hsc_score"),
  graduationScore: real("graduation_score"),
  graduationYear: integer("graduation_year"),
  cetAppeared: boolean("cet_appeared"),
  cetScore: real("cet_score"),
  registration: text("registration"),
  fc: text("fc"),
  dteLogin: text("dte_login"),
  dtePassword: text("dte_password"),
  departmentId: integer("department_id"),
  status: text("status", { enum: ["pending", "verified", "rejected", "incomplete", "archived"] }).notNull().default("pending"),
  photoUrl: text("photo_url"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
