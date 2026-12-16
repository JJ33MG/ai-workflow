import { Prisma, PrismaClient } from "@prisma/client";

export const db = new PrismaClient();

export async function getSetting<T>(key: string): Promise<T | null> {
  const row = await db.setting.findUnique({ where: { key } });
  return (row?.value as T) ?? null;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.setting.upsert({
    where: { key },
    create: { key, value: value as object },
    update: { value: value as object },
  });
}

/**
 * Locks one setting row for a read-modify-write (16 Dec): settings rows are used as tables (video.library,
 * video.approved, calendar.entries, clipping.posted...) and the worker, HTTP routes and in-process feeds write them at
 * the same time. Inside a transaction: makes sure the row exists (ON CONFLICT handles a parallel insert), takes it
 * with SELECT ... FOR UPDATE and returns its value (null for a row that was only just created).
 */
export async function lockSetting<T>(tx: Prisma.TransactionClient, key: string): Promise<T | null> {
  await tx.$executeRaw`INSERT INTO "Setting" ("key", "value", "updatedAt") VALUES (${key}, 'null'::jsonb, now()) ON CONFLICT ("key") DO NOTHING`;
  const rows = await tx.$queryRaw<{ value: unknown }[]>`SELECT "value" FROM "Setting" WHERE "key" = ${key} FOR UPDATE`;
  return (rows[0]?.value ?? null) as T | null;
}

/**
 * Read-modify-write of one setting with the row locked, so parallel writers never lose each other's change. `fn` gets
 * the current value (null when there is none) and returns the new one; when it throws nothing changes (a row it would
 * have created is rolled back too). Keep `fn` short and never call updateSetting inside it (one key per transaction).
 */
export async function updateSetting<T>(key: string, fn: (current: T | null) => T | Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    const next = await fn(await lockSetting<T>(tx, key));
    await tx.setting.update({ where: { key }, data: { value: (next ?? Prisma.JsonNull) as Prisma.InputJsonValue } });
    return next;
  }, { maxWait: 30_000, timeout: 30_000 });
}
