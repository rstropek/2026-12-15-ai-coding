import type { Loan } from "./loan.ts";

const CENTS_PER_DAY = 50;
const MAX_CENTS = 1000;

export function calculateFee(loan: Loan, today: Temporal.PlainDate): number {
  const daysLate = loan.dueDate.until(today).days;
  return Math.min(Math.max(daysLate, 0) * CENTS_PER_DAY, MAX_CENTS);
}
