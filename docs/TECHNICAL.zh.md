# 技术说明

本文面向维护者和审查者；面向用户的行为说明见 [README](../README.zh.md)。

## 客户端半（`client.js`）

- **会话菜单行**：向 `sidebar.workspaces.session.menu.item` 注册 `order: 500` 的「删除会话」——与内置的置顶 / 重命名 / 分叉 / 归档同一列表。会话忙碌时不再禁用，只降低透明度并给出提示。
- **清理会话分组入口**：宽侧栏走 `sidebar.workspaces.header.action`（`order: 10`，28px 图标按钮）；折叠成窄轨时走 `sidebar.footer.action`（`order: 20`）。没有可清理的会话时不渲染。
- **弹层**：确认框和清理面板挂在框架级 `shell.overlay` 槽位（清理面板 `order: 10`），关闭菜单不会连带销毁它们。
- **清理面板操作区**：底部只保留一条固定操作栏；未选中时是提示，选中后同一位置换成统计 + 「取消选择」 + 「批量删除…」。右上角是「了解更多」链接与图标式关闭按钮（`aria-label` 关闭），Esc 与遮罩关闭仍可用；取消选择后焦点回到「全选」。
- **忙碌状态**：来自宿主注入的 `useSessionStatus` 快照；真正删除前宿主还会再检查一次。
- **选择状态**：按顶层会话 ID 的集合保存。分组复选框由该组成员派生全选 / 半选；选中父会话时，隐藏的子树成员也计入数量。
- **版本**：`VERSION` 是 `package.json#version` 的人工同步副本（客户端 bundle 运行时读不到 `package.json`）。

## 宿主半（`index.js`）

### 私有端点

三个端点都在 `/_dsh-session-clean` 下，使用插件自己的路由注册，并走 DSH 的连接信任 / 认证检查。DSH 0.4 上路由要求 `required` 认证，只有 owner 对端会被放行（其他对端返回 403）。客户端以同源凭据发送请求。

| 方法 | 路径 | 用途 |
|---|---|---|
| `GET` | `/_dsh-session-clean/status?sessionId=…` | 探测单个会话子树的进行中活动，供确认框使用 |
| `POST` | `/_dsh-session-clean/precheck` | 请求体 `{ sessionIds }`；清理面板提交前预检活动、血缘与范围 |
| `POST` | `/_dsh-session-clean/delete` | 请求体 `{ sessionId, stopActivity? }`；删除一个顶层会话及其子树 |

限制：JSON 请求体上限 1 MiB。预检最多接受 5000 个去重后的会话 ID，客户端按 1000 个分块发送。会话 ID 须匹配 `[A-Za-z0-9_][A-Za-z0-9._-]{0,199}`——不要求 `session-` 前缀。

### 删除流程

1. **活动门禁**：通过 `workspace/session-activity` waterfall 加 `agent.status === 'running'` 检查整棵子树。有活动时返回 409 并附活动详情，除非客户端确认 `stopActivity`。
2. **冻结成员**：对每个已知成员调用注册表的公开方法 `archiveSession(id, { stopActivity })`——停止活动、丢掉置顶并冻结为归档状态。失败会回滚。对已归档但仍有活动的成员，插件按 0.4 契约派发 `workspace/session-stop`，请求体为 `{ sessionIds: [id] }`。
3. **清理绑定状态**：移除成员绑定的提醒（活动中的由归档 / 停止流程处理；残留的通过 `schedule.edit({ id, action: 'delete' })` 删除），并删除它们的 `session_auto_resume` `running` 标记。这两步是 fail-soft：失败只记日志，不阻塞主删除。
4. **卸载驻留成员**：先 `flush`，再按叶节点优先用 `SessionStore.liveEntryFor(session)` 返回的 0.4 entry 的单次 `detach()`（回退到 `detachEntered(entry)`）卸载。该过程发出 `session/disposed` → `api-session/removed`，浏览器据此移除行，日志写入器也会关闭，对话记录不会再被重新落盘。0.4 的投影缓存会在 `session/disposed` 上**异步**写回 detach 检查点，所以本次请求中所有曾被卸载的成员都会安排一次延迟的残留缓存清理（`residualPurgeMs`，默认 8 秒）。
5. **移出工作区成员**：对每个成员调用工作区实体的 `detachSession`。注册表访问只走公开 API，从不直接写工作区注册表的存储域。
6. **擦除落盘数据**：删除成员的会话目录（从持久化后端的 `root` / `rootPath`、listing 的 `location` 或根目录扫描定位）、`session_projcache` 活动域记录及备份文件、临时目录下的溢出目录；profile 启用了 DSH 0.4 的 SQLite 段库时，还要先校验 schema，再清除该成员的路由标记、独占 Segment、事件、派生表、路径与冷归档（分叉共享的 Segment 保留，未知 schema 不动）。失败会重试，最后用 `sessionPersistence.stat` 验证会话确实不存在。
7. **收尾**：对确认完整删除的成员调用 `unarchiveSession`。官方 worktree 回收仍在排队的成员保持归档，待后台回收完成后再取消归档；仍驻留或仍被存储报告的成员保持归档，并如实记为隐藏降级或失败。

### 停止与超时

检测到活动时，确认框主按钮变成「停止并删除」。第一次点击只把确认框切换到停止确认文案；第二次点击才发送 `stopActivity: true`。宿主会停止整棵子树，默认最多等 15 秒（`stopPollMs` 250 ms，可配置）。超时返回 409 `stop-timeout`，本次不删除，并回滚归档 / 置顶改动。若客户端在预检与确认之间发现新的运行中活动，会要求重新确认。

### Worktree

插件不会直接删 checkout。归档动作会触发官方 `dsh-experimental-worktree` 回收；如果 `worktrees.cleanupOf` 仍显示 `scheduled`，成员保持归档，待回收结束后再取消归档。checkout 最终是否被删除，取决于 DSH 自己「clean 且未被引用」的回收规则。

### 投影缓存与持久化校验

`session_projcache` 是写回型自愈缓存。当前域在 `storages/session_projcache/sessions/` 下按会话存记录（域版本 7），表名为 `sessions`，键为完整会话 ID。删除时必须同时通过活动域删键并清掉备份文件，否则下一次检查点会把文件重新写出来。最后的 `sessionPersistence.stat` 校验是区分「真删掉」和「删除失败」的关键。

### 失败与降级状态

- **隐藏降级**：落盘数据已经擦除，但驻留会话没能卸载（或内部卸载能力不可用）。成员保持归档 / 隐藏，结果报告 `hidden`；切到「显示已归档」还能看到，重启 DSH 后彻底消失。
- **仍在存储中**：删除后 `sessionPersistence.stat` 仍报告会话存在，或 SQLite 段库清理失败（未知 schema、marker 不匹配、数据库被锁等）。这是错误（`still-stored` 或更具体的 `segment-store`），不是隐藏成功；会话保持归档，响应 `ok: false`。
- **部分失败**：失败的成员留在列表或归档中，并在错误详情里列出。客户端保留清理面板供重试。只有该组最新快照中的全部成员都被完整删除、没有失败或隐藏时才会注销分组；否则保留分组并提示原因。

### 日志与启动清理

- 日志默认写到 `~/.dsh/logs/session-delete.log`；`DSH_HOME` / `DSH_SESSION_DELETE_HOME` 可以改变默认路径。异步串行写入，超过 1 MiB 轮转为 `.1`；只记录会话 ID 和结果，不记录标题。
- 启动时 `pruneDanglingIds` 会清理持久化列表中已不存在的会话所遗留的归档 / 置顶标记（列表非空且根目录存在时）。

## 兼容性与测试

- **支持 DSH 0.4.0-rc.1 及以上的 0.4.x 版本**（`package.json` 声明 `engines.dsh: "^0.4.0-rc.1"`）；0.2 / 0.3 的兼容分支已移除，不再支持。已核对 0.4 的 `workspace/session-stop`（`{ sessionIds }`）、`engines.dsh` 校验、`connection:authentication` 服务键、`AgentHandle` 生命周期与官方 `workspaceRegistry.deleteSession()` 的现状。
- 官方 0.4 提供了 `workspaceRegistry.deleteSession()`，但 0.4.0-rc.1 的 Web Agent 控制器仍丢弃调用方拥有的 `AgentHandle`，且没有任何 `session-stop` 监听器会释放普通 Web Agent 的写句柄；SQLite 持久化后端的 `capabilities().delete` 也是 `false`。因此插件保留自己的有序删除流水线（并额外清理提醒、自动续跑标记、投影缓存、溢出目录与 SQLite 段库行），没有改用官方 `deleteSession`。
- `npm test` 依次运行：声明校验、0.4 宿主契约套件、SQLite 段库套件、客户端纯函数套件，以及两个真实安装冒烟。
- 真实安装冒烟（`tools/smoke-real-dsh.mjs`、`tools/smoke-real-http.mjs`）在普通 Node 找不到 DSH 安装时会打印 `SKIP` 并以 0 退出；只有真正执行时才代表实测过安装。
- 宿主契约套件覆盖活动门禁、停止再删、子树归类、提醒 / 自动续跑、worktree 回收、投影缓存删除、失败上报与路由认证。客户端套件覆盖选择 / 快照逻辑、停止确认集合、视图跳转保护、locale 与样式表生命周期——不覆盖 React 的实际渲染结果。
- 真实安装契约冒烟（`tools/smoke-real-dsh.mjs`）与真实 HTTP 冒烟（`tools/smoke-real-http.mjs`）已在桌面版 `0.4.0-rc.1` 安装上通过（使用 Electron Node 运行）。当前界面与截图来自较早的 `0.4.0-alpha.1` 浏览器形态 `dsh web` 验证，未在 `0.4.0-rc.1` 桌面上重新截图。
