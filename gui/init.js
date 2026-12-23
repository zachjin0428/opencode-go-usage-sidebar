const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");

const POLL_SECONDS = 60;
const RETRY_SECONDS = 5;

function resetHelp(T, value, precision) {
  if (!value) return T("reset.unknown");
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return T("reset.unknown");
  const diff = target - Date.now();
  if (diff <= 0) return T("reset.soon");
  if (precision === "minute") {
    const total = Math.floor(diff / 60_000);
    if (total < 1) return T("reset.in", { duration: T("duration.underMinute") });
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    if (hours > 0) {
      const duration =
        minutes > 0
          ? T("duration.hourMinute", { hours, minutes })
          : T("duration.hours", { hours });
      return T("reset.in", { duration });
    }
    return T("reset.in", { duration: T("duration.minutes", { minutes }) });
  }
  const totalHours = Math.floor(diff / 3_600_000);
  if (totalHours < 1) return T("reset.in", { duration: T("duration.underHour") });
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) {
    const duration =
      hours > 0 ? T("duration.dayHour", { days, hours }) : T("duration.days", { days });
    return T("reset.in", { duration });
  }
  return T("reset.in", { duration: T("duration.hours", { hours }) });
}

function tone(percent) {
  if (percent >= 90) return "status-danger";
  if (percent >= 70) return "status-warning";
  return "status-success";
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server");
  const System = ctx.GetService("System");
  const I18n = ctx.GetService("I18n");
  const changed = ctx.CreateSignal();
  const T = (key, args) => I18n.T(key, args);

  function formatUpdatedAt(ms) {
    const value = Number(ms);
    if (!Number.isFinite(value)) return "";
    try {
      return I18n.Date(value, "time");
    } catch {
      return new Date(value).toLocaleTimeString(undefined, { hour12: false });
    }
  }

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

  function meterRow(label, windowKey, meter, precision) {
    const has = meter && typeof meter.percent === "number";
    const used = has ? Math.max(0, Math.min(100, Math.round(meter.percent))) : 0;
    const color = has ? tone(used) : "surface-4";
    const pctColor = color === "status-success" || color === "surface-4" ? "text-weak" : color;
    const name = T(windowKey);

    let help;
    if (has) {
      help = T("row.help", {
        window: name,
        percent: used,
        limit: meter.status === "rate-limited" ? T("row.limit") : "",
        reset: resetHelp(T, meter.resetsAt, precision),
      });
    } else if (state.error) {
      help = T("row.failed", { window: name, error: state.error });
    } else {
      help = T("row.loading", { window: name });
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
    let titleHelp = T("title.default");
    if (state.error && !data) {
      titleHelp = T("title.failed", { error: state.error });
    } else if (state.error && data) {
      titleHelp = T("title.updatedFailed", {
        time: formatUpdatedAt(data.fetchedAt),
        error: state.error,
      });
    } else if (data && data.fetchedAt) {
      titleHelp = T("title.updated", { time: formatUpdatedAt(data.fetchedAt) });
    } else if (state.loading) {
      titleHelp = T("title.loading");
    }

    const children = [
      ui.row({ w: "full", align: "center", gap: 2 }, [
        ui.text(T("card.title"), {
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
          label: T("button.refresh.label"),
          variant: "ghost",
          size: "small",
          disabled: state.busy,
          help: T("button.refresh.help"),
          onPress: () => {
            task.spawn(() => refresh(true));
          },
        }),
        ui.button({
          key: "open",
          text: "↗",
          label: T("button.open.label"),
          variant: "ghost",
          size: "small",
          help: T("button.open.help"),
          onPress: () => {
            System.OpenExternal("https://opencode.ai/console/go");
          },
        }),
      ]),
      meterRow("5h", "window.rolling", data && data.rolling, "minute"),
      meterRow("7d", "window.weekly", data && data.weekly, "hour"),
      meterRow("30d", "window.monthly", data && data.monthly, "hour"),
    ];

    if (state.error && data) {
      children.push(ui.text(T("card.refreshFailed"), { size: 10, color: "status-danger", noWrap: true }));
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
    render: (view) => {
      const locale = I18n.Locale().id;
      return view.Memo(
        "go-usage-card",
        `${changed.Version()}:${view.dark ? "dark" : "light"}:${locale}`,
        () => render(),
      );
    },
  });

  let commandHandles = [];

  function registerCommands() {
    for (const handle of commandHandles) handle.Withdraw();
    commandHandles = [
      ctx.AddCommand({
        id: "refresh",
        title: T("command.refresh.title"),
        description: T("command.refresh.description"),
        keywords: "opencode go usage quota refresh",
        group: T("command.group"),
        slash: { name: "go-usage-refresh" },
        run: () => {
          task.spawn(() => refresh(true));
        },
      }),
      ctx.AddCommand({
        id: "open-console",
        title: T("command.open.title"),
        description: T("command.open.description"),
        keywords: "opencode go usage console",
        group: T("command.group"),
        run: () => {
          System.OpenExternal("https://opencode.ai/console/go");
        },
      }),
    ];
  }

  registerCommands();

  I18n.Changed.Connect(() => {
    registerCommands();
    changed.Fire();
  });
});
