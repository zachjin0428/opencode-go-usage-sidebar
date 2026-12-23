const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");

const POLL_SECONDS = 60;
const RETRY_SECONDS = 5;

function resetHelp(value, precision) {
  if (!value) return "重置时间未知";
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return "重置时间未知";
  const diff = target - Date.now();
  if (diff <= 0) return "即将重置";
  if (precision === "minute") {
    const total = Math.floor(diff / 60_000);
    if (total < 1) return "距重置 不足 1 分钟";
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    if (hours > 0) return `距重置 ${hours} 小时${minutes > 0 ? ` ${minutes} 分` : ""}`;
    return `距重置 ${minutes} 分钟`;
  }
  const totalHours = Math.floor(diff / 3_600_000);
  if (totalHours < 1) return "距重置 不足 1 小时";
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `距重置 ${days} 天${hours > 0 ? ` ${hours} 小时` : ""}`;
  return `距重置 ${hours} 小时`;
}

function tone(percent) {
  if (percent >= 90) return "status-danger";
  if (percent >= 70) return "status-warning";
  return "status-success";
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server");
  const System = ctx.GetService("System");
  const changed = ctx.CreateSignal();

  const state = {
    loading: true,
    busy: false,
    data: null,
    error: null,
  };

  function setState(next) {
    state.loading = next.loading;
    state.busy = next.busy;
    state.data = next.data;
    state.error = next.error;
    changed.Fire();
  }

  async function refresh(force) {
    if (state.busy) return;
    state.busy = true;
    changed.Fire();

    let next;
    try {
      const res = await Server.RpcAsync(ctx.id, "usage", { force: force === true });
      if (!res || !res.ok) {
        const message =
          (res && res.json && (res.json.message || res.json.error)) ||
          (res && res.error) ||
          `http-${res ? res.status : 0}`;
        next = { loading: false, busy: false, data: state.data, error: String(message) };
      } else {
        const payload = res.json && res.json.output !== undefined ? res.json.output : res.json;
        if (payload && payload.ok) {
          next = { loading: false, busy: false, data: payload, error: null };
        } else {
          next = {
            loading: false,
            busy: false,
            data: state.data,
            error: (payload && payload.error) || "invalid-response",
          };
        }
      }
    } catch (error) {
      next = {
        loading: false,
        busy: false,
        data: state.data,
        error: String(error && error.message ? error.message : error),
      };
    }

    setState(next);
  }

  task.spawn(async () => {
    await refresh(false);
    while (true) {
      await task.wait(state.data ? POLL_SECONDS : RETRY_SECONDS);
      await refresh(false);
    }
  });

  function meterRow(label, full, meter, precision) {
    const has = meter && typeof meter.percent === "number";
    const used = has ? Math.max(0, Math.min(100, Math.round(meter.percent))) : 0;
    const color = has ? tone(used) : "surface-4";
    const pctColor = color === "status-success" || color === "surface-4" ? "text-weak" : color;

    let help;
    if (has) {
      help = `${full}：已用 ${used}%${meter.status === "rate-limited" ? "（已达上限）" : ""} · ${resetHelp(meter.resetsAt, precision)}`;
    } else if (state.error) {
      help = `${full}：获取失败（${state.error}）`;
    } else {
      help = `${full}：加载中`;
    }

    return ui.row({ key: label, w: "full", align: "center", gap: 6, help, helpSide: "top" }, [
      ui.text(label, { size: 11, color: "text-weaker", w: 24, tabular: true, noWrap: true }),
      ui.box({ grow: 1, h: 4, radius: 2, fill: "surface-3", clip: 2 }, [
        ui.box({ w: `${used}%`, h: 4, radius: 2, fill: color }),
      ]),
      ui.text(has ? `${used}%` : state.error ? "—" : "…", {
        size: 11,
        color: pctColor,
        w: 32,
        textAlign: "end",
        tabular: true,
        noWrap: true,
      }),
    ]);
  }

  function render() {
    const data = state.data;
    let titleHelp = "OpenCode Go 用量";
    if (state.error && !data) {
      titleHelp = `OpenCode Go 用量获取失败：${state.error}`;
    } else if (state.error && data) {
      titleHelp = `OpenCode Go 用量 · 更新于 ${new Date(data.fetchedAt).toLocaleTimeString(undefined, { hour12: false })} · 刷新失败：${state.error}`;
    } else if (data && data.fetchedAt) {
      titleHelp = `OpenCode Go 用量 · 更新于 ${new Date(data.fetchedAt).toLocaleTimeString(undefined, { hour12: false })}`;
    } else if (state.loading) {
      titleHelp = "正在获取 OpenCode Go 用量…";
    }

    const children = [
      ui.row({ w: "full", align: "center", gap: 2 }, [
        ui.text("Go 用量", {
          size: 12,
          weight: "semibold",
          color: "text-strong",
          grow: 1,
          noWrap: true,
          help: titleHelp,
          helpSide: "top",
        }),
        ui.button({
          key: "refresh",
          text: state.busy ? "…" : "↻",
          label: "刷新 OpenCode Go 用量",
          variant: "ghost",
          size: "small",
          disabled: state.busy,
          help: "刷新用量",
          onPress: () => {
            task.spawn(() => refresh(true));
          },
        }),
        ui.button({
          key: "open",
          text: "↗",
          label: "打开 OpenCode Console",
          variant: "ghost",
          size: "small",
          help: "打开 OpenCode Console",
          onPress: () => {
            System.OpenExternal("https://opencode.ai/console/go");
          },
        }),
      ]),
      meterRow("5h", "5 小时窗口", data && data.rolling, "minute"),
      meterRow("7d", "每周额度", data && data.weekly, "hour"),
      meterRow("30d", "每月额度", data && data.monthly, "hour"),
    ];

    if (state.error && data) {
      children.push(ui.text("刷新失败", { size: 10, color: "status-danger", noWrap: true }));
    }

    return ui.frame({ w: "full", direction: "col", px: 8, pb: 8 }, [
      ui.frame(
        {
          w: "full",
          direction: "col",
          gap: 4,
          pad: 8,
          radius: 8,
          fill: "surface-1",
          border: state.error && !data ? "status-danger" : "border-weak",
          borderWidth: 1,
          help: titleHelp,
          helpSide: "top",
        },
        children,
      ),
    ]);
  }

  ctx.AddSlot({
    id: "go-usage-footer",
    at: "sidebar.footer",
    order: 10,
    render: (view) =>
      view.Memo("go-usage-card", `${changed.Version()}:${view.dark ? "dark" : "light"}`, () => render()),
  });

  ctx.AddCommand({
    id: "refresh",
    title: "Go Usage: Refresh",
    description: "Refresh the OpenCode Go usage card",
    keywords: "opencode go usage quota refresh",
    group: "Go Usage",
    slash: { name: "go-usage-refresh" },
    run: () => {
      task.spawn(() => refresh(true));
    },
  });

  ctx.AddCommand({
    id: "open-console",
    title: "Go Usage: Open Console",
    description: "Open the OpenCode Console Go page",
    keywords: "opencode go usage console",
    group: "Go Usage",
    run: () => {
      System.OpenExternal("https://opencode.ai/console/go");
    },
  });
});
