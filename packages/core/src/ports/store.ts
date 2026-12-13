import type * as E from "../entities/index.js";

/** Records readable by key. */
export interface EntityMap {
  account: E.Account;
  paymentMethod: E.PaymentMethod;
  subscription: E.Subscription;
  invoice: E.Invoice;
  attempt: E.PaymentAttempt;
  payment: E.Payment;
  refund: E.Refund;
  dispute: E.Dispute;
  creditNote: E.CreditNote;
  grant: E.EntitlementGrant;
}
export type Kind = keyof EntityMap;

/** Append-only records: no update path. */
export interface AppendMap {
  ledger: E.LedgerEntry;
  audit: E.AuditEntry;
  outbox: E.OutboxEvent;
  job: E.Job;
}

export interface QueueMap {
  jobs: E.Job;
  inbox: E.InboxEvent;
  outbox: E.OutboxEvent;
}
export type QueueName = keyof QueueMap;

/** The closed set of named queries every store must implement. Adding one is a core change. */
export interface QueryMap {
  invoicesByAccount: { args: { accountId: string }; row: E.Invoice };
  openInvoicesDueBefore: { args: { before: Date }; row: E.Invoice };
  subscriptionsRenewingBefore: { args: { before: Date }; row: E.Subscription };
  trialsEndingBefore: { args: { before: Date }; row: E.Subscription };
  paymentsByAccount: { args: { accountId: string }; row: E.Payment };
  paymentsByProviderDate: {
    args: { provider: string; from: Date; to: Date };
    row: E.Payment;
  };
  attemptsPendingSince: { args: { before: Date }; row: E.PaymentAttempt };
  grantsExpiringBefore: { args: { before: Date }; row: E.EntitlementGrant };
  auditByAccount: { args: { accountId: string }; row: E.AuditEntry };
  ledgerByAccount: { args: { accountId: string }; row: E.LedgerEntry };
}
export type QueryName = keyof QueryMap;

export interface Versioned<T> {
  value: T;
  /** Starts at 1 and increases by 1 on every put. */
  version: number;
}

export interface PageRequest {
  limit: number;
  cursor?: string;
}

export interface Page<T> {
  rows: T[];
  nextCursor?: string;
}

export interface Leased<K extends QueueName = QueueName> {
  queue: K;
  item: QueueMap[K];
  attempts: number;
}

export type Put = {
  [K in Kind]: {
    kind: K;
    value: EntityMap[K];
    /** The version the caller read; null creates. */
    expectedVersion: number | null;
  };
}[Kind];

export type Append = {
  [K in keyof AppendMap]: { kind: K; value: AppendMap[K] };
}[keyof AppendMap];

/** One use case, one atomic change set: applied entirely or not at all. */
export interface ChangeSet {
  /** Idempotency key, unique forever. */
  claim?: string;
  put?: readonly Put[];
  append?: readonly Append[];
  /** Gapless number series to advance. */
  allocate?: readonly string[];
  complete?: readonly { queue: QueueName; id: string }[];
}

export type CommitResult =
  | { ok: true; allocated?: Record<string, number> }
  | { ok: false; reason: "duplicate" | "version_conflict" };

export interface BillingStore {
  get<K extends Kind>(
    kind: K,
    id: string,
  ): Promise<Versioned<EntityMap[K]> | null>;
  list<Q extends QueryName>(
    query: Q,
    args: QueryMap[Q]["args"],
    page: PageRequest,
  ): Promise<Page<QueryMap[Q]["row"]>>;
  lease<K extends QueueName>(
    queue: K,
    now: Date,
    limit: number,
    leaseMs: number,
  ): Promise<Leased<K>[]>;
  commit(changes: ChangeSet): Promise<CommitResult>;
}
