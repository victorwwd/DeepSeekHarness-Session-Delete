# DeepSeekHarness Session Delete

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[Changelog](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [简体中文](README.zh.md)

**Permanently delete DeepSeek Harness sessions — one at a time, or a whole group at once.**

DeepSeek Harness has archive, rename and fork, but no way to delete a conversation. This plugin adds the missing red **Delete session** row to every session's `⋯` menu, with a confirmation dialog in front of it. Deletion is real: it removes the conversation and its subagent / side-conversation subtree, clears its projection cache, reminders and auto-resume markers, and removes its spilled tool output. Running sessions can be stopped first and then deleted.

> **Irreversible, by design.** There is no undo and no recycle bin. Attachments and sessions you forked yourself are kept. See [What is deleted and what is kept](#what-is-deleted-and-what-is-kept).

![Animated demo: open a session's ⋯ menu, choose Delete session, confirm, and see Session deleted](docs/hero.gif)

![Animated demo: open Clean session groups, select Docs Cleanup and Ungrouped, confirm Selected sessions only, and see Deleted 6 session(s)](docs/cleanup.gif)

## Install

**Primary tested target: the DeepSeek Harness desktop app.** The browser-form `dsh web` profile is expected to work — the plugin uses only web-surface APIs — but has not been separately tested across versions; web users try it at their own risk.

```bash
# npm (recommended)
dsh plugin --profile desktop add dsh-session-clean

# GitHub
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

Restart DSH afterwards (the software build has no hot reload; restart the `dsh web` process instead).

```bash
# upgrade — add does not upgrade by itself
dsh plugin --profile desktop add dsh-session-clean@<version>

# uninstall
dsh plugin --profile desktop remove dsh-session-clean
```

## What you get

- **Delete session** in every `⋯` menu, archived sessions included.
- **Subagents and side conversations** are deleted with their parent; **forked sessions and attachments** are kept.
- **Stop and delete** for sessions that are still running.
- **Clean session groups** from the Workspaces header: pick whole groups, or expand a group and select individual sessions.
- Immediate refresh. If you deleted the session you were viewing, the view moves to a fresh session in the same workspace.

## Delete a session

1. Hover a session in the sidebar, click `⋯`, then **Delete session**.

   ![Session menu with Delete session highlighted](docs/01-session-menu.png)

2. Check the confirmation — it names the session and explains what will be removed and what stays.

   ![Delete this session? confirmation dialog](docs/02-delete-confirm.png)

3. Click **Delete permanently**. The session disappears immediately; if you were viewing it, the app opens a fresh session in the same workspace, and a **Session deleted** toast confirms the result.

### If the session is running

The menu item stays available. When the confirmation opens, the plugin checks the session's whole subtree for running turns, subagents, background jobs and reminders. If anything is active, the dialog says what is in progress and changes its primary button to **Stop and delete**.

![Running session confirmation with Stop and delete](docs/03-stop-and-delete.png)

Click **Stop and delete** and confirm once more: the plugin cancels the running work, removes the session's reminders, then deletes. If the work does not finish within the timeout (15 seconds by default), nothing is deleted and the archive / pin changes are rolled back.

## Clean session groups

The trash icon at the right of the **Workspaces** header opens **Clean session groups** (on a collapsed narrow sidebar, the same icon sits in the footer).

1. Only groups that contain sessions are listed; **Ungrouped** collects sessions that no group owns.
2. Groups start collapsed. Check a group to pick every top-level session in it, or expand it with the chevron to pick individual sessions. **Select all** covers everything.
3. Subagent sessions and side conversations do not get their own rows: they ride with their parent, and the selection count includes those hidden members. Rows carry **Archived** / hidden-member tags and running counts.
4. A fixed action bar at the bottom of the panel prompts you to select sessions when none are selected. With a selection active it shows `N selected across M groups`, with **Clear selection** and **Delete selected…**. The next dialog lists exactly what will be deleted. **Learn more** and an **×** close button sit in the top-right corner (Esc or clicking the backdrop also closes the panel).

![Clean session groups panel with all 3 groups / 10 sessions selected and the footer showing the count, Clear selection and Delete selected…](docs/04-cleanup-groups.png)

![Batch confirmation for the selected sessions](docs/05-cleanup-confirm.png)

![Deleted 3 session(s) toast](docs/06-cleanup-done.png)

### Removing a group — three different actions

| What you do | Sessions | The group |
|---|---|---|
| Shipped **Delete workspace** | kept — moved to Ungrouped | unregistered |
| Panel → **Sessions only** / **Selected sessions only** | deleted | kept |
| Panel → **Clean and remove group** / **Clean and remove selected groups** | deleted | unregistered |
| Panel → select only some sessions → **Delete selected sessions** | selected deleted | unchanged |

- Remove-group options appear only for whole-group or select-all cleanups. Selecting part of a group only deletes those sessions.
- **Ungrouped** is not a workspace: it can be cleaned, but has no remove-group action.
- A group is unregistered only after every member in its latest snapshot is fully deleted, with no failure or hidden fallback. Otherwise it is kept and the reason is reported.
- **Sessions only** leaves an empty group that no longer appears in the cleanup panel, but it still exists in the workspace picker.

## What is deleted and what is kept

| | |
|---|---|
| ✅ Deleted | The session, its recursive subagent / side-conversation subtree, projection caches (title, outline, token stats), spilled tool output, sidebar bookkeeping (group, pin, archive) |
| ✅ Deleted | Reminders and auto-resume markers bound to those sessions; worktree reclamation is triggered through DSH's own rules, and members stay archived while reclamation is pending |
| ❌ Kept | Attachments under `~/.dsh/attachments/` — content-addressed and shared between conversations |
| ❌ Kept | Sessions you explicitly forked out, and independent sessions produced by rewind |
| ❌ Kept | This plugin's log (`~/.dsh/logs/session-delete.log`, rotated to `.1` above 1 MiB; titles are never recorded) |
| ❌ Kept | Copies other plugins keep in their own databases; reminders, auto-resume markers and spill directories belonging to other sessions |

## When a delete is not fully successful

- **Hidden fallback** — the data is gone, but this DSH build could not remove the session from the live store. The plugin archives and hides it and tells you; it is visible under “show archived” and disappears for good after a DSH restart.
- **Partly deleted / failed** — a failed precheck, a stop timeout, a persistence check that still finds the session, or a member that cannot be removed is reported with the failed items. Remaining sessions stay listed or archived for a retry, and the group is not removed.
- **Stop timeout** — the stop request did not let the work finish in time. Nothing is deleted and the archive / pin changes are rolled back.

## Compatibility

| | |
|---|---|
| DeepSeek Harness | **DSH 0.4.0-rc.1 and later 0.4.x releases** (`package.json` declares `engines.dsh: "^0.4.0-rc.1"`); 0.2 and 0.3 are no longer supported. Verified against the desktop `0.4.0-rc.1` install with the real-install contract and HTTP smokes |
| Profile | **desktop: tested and supported.** Browser-form `dsh web`: expected to work, not separately tested across versions |
| Node | ships with the DSH runtime; no separate install needed (real-install smoke uses Node ≥ 24 or the desktop runtime's Electron Node) |
| Capability class | UI & experience |

## FAQ

- **Can I undo a delete?** No. There is no recycle bin. Use archive if you might want a conversation back.
- **Can I delete an archived session?** Yes — it has the same `⋯` menu.
- **Can I delete a session that is replying?** Yes. The dialog shows the active work; **Stop and delete** asks once more and stops it before deleting. If stopping times out, nothing is deleted.
- **What happens to sessions forked from this one?** They are kept. Subagent sessions and side conversations are deleted with their parent.
- **What about worktrees?** The plugin never deletes a checkout directly. Archiving triggers DSH's own worktree reclamation, which only removes clean, unreferenced checkouts; if reclamation is queued, the member stays archived until it finishes.
- **Do I need to restart?** No. Only a session hidden by the fallback needs a restart to disappear for good.
- **Does it phone home?** No network calls, no telemetry.

## Permissions & privacy

- Three private endpoints inside your DSH process: `/_dsh-session-clean/{status,precheck,delete}`, behind DSH's connection trust / authentication checks; owner only, not reachable from outside.
- Touches only the selected sessions and their subtrees: the session store (default `~/.dsh/sessions/…`, relocatable via `DSH_HOME`), `session_projcache`, temp spill directories, workspace bookkeeping, and bound reminders / auto-resume markers.
- Workspace changes go through the official public APIs, never by writing the workspace registry's storage domain directly.
- No network calls, no telemetry.

## Development

The plugin is a single client bundle (`client.js`) and host module (`index.js`). `npm test` runs the declaration gate, the 0.4 host contract suite, the SQLite segment-store suite, the client pure-function suite, and two opt-in real-install smokes (skipped when DSH is not locatable by plain Node; the real 0.4 run uses the desktop runtime's Electron Node).

See [docs/TECHNICAL.md](docs/TECHNICAL.md) for the slot / protocol reference, the delete pipeline, capability probes and log details. Chinese: [docs/TECHNICAL.zh.md](docs/TECHNICAL.zh.md).

## License

MIT

---

<div align="center">

[Changelog](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [简体中文](README.zh.md)

</div>
