---
name: gortex-core-foldobservations
description: "Work in the core · foldObservations area — 52 symbols across 2 files (68% cohesion)"
---

# core · foldObservations

52 symbols | 2 files | 68% cohesion

## When to Use

Use this skill when working on files in:
- `src/core/facts-learn.ts`
- `src/core/facts.ts`

## Key Files

| File | Symbols |
|------|---------|
| `src/core/facts-learn.ts` | identity, foldObservations, observations, fact, rendered, ... |
| `src/core/facts.ts` | FactDraft |

## Connected Communities

- **core +2 dirs · normalizeRecord** (6 cross-edges)
- **core +2 dirs · evidenceFor** (6 cross-edges)
- **core +3 dirs · runContextCommand** (4 cross-edges)
- **core +2 dirs · slice** (4 cross-edges)
- **core +1 dirs · push** (3 cross-edges)
- **core +1 dirs · coerceValue** (3 cross-edges)
- **core +3 dirs · isPlainObject** (2 cross-edges)
- **core +4 dirs** (2 cross-edges)
- **core +1 dirs · pruneFacts** (1 cross-edges)
- **core +1 dirs · acceptedPatch** (1 cross-edges)
- **core +3 dirs · replace** (1 cross-edges)
- **scripts +1 dirs · applyEvidence** (1 cross-edges)
- **core · factId** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)
- **core · renderFacts** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-22")
explore(operation:"context", task:"understand core · foldObservations", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
