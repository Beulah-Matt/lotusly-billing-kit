import type { Money } from "../primitives/money.js";

export type Id = string;

export interface Account {
  id: Id;
  email: string;
  planId: string;
  /** Entitlement snapshot, written in the same commit as any change that affects it. */
  entitlements: {
    flags: readonly string[];
    limits: Readonly<Record<string, number>>;
  };
  createdAt: Date;
}

export interface PaymentMethod {
  id: Id;
  accountId: Id;
  type: string;
  /** Encrypted by the Crypto port; decrypted just before a provider call. */
  token: string;
  boundEmail?: string;
  last4?: string;
  createdAt: Date;
}

/** Status is never stored: it is derived from dates and invoices (ADR 0002). */
export interface Subscription {
  id: Id;
  accountId: Id;
  planId: string;
  periodStart: Date;
  periodEnd: Date;
  trialEnd?: Date;
  cancelAtPeriodEnd: boolean;
  scheduledPlanId?: string;
}

export type SubscriptionStatus =
  "trialing" | "active" | "past_due" | "canceled";

export type InvoiceStatus =
  "draft" | "open" | "paid" | "void" | "uncollectible";

export interface InvoiceLine {
  description: string;
  amount: Money;
  /** Defaults to zero; tax calculation arrives later without changing this shape. */
  tax: Money;
}

export interface Invoice {
  id: Id;
  accountId: Id;
  subscriptionId?: Id;
  status: InvoiceStatus;
  series: string;
  /** Allocated at issue time, in the same commit. */
  number?: number;
  lines: readonly InvoiceLine[];
  dueAt?: Date;
  issuedAt?: Date;
}

export type FailureReason =
  | "insufficient_funds"
  | "method_expired"
  | "customer_declined"
  | "provider_error"
  | "unknown";

export interface PaymentAttempt {
  id: Id;
  /** The caller-supplied reference sent to and echoed by the provider. */
  reference: string;
  invoiceId: Id;
  accountId: Id;
  status: "pending" | "succeeded" | "failed";
  failureReason?: FailureReason;
  createdAt: Date;
}

export interface Payment {
  id: Id;
  accountId: Id;
  invoiceId: Id;
  provider: string;
  providerPaymentId: string;
  money: Money;
  fee?: Money;
  paidAt: Date;
}

export interface Refund {
  id: Id;
  paymentId: Id;
  money: Money;
  status: "pending" | "succeeded" | "failed";
}

export interface Dispute {
  id: Id;
  paymentId: Id;
  status: "open" | "won" | "lost";
  openedAt: Date;
}

export interface CreditNote {
  id: Id;
  invoiceId: Id;
  money: Money;
  status: "draft" | "issued";
  number?: number;
}

export interface EntitlementGrant {
  id: Id;
  accountId: Id;
  flag: string;
  expiresAt?: Date;
}

export interface LedgerEntry {
  /** Monotonic sequence assigned by the store. */
  sequence?: number;
  account: string;
  /** Positive debits, negative credits; entries of one change set sum to zero per currency. */
  amount: Money;
  ref: Id;
  at: Date;
}

export interface AuditEntry {
  id: Id;
  accountId: Id;
  action: string;
  actor: string;
  at: Date;
}

interface QueueItem {
  id: Id;
  runAt: Date;
}

export interface Job extends QueueItem {
  type: string;
  payload: unknown;
}

export interface InboxEvent extends QueueItem {
  provider: string;
  dedupeKey: string;
  payload: unknown;
}

export interface OutboxEvent extends QueueItem {
  type: string;
  payload: unknown;
}
