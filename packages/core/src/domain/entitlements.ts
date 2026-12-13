import type { Account, EntitlementGrant } from "../entities/index.js";
import type { SubscriptionStatus } from "../entities/index.js";

export type EntitlementSnapshot = Account["entitlements"];

export interface Plan {
  id: string;
  flags: readonly string[];
  limits: Readonly<Record<string, number>>;
}

export interface Catalogue {
  plans: Readonly<Record<string, Plan>>;
  /** Where an account lands after non-payment. */
  freePlanId: string;
}

export interface ResolveInput {
  catalogue: Catalogue;
  planId: string;
  grants: readonly EntitlementGrant[];
  status: SubscriptionStatus;
  now: Date;
}

function plan(catalogue: Catalogue, id: string): Plan {
  const found = catalogue.plans[id];
  if (!found) throw new RangeError(`Unknown plan: ${id}`);
  return found;
}

/**
 * Plan entitlements plus unexpired grants. A canceled subscription resolves to
 * the free plan; nothing is deleted, callers treat data over free limits as read-only.
 */
export function resolveEntitlements(input: ResolveInput): EntitlementSnapshot {
  const { catalogue, grants, now } = input;
  const base = plan(
    catalogue,
    input.status === "canceled" ? catalogue.freePlanId : input.planId,
  );
  const flags = new Set(base.flags);
  for (const grant of grants) {
    if (grant.expiresAt === undefined || grant.expiresAt > now) {
      flags.add(grant.flag);
    }
  }
  return { flags: [...flags].sort(), limits: { ...base.limits } };
}

export function can(snapshot: EntitlementSnapshot, flag: string): boolean {
  return snapshot.flags.includes(flag);
}

/** A key the plan does not define has a limit of 0. */
export function limit(snapshot: EntitlementSnapshot, key: string): number {
  return snapshot.limits[key] ?? 0;
}
