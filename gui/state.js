"use strict"

/**
 * Pure state helpers for the Desktop GUI half: the per-session mirror, its
 * refresh window and in-flight rule, and the event/route parsers. No host
 * import, so scripts/smoke.mjs can pin these rules with plain Node.
 */

const STALE_MS = 15_000
const MAX_SESSIONS = 32

/** The session a "session.idle" server event is about, or nothing. */
function idleSessionID(event) {
  if (typeof event !== "object" || event === null) return undefined
  const data = event.data
  if (typeof data !== "object" || data === null) return undefined
  const sessionID = data.sessionID
  return typeof sessionID === "string" && sessionID.length > 0 ? sessionID : undefined
}

/** The routed session's id, or nothing. */
function routedSessionID(session) {
  if (typeof session !== "object" || session === null) return undefined
  const id = session.id
  return typeof id === "string" && id.length > 0 ? id : undefined
}

/**
 * A bounded map from session id to the last desktop view and when it arrived.
 *
 * A pull is a mirror, never a meter: at most one runs per session at a time,
 * a fresh snapshot is reused, and a failed pull keeps the old numbers.
 */
function createMirror(options) {
  const now = typeof options.now === "function" ? options.now : () => Date.now()
  const staleMs = typeof options.staleMs === "number" ? options.staleMs : STALE_MS
  const maxSessions = typeof options.maxSessions === "number" ? options.maxSessions : MAX_SESSIONS
  const fetchView = options.fetchView
  const onChange = typeof options.onChange === "function" ? options.onChange : () => {}
  const sessions = new Map()
  const inflight = new Map()

  function get(sessionID) {
    return typeof sessionID === "string" ? sessions.get(sessionID) : undefined
  }

  function touch(sessionID, data, at) {
    sessions.delete(sessionID)
    sessions.set(sessionID, { data, at })
    while (sessions.size > maxSessions) {
      const oldest = sessions.keys().next().value
      if (oldest === undefined) break
      sessions.delete(oldest)
    }
  }

  function put(sessionID, data) {
    if (typeof sessionID !== "string" || sessionID.length === 0) return
    touch(sessionID, data, now())
    onChange(sessionID)
  }

  function fresh(sessionID, at) {
    const held = sessions.get(sessionID)
    if (held === undefined || !Number.isFinite(held.at)) return false
    return at - held.at < staleMs
  }

  function refresh(sessionID, force) {
    if (typeof sessionID !== "string" || sessionID.length === 0) return Promise.resolve(false)
    const active = inflight.get(sessionID)
    if (active !== undefined) return active
    if (force !== true && fresh(sessionID, now())) return Promise.resolve(true)
    const pending = Promise.resolve()
      .then(() => fetchView(sessionID))
      .then(
        (data) => {
          touch(sessionID, data, now())
          onChange(sessionID)
          return true
        },
        () => false,
      )
      .then((result) => {
        inflight.delete(sessionID)
        return result
      })
    inflight.set(sessionID, pending)
    return pending
  }

  return { get, put, refresh, size: () => sessions.size }
}

module.exports = { STALE_MS, MAX_SESSIONS, createMirror, idleSessionID, routedSessionID }
