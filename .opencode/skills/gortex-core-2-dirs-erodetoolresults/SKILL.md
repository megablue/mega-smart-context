---
name: gortex-core-2-dirs-erodetoolresults
description: "Work in the core +2 dirs · erodeToolResults area — 100 symbols across 5 files (70% cohesion)"
---

# core +2 dirs · erodeToolResults

100 symbols | 5 files | 70% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/smoke.mjs`
- `src/core/loopguard.ts`
- `src/core/types.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | trimStart |
| `scripts/smoke.mjs` | jsonOut.sink, errorOut.sink, logOut.sink |
| `src/core/loopguard.ts` | calls, call, CompletedCall, out, messages, ... |
| `src/core/types.ts` | ToolCallPart, ToolResultPart, ReasoningPart, ContentPart, TextPart, ... |
| `src/core/view.ts` | cuts, succeeded, call, balanceCuts, result, ... |

## Connected Communities

- **core +1 dirs · push** (19 cross-edges)
- **core +4 dirs** (8 cross-edges)
- **core +1 dirs · coerceValue** (4 cross-edges)
- **core +2 dirs · normalizeRecord** (4 cross-edges)
- **core +2 dirs · evidenceFor** (3 cross-edges)
- **scripts +1 dirs · push** (3 cross-edges)
- **core +3 dirs · runContextCommand** (3 cross-edges)
- **core +2 dirs · slice** (3 cross-edges)
- **core +3 dirs · save** (2 cross-edges)
- **core +1 dirs · purgeWithUndo** (1 cross-edges)
- **core +1 dirs · meterNumbers** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-80")
explore(operation:"context", task:"understand core +2 dirs · erodeToolResults", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
