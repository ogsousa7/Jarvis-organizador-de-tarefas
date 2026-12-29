import { db } from "@/lib/db";

export async function resetTestDatabase(): Promise<void> {
  const dbUrl = process.env.DATABASE_URL ?? "";
  if (!dbUrl.includes("test.db")) {
    throw new Error(
      `Abortando limpeza de banco: DATABASE_URL atual ("${dbUrl}") não aponta para o banco de testes (test.db).`,
    );
  }

  await db.$transaction([
    db.cardAiInsight.deleteMany(),
    db.focusSession.deleteMany(),
    db.task.deleteMany(),
    db.card.deleteMany(),
    db.tag.deleteMany(),
    db.goal.deleteMany(),
    db.category.deleteMany(),
  ]);
}
