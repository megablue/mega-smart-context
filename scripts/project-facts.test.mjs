/**
 * Track B tests: project keys, the project store, the fact lifecycle, the
 * learner's extraction/redaction and the rendered block.
 *
 * Run from the repo root: node scripts/project-facts.test.mjs
 */
import assert from "node:assert/strict"

import {
  FIRE_MIN_N,
  GAMMA,
  K_PROMOTE,
  MAX_FACTS,
  MAX_RETIRED,
  MAX_TOKENS,
  RETENTION_MS,
  applyEvidence,
  createFact,
  describeFacts,
  emptyLifecycle,
  factId,
  firingRate,
  forgetFact,
  isInjectable,
  lifecycleScore,
  markInjected,
  normalizeFact,
  pruneFacts,
  recordEvidence,
  renderFacts,
  retireFact,
  unforgetFact,
} from "../src/core/facts.ts"
import { parseLayer } from "../src/core/config.ts"
import { normalizeRecord } from "../src/core/state.ts"
import {
  PROJECT_RECORD_VERSION,
  ProjectStore,
  emptyProjectRecord,
  emptyToolUsage,
  globalProjectKey,
  normalizeProjectRoot,
  normalizeProjectRecord,
  projectKeyFor,
} from "../src/core/project.ts"
import {
  commandForm,
  extractObservations,
  foldObservations,
  mergeObservations,
  observationFromRun,
  redactText,
  signatureOf,
  toolOf,
} from "../src/core/facts-learn.ts"

const PROJECT = projectKeyFor({ directory: "C:/repo" })
const NOW = 1_000_000

function empty() {
  return emptyProjectRecord(PROJECT, NOW)
}

function add(record, draft, session, step, extra = {}) {
  return applyEvidence(
    record,
    draft,
    {
      kind: "confirm",
      session,
      step,
      exercised: extra.exercised ?? true,
      fired: extra.fired ?? true,
      files: extra.files ?? [],
    },
    { now: NOW + step },
  )
}

function promote(record, draft, sessionPrefix = "s", count = K_PROMOTE) {
  let outcome
  for (let index = 0; index < count; index += 1) {
    outcome = add(record, draft, sessionPrefix + index, index + 1)
  }
  return outcome
}

function shellMessages(id, command, value) {
  return [
    {
      role: "assistant",
      content: [{ type: "tool-call", id, name: "shell", input: { command } }],
    },
    {
      role: "tool",
      content: [
        {
          type: "tool-result",
          id,
          name: "shell",
          result: { type: "text", value },
        },
      ],
    },
  ]
}

function runMessages(id, command, output) {
  return [
    {
      role: "assistant",
      content: [{ type: "tool-call", id, name: "run", input: { command } }],
    },
    {
      role: "tool",
      content: [
        {
          type: "tool-result",
          id,
          name: "run",
          result: { type: "json", value: output },
        },
      ],
    },
  ]
}

function customMessages(id, name, value) {
  return [
    {
      role: "assistant",
      content: [{ type: "tool-call", id, name, input: {} }],
    },
    {
      role: "tool",
      content: [
        {
          type: "tool-result",
          id,
          name,
          result: { type: "text", value },
        },
      ],
    },
  ]
}

function executeMessages(id, code, value) {
  return [
    {
      role: "assistant",
      content: [{ type: "tool-call", id, name: "execute", input: { code } }],
    },
    {
      role: "tool",
      content: [
        {
          type: "tool-result",
          id,
          name: "execute",
          result: { type: "json", value },
        },
      ],
    },
  ]
}

const TEMPLATE_FAILURE = [
  "const output = await tools.run({",
  "  command: \`Get-ChildItem -Path .\`,",
  "})",
].join("\n")

const PS1_SUCCESS =
  'await tools.run({ command: "powershell -NoProfile -ExecutionPolicy Bypass -File ./repair.ps1" })'

function observationsFor(sessionID, command, value) {
  return extractObservations(shellMessages(sessionID + "-call", command, value), { sessionID })
}

class MemoryStorage {
  constructor() {
    this.map = new Map()
  }
  async get(key) {
    return this.map.get(key)
  }
  async set(key, value) {
    this.map.set(key, value)
  }
  async remove(key) {
    this.map.delete(key)
  }
}

let passed = 0
let failed = 0
async function test(name, fn) {
  try {
    await fn()
    passed += 1
    console.log("ok - " + name)
  } catch (error) {
    failed += 1
    console.error("not ok - " + name)
    console.error(error)
  }
}

// ---------------------------------------------------------------------------
// Project key
// ---------------------------------------------------------------------------

await test("project key normalizes drive case and separators", () => {
  const a = projectKeyFor({ directory: "C:\\Repo\\Packages\\App" })
  const b = projectKeyFor({ directory: "c:/repo/packages/app/" })
  assert.equal(a.key, "c:/repo/packages/app")
  assert.equal(a.key, b.key)
  assert.equal(a.hash, b.hash)
  assert.equal(a.storageKey, b.storageKey)
  assert.match(a.storageKey, /^project\/[0-9a-f]{64}$/u)
  assert.equal(normalizeProjectRoot("C:\\Repo\\..\\Other"), "c:/other")
  assert.equal(normalizeProjectRoot("//Server/Share/Repo"), "//server/share/repo")
})

await test("a worktree shares the git root key", () => {
  const worktree = projectKeyFor({
    directory: "C:/Repo/.worktrees/feature",
    gitRoot: "C:\\Repo",
  })
  const root = projectKeyFor({ directory: "C:/Repo" })
  assert.equal(worktree.key, root.key)
  assert.equal(worktree.hash, root.hash)
  assert.equal(worktree.source, "git")
  assert.equal(root.source, "directory")
  const other = projectKeyFor({ directory: "D:/Repo" })
  assert.notEqual(other.hash, root.hash)
})

// ---------------------------------------------------------------------------
// Project record and store
// ---------------------------------------------------------------------------

await test("the project record carries the documented JSON shape", () => {
  const record = empty()
  assert.deepEqual(Object.keys(record).sort(), [
    "candidates",
    "createdAt",
    "envelope",
    "facts",
    "key",
    "retired",
    "root",
    "toolUsage",
    "updatedAt",
    "version",
  ])
  assert.equal(record.version, PROJECT_RECORD_VERSION)
  assert.equal(record.key, "c:/repo")
  assert.deepEqual(record.facts, {})
  assert.deepEqual(record.envelope.seen, [])
})

await test("the store merges independent mutations", async () => {
  const storage = new MemoryStorage()
  let clock = 10_000
  const store = new ProjectStore(storage, { now: () => ++clock })
  await store.mutate(PROJECT, (record) => {
    record.toolUsage.shell = { ...emptyToolUsage(), calls: 2, ok: 1, failed: 1 }
  })
  await store.mutate(PROJECT, (record) => {
    record.envelope.sessions = 2
  })
  const loaded = await store.load(PROJECT, { fresh: true })
  assert.deepEqual(loaded.toolUsage.shell, { ...emptyToolUsage(), calls: 2, ok: 1, failed: 1 })
  assert.equal(loaded.envelope.sessions, 2)
})

await test("a stale save is refused and the stored record wins", async () => {
  const storage = new MemoryStorage()
  let clock = 20_000
  const a = new ProjectStore(storage, { now: () => ++clock })
  const b = new ProjectStore(storage, { now: () => ++clock })
  const base = await a.load(PROJECT)
  const stale = await b.load(PROJECT)
  base.envelope.step = 7
  assert.equal(await a.save(PROJECT, base), true)
  stale.envelope.step = 99
  assert.equal(await b.save(PROJECT, stale), false)
  const stored = await a.load(PROJECT, { fresh: true })
  assert.equal(stored.envelope.step, 7)
  assert.equal((await b.load(PROJECT)).envelope.step, 7)
})

await test("mutate retries once on a concurrent write", async () => {
  const storage = new MemoryStorage()
  let clock = 30_000
  const a = new ProjectStore(storage, { now: () => ++clock })
  const b = new ProjectStore(storage, { now: () => ++clock })
  const base = await b.load(PROJECT)
  base.envelope.sessions = 10
  await b.save(PROJECT, base)

  let raced = false
  const result = await b.mutate(PROJECT, async (record) => {
    if (!raced) {
      raced = true
      const other = await a.load(PROJECT, { fresh: true })
      other.envelope.sessions += 5
      assert.equal(await a.save(PROJECT, other), true)
    }
    record.envelope.sessions += 1
    return record.envelope.sessions
  })
  assert.equal(result, 16)
  const stored = await a.load(PROJECT, { fresh: true })
  assert.equal(stored.envelope.sessions, 16)
})

await test("normalizeProjectRecord drops malformed facts and keeps counts", () => {
  const record = normalizeProjectRecord(
    {
      version: 99,
      facts: { bad: { nope: true }, good: createFact({ family: "absent_tool", params: { tool: "x" } }, NOW) },
      candidates: {},
      retired: {},
      toolUsage: { shell: { ...emptyToolUsage(), calls: 3, ok: 2, failed: 1 } },
      envelope: { step: 4, sessions: 2, seen: ["a", "b"] },
      createdAt: 5,
      updatedAt: 6,
    },
    PROJECT,
    NOW,
  )
  assert.equal(record.version, PROJECT_RECORD_VERSION)
  assert.equal(Object.keys(record.facts).length, 1)
  assert.deepEqual(record.toolUsage.shell, { ...emptyToolUsage(), calls: 3, ok: 2, failed: 1 })
  assert.equal(record.envelope.step, 4)
  assert.deepEqual(record.envelope.seen, ["a", "b"])
})

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

await test("K=3 confirmations across separate sessions promote a candidate", () => {
  const record = empty()
  const draft = { family: "absent_tool", params: { tool: "mytool" }, high: true }
  const id = factId("absent_tool", { tool: "mytool" })

  add(record, draft, "s1", 1)
  add(record, draft, "s1", 2)
  assert.ok(record.candidates[id])
  assert.equal(record.candidates[id].lifecycle.confirms.length, 1, "same session counts once")
  assert.equal(record.facts[id], undefined)

  add(record, draft, "s2", 3)
  assert.equal(record.candidates[id].lifecycle.confirms.length, 2)
  add(record, draft, "s3", 4)
  assert.equal(record.facts[id].lifecycle.state, "ACTIVE")
  assert.equal(record.candidates[id], undefined)
  assert.equal(record.facts[id].lifecycle.confirms.length, 3)
})

await test("the fire gate holds an ACTIVE fact back until four exercises", () => {
  const record = empty()
  const draft = { family: "absent_tool", params: { tool: "gated" }, high: true }
  const id = factId("absent_tool", { tool: "gated" })
  for (let index = 0; index < K_PROMOTE; index += 1) {
    add(record, draft, "promote-" + index, index + 1, { exercised: false })
  }
  assert.equal(record.facts[id].lifecycle.state, "ACTIVE")
  assert.equal(isInjectable(record.facts[id].lifecycle), false)
  assert.equal(renderFacts(record).text, "")

  add(record, draft, "gate-1", 4)
  add(record, draft, "gate-2", 5, { fired: false })
  add(record, draft, "gate-3", 6, { fired: false })
  assert.equal(record.facts[id].lifecycle.fireDen, FIRE_MIN_N - 1)
  assert.equal(isInjectable(record.facts[id].lifecycle), false)

  add(record, draft, "gate-4", 7, { fired: false })
  assert.equal(record.facts[id].lifecycle.fireDen, FIRE_MIN_N)
  assert.equal(firingRate(record.facts[id].lifecycle), 0.25)
  assert.equal(isInjectable(record.facts[id].lifecycle), false)

  add(record, draft, "gate-5", 8)
  add(record, draft, "gate-6", 9)
  assert.ok(firingRate(record.facts[id].lifecycle) >= 0.4)
  assert.equal(isInjectable(record.facts[id].lifecycle), true)
  assert.ok(renderFacts(record).text.includes(id))
})

await test("recency decay lowers the score and a later contradiction retires a non-high fact", () => {
  const lifecycle = emptyLifecycle(false)
  recordEvidence(lifecycle, { kind: "confirm", session: "s1", step: 1, fired: true })
  recordEvidence(lifecycle, { kind: "confirm", session: "s2", step: 2, fired: true })
  recordEvidence(lifecycle, { kind: "confirm", session: "s3", step: 3, fired: true })
  const early = lifecycleScore(lifecycle, 3)
  const late = lifecycleScore(lifecycle, 20)
  assert.ok(late < early)
  assert.ok(late > 0)
  assert.equal(GAMMA, 0.8)

  const record = empty()
  const draft = { family: "empty_probe", params: { probe: "git remote" }, high: false }
  promote(record, draft)
  const fact = Object.values(record.facts)[0]
  assert.equal(fact.lifecycle.high, false)
  applyEvidence(
    record,
    draft,
    { kind: "contradict", session: "late", step: 100, exercised: true, fired: false },
    { now: NOW + 100 },
  )
  assert.ok(record.retired[fact.id])
  assert.equal(record.facts[fact.id], undefined)
})

await test("a high-stakes contradiction retires at once", () => {
  const record = empty()
  const draft = { family: "absent_tool", params: { tool: "gone" }, high: true }
  promote(record, draft)
  const id = factId("absent_tool", { tool: "gone" })
  assert.equal(record.facts[id].lifecycle.state, "ACTIVE")
  applyEvidence(
    record,
    draft,
    { kind: "contradict", session: "works-now", step: 10, exercised: true, fired: false },
    { now: NOW + 10 },
  )
  assert.equal(record.facts[id], undefined)
  assert.equal(record.retired[id].reason, "contradiction")
  assert.equal(renderFacts(record).text, "")
})

await test("forget hides a fact, blocks re-learning and unforget restores it", () => {
  const record = empty()
  const draft = { family: "absent_tool", params: { tool: "private-tool" }, high: true }
  promote(record, draft)
  const id = factId("absent_tool", { tool: "private-tool" })
  add(record, draft, "before-forget-gate", 4)
  assert.equal(renderFacts(record).ids.includes(id), true)

  assert.equal(forgetFact(record, id, NOW + 50), true)
  assert.equal(record.facts[id], undefined)
  assert.equal(record.retired[id].reason, "forgotten")
  assert.equal(renderFacts(record).text, "")

  const outcome = add(record, draft, "after-forget", 20)
  assert.equal(outcome.action, "skipped")
  assert.equal(record.facts[id], undefined)
  assert.equal(record.candidates[id], undefined)

  assert.equal(unforgetFact(record, id, NOW + 60), true)
  assert.ok(record.facts[id])
  assert.equal(renderFacts(record).ids.includes(id), true)
})

await test("stale candidates and an over-cap retired map are pruned", () => {
  const record = empty()
  add(record, { family: "absent_tool", params: { tool: "stale" } }, "old", 1)
  const stale = Object.values(record.candidates)[0]
  assert.ok(stale)
  assert.deepEqual(pruneFacts(record, NOW + RETENTION_MS + 2), { candidates: 1, retired: 0 })
  assert.equal(Object.keys(record.candidates).length, 0)

  for (let index = 0; index < MAX_RETIRED + 8; index += 1) {
    const fact = createFact({ family: "absent_tool", params: { tool: "retired-" + index } }, NOW + index)
    fact.lifecycle.state = "ACTIVE"
    record.facts[fact.id] = fact
    assert.equal(retireFact(record, fact.id, "contradiction", { now: NOW + index }), true)
  }
  assert.ok(Object.keys(record.retired).length > MAX_RETIRED)
  pruneFacts(record, NOW + 100)
  assert.equal(Object.keys(record.retired).length, MAX_RETIRED)
})

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

await test("render is stable across passes and insertion order", () => {
  const drafts = [
    { family: "absent_tool", params: { tool: "alpha" }, high: true },
    { family: "absent_tool", params: { tool: "beta" }, high: true },
  ]
  const first = empty()
  for (const draft of drafts) {
    promote(first, draft, draft.params.tool + "-")
    add(first, draft, draft.params.tool + "-gate", 4)
  }
  const second = empty()
  for (const draft of [...drafts].reverse()) {
    promote(second, draft, draft.params.tool + "-")
    add(second, draft, draft.params.tool + "-gate", 4)
  }
  const one = renderFacts(first)
  const again = renderFacts(first)
  const other = renderFacts(second)
  assert.equal(one.text, again.text)
  assert.equal(one.text, other.text)
  assert.equal(one.ids.length, 2)
  assert.ok(one.ids[0] < one.ids[1], "deterministic id order")
  assert.equal(markInjected(first, one.ids), 2)
  assert.equal(first.facts[one.ids[0]].injected, 1)
})

await test("the render cap is four facts and 150 estimated tokens, hard", () => {
  const record = empty()
  for (let index = 0; index < 8; index += 1) {
    const draft = { family: "absent_tool", params: { tool: "cap-tool-" + index }, high: true }
    for (let step = 0; step < 4; step += 1) {
      add(record, draft, "cap-" + index + "-" + step, step + 1)
    }
  }
  const rendered = renderFacts(record)
  assert.equal(rendered.ids.length, MAX_FACTS)
  assert.ok(rendered.tokens <= MAX_TOKENS)
  assert.ok(rendered.chars <= MAX_TOKENS * 4)
  assert.equal(rendered.text.split("\n").length, MAX_FACTS + 1)

  const long = empty()
  for (let index = 0; index < 3; index += 1) {
    const draft = {
      family: "form_repair",
      params: {
        failed: "first-command-" + "a".repeat(80) + "-" + index,
        worked: "second-command-" + "b".repeat(80) + "-" + index,
        error: "non-zero exit",
      },
      high: false,
    }
    for (let step = 0; step < 4; step += 1) {
      add(long, draft, "long-" + index + "-" + step, step + 1)
    }
  }
  const capped = renderFacts(long)
  assert.ok(capped.ids.length >= 1)
  assert.ok(capped.ids.length <= MAX_FACTS)
  assert.ok(capped.tokens <= MAX_TOKENS)
  assert.ok(capped.chars <= MAX_TOKENS * 4)
  const override = renderFacts(long, { maxFacts: 99, maxTokens: 999 })
  assert.ok(override.ids.length <= MAX_FACTS)
  assert.ok(override.tokens <= MAX_TOKENS)
})

await test("describeFacts reports evidence and injectability", () => {
  const record = empty()
  const draft = { family: "absent_tool", params: { tool: "describe-me" } }
  promote(record, draft)
  const rows = describeFacts(record)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].confirms, 3)
  assert.equal(rows[0].state, "ACTIVE")
  assert.equal(rows[0].fireDen, 3)
  assert.equal(rows[0].injectable, false)
})

// ---------------------------------------------------------------------------
// Privacy
// ---------------------------------------------------------------------------

await test("redaction removes secrets, credentials and home paths", () => {
  const raw = [
    "API_KEY=sk-abcdef1234567890",
    "password=hunter2",
    "https://user:pass@example.com/path?token=abcd1234",
    "C:\\Users\\mega\\project\\file.txt",
    "Authorization: Bearer abcdefghijklmnop",
    "ghp_abcdefghijklmnopqrstuvwxyz0123456789",
  ].join(" ")
  const clean = redactText(raw)
  for (const secret of ["sk-abcdef", "hunter2", "user:pass", "abcd1234", "mega", "abcdefghijklmnop", "ghp_"]) {
    assert.equal(clean.includes(secret), false, "still contains " + secret)
  }
  assert.ok(clean.includes("<redacted>"))
  assert.ok(clean.includes("<home>"))
})

await test("extraction parses a signature but never stores raw output", () => {
  const observations = observationsFor("privacy", "deploy --token sk-abcdef1234567890", {
    output: "TOP-SECRET-OUTPUT-1234567890\ncommand not found: deploy",
    exitCode: 127,
  })
  assert.equal(observations.length, 1)
  assert.equal(observations[0].signature, "command not found")
  assert.equal(observations[0].ok, false)
  assert.equal(observations[0].exitCode, 127)
  assert.equal(JSON.stringify(observations).includes("TOP-SECRET"), false)
  assert.equal(observations[0].command.includes("sk-"), false)

  const record = empty()
  const result = foldObservations(record, observations, { sessionID: "privacy", turnID: "t1", now: NOW })
  assert.equal(result.factIds.length, 1)
  assert.equal(result.factIds[0], "absent_tool:deploy")
  const stored = JSON.stringify(record)
  assert.equal(stored.includes("TOP-SECRET"), false)
  assert.equal(stored.includes("sk-abcdef"), false)
  assert.equal(Object.values(record.candidates)[0].params.tool, "deploy")
})

await test("a run result is a shell observation, not an unknown tool", () => {
  const observations = extractObservations(
    runMessages("run-1", "npm test", {
      output: "1 failing",
      exitCode: 1,
      wallTimeSeconds: 0.4,
      state: "failed",
    }),
    { sessionID: "run" },
  )
  assert.equal(observations.length, 1)
  assert.equal(observations[0].command, "npm test")
  assert.equal(observations[0].exitCode, 1)
  assert.equal(observations[0].ok, false)
})

await test("a run state decides the outcome when the exit code is null", () => {
  const failed = extractObservations(
    runMessages("run-2", "npm test", { output: "boom", exitCode: null, wallTimeSeconds: 0, state: "failed" }),
    { sessionID: "run" },
  )
  assert.equal(failed[0].ok, false)
  const completed = extractObservations(
    runMessages("run-3", "npm test", { output: "ok", exitCode: null, wallTimeSeconds: 0, state: "completed" }),
    { sessionID: "run" },
  )
  assert.equal(completed[0].ok, true)
})

await test("a running job is not folded as evidence", () => {
  const observations = extractObservations(
    runMessages("run-4", "npm run dev", {
      output: "",
      exitCode: null,
      wallTimeSeconds: 0,
      state: "running",
      jobID: "job-1",
    }),
    { sessionID: "run" },
  )
  assert.equal(observations.length, 0)
})

await test("a run failure teaches an absent tool like the shell did", () => {
  const record = empty()
  const observations = extractObservations(
    runMessages("run-5", "deploy --token sk-abcdef1234567890", {
      output: "command not found: deploy",
      exitCode: 127,
      wallTimeSeconds: 0.1,
      state: "failed",
    }),
    { sessionID: "run" },
  )
  const result = foldObservations(record, observations, { sessionID: "run", turnID: "t1", now: NOW })
  assert.deepEqual(result.factIds, ["absent_tool:deploy"])
})

// ---------------------------------------------------------------------------
// Observation folding
// ---------------------------------------------------------------------------

await test("a shell failure becomes a candidate and three sessions promote it", () => {
  const record = empty()
  let step = 0
  for (const session of ["one", "two", "three"]) {
    step += 1
    const observations = observationsFor(session, "mytool status", {
      output: "command not found: mytool",
      exitCode: 127,
    })
    foldObservations(record, observations, { sessionID: session, turnID: "t1", step, now: NOW + step })
  }
  const id = factId("absent_tool", { tool: "mytool" })
  assert.ok(record.facts[id])
  assert.equal(record.facts[id].lifecycle.confirms.length, 3)
  assert.equal(record.facts[id].lifecycle.fireDen, 3)
  assert.equal(renderFacts(record).text, "")

  foldObservations(
    record,
    observationsFor("four", "mytool status", { output: "command not found: mytool", exitCode: 127 }),
    { sessionID: "four", turnID: "t1", step: 4, now: NOW + 4 },
  )
  assert.equal(record.facts[id].lifecycle.fireDen, 4)
  assert.ok(renderFacts(record).text.includes(id))

  const before = JSON.stringify(record)
  const duplicate = foldObservations(
    record,
    observationsFor("four", "mytool status", { output: "command not found: mytool", exitCode: 127 }),
    { sessionID: "four", turnID: "t1", step: 5, now: NOW + 5 },
  )
  assert.equal(duplicate.duplicate, true)
  assert.equal(JSON.stringify(record), before)
})

await test("a working tool contradicts an absent-tool fact and retires it", () => {
  const record = empty()
  for (let step = 1; step <= 3; step += 1) {
    foldObservations(
      record,
      observationsFor("missing-" + step, "mytool status", { output: "command not found: mytool", exitCode: 127 }),
      { sessionID: "missing-" + step, turnID: "t1", step, now: NOW + step },
    )
  }
  const id = factId("absent_tool", { tool: "mytool" })
  assert.ok(record.facts[id])

  const result = foldObservations(
    record,
    observationsFor("working", "mytool status", { output: "ok", exitCode: 0 }),
    { sessionID: "working", turnID: "t1", step: 4, now: NOW + 4 },
  )
  assert.equal(result.retired, 1)
  assert.equal(record.facts[id], undefined)
  assert.equal(record.retired[id].reason, "contradiction")
})

await test("an empty git probe is a candidate; an empty echo is not", () => {
  const record = empty()
  foldObservations(
    record,
    observationsFor("probe", "git remote", { output: "", exitCode: 0 }),
    { sessionID: "probe", turnID: "t1", now: NOW },
  )
  const id = factId("empty_probe", { probe: "git remote" })
  assert.ok(record.candidates[id])

  const noise = empty()
  foldObservations(
    noise,
    observationsFor("noise", "echo -n", { output: "", exitCode: 0 }),
    { sessionID: "noise", turnID: "t1", now: NOW },
  )
  assert.equal(Object.keys(noise.candidates).length, 0)
})

await test("a later working form repairs the failed form", () => {
  const record = empty()
  const messages = [
    ...shellMessages("repair-1", "npm test", { output: "not found: vitest", exitCode: 1 }),
    ...shellMessages("repair-2", "npm test -- --run", { output: "ok", exitCode: 0 }),
  ]
  const observations = extractObservations(messages, { sessionID: "repair" })
  foldObservations(record, observations, { sessionID: "repair", turnID: "t1", now: NOW })
  const id = factId("form_repair", {
    failed: "npm test",
    worked: "npm test -- --run",
    error: "non-zero exit",
  })
  assert.ok(record.candidates[id], JSON.stringify(Object.keys(record.candidates)))
  assert.equal(record.candidates[id].params.failed, "npm test")
  assert.equal(record.candidates[id].params.worked, "npm test -- --run")
  assert.equal(commandForm("npm test -- --run"), commandForm("npm test"))
  assert.equal(toolOf("C:\\bin\\mytool.exe status"), "mytool.exe")
})

await test("facts folding leaves tool usage to the usage fold", () => {
  const record = empty()
  const observations = observationsFor("usage", "echo hi", { output: "hi", exitCode: 0 })
  foldObservations(record, observations, { sessionID: "usage", turnID: "t1", now: NOW })
  foldObservations(record, observations, { sessionID: "usage", turnID: "t1", now: NOW })
  assert.deepEqual(record.toolUsage, {})
})

await test("lifecycle normalization accepts a stored fact and rejects a malformed one", () => {
  const fact = createFact({ family: "absent_tool", params: { tool: "normalized" } }, NOW)
  const normalized = normalizeFact(fact)
  assert.ok(normalized)
  assert.equal(normalized.id, fact.id)
  assert.equal(normalizeFact({ id: "x", family: "nope" }), undefined)
  assert.equal(normalizeFact(null), undefined)
  assert.equal(signatureOf("bash: foo: not found"), "command not found")
})

await test("observationFromRun maps a failed run to a shell observation", () => {
  const observation = observationFromRun(
    {
      command: "deploy --token sk-abcdef1234567890",
      output: "command not found: deploy",
      exitCode: 127,
      state: "failed",
      wallTimeSeconds: 0.1,
    },
    "run",
  )
  assert.ok(observation)
  assert.equal(observation.tool, "run")
  assert.equal(observation.command.includes("deploy"), true)
  assert.equal(observation.command.includes("sk-abcdef"), false)
  assert.equal(observation.exitCode, 127)
  assert.equal(observation.signature, "command not found")
  assert.equal(observation.ok, false)
})

await test("three run failures promote an absent_tool fact", () => {
  const record = empty()
  const base = observationFromRun(
    { command: "deploy", output: "command not found: deploy", exitCode: 127, state: "failed", wallTimeSeconds: 0 },
    "run",
  )
  assert.ok(base)
  for (const [index, session] of ["one", "two", "three"].entries()) {
    foldObservations(
      record,
      [{ ...base, sessionID: session, turnID: "run-" + index, order: index + 1 }],
      { sessionID: session, turnID: "run-" + index, now: NOW + index },
    )
  }
  assert.ok(record.facts[factId("absent_tool", { tool: "deploy" })])
})

await test("a failed smart_context call becomes a tool_error fact and a success contradicts it", () => {
  const record = empty()
  for (const [index, session] of ["one", "two", "three"].entries()) {
    const observations = extractObservations(
      customMessages("custom-" + index, "smart_context", "patch: Expected object"),
      { sessionID: session, customTools: ["smart_context"] },
    )
    assert.equal(observations.length, 1)
    assert.equal(observations[0].tool, "smart_context")
    assert.equal(observations[0].command, undefined)
    assert.equal(observations[0].ok, false)
    assert.equal(observations[0].signature, "rejected")
    foldObservations(record, observations, { sessionID: session, turnID: "custom-" + index, now: NOW + index })
  }
  const id = factId("tool_error", { tool: "smart_context", signature: "rejected" })
  assert.ok(record.facts[id])
  assert.equal(record.facts[id].lifecycle.confirms.length, 3)
  const success = extractObservations(
    customMessages("custom-ok", "smart_context", "patch applied"),
    { sessionID: "four", customTools: ["smart_context"] },
  )
  assert.equal(success[0].ok, true)
  foldObservations(record, success, { sessionID: "four", turnID: "custom-ok", now: NOW + 4 })
  assert.ok(record.retired[id] !== undefined || record.facts[id].lifecycle.contradictions.length === 1)
})

await test("mergeObservations dedupes by callID and caps at 128", () => {
  const first = {
    sessionID: "s",
    callID: "a",
    tool: "run",
    command: "npm test",
    exitCode: 1,
    signature: "non-zero exit",
    ok: false,
    order: 1,
  }
  const second = { ...first, ok: true, exitCode: 0, signature: undefined, order: 2 }
  const merged = mergeObservations([first], [second])
  assert.equal(merged.length, 1)
  assert.equal(merged[0].ok, true)
  const many = Array.from({ length: 130 }, (_, index) => ({
    sessionID: "s",
    callID: "c" + index,
    tool: "run",
    command: "echo " + index,
    ok: true,
    order: index,
  }))
  const capped = mergeObservations([], many)
  assert.equal(capped.length, 128)
  assert.equal(capped[0].callID, "c2")
  assert.equal(capped[127].callID, "c129")
})

await test("normalizeRecord keeps valid observations and drops malformed ones", () => {
  const valid = {
    sessionID: "s",
    tool: "run",
    command: "npm test",
    exitCode: 1,
    signature: "non-zero exit",
    ok: false,
    order: 1,
  }
  const record = normalizeRecord(
    {
      version: 1,
      observations: [
        valid,
        null,
        { tool: "run", ok: true, order: 2 },
        { sessionID: "s", tool: "run", ok: true, order: "two" },
        "not an observation",
      ],
    },
    NOW,
  )
  assert.equal(record.observations.length, 1)
  assert.equal(record.observations[0].command, "npm test")
  assert.equal(normalizeRecord({ observations: "nope" }, NOW).observations, undefined)
})

await test("parseLayer accepts projectFactsTools, trims, dedupes and rejects a non-array", () => {
  const parsed = parseLayer({ projectFactsTools: [" smart_context ", "gortex", "smart_context"] }, "test")
  assert.deepEqual(parsed.projectFactsTools, ["smart_context", "gortex"])
  assert.throws(() => parseLayer({ projectFactsTools: "smart_context" }, "test"), /must be an array/)
  assert.throws(() => parseLayer({ projectFactsTools: [""] }, "test"), /empty name/)
  assert.throws(
    () => parseLayer({ projectFactsTools: Array.from({ length: 9 }, (_, index) => "t" + index) }, "test"),
    /at most 8/,
  )
})
await test("script errors get script signatures and unknown symbol is not swallowed", () => {
  assert.equal(signatureOf("SyntaxError: Unexpected token '}'"), "script syntax")
  assert.equal(signatureOf("Unexpected end of input"), "script syntax")
  assert.equal(signatureOf("ReferenceError: foo is not defined"), "script reference")
  assert.equal(signatureOf("Cannot read properties of undefined (reading 'x')"), "script reference")
  assert.equal(signatureOf("Unknown symbol: Foo"), "unknown symbol")
})

await test("execute observations carry a canonical code form and intent", () => {
  const failed = extractObservations(
    executeMessages("e1", TEMPLATE_FAILURE, {
      state: "failed",
      output: "SyntaxError: Unexpected token '}'",
    }),
    { sessionID: "s1" },
  )
  assert.equal(failed.length, 1)
  assert.equal(failed[0].tool, "execute")
  assert.equal(failed[0].command, undefined)
  assert.equal(failed[0].codeForm, "powershell-in-template-literal")
  assert.equal(failed[0].codeIntent, "powershell")
  assert.equal(failed[0].ok, false)
  assert.equal(failed[0].signature, "script syntax")

  const worked = extractObservations(
    executeMessages("e2", PS1_SUCCESS, { state: "completed", output: "ok" }),
    { sessionID: "s1" },
  )
  assert.equal(worked.length, 1)
  assert.equal(worked[0].codeForm, "powershell-file")
  assert.equal(worked[0].codeIntent, "powershell")
  assert.equal(worked[0].ok, true)

  const plain = extractObservations(
    executeMessages("e3", "await tools.read({ path: 'x' })", { state: "completed", output: "ok" }),
    { sessionID: "s1" },
  )
  assert.equal(plain.length, 0)
})

await test("a failed template literal and a later .ps1 file teach code_repair", () => {
  const global = emptyProjectRecord(globalProjectKey("host:test"), NOW)
  const messages = [
    ...executeMessages("c1", TEMPLATE_FAILURE, {
      state: "failed",
      output: "ReferenceError: tools is not defined",
    }),
    ...executeMessages("c2", PS1_SUCCESS, { state: "completed", output: "ok" }),
  ]
  const observations = extractObservations(messages, { sessionID: "s1", turnID: "t1" })
  assert.equal(observations.length, 2)
  const result = foldObservations(global, observations, {
    sessionID: "s1",
    turnID: "t1",
    now: NOW,
    only: new Set(["code_repair"]),
  })
  assert.equal(result.candidates, 1)
  const fact = Object.values(global.candidates)[0]
  assert.equal(fact.family, "code_repair")
  assert.equal(
    fact.claim,
    "PowerShell in an execute template literal fails here with a script reference error; a .ps1 file run with -File works.",
  )
})

await test("global folds learn code_repair while project folds exclude it", () => {
  const observations = extractObservations(
    [
      ...executeMessages("c1", TEMPLATE_FAILURE, {
        state: "failed",
        output: "SyntaxError: Unexpected token",
      }),
      ...executeMessages("c2", PS1_SUCCESS, { state: "completed", output: "ok" }),
    ],
    { sessionID: "s1", turnID: "t1" },
  )
  const global = emptyProjectRecord(globalProjectKey("host:test"), NOW)
  const project = emptyProjectRecord(PROJECT, NOW)
  foldObservations(global, observations, {
    sessionID: "s1",
    turnID: "t1",
    now: NOW,
    only: new Set(["code_repair"]),
  })
  foldObservations(project, observations, {
    sessionID: "s1",
    turnID: "t1",
    now: NOW,
    except: new Set(["code_repair"]),
  })
  const globalCode = Object.values(global.candidates).filter((fact) => fact.family === "code_repair")
  assert.equal(globalCode.length, 1)
  assert.equal(Object.values(project.candidates).some((fact) => fact.family === "code_repair"), false)
  assert.equal(Object.keys(project.facts).length + Object.keys(project.candidates).length, 0)
})

await test("a later failed template literal confirms and fires the code_repair fact", () => {
  const global = emptyProjectRecord(globalProjectKey("host:test"), NOW)
  const first = extractObservations(
    [
      ...executeMessages("c1", TEMPLATE_FAILURE, {
        state: "failed",
        output: "SyntaxError: Unexpected token",
      }),
      ...executeMessages("c2", PS1_SUCCESS, { state: "completed", output: "ok" }),
    ],
    { sessionID: "s1", turnID: "t1" },
  )
  foldObservations(global, first, {
    sessionID: "s1",
    turnID: "t1",
    now: NOW,
    only: new Set(["code_repair"]),
  })
  const id = Object.keys(global.candidates)[0]
  assert.ok(id)
  const again = extractObservations(
    executeMessages("c3", TEMPLATE_FAILURE, {
      state: "failed",
      output: "ReferenceError: x is not defined",
    }),
    { sessionID: "s2", turnID: "t2" },
  )
  foldObservations(global, again, {
    sessionID: "s2",
    turnID: "t2",
    now: NOW + 1,
    only: new Set(["code_repair"]),
  })
  const fact = global.candidates[id]
  assert.equal(fact.lifecycle.confirms.length, 2)
  assert.ok(fact.lifecycle.fireDen >= 1)
})

await test("globalProjectKey is stable and storage keys start with global/", () => {
  const key = globalProjectKey("host:test")
  assert.equal(key.key, "global:host:test")
  assert.equal(key.root, key.key)
  assert.equal(key.source, "global")
  assert.ok(key.storageKey.startsWith("global/"))
  assert.equal(key.storageKey, globalProjectKey("Host:TEST").storageKey)
  assert.equal(key.hash, globalProjectKey("host:test").hash)
})

await test("a promoted global code_repair fact renders under the host header", () => {
  const global = emptyProjectRecord(globalProjectKey("host:test"), NOW)
  promote(
    global,
    {
      family: "code_repair",
      params: {
        failed: "powershell-in-template-literal",
        worked: "powershell-file",
        error: "a script syntax error",
      },
      high: true,
    },
    "g",
    K_PROMOTE,
  )
  add(global, {
    family: "code_repair",
    params: {
      failed: "powershell-in-template-literal",
      worked: "powershell-file",
      error: "a script syntax error",
    },
    high: true,
  }, "g-gate", 4)
  const rendered = renderFacts(global, {
    header: "# Learned host microskills",
    maxFacts: 1,
    maxTokens: 80,
  })
  assert.ok(rendered.text.startsWith("# Learned host microskills"))
  assert.ok(
    rendered.text.includes(
      "PowerShell in an execute template literal fails here with a script syntax error; a .ps1 file run with -File works.",
    ),
  )
  assert.equal(rendered.ids.length, 1)
})

console.log("\n" + passed + " passed, " + failed + " failed")
if (failed > 0) process.exit(1)
