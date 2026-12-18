# Changelog

## 1.0.1

- Add a bilingual (中文 / English) usage and compatibility guide to the sidebar card.
- State that v1.0.0+ supports OpenCode Desktop 2.6.3+ (the December 18, 2026 update) and that older OpenCode 2.4–2.5 should use v0.1.1.
- Add a clickable GitHub repository link to the card.

## 1.0.0

- Stable release of the Psychoscript Desktop plugin for OpenCode Desktop 2.6.3+.
- Add command palette commands: **Go Usage: Refresh** and **Go Usage: Open Console**.
- Add the `/go-usage-refresh` slash command.
- No breaking changes from 0.2.0; OpenCode Desktop 2.4–2.5 stays on 0.1.1.

## 0.2.0

- Migrate the Desktop GUI to Psychoscript (`gui/plugin.toml` + `gui/init.js`) for OpenCode Desktop 2.6.3+.
- Render in the native `sidebar.footer` slot using `@opencode/ui` nodes.
- Keep the server RPC (`usage`) and credential handling unchanged.
- Requires the `server-write` capability on first enable.

## 0.1.1

- Add GitHub repository metadata (`repository`, `homepage`, `bugs`).
- Add `@opencode/plugin` peer dependency so OpenDock detects OpenCode V2.
- Keep the `./gui-experimental` export for the Desktop card.

## 0.1.0

- Initial release.
- Shows OpenCode Go 5h / weekly / monthly usage in the bottom-left of the OpenCode Desktop left sidebar.
- 60-second polling, manual refresh, reset-time tooltips, color thresholds.
- Server-side credential resolution and typed RPC; no token reaches the window.
