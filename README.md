# OpenCode Go Usage Sidebar

[![GitHub](https://img.shields.io/badge/GitHub-source-181717?logo=github)](https://github.com/zachjin0428/opencode-go-usage-sidebar)

A compact **OpenCode Go** usage card in the **OpenCode Desktop** left sidebar footer. Its text follows the OpenCode interface language: 简体中文, 繁體中文, or English (other languages fall back to English).

![OpenCode Go usage card](assets/card.png)

## 用法 / Usage

- **中文**：左侧栏显示 **5h / 7d / 30d** 三个 Go 用量窗口。每 60 秒自动刷新；点 `↻` 立即刷新，悬停某一行查看重置倒计时（5h 精确到分，7d / 30d 精确到小时），点 `↗` 打开 Go 页面。命令面板可用 **“Go 用量：刷新”** / **“Go 用量：打开 Console”**（随界面语言），斜杠命令 `/go-usage-refresh`。
- **English**: shows the **5h / 7d / 30d** Go usage windows in the left sidebar. Auto-refreshes every 60 seconds; click `↻` to refresh now, hover a row for a reset countdown (5h to the minute, 7d / 30d to the hour), click `↗` to open the Go console. Command palette: **Go Usage: Refresh** / **Go Usage: Open Console**; slash command `/go-usage-refresh`.

## 语言 / Language

- **中文**：卡片文字和命令跟随 OpenCode 的界面语言（默认随系统语言，也可在“设置 → 偏好设置 → 语言”里指定）。内置 `zh`（简体中文）、`zht`（繁體中文）和 `en`（English）；其他界面语言回退到英文。切换语言后立即生效，无需重载插件。
- **English**: card text and commands follow the OpenCode interface language (system language by default, or chosen in Settings → Preferences → Language). Ships `zh` (Simplified Chinese), `zht` (Traditional Chinese) and `en` (English); other interface languages fall back to English. Switching the language applies immediately, without reloading the plugin.

## 版本兼容 / Version compatibility

- **v1.0.0+（含 1.0.0 / 1.0.1 / 1.0.2 / 1.0.3 / 1.1.0）**：适用于 **2026-12-18 更新后的 OpenCode Desktop 2.6.3+**（Psychoscript GUI）。
- **v1.0.0+ (including 1.0.0 / 1.0.1 / 1.0.2 / 1.0.3 / 1.1.0)**: for **OpenCode Desktop 2.6.3+ after the December 18, 2026 update** (Psychoscript GUI).
- **先前版本（v0.1.x）**：适用于更早的 **OpenCode Desktop 2.4–2.5**（旧版 GUI 格式）；v0.2.0 是 2.6.3 的首个 Psychoscript 版本，稳定版请使用 v1.0.0+。
- **Previous versions (v0.1.x)**: for earlier **OpenCode Desktop 2.4–2.5** (legacy GUI format); v0.2.0 was the first Psychoscript release for 2.6.3 — use v1.0.0+ for the stable release.

## GitHub

https://github.com/zachjin0428/opencode-go-usage-sidebar

## Features

- **5h / 7d / 30d** usage percentages with colored mini bars
- UI text and commands follow the OpenCode interface language (简体中文 / 繁體中文 / English; other languages fall back to English)
- **60-second auto-refresh**, plus a manual `↻` button
- Hover a row to see a **reset countdown** (5h in hours/minutes, 7d / 30d in days/hours)
- Color thresholds: green under 70%, yellow at 70–89%, red at 90%+
- `↗` opens the OpenCode Console Go page
- Command palette: **Go Usage: Refresh** and **Go Usage: Open Console**
- `/go-usage-refresh` slash command for an immediate refresh
- Uses the native `sidebar.footer` slot (Psychoscript `plugin.toml`)
- No database, no background process, no extra configuration

## Install

Requires **OpenCode Desktop 2.6.3 or newer**. The older 0.1.x line only works on the legacy Desktop GUI plugin API (2.4–2.5).

```bash
opencode plugin add opencode-go-usage-sidebar
```

Or add the package to your global config:

```jsonc
// ~/.config/opencode/opencode.jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-go-usage-sidebar"]
}
```

Reload OpenCode. On first run, the app asks to enable **Go Usage Sidebar** and lists the `server-write` capability (needed to call the local usage RPC). Enable it, then open the left sidebar; the card appears in its footer.

> If you already loaded this plugin from a local folder, remove or rename that local copy before installing the npm package. Otherwise both copies register the same UI and RPC id.

## Data and privacy

The server part resolves the active OpenCode Console credential:

1. the `opencode-go` integration, if connected;
2. otherwise the `opencode` integration (the normal Console login);
3. otherwise `OPENCODE_API_KEY`.

It then calls the official usage endpoint:

```text
GET https://opencode.ai/inference/go/v1/usage
```

The credential is used **only on the server**. The desktop card calls a typed local RPC (`opencode-go-usage-sidebar.usage`) and never receives the token.

## Behavior

| Window | Meaning |
| --- | --- |
| `5h` | rolling five-hour limit |
| `7d` | weekly limit, resets Monday 00:00 UTC |
| `30d` | monthly allowance, resets with the paid period |

The server caches the response for 30 seconds. The card polls every 60 seconds while the window is visible, and refreshes immediately when you click `↻`.

## Uninstall

```bash
opencode plugin remove opencode-go-usage-sidebar
```

## Development

The published package contains:

```text
src/index.ts        server entry: credential resolution, usage request, RPC
src/rpc.ts          typed RPC contract
gui/plugin.toml     Psychoscript manifest (contract 1.21, server-write capability)
gui/init.js         window half: sidebar.footer slot, native ui.* nodes
gui/locales/*.json  message catalogs: en, zh (简体中文), zht (繁體中文)
```

The server and the GUI share the RPC id `opencode-go-usage-sidebar`. `gui/plugin.toml` is loaded by OpenCode Desktop 2.6.3+; `init.js` is plain CommonJS (Psychoscript) and needs no build step.

## 中文说明

在 OpenCode Desktop 左侧栏底部的 footer 区域显示 OpenCode Go 的 `5h / 7d / 30d` 用量。

- 每 60 秒自动刷新，点 `↻` 立即刷新
- 悬停某一行可看重置倒计时（5h 精确到分，7d / 30d 精确到小时）
- 文字跟随 OpenCode 界面语言：简体中文 / 繁體中文 / English，其他语言回退到英文；切换语言立即生效
- 低于 70% 绿色，70%–89% 黄色，90% 及以上红色
- 点 `↗` 打开 OpenCode Console 的 Go 页面
- 命令面板：“**Go 用量：刷新**”和“**Go 用量：打开 Console**”（随界面语言）
- `/go-usage-refresh` 斜杠命令立即刷新
- 凭据只在服务端使用，不会传到页面
- **v1.0.0+（含 1.0.0 / 1.0.1 / 1.0.2 / 1.0.3 / 1.1.0）适用于 2026-12-18 更新后的 OpenCode Desktop 2.6.3+**
- **先前版本 v0.1.x 适用于更早的 OpenCode Desktop 2.4–2.5**（v0.2.0 是 2.6.3 的首个 Psychoscript 版本）
- 首次启用时 OpenCode 会请求 `server-write` 权限（用于调用本地 usage RPC），在弹窗或“设置 → 扩展 → 插件”里打开即可

安装：

```bash
opencode plugin add opencode-go-usage-sidebar
```

如果本机之前用本地目录加载过同一插件，请先移走本地副本，避免出现两个卡片。

## License

MIT
