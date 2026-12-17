"use strict"

/**
 * The Desktop GUI half of mega-smart-context.
 *
 * Desktop loads GUI parts from the server it runs. This half mirrors the TUI
 * surfaces: a Context status dialog (profile, resume, purge, refresh), a
 * Context side panel with the full report, a composer pill carrying the
 * sidebar block, and the daily update toast. Every number comes from the
 * server half through the plugin RPC; render callbacks only read the mirror
 * and never start a request.
 */

const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")
const format = require("./format.js")
const { createMirror, idleSessionID, routedSessionID } = require("./state.js")

const PLUGIN_ID = "mega-smart-context"
const TITLE = "Mega Smart Context"
const DIALOG_STATUS = "status"
const PANEL_CONTEXT = "context"
const PILL_STATUS = "status"

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function formatTokens(tokens) {
  if (!Number.isFinite(tokens) || tokens <= 0) return "0"
  if (tokens < 1000) return String(Math.round(tokens))
  if (tokens < 100_000) return (tokens / 1000).toFixed(1).replace(/\.0$/, "") + "k"
  return Math.round(tokens / 1000) + "k"
}

module.exports = plugin.defineWindow((ctx) => {
  const service = (name) => (typeof ctx.GetService === "function" ? ctx.GetService(name) : undefined)
  const server = service("Server")
  const sessions = service("Sessions")
  const dialog = service("Dialog")
  const toast = service("Toast")
  const store = service("Store")
  const layout = service("Layout")
  const changed = ctx.CreateSignal()

  async function callRpc(method, input) {
    if (server === undefined || typeof server.RpcAsync !== "function") {
      return { ok: false, error: "this window has no plugin RPC bridge" }
    }
    try {
      const response = await server.RpcAsync(PLUGIN_ID, method, input)
      if (response === undefined || response === null || response.ok !== true) {
        const detail =
          (response && (response.error || (response.json && response.json.message) || response.text)) ||
          "the server half did not answer"
        return { ok: false, error: String(detail) }
      }
      if (response.json === undefined || response.json === null) {
        return { ok: false, error: "the server half returned no data" }
      }
      // The server's plugin RPC answers with the RpcOutput envelope
      // ({ output: ... }); hosts that already unwrap it send the reply itself.
      const body =
        typeof response.json === "object" && !Array.isArray(response.json) && "output" in response.json
          ? response.json.output
          : response.json
      if (body === undefined || body === null) {
        return { ok: false, error: "the server half returned no data" }
      }
      return { ok: true, json: body }
    } catch (error) {
      return { ok: false, error: messageOf(error) }
    }
  }

  const mirror = createMirror({
    fetchView: async (sessionID) => {
      const result = await callRpc("desktop", { sessionID })
      if (!result.ok) throw new Error(result.error)
      return result.json
    },
    onChange: () => {
      changed.Fire()
    },
  })

  async function pullView(sessionID) {
    const result = await callRpc("desktop", { sessionID })
    if (!result.ok) return result
    mirror.put(sessionID, result.json)
    return result
  }

  function showToast(title, description, variant, duration) {
    if (toast === undefined || typeof toast.Show !== "function") return
    try {
      toast.Show({
        title,
        description,
        variant: variant || "default",
        duration: duration === undefined ? 6 : duration,
      })
    } catch {
      // A toast that cannot be drawn must not break the window half.
    }
  }

  function toastReply(result, title) {
    if (!result.ok) {
      showToast(title || TITLE, result.error, "error")
      return
    }
    const reply = result.json
    const ok = reply === undefined || reply === null || reply.ok !== false
    showToast(title || TITLE, reply && typeof reply.text === "string" ? reply.text : "", ok ? "default" : "error")
  }

  function alert(title, body) {
    if (dialog === undefined || typeof dialog.AlertAsync !== "function") return Promise.resolve()
    try {
      return Promise.resolve(dialog.AlertAsync({ title, body })).catch(() => {})
    } catch {
      return Promise.resolve()
    }
  }

  async function confirm(options) {
    if (dialog === undefined || typeof dialog.ConfirmAsync !== "function") return false
    try {
      const answer = await dialog.ConfirmAsync(options)
      return answer === true
    } catch {
      return false
    }
  }

  function routedID() {
    if (sessions === undefined || typeof sessions.Routed !== "function") return undefined
    try {
      return routedSessionID(sessions.Routed())
    } catch {
      return undefined
    }
  }

  function pickSession(target) {
    if (typeof target === "string" && target.length > 0) return target
    return routedID()
  }

  async function refreshNow(sessionID) {
    const ok = await mirror.refresh(sessionID, true)
    if (!ok) showToast(TITLE, "the server half did not answer", "error")
  }

  async function openStatus(target) {
    const sessionID = pickSession(target)
    if (sessionID === undefined) {
      await alert(TITLE, "Open a session first: the dialog reads that session's record.")
      return
    }
    const pulled = await pullView(sessionID)
    if (!pulled.ok) {
      await alert(TITLE, "The server half did not answer: " + pulled.error)
      return
    }
    if (dialog !== undefined && typeof dialog.Open === "function") {
      dialog.Open(DIALOG_STATUS, { sessionID })
    } else {
      await alert(TITLE, "This window cannot open plugin dialogs.")
    }
  }

  async function chooseProfile(sessionID) {
    const pulled = await pullView(sessionID)
    if (!pulled.ok) {
      showToast(TITLE, "profile switch failed: " + pulled.error, "error")
      return
    }
    const choices = Array.isArray(pulled.json.profiles) ? pulled.json.profiles : []
    let choice
    try {
      choice = await dialog.SelectAsync({
        title: "Smart Context profile",
        body: "This session only. Auto follows the model mapping; base is the plain config.",
        placeholder: "auto, base, or a profile name",
        options: choices.map((row) => ({
          value: row.value,
          label: row.title,
          ...(typeof row.description === "string" ? { description: row.description } : {}),
        })),
      })
    } catch {
      return
    }
    if (choice === null || choice === undefined) return
    const mode = choice === "auto" ? "auto" : choice === "base" ? "base" : "profile"
    const result = await callRpc("profile", {
      sessionID,
      mode,
      ...(mode === "profile" ? { name: choice } : {}),
    })
    toastReply(result, TITLE)
    await mirror.refresh(sessionID, true)
  }

  async function resumeSession(sessionID) {
    const confirmed = await confirm({
      title: "Resume",
      body: "Send the plugin's resume cue? It starts one turn with no user message.",
      confirmLabel: "Resume",
      cancelLabel: "Cancel",
    })
    if (!confirmed) return
    const result = await callRpc("resume", { sessionID })
    toastReply(result, TITLE)
    await mirror.refresh(sessionID, true)
  }

  async function purgeTurn(sessionID, turn) {
    const confirmed = await confirm({
      title: "Purge a turn",
      body: "Remove " + turn + " from the record? The transcript is not touched.",
      confirmLabel: "Purge",
      cancelLabel: "Keep",
      destructive: true,
    })
    if (!confirmed) return
    const result = await callRpc("purge", { sessionID, turn })
    toastReply(result, TITLE)
    await mirror.refresh(sessionID, true)
  }

  async function openPurge(sessionID) {
    const pulled = await pullView(sessionID)
    if (!pulled.ok) {
      showToast(TITLE, "the server half did not answer: " + pulled.error, "error")
      return
    }
    const choices = Array.isArray(pulled.json.purges) ? pulled.json.purges : []
    if (choices.length === 0) {
      showToast(TITLE, "nothing pending or archived", "default")
      return
    }
    let turn
    try {
      turn = await dialog.SelectAsync({
        title: "Purge which turn?",
        placeholder: "type to filter by id or gist",
        options: choices.map((row) => ({
          value: row.value,
          label: row.title,
          ...(typeof row.description === "string" ? { description: row.description } : {}),
        })),
      })
    } catch {
      return
    }
    if (turn === null || turn === undefined) return
    await purgeTurn(sessionID, turn)
  }

  async function retireNotice(sessionID, id) {
    const confirmed = await confirm({
      title: "Retire a pinned notice",
      body:
        "Retire " +
        id +
        "? It stays retired while its text is still in the window; " +
        "the host emitting it again under a new id returns it.",
      confirmLabel: "Retire",
      cancelLabel: "Keep",
    })
    if (!confirmed) return
    const result = await callRpc("notice", { sessionID, id })
    toastReply(result, TITLE)
    await mirror.refresh(sessionID, true)
  }

  function runPanelAction(sessionID, action) {
    if (action === null || typeof action !== "object") return undefined
    if (action.kind === "purge") return purgeTurn(sessionID, action.id)
    if (action.kind === "retire") return retireNotice(sessionID, action.id)
    if (action.kind === "resume") return resumeSession(sessionID)
    return undefined
  }

  async function openPanel(target) {
    const sessionID = pickSession(target)
    if (sessionID === undefined) {
      await alert(TITLE, "Open a session first: the panel reads that session's record.")
      return
    }
    if (layout === undefined || typeof layout.OpenPanel !== "function") {
      await alert(TITLE, "This window has no panel service.")
      return
    }
    try {
      layout.OpenPanel(PANEL_CONTEXT)
    } catch {
      await alert(TITLE, "The host refused to open the panel.")
      return
    }
    void mirror.refresh(sessionID, false)
  }

  function purgeDisabled(data) {
    return !(data !== undefined && data !== null && Array.isArray(data.purges) && data.purges.length > 0)
  }

  function buildStatusDialog(view, sessionID) {
    const held = mirror.get(sessionID)
    if (held === undefined) {
      return ui.col({ gap: 10, w: "full", pad: 16 }, [
        format.empty("waiting for the first pass"),
        format.buttonRow(view, [{ text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) }]),
      ])
    }
    const data = held.data
    return ui.col({ gap: 12, w: "full", pad: 16 }, [
      format.renderStatusRows(view, data.rows),
      format.buttonRow(view, [
        { text: "Switch profile…", run: () => chooseProfile(sessionID) },
        { text: "Resume", run: () => resumeSession(sessionID) },
        { text: "Purge a turn…", run: () => openPurge(sessionID), disabled: purgeDisabled(data) },
        { text: "Open panel", run: () => openPanel(sessionID) },
        { text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) },
      ]),
    ])
  }

  function buildPanel(view, sessionID) {
    const held = mirror.get(sessionID)
    if (held === undefined) {
      return ui.col({ gap: 10, w: "full", pad: 16 }, [
        format.empty("waiting for the first pass"),
        format.buttonRow(view, [{ text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) }]),
      ])
    }
    const data = held.data
    return ui.col({ gap: 10, w: "full", pad: 16 }, [
      format.renderSections(view, data.sections, (action) => runPanelAction(sessionID, action)),
      format.divider(),
      format.buttonRow(view, [
        { text: "Status…", run: () => openStatus(sessionID) },
        { text: "Profile…", run: () => chooseProfile(sessionID) },
        { text: "Resume", run: () => resumeSession(sessionID) },
        { text: "Purge…", run: () => openPurge(sessionID), disabled: purgeDisabled(data) },
        { text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) },
      ]),
    ])
  }

  function buildPillMenu(view, sessionID) {
    const held = mirror.get(sessionID)
    if (held === undefined) {
      return ui.col({ gap: 8, w: "full" }, [
        format.empty("waiting for the first pass"),
        format.buttonRow(view, [{ text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) }]),
      ])
    }
    const data = held.data
    return ui.col({ gap: 10, w: "full" }, [
      format.renderSidebar(view, data.sidebar),
      format.divider(),
      format.buttonRow(view, [
        { text: "Status…", run: () => openStatus(sessionID) },
        { text: "Profile…", run: () => chooseProfile(sessionID) },
        { text: "Resume", run: () => resumeSession(sessionID) },
        { text: "Purge…", run: () => openPurge(sessionID), disabled: purgeDisabled(data) },
        { text: "Refresh", variant: "ghost", run: () => refreshNow(sessionID) },
      ]),
    ])
  }

  ctx.AddDialog({
    id: DIALOG_STATUS,
    title: TITLE,
    size: "large",
    render: (view, props) => {
      const sessionID = props && props.data && typeof props.data.sessionID === "string" ? props.data.sessionID : ""
      return view.Memo("status:" + sessionID, changed.Version(), () => buildStatusDialog(view, sessionID))
    },
  })

  ctx.AddPanel({
    id: PANEL_CONTEXT,
    title: "Smart Context",
    description: "The full context record: budgets, history, turns, notices and undo",
    order: 50,
    render: (view, props) => {
      const sessionID = props && typeof props.sessionId === "string" ? props.sessionId : ""
      return view.Memo("panel:" + sessionID, changed.Version(), () => buildPanel(view, sessionID))
    },
    onFocus: (props) => {
      const sessionID = props && typeof props.sessionId === "string" ? props.sessionId : ""
      if (sessionID.length > 0) void mirror.refresh(sessionID, false)
    },
  })

  ctx.AddComposerPill({
    id: PILL_STATUS,
    order: 10,
    show: (props) => {
      const sessionID = props && typeof props.sessionId === "string" ? props.sessionId : ""
      const held = sessionID.length > 0 ? mirror.get(sessionID) : undefined
      if (held === undefined) {
        return { label: "Smart Context", title: TITLE + " — waiting for the first pass" }
      }
      if (held.data.sidebarEnabled === false) return null
      const reply = held.data.reply
      const used = reply.memoryTokens + reply.workingTokens
      const cap = reply.memoryCap + reply.workingCap
      return {
        label: "Smart Context " + formatTokens(used) + "/" + formatTokens(cap),
        ...(reply.overBudget === true ? { tone: "warning" } : {}),
        title:
          TITLE +
          ": " +
          formatTokens(reply.memoryTokens) +
          "/" +
          formatTokens(reply.memoryCap) +
          " memory, " +
          formatTokens(reply.workingTokens) +
          "/" +
          formatTokens(reply.workingCap) +
          " working",
      }
    },
    renderMenu: (view, props) => {
      const sessionID = props && typeof props.sessionId === "string" ? props.sessionId : ""
      return view.Memo("pill:" + sessionID, changed.Version(), () => buildPillMenu(view, sessionID))
    },
  })

  ctx.AddCommand({
    id: "status",
    title: "Smart Context status",
    description: "memory, working window and archive; resume or purge",
    keywords: "context memory working window archive smart tokens",
    group: "mega-smart-context",
    requiresSession: true,
    run: () => openStatus(),
  })

  ctx.AddCommand({
    id: "panel",
    title: "Smart Context panel",
    description: "the full record: budgets, history, turns, notices and undo",
    keywords: "context panel memory archive notices undo",
    group: "mega-smart-context",
    requiresSession: true,
    run: () => openPanel(),
  })

  // Daily update check: the server half fetches the manifest, the GUI keeps the
  // per-install state and shows the toast, the same split as the TUI's store.
  const updateDefault = { checkedAt: 0, latest: "", notified: "" }
  let updateValue
  if (store !== undefined && typeof store.Value === "function") {
    try {
      updateValue = store.Value("update", updateDefault)
    } catch {
      updateValue = undefined
    }
  }

  function loadUpdate() {
    let raw
    try {
      raw = updateValue !== undefined ? updateValue.Get() : updateDefault
    } catch {
      raw = updateDefault
    }
    if (typeof raw !== "object" || raw === null) return updateDefault
    return {
      checkedAt:
        typeof raw.checkedAt === "number" && Number.isFinite(raw.checkedAt) && raw.checkedAt >= 0
          ? raw.checkedAt
          : 0,
      latest: typeof raw.latest === "string" ? raw.latest : "",
      notified: typeof raw.notified === "string" ? raw.notified : "",
    }
  }

  function saveUpdate(state) {
    if (updateValue === undefined) return
    try {
      updateValue.Set(state)
    } catch {
      // Losing the record only means one extra check next time.
    }
  }

  let updateRunning = false
  async function runUpdateCheck() {
    if (updateRunning) return
    updateRunning = true
    try {
      const state = loadUpdate()
      const result = await callRpc("update", { checkedAt: state.checkedAt, notified: state.notified })
      if (!result.ok || result.json === undefined || result.json.due !== true) return
      const reply = result.json
      saveUpdate({
        checkedAt: reply.checkedAt,
        latest: typeof reply.latest === "string" ? reply.latest : state.latest,
        notified: typeof reply.announce === "string" ? reply.announce : state.notified,
      })
      if (typeof reply.message === "string" && reply.message.length > 0) {
        showToast(TITLE + " update", reply.message, "default", 10)
      }
    } finally {
      updateRunning = false
    }
  }

  if (sessions !== undefined) {
    const routedChanged = sessions.RoutedChanged
    if (routedChanged !== undefined && typeof routedChanged.Connect === "function") {
      routedChanged.Connect((session) => {
        const sessionID = routedSessionID(session)
        if (sessionID !== undefined) void mirror.refresh(sessionID, false)
      })
    }
    const initial = routedID()
    if (initial !== undefined) void mirror.refresh(initial, false)
  }

  if (server !== undefined && typeof server.OnEvent === "function") {
    try {
      const idle = server.OnEvent("session.idle")
      if (idle !== undefined && typeof idle.Connect === "function") {
        idle.Connect((event) => {
          const sessionID = idleSessionID(event)
          if (sessionID !== undefined) void mirror.refresh(sessionID, true)
          void runUpdateCheck()
        })
      }
    } catch {
      // A window whose event bridge refuses still has the commands and mirrors.
    }
  }

  void runUpdateCheck()
})
