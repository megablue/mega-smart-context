/**
 * The loop guard's pinning test.
 *
 * These are pure state-machine tests: no store, no host, no model call. The
 * payload seam is pinned separately in scripts/smoke.mjs.
 *
 * Run from the repo root: node scripts/loopguard.test.mjs
 */

import test from "node:test"
import assert from "node:assert/strict"

import {
  AGGRESSIVE_LOOP_GUARD_ENVELOPE,
  DEFAULT_LOOP_GUARD_ENVELOPE,
  LOOP_GUARD_MIN_SAMPLES,
  MAX_LOOP_GUARD_REDIRECT,
  MAX_LOOP_GUARD_SAMPLES,
  MAX_LOOP_GUARD_SIGNATURES,
  emptyLoopGuard,
  exitStatusCovers,
  loopGuardEnvelope,
  loopGuardGreen,
  normalizeLoopGuard,
  updateLoopGuard,
} from "../src/core/loopguard.ts"

function user(id, text = "work") {
  return { id, role: "user", content: [{ type: "text", text }] }
}

function assistant(id, text = "ok") {
  return { id, role: "assistant", content: [{ type: "text", text }] }
}

function call(id, callId, name, input) {
  return { id, role: "assistant", content: [{ type: "tool-call", id: callId, name, input }] }
}

function result(id, callId, name, value, extra = {}) {
  return {
    id,
    role: "tool",
    content: [{ type: "tool-result", id: callId, name, result: { type: "text", value }, ...extra }],
  }
}

function failing(id, callId, name, input, message = "Error: expected 2, got 3") {
  return [call(id, callId, name, input), result("r" + id, callId, name, message)]
}

function repeatedFailure(count, message = "Error: expected 2, got 3") {
  const messages = [user("u1", "fix the failing test")]
  for (let index = 0; index < count; index += 1) {
    messages.push(...failing("a" + index, "c" + index, "bash", { command: "npm test" }, message))
  }
  return messages
}

test("the same call and error three times redirects once and names the signature", () => {
  const messages = repeatedFailure(3)
  const first = updateLoopGuard(undefined, messages)
  assert.equal(first.state.redirected, true)
  assert.equal(first.reason, "repeat")
  assert.match(first.redirect, /^process check:/)
  assert.match(first.redirect, /npm test/)
  assert.match(first.redirect, /expected #, got #/)
  assert.match(first.redirect, /envelope 20/)

  const same = updateLoopGuard(first.state, messages)
  assert.equal(same.redirect, first.redirect, "a repeated pass renders the same redirect")
  assert.equal(same.state.redirected, true)

  const longer = [...messages, ...failing("a3", "c3", "bash", { command: "npm test" })]
  const after = updateLoopGuard(first.state, longer)
  assert.equal(after.redirect, first.redirect, "a later call keeps the one redirect")
  assert.equal(after.redirect.match(/process check:/g).length, 1, "there is exactly one redirect line")
})

test("a green turn never redirects, even after a repeated failure", () => {
  const messages = [
    user("u1", "fix the failing test"),
    ...failing("a1", "c1", "bash", { command: "npm test" }),
    ...failing("a2", "c2", "bash", { command: "npm test" }),
    ...failing("a3", "c3", "bash", { command: "npm test" }),
    call("a4", "c4", "bash", { command: "npm test" }),
    result("r4", "c4", "bash", "ok 12 tests passed"),
  ]
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.redirect, undefined)
  assert.equal(decision.state.redirected, false)
  assert.equal(loopGuardGreen(decision.state), true)
})

test("a normal ten-call turn produces no redirect", () => {
  const messages = [user("u1", "read the files")]
  for (let index = 0; index < 10; index += 1) {
    messages.push(call("a" + index, "c" + index, "read", { path: "src/file-" + index + ".ts" }))
    messages.push(result("r" + index, "c" + index, "read", "contents"))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.redirect, undefined)
  assert.equal(decision.state.calls, 10)
})

test("a new user turn resets the counters and drops the old redirect", () => {
  const messages = repeatedFailure(3)
  const first = updateLoopGuard(undefined, messages)
  assert.equal(first.state.redirected, true)

  const next = [...messages, user("u2", "now do something else"), call("a4", "c4", "read", { path: "README.md" }), result("r4", "c4", "read", "text")]
  const second = updateLoopGuard(first.state, next)
  assert.equal(second.redirect, undefined)
  assert.equal(second.state.turn, "u2")
  assert.equal(second.state.calls, 1)
  assert.equal(second.state.failures, 0)
  assert.equal(second.state.redirected, false)
  assert.equal(second.state.repeated, 0)
})

test("repeated failures in an old completed turn never redirect the new turn", () => {
  const messages = [
    ...repeatedFailure(5),
    user("u2", "a fresh request"),
    call("a20", "c20", "read", { path: "README.md" }),
    result("r20", "c20", "read", "text"),
  ]
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.redirect, undefined)
  assert.equal(decision.state.turn, "u2")
  assert.equal(decision.state.calls, 1)
  assert.equal(decision.state.failures, 0)
})

test("five failures without a verification redirect after eight calls", () => {
  const messages = [user("u1", "try things")]
  for (let index = 0; index < 5; index += 1) {
    messages.push(...failing("a" + index, "c" + index, "bash", { command: "make target-" + index }, "Error: boom"))
  }
  for (let index = 5; index < 8; index += 1) {
    messages.push(call("a" + index, "c" + index, "read", { path: "file-" + index + ".ts" }), result("r" + index, "c" + index, "read", "text"))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.reason, "failures")
  assert.equal(decision.state.failures, 5)
  assert.equal(decision.state.verifications, 0)
  assert.match(decision.redirect, /no test\/build\/typecheck/)
  assert.match(decision.redirect, /top errors:/)
  assert.match(decision.redirect, /bash make target-0: error: boom x5/)
  assert.match(decision.redirect, /Do not re-investigate them/)
})

test("the failures redirect names only the top three signatures", () => {
  const messages = [user("u1", "try things")]
  const failures = [
    ["make alpha-1", "Error: alpha"],
    ["make alpha-2", "Error: alpha"],
    ["make beta", "Error: beta"],
    ["make gamma", "Error: gamma"],
    ["make delta", "Error: delta"],
  ]
  for (const [index, [command, message]] of failures.entries()) {
    messages.push(...failing("a" + index, "c" + index, "bash", { command }, message))
  }
  for (let index = 5; index < 8; index += 1) {
    messages.push(call("a" + index, "c" + index, "read", { path: "file-" + index + ".ts" }), result("r" + index, "c" + index, "read", "text"))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.reason, "failures")
  assert.match(decision.redirect, /error: alpha x2/)
  assert.match(decision.redirect, /error: beta x1/)
  assert.match(decision.redirect, /error: delta x1/)
  assert.doesNotMatch(decision.redirect, /error: gamma/)
})

test("eight edits without a check redirect, and a check resets the edit count", () => {
  const edits = [user("u1", "change files")]
  for (let index = 0; index < 8; index += 1) {
    edits.push(call("a" + index, "c" + index, "edit", { path: "src/file-" + index + ".ts", oldString: "a", newString: "b" }), result("r" + index, "c" + index, "edit", "applied"))
  }
  const decision = updateLoopGuard(undefined, edits)
  assert.equal(decision.reason, "edits")
  assert.match(decision.redirect, /8 edits/)

  const verified = [
    user("u2", "change more files"),
    call("a0", "c0", "bash", { command: "npm run typecheck" }),
    result("r0", "c0", "bash", "ok"),
    ...edits.slice(1),
  ]
  const afterVerify = updateLoopGuard(undefined, verified)
  assert.equal(afterVerify.reason, "edits", "edits after a successful check still count")
  assert.equal(afterVerify.state.editsAtVerify, 0)
})

test("a shell edit counts toward the edit rule", () => {
  const messages = [user("u1", "edit through the shell")]
  for (let index = 0; index < 8; index += 1) {
    messages.push(call("a" + index, "c" + index, "bash", { command: "sed -i 's/a/b/' src/file-" + index + ".ts" }))
    messages.push(result("r" + index, "c" + index, "bash", "done"))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.reason, "edits")
  assert.equal(decision.state.edits, 8)
})

test("a turn past the envelope with a repeating failure redirects on the envelope", () => {
  const messages = [user("u1", "debug")]
  for (let index = 0; index < 20; index += 1) {
    messages.push(
      ...failing(
        "a" + index,
        "c" + index,
        "bash",
        { command: "npm test -- --shard=" + index },
        "Error: boom " + index,
      ),
    )
  }
  const before = updateLoopGuard(undefined, messages.slice(0, messages.length - 2))
  assert.equal(before.redirect, undefined, "nineteen calls stay inside the envelope")

  const atEnvelope = updateLoopGuard(before.state, messages)
  assert.equal(atEnvelope.reason, "envelope")
  assert.match(atEnvelope.redirect, /20 calls/)
  assert.match(atEnvelope.redirect, /envelope 20/)
})

test("an external envelope wins and is clamped, and aggressive pulls it in", () => {
  const messages = [user("u1", "debug")]
  for (let index = 0; index < 20; index += 1) {
    messages.push(
      ...failing(
        "a" + index,
        "c" + index,
        "bash",
        { command: "npm test -- --shard=" + index },
        "Error: boom",
      ),
    )
  }
  const outside = updateLoopGuard(undefined, messages, { envelope: 25 })
  assert.equal(outside.redirect, undefined, "an external 25-call envelope delays the redirect")

  const inside = updateLoopGuard(outside.state, messages, { envelope: 25 })
  assert.equal(inside.redirect, undefined)
  const atExternalEnvelope = [...messages]
  for (let index = 20; index < 25; index += 1) {
    atExternalEnvelope.push(
      ...failing("a" + index, "c" + index, "bash", { command: "npm test -- --shard=" + index }, "Error: boom"),
    )
  }
  const fired = updateLoopGuard(outside.state, atExternalEnvelope, { envelope: 25 })
  assert.equal(fired.reason, "envelope")

  const aggressive = updateLoopGuard(undefined, messages.slice(0, 29), { mode: "aggressive" })
  assert.equal(aggressive.reason, "envelope", "aggressive fires at its 14-call fallback")
  assert.equal(loopGuardEnvelope(emptyLoopGuard(), { mode: "aggressive" }), AGGRESSIVE_LOOP_GUARD_ENVELOPE)
})

test("the envelope learns from green-turn samples and clamps", () => {
  const state = { ...emptyLoopGuard(), samples: [10, 10, 12, 12, 14] }
  assert.equal(loopGuardEnvelope(state), 14)
  assert.equal(loopGuardEnvelope(state, { envelope: 30 }), 30)
  assert.equal(loopGuardEnvelope({ ...state, samples: [] }), DEFAULT_LOOP_GUARD_ENVELOPE)
  assert.equal(loopGuardEnvelope({ ...state, samples: [2] }, { envelope: 1 }), 4)
  assert.equal(loopGuardEnvelope({ ...state, samples: [2] }, { envelope: 999 }), 200)
  assert.equal(state.samples.length >= LOOP_GUARD_MIN_SAMPLES, true)
})

test("normalization bounds strings, counters, maps and samples", () => {
  assert.equal(normalizeLoopGuard(undefined), undefined)
  assert.equal(normalizeLoopGuard("nope"), undefined)

  const repeatKeys = {}
  for (let index = 0; index < MAX_LOOP_GUARD_SIGNATURES + 10; index += 1) {
    repeatKeys["key-" + index] = { count: index + 1, signature: "sig-" + index, label: "label-" + index }
  }
  const errorSigs = {}
  for (let index = 0; index < MAX_LOOP_GUARD_SIGNATURES + 10; index += 1) {
    errorSigs["sig-" + index] = index + 1
  }
  const samples = Array.from({ length: MAX_LOOP_GUARD_SAMPLES + 10 }, (_, index) => index + 1)
  const state = normalizeLoopGuard({
    turn: "u".repeat(500),
    calls: -3,
    failures: Number.NaN,
    edits: 1.9,
    verifications: "many",
    lastVerifyOk: "yes",
    errorSigs,
    repeatKeys,
    samples,
    redirected: true,
    redirectReason: "not-a-reason",
    redirectText: "x".repeat(MAX_LOOP_GUARD_REDIRECT + 100),
    repeatedLabel: "l".repeat(500),
  })
  assert.equal(state.turn.length, 200)
  assert.equal(state.calls, 0)
  assert.equal(state.failures, 0)
  assert.equal(state.edits, 2)
  assert.equal(state.verifications, 0)
  assert.equal(state.lastVerifyOk, false)
  assert.equal(Object.keys(state.errorSigs).length, MAX_LOOP_GUARD_SIGNATURES)
  assert.equal(Object.keys(state.repeatKeys).length, MAX_LOOP_GUARD_SIGNATURES)
  assert.equal(state.samples.length, MAX_LOOP_GUARD_SAMPLES)
  assert.equal(state.redirectText.length, MAX_LOOP_GUARD_REDIRECT)
  assert.equal(state.redirectReason, undefined)
  assert.equal(state.repeatedLabel.length, 80)
})

test("the digest records reads, new files and verification, and never mutates a message", () => {
  const messages = [
    user("u1", "inspect"),
    call("a1", "c1", "write", { path: "src/new.ts", content: "x" }),
    result("r1", "c1", "write", "wrote 1 byte"),
    call("a2", "c2", "read", { path: "src/new.ts" }),
    result("r2", "c2", "read", "x"),
    call("a3", "c3", "bash", { command: "npm run build" }),
    result("r3", "c3", "bash", "built"),
  ]
  const before = JSON.stringify(messages)
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(JSON.stringify(messages), before)
  assert.equal(decision.state.calls, 3)
  assert.equal(decision.state.newFiles, 1)
  assert.equal(decision.state.reads, 1)
  assert.equal(decision.state.verifications, 1)
  assert.equal(decision.state.lastVerifyOk, true)
  assert.equal(decision.state.edits, 1)
})

test("the decision is deterministic and nudges can be disabled", () => {
  const messages = repeatedFailure(3)
  const first = updateLoopGuard(undefined, messages)
  const second = updateLoopGuard(undefined, messages)
  assert.equal(JSON.stringify(first), JSON.stringify(second))

  const off = updateLoopGuard(undefined, messages, { nudges: 0 })
  assert.equal(off.redirect, undefined)
  assert.equal(off.state.redirected, false)
})

test("a shrunken transcript keeps the one delivered redirect", () => {
  const messages = repeatedFailure(3)
  const first = updateLoopGuard(undefined, messages)
  const shrunken = updateLoopGuard(first.state, messages.slice(0, -2))
  assert.equal(shrunken.state.calls, 2)
  assert.equal(shrunken.state.redirected, true)
  assert.equal(shrunken.redirect, first.redirect)
})

test("a Code Mode execute that runs a check counts as verification", () => {
  const messages = [user("u1", "work")]
  for (let index = 0; index < 8; index += 1) {
    messages.push(call("c" + index, "id" + index, "execute", { code: "throw new Error('boom " + index + "')" }))
    messages.push(result("r" + index, "id" + index, "execute", "Error: boom " + index))
  }
  messages.push(call("c8", "id8", "execute", { code: "await tools.shell({ command: 'npm run typecheck' })" }))
  messages.push(result("r8", "id8", "execute", "typecheck passes"))
  const decision = updateLoopGuard(undefined, messages)
  assert.notEqual(decision.reason, "failures")
  assert.equal(decision.state.verifications, 1)
})

/** A shell result carrying a structured exit status beside its output. */
function shellResult(id, callId, name, output, exitCode) {
  return {
    id: "r" + id,
    role: "tool",
    content: [{ type: "tool-result", id: callId, name, result: { type: "text", value: { output, exitCode } } }],
  }
}

test("exit-status coverage follows the stage that does the work", () => {
  assert.equal(exitStatusCovers("npm test"), true)
  assert.equal(exitStatusCovers("npm test && npm run lint"), true)
  assert.equal(exitStatusCovers("cd web; npx vitest run"), true, "a setup command replaces nothing")
  assert.equal(exitStatusCovers("grep -rn Error src | head"), true, "a reading pipe hides nothing")
  assert.equal(exitStatusCovers("pytest | grep FAILED"), false, "the filter reports, the run does not")
  assert.equal(exitStatusCovers("python repro.py 2>&1 | tail -n 20"), false, "the tail's status is not the run's")
  assert.equal(exitStatusCovers("npm test || true"), false, "|| claims the run passed")
  assert.equal(exitStatusCovers("set -o pipefail; python repro.py | tail -n 20"), true, "pipefail restores the pipe")
  assert.equal(exitStatusCovers("bash -lc 'pytest | grep FAILED'"), false, "the launcher is judged by its script")
  assert.equal(exitStatusCovers('echo "a|b"'), true, "a quoted pipe is an argument")
})

test("a passing test run piped through a filter is not a failure", () => {
  const messages = [user("u1", "check the tests")]
  for (let index = 0; index < 3; index += 1) {
    messages.push(call("a" + index, "c" + index, "bash", { command: "pytest | grep FAILED" }))
    messages.push(shellResult("a" + index, "c" + index, "bash", "12 passed in 0.4s", 1))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.state.failures, 0, "grep's exit status is not the test result")
  assert.equal(decision.redirect, undefined)
})

test("a pipeline that hid the run's failure is judged by its output", () => {
  const messages = [user("u1", "debug the repro")]
  for (let index = 0; index < 3; index += 1) {
    messages.push(call("a" + index, "c" + index, "bash", { command: "python repro.py 2>&1 | tail -n 20" }))
    messages.push(shellResult("a" + index, "c" + index, "bash", "Traceback (most recent call last):\n  File \"repro.py\", line 3\nValueError: boom", 0))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.state.failures, 3, "a zero status does not erase the traceback")
  assert.equal(decision.reason, "repeat")
  assert.match(decision.redirect, /traceback/)
})

test("a quiet prefix does not hide the run's exit status", () => {
  const messages = [user("u1", "run the suite")]
  for (let index = 0; index < 3; index += 1) {
    messages.push(call("a" + index, "c" + index, "bash", { command: "cd web; npx vitest run" }))
    messages.push(shellResult("a" + index, "c" + index, "bash", "1 failed", 1))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.state.failures, 3)
  assert.equal(decision.reason, "repeat")
})

test("a shell launcher's failing script is still a failure", () => {
  const messages = [user("u1", "check")]
  for (let index = 0; index < 3; index += 1) {
    messages.push(call("a" + index, "c" + index, "bash", { command: "bash -lc 'pytest | grep FAILED'" }))
    messages.push(shellResult("a" + index, "c" + index, "bash", "12 passed in 0.4s", 1))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(decision.state.failures, 0)
  assert.equal(decision.redirect, undefined)
})

function smartContext(id, callId, input, value = "stored") {
  return [call(id, callId, "smart_context", input), result("r" + id, callId, "smart_context", value)]
}

function metaTurn(inputs) {
  const messages = [user("u1", "tidy the memory")]
  inputs.forEach((input, index) => messages.push(...smartContext("a" + index, "c" + index, input)))
  return messages
}

function distinctPatches(count) {
  return Array.from({ length: count }, (_, index) => ({
    action: "patch",
    patch: { facts: { ["k" + index]: "v" + index } },
  }))
}

test("the same successful compact call three times redirects on the meta rule", () => {
  const messages = metaTurn([{ action: "compact" }, { action: "compact" }, { action: "compact" }])
  const first = updateLoopGuard(undefined, messages)
  assert.equal(first.reason, "meta")
  assert.equal(first.state.redirected, true)
  assert.equal(first.state.failures, 0, "the compacts succeeded; the loop is repetition, not failure")
  assert.match(first.redirect, /smart_context compact/)
  assert.match(first.redirect, /same call 3x/)
  assert.match(first.redirect, /Batch the remaining memory writes into one patch/)

  const same = updateLoopGuard(first.state, messages)
  assert.equal(same.redirect, first.redirect, "a repeated pass renders the same redirect")
})

test("below both meta thresholds nothing redirects", () => {
  const twoCompacts = updateLoopGuard(undefined, metaTurn([{ action: "compact" }, { action: "compact" }]))
  assert.equal(twoCompacts.redirect, undefined)

  const elevenPatches = updateLoopGuard(undefined, metaTurn(distinctPatches(11)))
  assert.equal(elevenPatches.redirect, undefined)
  const wide = Object.entries(elevenPatches.state.metaRepeats).find(([key]) => key.endsWith("|*"))
  assert.equal(wide?.[1].count, 11)
})

test("twelve distinct patches in one turn redirect as bookkeeping churn", () => {
  const decision = updateLoopGuard(undefined, metaTurn(distinctPatches(12)))
  assert.equal(decision.reason, "meta")
  assert.match(decision.redirect, /12 .*smart_context patch.* calls/)
  assert.match(decision.redirect, /not progress on the task/)
})

test("the meta rule fires even in a green turn", () => {
  const messages = [user("u1", "fix and tidy")]
  messages.push(call("a0", "c0", "bash", { command: "npm test" }))
  messages.push(result("r0", "c0", "bash", "12 passed"))
  for (let index = 0; index < 3; index += 1) {
    messages.push(...smartContext("a" + (index + 1), "c" + (index + 1), { action: "compact" }))
  }
  const decision = updateLoopGuard(undefined, messages)
  assert.equal(loopGuardGreen(decision.state), true, "the turn verified green before the bookkeeping loop")
  assert.equal(decision.reason, "meta")
  assert.equal(decision.state.failures, 0)
})

test("repeated smart_context reads and stats never fire the meta rule", () => {
  const reads = updateLoopGuard(undefined, metaTurn(Array.from({ length: 15 }, () => ({ action: "read" }))))
  assert.equal(reads.redirect, undefined)
  const stats = updateLoopGuard(undefined, metaTurn(Array.from({ length: 15 }, () => ({ action: "stats" }))))
  assert.equal(stats.redirect, undefined)
})

test("the meta rule respects a disabled nudge budget", () => {
  const messages = metaTurn([{ action: "compact" }, { action: "compact" }, { action: "compact" }])
  const decision = updateLoopGuard(undefined, messages, { nudges: 0 })
  assert.equal(decision.redirect, undefined)
  assert.equal(decision.state.redirected, false)
})

test("a new user turn resets the meta counters", () => {
  const messages = metaTurn([{ action: "compact" }, { action: "compact" }, { action: "compact" }])
  const first = updateLoopGuard(undefined, messages)
  assert.equal(first.reason, "meta")

  const next = [...messages, user("u2", "work"), ...smartContext("a9", "c9", { action: "compact" })]
  const decision = updateLoopGuard(first.state, next)
  assert.equal(decision.redirect, undefined)
  assert.equal(decision.state.redirected, false)
  assert.equal(decision.state.metaRepeats["smart_context|compact|*"]?.count, 1)
})

test("normalization bounds the meta repeat map", () => {
  const normalized = normalizeLoopGuard({
    metaRepeats: {
      "smart_context|compact|abc": { count: 2, signature: "compact", label: "smart_context compact" },
      "smart_context|patch|*": { count: 12, signature: "patch", label: "smart_context patch" },
      bad: { count: 0, signature: "x", label: "y" },
      nope: "junk",
    },
  })
  assert.deepEqual(Object.keys(normalized.metaRepeats).sort(), ["smart_context|compact|abc", "smart_context|patch|*"])
  assert.equal(normalized.metaRepeats["smart_context|patch|*"].count, 12)

  const many = {}
  for (let index = 0; index < MAX_LOOP_GUARD_SIGNATURES + 10; index += 1) {
    many["k" + index] = { count: 1, signature: "s", label: "l" }
  }
  const capped = normalizeLoopGuard({ metaRepeats: many })
  assert.equal(Object.keys(capped.metaRepeats).length, MAX_LOOP_GUARD_SIGNATURES)
})