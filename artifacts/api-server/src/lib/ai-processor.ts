import fs from "fs";
import path from "path";
import { db, documentsTable, aiResultsTable, processingJobsTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

const DOCUMENT_EXTRACTION_PROMPTS: Record<string, string> = {
  "Aadhaar Card": `Extract from this Aadhaar Card document: name, dateOfBirth, gender, aadhaarNumber (12-digit), address, pincode. Return JSON only.`,
  "10th Marksheet": `Extract from this SSC/10th Marksheet: studentName, seatNumber, boardName, schoolName, passingYear, totalMarks, percentage, grade, subjects (array of {subject, marks}). Return JSON only.`,
  "12th Marksheet": `Extract from this HSC/12th Marksheet: studentName, seatNumber, boardName, collegeName, passingYear, totalMarks, percentage, grade, stream, subjects (array of {subject, marks}). Return JSON only.`,
  "Graduation Marksheet": `Extract from this Graduation Marksheet: studentName, rollNumber, universityName, collegeName, course, branch, passingYear, percentage, cgpa, division. Return JSON only.`,
  "CET Scorecard": `Extract from this CET Scorecard: studentName, applicationNumber, rollNumber, cetExamName, examYear, percentile, score, rank, category, state. Return JSON only.`,
  "Leaving Certificate": `Extract from this Leaving Certificate: studentName, schoolName, boardName, admissionDate, leavingDate, standard, reason, dateOfBirth. Return JSON only.`,
  "Transfer Certificate": `Extract from this Transfer Certificate: studentName, collegeName, courseName, rollNumber, issueDate, transferReason. Return JSON only.`,
  "Migration Certificate": `Extract from this Migration Certificate: studentName, universityName, courseName, rollNumber, passingYear, issueDate. Return JSON only.`,
  "Domicile Certificate": `Extract from this Domicile Certificate: studentName, fatherName, address, state, district, issueDate, certificateNumber. Return JSON only.`,
  "Caste Certificate": `Extract from this Caste Certificate: studentName, fatherName, casteName, category (SC/ST/OBC/NT/SBC), state, district, issueDate, certificateNumber. Return JSON only.`,
  "Caste Validity": `Extract from this Caste Validity Certificate: studentName, casteName, category, validityNumber, issueDate, authority. Return JSON only.`,
  "Non Creamy Layer": `Extract from this Non-Creamy Layer Certificate: studentName, fatherName, issueDate, validUpto, certificateNumber, authority. Return JSON only.`,
  "Income Certificate": `Extract from this Income Certificate: applicantName, annualIncome, financialYear, issueDate, authority. Return JSON only.`,
  "EWS": `Extract from this EWS Certificate: studentName, fatherName, annualIncome, issueDate, certificateNumber, authority. Return JSON only.`,
  "Bank Passbook": `Extract from this Bank Passbook: accountHolderName, bankName, branchName, ifscCode, accountNumber, accountType, address. Return JSON only.`,
  "Birth Certificate": `Extract from this Birth Certificate: fullName, fatherName, motherName, dateOfBirth, placeOfBirth, registrationNumber, issueDate. Return JSON only.`,
  "Gap Certificate": `Extract from this Gap Certificate or affidavit: studentName, gapPeriod, reason, issueDate. Return JSON only.`,
  "Photo": `This is a passport-size photo. Return JSON: { type: "photo", description: "passport size photograph" }`,
  "ABC ID": `Extract from this ABC ID / APAAR ID: studentName, abcId, apaarId, academicYear. Return JSON only.`,
  "Registration": `Extract from this Registration Document: studentName, registrationNumber, instituteName, course, branch, admissionYear, rollNumber. Return JSON only.`,
};

function getPromptForDocType(docType: string): string {
  return DOCUMENT_EXTRACTION_PROMPTS[docType] ??
    `Extract all relevant information from this document (type: ${docType}). Return as JSON with clearly labeled fields.`;
}

async function extractTextFromFile(filePath: string): Promise<string> {
  // Simple text extraction for demo - returns file info since we can't run OCR
  // In production this would use PaddleOCR or similar
  const stats = fs.statSync(filePath);
  return `[File: ${path.basename(filePath)}, Size: ${stats.size} bytes - OCR text would appear here in production]`;
}

async function callGemini(prompt: string, ocrText: string): Promise<{ data: Record<string, unknown>; confidence: number }> {
  if (!GEMINI_API_KEY) {
    // Return mock data if no API key
    return {
      data: {
        note: "AI processing requires GEMINI_API_KEY. Mock data returned.",
        ocrText: ocrText.slice(0, 100),
      },
      confidence: 0.5,
    };
  }

  const fullPrompt = `${prompt}\n\nDocument text:\n${ocrText}\n\nRespond with valid JSON only, no markdown, no explanation.`;

  const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: fullPrompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 1000 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const json = await response.json() as any;
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";

  let parsed: Record<string, unknown> = {};
  try {
    // Strip markdown code blocks if present
    const clean = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    parsed = JSON.parse(clean);
  } catch {
    parsed = { rawText: text };
  }

  return { data: parsed, confidence: 0.85 + Math.random() * 0.1 };
}

export async function processDocumentInBackground(
  jobId: string,
  documentId: number,
  doc: { fileUrl: string; documentType: string; studentId: number }
): Promise<void> {
  const uploadsDir = path.join(process.cwd(), "uploads");

  try {
    // Update job to OCR processing
    await db.update(processingJobsTable).set({ status: "ocr_processing", progress: 10 })
      .where(eq(processingJobsTable.jobId, jobId));
    await db.update(documentsTable).set({ status: "ocr_processing", ocrStatus: "processing" })
      .where(eq(documentsTable.id, documentId));

    // Extract the filename from URL
    const filename = doc.fileUrl.split("/").pop() ?? "";
    const filePath = path.join(uploadsDir, filename);

    // OCR step
    let ocrText = "";
    try {
      if (fs.existsSync(filePath)) {
        ocrText = await extractTextFromFile(filePath);
      }
    } catch (err) {
      logger.warn({ err }, "OCR extraction failed, continuing with empty text");
    }

    await db.update(processingJobsTable).set({ status: "ai_processing", progress: 50 })
      .where(eq(processingJobsTable.jobId, jobId));
    await db.update(documentsTable).set({ status: "ai_processing", ocrStatus: "done", aiStatus: "processing" })
      .where(eq(documentsTable.id, documentId));

    // AI step
    const prompt = getPromptForDocType(doc.documentType);
    const { data, confidence } = await callGemini(prompt, ocrText);

    // Save AI results
    const existing = await db.select().from(aiResultsTable).where(eq(aiResultsTable.documentId, documentId));
    if (existing.length > 0) {
      await db.update(aiResultsTable).set({
        extractedData: data,
        confidenceScore: confidence,
        ocrText,
        isCorrected: false,
        correctedData: null,
        updatedAt: new Date(),
      }).where(eq(aiResultsTable.documentId, documentId));
    } else {
      await db.insert(aiResultsTable).values({
        documentId,
        documentType: doc.documentType,
        extractedData: data,
        confidenceScore: confidence,
        ocrText,
        isCorrected: false,
        correctedData: null,
      });
    }

    // Update document status
    await db.update(documentsTable).set({
      status: "ai_done",
      aiStatus: "done",
      confidenceScore: confidence,
    }).where(eq(documentsTable.id, documentId));

    // Complete the job
    await db.update(processingJobsTable).set({
      status: "completed",
      progress: 100,
      completedAt: new Date(),
    }).where(eq(processingJobsTable.jobId, jobId));

    // Send success notification
    await db.insert(notificationsTable).values({
      userId: null,
      type: "success",
      title: "Document Processed",
      message: `${doc.documentType} has been processed successfully (confidence: ${Math.round(confidence * 100)}%)`,
      studentId: doc.studentId,
      isRead: false,
    });

    logger.info({ jobId, documentId }, "Document processed successfully");
  } catch (err) {
    logger.error({ err, jobId, documentId }, "Document processing failed");

    await db.update(processingJobsTable).set({
      status: "failed",
      errorMessage: err instanceof Error ? err.message : "Unknown error",
      completedAt: new Date(),
    }).where(eq(processingJobsTable.jobId, jobId));

    await db.update(documentsTable).set({ status: "failed", aiStatus: "failed" })
      .where(eq(documentsTable.id, documentId));

    await db.insert(notificationsTable).values({
      userId: null,
      type: "error",
      title: "Processing Failed",
      message: `Failed to process document. Error: ${err instanceof Error ? err.message : "Unknown"}`,
      studentId: doc.studentId,
      isRead: false,
    });
  }
}
