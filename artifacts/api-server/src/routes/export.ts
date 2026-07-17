import { Router, type IRouter } from "express";
import { db, studentsTable, documentsTable, departmentsTable } from "@workspace/db";
import { eq, sql, count, and } from "drizzle-orm";
import { requireAuth, logActivity } from "../lib/auth";

const router: IRouter = Router();

const REQUIRED_DOC_TYPES = [
  "10th Marksheet", "12th Marksheet", "Graduation Marksheet", "Leaving Certificate",
  "Transfer Certificate", "Migration Certificate", "CET Scorecard", "Domicile Certificate",
  "Caste Certificate", "Caste Validity", "Non Creamy Layer", "Income Certificate",
  "EWS", "TFWS", "Aadhaar Card", "Bank Passbook", "Gap Certificate",
  "Birth Certificate", "Registration", "ABC ID", "Photo",
];

// GET /export/excel
router.get("/export/excel", requireAuth, async (req, res): Promise<void> => {
  const { departmentId, status, year } = req.query;

  const conditions = [];
  if (departmentId) conditions.push(eq(studentsTable.departmentId, parseInt(String(departmentId), 10)));
  if (status) conditions.push(sql`${studentsTable.status} = ${String(status)}`);
  if (year) conditions.push(eq(studentsTable.graduationYear, parseInt(String(year), 10)));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const whereClause = conditions.length > 0 ? (and as any)(...conditions) : undefined;
  const students = whereClause
    ? await db.select().from(studentsTable).where(whereClause).orderBy(studentsTable.srNo, studentsTable.name)
    : await db.select().from(studentsTable).orderBy(studentsTable.srNo, studentsTable.name);

  // Fetch all document types for all students
  const ids = students.map(s => s.id);
  const allDocs = ids.length > 0
    ? await db.select({ studentId: documentsTable.studentId, documentType: documentsTable.documentType })
        .from(documentsTable).where(sql`student_id = ANY(${ids})`)
    : [];
  const docMap = new Map<number, Set<string>>();
  allDocs.forEach(d => {
    if (!docMap.has(d.studentId)) docMap.set(d.studentId, new Set());
    docMap.get(d.studentId)!.add(d.documentType);
  });

  // Build ExcelJS workbook
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Admission Register");

  const headers = [
    "Sr. No.", "Faculty", "Name", "Mother's Name", "M/F", "Date of Birth",
    "Graduation", "Phone No.", "Email id", "Caste", "Category", "Minority",
    "HU / OHU", "MS / OMS", "ABC ID / APAAR ID", "Parent's Phone no.",
    "CET Appeared", "CET Score", "SSC Score", "HSC Score", "Graduation Score",
    "Graduation Passing Year", "DTE Login", "Password",
    "10th Marksheet", "12th Marksheet", "Graduation Marksheet",
    "Leaving Certificate", "Transfer Certificate", "Migration Certificate",
    "CET Scorecard", "Domicile Certificate", "Caste Certificate",
    "Caste Validity Certificate", "Non Creamy Layer Certificate",
    "EWS", "TFWS", "Income Certificate", "Aadhaar Card and Ration Card",
    "Bank Passbook", "Gap", "Gap Certificate", "Birth Certificate",
    "Registration", "FC", "Reason", "Working / Regular", "Admission Cancel",
  ];

  // Header row
  sheet.addRow(headers);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 30;

  // Data rows
  students.forEach((s, i) => {
    const docs = docMap.get(s.id) ?? new Set();
    const hasDoc = (type: string) => docs.has(type) ? "Yes" : "";

    sheet.addRow([
      s.srNo ?? (i + 1), s.faculty ?? "", s.name, s.motherName ?? "",
      s.gender ?? "", s.dateOfBirth ?? "", s.graduationYear ?? "",
      s.phone ?? "", s.email ?? "", s.caste ?? "", s.category ?? "",
      s.minority ? "Yes" : "", s.huOhu ?? "", s.msOms ?? "",
      s.abcId ?? "", s.parentPhone ?? "",
      s.cetAppeared ? "Yes" : "No", s.cetScore ?? "",
      s.sscScore ?? "", s.hscScore ?? "", s.graduationScore ?? "",
      s.graduationYear ?? "", s.dteLogin ?? "", s.dtePassword ?? "",
      hasDoc("10th Marksheet"), hasDoc("12th Marksheet"), hasDoc("Graduation Marksheet"),
      hasDoc("Leaving Certificate"), hasDoc("Transfer Certificate"), hasDoc("Migration Certificate"),
      hasDoc("CET Scorecard"), hasDoc("Domicile Certificate"), hasDoc("Caste Certificate"),
      hasDoc("Caste Validity"), hasDoc("Non Creamy Layer"),
      hasDoc("EWS"), hasDoc("TFWS"), hasDoc("Income Certificate"),
      docs.has("Aadhaar Card") || docs.has("Ration Card") ? "Yes" : "",
      hasDoc("Bank Passbook"), "", hasDoc("Gap Certificate"),
      hasDoc("Birth Certificate"), hasDoc("Registration"),
      s.fc ?? "", s.cancellationReason ?? "", s.workingRegular ?? "",
      s.admissionCancelled ? "Yes" : "",
    ]);

    const row = sheet.getRow(i + 2);
    if (i % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F7FA" } };
    }
  });

  // Column widths
  sheet.columns.forEach(col => { col.width = 18; });
  sheet.getColumn(3).width = 28; // Name
  sheet.getColumn(4).width = 24; // Mother's Name

  // Freeze header
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  await logActivity(req.userId, "EXPORT_EXCEL", { description: `Exported ${students.length} students to Excel` });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=\"admission-register.xlsx\"");
  await workbook.xlsx.write(res);
  res.end();
});

// GET /export/missing-documents
router.get("/export/missing-documents", requireAuth, async (_req, res): Promise<void> => {
  const students = await db.select().from(studentsTable).where(sql`status != 'archived'`);
  const ids = students.map(s => s.id);
  const allDocs = ids.length > 0
    ? await db.select({ studentId: documentsTable.studentId, documentType: documentsTable.documentType })
        .from(documentsTable).where(sql`student_id = ANY(${ids})`)
    : [];
  const docMap = new Map<number, Set<string>>();
  allDocs.forEach(d => {
    if (!docMap.has(d.studentId)) docMap.set(d.studentId, new Set());
    docMap.get(d.studentId)!.add(d.documentType);
  });

  const result = students
    .map(s => {
      const uploaded = docMap.get(s.id) ?? new Set();
      const missing = REQUIRED_DOC_TYPES.filter(t => !uploaded.has(t));
      return {
        studentId: s.id, studentName: s.name, faculty: s.faculty,
        missingDocuments: missing, totalRequired: REQUIRED_DOC_TYPES.length,
        totalUploaded: uploaded.size,
      };
    })
    .filter(r => r.missingDocuments.length > 0);

  res.json(result);
});

export default router;
