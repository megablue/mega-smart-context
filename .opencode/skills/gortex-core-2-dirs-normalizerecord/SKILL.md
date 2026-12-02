---
name: gortex-core-2-dirs-normalizerecord
description: "Work in the core +2 dirs · normalizeRecord area — 134 symbols across 8 files (57% cohesion)"
---

# core +2 dirs · normalizeRecord

134 symbols | 8 files | 57% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/install.ts`
- `src/core/command.ts`
- `src/core/notices.ts`
- `src/core/project.ts`
- `src/core/state.ts`
- `src/core/types.ts`
- `src/core/undo.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | filter, isArray |
| `scripts/install.ts` | manifest, entries, entry, root, shippableFiles |
| `src/core/command.ts` | project, candidates, rows, rendered, factsReport, ... |
| `src/core/notices.ts` | entry, record, retirePinned, notices, id, ... |
| `src/core/project.ts` | normalizeEnvelope, usageSeen, seen, sessionsSeen, source, ... |
| `src/core/state.ts` | existing, notices, notice, byText, compact, ... |
| `src/core/types.ts` | RetiredNotice, MemoryUpdate, NoticeSnapshot, Notice |
| `src/core/undo.ts` | notices, entries, mark, restoreNotices, lastUndo, ... |

## Entry Points

- `src/core/undo.ts::normalizeUndoEntry`
- `src/core/state.ts::normalizeRecord`
- `src/core/project.ts::normalizeEnvelope`

## Connected Communities

- **core +2 dirs · slice** (14 cross-edges)
- **core +3 dirs · isPlainObject** (12 cross-edges)
- **core +4 dirs** (10 cross-edges)
- **core +1 dirs · push** (9 cross-edges)
- **core +1 dirs · isFinite** (8 cross-edges)
- **core · captureMemory** (6 cross-edges)
- **core +3 dirs · runContextCommand** (5 cross-edges)
- **core +1 dirs · coerceValue** (5 cross-edges)
- **core · finite** (3 cross-edges)
- **core +1 dirs · pruneFacts** (3 cross-edges)
- **core · normalizeToolUsage** (3 cross-edges)
- **core +2 dirs · waitForService** (3 cross-edges)
- **core +1 dirs · purgeWithUndo** (2 cross-edges)
- **core +2 dirs · evidenceFor** (2 cross-edges)
- **core · describeFacts** (1 cross-edges)
- **core · normalizeLoopGuard** (1 cross-edges)
- **core +1 dirs · acceptedPatch** (1 cross-edges)
- **core · renderFacts** (1 cross-edges)
- **. +2 dirs · check** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-58")
explore(operation:"context", task:"understand core +2 dirs · normalizeRecord", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/undo.ts::normalizeUndoEntry"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
