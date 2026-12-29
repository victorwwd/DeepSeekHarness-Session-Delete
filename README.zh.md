# DeepSeekHarness Session Delete（删除会话）

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[更新日志](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.md)

**永久删除 DeepSeek Harness 会话——可以删一个，也可以整组清理。**

DSH 有归档、重命名、分叉，却**没有删除会话**。这个插件在每个会话的 `⋯` 菜单里补上一项红色「**删除会话**」，点之前先弹确认框。删除是真删：会话本身、递归的子代理与旁支对话子树、投影缓存、绑定的提醒与自动续跑标记、工具输出溢出目录都会清掉；运行中的会话可以先停止再删。

> **删了就找不回来。** 没有撤销，也没有回收站。附件和用户主动 fork 出去的会话会保留。详见下文「会删掉什么，不会删什么」。

![演示动画：打开会话的 ⋯ 菜单，点「删除会话」，在确认框中确认，看到 Session deleted 提示](docs/hero.gif)

![演示动画：打开「清理会话分组」，勾选 Docs Cleanup 和 Ungrouped，确认仅删除所选会话，看到 Deleted 6 session(s) 提示](docs/cleanup.gif)

## 安装

**主测试目标是 DeepSeek Harness 桌面版。** 浏览器形态的 `dsh web` profile 按设计应当可用——插件只用到 Web 面 API——但尚未跨版本单独实测；Web 端用户请自行尝试并反馈结果。

```bash
# npm（推荐）
dsh plugin --profile desktop add dsh-session-clean

# GitHub
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

安装后重启 DSH（软件形态没有热刷新；`dsh web` 重启服务进程即可）。

```bash
# 升级 —— add 不会自动升版，须显式版本号
dsh plugin --profile desktop add dsh-session-clean@<新版本号>

# 卸载
dsh plugin --profile desktop remove dsh-session-clean
```

## 它能做什么

- 每个会话的 `⋯` 菜单里多一项「**删除会话**」；已归档会话也能删
- **子代理与旁支**随父会话一并删除；**用户 fork 的会话与附件**保留
- 运行中的会话也支持「**停止并删除**」
- **清理会话分组**：在工作区标题栏右侧，可勾选整组，也可展开分组勾选单个会话
- 删除后列表立即刷新；如果删的是你正在看的会话，界面会自动切到同工作区的新会话

## 删除单个会话

1. 在侧栏悬停会话，点 `⋯`，再点「**Delete session**」。

   ![会话菜单，Delete session 高亮](docs/01-session-menu.png)

2. 看一下确认框——它会写明要删哪个会话，以及哪些会删、哪些会保留。

   ![Delete this session? 确认框](docs/02-delete-confirm.png)

3. 点「**Delete permanently**」。会话立即消失；如果删的是你正在看的会话，界面会切到同工作区的新会话，顶部出现 **Session deleted** 提示。

### 如果会话正在运行

菜单项仍然可用。确认框打开后，插件会检查整棵子树里是否有运行中的回合、子代理、后台任务或提醒。若有活动，确认框会说明进行中的工作，并把主按钮改成「**Stop and delete**」。

![运行中会话的确认框，主按钮为 Stop and delete](docs/03-stop-and-delete.png)

点「**Stop and delete**」后还要再确认一次：插件先取消进行中的工作、移除该会话的提醒，再执行删除。如果工作在超时时间（默认 15 秒）内没有结束，本次不会删除，归档 / 置顶改动也会回滚。

## 清理会话分组

点 **Workspaces** 标题栏右侧的垃圾桶图标打开「**Clean session groups**」（侧栏折叠成窄轨时，同一图标在底部）。

1. 只列出**有会话**的分组；**Ungrouped** 收着不属于任何分组的会话。
2. 分组默认折叠。直接勾选分组 = 选中该组全部顶层会话；点箭头展开后可以只勾选其中某几个会话；顶部「**Select all**」覆盖全部。
3. 子代理会话和旁支对话不会单独成行：它们随父会话一起删除，选中父会话时统计也包含隐藏成员。行上会显示 **Archived**、隐藏成员标签和运行中数量。
4. 面板底部固定一条操作栏：未选中时提示先勾选；有选中项时显示「**已选 N 个会话（涉及 M 个分组）**」，带「**取消选择**」和「**批量删除…**」。下一步的确认框会逐项列出要删除的会话。右上角是「了解更多」和 **×** 关闭按钮（也可按 Esc 或点击遮罩关闭）。

![清理会话分组面板：全选 3 个分组共 10 个会话，底部显示已选统计、取消选择和批量删除](docs/04-cleanup-groups.png)

![所选会话的批量删除确认框](docs/05-cleanup-confirm.png)

![Deleted 3 session(s) 提示](docs/06-cleanup-done.png)

### 「删分组」的三条路，是故意分开的

| 你做的操作 | 会话 | 分组 |
|---|---|---|
| 官方 **Delete workspace** | 保留——下沉到 Ungrouped | 注销 |
| 面板 → **Sessions only** / **Selected sessions only** | 删除 | 保留 |
| 面板 → **Clean and remove group** / **Clean and remove selected groups** | 删除 | 注销 |
| 面板 → 只勾选部分会话 → **Delete selected sessions** | 删除所选 | 不变 |

- 只有整组清理或全选清理时才提供移除分组的选项；只选中分组的一部分时只删除所选会话。
- **Ungrouped** 不是工作区：可以清理，但没有移除分组按钮。
- 只有该组在最新快照中的全部成员都被完整删除、没有失败或隐藏时才会注销分组；否则保留分组并提示原因。
- **Sessions only** 会留下一个空分组：它不再出现在清理面板，但仍出现在工作区选择器里，可以继续新建会话。

## 会删掉什么，不会删什么

| | |
|---|---|
| ✅ 会删 | 会话本身及其递归子代理 / 旁支对话子树、投影缓存（标题、大纲、token 统计）、工具输出溢出目录、侧栏登记（分组、置顶、归档） |
| ✅ 会删 | 绑定到这些会话的提醒和自动续跑标记；归档时按 DSH 官方规则触发 worktree 回收，回收未完成前成员保持归档 |
| ❌ 保留 | `~/.dsh/attachments/` 里的附件原件——按内容寻址，可能被多个会话共用 |
| ❌ 保留 | 用户主动 fork 出去的会话，以及 rewind 产生的独立会话 |
| ❌ 保留 | 本插件日志（`~/.dsh/logs/session-delete.log`，超过 1 MiB 轮转为 `.1`，不记录标题） |
| ❌ 保留 | 其他插件自己数据库里的副本；其他会话的提醒、自动续跑标记与溢出目录 |

## 删除没有完全成功时

- **隐藏降级**：数据已经删净，但当前 DSH 版本没能把会话从活动存储里卸掉。插件会归档隐藏并如实告诉你；切到「显示已归档」还能看到，重启 DSH 后彻底消失。
- **部分删除 / 失败**：预检失败、停止超时、持久化校验仍发现会话存在，或某个成员无法移除时，结果会列出失败项。剩余会话留在列表或归档里，可以稍后重试，分组也不会被移除。
- **停止超时**：停止请求没能在超时前让工作结束。本次不删除，归档 / 置顶改动会回滚。

## 兼容性

| | |
|---|---|
| DeepSeek Harness | **支持 DSH 0.4.0-rc.1 及以上的 0.4.x 版本**（`package.json` 声明 `engines.dsh: "^0.4.0-rc.1"`）；不再支持 0.2 / 0.3。已在桌面版 `0.4.0-rc.1` 上完成真实安装契约与 HTTP 冒烟验证 |
| Profile | **desktop：已实测、正式支持。** 浏览器形态 `dsh web`：按设计可用，但尚未跨版本单独实测 |
| Node | 随 DSH 运行时提供，无需单独安装（真实安装冒烟使用 Node ≥ 24 或桌面运行时的 Electron Node） |
| 能力分类 | 界面与体验 |

## 常见问题

- **删了还能恢复吗？** 不能。没有回收站；如果可能想找回，请用归档而不是删除。
- **已归档的会话能删吗？** 能，`⋯` 菜单里有同样的入口。
- **正在回复的会话能删吗？** 能。确认框会显示进行中的工作；「**Stop and delete**」会再确认一次，先停止再删除。停止超时则本次不删。
- **从这个会话 fork 出去的会话会怎样？** 会保留。子代理会话和旁支对话会随父会话一起删除。
- **worktree 会被删吗？** 插件从不直接删除 checkout。归档会触发 DSH 官方的 worktree 回收，只处理 clean 且未被引用的 checkout；回收排队期间成员保持归档，结束后再取消归档。
- **删完要重启吗？** 不用。只有隐藏降级的会话需要重启后才彻底消失。
- **会联网吗？** 不会，没有网络请求、没有遥测。

## 权限与隐私

- 只在你自己的 DSH 进程里开三个私有接口：`/_dsh-session-clean/{status,precheck,delete}`，走 DSH 官方的连接信任 / 认证检查；仅 owner 可用，外部连不进来。
- 只处理所选会话及其子树：会话存储（默认 `~/.dsh/sessions/…`，可用 `DSH_HOME` 改位置）、`session_projcache`、临时目录下的溢出目录、工作区登记，以及绑定的提醒 / 自动续跑标记。
- 工作区变更只走官方公开 API，从不直接写工作区注册表的存储域。
- 无网络请求、无遥测。

## 开发

插件由一个客户端 bundle（`client.js`）和一个宿主模块（`index.js`）组成。`npm test` 会运行声明校验、0.4 宿主契约套件、SQLite 段库套件、客户端纯函数套件，以及两个真实安装冒烟（普通 Node 找不到 DSH 时会跳过；真实 0.4 验证需用桌面运行时的 Electron Node 运行）。

有关 slot / 协议、删除流水线、能力探测和日志细节，见 [docs/TECHNICAL.zh.md](docs/TECHNICAL.zh.md)；英文版见 [docs/TECHNICAL.md](docs/TECHNICAL.md)。

## 许可证

MIT

---

<div align="center">

[更新日志](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.md)

</div>
