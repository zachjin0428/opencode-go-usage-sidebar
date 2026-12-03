# Changelog

## 0.1.1

- Add GitHub repository metadata (`repository`, `homepage`, `bugs`).
- Add `@opencode/plugin` peer dependency so OpenDock detects OpenCode V2.
- Keep the `./gui-experimental` export for the Desktop card.

## 0.1.0

- Initial release.
- Shows OpenCode Go 5h / weekly / monthly usage in the bottom-left of the OpenCode Desktop left sidebar.
- 60-second polling, manual refresh, reset-time tooltips, color thresholds.
- Server-side credential resolution and typed RPC; no token reaches the window.
