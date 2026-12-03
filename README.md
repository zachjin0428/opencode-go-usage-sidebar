# OpenCode Go Usage Sidebar

[![GitHub](https://img.shields.io/badge/GitHub-source-181717?logo=github)](https://github.com/zachjin0428/opencode-go-usage-sidebar)

A compact **OpenCode Go** usage card in the bottom-left of the **OpenCode Desktop** left sidebar, above **Automations**.

![OpenCode Go usage card](assets/card.png)

## Features

- **5h / 7d / 30d** usage percentages with colored mini bars
- **60-second auto-refresh**, plus a manual `↻` button
- Hover a row to see its **reset time**
- Color thresholds: green under 70%, yellow at 70–89%, red at 90%+
- `↗` opens the OpenCode Console Go page
- Works with the default horizontal-tabs sidebar and with the `vertical-tabs-footer` layout
- No database, no background process, no extra configuration

## Install

Requires **OpenCode Desktop 2.4.x** (the Desktop GUI plugin API is experimental).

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

Reload OpenCode, then open the left sidebar. The card appears above **Automations**.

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
src/index.ts          server entry: credential resolution, usage request, RPC
src/rpc.ts            typed RPC contract
gui-experimental.cjs  Desktop card: plain DOM, injected into the sidebar footer
```

The server and the GUI share the RPC id `opencode-go-usage-sidebar`. The GUI is a prebuilt CommonJS file because OpenCode Desktop loads `./gui-experimental` directly.

## 中文说明

在 OpenCode Desktop 左侧栏左下角显示 OpenCode Go 的 `5h / 7d / 30d` 用量，位置在 **Automations** 上方。

- 每 60 秒自动刷新，点 `↻` 立即刷新
- 悬停某一行可看重置时间
- 低于 70% 绿色，70%–89% 黄色，90% 及以上红色
- 点 `↗` 打开 OpenCode Console 的 Go 页面
- 凭据只在服务端使用，不会传到页面
- 支持默认横向标签布局和 `vertical-tabs-footer` 布局

安装：

```bash
opencode plugin add opencode-go-usage-sidebar
```

如果本机之前用本地目录加载过同一插件，请先移走本地副本，避免出现两个卡片。

## License

MIT
