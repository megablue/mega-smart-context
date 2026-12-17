"use strict"

/**
 * Pure view builders for the Desktop GUI half: server view models in, ui node
 * trees out. No RPC and no state lives here, so a render can call these freely.
 */

const ui = require("@opencode/ui")

const TONE_COLORS = {
  title: "text-strong",
  memory: "accent",
  working: "status-info",
  meter: "text-base",
  value: "text-base",
  muted: "text-weak",
  alert: "status-danger",
}

function toneColor(tone) {
  return TONE_COLORS[tone] || "text-base"
}

function isBar(text) {
  return /[█░▁▂▃▄▅▆▇]/.test(text)
}

function spanNode(view, span, key, wrap) {
  const text = typeof span.text === "string" ? span.text : ""
  const props = wrap
    ? { key, color: toneColor(span.tone), wrap: true, shrink: true }
    : { key, color: toneColor(span.tone), noWrap: true }
  if (span.tone === "title") props.weight = "semibold"
  if (isBar(text)) props.mono = true
  return ui.text(text, props)
}

function lineNode(view, line, key) {
  const spans = Array.isArray(line.spans) ? line.spans : []
  if (line.spread === true && spans.length >= 2) {
    const head = spans.slice(0, -1)
    const tail = spans[spans.length - 1]
    return ui.row({ key, w: "full", gap: 8, justify: "between", align: "center" }, [
      ui.row(
        { gap: 0, align: "center", shrink: true },
        head.map((span, index) => spanNode(view, span, "s" + index)),
      ),
      spanNode(view, tail, "tail"),
    ])
  }
  return ui.row(
    { key, gap: 0, wrap: true },
    spans.map((span, index) => spanNode(view, span, "s" + index)),
  )
}

/** The sidebar block (TUI sidebar.content) as a column of lines. */
function renderSidebar(view, lines) {
  const safe = Array.isArray(lines) ? lines : []
  return ui.col(
    { gap: 3, w: "full" },
    safe.map((line, index) => lineNode(view, line, "line-" + index)),
  )
}

/** The full panel sections, each row's action rendered as a small button. */
function renderSections(view, sections, onAction) {
  const safe = Array.isArray(sections) ? sections : []
  const children = []
  safe.forEach((section, sectionIndex) => {
    if (sectionIndex > 0) children.push(ui.divider({ key: "div-" + sectionIndex, my: 4 }))
    children.push(
      ui.text(typeof section.title === "string" ? section.title : "", {
        key: "title-" + sectionIndex,
        color: "text-strong",
        weight: "semibold",
        size: 12,
      }),
    )
    const rows = Array.isArray(section.rows) ? section.rows : []
    rows.forEach((row, rowIndex) => {
      const spans = Array.isArray(row.spans) ? row.spans : []
      const parts = [
        ui.row(
          { key: "spans", gap: 0, wrap: true, shrink: true, grow: 1, minW: 0 },
          spans.map((span, spanIndex) => spanNode(view, span, "s" + spanIndex, true)),
        ),
      ]
      if (row.action !== undefined && row.action !== null) {
        const action = row.action
        parts.push(
          ui.button({
            key: "action",
            text: action.kind,
            size: "small",
            variant: "ghost",
            onPress: view.Handler(() => onAction(action)),
          }),
        )
      }
      children.push(
        ui.row({ key: "row-" + sectionIndex + "-" + rowIndex, gap: 6, align: "center", w: "full" }, parts),
      )
    })
  })
  return ui.col({ gap: 2, w: "full" }, children)
}

/** The status dialog's report rows: the same statusRows the TUI dialog shows. */
function renderStatusRows(view, rows) {
  const safe = Array.isArray(rows) ? rows : []
  const children = []
  safe.forEach((row, index) => {
    const title = typeof row.title === "string" ? row.title : ""
    const titleProps = { key: "title-" + index, color: "text-base", wrap: true }
    if (isBar(title)) titleProps.mono = true
    const parts = [ui.text(title, titleProps)]
    if (typeof row.description === "string" && row.description.length > 0) {
      parts.push(
        ui.text(row.description, { key: "desc-" + index, color: "text-weak", size: 12, wrap: true }),
      )
    }
    children.push(ui.col({ key: "row-" + index, gap: 0 }, parts))
  })
  return ui.col({ gap: 10, w: "full" }, children)
}

/** A row of buttons: each entry is { text, variant?, disabled?, run }. */
function buttonRow(view, actions) {
  const safe = Array.isArray(actions) ? actions : []
  return ui.row(
    { gap: 8, wrap: true, align: "center" },
    safe.map((action, index) =>
      ui.button({
        key: "btn-" + index,
        text: action.text,
        variant: action.variant || "outline",
        size: "normal",
        ...(action.disabled === true ? { disabled: true } : {}),
        onPress: view.Handler(action.run),
      }),
    ),
  )
}

function empty(text) {
  return ui.text(text, { color: "text-weak", wrap: true })
}

function divider() {
  return ui.divider({})
}

module.exports = {
  toneColor,
  renderSidebar,
  renderSections,
  renderStatusRows,
  buttonRow,
  empty,
  divider,
}
