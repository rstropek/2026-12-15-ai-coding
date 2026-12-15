import { readFileSync } from "node:fs";
import { listOverdue } from "@demo/app";

type LoanRecord = { title: string; dueDate: string };

const file = new URL("../loans.json", import.meta.url);
const records: LoanRecord[] = JSON.parse(readFileSync(file, "utf8"));

const loans = records.map((record) => ({
  title: record.title,
  dueDate: Temporal.PlainDate.from(record.dueDate),
}));

for (const loan of listOverdue(loans, Temporal.Now.plainDateISO())) {
  console.log(`${loan.title}: ${(loan.feeInCents / 100).toFixed(2)} EUR`);
}
