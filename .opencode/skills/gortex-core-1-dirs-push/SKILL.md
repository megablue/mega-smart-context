---
name: gortex-core-1-dirs-push
description: "Work in the core +1 dirs · push area — 272 symbols across 13 files (73% cohesion)"
---

# core +1 dirs · push

272 symbols | 13 files | 73% cohesion

## When to Use

Use this skill when working on files in:
- ``
- `src/core/command.ts`
- `src/core/facts.ts`
- `src/core/measure.ts`
- `src/core/memory-tool.ts`
- `src/core/profiles.ts`
- `src/core/prompts.ts`
- `src/core/schema.ts`
- `src/core/status.ts`
- `src/core/tool-calls.ts`
- `src/core/tool-usage.ts`
- `src/core/types.ts`
- `src/core/view.ts`

## Key Files

| File | Symbols |
|------|---------|
| `` | padEnd, forEach, reverse, push |
| `src/core/command.ts` | name, model, record, name, lines, ... |
| `src/core/facts.ts` | changed, evidence, lifecycle, recordEvidence |
| `src/core/measure.ts` | formatTokens, tokens |
| `src/core/memory-tool.ts` | parts, notices, request, usage, record, ... |
| `src/core/profiles.ts` | base, modelLabel, choiceLabel, choice, base, ... |
| `src/core/prompts.ts` | spent, budgetLine, value, done, memoryBody, ... |
| `src/core/schema.ts` | current, after, before, out, errors, ... |
| `src/core/status.ts` | statusBar, legendLine, cap, reply, panelSections, ... |
| `src/core/tool-calls.ts` | sources, part, value, statusSources, loose, ... |
| `src/core/tool-usage.ts` | name, hidden, unused, width, name, ... |
| `src/core/types.ts` | Memory, RefEntry, PlanStep, Directive |
| `src/core/view.ts` | renderTurn, line, maxChars, lines, messages, ... |

## Entry Points

- `src/core/prompts.ts::renderUpdate`
- `src/core/prompts.ts::memoryBody`
- `src/core/view.ts::renderTurn`
- `src/core/command.ts::profileReport`

## Connected Communities

- **core +4 dirs** (13 cross-edges)
- **core +2 dirs · normalizeRecord** (10 cross-edges)
- **core +3 dirs · runContextCommand** (9 cross-edges)
- **core +1 dirs · isFinite** (8 cross-edges)
- **core +3 dirs · isPlainObject** (7 cross-edges)
- **core +1 dirs · mergeRaw** (6 cross-edges)
- **core +1 dirs · coerceValue** (6 cross-edges)
- **core +2 dirs · slice** (6 cross-edges)
- **core +1 dirs · pruneFacts** (6 cross-edges)
- **core +2 dirs · evidenceFor** (5 cross-edges)
- **core +3 dirs · replace** (4 cross-edges)
- **core +1 dirs · meterNumbers** (4 cross-edges)
- **core +2 dirs · waitForService** (3 cross-edges)
- **. +1 dirs · poolBarParts** (2 cross-edges)
- **core · normalizeOffered** (1 cross-edges)
- **core · toolSummaryOf** (1 cross-edges)
- **core +3 dirs · runMemoryTool** (1 cross-edges)
- **core +1 dirs · turnOutline** (1 cross-edges)
- **core +2 dirs · erodeToolResults** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-45")
explore(operation:"context", task:"understand core +1 dirs · push", format:"gcx")
relations(operation:"usages", target:{symbol:"src/core/prompts.ts::renderUpdate"}, format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
