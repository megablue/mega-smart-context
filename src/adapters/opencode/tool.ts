/**
 * `smart_context`, as the OpenCode registry wants it: the definition envelope
 * around the host-free action logic.
 *
 * Two measured details earn this file its keep:
 *
 * - A registered tool is not an offered tool. The host's request carries the
 *   registry's `codemode: false` entries, so a tool registered without one is
 *   reachable through `execute` but never by name. The `context` hook also puts
 *   this definition into `event.tools` for the same reason.
 * - The flag is exclusive, not additive: `codemode: false` keeps this tool out
 *   of the Code Mode catalog, so `tools.smart_context(...)` inside `execute`
 *   answers "Unknown tool" (the host has one flag per tool, not two
 *   registrations). The policy says so in as many words.
 * - A result that declares `output` without an output schema comes back to the
 *   model as `Tool result declared output without an output schema` and the call
 *   is lost. This tool returns text content only, so it declares no output.
 *
 * @module mega-smart-context/adapters/opencode/tool
 */

import type { ResolvedConfig } from "../../core/config.ts"
import { runMemoryTool, type MemoryToolRequest } from "../../core/memory-tool.ts"
import type { SessionStore } from "../../core/state.ts"
import type { RefSourcePort } from "../../core/types.ts"
import type { ToolCallContext, ToolDefinition, ToolResult } from "./types.ts"

export const TOOL_NAME = "smart_context"

export const TOOL_DESCRIPTION = `Manage the session's memory, the document you see instead of replayed history.
Actions:
- read { key? } — print one key, or the whole memory document.
- raw { id, offset?, limit? } — page an original tool result that was shortened in the request. The marker in the shortened result carries the id. A miss means the original expired or belongs to another session.
- patch { patch: { goal?, plan?, facts?, files?, decisions?, open?, refs?, notes? } } — merge a patch. Maps merge key by key, lists replace, null resets a key (or deletes one map entry). Unknown keys are dropped; a write over the memory cap is rejected, not trimmed.
- stats — memory, working-window and archive usage.
- compact — fold the append-only update log into a new checkpoint and cut the window to the newest ~compactKeepTokens of turns; the rest is archived raw and stays searchable with recall/expand. Only when the state note says compaction is due — a due note lists the turns about to leave, so write what matters from them into memory first: it rewrites the checkpoint and discards the provider cache the layout exists to keep. It does not shrink memory; edit memory for that.
- extend { reason } — when the state note says the pool is near its cap, double this era's working pool, clamped by the model window and a reserve. Write the continuation brief into memory first (goal/plan/decisions/open, files, next steps); the extra room is for finishing the current atomic step, not for new work. One extension per era; the next cap is the fold.
- ref { page, section?, gist, source? } — store a project pointer and report the gist vs section cost. page is a feature-map page ("context-handoff.md") or a gortex selector ("gortex:symbol:<file>::<Symbol>", "gortex:task:<text>", "gortex:file:<path>"); section is optional for a whole symbol or artifact. source names a configured ref source; omit it to use the default, which falls back by priority.
- archive { turn, gist, keepRaw? } — move a pending turn into the cold archive. Without keepRaw:true the raw messages are discarded and expand can only return the gist.
- purge { turn? | query? } — delete a pending or archived turn, or matching entries.
- recall { query, lost:true, from? } — search the archive. Every term must match, so a phrase with gaps still works. Requires lost:true: use it only when a fact you need is missing. Matches come with a short snippet and its char offset. A subagent may add from:"parent" to search the session that spawned it, so a delegated archive lookup never pulls the raw turns into its caller's window.
- expand { turn, mode?, offset?, limit?, from? } — read an archived or pending turn. A turn evicted from the window but not archived yet is read from the eviction queue, and the reply says so; add keepRaw:true to archive to make that raw durable. It comes back as one honest page sized under the compression limit, ending with "(chars 8000–11980 of 171432; continue with offset:11980)". mode:"outline" lists each part with its offset and size, which is how you find the two pages that matter instead of reading forty. from:"parent" reads the spawning session's archive and names the reply budget your caller can keep.
- notice { remove? } — list the pinned host notices (a mode switch or an output-limit nudge), or retire a superseded one by id. The newest is the live instruction and is refused.`

export const TOOL_INPUT = {
  type: "object",
  properties: {
    action: {
      type: "string",
      enum: ["read", "raw", "patch", "stats", "compact", "extend", "ref", "archive", "purge", "recall", "expand", "notice"],
      description: "What to do. See the tool description for each action.",
    },
    patch: {
      anyOf: [
        { type: "object", additionalProperties: true },
        { type: "string" },
      ],
      description:
        "For action:patch. Keys: goal, plan, facts, files, decisions, open, refs, notes. A JSON string of the patch is accepted too.",
    },
    reason: {
      type: "string",
      description: 'For action:extend — one line naming what the extra room buys before the fold.',
    },
    key: { type: "string", description: "For action:read — one memory key." },
    id: { type: "string", description: "For action:raw — the marker id from a shortened tool result." },
    page: { type: "string", description: "For action:ref — a feature-map page (e.g. context-handoff.md)." },
    section: {
      type: "string",
      description: 'For action:ref — a heading or a fragment of one; omit it for a whole symbol or artifact (stored as "*").',
    },
    source: {
      type: "string",
      description: 'For action:ref — a configured ref source id ("map", "gortex", or a command source). Omit for the default.',
    },
    gist: { type: "string", description: "For action:ref/archive — your one-line summary." },
    turn: { type: "string", description: "For action:archive/purge/expand — a turn id." },
    remove: {
      type: "string",
      description: 'For action:notice — the id of a superseded notice to drop. The newest is refused.',
    },
    query: { type: "string", description: "For action:recall/purge — a search string. recall matches every term; purge matches the exact phrase." },
    lost: { type: "boolean", description: "For action:recall — set true only when a needed fact is missing." },
    keepRaw: { type: "boolean", description: "For action:archive - keep the raw messages for expand; without it the raw is discarded." },
    limit: { type: "number", description: "For action:recall — maximum matches (default 5). For action:expand/raw — characters on this page (200..maxResultChars)." },
    offset: {
      type: "number",
      description: "For action:expand/raw — where the page starts, in characters. Negative counts from the end. Use the offset the footer reports to continue.",
    },
    mode: {
      type: "string",
      enum: ["page", "outline"],
      description: 'For action:expand — "page" (default) reads the turn in pages; "outline" lists each part with its offset and size.',
    },
    from: {
      type: "string",
      enum: ["parent"],
      description: 'For action:recall/expand — read the spawning session\'s archive instead of this session\'s.',
    },
  },
  required: ["action"],
  additionalProperties: false,
} as const

export function createSmartContextTool(options: {
  readonly store: SessionStore
  readonly config: ResolvedConfig
  readonly refSources?: readonly RefSourcePort[]
  readonly root: string
  readonly parentOf?: (sessionID: string) => Promise<string | undefined>
}): ToolDefinition {
  return {
    name: TOOL_NAME,
    description: TOOL_DESCRIPTION,
    input: TOOL_INPUT as any,
    // The difference between a callable tool and a decoration.
    options: { codemode: false },
    execute: async (args: any, context: ToolCallContext): Promise<ToolResult> => {
      const sessionID = typeof context.sessionID === "string" ? context.sessionID : String(context.sessionID ?? "")
      const raw = (args ?? {}) as Record<string, unknown>
      const request: MemoryToolRequest = {
        sessionID,
        action: raw.action,
        patch: raw.patch,
        reason: raw.reason,
        key: raw.key,
        id: raw.id,
        page: raw.page,
        section: raw.section,
        source: raw.source,
        gist: raw.gist,
        turn: raw.turn,
        remove: raw.remove,
        query: raw.query,
        lost: raw.lost,
        keepRaw: raw.keepRaw,
        limit: raw.limit,
        offset: raw.offset,
        mode: raw.mode,
        from: raw.from,
      }
      const outcome = await runMemoryTool(request, options)
      return { content: [{ type: "text", text: outcome.text }] }
    },
  }
}
