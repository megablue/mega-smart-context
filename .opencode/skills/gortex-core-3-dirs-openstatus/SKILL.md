---
name: gortex-core-3-dirs-openstatus
description: "Work in the core +3 dirs · openStatus area — 145 symbols across 5 files (89% cohesion)"
---

# core +3 dirs · openStatus

145 symbols | 5 files | 89% cohesion

## When to Use

Use this skill when working on files in:
- `scripts/smoke.mjs`
- `src/core/profiles.ts`
- `src/core/status.ts`
- `src/tui/context.ts`
- `tui.ts`

## Key Files

| File | Symbols |
|------|---------|
| `scripts/smoke.mjs` | stats, reply, stats |
| `src/core/profiles.ts` | ProfileChoice, ProfileSource |
| `src/core/status.ts` | StatusProfile, StatsReply, StatusUndo, StatusTurn, StatusExtension, ... |
| `src/tui/context.ts` | TuiStorage, LocationRef, bindLocation, client, RpcCallOptions, ... |
| `tui.ts` | error, sessionID, after, run, confirmed, ... |

## Connected Communities

- **core +3 dirs · save** (5 cross-edges)
- **core +1 dirs · push** (3 cross-edges)
- **core +4 dirs** (2 cross-edges)
- **core +1 dirs · turnOutline** (1 cross-edges)
- **core +1 dirs · coerceValue** (1 cross-edges)
- **scripts +1 dirs · push** (1 cross-edges)
- **core +1 dirs · purgeWithUndo** (1 cross-edges)
- **core +2 dirs · waitForService** (1 cross-edges)
- **adapters/opencode +1 dirs · keyFor** (1 cross-edges)
- **. +1 dirs · setup** (1 cross-edges)
- **core +1 dirs · pruneFacts** (1 cross-edges)

## How to Explore

```
analyze(operation:"communities", id:"community-88")
explore(operation:"context", task:"understand core +3 dirs · openStatus", format:"gcx")
```

_`format: "gcx"` returns the [GCX1 compact wire format](../../docs/wire-format.md) — round-trippable, ~27% fewer tokens than JSON. Drop it for JSON output; agents using `@gortex/wire` or the Go `github.com/gortexhq/gcx-go` package decode either._
