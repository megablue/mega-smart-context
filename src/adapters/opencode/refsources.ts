/**
 * The pointer sources this adapter can expand, built from `refSources`.
 *
 * The core stores a pointer and compares its cost; only the adapter knows how to
 * turn `page#section` into text. Three kinds ship:
 *
 * - `map` reads `docs/features/` (HTML first, Markdown fallback) - the file map.
 * - `gortex` asks the indexed graph through the `gortex` CLI, which prints the
 *   same payload the MCP server hands an agent ("so a shell script can explore
 *   the graph without a protocol").
 * - `command` runs a configured argv with `{page}`/`{section}` substituted, so a
 *   different repo-map tool needs no plugin release.
 *
 * Every failure is `undefined`, never a throw: a pointer that cannot be expanded
 * is still a valid note to the model, and a missing binary must not break the
 * turn. Nothing here is called from the context pass - only from an explicit
 * `smart_context { action:"ref" }` - so a slow daemon cannot delay a request.
 *
 * @module mega-smart-context/refsources
 */

import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { basename, resolve, sep } from "node:path"

import type { ResolvedConfig } from "../../core/config.ts"
import { extractHtmlSection, extractSection, pageCandidates } from "../../core/refs.ts"
import type { RefSourceConfig, RefSourcePort } from "../../core/types.ts"

/** Turn `gortex:<kind>:<value>` into its parts, or `undefined` for a foreign page. */
export function gortexSelector(page: string): { kind: "symbol" | "task" | "file" | "repo"; value: string } | undefined {
  const match = /^gortex:([a-z]+)(?::(.*))?$/i.exec(page.trim())
  if (match === null) return undefined
  const kind = match[1].toLowerCase()
  const value = (match[2] ?? "").trim()
  if (kind === "repo" || kind === "wakeup") return { kind: "repo", value: "" }
  if ((kind === "symbol" || kind === "task" || kind === "file") && value.length > 0) {
    return { kind, value }
  }
  // A bare `gortex:<name>` is the common case: a symbol.
  if (kind === "symbol" || kind === "task" || kind === "file") return undefined
  return value.length > 0 ? { kind: "symbol", value: page.trim().replace(/^gortex:/i, "") } : undefined
}

function readText(file: string): string | undefined {
  try {
    return readFileSync(file, "utf8")
  } catch {
    return undefined
  }
}

/** Strip a configured directory prefix so a page may be written either way. */
function stripDir(page: string, dir: string): string {
  const prefix = dir.replace(/\\/g, "/").replace(/\/+$/, "") + "/"
  const normal = page.replace(/\\/g, "/")
  return normal.startsWith(prefix) ? normal.slice(prefix.length) : normal
}

function pickSection(text: string, section: string, html: boolean): string | undefined {
  if (section === "*") return text
  return html ? extractHtmlSection(text, section) : extractSection(text, section)
}

function insideRoot(root: string, candidate: string): boolean {
  const base = resolve(root)
  const file = resolve(root, candidate)
  return file === base || file.startsWith(base + sep)
}

/**
 * Find a gortex binary once per source: configured, then `GORTEX_BIN`, then
 * `gortex` on PATH, then the default Windows install. A candidate is only
 * accepted when `version` exits cleanly, so a stale path in the config cannot
 * make every ref look broken.
 */
function findGortexBin(configured: string | undefined): string | undefined {
  const works = (candidate: string): boolean => {
    try {
      execFileSync(candidate, ["version"], {
        timeout: 4_000,
        windowsHide: true,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      })
      return true
    } catch {
      return false
    }
  }
  // An explicit binary (config or env) is authoritative: if it does not run, the
  // source is unavailable rather than quietly answered by a different install.
  if (configured !== undefined && configured.length > 0) return works(configured) ? configured : undefined
  const fromEnv = process.env.GORTEX_BIN
  if (fromEnv !== undefined && fromEnv.length > 0) return works(fromEnv) ? fromEnv : undefined
  const fallbacks = ["gortex"]
  if (process.platform === "win32") {
    const local = process.env.LOCALAPPDATA
    if (local !== undefined && local.length > 0) fallbacks.push(resolve(local, "Programs", "gortex", "gortex.exe"))
  }
  for (const candidate of fallbacks) if (works(candidate)) return candidate
  return undefined
}

/** Run one gortex query, returning stdout or `undefined` for any failure. */
function gortexRun(bin: string, args: string[], root: string, timeoutMs: number): string | undefined {
  try {
    const out = execFileSync(bin, args, {
      cwd: root,
      timeout: timeoutMs,
      windowsHide: true,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    })
    return out.trim().length > 0 ? out : undefined
  } catch {
    // Exit 75 is a repository the daemon is still loading; a timeout and a
    // missing daemon land here too. All of them are "not found this time".
    return undefined
  }
}

/** The feature map: `docs/features/<page>`, HTML first, Markdown second. */
export function createMapSource(id: string, config: RefSourceConfig): RefSourcePort {
  const dir = config.dir ?? "docs/features"
  return {
    id,
    priority: config.priority,
    async resolve(root, page, section) {
      const features = resolve(root, dir)
      for (const candidate of pageCandidates(stripDir(page, dir))) {
        const file = resolve(features, candidate)
        if (!insideRoot(features, candidate)) continue
        const text = readText(file)
        if (text === undefined) continue
        const found = pickSection(text, section, candidate.toLowerCase().endsWith(".html"))
        if (found !== undefined) return found
      }
      return undefined
    },
  }
}

/**
 * The indexed graph, through the CLI.
 *
 * `symbol` and `file` are exact; `task` returns a whole working set, so the
 * comparison against a gist is an upper bound rather than a section's true cost.
 * That is deliberate: the payload the model would otherwise paste is exactly
 * what is measured.
 */
export function createGortexSource(id: string, config: RefSourceConfig): RefSourcePort {
  const timeoutMs = config.timeoutMs ?? 5_000
  let cached: string | null | undefined
  const bin = (): string | undefined => {
    if (cached === undefined) cached = findGortexBin(config.bin) ?? null
    return cached ?? undefined
  }
  return {
    id,
    priority: config.priority,
    async resolve(root, page, section) {
      const selector = gortexSelector(page)
      if (selector === undefined) return undefined
      if (selector.kind === "file") {
        if (!insideRoot(root, selector.value)) return undefined
        const text = readText(resolve(root, selector.value))
        if (text === undefined) return undefined
        return pickSection(text, section, selector.value.toLowerCase().endsWith(".html"))
      }
      const exe = bin()
      if (exe === undefined) return undefined
      if (selector.kind === "repo") {
        return gortexRun(exe, ["wakeup", "--index", root], root, timeoutMs)
      }
      if (selector.kind === "symbol") {
        const direct = gortexRun(exe, ["node", selector.value, "--index", root], root, timeoutMs)
        if (direct !== undefined) return direct
        // Graph ids carry the repository name (`repo/src/file.ts::Symbol`). A
        // bare `src/file.ts::Symbol` is the shape a person writes, so one retry
        // with the repository prefix saves a round trip on a miss.
        const repo = basename(resolve(root))
        if (repo.length === 0 || selector.value.startsWith(repo + "/")) return undefined
        return gortexRun(exe, ["node", `${repo}/${selector.value}`, "--index", root], root, timeoutMs)
      }
      const out = gortexRun(exe, ["explore", selector.value, "--index", root, "-n", "2"], root, timeoutMs)
      if (out === undefined) return undefined
      return section === "*" ? out : extractSection(out, section)
    },
  }
}

/** Any repo-map tool: `argv` with `{page}` and `{section}` substituted. */
export function createCommandSource(id: string, config: RefSourceConfig): RefSourcePort {
  const argv = config.argv ?? []
  const timeoutMs = config.timeoutMs ?? 5_000
  return {
    id,
    priority: config.priority,
    async resolve(root, page, section) {
      if (argv.length === 0) return undefined
      const [program, ...rest] = argv
      const args = rest.map((arg) => arg.split("{page}").join(page).split("{section}").join(section))
      try {
        const out = execFileSync(program, args, {
          cwd: config.cwd === undefined ? root : resolve(root, config.cwd),
          timeout: timeoutMs,
          windowsHide: true,
          encoding: "utf8",
          maxBuffer: 8 * 1024 * 1024,
          stdio: ["ignore", "pipe", "ignore"],
        })
        return out.trim().length > 0 ? out : undefined
      } catch {
        return undefined
      }
    },
  }
}

/** Build every enabled source, in declaration order (selection sorts by priority). */
export function createRefSources(config: ResolvedConfig): RefSourcePort[] {
  const sources: RefSourcePort[] = []
  for (const [id, source] of Object.entries(config.refSources)) {
    if (!source.enabled) continue
    if (source.kind === "map") sources.push(createMapSource(id, source))
    else if (source.kind === "gortex") sources.push(createGortexSource(id, source))
    else sources.push(createCommandSource(id, source))
  }
  return sources
}
