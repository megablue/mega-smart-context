---
name: gortex-adapters-opencode-3-dirs
description: "Work in the adapters/opencode +3 dirs area — 55 symbols across 9 files (73% cohesion)"
---

# adapters/opencode +3 dirs

55 symbols | 9 files | 73% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/adapters/opencode/command.ts`
- `src/adapters/opencode/index.ts`
- `src/adapters/opencode/sessions.ts`
- `src/adapters/opencode/types.ts`
- `src/core/project-session.ts`
- `src/core/run/jobs.ts`
- `src/core/run/tool.ts`
- `src/core/undo.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | clear, error, catch |
| `src/adapters/opencode/command.ts` | options, createContextCommand |
| `src/adapters/opencode/index.ts` | dispose, registrations, error, abort, setup, ... |
| `src/adapters/opencode/sessions.ts` | sweepOrphanedSessions, report, error, ctx, warn |
| `src/adapters/opencode/types.ts` | ModelDomain, PluginContext, CommandInvocation, ToolDomain, EventDomain, ... |
| `src/core/project-session.ts` | messageOf, error |
| `src/core/run/jobs.ts` | dispose |
| `src/core/run/tool.ts` | createRunTool, deps |
| `src/core/undo.ts` | to, current, record, queueRevert, at |

## Connected Communities

- **core +1 dirs · push** (11 cross-edges)
- **core +3 dirs · save** (3 cross-edges)
- **core +3 dirs · runMemoryTool** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)
- **core +4 dirs** (1 cross-edges)
- **core +3 dirs · isPlainObject** (1 cross-edges)
- **adapters/opencode +1 dirs · createRefSources** (1 cross-edges)
- **. +3 dirs** (1 cross-edges)
- **core +2 dirs · runContextTransform** (1 cross-edges)
- **. +1 dirs · sameDirectory** (1 cross-edges)
- **. +2 dirs · PersistentShell** (1 cross-edges)
- **core/run · TimingStore** (1 cross-edges)
- **core +3 dirs · mutate** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-12")
explore(operation:"context", task:"understand adapters/opencode +3 dirs", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
