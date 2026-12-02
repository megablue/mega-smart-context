---
name: gortex-core-3-dirs-isplainobject
description: "Work in the core +3 dirs · isPlainObject area — 83 symbols across 10 files (56% cohesion)"
---

# core +3 dirs · isPlainObject

83 symbols | 10 files | 56% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/smoke.mjs`
- `src/adapters/opencode/sessions.ts`
- `src/core/append.ts`
- `src/core/facts-learn.ts`
- `src/core/project.ts`
- `src/core/schema.ts`
- `src/core/state.ts`
- `src/core/types.ts`
- `src/core/undo.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | entries, values |
| `scripts/smoke.mjs` | blankRecord |
| `src/adapters/opencode/sessions.ts` | sessionID, sessionID, report.isAlive, text, ctx, ... |
| `src/core/append.ts` | value, patch, key, value, out, ... |
| `src/core/facts-learn.ts` | code, text, value, numericCode, state, ... |
| `src/core/project.ts` | fact, fact, value, source, now, ... |
| `src/core/schema.ts` | errors, key, normalizeMemory, entry, key, ... |
| `src/core/state.ts` | SessionLiveness, storedUpdatedAt, normalizeRetired, value, value |
| `src/core/types.ts` | isPlainObject, value |
| `src/core/undo.ts` | event, RevertTarget, sessionID, data, revertTarget, ... |

## Connected Communities

- **core +1 dirs · push** (4 cross-edges)
- **core · normalizeLifecycle** (3 cross-edges)
- **core · normalizeToolUsage** (3 cross-edges)
- **core +2 dirs · normalizeRecord** (3 cross-edges)
- **core +1 dirs · isFinite** (2 cross-edges)
- **core +1 dirs · coerceValue** (1 cross-edges)
- **core +2 dirs · evidenceFor** (1 cross-edges)
- **core +3 dirs · save** (1 cross-edges)
- **core +4 dirs** (1 cross-edges)
- **core +3 dirs · runContextCommand** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-71")
explore(operation:"context", task:"understand core +3 dirs · isPlainObject", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
