---
name: gortex-core-3-dirs-runmemorytool
description: "Work in the core +3 dirs · runMemoryTool area — 214 symbols across 12 files (71% cohesion)"
---

# core +3 dirs · runMemoryTool

214 symbols | 12 files | 71% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/smoke.mjs`
- `src/adapters/opencode/tool.ts`
- `src/adapters/opencode/types.ts`
- `src/core/append.ts`
- `src/core/archive.ts`
- `src/core/compaction.ts`
- `src/core/config.ts`
- `src/core/measure.ts`
- `src/core/memory-tool.ts`
- `src/core/profiles.ts`
- `src/core/types.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | from |
| `scripts/smoke.mjs` | undoTool |
| `src/adapters/opencode/tool.ts` | context, args, outcome, createSmartContextTool, raw, ... |
| `src/adapters/opencode/types.ts` | ToolCallContext, ToolDefinition, ToolResult, ToolEditor |
| `src/core/append.ts` | patch, turn, record, currentTurnOf, at, ... |
| `src/core/archive.ts` | purgeQuery, needle, before, record, query |
| `src/core/compaction.ts` | CompactionDeps |
| `src/core/config.ts` | ResolvedConfig |
| `src/core/measure.ts` | memoryChars, memory |
| `src/core/memory-tool.ts` | before, ceiling, budget, addRef, config, ... |
| `src/core/profiles.ts` | config, overrides, applyProfile, record, configForRecord, ... |
| `src/core/types.ts` | ToolUsageCursor, RevertMark, HostCompact, LastReport, SessionRecord, ... |

## Entry Points

- `src/core/memory-tool.ts::patch`
- `src/core/memory-tool.ts::addRef`

## Connected Communities

- **core +1 dirs · push** (33 cross-edges)
- **core +4 dirs** (16 cross-edges)
- **core +3 dirs · runContextCommand** (13 cross-edges)
- **core +1 dirs · isFinite** (6 cross-edges)
- **core +1 dirs · coerceValue** (4 cross-edges)
- **core +2 dirs · evidenceFor** (4 cross-edges)
- **core +1 dirs · acceptedPatch** (4 cross-edges)
- **core +2 dirs · slice** (3 cross-edges)
- **core · captureMemory** (3 cross-edges)
- **core +3 dirs · isPlainObject** (2 cross-edges)
- **core +2 dirs · normalizeRecord** (2 cross-edges)
- **core +1 dirs · purgeWithUndo** (2 cross-edges)
- **core +1 dirs · isStatsReply** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)
- **core +1 dirs · turnOutline** (1 cross-edges)
- **core +1 dirs · pruneFacts** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)
- **core · partChars** (1 cross-edges)
- **core +1 dirs · evictTurns** (1 cross-edges)
- **core +1 dirs · turnPage** (1 cross-edges)
- **core +2 dirs · waitForService** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-40")
explore(operation:"context", task:"understand core +3 dirs · runMemoryTool", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/memory-tool.ts::patch"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
