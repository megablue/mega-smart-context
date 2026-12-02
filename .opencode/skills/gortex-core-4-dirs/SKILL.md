---
name: gortex-core-4-dirs
description: "Work in the core +4 dirs area — 362 symbols across 23 files (73% cohesion)"
---

# core +4 dirs

362 symbols | 23 files | 73% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `scripts/smoke.mjs`
- `scripts/tool-usage.test.mjs`
- `src/adapters/opencode/types.ts`
- `src/core/append.ts`
- `src/core/archive.ts`
- `src/core/compaction.ts`
- `src/core/context.ts`
- `src/core/directives.ts`
- `src/core/loopguard.ts`
- `src/core/measure.ts`
- `src/core/profiles.ts`
- `src/core/project-session.ts`
- `src/core/prompts.ts`
- `src/core/refs.ts`
- `src/core/run/npm.ts`
- `src/core/status.ts`
- `src/core/tool-usage.ts`
- `src/core/types.ts`
- `src/core/undo.ts`
- `src/core/view.ts`
- `src/core/window.ts`
- `tui.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | map, debug, reduce |
| `scripts/smoke.mjs` | narrowPass, cachePass, undoPass, cuePass, jobPass, ... |
| `scripts/tool-usage.test.mjs` | fold |
| `src/adapters/opencode/types.ts` | CompactionEvent, SessionContextEvent |
| `src/core/append.ts` | cloneMemory, memory, snapshotMemory, record |
| `src/core/archive.ts` | mechanicalGist, total, turnMessages, span, user, ... |
| `src/core/compaction.ts` | runCompaction, CompactionEventLike, now, sessionID, event, ... |
| `src/core/context.ts` | currentIds, end, report, now, workingTokens, ... |
| `src/core/directives.ts` | dismissed, turn, message, directiveKeys, directiveKey, ... |
| `src/core/loopguard.ts` | start, CurrentTurn, id, index, messages, ... |
| `src/core/measure.ts` | divisor, messageChars, charsPerToken, messagesChars, message, ... |
| `src/core/profiles.ts` | model, chooseProfile, config, key, name |
| `src/core/project-session.ts` | deps, span, config, messages, slice, ... |
| `src/core/prompts.ts` | workingCap, poolCap, record, lines, updateText, ... |
| `src/core/refs.ts` | refVerdict, gist, RefVerdict, gistTokens, sectionText, ... |
| `src/core/run/npm.ts` | entries, value, npmScriptCommand, restore, set, ... |
| `src/core/status.ts` | line, profile, reply, version, report, ... |
| `src/core/tool-usage.ts` | pair, newest, cursor, ToolUsageTurnCount, error, ... |
| `src/core/types.ts` | Message, SystemPart |
| `src/core/undo.ts` | undoLine, undo |
| `src/core/view.ts` | notice, isHostTail, isRealUser, text, RebuiltTurn, ... |
| `src/core/window.ts` | isNear, cap, tokens, memoryTokens, workingTokens, ... |
| `tui.ts` | actions.close |

## Entry Points

- `src/core/context.ts::buildAppendPlan`

## Connected Communities

- **core +1 dirs · push** (32 cross-edges)
- **core +2 dirs · slice** (25 cross-edges)
- **core +3 dirs · runContextCommand** (16 cross-edges)
- **core +2 dirs · normalizeRecord** (9 cross-edges)
- **core +3 dirs · save** (7 cross-edges)
- **core +3 dirs · replace** (6 cross-edges)
- **core +3 dirs · runMemoryTool** (5 cross-edges)
- **core +1 dirs · coerceValue** (4 cross-edges)
- **core +2 dirs · erodeToolResults** (3 cross-edges)
- **core +2 dirs · evidenceFor** (3 cross-edges)
- **core +1 dirs · isFinite** (2 cross-edges)
- **core +3 dirs · isPlainObject** (2 cross-edges)
- **core +1 dirs · pruneFacts** (2 cross-edges)
- **core +2 dirs · runContextTransform** (2 cross-edges)
- **core +1 dirs · evictTurns** (2 cross-edges)
- **core · normalizeOffered** (2 cross-edges)
- **core +1 dirs · purgeWithUndo** (2 cross-edges)
- **core · updateLoopGuard** (1 cross-edges)
- **core +1 dirs · acceptedPatch** (1 cross-edges)
- **core +1 dirs · turnOutline** (1 cross-edges)
- **core +1 dirs · mergeRaw** (1 cross-edges)
- **scripts +1 dirs · extractObservations** (1 cross-edges)
- **core · captureMemory** (1 cross-edges)
- **core · applyToolUsage** (1 cross-edges)
- **core +2 dirs · waitForService** (1 cross-edges)
- **adapters/opencode +3 dirs** (1 cross-edges)
- **core · partChars** (1 cross-edges)
- **core · pairToolCalls** (1 cross-edges)
- **core · foldObservations** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-20")
explore(operation:"context", task:"understand core +4 dirs", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/context.ts::buildAppendPlan"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
