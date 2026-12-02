---
name: gortex-scripts-1-dirs-push
description: "Work in the scripts +1 dirs · push area — 61 symbols across 5 files (91% cohesion)"
---

# scripts +1 dirs · push

61 symbols | 5 files | 91% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/analyze.mjs`
- `scripts/native-compaction.mjs`
- `scripts/smoke.mjs`
- `scripts/tool-usage.test.mjs`

## Key Files

| File | Symbols |
|------|---------|
| `` | shift, assign, slice, toFixed, isFinite, ... |
| `scripts/analyze.mjs` | formatShare, formatBytes, usage, render, renderBreaks, ... |
| `scripts/native-compaction.mjs` | simulateNative, calculateCeiling |
| `scripts/smoke.mjs` | add, session.synthetic, ui.slot, rpc.register, call, ... |
| `scripts/tool-usage.test.mjs` | turn, call, store.mutate, user, folded.warn, ... |

## Entry Points

- `scripts/analyze.mjs::renderHistory`
- `scripts/analyze.mjs::render`
- `scripts/analyze.mjs::run`

## Connected Communities

- **scripts +3 dirs** (7 cross-edges)
- **. +1 dirs · pluginRecords** (1 cross-edges)
- **core +3 dirs · runContextCommand** (1 cross-edges)
- **core +2 dirs · evidenceFor** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-2")
explore(operation:"context", task:"understand scripts +1 dirs · push", format:"gcx")
relations(operation:"usages", target:{symbol:"scripts/analyze.mjs::renderHistory"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
