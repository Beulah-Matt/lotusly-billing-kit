// Public entry point for @lotusly/billing-core. Exports are added as the domain is built.
export { money } from "./primitives/money.js";
export type { Money, MinorUnits } from "./primitives/money.js";
export type * from "./entities/index.js";
export type * from "./events/index.js";
export type * from "./ports/provider.js";
export type * from "./ports/store.js";
export type * from "./ports/support.js";
export { can, limit, resolveEntitlements } from "./domain/entitlements.js";
export type {
  Catalogue,
  EntitlementSnapshot,
  Plan,
  ResolveInput,
} from "./domain/entitlements.js";
export { applyAttempts, deriveStatus, GRACE_MS } from "./domain/status.js";
