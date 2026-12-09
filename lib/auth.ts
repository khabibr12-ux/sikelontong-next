import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export type Role = "admin" | "kasir";
export type SessionUser = { id: number; username: string; displayName: string; role: Role };
const COOKIE_NAME = "sikelontong_session";
const secret = () => process.env.SIKELONTONG_AUTH_SECRET || "change-this-local-secret";

export async function ensureAuthSchema() {
  const idDefinition = process.env.DATABASE_URL?.startsWith("file:") ? "INTEGER PRIMARY KEY AUTOINCREMENT" : "SERIAL PRIMARY KEY";
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS users (
    id ${idDefinition},
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'kasir',
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);
  const count = await prisma.user.count();
  if (count === 0) {
    const password = process.env.SIKELONTONG_ADMIN_PASSWORD || "admin123";
    await prisma.user.create({ data: { username: "admin", passwordHash: await bcrypt.hash(password, 12), role: "admin", displayName: "Administrator", createdAt: new Date().toISOString() } });
  }
}

function encode(value: SessionUser) {
  const body = Buffer.from(JSON.stringify(value)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}
function decode(value: string): SessionUser | null {
  const [body, signature] = value.split(".");
  if (!body || !signature) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const user = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionUser;
    return user && (user.role === "admin" || user.role === "kasir") ? user : null;
  } catch { return null; }
}

export async function getSession(): Promise<SessionUser | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  return value ? decode(value) : null;
}

export async function signIn(username: string, password: string) {
  await ensureAuthSchema();
  const user = await prisma.user.findUnique({ where: { username: username.trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return false;
  (await cookies()).set(COOKIE_NAME, encode({ id: user.id, username: user.username, displayName: user.displayName, role: user.role as Role }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 12, path: "/" });
  return true;
}

export async function signOut() { (await cookies()).delete(COOKIE_NAME); }
export async function requireUser() { const user = await getSession(); if (!user) redirect("/login?error=Sesi%20login%20tidak%20valid"); return user; }
export async function requireRole(...roles: Role[]) { const user = await requireUser(); if (!roles.includes(user.role)) throw new Error("FORBIDDEN"); return user; }
