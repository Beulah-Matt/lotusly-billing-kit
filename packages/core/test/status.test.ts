import { describe, expect, it } from "vitest";
import { applyAttempts, deriveStatus } from "../src/index.js";
import type { Invoice, PaymentAttempt, Subscription } from "../src/index.js";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const sub: Subscription = {
  id: "s1",
  accountId: "a",
  planId: "grower",
  periodStart: d("2026-06-01"),
  periodEnd: d("2026-07-01"),
  cancelAtPeriodEnd: false,
};
const inv = (id: string, status: Invoice["status"], dueAt?: Date): Invoice => ({
  id,
  accountId: "a",
  subscriptionId: "s1",
  status,
  series: "INV",
  lines: [],
  ...(dueAt && { dueAt }),
});
const attempt = (
  id: string,
  invoiceId: string,
  status: PaymentAttempt["status"],
): PaymentAttempt => ({
  id,
  reference: id,
  invoiceId,
  accountId: "a",
  status,
  createdAt: d("2026-06-02"),
});

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) =>
    permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
  );
}

describe("deriveStatus", () => {
  it("is active inside an open period with a paid invoice", () => {
    expect(
      deriveStatus(sub, [inv("i1", "paid", d("2026-06-01"))], d("2026-06-15")),
    ).toBe("active");
  });
  it("is trialing before trialEnd", () => {
    expect(
      deriveStatus({ ...sub, trialEnd: d("2026-06-10") }, [], d("2026-06-05")),
    ).toBe("trialing");
  });
  it("is past_due for an open invoice past its due date", () => {
    const invoices = [inv("i1", "open", d("2026-06-05"))];
    expect(deriveStatus(sub, invoices, d("2026-06-04"))).toBe("active");
    expect(deriveStatus(sub, invoices, d("2026-06-06"))).toBe("past_due");
  });
  it("is canceled once the period ends with the cancel flag", () => {
    const s = { ...sub, cancelAtPeriodEnd: true };
    expect(deriveStatus(s, [], d("2026-06-30"))).toBe("active");
    expect(deriveStatus(s, [], d("2026-07-01"))).toBe("canceled");
  });
});

describe("order and duplicate independence", () => {
  const invoices = [
    inv("i1", "open", d("2026-06-05")),
    inv("i2", "open", d("2026-06-05")),
  ];
  const facts = [
    attempt("p1", "i1", "failed"),
    attempt("p2", "i1", "succeeded"),
    attempt("p3", "i2", "failed"),
    attempt("p1", "i1", "failed"), // duplicate delivery
  ];
  it("gives one result for every permutation", () => {
    const results = new Set(
      permutations(facts).map((p) =>
        deriveStatus(sub, applyAttempts(invoices, p), d("2026-06-10")),
      ),
    );
    expect([...results]).toEqual(["past_due"]); // i2 never paid
  });
  it("a late failure does not undo a payment", () => {
    const paidFirst = applyAttempts(invoices.slice(0, 1), [
      attempt("p2", "i1", "succeeded"),
      attempt("p1", "i1", "failed"),
    ]);
    expect(deriveStatus(sub, paidFirst, d("2026-06-10"))).toBe("active");
  });
});
