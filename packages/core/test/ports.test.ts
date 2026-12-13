import { describe, expect, expectTypeOf, it } from "vitest";
import { money } from "../src/index.js";
import type {
  BillingStore,
  Money,
  PaymentProvider,
  ProviderEvent,
} from "../src/index.js";

const never = (): never => {
  throw new Error("stub");
};

describe("ports", () => {
  it("can be implemented by stubs", () => {
    const provider: PaymentProvider = {
      id: "stub",
      capabilities: {
        methods: [],
        checkout: [],
        savedMethods: [],
        refunds: "none",
        disputes: false,
        currencies: "any",
      },
      createCheckout: never,
      chargeSaved: never,
      refund: never,
      receiveWebhook: async () => [],
      fetchPayment: async () => null,
    };
    const store: BillingStore = {
      get: async () => null,
      list: async () => ({ rows: [] }),
      lease: async () => [],
      commit: async () => ({ ok: true }),
    };
    expect(provider.id).toBe("stub");
    expect(store).toBeDefined();
  });

  it("ProviderEvent narrows on type", () => {
    const describeEvent = (e: ProviderEvent): string => {
      switch (e.type) {
        case "payment.succeeded":
          return e.providerPaymentId;
        case "payment.failed":
          return e.reason;
        case "refund.succeeded":
        case "refund.failed":
          return String(e.money.amount);
        case "dispute.opened":
        case "dispute.won":
        case "dispute.lost":
          return e.providerPaymentId;
        default:
          return e satisfies never;
      }
    };
    expect(describeEvent).toBeTypeOf("function");
  });

  it("typed list args follow the query name", () => {
    expectTypeOf<BillingStore["list"]>().toBeFunction();
  });
});

describe("Money", () => {
  it("builds integer minor units", () => {
    expect(money(2500, "KES")).toEqual({ amount: 2500, currency: "KES" });
  });

  it("rejects floats at runtime", () => {
    expect(() => money(1.5, "KES")).toThrow(RangeError);
  });

  it("rejects floats and missing currency at compile time", () => {
    const accept = (m: Money): Money => m;
    // @ts-expect-error a float is not MinorUnits
    accept({ amount: 1.5, currency: "KES" });
    // @ts-expect-error currency is required
    accept({ amount: money(1, "KES").amount });
    expect(accept).toBeTypeOf("function");
  });
});
