---
name: gortex-core-2-dirs-evidencefor
description: "Work in the core +2 dirs · evidenceFor area — 78 symbols across 7 files (64% cohesion)"
---

# core +2 dirs · evidenceFor

78 symbols | 7 files | 64% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/core/archive.ts`
- `src/core/facts-learn.ts`
- `src/core/pricing.ts`
- `src/core/refs.ts`
- `src/core/run/classify.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | some, match, split, includes, toLowerCase |
| `src/core/archive.ts` | query, terms, recallTerms |
| `src/core/facts-learn.ts` | text, toolOf, exitCode, evidenceFor, wanted, ... |
| `src/core/pricing.ts` | parseWeights, parts, spec |
| `src/core/refs.ts` | heading, index, index, match, headingOf, ... |
| `src/core/run/classify.ts` | text, manifest, command, classify, service |
| `src/core/view.ts` | header, out, lines, text, compactGrep, ... |

## Entry Points

- `src/core/facts-learn.ts::evidenceFor`

## Connected Communities

- **core +2 dirs · normalizeRecord** (6 cross-edges)
- **core +3 dirs · runContextCommand** (6 cross-edges)
- **core +1 dirs · push** (4 cross-edges)
- **core +4 dirs** (2 cross-edges)
- **core +3 dirs · replace** (2 cross-edges)
- **core · foldObservations** (2 cross-edges)
- **core +2 dirs · slice** (1 cross-edges)
- **core +1 dirs · acceptedPatch** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)
- **core +1 dirs · isFinite** (1 cross-edges)
- **scripts +1 dirs · extractObservations** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-24")
explore(operation:"context", task:"understand core +2 dirs · evidenceFor", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/facts-learn.ts::evidenceFor"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
