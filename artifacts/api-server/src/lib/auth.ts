import { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

// Augment Express Request with custom properties
declare global {
  namespace Express {
    interface Request {
      userId?: number;
      userRole?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const sess = req.session as unknown as Record<string, unknown>;
  const userId = sess?.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  req.userId = userId;
  req.userRole = sess?.userRole as string | undefined;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const sess = req.session as unknown as Record<string, unknown>;
  const userId = sess?.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  if ((sess as unknown as Record<string, unknown>)?.userRole !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  req.userId = userId;
  req.userRole = sess?.userRole as string | undefined;
  next();
}

export async function logActivity(
  userId: number | undefined,
  action: string,
  options?: {
    studentId?: number;
    documentId?: number;
    description?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const { activityLogsTable } = await import("@workspace/db");
  await db.insert(activityLogsTable).values({
    userId: userId ?? null,
    studentId: options?.studentId ?? null,
    documentId: options?.documentId ?? null,
    action,
    description: options?.description ?? null,
    metadata: (options?.metadata ?? null) as Record<string, unknown> | null,
  });
}
