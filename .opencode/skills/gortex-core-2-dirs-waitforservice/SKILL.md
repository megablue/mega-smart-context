---
name: gortex-core-2-dirs-waitforservice
description: "Work in the core +2 dirs · waitForService area — 96 symbols across 5 files (80% cohesion)"
---

# core +2 dirs · waitForService

96 symbols | 5 files | 80% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/core/archive.ts`
- `src/core/run/jobs.ts`
- `src/core/run/windows.ts`
- `src/core/state.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | splice, set, indexOf |
| `src/core/archive.ts` | query, entry, record, out, term, ... |
| `src/core/run/jobs.ts` | started, job, command, sleep, ok, ... |
| `src/core/run/windows.ts` | hostHasConsole, ConsoleSpawnOptions, consoleSpawnOptions |
| `src/core/state.ts` | text, drop, index |

## Entry Points

- `src/core/run/jobs.ts::JobRegistry.start`

## Connected Communities

- **core +2 dirs · slice** (5 cross-edges)
- **core +2 dirs · evidenceFor** (5 cross-edges)
- **core +1 dirs · push** (4 cross-edges)
- **core +3 dirs · replace** (2 cross-edges)
- **core +3 dirs · save** (1 cross-edges)
- **core +1 dirs · isStatsReply** (1 cross-edges)
- **core +4 dirs** (1 cross-edges)
- **core +3 dirs · runContextCommand** (1 cross-edges)
- **. +2 dirs · PersistentShell** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-47")
explore(operation:"context", task:"understand core +2 dirs · waitForService", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/run/jobs.ts::JobRegistry.start"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
