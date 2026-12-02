---
name: gortex-core-2-dirs-runcontexttransform
description: "Work in the core +2 dirs · runContextTransform area — 50 symbols across 4 files (78% cohesion)"
---

# core +2 dirs · runContextTransform

50 symbols | 4 files | 78% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/adapters/opencode/context.ts`
- `src/core/context.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | info |
| `src/adapters/opencode/context.ts` | modelWindowOf, known, output, value, cache, ... |
| `src/core/context.ts` | modelContextOf, candidate, candidates, value, model |
| `src/core/view.ts` | agent, name, value, agent, key, ... |

## Entry Points

- `src/adapters/opencode/context.ts::runContextTransform`

## Connected Communities

- **core +1 dirs · isFinite** (2 cross-edges)
- **core +2 dirs · normalizeRecord** (2 cross-edges)
- **core +2 dirs · waitForService** (2 cross-edges)
- **core +4 dirs** (1 cross-edges)
- **core +1 dirs · pruneFacts** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)
- **adapters/opencode +3 dirs** (1 cross-edges)
- **adapters/opencode +1 dirs · keyFor** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-11")
explore(operation:"context", task:"understand core +2 dirs · runContextTransform", format:"gcx")
relations(operation:"usages", target:{symbol:"src/adapters/opencode/context.ts::runContextTransform"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
