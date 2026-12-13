# billing-core layout

Imports go downward only. `pnpm lint` enforces this (`.dependency-cruiser.cjs`) and forbids cycles.

| Folder | Holds | May import |
| --- | --- | --- |
| `primitives/` | Value objects with no domain knowledge (`Money`) | nothing |
| `entities/` | Data shapes and enums (`Subscription`, `Invoice`, `SubscriptionStatus`) | primitives |
| `events/` | Provider event shapes | primitives, entities |
| `ports/` | Interfaces for the outside world (store, provider, clock, crypto) | primitives, entities, events |
| `domain/` | Pure rules over entities (status, entitlements, then invoicing, ledger, proration) | primitives, entities, events |
| `use-cases/` | Orchestration against ports, ending in `store.commit()` (added with the store) | everything above |

Rules of thumb: a type shared by two domain files belongs in `entities/`, not in either file. Domain files never import each other's internals; if two need the same thing, move it down a layer.
