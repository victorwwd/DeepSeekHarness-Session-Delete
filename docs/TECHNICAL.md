# Technical notes

This document is for maintainers and reviewers. For user-facing behavior see the [README](../README.md).

## Client half (`client.js`)

- **Session menu row** — registers one `order: 500` row in `sidebar.workspaces.session.menu.item`, the same list as the built-in pin / rename / fork / archive rows. While a session is busy the row is no longer disabled; it only drops opacity and shows a tooltip.
- **Clean session groups entry** — on the wide sidebar it uses `sidebar.workspaces.header.action` (`order: 10`, a 28 px icon button). On the collapsed narrow rail it uses `sidebar.footer.action` (`order: 20`). It renders nothing when there are no sessions to clean.
- **Overlays** — the confirmation dialog and cleanup panel live in the frame-wide `shell.overlay` slot (cleanup panel `order: 10`), so closing a menu cannot tear them down.
- **Cleanup panel actions** — one fixed footer bar only. With nothing selected it shows a hint; once selected, the same slot swaps to the count summary plus **Clear selection** and **Delete selected…**. **Learn more** and an icon-only close button (`aria-label` Close) live in the top-right corner. Esc and backdrop dismissal still work, and clearing the selection returns focus to **Select all**.
- **Busy state** — read from the host-injected `useSessionStatus` snapshot; the host re-checks before deleting.
- **Selection** — stored as a set of top-level session IDs. A group checkbox derives checked / indeterminate from its members; selecting a parent includes its hidden subtree members in the count.
- **Version** — `VERSION` is a manually synced copy of `package.json#version` (the client bundle cannot read `package.json` at runtime).

## Host half (`index.js`)

### Private endpoints

All three live under `/_dsh-session-clean` and use the plugin's own route registration, behind DSH's connection trust / authentication checks. On DSH 0.4 the route asks for route auth `required`; only an owner peer is admitted (other peers get 403). The client sends requests with same-origin credentials.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/_dsh-session-clean/status?sessionId=…` | Probe one session's subtree activity for the confirmation dialog |
| `POST` | `/_dsh-session-clean/precheck` | Body `{ sessionIds }`. Preflight activity, lineage and scope for the cleanup panel |
| `POST` | `/_dsh-session-clean/delete` | Body `{ sessionId, stopActivity? }`. Delete one top-level session and its subtree |

Limits: JSON request bodies are capped at 1 MiB. Precheck accepts up to 5000 deduplicated session IDs; the client sends them in chunks of 1000. Session IDs must match `[A-Za-z0-9_][A-Za-z0-9._-]{0,199}` — a `session-` prefix is not required.

### Delete pipeline

1. **Activity gate** — check the whole subtree via the `workspace/session-activity` waterfall plus `agent.status === 'running'`. Active work returns 409 with activity details unless the client confirms `stopActivity`.
2. **Archive members** — call the registry's public `archiveSession(id, { stopActivity })` for every known member. This stops activity, drops pins and freezes the row in archived state. A failure is rolled back. For an already-archived member that still reports activity, the plugin dispatches `workspace/session-stop` with the 0.4 request shape `{ sessionIds: [id] }`.
3. **Clean bound state** — remove reminders bound to the members (active reminders are handled by the archive/stop path; leftover ones go through `schedule.edit({ id, action: 'delete' })`) and remove their `session_auto_resume` `running` markers. These steps are fail-soft: failures are logged and do not block the main delete.
4. **Unload live members** — `flush` first, then unload resident members leaf-first with `SessionStore.liveEntryFor(session)` and the 0.4 entry's single-shot `detach()` (falling back to `detachEntered(entry)`). That emits `session/disposed` → `api-session/removed`, so the browser drops the row and the log writer closes before the transcript can be re-persisted. Because the 0.4 projection cache writes its detach checkpoint asynchronously on `session/disposed`, every member unloaded in this request gets a delayed residual cache purge (`residualPurgeMs`, 8 s by default).
5. **Detach workspace membership** — call the workspace entity's `detachSession` for each member. Registry access is through public APIs only; the workspace registry's storage domain is never written directly.
6. **Erase durable data** — remove each member's session directory (located from the persistence backend's `root` / `rootPath`, the listing's `location`, or a root scan), its `session_projcache` live-domain record plus backup files, and its spill directory under the temp directory. When the profile uses the opt-in DSH 0.4 SQLite Segment store, also validate its schema and erase the member's routing marker, exclusive Segments, events, derived rows, paths and cold archives (Segments shared by forks are kept; an unknown schema is left untouched). Retry, then verify with `sessionPersistence.stat` that the session is really gone.
7. **Finish** — call `unarchiveSession` for members confirmed fully removed. A member whose official worktree reclamation is still pending stays archived and is unarchived after background reclamation completes. A member still resident or still stored stays archived and is reported as a hidden fallback or a failure.

### Stop and timeout

When activity is detected the dialog's primary button becomes **Stop and delete**. The first click only switches the dialog to its stop-confirmation text; a second click sends `stopActivity: true`. The host stops the subtree and waits up to 15 seconds by default (`stopPollMs` 250 ms, configurable). If work does not drain in time it returns 409 `stop-timeout`, deletes nothing, and rolls back the archive/pin changes. New activity detected between precheck and confirmation requires another confirmation in the client.

### Worktrees

The plugin never deletes a checkout directly. Archiving schedules the official `dsh-experimental-worktree` reclamation; if `worktrees.cleanupOf` still reports `scheduled`, the member stays archived and is unarchived after reclamation finishes. Whether a checkout is actually removed depends on DSH's own rule for clean, unreferenced worktrees.

### Projection cache and durable verification

`session_projcache` is a write-behind, self-healing cache. The current domain uses per-record files under `storages/session_projcache/sessions/` (domain version 7); its table is `sessions`, keyed by the full session ID. Deleting must remove the key through the live domain and remove backup files too, or the next checkpoint would recreate the file. The final `sessionPersistence.stat` check is what separates a real deletion from a failed one.

### Failure and fallback states

- **Hidden fallback** — durable data was erased, but a resident session could not be unloaded (or an internal unload capability was unavailable). The member stays archived/hidden and the result reports `hidden`; it is visible under “show archived” and disappears after a DSH restart.
- **Still stored** — after the delete, `sessionPersistence.stat` still reports the session, or the SQLite Segment-store cleanup failed (unknown schema, mismatched marker, locked database, …). This is an error (`still-stored` or a specific `segment-store` entry), not a hidden success; the session stays archived and the response is `ok: false`.
- **Partial failure** — failed members remain listed/archived and are reported in the error details. The client keeps the cleanup panel available for a retry. A group is unregistered only when every member in the latest snapshot is fully deleted with no failure or hidden fallback; otherwise the group is kept and the reason is reported.

### Logging and startup cleanup

- Log file: `~/.dsh/logs/session-delete.log` by default. `DSH_HOME` / `DSH_SESSION_DELETE_HOME` can relocate the default path. Writes are asynchronous and serialized; the file rotates to `.1` above 1 MiB. Only session IDs and outcomes are recorded, never titles.
- On startup, `pruneDanglingIds` removes leftover archive/pin markers whose sessions no longer exist in the persistence listing (when the listing is non-empty and the root exists).

## Compatibility and tests

- **DSH 0.4.0-rc.1 and later 0.4.x releases** — `package.json` declares `engines.dsh: "^0.4.0-rc.1"`; the 0.2 / 0.3 compatibility branches were removed and those versions are no longer supported. The 0.4 contracts were checked against the running installation: `workspace/session-stop` (`{ sessionIds }`), `engines.dsh` evaluation, the `connection:authentication` service key, `AgentHandle` ownership, and the state of the official `workspaceRegistry.deleteSession()`.
- The official 0.4 `workspaceRegistry.deleteSession()` exists, but 0.4.0-rc.1's Web Agent controller still drops the caller-owned `AgentHandle`, and no `session-stop` listener disposes an ordinary live Web Agent, so the writer is never released; the SQLite persistence backend also reports `capabilities().delete === false`. The plugin therefore keeps its own ordered delete pipeline (which additionally cleans reminders, auto-resume markers, projection cache, spill and SQLite rows) instead of switching to the official `deleteSession()`.
- `npm test` runs: the declaration gate, the 0.4 host contract suite, the SQLite segment-store suite, the client pure-function suite, and two real-install smokes.
- The real-install smokes (`tools/smoke-real-dsh.mjs`, `tools/smoke-real-http.mjs`) print `SKIP` and pass when no DSH installation is visible to plain Node; they do not prove a live installation unless they actually run.
- The host contract suite covers activity gates, stop-and-delete, subtree classification, reminders/auto-resume, worktree cleanup, projection cache deletion, failure reporting and the route's auth checks. The client suite covers selection/snapshot logic, stop confirmation sets, navigation guards, locale and stylesheet lifecycle — not rendered React output.
- The real-install contract smoke (`tools/smoke-real-dsh.mjs`) and the real HTTP smoke (`tools/smoke-real-http.mjs`) passed against the desktop `0.4.0-rc.1` install (run with Electron Node). The current UI and screenshots come from an earlier `0.4.0-alpha.1` browser-form `dsh web` run and were not re-captured on desktop `0.4.0-rc.1`.
