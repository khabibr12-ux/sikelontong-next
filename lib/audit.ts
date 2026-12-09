import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";

let ready = false;
export async function ensureAuditSchema() {
  if (ready) return;
  const idDefinition = process.env.DATABASE_URL?.startsWith("file:") ? "INTEGER PRIMARY KEY AUTOINCREMENT" : "SERIAL PRIMARY KEY";
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS audit_logs (
    id ${idDefinition},
    created_at TEXT NOT NULL,
    actor_id INTEGER,
    username TEXT NOT NULL,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id INTEGER,
    details TEXT NOT NULL
  )`);
  await prisma.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at)");
  await prisma.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity)");
  ready = true;
}

export async function writeAudit(actor: SessionUser, action: string, entity: string, entityId: number | null, details: string) {
  await ensureAuditSchema();
  await prisma.auditLog.create({ data: { createdAt: new Date().toISOString(), actorId: actor.id, username: actor.username, action, entity, entityId, details } });
}
