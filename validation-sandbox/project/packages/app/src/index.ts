import { calculateFee, type Loan } from "@demo/domain";

export type OverdueLoan = { title: string; feeInCents: number };

export function listOverdue(
  loans: Loan[],
  today: Temporal.PlainDate,
): OverdueLoan[] {
  return loans
    .map((loan) => ({
      title: loan.title,
      feeInCents: calculateFee(loan, today),
    }))
    .filter((loan) => loan.feeInCents > 0);
}
