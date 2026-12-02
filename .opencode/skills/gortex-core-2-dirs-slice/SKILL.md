---
name: gortex-core-2-dirs-slice
description: "Work in the core +2 dirs · slice area — 108 symbols across 10 files (54% cohesion)"
---

# core +2 dirs · slice

108 symbols | 10 files | 54% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/core/context.ts`
- `src/core/loopguard.ts`
- `src/core/project.ts`
- `src/core/raw.ts`
- `src/core/refs.ts`
- `src/core/run/shell.ts`
- `src/core/run/tool.ts`
- `src/core/state.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | toFixed, slice, endsWith |
| `src/core/context.ts` | config, marker, pieces, line, raw, ... |
| `src/core/loopguard.ts` | stableString, key, keys, value, depth, ... |
| `src/core/project.ts` | normalizeSessionMarks, seen, item, value |
| `src/core/raw.ts` | rawPage, RawPage, options, offset, limit, ... |
| `src/core/refs.ts` | page, cleaned, pageCandidates, lower, withoutRoot |
| `src/core/run/shell.ts` | index, output, chunk, stderr, match, ... |
| `src/core/run/tool.ts` | wallTimeSeconds, result, meta, output, omitted, ... |
| `src/core/state.ts` | max, names, clampCount, normalizeProjectFacts, value, ... |
| `src/core/view.ts` | lines, text, id, trimmed, out, ... |

## Entry Points

- `src/core/run/shell.ts::PersistentShell.onStdout`

## Connected Communities

- **core +2 dirs · normalizeRecord** (11 cross-edges)
- **core +3 dirs · runContextCommand** (9 cross-edges)
- **core +4 dirs** (4 cross-edges)
- **core +2 dirs · erodeToolResults** (4 cross-edges)
- **core +2 dirs · evidenceFor** (4 cross-edges)
- **core +1 dirs · isFinite** (4 cross-edges)
- **core +3 dirs · isPlainObject** (3 cross-edges)
- **core +1 dirs · push** (2 cross-edges)
- **core +3 dirs · replace** (2 cross-edges)
- **core +1 dirs · isStatsReply** (1 cross-edges)
- **core +1 dirs · pruneFacts** (1 cross-edges)
- **. +2 dirs · PersistentShell** (1 cross-edges)
- **core +1 dirs · coerceValue** (1 cross-edges)
- **core +2 dirs · waitForService** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-19")
explore(operation:"context", task:"understand core +2 dirs · slice", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/run/shell.ts::PersistentShell.onStdout"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
