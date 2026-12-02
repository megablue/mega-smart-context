---
name: gortex-core-3-dirs-runcontextcommand
description: "Work in the core +3 dirs · runContextCommand area — 131 symbols across 13 files (58% cohesion)"
---

# core +3 dirs · runContextCommand

131 symbols | 13 files | 58% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/install.ts`
- `src/adapters/opencode/command.ts`
- `src/adapters/opencode/index.ts`
- `src/adapters/opencode/refsources.ts`
- `src/core/command.ts`
- `src/core/config.ts`
- `src/core/profiles.ts`
- `src/core/project.ts`
- `src/core/prompts.ts`
- `src/core/state.ts`
- `src/core/types.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | stringify, startsWith, pop |
| `scripts/install.ts` | entry, Drift, missing, path, root, ... |
| `src/adapters/opencode/command.ts` | text, args, invocation, execute, sessionID |
| `src/adapters/opencode/index.ts` | text, sessionID, resume |
| `src/adapters/opencode/refsources.ts` | value, match, kind, page, gortexSelector |
| `src/core/command.ts` | sessionID, after, message, id, current, ... |
| `src/core/config.ts` | kind, raw, value, out, out, ... |
| `src/core/profiles.ts` | variant, model, stampModel, pin, id, ... |
| `src/core/project.ts` | value, windows, absolute, directory, raw, ... |
| `src/core/prompts.ts` | notice, index, notices, record, options, ... |
| `src/core/state.ts` | oldest, error, at, trim, normalizeModelStamp, ... |
| `src/core/types.ts` | ModelStamp, ProfilePin |
| `src/core/view.ts` | text, modeReminderOf, update, ModeReminder |

## Entry Points

- `src/core/command.ts::runContextCommand`

## Connected Communities

- **core +2 dirs · evidenceFor** (9 cross-edges)
- **core +3 dirs · isPlainObject** (8 cross-edges)
- **core +2 dirs · slice** (8 cross-edges)
- **core +1 dirs · push** (7 cross-edges)
- **core +2 dirs · normalizeRecord** (5 cross-edges)
- **core +1 dirs · coerceValue** (5 cross-edges)
- **core +1 dirs · isFinite** (5 cross-edges)
- **core +3 dirs · save** (5 cross-edges)
- **core +4 dirs** (3 cross-edges)
- **core +1 dirs · pruneFacts** (3 cross-edges)
- **scripts · compareEntry** (2 cross-edges)
- **core +3 dirs · replace** (2 cross-edges)
- **core +3 dirs · runMemoryTool** (1 cross-edges)
- **core +2 dirs · waitForService** (1 cross-edges)
- **scripts +1 dirs · applyEvidence** (1 cross-edges)
- **core +1 dirs · moveToRetired** (1 cross-edges)
- **core +1 dirs · purgeWithUndo** (1 cross-edges)
- **. +1 dirs · sameDirectory** (1 cross-edges)
- **core +1 dirs · evictTurns** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-55")
explore(operation:"context", task:"understand core +3 dirs · runContextCommand", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/command.ts::runContextCommand"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
