/**
 * `/context`, as an OpenCode command definition.
 *
 * The command registry only executes; it does not print. The adapter therefore
 * maps the core's `reply` callback to `ctx.session.prompt`, which is how a
 * command puts text in front of the user on this host. `resume` is the exception:
 * `ctx.session.synthetic` admits the cue with `resume: true`, which starts the
 * agent loop without a user message and therefore without a new turn.
 *
 * @module mega-smart-context/adapters/opencode/command
 */

import { runContextCommand } from "../../core/command.ts"
import type { ResolvedConfig } from "../../core/config.ts"
import type { ProjectKey, ProjectStore } from "../../core/project.ts"
import type { SessionStore } from "../../core/state.ts"
import type { CommandDefinition, CommandInvocation } from "./types.ts"

export function createContextCommand(options: {
  readonly store: SessionStore
  readonly config: ResolvedConfig
  readonly reply: (sessionID: string, text: string) => Promise<void>
  readonly resume?: (sessionID: string, text: string) => Promise<void>
  readonly version?: string
  /** The project store, key and host-global key behind `/context facts`, when available. */
  readonly projectFor?: (
    sessionID: string,
  ) => Promise<{ store: ProjectStore; key: ProjectKey; globalKey?: ProjectKey } | undefined>
}): CommandDefinition {
  return {
    name: "context",
    description: "Show or manage the model-owned context",
    execute: async (invocation: CommandInvocation): Promise<void> => {
      const sessionID = String(invocation.sessionID ?? "")
      const text = typeof invocation.prompt?.text === "string" ? invocation.prompt.text : ""
      const args = text.replace(/^\/context\b/, "").trim()
      await runContextCommand(sessionID, args, options)
    },
  }
}
