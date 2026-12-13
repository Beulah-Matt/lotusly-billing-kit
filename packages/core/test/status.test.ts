import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { GRACE_MS, applyAttempts, deriveStatus } from "../src/index.js";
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
  it("is past_due for one day after the due date, then canceled", () => {
    const invoices = [inv("i1", "open", d("2026-06-05"))];
    const at = (ms: number) => new Date(d("2026-06-05").getTime() + ms);
    expect(deriveStatus(sub, invoices, at(-1))).toBe("active");
    expect(deriveStatus(sub, invoices, at(0))).toBe("past_due");
    expect(deriveStatus(sub, invoices, at(GRACE_MS - 1))).toBe("past_due");
    expect(deriveStatus(sub, invoices, at(GRACE_MS))).toBe("canceled");
  });
  it("is canceled once the period ends with the cancel flag", () => {
    const s = { ...sub, cancelAtPeriodEnd: true };
    expect(deriveStatus(s, [], d("2026-06-30"))).toBe("active");
    expect(deriveStatus(s, [], d("2026-07-01"))).toBe("canceled");
  });
});

describe("order and duplicate independence (property)", () => {
  const invoices = [
    inv("i1", "open", d("2026-06-05")),
    inv("i2", "open", d("2026-06-05")),
  ];
  const fact = fc.record({
    id: fc.constantFrom("p1", "p2", "p3"),
    invoiceId: fc.constantFrom("i1", "i2"),
    status: fc.constantFrom("succeeded", "failed", "pending"),
  });
  const times = fc.integer({ min: 0, max: 3 * GRACE_MS });

  it("gives one status for any ordering with duplicates", () => {
    fc.assert(
      fc.property(
        fc.array(fact, { maxLength: 8 }),
        fc.nat(8),
        times,
        (raw, dupes, offset) => {
          const facts = raw.map((f) => attempt(f.id, f.invoiceId, f.status));
          const withDupes = [...facts, ...facts.slice(0, dupes)];
          const shuffled = [...withDupes].reverse();
          const now = new Date(d("2026-06-05").getTime() + offset);
          const a = deriveStatus(sub, applyAttempts(invoices, facts), now);
          const b = deriveStatus(sub, applyAttempts(invoices, shuffled), now);
          expect(b).toBe(a);
        },
      ),
    );
  });

  it("a failure never undoes a success, in any order", () => {
    fc.assert(
      fc.property(
        fc.array(fc.boolean(), { minLength: 1, maxLength: 8 }),
        (oks) => {
          const facts = [
            attempt("ok", "i1", "succeeded"),
            ...oks.map((ok, n) =>
              attempt(`x${n}`, "i1", ok ? "succeeded" : "failed"),
            ),
          ];
          const [first] = applyAttempts(invoices.slice(0, 1), facts);
          expect(first?.status).toBe("paid");
        },
      ),
    );
  });
});
