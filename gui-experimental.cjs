"use strict"

Object.defineProperty(exports, "__esModule", { value: true })

const { Plugin, Style } = require("@opencode/plugin/gui")
const { Rpc } = require("@opencode/plugin/rpc")

const GoUsage = Rpc.define({
  id: "opencode-go-usage-sidebar",
  methods: {
    usage: {
      input: {
        type: "object",
        properties: { force: { type: "boolean" } },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          error: { type: "string" },
          rolling: {
            type: "object",
            properties: {
              status: { type: "string" },
              percent: { type: "number" },
              resetsAt: { type: "string" },
            },
            required: ["status", "percent", "resetsAt"],
            additionalProperties: false,
          },
          weekly: {
            type: "object",
            properties: {
              status: { type: "string" },
              percent: { type: "number" },
              resetsAt: { type: "string" },
            },
            required: ["status", "percent", "resetsAt"],
            additionalProperties: false,
          },
          monthly: {
            type: "object",
            properties: {
              status: { type: "string" },
              percent: { type: "number" },
              resetsAt: { type: "string" },
            },
            required: ["status", "percent", "resetsAt"],
            additionalProperties: false,
          },
          fetchedAt: { type: "number" },
        },
        required: ["ok", "fetchedAt"],
        additionalProperties: false,
      },
    },
  },
  events: {},
})

const CSS = `
.ocgo-usage {
  box-sizing: border-box;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin: 2px 0 4px;
  padding: 8px 9px 7px;
  border: 1px solid var(--v2-border-border-muted, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--v2-background-bg-layer-01, rgba(127, 127, 127, 0.07));
  color: var(--v2-text-text-muted, #9aa0a6);
  font-size: 11px;
  line-height: 1.25;
  user-select: none;
}
.ocgo-usage[data-state="error"] {
  border-color: var(--v2-state-border-danger, rgba(248, 113, 113, 0.4));
}
.ocgo-head {
  display: flex;
  align-items: center;
  gap: 4px;
}
.ocgo-title {
  flex: 1;
  min-width: 0;
  color: var(--v2-text-text-base, #dddddd);
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ocgo-action {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0 2px;
  margin: 0;
  color: var(--v2-text-text-faint, #777777);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  border-radius: 4px;
}
.ocgo-action:hover {
  color: var(--v2-text-text-base, #dddddd);
  background: var(--v2-background-bg-layer-02, rgba(127, 127, 127, 0.12));
}
.ocgo-usage.ocgo-busy .ocgo-refresh {
  animation: ocgo-spin 1s linear infinite;
}
@keyframes ocgo-spin {
  to { transform: rotate(360deg); }
}
.ocgo-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ocgo-label {
  flex: none;
  width: 22px;
  color: var(--v2-text-text-faint, #777777);
  font-variant-numeric: tabular-nums;
}
.ocgo-track {
  position: relative;
  flex: 1;
  height: 4px;
  min-width: 0;
  border-radius: 999px;
  background: var(--v2-background-bg-layer-03, rgba(127, 127, 127, 0.16));
  overflow: hidden;
}
.ocgo-fill {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 999px;
  background: var(--v2-text-text-faint, #777777);
  transition: width 0.35s ease, background-color 0.2s ease;
}
.ocgo-pct {
  flex: none;
  width: 28px;
  text-align: right;
  color: var(--v2-text-text-muted, #9aa0a6);
  font-variant-numeric: tabular-nums;
}
.ocgo-row[data-tone="success"] .ocgo-fill { background: var(--v2-state-fg-success, #4ade80); }
.ocgo-row[data-tone="warning"] .ocgo-fill { background: var(--v2-state-fg-warning, #fbbf24); }
.ocgo-row[data-tone="danger"] .ocgo-fill { background: var(--v2-state-fg-danger, #f87171); }
.ocgo-row[data-tone="warning"] .ocgo-pct { color: var(--v2-state-fg-warning, #fbbf24); }
.ocgo-row[data-tone="danger"] .ocgo-pct { color: var(--v2-state-fg-danger, #f87171); }
`

const POLL_MS = 60_000

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function formatReset(value) {
  if (!value) return "未知"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "未知"
  return date.toLocaleString(undefined, { hour12: false })
}

function tone(percent) {
  if (percent >= 90) return "danger"
  if (percent >= 70) return "warning"
  return "success"
}

exports.default = Plugin.define({
  setup(ctx) {
    ctx.add(Style, CSS)

    let root
    let refreshButton
    let refreshTimer
    let retryTimer
    let mountTimer
    let observer
    let disposed = false
    let loading = false
    let last
    let retries = 0
    const rows = {}

    function build() {
      root = element("div", "ocgo-usage")
      root.setAttribute("role", "group")
      root.setAttribute("aria-label", "OpenCode Go 用量")

      const head = element("div", "ocgo-head")
      head.append(element("span", "ocgo-title", "Go 用量"))

      refreshButton = element("button", "ocgo-action ocgo-refresh", "↻")
      refreshButton.type = "button"
      refreshButton.title = "刷新用量"
      refreshButton.setAttribute("aria-label", "刷新 OpenCode Go 用量")
      refreshButton.addEventListener("click", () => void refresh(true))
      head.append(refreshButton)

      const openButton = element("button", "ocgo-action", "↗")
      openButton.type = "button"
      openButton.title = "打开 OpenCode Console"
      openButton.setAttribute("aria-label", "打开 OpenCode Console")
      openButton.addEventListener("click", () => ctx.system.openExternal("https://opencode.ai/console/go"))
      head.append(openButton)

      root.append(head)

      const meters = [
        ["rolling", "5h", "5 小时窗口"],
        ["weekly", "7d", "每周额度"],
        ["monthly", "30d", "每月额度"],
      ]

      for (const [key, label, full] of meters) {
        const row = element("div", "ocgo-row")
        row.dataset.tone = "unknown"

        const track = element("span", "ocgo-track")
        const fill = element("span", "ocgo-fill")
        track.append(fill)

        const percent = element("span", "ocgo-pct", "…")
        row.append(element("span", "ocgo-label", label), track, percent)
        row.title = `${full}：加载中`
        root.append(row)

        rows[key] = { row, fill, percent, full }
      }

      root.title = "正在获取 OpenCode Go 用量…"
    }

    function render(value) {
      const data = value && value.output ? value.output : value
      if (!data) return

      if (data.ok) {
        last = data
        retries = 0
        root.dataset.state = "ok"
        for (const key of ["rolling", "weekly", "monthly"]) {
          const item = rows[key]
          const meter = data[key]
          if (!meter) {
            item.fill.style.width = "0%"
            item.percent.textContent = "—"
            item.row.dataset.tone = "unknown"
            item.row.title = `${item.full}：暂无数据`
            continue
          }
          const used = Math.max(0, Math.min(100, Math.round(meter.percent)))
          item.fill.style.width = `${used}%`
          item.percent.textContent = `${used}%`
          item.row.dataset.tone = tone(used)
          item.row.title = `${item.full}：已用 ${used}%${meter.status === "rate-limited" ? "（已达上限）" : ""}\n重置：${formatReset(meter.resetsAt)}`
        }
        const at = data.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString(undefined, { hour12: false }) : ""
        root.title = at ? `OpenCode Go 用量 · 更新于 ${at}` : "OpenCode Go 用量"
      } else {
        root.dataset.state = "error"
        const message = data.error || "未知错误"
        root.title = `OpenCode Go 用量获取失败：${message}`
        if (!last) {
          for (const key of ["rolling", "weekly", "monthly"]) {
            const item = rows[key]
            item.fill.style.width = "0%"
            item.percent.textContent = "—"
            item.row.dataset.tone = "unknown"
            item.row.title = `${item.full}：获取失败（${message}）`
          }
        }
      }
    }

    async function refresh(force) {
      if (disposed || loading) return
      loading = true
      if (root) root.classList.add("ocgo-busy")
      try {
        const result = await ctx.client.rpc(GoUsage).usage({ force: force === true })
        if (!disposed) render(result)
      } catch (error) {
        if (!disposed) {
          root.dataset.state = "error"
          root.title = `OpenCode Go 用量获取失败：${error && error.message ? error.message : String(error)}`
          if (!last && retries < 5) {
            retries += 1
            retryTimer = setTimeout(() => void refresh(true), 1_500)
          }
        }
      } finally {
        loading = false
        if (root) root.classList.remove("ocgo-busy")
      }
    }

    function footerElement() {
      const vertical = document.querySelector('[data-slot="vertical-tabs-footer"]')
      if (vertical) return vertical

      const buttons = document.querySelectorAll('button[data-slot="home-project-nav-button"]')
      for (const button of buttons) {
        const label = (button.textContent || "").trim().toLowerCase()
        if (label === "automations" || label.includes("automation") || label === "自动化") {
          const parent = button.parentElement
          if (parent && parent !== document.body) return parent
        }
      }
      return null
    }

    function mount() {
      if (disposed || !root) return
      const footer = footerElement()
      if (!footer) return
      if (root.parentElement !== footer) footer.insertBefore(root, footer.firstChild)
    }

    build()

    let scheduled = false
    const scheduleMount = () => {
      if (scheduled || disposed) return
      scheduled = true
      requestAnimationFrame(() => {
        scheduled = false
        mount()
      })
    }

    observer = new MutationObserver(scheduleMount)
    observer.observe(document.documentElement, { childList: true, subtree: true })
    mountTimer = setInterval(mount, 2_000)
    mount()
    void refresh(false)

    refreshTimer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh(false)
    }, POLL_MS)

    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh(false)
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      disposed = true
      clearInterval(refreshTimer)
      clearInterval(mountTimer)
      clearTimeout(retryTimer)
      document.removeEventListener("visibilitychange", onVisibility)
      if (observer) observer.disconnect()
      if (root) root.remove()
    }
  },
})
