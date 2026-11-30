import { afterAll, expect, test } from "vitest";
import { db } from "../src/lib/db";
import { mutate } from "../src/lib/service";
import { balances, parseAmount, splitExpense } from "../src/lib/expenses";

const created: string[] = [];
afterAll(async () => {
  for (const groupId of created) {
    await db.share.deleteMany({ where: { expense: { groupId } } });
    await db.expense.deleteMany({ where: { groupId } });
    await db.member.deleteMany({ where: { groupId } });
    await db.group.delete({ where: { id: groupId } });
  }
  await db.$disconnect();
});

test("money validation rejects invalid values and preserves cents", () => {
  for (const value of ["", "0", "-5", "1.001", "NaN", "1e3", "Infinity", 60]) {
    expect(() => parseAmount(value)).toThrow();
  }
  expect(parseAmount("10.01")).toBe(1001);
});
test("a $10 split distributes its remainder deterministically", () => {
  expect(splitExpense(1000, ["c", "a", "b"])).toEqual([
    { memberId: "a", amountCents: 334 }, { memberId: "b", amountCents: 333 }, { memberId: "c", amountCents: 333 },
  ]);
  expect(() => splitExpense(10, [])).toThrow();
  expect(() => splitExpense(10, ["a", "a"])).toThrow();
});
test("SQLite journey persists groups, three members, expenses, and zero-sum balances", async () => {
  const group = await mutate({ action: "group", name: "Integration test" });
  created.push(group.id);
  const members = [];
  for (const name of ["Alice", "Bob", "Charlie"]) {
    members.push(await mutate({ action: "member", groupId: group.id, name }));
  }
  const input = { action: "expense", groupId: group.id, description: "Dinner", amount: "60", payerId: members[0].id, participants: members.map(member => member.id) };
  await mutate(input);
  let saved = await db.group.findUniqueOrThrow({ where: { id: group.id }, include: { members: true, expenses: { include: { shares: true } } } });
  const first = balances(saved.members, saved.expenses);
  expect(first.find(member => member.name === "Alice")?.balanceCents).toBe(4000);
  expect(first.find(member => member.name === "Bob")?.balanceCents).toBe(-2000);
  expect(first.find(member => member.name === "Charlie")?.balanceCents).toBe(-2000);
  await mutate({ ...input, description: "Coffee", amount: "10", payerId: members[1].id });
  await db.$disconnect();
  saved = await db.group.findUniqueOrThrow({ where: { id: group.id }, include: { members: true, expenses: { include: { shares: true } } } });
  expect(saved.members).toHaveLength(3);
  expect(saved.expenses).toHaveLength(2);
  expect(saved.expenses[1].shares.reduce((sum, share) => sum + share.amountCents, 0)).toBe(1000);
  const expected = new Map(members.map(member => [member.id, 0]));
  for (const expense of saved.expenses) {
    expected.set(expense.payerId, expected.get(expense.payerId)! + expense.amountCents);
    for (const share of expense.shares) expected.set(share.memberId, expected.get(share.memberId)! - share.amountCents);
  }
  const result = balances(saved.members, saved.expenses);
  expect(result.map(member => member.balanceCents)).toEqual(saved.members.map(member => expected.get(member.id)));
  expect(result.reduce((sum, member) => sum + member.balanceCents, 0)).toBe(0);
  for (const patch of [{ amount: "0" }, { amount: "-5" }, { amount: "1.001" }, { payerId: "missing" }, { participants: ["missing"] }, { participants: [] }, { participants: [members[0].id, members[0].id] }]) {
    await expect(mutate({ ...input, ...patch })).rejects.toThrow();
  }
  const other = await mutate({ action: "group", name: "Other test group" });
  created.push(other.id);
  const outsider = await mutate({ action: "member", groupId: other.id, name: "Outside" });
  await expect(mutate({ ...input, payerId: outsider.id })).rejects.toThrow();
  await expect(mutate({ ...input, participants: [outsider.id] })).rejects.toThrow();
  expect(await db.expense.count({ where: { groupId: group.id } })).toBe(2);
});
