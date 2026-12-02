---
name: gortex-core-1-dirs-isfinite
description: "Work in the core +1 dirs · isFinite area — 76 symbols across 8 files (62% cohesion)"
---

# core +1 dirs · isFinite

76 symbols | 8 files | 62% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/core/measure.ts`
- `src/core/prompts.ts`
- `src/core/raw.ts`
- `src/core/state.ts`
- `src/core/status.ts`
- `src/core/types.ts`
- `src/core/window.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | isFinite, at |
| `src/core/measure.ts` | value, clamp, max, min |
| `src/core/prompts.ts` | at, isoDate |
| `src/core/raw.ts` | id, tool, createdAt, chars, text, ... |
| `src/core/state.ts` | toCap, fromCap, field, value, normalizeWindowExtension, ... |
| `src/core/status.ts` | recent, sparkline, values, peak, width, ... |
| `src/core/types.ts` | PendingTurn, WindowExtension, PassSample |
| `src/core/window.ts` | modelContext, tokens, modelContext, memory, request, ... |

## Entry Points

- `src/core/state.ts::normalizeSample`
- `src/core/state.ts::normalizePending`

## Connected Communities

- **core +3 dirs · isPlainObject** (8 cross-edges)
- **core +2 dirs · slice** (5 cross-edges)
- **core +4 dirs** (2 cross-edges)
- **core +3 dirs · runContextCommand** (1 cross-edges)
- **core +2 dirs · normalizeRecord** (1 cross-edges)
- **core +1 dirs · push** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-59")
explore(operation:"context", task:"understand core +1 dirs · isFinite", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/state.ts::normalizeSample"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
