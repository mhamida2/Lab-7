import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
try {
  await db.$transaction(async tx => {
    const group = await tx.group.upsert({ where: { id: "demo-maple" }, update: {}, create: { id: "demo-maple", name: "Maple Street roommates" } });
    for (const [id, name] of [["demo-alice", "Alice"], ["demo-bob", "Bob"], ["demo-charlie", "Charlie"]]) {
      await tx.member.upsert({ where: { id }, update: {}, create: { id, name, groupId: group.id } });
    }
    for (const [id, description, amountCents, payerId, portions] of [
      ["demo-dinner", "Friday night dinner", 6000, "demo-alice", [2000, 2000, 2000]],
      ["demo-coffee", "Coffee for the apartment", 1000, "demo-bob", [334, 333, 333]],
    ]) {
      await tx.expense.upsert({
        where: { id }, update: {},
        create: { id, description, amountCents, payerId, groupId: group.id,
          shares: { create: ["demo-alice", "demo-bob", "demo-charlie"].map((memberId, index) => ({ memberId, amountCents: portions[index] })) } },
      });
    }
  });
  console.log("Demo group ready. Existing records preserved.");
} finally { await db.$disconnect(); }
