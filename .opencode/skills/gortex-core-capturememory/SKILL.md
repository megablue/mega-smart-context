---
name: gortex-core-capturememory
description: "Work in the core · captureMemory area — 83 symbols across 2 files (76% cohesion)"
---

# core · captureMemory

83 symbols | 2 files | 76% cohesion

## When to Use

Use this skill when working on files in:
- `src/core/types.ts`
- `src/core/undo.ts`

## Key Files

| File | Symbols |
|------|---------|
| `src/core/types.ts` | UndoEntry, PendingSnapshot |
| `src/core/undo.ts` | undoJournal, clone, gone, key, index, ... |

## Connected Communities

- **core +1 dirs · push** (5 cross-edges)
- **core +4 dirs** (3 cross-edges)
- **core +3 dirs · runContextCommand** (2 cross-edges)
- **core +1 dirs · evictTurns** (2 cross-edges)
- **core +2 dirs · waitForService** (2 cross-edges)
- **core +3 dirs · isPlainObject** (1 cross-edges)
- **core +1 dirs · coerceValue** (1 cross-edges)
- **core +2 dirs · evidenceFor** (1 cross-edges)
- **core +2 dirs · normalizeRecord** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-75")
explore(operation:"context", task:"understand core · captureMemory", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
