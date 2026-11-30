import { db } from "./db";
import { parseAmount, splitExpense } from "./expenses";

export class InputError extends Error {}

function label(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 100) {
    throw new InputError(field + " must contain 1–100 characters.");
  }
  return value.trim();
}

export async function mutate(input: Record<string, unknown>) {
  if (input.action === "group") {
    return db.group.create({ data: { name: label(input.name, "Group name") } });
  }
  const groupId = label(input.groupId, "Group ID");
  const group = await db.group.findUnique({ where: { id: groupId }, include: { members: true } });
  if (!group) throw new InputError("Choose an existing group.");
  if (input.action === "member") {
    const name = label(input.name, "Member name");
    if (group.members.some(member => member.name.toLowerCase() === name.toLowerCase())) {
      throw new InputError("A member with that name already belongs to this group.");
    }
    return db.member.create({ data: { groupId, name } });
  }
  if (input.action !== "expense") throw new InputError("Unknown action.");
  const description = label(input.description, "Description");
  const payerId = label(input.payerId, "Payer");
  if (!Array.isArray(input.participants) || !input.participants.every(id => typeof id === "string")) {
    throw new InputError("Choose valid participants.");
  }
  const participants = input.participants as string[];
  const allowed = new Set(group.members.map(member => member.id));
  if (!allowed.has(payerId) || participants.some(id => !allowed.has(id))) {
    throw new InputError("The payer and every participant must belong to this group.");
  }
  let amountCents: number;
  let shares: ReturnType<typeof splitExpense>;
  try {
    amountCents = parseAmount(input.amount);
    shares = splitExpense(amountCents, participants);
  } catch (error) {
    throw new InputError((error as Error).message);
  }
  return db.expense.create({
    data: { groupId, payerId, description, amountCents, shares: { create: shares } },
  });
}
