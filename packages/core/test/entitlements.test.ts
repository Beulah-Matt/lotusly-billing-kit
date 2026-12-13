import { describe, expect, it } from "vitest";
import { can, limit, resolveEntitlements } from "../src/index.js";
import type { Catalogue } from "../src/index.js";

const catalogue: Catalogue = {
  freePlanId: "free",
  plans: {
    free: { id: "free", flags: [], limits: { maxFarms: 1 } },
    starter: { id: "starter", flags: [], limits: { maxFarms: 1 } },
    grower: {
      id: "grower",
      flags: ["financials"],
      limits: { maxFarms: 3 },
    },
  },
};
const now = new Date("2026-06-01T00:00:00Z");

describe("resolveEntitlements", () => {
  it("resolves plan flags and limits", () => {
    const s = resolveEntitlements({
      catalogue,
      planId: "grower",
      grants: [],
      status: "active",
      now,
    });
    expect(can(s, "financials")).toBe(true);
    expect(limit(s, "maxFarms")).toBe(3);
  });

  it("ignores an expired grant and honours a live one", () => {
    const grants = [
      {
        id: "g1",
        accountId: "a",
        flag: "financials",
        expiresAt: new Date("2026-05-31T00:00:00Z"),
      },
      { id: "g2", accountId: "a", flag: "export" },
    ];
    const s = resolveEntitlements({
      catalogue,
      planId: "starter",
      grants,
      status: "active",
      now,
    });
    expect(can(s, "financials")).toBe(false);
    expect(can(s, "export")).toBe(true);
  });

  it("falls back to the free plan when canceled", () => {
    const s = resolveEntitlements({
      catalogue,
      planId: "grower",
      grants: [],
      status: "canceled",
      now,
    });
    expect(can(s, "financials")).toBe(false);
    expect(limit(s, "maxFarms")).toBe(1);
  });

  it("limit is 0 for an undefined key; unknown plan throws", () => {
    const s = resolveEntitlements({
      catalogue,
      planId: "starter",
      grants: [],
      status: "active",
      now,
    });
    expect(limit(s, "seats")).toBe(0);
    expect(() =>
      resolveEntitlements({
        catalogue,
        planId: "x",
        grants: [],
        status: "active",
        now,
      }),
    ).toThrow(RangeError);
  });
});

describe("past_due", () => {
  it("keeps the paid plan during retries", () => {
    const s = resolveEntitlements({
      catalogue,
      planId: "grower",
      grants: [],
      status: "past_due",
      now,
    });
    expect(can(s, "financials")).toBe(true);
  });
});
