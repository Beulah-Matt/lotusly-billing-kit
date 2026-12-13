import type {
  Invoice,
  PaymentAttempt,
  Subscription,
} from "./entities/index.js";

export type SubscriptionStatus =
  "trialing" | "active" | "past_due" | "canceled";

/**
 * Folds payment-attempt facts into invoices. An invoice is paid if any attempt
 * for it succeeded; the result is independent of order and duplicates.
 */
export function applyAttempts(
  invoices: readonly Invoice[],
  attempts: readonly PaymentAttempt[],
): Invoice[] {
  const paid = new Set(
    attempts.filter((a) => a.status === "succeeded").map((a) => a.invoiceId),
  );
  return invoices.map((i) =>
    i.status === "open" && paid.has(i.id) ? { ...i, status: "paid" } : i,
  );
}

/** ADR 0002: status = f(subscription, invoices, now). Pure and total. */
export function deriveStatus(
  subscription: Subscription,
  invoices: readonly Invoice[],
  now: Date,
): SubscriptionStatus {
  if (subscription.cancelAtPeriodEnd && now >= subscription.periodEnd) {
    return "canceled";
  }
  if (subscription.trialEnd !== undefined && now < subscription.trialEnd) {
    return "trialing";
  }
  const overdue = invoices.some(
    (i) =>
      i.subscriptionId === subscription.id &&
      i.status === "open" &&
      i.dueAt !== undefined &&
      i.dueAt <= now,
  );
  return overdue ? "past_due" : "active";
}
