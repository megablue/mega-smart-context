/**
 * The projector between a session record and the durable project record.
 *
 * The two directions are deliberately separate operations:
 *
 * - `ensureProjectFacts` renders the project's injectable facts once per
 *   session and snapshots the exact bytes on the session record. Every later
 *   pass reuses the snapshot, so a fact learned mid-session reaches the next
 *   session rather than changing a prefix the provider has already cached.
 * - `foldProjectFacts` learns from completed turns only. The live turn is never
 *   folded: its tool results are what the model is waiting for, and a turn whose
 *   result has not arrived is an intention, not evidence.
 *
 * Both functions are no-ops when the feature is off or the host supplied no
 * project resolver, and both treat project-storage failures as diagnostics: a
 * learned fact must never break a turn.
 *
 * @module mega-smart-context/project-session
 */

import type { ResolvedConfig } from "./config.ts"
import { markInjected, renderFacts, type FactFamily } from "./facts.ts"
import { extractObservations, foldObservations, mergeObservations } from "./facts-learn.ts"
import type { ProjectKey, ProjectStore } from "./project.ts"
import type { Message, SessionRecord } from "./types.ts"
import { turnSpans } from "./view.ts"

/** Code-shape lessons are host-global; every other family stays project-scoped. */
export const HOST_FAMILIES: ReadonlySet<FactFamily> = new Set<FactFamily>(["code_repair"])
const PROJECT_FAMILIES_EXCEPT: ReadonlySet<FactFamily> = HOST_FAMILIES

export interface ProjectSessionDeps {
  readonly store: ProjectStore
  readonly key: ProjectKey
  /** The host-global record, when the host can resolve one. */
  readonly globalStore?: ProjectStore
  readonly globalKey?: ProjectKey
  readonly now?: () => number
  readonly warn?: (line: string) => void
}

/**
 * Return the session's project-facts block, rendering and snapshotting it on the
 * first pass.
 *
 * The snapshot is written even when the block is empty: "this session has
 * already looked" is the condition that keeps a project render off every pass,
 * and the next session has a fresh record to render into.
 */
export async function ensureProjectFacts(
  record: SessionRecord,
  deps: ProjectSessionDeps | undefined,
  config: ResolvedConfig,
): Promise<string> {
  if (!config.projectFacts || deps === undefined) return ""
  if (record.projectFacts !== undefined) return record.projectFacts.rendered

  const now = deps.now ?? (() => Date.now())
  let projectRender: ReturnType<typeof renderFacts>
  try {
    const project = await deps.store.load(deps.key, { fresh: true })
    projectRender = renderFacts(project, {
      maxFacts: config.projectFactsMaxFacts,
      maxTokens: config.projectFactsMaxTokens,
    })
  } catch (error) {
    deps.warn?.("project facts could not be rendered: " + messageOf(error))
    return ""
  }

  // The host-global lesson is independent of the project record: a failed
  // global read leaves the project block intact instead of losing both.
  let globalRender: ReturnType<typeof renderFacts> | undefined
  if (deps.globalStore !== undefined && deps.globalKey !== undefined) {
    try {
      const global = await deps.globalStore.load(deps.globalKey, { fresh: true })
      globalRender = renderFacts(global, {
        header: "# Learned host microskills",
        maxFacts: 1,
        maxTokens: 80,
      })
    } catch (error) {
      deps.warn?.("host microskills could not be rendered: " + messageOf(error))
    }
  }

  if (projectRender.ids.length > 0) {
    try {
      await deps.store.mutate(deps.key, (project) => {
        markInjected(project, projectRender.ids)
      })
    } catch (error) {
      // Injection accounting is diagnostics, not context: the block still ships.
      deps.warn?.("project facts could not be marked injected: " + messageOf(error))
    }
  }
  if (globalRender !== undefined && globalRender.ids.length > 0 && deps.globalStore !== undefined && deps.globalKey !== undefined) {
    try {
      await deps.globalStore.mutate(deps.globalKey, (global) => {
        markInjected(global, globalRender.ids)
      })
    } catch (error) {
      deps.warn?.("host microskills could not be marked injected: " + messageOf(error))
    }
  }

  const blocks = [globalRender?.text ?? "", projectRender.text].filter((block) => block.length > 0)
  const text = blocks.join("\n\n")
  record.projectFacts = {
    version: 1,
    key: deps.key.key,
    ids: [...(globalRender?.ids ?? []), ...projectRender.ids],
    rendered: text,
    tokens: (globalRender?.tokens ?? 0) + projectRender.tokens,
    at: now(),
  }
  return text
}

/**
 * Fold the newest completed turn's observed tool outcomes into the project.
 *
 * The newest turn is the live one and is skipped. Only one previous turn is
 * folded per pass and there is no backfill: a turn that left the window before
 * it could be folded is history, not evidence this pass can use.
 */
export async function foldProjectFacts(
  record: SessionRecord,
  messages: ReadonlyArray<Message>,
  deps: ProjectSessionDeps | undefined,
  sessionID: string,
  config: ResolvedConfig,
): Promise<void> {
  if (!config.projectFacts || deps === undefined) return

  const spans = turnSpans(messages)
  if (spans.length < 2) return
  const span = spans[spans.length - 2]
  if (span === undefined || record.factsFolded === span.id) return

  const slice = messages.slice(span.startIdx, span.endIdx + 1)
  const observations = mergeObservations(
    record.observations ?? [],
    extractObservations(slice, {
      sessionID,
      turnID: span.id,
      customTools: config.projectFactsTools,
    }),
  )
  const now = deps.now ?? (() => Date.now())
  const at = now()
  try {
    await deps.store.mutate(deps.key, (project) =>
      foldObservations(project, observations, {
        sessionID,
        turnID: span.id,
        now: at,
        except: PROJECT_FAMILIES_EXCEPT,
      }),
    )
  } catch (error) {
    // Leave the mark unset so the next pass can retry; the turn is still there.
    deps.warn?.("project facts could not be folded: " + messageOf(error))
    return
  }
  if (deps.globalStore !== undefined && deps.globalKey !== undefined) {
    try {
      await deps.globalStore.mutate(deps.globalKey, (global) =>
        foldObservations(global, observations, {
          sessionID,
          turnID: span.id,
          now: at,
          only: HOST_FAMILIES,
        }),
      )
    } catch (error) {
      // The project fold already landed, and the project record's seen key makes
      // the retry a no-op. Leave the turn unmarked so the global fold retries.
      deps.warn?.("host microskills could not be folded: " + messageOf(error))
      return
    }
  }
  record.observations = undefined
  record.factsFolded = span.id
}

/** The message from an unknown thrown value, without depending on its type. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
