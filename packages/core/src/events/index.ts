import type { FailureReason, Id } from "../entities/index.js";
import type { Money } from "../primitives/money.js";

interface Base {
  /** The kit's reference, echoed back by the provider. */
  reference: string;
  /** Stable and unique per provider event; makes delivery idempotent. */
  dedupeKey: string;
}

export interface SavedMethodToken {
  type: string;
  token: string;
  boundEmail?: string;
  last4?: string;
}

export interface PaymentSucceeded extends Base {
  type: "payment.succeeded";
  providerPaymentId: string;
  money: Money;
  paidAt: Date;
  fee?: Money;
  savedMethod?: SavedMethodToken;
}

export interface PaymentFailed extends Base {
  type: "payment.failed";
  reason: FailureReason;
}

export interface RefundFinished extends Base {
  type: "refund.succeeded" | "refund.failed";
  money: Money;
}

export interface DisputeChanged extends Base {
  type: "dispute.opened" | "dispute.won" | "dispute.lost";
  providerPaymentId: string;
  disputeId?: Id;
}

export type ProviderEvent =
  PaymentSucceeded | PaymentFailed | RefundFinished | DisputeChanged;
