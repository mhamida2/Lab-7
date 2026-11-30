export function parseAmount(value: unknown): number {
  if (typeof value !== "string" || !/^\d+(\.\d{1,2})?$/.test(value.trim())) {
    throw new Error("Enter a positive amount with at most two decimal places.");
  }
  const [whole, fraction = ""] = value.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000) {
    throw new Error("Amount must be between $0.01 and $1,000,000.");
  }
  return cents;
}

export function splitExpense(cents: number, ids: string[]) {
  const sorted = [...ids].sort();
  if (!sorted.length || new Set(sorted).size !== sorted.length) {
    throw new Error("Select each participant once, with at least one participant.");
  }
  const base = Math.floor(cents / sorted.length);
  const remainder = cents % sorted.length;
  return sorted.map((memberId, index) => ({
    memberId,
    amountCents: base + (index < remainder ? 1 : 0),
  }));
}

export function balances(
  members: { id: string; name: string }[],
  expenses: { payerId: string; amountCents: number; shares: { memberId: string; amountCents: number }[] }[],
) {
  const totals = new Map(members.map(member => [member.id, 0]));
  for (const expense of expenses) {
    totals.set(expense.payerId, (totals.get(expense.payerId) ?? 0) + expense.amountCents);
    for (const share of expense.shares) {
      totals.set(share.memberId, (totals.get(share.memberId) ?? 0) - share.amountCents);
    }
  }
  return members.map(member => ({ ...member, balanceCents: totals.get(member.id) ?? 0 }));
}
