---
name: gortex-scripts-3-dirs
description: "Work in the scripts +3 dirs area — 67 symbols across 7 files (85% cohesion)"
---

# scripts +3 dirs

67 symbols | 7 files | 85% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/analyze.mjs`
- `scripts/project-facts.test.mjs`
- `scripts/smoke.mjs`
- `scripts/tool-usage.test.mjs`
- `src/adapters/opencode/index.ts`
- `src/core/pricing.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | map, at, values, isArray, findIndex, ... |
| `scripts/analyze.mjs` | breakdownOf, summarizeHistory, newestSession, hostUsage, transcriptEstimate, ... |
| `scripts/project-facts.test.mjs` | get |
| `scripts/smoke.mjs` | oldStore.get, get, parentDeps.parentOf, pagedStore.scan, stampStore.get, ... |
| `scripts/tool-usage.test.mjs` | store.get |
| `src/adapters/opencode/index.ts` | sessionID, info, parentOf |
| `src/core/pricing.ts` | rawTokens, left, weightsFor, usage, value, ... |

## Entry Points

- `scripts/smoke.mjs::sweepStore.scan@2136`
- `scripts/analyze.mjs::analyze`
- `scripts/smoke.mjs::storage.scan@318`

## Connected Communities

- **scripts +1 dirs · push** (3 cross-edges)
- **. +1 dirs · pluginRecords** (3 cross-edges)
- **core +4 dirs** (1 cross-edges)
- **core +3 dirs · runContextCommand** (1 cross-edges)
- **core +1 dirs · turnPage** (1 cross-edges)
- **core +1 dirs · isFinite** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-0")
explore(operation:"context", task:"understand scripts +3 dirs", format:"gcx")
relations(operation:"usages", target:{symbol:"scripts/smoke.mjs::sweepStore.scan@2136"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
