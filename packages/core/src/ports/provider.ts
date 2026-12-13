import type { FailureReason } from "../entities/index.js";
import type { ProviderEvent } from "../events/index.js";
import type { Money } from "../primitives/money.js";

export interface ProviderCapabilities {
  methods: readonly string[];
  checkout: readonly ("redirect" | "embedded" | "push")[];
  /** Method types that can be charged with no customer present. */
  savedMethods: readonly string[];
  refunds: "none" | "full" | "partial";
  disputes: boolean;
  currencies: readonly string[] | "any";
}

export interface CheckoutInput {
  reference: string;
  money: Money;
  email: string;
  returnUrl: string;
}

export type CheckoutResult =
  | { kind: "redirect"; url: string }
  | { kind: "embedded"; clientToken: string }
  | { kind: "push" };

export interface SavedChargeInput {
  reference: string;
  money: Money;
  method: { token: string; boundEmail?: string };
}

export interface ProviderPayment {
  providerPaymentId: string;
  reference: string;
  money: Money;
  paidAt: Date;
}

export type ChargeOutcome =
  | { status: "succeeded"; payment: ProviderPayment }
  | { status: "failed"; reason: FailureReason }
  | { status: "pending" };

export interface RefundInput {
  reference: string;
  providerPaymentId: string;
  money: Money;
}

export interface RawWebhook {
  body: Uint8Array;
  /** Structurally compatible with the web `Headers`; the core assumes no DOM lib. */
  headers: { get(name: string): string | null };
}

export interface PaymentProvider {
  readonly id: string;
  readonly capabilities: ProviderCapabilities;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  chargeSaved(input: SavedChargeInput): Promise<ChargeOutcome>;
  refund(
    input: RefundInput,
  ): Promise<{ status: "succeeded" | "failed" | "pending" }>;
  /** Verifies the signature and parses in one step, so no unverified event can be read. */
  receiveWebhook(raw: RawWebhook): Promise<ProviderEvent[]>;
  /** Null when the provider has never heard of the reference. */
  fetchPayment(reference: string): Promise<ProviderPayment | null>;
}
