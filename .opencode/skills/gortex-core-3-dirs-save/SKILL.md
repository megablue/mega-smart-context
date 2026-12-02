---
name: gortex-core-3-dirs-save
description: "Work in the core +3 dirs · save area — 139 symbols across 15 files (78% cohesion)"
---

# core +3 dirs · save

139 symbols | 15 files | 78% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/project-facts.test.mjs`
- `scripts/smoke.mjs`
- `scripts/tool-usage.test.mjs`
- `src/adapters/opencode/context.ts`
- `src/adapters/opencode/project.ts`
- `src/adapters/opencode/types.ts`
- `src/core/command.ts`
- `src/core/context.ts`
- `src/core/facts.ts`
- `src/core/project-session.ts`
- `src/core/project.ts`
- `src/core/state.ts`
- `src/core/tool-usage.ts`
- `src/core/types.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | delete, delete, warn |
| `scripts/project-facts.test.mjs` | MemoryStorage, remove, set, constructor |
| `scripts/smoke.mjs` | storage.remove, pagedStore.remove, pagedReport.isAlive, oldStore.set, remove, ... |
| `scripts/tool-usage.test.mjs` | store.remove, store.set |
| `src/adapters/opencode/context.ts` | TransformDeps |
| `src/adapters/opencode/project.ts` | createProjectResolver, warn, ProjectResolver, store, keys, ... |
| `src/adapters/opencode/types.ts` | StorageDomain |
| `src/core/command.ts` | CommandDeps |
| `src/core/context.ts` | ContextDeps |
| `src/core/facts.ts` | markInjected, count, ids, fact, id, ... |
| `src/core/project-session.ts` | error, error, now, ensureProjectFacts, record, ... |
| `src/core/project.ts` | constructor, warn, save, storedAt, error, ... |
| `src/core/state.ts` | fresh, next, constructor, error, stamped, ... |
| `src/core/tool-usage.ts` | FoldToolUsageOptions, ToolUsageProjectStore |
| `src/core/types.ts` | messageOf, StoragePort, error |

## Entry Points

- `src/core/state.ts::SessionStore.save`
- `src/core/project.ts::ProjectStore.save`
- `src/core/project.ts::ProjectStore.load`

## Connected Communities

- **core +3 dirs · isPlainObject** (5 cross-edges)
- **core +3 dirs · runContextCommand** (2 cross-edges)
- **adapters/opencode +3 dirs** (2 cross-edges)
- **core +2 dirs · normalizeRecord** (2 cross-edges)
- **. +1 dirs · sameDirectory** (1 cross-edges)
- **core · renderFacts** (1 cross-edges)
- **core +2 dirs · slice** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-42")
explore(operation:"context", task:"understand core +3 dirs · save", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/state.ts::SessionStore.save"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
