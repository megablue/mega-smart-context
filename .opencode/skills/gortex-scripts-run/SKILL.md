---
name: gortex-scripts-run
description: "Work in the scripts · run area — 62 symbols across 1 files (93% cohesion)"
---

# scripts · run

62 symbols | 1 files | 93% cohesion

## When to Use

Use this skill when working on files in:
- `scripts/install.ts`

## Key Files

| File | Symbols |
|------|---------|
| `scripts/install.ts` | target, argv, root, root, label, ... |

## Entry Points

- `scripts/install.ts::run`
- `scripts/install.ts::statusLines`

## Connected Communities

- **core +3 dirs · runContextCommand** (2 cross-edges)
- **core +4 dirs** (2 cross-edges)
- **scripts · compareEntry** (2 cross-edges)
- **core +2 dirs · normalizeRecord** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)
- **core +1 dirs · push** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-4")
explore(operation:"context", task:"understand scripts · run", format:"gcx")
relations(operation:"usages", target:{symbol:"scripts/install.ts::run"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
