/**
 * Client half of the `dsh-session-clean` bundle.
 *
 * Registers one row in the shipped `sidebar.workspaces.session.menu.item`
 * list — the same list the built-in pin / rename / fork / archive rows live
 * in — so "Delete session" appears in every session's "…" menu at order 500
 * (after archive), including archived rows.
 *
 * The row greys itself while the session owns live work by selecting from the
 * host-provided `useSessionStatus` snapshot, the same store the sidebar's
 * "进行中" status uses. The Host re-checks before deleting, so this is
 * presentation, not enforcement.
 *
 * Structure note (the lesson from the first cut): a menu row unmounts with
 * its menu, so the confirm dialog and the result toast must NOT live inside
 * the row component. Like the shipped archive flow, they hang off the
 * frame-wide `shell.overlay` slot and talk to the row through a tiny
 * module-level request store — closing the menu cannot kill a pending dialog.
 */

window.__ModuleLoader__.load({
  id: 'dsh-session-clean',
  factory(require) {
    // Human-synced copy of package.json#version: client bundles cannot read
    // package.json at runtime. Bump together with `npm version`.
    const VERSION = '1.6.6'

    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-session-clean'
    const DICT = {
      zh: {
        menu: '删除会话',
        menuBusy: '会话运行中：确认框里可以先停止再删除',
        confirmTitle: '删除此会话？',
        confirmDesc: '将永久删除「{title}」的对话记录与本地数据，删除后无法恢复。',
        confirmNote: '子代理会话和旁支对话会一并删除；分叉出去的会话和附件不会删除。\n删除当前正在查看的会话后，会自动切到同工作区的新会话。\n若暂时无法彻底移除，会先隐藏并立即告知你。',
        confirmSubtree: '连同它的 {n} 个子代理会话一起删除。',
        confirmSides: '连同它的 {n} 个旁支对话（只能从这个会话打开，侧栏里看不到）一起删除。',
        confirmForks: '由此分叉的 {n} 个会话不会被删除。',
        confirmActive: '会话还有进行中的工作：{kinds}。可以先停止再删除。',
        stopAndDelete: '停止并删除',
        stopConfirm: '确定要停止并删除吗？会取消运行中的回合、子代理和后台任务，并删除它的提醒。',
        stopTimeout: '已请求停止，但工作没能及时结束，本次没有删除，请稍后再试。',
        kindTurn: '运行中的回合',
        kindSubagent: '子代理',
        kindJob: '后台任务',
        kindSchedule: '提醒',
        kindUnknown: '无法确认的活动',
        confirmBusy: '会话仍有进行中的工作，无法删除。',
        confirmAction: '永久删除',
        cancel: '取消',
        deleting: '正在删除…',
        done: '会话已删除',
        donePartial: '只删除了一部分：{message}',
        doneUnloaded: '会话已删除：数据已清除，列表里也不会再出现',
        doneLive: '数据已删除，但这次没能把会话彻底移除：先临时藏了起来（切到「显示已归档」能看到），重启 DSH 后彻底消失',
        failed: '删除失败：{message}',
        cleanupFooter: '清理会话分组',
        cleanupTitle: '清理会话分组',
        cleanupDesc: '选择一个或多个分组，删除它们下面的全部会话；也可以展开分组，只勾选其中的会话。此操作不可恢复，运行中的会话可先停止再清理。',
        cleanupEmpty: '还没有可清理的分组',
        cleanupEmptyHint: '带有会话的分组会显示在这里。',
        cleanupCount: '{n} 个会话',
        cleanupCountTotal: '共 {n} 个会话',
        cleanupBusyTag: '{n} 个运行中',
        cleanupBusyHint: '包含 {n} 个运行中的会话，可在确认框中停止后再清理',
        cleanupBusyStop: '有 {n} 个会话仍有进行中的工作（{kinds}），整批没有删除。可以停止它们再删。',
        stopAndRemove: '停止并移除分组',
        cleanupBatchStopRemove: '停止并移除所选分组',
        cleanupAction: '清空',
        cleanupActionAria: '清空「{title}」的会话',
        cleanupSelectAll: '全选',
        cleanupSelectAllHint: '全选所有分组中的会话',
        cleanupSelectAllUnavailable: '当前没有可勾选的会话',
        cleanupSelectAria: '选择整个「{title}」分组',
        cleanupSummary: '共有 {groups} 个分组，{sessions} 个会话',
        cleanupSelectedSummary: '已选 {sessions} 个会话（涉及 {groups} 个分组）',
        cleanupSelectedNone: '勾选会话后可批量删除',
        cleanupSelectionAria: '已选会话的批量操作',
        cleanupClearSelection: '取消选择',
        cleanupBatchDelete: '批量删除…',
        cleanupBatchDeleteAria: '批量删除已选的 {sessions} 个会话（涉及 {groups} 个分组）',
        cleanupExpandAria: '展开「{title}」的会话',
        cleanupCollapseAria: '折叠「{title}」的会话',
        cleanupSessionListAria: '「{title}」中的会话',
        cleanupSessionSelectAria: '选择会话「{title}」',
        cleanupSessionArchivedTag: '已归档',
        cleanupSessionHiddenTag: '含 {n} 个隐藏会话',
        cleanupSessionsConfirmTitle: '清理所选会话？',
        cleanupSessionsConfirmDesc: '将永久删除所选的 {sessions} 个会话及其本地数据，删除后无法恢复。',
        cleanupSessionsConfirmAction: '删除所选会话',
        cleanupSessionsOnlyNote: '只删除上面列出的所选会话，不会移除它们所在的分组。',
        cleanupLearnMore: '了解更多',
        cleanupLearnMoreHref: 'https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/blob/main/README.zh.md',
        cleanupConfirmTitle: '清空「{title}」的全部会话？',
        cleanupConfirmDesc: '将永久删除该分组下的 {n} 个会话及其本地数据，删除后无法恢复。',
        cleanupBusyBlocked: '有 {n} 个会话正在运行，已整批取消：请等它们结束再来',
        cleanupWorking: '正在删除 {done}/{total}…',
        cleanupDone: '已删除 {n} 个会话',
        cleanupPartial: '已删除 {n} 个，失败 {m} 个',
        cleanupPartialNote: '已删除 {n} 个会话，失败 {m} 个。剩余会话仍在列表中，可稍后重试。',
        cleanupRemovePartial: '已删除 {n} 个会话，仍有 {m} 个失败；分组没有移除，剩余会话仍在列表中。',
        cleanupPrecheckFailed: '预检请求失败，未删除任何会话：{message}',
        cleanupFailedItems: '失败的会话：{items}',
        cleanupScopeChanged: '分组内容已变化或列表正在刷新，本次未删除。请返回列表重新选择。',
        cleanupHidden: '{n} 个会话仍驻留内存，只是被隐藏，并未彻底删除。',
        cleanupIncomplete: '有会话未在此次删除中完成清理。',
        cleanupRemoveSkipped: '会话未全部彻底删除，分组已保留。',
        cleanupRemoveGroupFailed: '移除「{title}」失败：{message}',
        cleanupClose: '关闭',
        cleanupBack: '返回',
        cleanupConfirmAction: '仅清空会话',
        cleanupActionRemove: '清空并移除分组',
        cleanupButtonHints: '「仅清空会话」：删除全部会话，保留分组\n「清空并移除分组」：会话和分组一起删除',
        cleanupBatchConfirmTitle: '批量清理所选分组？',
        cleanupBatchConfirmDesc: '将永久删除所选的 {groups} 个分组中的 {sessions} 个会话及其本地数据，删除后无法恢复。',
        cleanupBatchConfirmAction: '仅清空所选会话',
        cleanupBatchActionRemove: '清空并移除所选分组',
        cleanupBatchButtonHints: '「仅清空所选会话」：只删除会话，保留所选分组\n「清空并移除所选分组」：会话和所选分组一起删除',
        cleanupBatchRemoveDone: '已清空并移除 {groups} 个分组，共删除 {sessions} 个会话',
        cleanupBatchRemovePartial: '已删除 {n} 个会话，仍有 {m} 个失败；所选分组没有移除。',
        cleanupBatchRemoveFailed: '会话已清空，但有 {m} 个分组移除失败：{message}',
        cleanupRemoveDone: '已清空并移除「{title}」',
        cleanupRemoveUnavailable: '当前 DSH 版本不支持移除分组，会话已清空。',
        cleanupUngrouped: '未分组',
        cleanupUngroupedHint: '不属于任何分组的会话（删掉的分组留下的、或新建时没选分组）',
        cleanupArchivedTag: '{m} 个不在列表',
        cleanupArchivedNote: '其中 {m} 个在默认视图里看不到（已归档 / 子代理等），也会一并删除。',
      },
      en: {
        menu: 'Delete session',
        menuBusy: 'Session is running: the dialog can stop it first',
        confirmTitle: 'Delete this session?',
        confirmDesc: 'This permanently deletes “{title}” — its chat history and local data. It cannot be undone.',
        confirmNote: 'Subagent sessions and side conversations go with it; forked sessions and attachments are kept.\nDeleting the session you are viewing moves the view to a fresh session in the same workspace.\nIf a full delete is not possible, the session is hidden and you are told immediately.',
        confirmSubtree: 'Its {n} subagent session(s) are deleted with it.',
        confirmSides: 'Its {n} side conversation(s) (opened only from this session, never listed in the sidebar) are deleted with it.',
        confirmForks: '{n} session(s) forked from it will be kept.',
        confirmActive: 'The session still has work in progress: {kinds}. You can stop it and delete.',
        stopAndDelete: 'Stop and delete',
        stopConfirm: 'Stop and delete? This cancels the running turn, subagents and background jobs, and removes its reminders.',
        stopTimeout: 'Stop was requested but the work did not finish in time; nothing was deleted. Try again shortly.',
        kindTurn: 'running turn',
        kindSubagent: 'subagents',
        kindJob: 'background jobs',
        kindSchedule: 'reminders',
        kindUnknown: 'unverifiable activity',
        confirmBusy: 'The session still has work in progress and cannot be deleted.',
        confirmAction: 'Delete permanently',
        cancel: 'Cancel',
        deleting: 'Deleting…',
        done: 'Session deleted',
        donePartial: 'Only partly deleted: {message}',
        doneUnloaded: 'Session deleted: the data is gone and it will not come back in the list',
        doneLive: 'The data is deleted, but the session itself could not be fully removed this time: it is hidden for now (visible under “show archived”) and disappears for good after a DSH restart',
        failed: 'Delete failed: {message}',
        cleanupFooter: 'Clean session groups',
        cleanupTitle: 'Clean session groups',
        cleanupDesc: 'Pick one or more groups to delete every session they contain, or expand a group to select individual sessions. This cannot be undone; running sessions can be stopped before cleaning.',
        cleanupEmpty: 'No groups to clean yet',
        cleanupEmptyHint: 'Groups with sessions will appear here.',
        cleanupCount: '{n} sessions',
        cleanupCountTotal: '{n} sessions in total',
        cleanupBusyTag: '{n} running',
        cleanupBusyHint: '{n} running — confirm to stop them before cleaning',
        cleanupBusyStop: '{n} session(s) still have work in progress ({kinds}); nothing was deleted. You can stop them and delete.',
        stopAndRemove: 'Stop and remove group',
        cleanupBatchStopRemove: 'Stop and remove selected groups',
        cleanupAction: 'Clean',
        cleanupActionAria: 'Clean sessions in “{title}”',
        cleanupSelectAll: 'Select all',
        cleanupSelectAllHint: 'Select all sessions in all groups',
        cleanupSelectAllUnavailable: 'No sessions can be selected right now',
        cleanupSelectAria: 'Select all of “{title}”',
        cleanupSummary: '{groups} groups, {sessions} sessions in total',
        cleanupSelectedSummary: '{sessions} selected across {groups} groups',
        cleanupSelectedNone: 'Select sessions to delete them in bulk',
        cleanupSelectionAria: 'Bulk actions for selected sessions',
        cleanupClearSelection: 'Clear selection',
        cleanupBatchDelete: 'Delete selected…',
        cleanupBatchDeleteAria: 'Delete the {sessions} selected sessions across {groups} groups',
        cleanupExpandAria: 'Expand the sessions in “{title}”',
        cleanupCollapseAria: 'Collapse the sessions in “{title}”',
        cleanupSessionListAria: 'Sessions in “{title}”',
        cleanupSessionSelectAria: 'Select session “{title}”',
        cleanupSessionArchivedTag: 'Archived',
        cleanupSessionHiddenTag: '{n} hidden session(s) included',
        cleanupSessionsConfirmTitle: 'Clean the selected sessions?',
        cleanupSessionsConfirmDesc: 'This permanently deletes the {sessions} selected session(s) and their local data. It cannot be undone.',
        cleanupSessionsConfirmAction: 'Delete selected sessions',
        cleanupSessionsOnlyNote: 'Only the selected sessions above are deleted; the groups they belong to are kept.',
        cleanupLearnMore: 'Learn more',
        cleanupLearnMoreHref: 'https://github.com/Ansellwan/DeepSeekHarness-Session-Delete#readme',
        cleanupConfirmTitle: 'Delete every session in “{title}”?',
        cleanupConfirmDesc: 'This permanently deletes the {n} session(s) in that group and their local data. It cannot be undone.',
        cleanupBusyBlocked: '{n} session(s) are running, so the whole batch was cancelled — try again once they finish',
        cleanupWorking: 'Deleting {done}/{total}…',
        cleanupDone: 'Deleted {n} session(s)',
        cleanupPartial: 'Deleted {n}, {m} failed',
        cleanupPartialNote: 'Deleted {n} session(s); {m} failed. The remaining sessions are still listed and can be retried.',
        cleanupRemovePartial: 'Deleted {n} session(s); {m} failed. The group was not removed, and the remaining sessions are still listed.',
        cleanupPrecheckFailed: 'The pre-flight request failed; nothing was deleted: {message}',
        cleanupFailedItems: 'Failed sessions: {items}',
        cleanupScopeChanged: 'The group contents changed or the list is refreshing. Nothing was deleted; go back and select again.',
        cleanupHidden: '{n} session(s) are still in memory and were hidden, not fully removed.',
        cleanupIncomplete: 'Some sessions did not finish cleaning up.',
        cleanupRemoveSkipped: 'The group was kept because not every session was fully removed.',
        cleanupRemoveGroupFailed: 'Could not remove “{title}”: {message}',
        cleanupClose: 'Close',
        cleanupBack: 'Back',
        cleanupConfirmAction: 'Sessions only',
        cleanupActionRemove: 'Clean and remove group',
        cleanupButtonHints: '“Sessions only”: delete every session and keep the group.\n“Clean and remove group”: delete the sessions and the group together.',
        cleanupBatchConfirmTitle: 'Clean the selected groups?',
        cleanupBatchConfirmDesc: 'This permanently deletes the {sessions} session(s) across the {groups} selected group(s) and their local data. It cannot be undone.',
        cleanupBatchConfirmAction: 'Selected sessions only',
        cleanupBatchActionRemove: 'Clean and remove selected groups',
        cleanupBatchButtonHints: '“Selected sessions only”: delete every session and keep the selected groups.\n“Clean and remove selected groups”: delete the sessions and the selected groups together.',
        cleanupBatchRemoveDone: 'Cleaned and removed {groups} group(s); deleted {sessions} session(s)',
        cleanupBatchRemovePartial: 'Deleted {n} session(s); {m} failed. No selected group was removed.',
        cleanupBatchRemoveFailed: 'Sessions were cleaned, but {m} group(s) could not be removed: {message}',
        cleanupRemoveDone: 'Cleaned and removed “{title}”',
        cleanupRemoveUnavailable: 'This DSH build cannot unregister a workspace; the sessions were cleaned.',
        cleanupUngrouped: 'Ungrouped',
        cleanupUngroupedHint: 'Sessions no group owns (left by a deleted group, or started without one)',
        cleanupArchivedTag: '{m} hidden',
        cleanupArchivedNote: 'This also deletes {m} entry(ies) the default view hides (archived / subagent etc.).',
      },
    }

    const STYLE_ID = 'dsh-session-clean-style'

    function ensureStyles() {
      // A duplicate/concurrent apply reuses the owner's stylesheet and updates
      // its text, but never claims the teardown — disposing the duplicate must
      // leave the live owner untouched.
      const existing = document.getElementById(STYLE_ID)
      const owner = existing === null
      const style = owner ? document.createElement('style') : existing
      if (owner) style.id = STYLE_ID
      style.textContent = `
.dsh-sd-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
  background: var(--dsw-alias-bg-mask-1);
  animation: dsh-sd-fade-in 160ms var(--ds-ease-in-out);
}
.dsh-sd-dialog {
  box-sizing: border-box;
  border: 0;
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  box-shadow: var(--dsw-elevation-prominent), var(--dsw-shadow-lv3);
  overflow: hidden;
  animation: dsh-sd-dialog-in 180ms var(--ds-ease-in-out);
}
.dsh-sd-dialog:focus { outline: none; }
.dsh-sd-panel {
  display: flex;
  flex-direction: column;
  width: min(760px, calc(100vw - 40px));
  max-height: min(86vh, 720px);
  max-height: min(calc(100dvh - 48px), 720px);
}
.dsh-sd-panel-head { flex: none; padding: 26px 32px 16px; }
.dsh-sd-heading { display: flex; align-items: center; gap: 12px; min-width: 0; }
.dsh-sd-title-icon { display: inline-flex; flex: none; align-items: center; justify-content: center; color: var(--dsw-alias-state-business-primary); }
.dsh-sd-title { margin: 0; min-width: 0; font-size: 24px; line-height: 34px; font-weight: 600; letter-spacing: -.2px; color: var(--dsw-alias-label-primary); }
.dsh-sd-head-actions { display: flex; flex: none; align-items: center; gap: 6px; margin-left: auto; }
.dsh-sd-help, .dsh-sd-close {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.dsh-sd-help { text-decoration: none; }
@media (hover: hover) {
  .dsh-sd-help:hover, .dsh-sd-close:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
}
.dsh-sd-close:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
.dsh-sd-close:disabled { opacity: .4; cursor: not-allowed; }
.dsh-sd-desc { margin: 10px 0 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dsh-sd-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 10px 14px;
  border-radius: var(--dsw-radius-md);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
  line-height: 22px;
}
.dsh-sd-summary-icon { display: inline-flex; flex: none; align-items: center; color: var(--dsw-alias-state-business-primary); }
.dsh-sd-summary strong { color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); font-weight: 600; font-variant-numeric: tabular-nums; }
.dsh-sd-summary-text { flex: 1; min-width: 0; }
.dsh-sd-select-all { margin-left: auto; }
.dsh-sd-row-check { margin-left: -1px; }
.dsh-sd-checkbox { position: relative; display: inline-flex; flex: none; align-items: center; gap: 7px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; cursor: pointer; }
.dsh-sd-checkbox.is-disabled { color: var(--dsw-alias-label-tertiary); cursor: not-allowed; }
.dsh-sd-checkbox-input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
.dsh-sd-checkbox-box {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  box-sizing: border-box;
  border: 1.5px solid var(--dsw-alias-border-l4);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary-foreground);
  transition: background-color 140ms ease, border-color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-checkbox:hover:not(.is-disabled) .dsh-sd-checkbox-box { border-color: var(--dsw-alias-state-business-primary); }
}
.dsh-sd-checkbox-input:checked + .dsh-sd-checkbox-box,
.dsh-sd-checkbox-input:indeterminate + .dsh-sd-checkbox-box {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-primary);
}
.dsh-sd-checkbox-input:focus-visible + .dsh-sd-checkbox-box { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.dsh-sd-checkbox.is-disabled .dsh-sd-checkbox-box { opacity: .45; background: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, var(--dsw-alias-bg-layer-2)); }
.dsh-sd-checkbox-label { white-space: nowrap; cursor: inherit; }
.dsh-sd-checkbox-dash { width: 8px; height: 2px; border-radius: 2px; background: currentColor; }
.dsh-sd-groups {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding: 0 32px 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.dsh-sd-group-block { display: flex; flex: none; flex-direction: column; min-width: 0; }
.dsh-sd-expander {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 32px;
  box-sizing: border-box;
  margin: 0 0 0 -4px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-expander:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
}
.dsh-sd-expander:focus-visible { outline-offset: -2px; }
.dsh-sd-expander:disabled { opacity: .35; cursor: not-allowed; }
.dsh-sd-group {
  display: flex;
  flex: none;
  align-items: center;
  gap: 14px;
  min-height: 60px;
  box-sizing: border-box;
  padding: 9px 12px 9px 16px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
  transition: background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-group:hover {
    border-color: var(--dsw-alias-border-l3);
    background: var(--dsw-alias-card-fill-hover);
    box-shadow: var(--dsw-shadow-lv1);
  }
}
.dsh-sd-group[data-selected="true"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, var(--dsw-alias-bg-layer-2));
}
@media (hover: hover) {
  .dsh-sd-group[data-selected="true"]:hover {
    border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 50%, var(--dsw-alias-border-l2));
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-2));
  }
}
.dsh-sd-group-icon { display: inline-flex; flex: none; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); }
.dsh-sd-group-main { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-sd-group-title-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dsh-sd-group-title { min-width: 0; overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 22px; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-flag {
  display: inline-flex;
  flex: none;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--dsw-alias-state-warn-tertiary);
  color: color-mix(in srgb, var(--dsw-alias-state-warn-label) 70%, var(--dsw-alias-label-primary));
  font-size: 11.5px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}
.dsh-sd-flag[data-tone="danger"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-2));
  color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary));
}
.dsh-sd-path { min-width: 0; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-count-pill {
  flex: none;
  padding: 5px 13px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-sd-icon-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 40px;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-icon-btn:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover-danger);
    color: var(--dsw-alias-state-error-primary);
  }
}
.dsh-sd-icon-btn:active:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.dsh-sd-icon-btn:disabled { opacity: .35; cursor: not-allowed; }
.dsh-sd-session-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  margin: 4px 0 0 38px;
  padding: 3px 0 3px 14px;
  border-left: 2px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, var(--dsw-alias-border-l2));
}
.dsh-sd-session {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  box-sizing: border-box;
  padding: 5px 8px;
  border-radius: var(--dsw-radius-sm);
  transition: background-color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-session:hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.dsh-sd-session[data-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, transparent);
}
.dsh-sd-session > .dsh-sd-row-check { margin-top: 1px; }
.dsh-sd-session-icon { display: inline-flex; flex: none; align-items: center; margin-top: 2px; color: var(--dsw-alias-label-tertiary); }
.dsh-sd-session-main { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-sd-session-title { overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 13.5px; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-session-flags { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.dsh-sd-btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  min-width: 88px;
  box-sizing: border-box;
  margin: 0;
  padding: 0 18px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-family: var(--dsw-font-family);
  font-size: 14px;
  font-weight: 500;
  line-height: 22px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-btn:hover:not(:disabled) {
    border-color: var(--dsw-alias-border-l4);
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-sd-btn:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
.dsh-sd-btn:disabled { opacity: .5; cursor: not-allowed; }
.dsh-sd-btn-quiet { min-width: auto; padding: 0 12px; border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
.dsh-sd-btn-danger {
  border-color: var(--dsw-alias-state-error-primary);
  background: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-label-primary-foreground);
}
@media (hover: hover) {
  .dsh-sd-btn-danger:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 88%, var(--dsw-alias-label-primary));
    background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 88%, var(--dsw-alias-label-primary));
  }
}
.dsh-sd-btn-danger-outline {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, var(--dsw-alias-border-l2));
  background: transparent;
  color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, var(--dsw-alias-label-primary));
}
@media (hover: hover) {
  .dsh-sd-btn-danger-outline:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));
    background: var(--dsw-alias-interactive-bg-hover-danger);
  }
}
.dsh-sd-btn:focus-visible, .dsh-sd-icon-btn:focus-visible, .dsh-sd-help:focus-visible, .dsh-sd-close:focus-visible, .dsh-sd-foot:focus-visible, .dsh-sd-expander:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
}
.dsh-sd-panel-footer {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  min-height: 62px;
  padding: 12px 32px;
  border-top: 1px solid var(--dsw-alias-border-l2);
  transition: background-color 140ms ease;
}
.dsh-sd-panel-footer[data-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, transparent);
}
.dsh-sd-bulk-summary { flex: 1; min-width: 150px; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; line-height: 20px; font-variant-numeric: tabular-nums; }
.dsh-sd-bulk-summary[data-empty="true"] { color: var(--dsw-alias-label-tertiary); font-weight: 400; }
.dsh-sd-bulk-summary strong { color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); font-weight: 600; }
.dsh-sd-panel-footer .dsh-sd-btn { height: 34px; min-width: auto; padding: 0 12px; font-size: 13px; }
.dsh-sd-panel-footer .dsh-sd-btn-quiet { padding: 0 8px; }
.dsh-sd-confirm { width: min(560px, calc(100vw - 40px)); max-height: min(calc(100dvh - 48px), 680px); }
.dsh-sd-confirm-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  padding: 26px 30px 22px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.dsh-sd-confirm-head { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }
.dsh-sd-confirm-heading { flex: 1; min-width: 0; }
.dsh-sd-panel-head > .dsh-sd-alert { margin-top: 12px; }
.dsh-sd-danger-tile {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-2));
  color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary));
}
.dsh-sd-confirm-title { margin: 0; min-width: 0; color: var(--dsw-alias-label-primary); font-size: 20px; font-weight: 600; line-height: 28px; overflow-wrap: anywhere; }
.dsh-sd-confirm-desc { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 22px; overflow-wrap: anywhere; }
.dsh-sd-target {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-sd-target-icon { display: inline-flex; flex: none; align-items: center; color: var(--dsw-alias-label-secondary); }
.dsh-sd-target-main { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-sd-target-title { overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 22px; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-target-meta { overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-batch-list { display: flex; flex-direction: column; gap: 6px; max-height: 190px; padding-right: 2px; overflow-y: auto; overscroll-behavior: contain; }
.dsh-sd-batch-list .dsh-sd-target { flex: none; gap: 10px; padding: 9px 12px; }
.dsh-sd-batch-list .dsh-sd-count-pill { padding: 4px 10px; font-size: 12px; }
.dsh-sd-note-box {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 13px;
  border-radius: var(--dsw-radius-md);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.dsh-sd-note-box[data-tone="warn"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-layer-2)); }
.dsh-sd-note-icon { display: inline-flex; flex: none; align-items: center; margin-top: 1px; color: var(--dsw-alias-state-business-primary); }
.dsh-sd-note-box[data-tone="warn"] .dsh-sd-note-icon { color: color-mix(in srgb, var(--dsw-alias-state-warn-label) 70%, var(--dsw-alias-label-primary)); }
.dsh-sd-bullets { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; min-width: 0; }
.dsh-sd-bullets li { position: relative; padding-left: 12px; overflow-wrap: anywhere; }
.dsh-sd-bullets li::before { content: ''; position: absolute; top: 8px; left: 0; width: 4px; height: 4px; border-radius: 50%; background: currentColor; opacity: .55; }
.dsh-sd-alert {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 13px;
  border-radius: var(--dsw-radius-md);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-2));
  color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary));
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
.dsh-sd-alert-icon { display: inline-flex; flex: none; align-items: center; margin-top: 1px; }
.dsh-sd-progress { display: flex; flex-direction: column; gap: 8px; }
.dsh-sd-progress-head { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsh-sd-progress-track { height: 6px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, var(--dsw-alias-bg-layer-2)); }
.dsh-sd-progress-fill { height: 100%; border-radius: inherit; background: var(--dsw-alias-state-business-primary); transition: width 180ms ease; }
.dsh-sd-spinner {
  display: inline-block;
  flex: none;
  width: 14px;
  height: 14px;
  box-sizing: border-box;
  border: 2px solid color-mix(in srgb, currentColor 28%, transparent);
  border-top-color: currentColor;
  border-radius: 50%;
  animation: dsh-sd-spin 720ms linear infinite;
}
.dsh-sd-confirm-footer {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 14px 24px 18px;
  border-top: 1px solid var(--dsw-alias-border-l2);
}
.dsh-sd-footer-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-left: auto; }
.dsh-sd-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 34px 20px 42px; text-align: center; }
.dsh-sd-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 4px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-tertiary);
}
.dsh-sd-empty-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; line-height: 22px; }
.dsh-sd-empty-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsh-sd-toast {
  position: fixed;
  top: 40px;
  left: 50%;
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 10px;
  width: max-content;
  max-width: min(640px, calc(100vw - 48px));
  box-sizing: border-box;
  padding: 12px 18px;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-toast-bg);
  color: var(--dsw-alias-toast-label);
  font-family: var(--dsw-font-family);
  font-size: 14px;
  line-height: 22px;
  box-shadow: var(--dsw-shadow-lv3);
  pointer-events: none;
  transform: translateX(-50%);
  animation: dsh-sd-toast-in 180ms var(--ds-ease-in-out);
}
.dsh-sd-toast-icon { display: inline-flex; flex: none; align-items: center; color: var(--dsw-alias-state-success-primary); }
.dsh-sd-toast[data-ok="false"] .dsh-sd-toast-icon { color: var(--dsw-alias-state-warn-secondary); }
.dsh-sd-toast-text { min-width: 0; }
.dsh-sd-header-action {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
@media (hover: hover) {
  .dsh-sd-header-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
}
.dsh-sd-header-action:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -2px; }
.dsh-sd-foot {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 7px 10px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-family: var(--dsw-font-family);
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.dsh-sd-foot-icon { display: inline-flex; align-items: center; color: var(--dsw-alias-state-business-primary); }
@media (hover: hover) {
  .dsh-sd-foot:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
}
.dsh-sd-menu-item { appearance: none; -webkit-appearance: none; box-sizing: border-box; display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; margin: 0; padding: 6px 8px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; }
.dsh-sd-menu-item[data-danger="true"] { color: var(--dsw-alias-state-error-primary); }
.dsh-sd-menu-item[data-busy="true"] { opacity: .7; }
.dsh-sd-menu-item:hover:not(:disabled):not([aria-disabled="true"]) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-sd-menu-item[data-danger="true"]:hover:not(:disabled):not([aria-disabled="true"]) { background: var(--dsw-alias-interactive-bg-hover-danger); }
.dsh-sd-menu-item:focus-visible:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-sd-menu-item[data-danger="true"]:focus-visible:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
.dsh-sd-menu-item[aria-disabled="true"], .dsh-sd-menu-item:disabled { opacity: .4; cursor: not-allowed; }
.dsh-sd-menu-item-icon { display: inline-flex; flex: none; width: 16px; height: 16px; align-items: center; justify-content: center; color: inherit; }
.dsh-sd-menu-item-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@keyframes dsh-sd-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes dsh-sd-dialog-in { from { opacity: 0; transform: translateY(6px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes dsh-sd-toast-in { from { opacity: 0; transform: translate(-50%, -6px); } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes dsh-sd-spin { to { transform: rotate(360deg); } }
@media (max-width: 640px) {
  .dsh-sd-overlay { padding: 16px; }
  .dsh-sd-panel { width: 100%; max-height: calc(100dvh - 32px); }
  .dsh-sd-panel-head { padding: 22px 20px 14px; }
  .dsh-sd-groups { padding: 0 20px 8px; }
  .dsh-sd-panel-footer { padding: 12px 20px; }
  .dsh-sd-bulk-summary { flex-basis: 100%; }
  .dsh-sd-panel-footer .dsh-sd-btn { flex: 1; }
  .dsh-sd-title { font-size: 21px; line-height: 30px; }
  .dsh-sd-group { gap: 10px; padding: 10px 10px 10px 13px; }
  .dsh-sd-session-list { margin-left: 28px; padding-left: 10px; }
  .dsh-sd-session { gap: 7px; padding: 5px 6px; }
  .dsh-sd-count-pill { padding: 5px 10px; font-size: 12px; }
  .dsh-sd-confirm { width: 100%; }
  .dsh-sd-confirm-body { padding: 24px 20px 20px; }
  .dsh-sd-confirm-footer { padding: 14px 20px 16px; }
  .dsh-sd-footer-actions { width: 100%; margin-left: 0; }
  .dsh-sd-footer-actions .dsh-sd-btn { flex: 1; }
}
@media (max-width: 480px) {
  .dsh-sd-path { display: none; }
}
@media (max-width: 360px) {
  .dsh-sd-heading { gap: 8px; }
  .dsh-sd-title { font-size: 20px; line-height: 28px; }
  .dsh-sd-group { gap: 6px; padding: 9px 8px 9px 10px; }
  .dsh-sd-group .dsh-sd-count-pill { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-sd-overlay, .dsh-sd-dialog, .dsh-sd-toast { animation: none; }
  .dsh-sd-group, .dsh-sd-session, .dsh-sd-expander, .dsh-sd-icon-btn, .dsh-sd-btn, .dsh-sd-header-action, .dsh-sd-foot, .dsh-sd-progress-fill, .dsh-sd-checkbox-box { transition: none; }
  .dsh-sd-spinner { animation: none; }
}
`
      if (!owner) return undefined
      document.head.appendChild(style)
      return () => style.remove()
    }

    /**
     * Register one locale namespace and return its translator.
     *
     * The registration rides a keyed effect: re-apply dedupes by id and the
     * returned disposer tears the dictionaries down with the plugin, so an
     * unload/reload cycle re-registers cleanly. The narrow catch only
     * swallows the "already has locale" owner clash (concurrent double
     * load); every other error still throws.
     * @param {object} ctx - the client plugin context.
     * @returns {(key: string, params?: object) => string} the translator.
     */
    function bindLocale(ctx) {
      ctx.effect(() => {
        try {
          return ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en })
        } catch (error) {
          if (!String(error?.message).includes('already has locale')) throw error
        }
      }, 'dsh-session-clean: locale')
      return ctx.locale.bind(NS)
    }

    /* ------------------------------------------------------------------ *
     * Plain HTTP and safety helpers shared by the single-session dialog and
     * the cleanup panel. They are also exposed as `__internals` for the
     * standalone client tests; the loader only reads `inject` / `apply`.
     * ------------------------------------------------------------------ */

    const API = '/_dsh-session-clean'
    const PRECHECK_CHUNK = 1000
    const messageOf = (reason) => (reason instanceof Error ? reason.message : String(reason))

    /** POST one JSON body; HTTP failures are returned, not thrown. */
    async function postJson(fetchImpl, path, body) {
      const response = await fetchImpl(`${API}${path}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const payload = await response.json().catch(() => ({}))
      return { status: response.status, ok: response.ok, payload }
    }

    /**
     * Bulk pre-flight. Keep "a member is busy" apart from "the pre-flight
     * itself failed", and chunk large selections below the Host body limit.
     * @returns {Promise<{kind: 'ok'} | {kind: 'busy', busy: object[]} | {kind: 'failed', message: string}>}
     */
    async function precheckBatch(fetchImpl, sessionIds) {
      const busy = []
      for (let start = 0; start < sessionIds.length; start += PRECHECK_CHUNK) {
        const chunk = sessionIds.slice(start, start + PRECHECK_CHUNK)
        let result
        try {
          result = await postJson(fetchImpl, '/precheck', { sessionIds: chunk })
        } catch (reason) {
          return { kind: 'failed', message: messageOf(reason) }
        }
        const report = result.payload
        const requested = new Set(chunk)
        if (!result.ok) return { kind: 'failed', message: report?.error ?? `HTTP ${result.status}` }
        if (!Array.isArray(report?.busy) || report.ok !== (report.busy.length === 0) ||
            report.busy.some((entry) => !requested.has(entry?.sessionId) || !Array.isArray(entry.active) || entry.active.length === 0 ||
              entry.active.some((member) => typeof member?.sessionId !== 'string' || !Array.isArray(member.activity) || member.activity.length === 0))) {
          return { kind: 'failed', message: 'Invalid precheck response' }
        }
        busy.push(...report.busy)
      }
      return busy.length === 0 ? { kind: 'ok' } : { kind: 'busy', busy }
    }

    /**
     * Interpret one Host deletion response. A member listed as `resident` or
     * the root marked `live` is hidden, not fully removed; keep those apart
     * from the ids that actually no longer exist.
     */
    function deletionOutcome(sessionId, payload) {
      const hidden = new Set(Array.isArray(payload.resident) ? payload.resident.filter((id) => typeof id === 'string') : [])
      if (payload.hidden === true && hidden.size === 0) {
        // Without per-member residency, do not count any member as fully removed.
        for (const id of [sessionId, ...payload.deleted]) if (typeof id === 'string') hidden.add(id)
      }
      if (payload.live === true) hidden.add(sessionId)
      return { hidden, removed: payload.deleted.filter((id) => typeof id === 'string' && !hidden.has(id)) }
    }

    /**
     * Delete requests serially, retaining the Host's per-session outcomes even
     * on partial failure. Progress counts requested top-level ids; removing a
     * parent may remove its children in the same response.
     */
    async function deleteSerially(fetchImpl, sessionIds, onProgress, stopIds = new Set()) {
      const removed = new Set()
      const hidden = new Set()
      const failed = []
      for (let index = 0; index < sessionIds.length; index += 1) {
        const sessionId = sessionIds[index]
        try {
          if (!removed.has(sessionId)) {
            const result = await postJson(fetchImpl, '/delete', stopIds.has(sessionId) ? { sessionId, stopActivity: true } : { sessionId })
            const { payload } = result
            if (result.ok && Array.isArray(payload?.deleted)) {
              const outcome = deletionOutcome(sessionId, payload)
              for (const id of outcome.hidden) if (!removed.has(id)) hidden.add(id)
              for (const id of outcome.removed) {
                removed.add(id)
                hidden.delete(id)
              }
            }
            if (!result.ok || payload?.ok !== true || !(removed.has(sessionId) || hidden.has(sessionId))) {
              failed.push({ sessionId, error: payload?.error ?? `HTTP ${result.status}` })
            }
          }
        } catch (reason) {
          failed.push({ sessionId, error: messageOf(reason) })
        }
        onProgress?.(index + 1, sessionIds.length)
      }
      return { removed, hidden, failed }
    }

    /** A newly busy root or subtree member requires another confirmation. */
    function batchStopIds(busy, confirmed) {
      const shown = new Map(confirmed.map(({ sessionId, active }) => [sessionId, new Set(active.map((member) => member.sessionId))]))
      const ids = new Set()
      for (const { sessionId, active } of busy) {
        const members = shown.get(sessionId)
        if (!members || active.some((member) => !members.has(member.sessionId))) return null
        ids.add(sessionId)
      }
      return ids
    }

    /** Activity kinds → readable words for confirmations and errors. */
    function describeActivity(active, t) {
      const kinds = new Set()
      for (const member of Array.isArray(active) ? active : []) {
        for (const entry of member?.activity ?? []) kinds.add(entry?.kind)
      }
      const word = { turn: 'kindTurn', subagent: 'kindSubagent', job: 'kindJob', schedule: 'kindSchedule' }
      return [...kinds].map((kind) => t(word[kind] ?? 'kindUnknown')).join('、')
    }

    /** Skip a subagent/side child only when its parent is also in this batch. */
    function selectTopLevel(sessionIds, subagents) {
      const selected = new Set(sessionIds.filter((id) => typeof id === 'string' && id !== ''))
      return [...selected].filter((id) => !selected.has(subagents.get(id)))
    }

    /** Latest live workspace snapshot, only when it is settled enough to trust. */
    function readWorkspaceItems(ctx) {
      const snapshot = ctx?.get?.('workspaces')?.list?.getSnapshot?.()
      if (snapshot?.phase !== 'ready' || snapshot.state !== 'idle') return undefined
      return Array.isArray(snapshot.items) ? snapshot.items : undefined
    }

    /** Refuse a stale confirmation if a selected session moved to another scope. */
    function stillInCleanupScope(target, items) {
      if (!Array.isArray(items)) return false
      if (target.ungrouped) {
        const owned = new Set(items.flatMap((item) => item.sessionIds))
        return target.sessionIds.every((id) => !owned.has(id))
      }
      const group = items.find((item) => item.workspaceId === target.workspaceId)
      if (!Array.isArray(group?.sessionIds)) return false
      const current = new Set(group.sessionIds)
      return current.size === target.sessionIds.length && target.sessionIds.every((id) => current.has(id))
    }

    /** Refuse to unregister on partial, hidden, or newly added members. */
    function shouldRemoveGroup(result, confirmedIds, currentWorkspace) {
      return result.failed.length === 0 && result.hidden.size === 0 && confirmedIds.length > 0 &&
        confirmedIds.every((id) => result.removed.has(id)) && Array.isArray(currentWorkspace?.sessionIds) &&
        currentWorkspace.sessionIds.every((id) => result.removed.has(id))
    }

    /** Short human list of failed entries for the panel. */
    function describeFailures(failed, limit = 3) {
      const head = failed.slice(0, limit).map((entry) => `${String(entry.sessionId).slice(0, 17)}…（${entry.error}）`)
      return head.join('；') + (failed.length > limit ? ` +${failed.length - limit}` : '')
    }

    function refreshSessions(ctx) {
      try { void Promise.resolve(ctx?.get?.('sessions')?.refresh?.()).catch(() => {}) } catch { /* best effort */ }
    }

    function mainSessionId(ctx) {
      try {
        const byId = ctx?.get?.('sessions')?.list?.getSnapshot?.()?.byId
        const rows = byId instanceof Map ? byId.values() : Object.values(byId ?? {})
        for (const row of rows) if (row?.retainedBy?.mainView > 0) return row.id
        return undefined
      } catch { return undefined }
    }

    /** Only navigate after deletion if the deleted session is still the one on screen. */
    function leaveDeletedConversation(ctx, opened, removed, workspaceId) {
      if (opened === undefined || !removed.has(opened)) return
      const current = mainSessionId(ctx)
      if (current !== undefined && current !== opened) return
      try { ctx?.get?.('uiWorkspace')?.startSession?.(workspaceId) } catch { /* best effort */ }
    }

    /* ------------------------------------------------------------------ *
     * Module-level request store: the menu row files a delete request here,
     * the shell.overlay occupant renders it. Outliving the menu is the
     * whole point.
     * ------------------------------------------------------------------ */

    /**
     * @typedef {{ sessionId: string, displayTitle: string, workspaceId?: string, workspacePath?: string, wasOpen: boolean }} DeleteRequest
     */

    /** @type {DeleteRequest | null} */
    let pendingRequest = null
    const pendingListeners = new Set()

    /**
     * File one delete request. `workspaceId`/`wasOpen` are captured by the row
     * BEFORE the Host deletes: once the session is unloaded the main-view
     * retain count is gone, so the "was it the open one?" answer has to be
     * read on the way in, not after.
     * @param {string} sessionId - the session to delete.
     * @param {string} displayTitle - row title for the dialog.
     * @param {{ workspaceId?: string, workspacePath?: string, wasOpen: boolean }} capture - pre-delete facts.
     */
    function requestDelete(sessionId, displayTitle, capture) {
      pendingRequest = { sessionId, displayTitle, ...capture }
      for (const listener of pendingListeners) listener()
    }

    function settleRequest() {
      pendingRequest = null
      for (const listener of pendingListeners) listener()
    }

    function usePendingRequest() {
      const [request, setRequest] = React.useState(pendingRequest)
      React.useEffect(() => {
        const listener = () => setRequest(pendingRequest)
        pendingListeners.add(listener)
        return () => pendingListeners.delete(listener)
      }, [])
      return request
    }

    /* One toast for the whole plugin: both overlays used to own an identical
       fixed toast, so a fast single-delete followed by a group cleanup could
       render two messages directly on top of each other. The always-mounted
       delete overlay now renders the single shared message and clears its
       timer with the plugin context. */
    let currentToast = null
    const toastListeners = new Set()

    /** @param {{ message: string, ok: boolean }} toast - latest result to announce. */
    function showToast(toast) {
      currentToast = toast
      for (const listener of toastListeners) listener()
    }

    function useSharedToast() {
      const [toast, setToast] = React.useState(currentToast)
      React.useEffect(() => {
        const listener = () => setToast(currentToast)
        toastListeners.add(listener)
        return () => toastListeners.delete(listener)
      }, [])
      React.useEffect(() => {
        if (toast === null) return undefined
        const timer = window.setTimeout(() => {
          if (currentToast !== toast) return
          currentToast = null
          for (const listener of toastListeners) listener()
        }, 3600)
        return () => window.clearTimeout(timer)
      }, [toast])
      return toast
    }

    /**
     * Shared 24px line-icon canvas. The new dialog language uses rounded,
     * open strokes throughout, so every glyph on the surface inherits the same
     * optical weight and keeps using `currentColor` for theme transitions.
     * @param {{ size?: number, strokeWidth?: number, children?: any }} props - svg dimensions and geometry.
     */
    function SvgBase({ size = 20, strokeWidth = 1.8, children }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { flex: 'none' },
      }, children)
    }

    function TrashIcon({ size = 20, strokeWidth = 1.8 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'M4 7h16' }),
        h('path', { d: 'M9 7V4.8A1.8 1.8 0 0 1 10.8 3h2.4A1.8 1.8 0 0 1 15 4.8V7' }),
        h('path', { d: 'M6.4 7l.78 12.08A2 2 0 0 0 9.18 21h5.64a2 2 0 0 0 2-1.92L17.6 7' }),
        h('path', { d: 'M9 11v6' }),
        h('path', { d: 'M12 11v6' }),
        h('path', { d: 'M15 11v6' }),
      )
    }

    function FolderIcon({ size = 22, strokeWidth = 1.7 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'M3 7.5A2.5 2.5 0 0 1 5.5 5h3.7a2 2 0 0 1 1.5.68L12.1 7h5.4A2.5 2.5 0 0 1 20 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-12A2.5 2.5 0 0 1 3 16.5z' }),
      )
    }

    function ChevronIcon({ size = 16, strokeWidth = 1.9, expanded = false }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: expanded ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6' }),
      )
    }

    function MessageSquareIcon({ size = 22, strokeWidth = 1.7 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'M21 11.5a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v4.5a3 3 0 0 0 3 3h2.5v3l4-3H18a3 3 0 0 0 3-3z' }),
        h('path', { d: 'M8 11h8' }),
        h('path', { d: 'M8 14h5' }),
      )
    }

    function InfoIcon({ size = 19 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { flex: 'none' },
      },
        h('circle', { cx: 12, cy: 12, r: 10, fill: 'currentColor' }),
        h('path', { d: 'M12 10.6v6', stroke: 'var(--dsw-alias-label-primary-foreground)', strokeWidth: 2, strokeLinecap: 'round' }),
        h('circle', { cx: 12, cy: 7.8, r: 1.15, fill: 'var(--dsw-alias-label-primary-foreground)' }),
      )
    }

    function HelpCircleIcon({ size = 17, strokeWidth = 1.7 }) {
      return h(SvgBase, { size, strokeWidth },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M9.6 9.2a2.5 2.5 0 1 1 3.9 2c-.9.6-1.5 1.1-1.5 2.1' }),
        h('circle', { cx: 12, cy: 17, r: .9, fill: 'currentColor', stroke: 'none' }),
      )
    }

    function CloseIcon({ size = 20, strokeWidth = 1.8 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'm6 6 12 12' }),
        h('path', { d: 'M18 6 6 18' }),
      )
    }

    function AlertTriangleIcon({ size = 18, strokeWidth = 1.8 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'M10.3 4.1 3 16.8A2 2 0 0 0 4.7 19.8h14.6a2 2 0 0 0 1.7-3L13.7 4.1a2 2 0 0 0-3.4 0Z' }),
        h('path', { d: 'M12 9v4.2' }),
        h('circle', { cx: 12, cy: 16.5, r: .85, fill: 'currentColor', stroke: 'none' }),
      )
    }

    function CheckCircleIcon({ size = 18, strokeWidth = 1.9 }) {
      return h(SvgBase, { size, strokeWidth },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'm8.2 12.3 2.5 2.5 5.1-5.3' }),
      )
    }

    function CheckIcon({ size = 14, strokeWidth = 2.5 }) {
      return h(SvgBase, { size, strokeWidth },
        h('path', { d: 'm5 12.4 4.2 4.2L19 6.8' }),
      )
    }

    /**
     * Highlight plain integers in a localized count sentence without
     * introducing markup into locale strings.
     * @param {string} text - sentence with updateable counts.
     */
    function renderHighlightedCounts(text) {
      return text
        .split(/(\d[\d,]*)/g)
        .filter((part) => part !== '')
        .map((part, index) => (/^\d/.test(part) ? h('strong', { key: index }, part) : part))
    }

    /**
     * Theme-aware selection checkbox: a transparent native input supplies
     * keyboard behavior and screen-reader state, while the visible box mirrors
     * checked and indeterminate states. `children` becomes its clickable label.
     * @param {{ checked?: boolean, indeterminate?: boolean, disabled?: boolean, ariaLabel: string, title?: string, className?: string, children?: any, inputRef?: React.RefObject<HTMLInputElement>, onChange: (checked: boolean) => void }} props
     */
    function SelectionCheckbox({ checked = false, indeterminate = false, disabled = false, ariaLabel, title, className = '', children, inputRef, onChange }) {
      const internalRef = React.useRef(null)
      const resolvedRef = inputRef ?? internalRef
      React.useEffect(() => {
        if (resolvedRef.current !== null) resolvedRef.current.indeterminate = indeterminate
      }, [indeterminate, resolvedRef])
      return h('label', {
        className: `dsh-sd-checkbox${disabled ? ' is-disabled' : ''}${className !== '' ? ` ${className}` : ''}`,
        title,
      },
        h('input', {
          ref: resolvedRef,
          type: 'checkbox',
          className: 'dsh-sd-checkbox-input',
          checked,
          disabled,
          'aria-label': ariaLabel,
          onChange: (event) => onChange(event.currentTarget.checked),
        }),
        h('span', { className: 'dsh-sd-checkbox-box', 'aria-hidden': 'true' },
          indeterminate
            ? h('span', { className: 'dsh-sd-checkbox-dash' })
            : checked ? h(CheckIcon, { size: 14, strokeWidth: 2.6 }) : null,
        ),
        children !== undefined && children !== null
          ? h('span', { className: 'dsh-sd-checkbox-label' }, children)
          : null,
      )
    }

    /**
     * Render the result toast in the host's always-dark toast colors. Keeping
     * the icon and copy in one flex row lets long, honest partial-delete
     * messages wrap without turning into an unreadable pill.
     * @param {{ message: string, ok: boolean }} toast - pending toast copy.
     */
    function renderToast(toast) {
      return h('div', {
        className: 'dsh-sd-toast',
        'data-ok': toast.ok ? 'true' : 'false',
        role: 'status',
        'aria-live': 'polite',
      },
        h('span', { className: 'dsh-sd-toast-icon' }, toast.ok
          ? h(CheckCircleIcon, { size: 18 })
          : h(AlertTriangleIcon, { size: 18 })),
        h('span', { className: 'dsh-sd-toast-text' }, toast.message),
      )
    }

    /**
     * Modal keyboard and focus behavior shared by all three surfaces: keep
     * focus inside, close on Escape (when idle), lock page scroll, and restore
     * the invoking control on unmount. Dismiss callbacks live in a ref so a
     * parent re-render never re-runs or tears down this effect.
     * @param {React.RefObject<HTMLElement>} dialogRef - the dialog element.
     * @param {boolean} active - whether the dialog is mounted.
     * @param {boolean} dismissible - whether Escape/backdrop may close it now.
     * @param {() => void} onDismiss - close or step back.
     * @param {string | null | undefined} focusKey - changes when the visible stage changes.
     */
    function useModalBehavior(dialogRef, active, dismissible, onDismiss, focusKey) {
      const latest = React.useRef({ dismissible, onDismiss })
      latest.current = { dismissible, onDismiss }
      const returnFocusRef = React.useRef(null)

      React.useEffect(() => {
        if (!active) return undefined
        // The session menu closes while this confirmation mounts, so its
        // invoking menuitem can already be gone here. Never store <body> as a
        // "return" target; cleanup falls back to our stable sidebar action.
        const opener = document.activeElement
        returnFocusRef.current = opener instanceof HTMLElement && opener !== document.body ? opener : null
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (latest.current.dismissible) latest.current.onDismiss()
            return
          }
          const dialog = dialogRef.current
          if (event.key !== 'Tab' || dialog === null) return
          const focusable = Array.from(dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter((node) => node instanceof HTMLElement && node.getClientRects().length > 0)
          if (focusable.length === 0) {
            event.preventDefault()
            dialog.focus({ preventScroll: true })
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (!dialog.contains(document.activeElement)) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus()
          } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }

        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          document.body.style.overflow = previousOverflow
          const previous = returnFocusRef.current
          returnFocusRef.current = null
          if (previous !== null && previous.isConnected) {
            try {
              previous.focus({ preventScroll: true })
            } catch {
              // Focus restoration is a convenience; teardown must still finish.
            }
          } else {
            const fallback = document.querySelector('.dsh-sd-header-action, .dsh-sd-foot')
            if (fallback instanceof HTMLElement) {
              try {
                fallback.focus({ preventScroll: true })
              } catch {
                // Nothing else to restore if focus is unavailable.
              }
            }
          }
        }
      }, [active, dialogRef])

      // Move focus to the new stage's safest action after each remount or
      // stage change without treating that navigation as a fresh modal open.
      React.useEffect(() => {
        if (!active) return undefined
        const frame = window.requestAnimationFrame(() => {
          const dialog = dialogRef.current
          const current = document.activeElement
          if (returnFocusRef.current === null && current instanceof HTMLElement && current !== document.body && dialog !== null && !dialog.contains(current)) {
            returnFocusRef.current = current
          }
          const preferred = dialog?.querySelector('[data-autofocus]')
          if (preferred instanceof HTMLElement) preferred.focus({ preventScroll: true })
          else dialog?.focus({ preventScroll: true })
        })
        return () => window.cancelAnimationFrame(frame)
      }, [active, focusKey, dialogRef])
    }

    /**
     * The menu row: "Delete session" at order 500, shown for every session —
     * running sessions get a disabled row, archived rows stay deletable.
     * It only files a request; the dialog lives in the shell overlay.
     */
    function DeleteSessionMenuItem({ sessionId, displayTitle, useMenuOpenState, useSessionStatus, useWorkspaces, ctx, t }) {
      const [, setMenuOpen] = useMenuOpenState()
      const status = useSessionStatus((snapshot) =>
        snapshot instanceof Map ? snapshot.get(sessionId) : snapshot?.[sessionId],
      )
      const busy =
        status?.running === true ||
        (status?.pendingInteraction !== undefined && status?.pendingInteraction !== null)
      // Owning workspace, so the dialog can show where the session lives and
      // the post-delete jump lands in the same group.
      const workspace = typeof useWorkspaces === 'function'
        ? useWorkspaces((state) => {
          const items = Array.isArray(state?.items) ? state.items : []
          return items.find((item) => (item?.sessionIds ?? []).includes(sessionId))
        })
        : undefined
      const workspaceId = workspace?.workspaceId

      /** @returns {boolean} whether the main view currently shows this session. */
      const isMainViewOpen = () => {
        try {
          const sessions = ctx?.get?.('sessions')
          const info = sessions?.retainInfo?.(sessionId)?.getSnapshot?.()
          return (info?.retainedBy?.mainView ?? 0) > 0
        } catch {
          return false
        }
      }

      return h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'dsh-sd-menu-item',
        'data-danger': 'true',
        'data-busy': busy ? 'true' : undefined,
        title: busy ? t('menuBusy') : undefined,
        onClick: () => {
          setMenuOpen(false)
          requestDelete(sessionId, displayTitle, {
            workspaceId,
            workspacePath: workspace?.path,
            wasOpen: isMainViewOpen(),
          })
        },
      },
        h('span', { className: 'dsh-sd-menu-item-icon', 'aria-hidden': 'true' }, h(TrashIcon, { size: 16, strokeWidth: 1.7 })),
        h('span', { className: 'dsh-sd-menu-item-label' }, t('menu')),
      )
    }

    /**
     * The shell.overlay occupant: nothing while no request is pending, then
     * one confirm dialog per request plus the result toast. Survives the
     * menu closing because this seat is frame-wide.
     */
    function DeleteSessionOverlay({ t, ctx }) {
      const request = usePendingRequest()
      const [deleting, setDeleting] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [info, setInfo] = React.useState(null)
      const [stopStage, setStopStage] = React.useState(false)
      const toast = useSharedToast()
      const dialogRef = React.useRef(null)

      const dismiss = () => {
        if (!deleting) settleRequest()
      }
      useModalBehavior(dialogRef, request !== null, !deleting, dismiss, request?.sessionId)

      // A fresh request opens with clean state and asks the Host what the
      // deletion covers: subagents/side conversations go with it, forks stay.
      React.useEffect(() => {
        setError(null)
        setDeleting(false)
        setInfo(null)
        setStopStage(false)
        const sessionId = request?.sessionId
        if (typeof sessionId !== 'string') return undefined
        let alive = true
        fetch(`${API}/status?sessionId=${encodeURIComponent(sessionId)}`, { credentials: 'same-origin' })
          .then((response) => response.json())
          .then((payload) => {
            if (!alive || typeof payload?.busy !== 'boolean') return
            setInfo({
              subagents: Number(payload.subagents) || 0,
              sides: Number(payload.sides) || 0,
              forks: Number(payload.forks) || 0,
              active: payload.busy && Array.isArray(payload.active) ? payload.active : [],
            })
          })
          .catch(() => {})
        return () => { alive = false }
      }, [request?.sessionId])

      const callDelete = async (sessionId, stopActivity) => {
        setDeleting(true)
        setError(null)
        const opened = mainSessionId(ctx) ?? (request?.wasOpen === true ? sessionId : undefined)
        const workspaceId = request?.workspaceId
        try {
          const { status, ok, payload } = await postJson(fetch, '/delete', stopActivity ? { sessionId, stopActivity: true } : { sessionId })
          if (status === 409) {
            setInfo((current) => ({
              subagents: 0,
              sides: 0,
              forks: 0,
              ...(current ?? {}),
              active: Array.isArray(payload?.active) ? payload.active : [],
            }))
            setStopStage(false)
            if (payload?.code === 'stop-timeout') setError(t('stopTimeout'))
            return
          }
          if (!ok || !Array.isArray(payload?.deleted)) {
            throw new Error(payload?.error ?? `HTTP ${status}`)
          }
          const outcome = deletionOutcome(sessionId, payload)
          if (payload.ok === true && !outcome.removed.includes(sessionId) && !outcome.hidden.has(sessionId)) {
            throw new Error('Invalid delete response')
          }
          settleRequest()
          refreshSessions(ctx)
          // Only when the user was still viewing the deleted conversation is
          // it safe to move them to a fresh session; never fight a navigation
          // the user made while the request was running.
          leaveDeletedConversation(ctx, opened, new Set(outcome.removed), workspaceId)
          if (payload.ok !== true) {
            showToast({ message: t('donePartial', { message: payload.error ?? '' }), ok: false })
            return
          }
          // Three honest outcomes, never one blanket "deleted": the Host
          // unloaded the session for real / it stayed resident and was only
          // hidden (degraded probe) / it was already cold.
          const hidden = outcome.hidden.size > 0
          const unloaded = Array.isArray(payload.unloaded) && payload.unloaded.length > 0
          showToast({ message: t(hidden ? 'doneLive' : unloaded ? 'doneUnloaded' : 'done'), ok: true })
        } catch (reason) {
          setError(messageOf(reason))
        } finally {
          setDeleting(false)
        }
      }

      const scopeNotes = []
      if (info?.subagents > 0) scopeNotes.push(t('confirmSubtree', { n: info.subagents }))
      if (info?.sides > 0) scopeNotes.push(t('confirmSides', { n: info.sides }))
      if (info?.forks > 0) scopeNotes.push(t('confirmForks', { n: info.forks }))
      const noteLines = [...scopeNotes, ...t('confirmNote').split('\n')]
      const active = info?.active ?? []
      const busy = active.length > 0
      const activeWarning = busy
        ? (stopStage ? t('stopConfirm') : t('confirmActive', { kinds: describeActivity(active, t) }))
        : null

      return h(React.Fragment, null,
        request !== null && h('div', {
          className: 'dsh-sd-overlay',
          role: 'presentation',
          onMouseDown: (event) => { if (event.target === event.currentTarget) dismiss() },
        },
          h('div', {
            ref: dialogRef,
            className: 'dsh-sd-dialog dsh-sd-panel dsh-sd-confirm',
            role: 'dialog',
            'aria-modal': true,
            'aria-labelledby': 'dsh-sd-delete-title',
            'aria-describedby': 'dsh-sd-delete-desc',
            'aria-busy': deleting ? 'true' : undefined,
            tabIndex: -1,
          },
            h('div', { className: 'dsh-sd-confirm-body' },
              h('div', { className: 'dsh-sd-confirm-head' },
                h('span', { className: 'dsh-sd-danger-tile' }, h(TrashIcon, { size: 22, strokeWidth: 1.75 })),
                h('div', { className: 'dsh-sd-confirm-heading' },
                  h('h2', { id: 'dsh-sd-delete-title', className: 'dsh-sd-confirm-title' }, t('confirmTitle')),
                  h('p', { id: 'dsh-sd-delete-desc', className: 'dsh-sd-confirm-desc' },
                    t('confirmDesc', { title: request.displayTitle || request.sessionId })),
                ),
              ),
              h('div', { className: 'dsh-sd-target' },
                h('span', { className: 'dsh-sd-target-icon' }, h(MessageSquareIcon, { size: 22 })),
                h('div', { className: 'dsh-sd-target-main' },
                  h('div', { className: 'dsh-sd-target-title' }, request.displayTitle || request.sessionId),
                  h('div', { className: 'dsh-sd-target-meta' }, request.workspacePath || request.sessionId),
                ),
              ),
              h('div', { className: 'dsh-sd-note-box' },
                h('span', { className: 'dsh-sd-note-icon' }, h(InfoIcon, { size: 18 })),
                h('ul', { className: 'dsh-sd-bullets' },
                  noteLines.map((line, index) => h('li', { key: index }, line)),
                ),
              ),
              activeWarning !== null && h('div', { className: 'dsh-sd-note-box', 'data-tone': 'warn' },
                h('span', { className: 'dsh-sd-note-icon' }, h(AlertTriangleIcon, { size: 18 })),
                h('span', null, activeWarning),
              ),
              error !== null && h('div', { className: 'dsh-sd-alert', role: 'alert' },
                h('span', { className: 'dsh-sd-alert-icon' }, h(AlertTriangleIcon, { size: 18 })),
                h('span', null, t('failed', { message: error })),
              ),
            ),
            h('div', { className: 'dsh-sd-confirm-footer' },
              h('div', { className: 'dsh-sd-footer-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-sd-btn',
                  disabled: deleting,
                  'data-autofocus': 'true',
                  onClick: () => { if (!deleting) settleRequest() },
                }, t('cancel')),
                h('button', {
                  type: 'button',
                  className: 'dsh-sd-btn dsh-sd-btn-danger',
                  disabled: deleting,
                  onClick: () => {
                    if (deleting) return
                    if (!busy) void callDelete(request.sessionId, false)
                    else if (!stopStage) {
                      setError(null)
                      setStopStage(true)
                    } else void callDelete(request.sessionId, true)
                  },
                }, deleting
                  ? h(React.Fragment, null, h('span', { className: 'dsh-sd-spinner' }), t('deleting'))
                  : busy ? t('stopAndDelete') : t('confirmAction')),
              ),
            ),
          ),
        ),
        toast !== null && renderToast(toast),
      )
    }

    /* ------------------------------------------------------------------ *
     * Group cleanup (bulk delete) and the group-selection dialog.
     *
     * Two facts shape this design:
     *   1. This DSH version has no injectable workspace-row menu, so a
     *      "delete the whole group" action cannot sit on the group header.
     *      We also never hijack the shipped Delete-workspace dialog, whose
     *      contract is "sessions stay and move to Ungrouped".
     *   2. The shell.overlay occupant does NOT receive the workspace/status
     *      hooks (only the sidebar footer action does), so the footer action
     *      is the single producer: it publishes the live workspace list and
     *      the session statuses into a tiny module bridge, and the overlay
     *      panel is a pure consumer of that bridge.
     * ------------------------------------------------------------------ */

    const cleanupBridge = {
      /** @type {boolean} manual panel visibility */
      open: false,
      /** @type {Array<{workspaceId: string, title?: string, path?: string, sessionIds: string[]}>} */
      workspaces: [],
      /** @type {Map<string, object> | Record<string, object> | null} */
      statuses: null,
      /** @type {string[]} sessions owned by no workspace (the "Ungrouped" bucket) */
      ungroupedSessionIds: [],
      /** @type {Record<string, {title: string, archived: boolean}>} id → display metadata */
      sessionInfo: {},
      /** @type {Map<string, string | undefined>} child id → direct parent id in the sidebar list */
      subagents: new Map(),
    }
    const cleanupBridgeListeners = new Set()

    /** @param {Partial<typeof cleanupBridge>} patch - fields to merge. */
    function publishCleanup(patch) {
      Object.assign(cleanupBridge, patch)
      for (const listener of cleanupBridgeListeners) listener()
    }

    function useCleanupBridge() {
      const [value, setValue] = React.useState(() => ({ ...cleanupBridge }))
      React.useEffect(() => {
        const listener = () => setValue({ ...cleanupBridge })
        cleanupBridgeListeners.add(listener)
        return () => cleanupBridgeListeners.delete(listener)
      }, [])
      return value
    }

    /**
     * Classify the sidebar session rows. `byId` rows are keyed by session id
     * and carry that id in `row.id` (not a row.sessionId field). Subagent and
     * side-conversation rows never become "Ungrouped": they ride with the
     * parent recorded in `parentId`. User forks and rewind rows are independent
     * rows and stay in the normal grouping.
     * @param {Map<string, object> | Record<string, object> | undefined | null} byId - live session rows.
     * @param {Set<string>} owned - session ids already owned by a workspace.
     * @returns {{ungrouped: string[], subagents: Map<string, string | undefined>}}
     */
    function bucketSessions(byId, owned) {
      const entries = byId instanceof Map ? byId : Object.entries(byId ?? {})
      const ungrouped = []
      const subagents = new Map()
      for (const [key, row] of entries) {
        if (row === null || typeof row !== 'object') continue
        const id = typeof row.id === 'string' && row.id !== '' ? row.id : key
        if (typeof id !== 'string' || id === '') continue
        if (row.origin === 'subagent' || row.origin === 'side') subagents.set(id, row.parentId)
        else if (!owned.has(id)) ungrouped.push(id)
      }
      return { ungrouped, subagents }
    }

    /**
     * Pick the labels and archive state the cleanup rows need out of the live
     * SessionSummary list. `displayTitle` is the human-facing label; older
     * hosts and sparse rows fall back to the durable title, then the id.
     * @param {Map<string, object> | Record<string, object> | undefined | null} byId - live session rows.
     * @param {Set<string>} archived - archive ids from the workspace registry.
     * @returns {Record<string, {title: string, archived: boolean}>}
     */
    function buildSessionInfo(byId, archived) {
      const entries = byId instanceof Map ? byId : Object.entries(byId ?? {})
      const info = {}
      for (const [key, row] of entries) {
        if (row === null || typeof row !== 'object') continue
        const id = typeof row.id === 'string' && row.id !== '' ? row.id : key
        if (typeof id !== 'string' || id === '') continue
        const display = typeof row.displayTitle === 'string' ? row.displayTitle.trim() : ''
        const durable = typeof row.title === 'string' ? row.title.trim() : ''
        info[id] = {
          title: display !== '' ? display : durable !== '' ? durable : id,
          archived: archived instanceof Set ? archived.has(id) : false,
        }
      }
      return info
    }

    /**
     * Split one cleanup group into top-level rows plus the hidden members that
     * ride with each row (subagent subtrees and side conversations). Membership
     * comes from the group's authoritative id list; lineage comes from the
     * session list, so hidden children do not need to be listed by the group.
     * @param {string[]} sessionIds - ids owned by the group (or ungrouped roots).
     * @param {Map<string, string | undefined>} subagents - child id → parent id.
     * @returns {{roots: string[], membersOf: (rootId: string) => string[]}}
     */
    function buildSessionForest(sessionIds, subagents) {
      const ids = []
      const seen = new Set()
      for (const id of Array.isArray(sessionIds) ? sessionIds : []) {
        if (typeof id !== 'string' || id === '' || seen.has(id)) continue
        seen.add(id)
        ids.push(id)
      }
      const childrenByParent = new Map()
      if (subagents instanceof Map) {
        for (const [child, parent] of subagents) {
          if (typeof child !== 'string' || child === '' || typeof parent !== 'string' || parent === '') continue
          let children = childrenByParent.get(parent)
          if (children === undefined) {
            children = []
            childrenByParent.set(parent, children)
          }
          children.push(child)
        }
      }
      const roots = ids.filter((id) => !seen.has(subagents instanceof Map ? subagents.get(id) : undefined))
      const membersOf = (rootId) => {
        const members = []
        const visited = new Set()
        const queue = [rootId]
        while (queue.length > 0) {
          const id = queue.shift()
          if (typeof id !== 'string' || id === '' || visited.has(id)) continue
          visited.add(id)
          members.push(id)
          for (const child of childrenByParent.get(id) ?? []) queue.push(child)
        }
        return members
      }
      return { roots, membersOf }
    }

    /**
     * "Clean session groups" entry. Wide sidebars use the workspace header's
     * action slot; the collapsed rail keeps the same icon in the sidebar footer.
     * Either seat owns the workspace/status hooks and publishes the live data
     * the overlay panel renders.
     */
    function CleanupEntryAction({ surface = 'footer', wide, useWorkspaces, useSessionStatus, useSessions, ctx, t }) {
      const workspaces = useWorkspaces((state) => (Array.isArray(state?.items) ? state.items : []))
      const archivedSessionIds = useWorkspaces((state) => state?.archivedSessionIds)
      const archivedSet = new Set(Array.isArray(archivedSessionIds) ? archivedSessionIds : [])
      const statuses = useSessionStatus((snapshot) => snapshot)
      const summaries = typeof useSessions === 'function'
        ? useSessions((state) => state?.byId)
        : undefined
      // Sessions owned by no workspace are what the sidebar shows as
      // "Ungrouped"; subagent and side-conversation rows never belong there.
      const owned = new Set()
      for (const workspace of workspaces) for (const id of workspace?.sessionIds ?? []) owned.add(id)
      const { ungrouped: ungroupedSessionIds, subagents } = bucketSessions(summaries, owned)
      const sessionInfo = buildSessionInfo(summaries, archivedSet)
      /** @param {string} sessionId - id to classify. @returns {boolean} hidden inside a workspace row. */
      const isArchived = (sessionId) => archivedSet.has(sessionId)
      /** @param {string[]} sessionIds - a group's members. @returns {{visible: number, archived: number}} */
      const splitCount = (sessionIds) => {
        let visible = 0
        let archived = 0
        for (const sessionId of sessionIds) {
          if (isArchived(sessionId)) archived += 1
          else if (subagents.has(sessionId)) archived += 1
          else visible += 1
        }
        return { visible, archived }
      }
      const ungroupedSplit = splitCount(ungroupedSessionIds)
      const total = workspaces.reduce((count, workspace) => count + (workspace?.sessionIds?.length ?? 0), 0) +
        ungroupedSessionIds.length

      // Publish the live view for the overlay panel (it has no hooks).
      React.useEffect(() => {
        publishCleanup({
          subagents,
          workspaces: workspaces.map((workspace) => {
            const sessionIds = [...(workspace.sessionIds ?? [])]
            return {
              workspaceId: workspace.workspaceId,
              title: workspace.title,
              path: workspace.path,
              sessionIds,
              ...splitCount(sessionIds),
            }
          }),
          statuses,
          ungroupedSessionIds,
          sessionInfo,
          ungroupedVisible: ungroupedSplit.visible,
          ungroupedArchived: ungroupedSplit.archived,
        })
      }, [workspaces, archivedSessionIds, statuses, summaries])

      if (total === 0) return null
      const open = () => publishCleanup({ open: true })
      if (surface === 'header') {
        return h('button', {
          type: 'button',
          className: 'dsh-sd-header-action',
          title: t('cleanupFooter'),
          'aria-label': t('cleanupFooter'),
          'aria-haspopup': 'dialog',
          onClick: open,
        }, h(TrashIcon, { size: 16, strokeWidth: 1.75 }))
      }
      if (wide) return null
      return h('button', {
        type: 'button',
        className: 'dsh-sd-foot',
        title: t('cleanupFooter'),
        'aria-label': t('cleanupFooter'),
        'aria-haspopup': 'dialog',
        onClick: open,
      },
        h('span', { className: 'dsh-sd-foot-icon', 'aria-hidden': 'true' }, h(TrashIcon, { size: 16, strokeWidth: 1.75 })),
      )
    }

    /**
     * Overlay side of the group cleanup: the group list, the inline
     * confirmation step, one shared serial runner (with the whole-batch idle
     * gate), and the result toast (rendered by the always-mounted delete
     * overlay through the shared toast store).
     */
    function CleanupPanel({ t, ctx }) {
      const bridge = useCleanupBridge()
      const [target, setTarget] = React.useState(null)
      const [progress, setProgress] = React.useState(null)
      const [error, setError] = React.useState(null)
      const [working, setWorking] = React.useState(false)
      const [busy, setBusy] = React.useState(null)
      const [selectedSessionIds, setSelectedSessionIds] = React.useState(() => new Set())
      const [expandedKeys, setExpandedKeys] = React.useState(() => new Set())
      const dialogRef = React.useRef(null)
      const selectAllRef = React.useRef(null)
      const runningRef = React.useRef(false)

      React.useEffect(() => {
        if (!bridge.open) {
          setTarget(null)
          setProgress(null)
          setError(null)
          setWorking(false)
          setBusy(null)
          setSelectedSessionIds((previous) => (previous.size === 0 ? previous : new Set()))
          setExpandedKeys((previous) => (previous.size === 0 ? previous : new Set()))
          runningRef.current = false
        }
      }, [bridge.open])

      const dismiss = () => {
        if (working || runningRef.current) return
        if (target !== null) {
          setTarget(null)
          setError(null)
          setBusy(null)
          return
        }
        publishCleanup({ open: false })
      }
      useModalBehavior(dialogRef, bridge.open, !working, dismiss, target === null ? 'list' : target.batch === true ? 'batch' : 'confirm')

      /** @param {string} sessionId - id to classify. @returns {boolean} busy. */
      const isBusy = (sessionId) => {
        const statuses = bridge.statuses
        const status = statuses instanceof Map ? statuses.get(sessionId) : statuses?.[sessionId]
        return status?.running === true ||
          (status?.pendingInteraction !== undefined && status?.pendingInteraction !== null)
      }

      const runCleanup = async (removeGroup) => {
        if (runningRef.current || target === null) return
        runningRef.current = true
        setWorking(true)
        setError(null)
        setBusy(null)
        try {
          const batch = target.batch === true
          const batchGroupMode = batch && target.allGroupsComplete === true
          const batchSessions = batch ? (target.sessions ?? []) : []
          const batchGroups = batch ? (target.groups ?? []) : []
          const scopeGroups = batch ? batchGroups : [target]
          const confirmedIds = batch
            ? batchGroupMode
              ? [...new Set(batchGroups.flatMap((item) => item.sessionIds ?? []))]
              : [...new Set(batchSessions.flatMap((item) => item.memberIds ?? (item.id ? [item.id] : [])))]
            : [...new Set(target.sessionIds ?? [])]
          const ids = batch && !batchGroupMode
            ? selectTopLevel(batchSessions.map((item) => item.id), bridge.subagents)
            : selectTopLevel(confirmedIds, bridge.subagents)
          if (ids.length === 0) {
            setError(t('cleanupIncomplete'))
            return
          }
          const precheck = await precheckBatch(fetch, ids)
          if (precheck.kind === 'failed') {
            setError(t('cleanupPrecheckFailed', { message: precheck.message }))
            return
          }
          const busyNow = precheck.kind === 'busy' ? precheck.busy : []
          const stopIds = batchStopIds(busyNow, busy ?? [])
          if (stopIds === null) {
            setBusy(busyNow)
            setError(t('cleanupBusyStop', {
              n: busyNow.length,
              kinds: describeActivity(busyNow.flatMap((entry) => entry.active), t),
            }))
            return
          }
          const items = readWorkspaceItems(ctx)
          const inScope = batch && !batchGroupMode
            ? batchSessions.length > 0 && Array.isArray(items) && batchSessions.every((item) => {
              if (item.ungrouped === true) {
                return !items.some((workspace) => (workspace?.sessionIds ?? []).includes(item.id))
              }
              const workspace = items.find((candidate) => candidate.workspaceId === item.workspaceId)
              return Array.isArray(workspace?.sessionIds) && workspace.sessionIds.includes(item.id)
            })
            : scopeGroups.every((item) => stillInCleanupScope(item, items))
          if (!inScope) {
            setError(t('cleanupScopeChanged'))
            return
          }
          const opened = mainSessionId(ctx)
          setProgress({ done: 0, total: ids.length })
          const result = await deleteSerially(fetch, ids, (done, total) => setProgress({ done, total }), stopIds)
          refreshSessions(ctx)
          const problems = []
          if (result.failed.length > 0) problems.push(t('cleanupFailedItems', { items: describeFailures(result.failed) }))
          if (result.hidden.size > 0) problems.push(t('cleanupHidden', { n: result.hidden.size }))
          if (problems.length === 0 && confirmedIds.some((id) => !result.removed.has(id))) problems.push(t('cleanupIncomplete'))
          showToast({
            message: result.failed.length > 0
              ? t('cleanupPartial', { n: result.removed.size, m: result.failed.length })
              : t('cleanupDone', { n: result.removed.size }),
            ok: result.failed.length === 0 && result.hidden.size === 0,
          })
          const removedWorkspaceIds = new Set()
          if (removeGroup) {
            const workspaceTargets = batch
              ? (batchGroupMode ? batchGroups.filter((item) => item.ungrouped !== true) : [])
              : (target.ungrouped === true ? [] : [target])
            if (workspaceTargets.length > 0) {
              const latestItems = readWorkspaceItems(ctx)
              const canRemove = workspaceTargets.every((item) => shouldRemoveGroup(
                result,
                item.sessionIds ?? [],
                latestItems?.find((workspace) => workspace.workspaceId === item.workspaceId),
              ))
              if (!canRemove) {
                problems.push(t('cleanupRemoveSkipped'))
              } else {
                const workspaces = ctx?.get?.('workspaces')
                if (typeof workspaces?.delete !== 'function') {
                  problems.push(t('cleanupRemoveUnavailable'))
                } else {
                  for (const item of workspaceTargets) {
                    try {
                      await workspaces.delete(item.workspaceId)
                      removedWorkspaceIds.add(item.workspaceId)
                    } catch (reason) {
                      problems.push(t('cleanupRemoveGroupFailed', {
                        title: item.title || item.workspaceId || '',
                        message: messageOf(reason),
                      }))
                    }
                  }
                  if (problems.length === 0 && removedWorkspaceIds.size === workspaceTargets.length) {
                    showToast({
                      message: target.batch === true
                        ? t('cleanupBatchRemoveDone', { groups: removedWorkspaceIds.size, sessions: result.removed.size })
                        : t('cleanupRemoveDone', { title: target.title || target.workspaceId || '' }),
                      ok: true,
                    })
                  }
                }
              }
            }
          }
          let recoveryWorkspaceId
          if (!removeGroup || removedWorkspaceIds.size === 0) {
            recoveryWorkspaceId = scopeGroups.find((item) => item.ungrouped !== true && typeof item.workspaceId === 'string')?.workspaceId
          } else {
            recoveryWorkspaceId = scopeGroups.find((item) => item.ungrouped !== true && typeof item.workspaceId === 'string' && !removedWorkspaceIds.has(item.workspaceId))?.workspaceId
          }
          if (problems.length > 0) {
            setTarget(null)
            setError(problems.join('\n'))
          } else {
            setTarget(null)
            publishCleanup({ open: false })
          }
          leaveDeletedConversation(ctx, opened, result.removed, recoveryWorkspaceId)
        } catch (reason) {
          setError(messageOf(reason))
        } finally {
          setProgress(null)
          setWorking(false)
          runningRef.current = false
        }
      }

      const sessionInfo = bridge.sessionInfo ?? {}
      const subagents = bridge.subagents instanceof Map ? bridge.subagents : new Map()
      const isArchivedMember = (sessionId) => sessionInfo[sessionId]?.archived === true || subagents.has(sessionId)
      const makeSession = (rootId, forest, groupInfo) => {
        const memberIds = forest.membersOf(rootId)
        const info = sessionInfo[rootId]
        return {
          key: `session:${rootId}`,
          id: rootId,
          title: info?.title || rootId,
          archived: info?.archived === true,
          busy: memberIds.filter(isBusy).length,
          memberIds,
          count: memberIds.length,
          ...groupInfo,
        }
      }
      const groups = (bridge.workspaces ?? []).filter((workspace) => (workspace?.sessionIds?.length ?? 0) > 0)
      const ungroupedIds = (bridge.ungroupedSessionIds ?? []).filter((sessionId) => typeof sessionId === 'string')
      const showUngrouped = ungroupedIds.length > 0
      const workspaceModels = groups.map((workspace) => {
        const key = `workspace:${workspace.workspaceId}`
        const sessionIds = [...(workspace.sessionIds ?? [])]
        const title = workspace.title || workspace.path || workspace.workspaceId
        const meta = workspace.path ?? ''
        const forest = buildSessionForest(sessionIds, subagents)
        const groupInfo = {
          groupKey: key,
          groupTitle: title,
          groupMeta: meta,
          workspaceId: workspace.workspaceId,
          ungrouped: false,
        }
        return {
          key,
          ungrouped: false,
          workspaceId: workspace.workspaceId,
          workspace,
          title,
          meta,
          count: sessionIds.length,
          busy: sessionIds.filter(isBusy).length,
          archived: workspace.archived ?? sessionIds.filter(isArchivedMember).length,
          sessionIds,
          sessions: forest.roots.map((rootId) => makeSession(rootId, forest, groupInfo)),
        }
      })
      // "Ungrouped" is a sidebar bucket, not a workspace: sessions spilled
      // from a deleted group (or created outside any workspace) live here,
      // and nothing else can clear them. It participates in batch selection
      // for sessions-only cleanup; the remove action simply skips unregistering.
      const ungroupedForest = showUngrouped ? buildSessionForest(ungroupedIds, subagents) : null
      const ungroupedMembers = ungroupedForest === null
        ? []
        : [...new Set(ungroupedForest.roots.flatMap((rootId) => ungroupedForest.membersOf(rootId)))]
      const ungroupedGroupInfo = {
        groupKey: '__ungrouped__',
        groupTitle: t('cleanupUngrouped'),
        groupMeta: t('cleanupUngroupedHint'),
        workspaceId: undefined,
        ungrouped: true,
      }
      const ungroupedModel = showUngrouped
        ? {
          key: '__ungrouped__',
          ungrouped: true,
          title: t('cleanupUngrouped'),
          meta: t('cleanupUngroupedHint'),
          count: ungroupedMembers.length,
          busy: ungroupedMembers.filter(isBusy).length,
          archived: ungroupedMembers.filter(isArchivedMember).length,
          sessionIds: ungroupedMembers,
          sessions: ungroupedForest.roots.map((rootId) => makeSession(rootId, ungroupedForest, ungroupedGroupInfo)),
        }
        : null
      const allModels = ungroupedModel === null ? workspaceModels : [...workspaceModels, ungroupedModel]
      const sessions = allModels.flatMap((model) => model.sessions)
      const selectedSessions = sessions.filter((session) => selectedSessionIds.has(session.id))
      const selectedGroups = allModels.filter((model) => model.sessions.some((session) => selectedSessionIds.has(session.id)))
      const selectedSessionCount = selectedSessions.reduce((count, session) => count + session.count, 0)
      const allSelected = sessions.length > 0 && selectedSessions.length === sessions.length
      const someSelected = selectedSessions.length > 0 && !allSelected
      const totalSessions = allModels.reduce((count, model) => count + model.count, 0)
      const groupCount = allModels.length
      const summaryParts = renderHighlightedCounts(t('cleanupSummary', { groups: groupCount, sessions: totalSessions }))
      const selectedSummaryParts = renderHighlightedCounts(t('cleanupSelectedSummary', { groups: selectedGroups.length, sessions: selectedSessionCount }))
      const errorNode = error !== null
        ? h('div', { className: 'dsh-sd-alert', role: 'alert' },
          h('span', { className: 'dsh-sd-alert-icon' }, h(AlertTriangleIcon, { size: 18 })),
          h('span', null, error))
        : null

      // Prune selections and open groups whose rows disappeared while the
      // panel was open; never let an invisible row stay selected or expanded.
      React.useEffect(() => {
        const allowedSessions = new Set(sessions.map((session) => session.id))
        setSelectedSessionIds((previous) => {
          if (previous.size === 0) return previous
          let changed = false
          const next = new Set()
          for (const id of previous) {
            if (allowedSessions.has(id)) next.add(id)
            else changed = true
          }
          return changed ? next : previous
        })
        const allowedGroups = new Set(allModels.map((model) => model.key))
        setExpandedKeys((previous) => {
          if (previous.size === 0) return previous
          let changed = false
          const next = new Set()
          for (const key of previous) {
            if (allowedGroups.has(key)) next.add(key)
            else changed = true
          }
          return changed ? next : previous
        })
      }, [bridge.workspaces, bridge.statuses, bridge.ungroupedSessionIds, bridge.ungroupedArchived, bridge.subagents, bridge.sessionInfo])

      if (!bridge.open) return null

      const toggleSession = (sessionId) => {
        setError(null)
        setBusy(null)
        setSelectedSessionIds((previous) => {
          const next = new Set(previous)
          if (next.has(sessionId)) next.delete(sessionId)
          else next.add(sessionId)
          return next
        })
      }
      const toggleGroupSelection = (model) => {
        const ids = model.sessions.map((session) => session.id)
        if (ids.length === 0) return
        setError(null)
        setBusy(null)
        setSelectedSessionIds((previous) => {
          const next = new Set(previous)
          const all = ids.every((id) => next.has(id))
          for (const id of ids) {
            if (all) next.delete(id)
            else next.add(id)
          }
          return next
        })
      }
      const toggleExpanded = (key) => {
        setExpandedKeys((previous) => {
          const next = new Set(previous)
          if (next.has(key)) next.delete(key)
          else next.add(key)
          return next
        })
      }
      const clearSelection = () => {
        setError(null)
        setBusy(null)
        setSelectedSessionIds((previous) => (previous.size === 0 ? previous : new Set()))
        // The Clear button unmounts with the selection; keep keyboard users
        // anchored to the select-all checkbox instead of dropping to <body>.
        const selectAll = selectAllRef.current
        if (selectAll instanceof HTMLInputElement) selectAll.focus({ preventScroll: true })
      }
      const toggleSelectAll = () => {
        if (sessions.length === 0) return
        setError(null)
        setBusy(null)
        setSelectedSessionIds(allSelected ? new Set() : new Set(sessions.map((session) => session.id)))
      }
      const snapshotGroup = (model) => ({
        key: model.key,
        ungrouped: model.ungrouped,
        workspaceId: model.workspaceId,
        workspace: model.workspace,
        title: model.title,
        meta: model.meta,
        count: model.count,
        busy: model.busy,
        archived: model.archived,
        sessionIds: [...model.sessionIds],
      })
      const snapshotSession = (session) => ({
        key: session.key,
        id: session.id,
        title: session.title,
        workspaceId: session.workspaceId,
        ungrouped: session.ungrouped,
        groupKey: session.groupKey,
        groupTitle: session.groupTitle,
        memberIds: [...session.memberIds],
        count: session.count,
        busy: session.busy,
        archived: session.archived,
        meta: [
          session.groupTitle,
          session.count > 1 ? t('cleanupSessionHiddenTag', { n: session.count - 1 }) : '',
        ].filter(Boolean).join(' · '),
      })
      const openBatchConfirm = () => {
        if (selectedSessions.length === 0) return
        const affectedGroups = allModels.filter((model) => model.sessions.some((session) => selectedSessionIds.has(session.id)))
        const allGroupsComplete = affectedGroups.length > 0 &&
          affectedGroups.every((model) => model.sessions.every((session) => selectedSessionIds.has(session.id)))
        setError(null)
        setBusy(null)
        setTarget({
          batch: true,
          allGroupsComplete,
          groups: affectedGroups.map(snapshotGroup),
          sessions: selectedSessions.map(snapshotSession),
        })
      }

      /** One selectable session under an expanded group. */
      const renderSessionRow = (session, blocked) => {
        const selected = selectedSessionIds.has(session.id)
        const selectLabel = t('cleanupSessionSelectAria', { title: session.title })
        const flags = []
        if (session.archived) {
          flags.push(h('span', { className: 'dsh-sd-flag', key: 'archived' }, t('cleanupSessionArchivedTag')))
        }
        if (session.count > 1) {
          flags.push(h('span', { className: 'dsh-sd-flag', key: 'hidden' }, t('cleanupSessionHiddenTag', { n: session.count - 1 })))
        }
        if (session.busy > 0) {
          flags.push(h('span', { className: 'dsh-sd-flag', 'data-tone': 'danger', key: 'busy' }, t('cleanupBusyTag', { n: session.busy })))
        }
        return h('div', {
          key: session.key,
          className: 'dsh-sd-session',
          'data-session-id': session.id,
          'data-selected': selected ? 'true' : undefined,
          'data-busy': session.busy > 0 ? 'true' : undefined,
        },
          h(SelectionCheckbox, {
            className: 'dsh-sd-row-check',
            checked: selected,
            disabled: blocked,
            ariaLabel: selectLabel,
            title: selectLabel,
            onChange: () => { if (!blocked) toggleSession(session.id) },
          }),
          h('span', { className: 'dsh-sd-session-icon', 'aria-hidden': 'true' }, h(MessageSquareIcon, { size: 17, strokeWidth: 1.7 })),
          h('div', { className: 'dsh-sd-session-main' },
            h('div', { className: 'dsh-sd-session-title', title: session.title }, session.title),
            flags.length > 0 ? h('div', { className: 'dsh-sd-session-flags' }, flags) : null,
          ),
        )
      }

      /**
       * One group block: disclosure chevron, group checkbox, folder glyph,
       * name/path, count and the whole-group trash action. Expanded groups
       * render their top-level sessions below, indented like a tree. Groups
       * start collapsed; busy groups stay selectable.
       */
      const renderGroupRow = (model) => {
        const { key, title, meta, count, busy, archived, sessions: groupSessions } = model
        const blocked = working
        const selectedInGroup = groupSessions.filter((session) => selectedSessionIds.has(session.id))
        const allGroupSelected = groupSessions.length > 0 && selectedInGroup.length === groupSessions.length
        const someGroupSelected = selectedInGroup.length > 0 && !allGroupSelected
        const expanded = expandedKeys.has(key)
        const listId = `dsh-sd-session-list-${String(key).replace(/[^A-Za-z0-9_-]/g, '_')}`
        const selectLabel = t('cleanupSelectAria', { title })
        const actionLabel = t('cleanupActionAria', { title })
        const expandLabel = t(expanded ? 'cleanupCollapseAria' : 'cleanupExpandAria', { title })
        return h('div', {
          key,
          className: 'dsh-sd-group-block',
          'data-expanded': expanded ? 'true' : undefined,
        },
          h('div', {
            className: 'dsh-sd-group',
            'data-busy': busy > 0 ? 'true' : undefined,
            'data-selected': selectedInGroup.length > 0 ? 'true' : undefined,
          },
            h('button', {
              type: 'button',
              className: 'dsh-sd-expander',
              disabled: blocked,
              title: expandLabel,
              'aria-label': expandLabel,
              'aria-expanded': expanded,
              'aria-controls': listId,
              onClick: () => { if (!blocked) toggleExpanded(key) },
            }, h(ChevronIcon, { size: 16, strokeWidth: 1.9, expanded })),
            h(SelectionCheckbox, {
              className: 'dsh-sd-row-check',
              checked: allGroupSelected,
              indeterminate: someGroupSelected,
              disabled: blocked,
              ariaLabel: selectLabel,
              title: selectLabel,
              onChange: () => { if (!blocked) toggleGroupSelection(model) },
            }),
            h('span', { className: 'dsh-sd-group-icon' }, h(FolderIcon, { size: 22 })),
            h('div', { className: 'dsh-sd-group-main' },
              h('div', { className: 'dsh-sd-group-title-row' },
                h('span', { className: 'dsh-sd-group-title', title }, title),
                archived > 0
                  ? h('span', { className: 'dsh-sd-flag' }, t('cleanupArchivedTag', { m: archived }))
                  : null,
                busy > 0
                  ? h('span', { className: 'dsh-sd-flag', 'data-tone': 'danger' }, t('cleanupBusyTag', { n: busy }))
                  : null,
              ),
              meta !== '' ? h('div', { className: 'dsh-sd-path', title: meta }, meta) : null,
            ),
            h('span', { className: 'dsh-sd-count-pill' }, t('cleanupCount', { n: count })),
            h('button', {
              type: 'button',
              className: 'dsh-sd-icon-btn',
              disabled: blocked,
              title: actionLabel,
              'aria-label': actionLabel,
              onClick: () => {
                if (blocked) return
                setError(null)
                setBusy(null)
                setTarget(model.ungrouped === true
                  ? { ungrouped: true, title: model.title, sessionIds: model.sessionIds, archived: model.archived }
                  : { ...model.workspace, archived: model.archived })
              },
            }, h(TrashIcon, { size: 19, strokeWidth: 1.75 })),
          ),
          expanded
            ? h('div', {
              id: listId,
              className: 'dsh-sd-session-list',
              role: 'group',
              'aria-label': t('cleanupSessionListAria', { title }),
            }, groupSessions.map((session) => renderSessionRow(session, blocked)))
            : null,
        )
      }

      const groupRows = allModels.map((model) => renderGroupRow(model))

      const isBatch = target?.batch === true
      const batchGroupMode = isBatch && target.allGroupsComplete === true
      const batchGroups = isBatch ? (target.groups ?? []) : []
      const batchSessions = isBatch ? (target.sessions ?? []) : []
      const confirmItems = batchGroupMode ? batchGroups : batchSessions
      const confirmSessionCount = isBatch
        ? (batchGroupMode
          ? batchGroups.reduce((count, item) => count + (item.count ?? item.sessionIds?.length ?? 0), 0)
          : batchSessions.reduce((count, item) => count + (item.count ?? item.memberIds?.length ?? 1), 0))
        : (target?.sessionIds?.length ?? 0)
      const targetName = target === null || isBatch ? '' : (target.title || target.path || target.workspaceId || '')
      const targetMeta = isBatch ? '' : target?.ungrouped === true ? t('cleanupUngroupedHint') : (target?.path ?? '')
      const confirmArchived = isBatch
        ? (batchGroupMode
          ? batchGroups.reduce((count, item) => count + (item.archived ?? 0), 0)
          : batchSessions.reduce((count, item) => count + item.memberIds.filter(isArchivedMember).length, 0))
        : (target?.archived ?? 0)
      const confirmHasRemovableGroup = isBatch
        ? (batchGroupMode && batchGroups.some((item) => item.ungrouped !== true))
        : target !== null && target.ungrouped !== true
      const confirmGuideLines = isBatch
        ? (batchGroupMode
          ? (confirmHasRemovableGroup ? t('cleanupBatchButtonHints').split('\n') : [])
          : [t('cleanupSessionsOnlyNote')])
        : (target !== null && target.ungrouped !== true ? t('cleanupButtonHints').split('\n') : [])
      const confirmTitle = isBatch
        ? (batchGroupMode ? t('cleanupBatchConfirmTitle') : t('cleanupSessionsConfirmTitle'))
        : t('cleanupConfirmTitle', { title: targetName })
      const confirmDesc = isBatch
        ? (batchGroupMode
          ? t('cleanupBatchConfirmDesc', { groups: batchGroups.length, sessions: confirmSessionCount })
          : t('cleanupSessionsConfirmDesc', { sessions: confirmSessionCount }))
        : t('cleanupConfirmDesc', { n: confirmSessionCount })
      const confirmProgress = progress !== null && progress.total > 0
        ? Math.min(100, Math.max(0, Math.round((progress.done / progress.total) * 100)))
        : 0

      const listPanel = target !== null ? null : h('div', {
        key: 'list',
        ref: dialogRef,
        className: 'dsh-sd-dialog dsh-sd-panel',
        role: 'dialog',
        'aria-modal': true,
        'aria-labelledby': 'dsh-sd-cleanup-title',
        'aria-describedby': 'dsh-sd-cleanup-desc',
        tabIndex: -1,
      },
        h('div', { className: 'dsh-sd-panel-head' },
          h('div', { className: 'dsh-sd-heading' },
            h('span', { className: 'dsh-sd-title-icon' }, h(TrashIcon, { size: 31, strokeWidth: 1.6 })),
            h('h2', { id: 'dsh-sd-cleanup-title', className: 'dsh-sd-title' }, t('cleanupTitle')),
            h('div', { className: 'dsh-sd-head-actions' },
              h('a', {
                className: 'dsh-sd-help',
                href: t('cleanupLearnMoreHref'),
                target: '_blank',
                rel: 'noopener noreferrer',
                title: t('cleanupLearnMore'),
                'aria-label': t('cleanupLearnMore'),
              }, h(HelpCircleIcon, { size: 19 })),
              h('button', {
                type: 'button',
                className: 'dsh-sd-close',
                disabled: working,
                title: t('cleanupClose'),
                'aria-label': t('cleanupClose'),
                'data-autofocus': 'true',
                onClick: () => { if (!working) publishCleanup({ open: false }) },
              }, h(CloseIcon, { size: 20, strokeWidth: 1.8 })),
            ),
          ),
          h('p', { id: 'dsh-sd-cleanup-desc', className: 'dsh-sd-desc' }, t('cleanupDesc')),
          h('div', { className: 'dsh-sd-summary' },
            h('span', { className: 'dsh-sd-summary-icon' }, h(InfoIcon, { size: 19 })),
            h('span', { className: 'dsh-sd-summary-text' }, summaryParts),
            h(SelectionCheckbox, {
              className: 'dsh-sd-select-all',
              inputRef: selectAllRef,
              checked: allSelected,
              indeterminate: someSelected,
              disabled: sessions.length === 0,
              ariaLabel: sessions.length === 0 ? t('cleanupSelectAllUnavailable') : t('cleanupSelectAllHint'),
              title: sessions.length === 0 ? t('cleanupSelectAllUnavailable') : t('cleanupSelectAllHint'),
              onChange: () => toggleSelectAll(),
            }, t('cleanupSelectAll')),
          ),
          errorNode,
        ),
        h('div', { className: 'dsh-sd-groups' },
          groupRows.length === 0
            ? h('div', { className: 'dsh-sd-empty' },
              h('span', { className: 'dsh-sd-empty-icon' }, h(TrashIcon, { size: 25, strokeWidth: 1.6 })),
              h('p', { className: 'dsh-sd-empty-title' }, t('cleanupEmpty')),
              h('p', { className: 'dsh-sd-empty-hint' }, t('cleanupEmptyHint')),
            )
            : groupRows,
        ),
        h('div', {
          className: 'dsh-sd-panel-footer',
          role: selectedSessions.length > 0 ? 'region' : undefined,
          'aria-label': selectedSessions.length > 0 ? t('cleanupSelectionAria') : undefined,
          'data-selected': selectedSessions.length > 0 ? 'true' : undefined,
        },
          // One persistent live region: the empty hint and the count summary
          // replace each other's content, so both directions are announced.
          h('div', {
            className: 'dsh-sd-bulk-summary',
            'aria-live': 'polite',
            'aria-atomic': 'true',
            'data-empty': selectedSessions.length > 0 ? undefined : 'true',
          }, selectedSessions.length > 0 ? selectedSummaryParts : t('cleanupSelectedNone')),
          selectedSessions.length > 0
            ? h(React.Fragment, null,
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn dsh-sd-btn-quiet',
                disabled: working,
                onClick: clearSelection,
              }, t('cleanupClearSelection')),
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn dsh-sd-btn-danger',
                disabled: working,
                title: t('cleanupBatchDeleteAria', { groups: selectedGroups.length, sessions: selectedSessionCount }),
                onClick: openBatchConfirm,
              },
                h(TrashIcon, { size: 16, strokeWidth: 1.8 }),
                t('cleanupBatchDelete'),
              ),
            )
            : null,
        ),
      )

      const confirmPanel = target === null ? null : h('div', {
        key: 'confirm',
        ref: dialogRef,
        className: 'dsh-sd-dialog dsh-sd-panel dsh-sd-confirm',
        role: 'dialog',
        'aria-modal': true,
        'aria-labelledby': 'dsh-sd-cleanup-title',
        'aria-describedby': 'dsh-sd-cleanup-desc',
        'aria-busy': working ? 'true' : undefined,
        tabIndex: -1,
      },
        h('div', { className: 'dsh-sd-confirm-body' },
          h('div', { className: 'dsh-sd-confirm-head' },
            h('span', { className: 'dsh-sd-danger-tile' }, h(TrashIcon, { size: 22, strokeWidth: 1.75 })),
            h('div', { className: 'dsh-sd-confirm-heading' },
              h('h2', { id: 'dsh-sd-cleanup-title', className: 'dsh-sd-confirm-title' },
                confirmTitle),
              h('p', { id: 'dsh-sd-cleanup-desc', className: 'dsh-sd-confirm-desc' },
                confirmDesc),
            ),
          ),
          isBatch
            ? h('div', { className: 'dsh-sd-batch-list', role: 'list' },
              confirmItems.map((item) => h('div', { className: 'dsh-sd-target', key: item.key, role: 'listitem' },
                h('span', { className: 'dsh-sd-target-icon' },
                  batchGroupMode ? h(FolderIcon, { size: 20 }) : h(MessageSquareIcon, { size: 19, strokeWidth: 1.7 })),
                h('div', { className: 'dsh-sd-target-main' },
                  h('div', { className: 'dsh-sd-target-title', title: item.title }, item.title),
                  item.meta !== '' ? h('div', { className: 'dsh-sd-target-meta', title: item.meta }, item.meta) : null,
                ),
                h('span', { className: 'dsh-sd-count-pill' }, t('cleanupCount', {
                  n: batchGroupMode ? (item.count ?? item.sessionIds?.length ?? 0) : (item.count ?? item.memberIds?.length ?? 1),
                })),
              )),
            )
            : h('div', { className: 'dsh-sd-target' },
              h('span', { className: 'dsh-sd-target-icon' }, h(FolderIcon, { size: 22 })),
              h('div', { className: 'dsh-sd-target-main' },
                h('div', { className: 'dsh-sd-target-title', title: targetName }, targetName),
                targetMeta !== '' ? h('div', { className: 'dsh-sd-target-meta', title: targetMeta }, targetMeta) : null,
              ),
              h('span', { className: 'dsh-sd-count-pill' }, t('cleanupCount', { n: target?.sessionIds?.length ?? 0 })),
            ),
          confirmArchived > 0
            ? h('div', { className: 'dsh-sd-note-box', 'data-tone': 'warn' },
              h('span', { className: 'dsh-sd-note-icon' }, h(AlertTriangleIcon, { size: 18 })),
              h('span', null, t('cleanupArchivedNote', { m: confirmArchived })),
            )
            : null,
          confirmGuideLines.length > 0
            ? h('div', { className: 'dsh-sd-note-box' },
              h('span', { className: 'dsh-sd-note-icon' }, h(InfoIcon, { size: 18 })),
              h('ul', { className: 'dsh-sd-bullets' },
                confirmGuideLines.map((line, index) => h('li', { key: index }, line)),
              ),
            )
            : null,
          progress !== null
            ? h('div', { className: 'dsh-sd-progress', role: 'status', 'aria-live': 'polite' },
              h('div', { className: 'dsh-sd-progress-head' },
                h('span', { className: 'dsh-sd-spinner' }),
                t('cleanupWorking', progress),
              ),
              h('div', {
                className: 'dsh-sd-progress-track',
                role: 'progressbar',
                'aria-valuemin': 0,
                'aria-valuemax': progress.total,
                'aria-valuenow': progress.done,
                'aria-valuetext': t('cleanupWorking', progress),
              },
                h('div', { className: 'dsh-sd-progress-fill', style: { width: `${confirmProgress}%` } }),
              ),
            )
            : null,
          errorNode,
        ),
        h('div', { className: 'dsh-sd-confirm-footer' },
          h('button', {
            type: 'button',
            className: 'dsh-sd-btn dsh-sd-btn-quiet',
            disabled: working,
            'data-autofocus': 'true',
            onClick: () => {
              if (working) return
              setTarget(null)
              setError(null)
              setBusy(null)
            },
          }, t('cleanupBack')),
          h('div', { className: 'dsh-sd-footer-actions' },
            !confirmHasRemovableGroup
              ? null
              : h('button', {
                type: 'button',
                className: 'dsh-sd-btn dsh-sd-btn-danger-outline',
                disabled: working,
                onClick: () => {
                  if (!working) void runCleanup(true)
                },
              }, working
                ? t('deleting')
                : busy !== null
                  ? (isBatch ? t('cleanupBatchStopRemove') : t('stopAndRemove'))
                  : (isBatch ? t('cleanupBatchActionRemove') : t('cleanupActionRemove'))),
            h('button', {
              type: 'button',
              className: 'dsh-sd-btn dsh-sd-btn-danger',
              disabled: working,
              onClick: () => {
                if (!working) void runCleanup(false)
              },
            }, working
              ? h(React.Fragment, null, h('span', { className: 'dsh-sd-spinner' }), t('deleting'))
              : busy !== null
                ? t('stopAndDelete')
                : isBatch
                  ? (batchGroupMode ? t('cleanupBatchConfirmAction') : t('cleanupSessionsConfirmAction'))
                  : t('cleanupConfirmAction')),
          ),
        ),
      )

      return h('div', {
        className: 'dsh-sd-overlay',
        role: 'presentation',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) dismiss()
        },
      },
        listPanel,
        confirmPanel,
      )
    }

    return {
      // Pure helpers exercised by the standalone client smoke test; the
      // loader reads only `inject` and `apply`.
      __internals: {
        precheckBatch,
        deletionOutcome,
        deleteSerially,
        batchStopIds,
        describeActivity,
        selectTopLevel,
        stillInCleanupScope,
        shouldRemoveGroup,
        describeFailures,
        refreshSessions,
        mainSessionId,
        leaveDeletedConversation,
        bucketSessions,
        buildSessionInfo,
        buildSessionForest,
      },
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = bindLocale(ctx)
        ctx.effect(ensureStyles, 'dsh-session-clean: styles')

        ctx.slots.inject('sidebar.workspaces.header.action', () =>
          ctx.slots.register(
            { name: 'sidebar.workspaces.header.action', id: 'dsh-session-clean', order: 10, label: () => t('cleanupFooter') },
            (props) => h(CleanupEntryAction, { ...props, t, surface: 'header' }),
          ),
        )

        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register(
            { name: 'sidebar.footer.action', id: 'dsh-session-clean', order: 20, label: () => t('cleanupFooter') },
            (props) => h(CleanupEntryAction, { ...props, t, surface: 'footer' }),
          ),
        )

        ctx.slots.inject('sidebar.workspaces.session.menu.item', () =>
          ctx.slots.register(
            { name: 'sidebar.workspaces.session.menu.item', id: 'dsh-session-clean', order: 500 },
            (props) => h(DeleteSessionMenuItem, { ...props, ctx, t }),
          ),
        )

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'dsh-session-clean' },
            () => h(DeleteSessionOverlay, { t, ctx }),
          ),
        )

        // Cleanup panel rides its own overlay cell (order 10) so it sits above
        // the per-session dialog layer and reads as a separate surface.
        // NOTE: the owner passes the standard hooks (`useWorkspaces`,
        // `useSessionStatus`, …) as props — they must be forwarded.
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'dsh-session-clean-cleanup', order: 10 },
            (props) => h(CleanupPanel, { ...props, t, ctx }),
          ),
        )
      },
    }
  },
})
