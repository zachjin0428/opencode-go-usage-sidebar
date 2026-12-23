# Changelog

## 1.0.3

- Hovering a usage row now shows a reset countdown instead of an absolute date/time: 5h is precise to the minute, 7d and 30d are precise to the hour.
- No functional or compatibility changes from 1.0.2.

## 1.0.2

- Fix the sidebar card's right border being clipped: use a padded wrapper instead of horizontal margins on the full-width frame.
- No functional or compatibility changes from 1.0.1.

## 1.0.1

- Update the OpenDock / README introduction with a bilingual 中文 / English usage guide.
- Document version compatibility: v1.0.0+ for OpenCode Desktop 2.6.3+ (the December 18, 2026 update); previous v0.1.x for OpenCode Desktop 2.4–2.5.
- Add the GitHub link to the introduction.
- Keep the compact sidebar card from 1.0.0 (no UI change).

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
