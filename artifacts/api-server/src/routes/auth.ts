import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireAdmin, logActivity } from "../lib/auth";

const router: IRouter = Router();

// POST /auth/login
router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));
  if (!user || !user.isActive) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  await db.update(usersTable).set({ lastLoginAt: new Date() }).where(eq(usersTable.id, user.id));

  (req.session as any).userId = user.id;
  (req.session as any).userRole = user.role;

  await logActivity(user.id, "LOGIN", { description: `${user.name} logged in` });

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    },
  });
});

// POST /auth/logout
router.post("/auth/logout", requireAuth, async (req, res): Promise<void> => {
  await logActivity(req.userId, "LOGOUT", { description: "User logged out" });
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

// GET /auth/me
router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    departmentId: user.departmentId,
    isActive: user.isActive,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  });
});

// GET /auth/users (admin)
router.get("/auth/users", requireAdmin, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(usersTable.name);
  res.json(users.map(u => ({
    id: u.id, email: u.email, name: u.name, role: u.role,
    departmentId: u.departmentId, isActive: u.isActive,
    createdAt: u.createdAt, lastLoginAt: u.lastLoginAt,
  })));
});

// POST /auth/users (admin)
router.post("/auth/users", requireAdmin, async (req, res): Promise<void> => {
  const { email, name, role, password, departmentId } = req.body;
  if (!email || !name || !role || !password) {
    res.status(400).json({ error: "Email, name, role, password are required" });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase().trim(),
    passwordHash,
    name,
    role,
    departmentId: departmentId ?? null,
  }).returning();
  await logActivity(req.userId, "CREATE_USER", { description: `Created user ${name}` });
  res.status(201).json({
    id: user.id, email: user.email, name: user.name, role: user.role,
    departmentId: user.departmentId, isActive: user.isActive,
    createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
  });
});

// GET /auth/users/:id
router.get("/auth/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id, email: user.email, name: user.name, role: user.role,
    departmentId: user.departmentId, isActive: user.isActive,
    createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
  });
});

// PATCH /auth/users/:id
router.patch("/auth/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const { name, role, departmentId, isActive } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (role !== undefined) updates.role = role;
  if (departmentId !== undefined) updates.departmentId = departmentId;
  if (isActive !== undefined) updates.isActive = isActive;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id, email: user.email, name: user.name, role: user.role,
    departmentId: user.departmentId, isActive: user.isActive,
    createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
  });
});

// DELETE /auth/users/:id
router.delete("/auth/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

export default router;
