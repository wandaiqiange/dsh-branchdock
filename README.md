# dsh-branch-status

在 DeepSeek Harness（DSH）的**新建会话**页直接显示当前工作区的 Git 分支；点开徽标可以查看仓库、上游与本地改动，查看改动文件的只读 diff，**把当前工程切换到另一个分支**，或基于所选基分支**新建一条分支和 worktree 并立即在新检出中开始会话**。

*Git branch badge for the DSH New Session screen: see the current branch and uncommitted changes at a glance, inspect read-only diffs, switch to another branch, or create a new branch + linked worktree before the first message. No model request is made.*

## 作用

选中一个 Git 工程作为新建会话的工作区后，工作区、智能体预设这一行的右侧会出现一个分支徽标：

| 徽标上的内容 | 含义 |
| --- | --- |
| `⑂ master` | 当前检出的分支；分支名过长时截断，悬停可看全名 |
| `● 3 改动` | 未提交改动数（已跟踪且有改动的文件数 + 未跟踪条目数）；干净时不显示 |
| `↑2` / `↓1` | 相对上游分支领先 / 落后的提交数（仅非零时显示） |
| `⚠ 分支不可用` | Git 读取失败；仍可点击查看原因并重试 |

点击徽标打开详情浮层：

- **仓库**：仓库名与所在目录的简短提示，悬停可看完整路径。
- **最新提交**：`HEAD` 的短哈希；新仓库尚无提交时显示“尚无提交”。
- **上游分支**：上游名称，以及“与上游同步 / 领先 N / 落后 N / 领先 A，落后 B”；未设置上游时给出提示。领先/落后按本地远端跟踪引用计算，不会联网刷新。
- **工作区改动**：`已暂存`、`未暂存`、`未跟踪`、`冲突` 的数量；有改动时可点 **查看改动…**。
- 链接工作树（linked worktree）显示“链接工作树”标签；分离头指针（detached HEAD）显示“游离 HEAD”标签和提交哈希。
- **切换分支…**：把当前工程切换到另一个本地分支，或为远端跟踪分支创建同名的本地跟踪分支。
- **新建工作树…**：选择基分支并可选填新分支名，创建并进入新的 worktree。
- 浮层底部提供“复制分支名”和“刷新”；按 `Esc`、点击关闭按钮或浮层外部即可关闭。

### 切换分支

在详情浮层点 **切换分支…**，选择目标分支后点 **切换分支**：

- 列出除当前分支外的本地分支；仅存在于远端跟踪引用中的分支也可选，选择后会创建一个同名的本地跟踪分支并切换过去（`git switch --create <名字> --track <远端引用>`）。
- 切换前会用只读分支列表校验目标引用；不存在的分支、已经存在同名本地分支的远端引用会被拒绝并给出原因。
- **不安全覆盖**：插件只执行 `git switch`，从不带 `--force`、`--discard-changes`、`--merge`、`--orphan` 或 `git stash`。如果未提交改动与新分支冲突，Git 会拒绝切换，表单显示失败原因，当前分支和改动保持原状；若改动可以无冲突地随分支带走，则按 Git 默认行为保留在工作区。
- 不会自动 `fetch`：远端跟踪分支使用本机已有的远端跟踪引用；要获取远端最新内容请先自行 `git fetch`。
- 切换会修改当前工程的检出，影响所有正使用该工作区的会话。成功后详情徽标刷新为新分支并显示“已切换到分支 …”。
- 如果目标分支已被另一个 worktree 检出，Git 会拒绝并返回原因，插件原样显示。

### 查看改动（只读）

在详情浮层点 **查看改动…** 会列出当前工作区里未提交的改动文件（状态、路径，重命名时显示原路径）。点击任一文件进入 **文件差异** 视图，查看该文件相对 `HEAD` 的文本 diff（未跟踪文件与 `/dev/null` 比较）：

- 只读预览：不会暂存、取消暂存、丢弃或还原任何文件。
- 显示新增、删除、替换的行；二进制文件只给出提示。
- 改动列表最多显示 500 个文件；单文件 diff 最多保留 60,000 个字符，超出时提示已截断。

### 新建工作树

在详情浮层点 **新建工作树…**：

1. **基分支**：默认是当前 `HEAD`；也可以选本地分支，或远端跟踪分支（例如 `origin/main`，选择后会先只拉取该分支）。
2. **新分支名**：留空则由 DSH 工作树服务自动生成（默认以 `dsh-` 开头）；也可以填写自己的分支名。
3. 点 **创建工作树**。DSH 的 worktree 服务会基于所选提交创建新分支和链接工作树（默认位于仓库的 `.agents/worktrees/<分支名>`），并把当前会话切换到这个新检出。

原检出的未提交改动**不会**带到新工作树，仍留在原工程。创建过程中按钮显示“正在创建工作树…”；失败时错误显示在表单里，可直接修改后重试。成功后徽标会更新为新分支，详情浮层显示“链接工作树”标签。

## 行为与边界

- **查询只读**：状态、分支列表、改动列表和 diff 只执行只读 Git 命令（`status`、`rev-parse`、`for-each-ref`、`diff`），不执行 `fetch/pull/push`。
- **会写入本地工程的操作只有两个**：① **切换分支**——在校验目标引用后执行 `git switch`（可能创建本地跟踪分支）；② **创建工作树**——由 DSH 的 `worktrees` 服务完成（需要 profile 启用实验性工作树服务，例如通过 `@deepseek-ai/dsh-experimental-tool-worktree` bundle），插件本身不直接执行 Git 写命令。两个操作都不会强制丢弃未提交改动。
- **不经过模型**：徽标、详情、diff、切换分支与工作树创建都不进入会话提示词、不消耗模型请求；切换分支由 `git switch` 记录在仓库自身，创建工作树由 DSH 工作树服务按它自己的机制在会话日志中留下记录。
- **自动更新**：挂载时读取一次；停留在新建会话页时每 15 秒刷新；窗口重新获得焦点、页面重新可见、打开详情或手动点“刷新”时立即刷新。Host 端有 1.5 秒短缓存。
- **范围**：分支、领先/落后与改动统计针对工作区所在的 Git 检出；工作区是仓库子目录时仍显示整个仓库的当前分支。改动文件的路径相对仓库根目录。
- **非 Git 目录**：工作区不是 Git 仓库（或位于裸仓库中）时徽标隐藏。当前会话通过远程执行主机运行时，不读取本机同名路径，而是显示无法读取的原因。
- **工作目录缺失**：如果会话记录的工作目录被移走或删除（例如手动删除了它所在的 worktree），徽标会明确提示“工作目录不存在或已被移除”，并建议重新选择工作区或新建会话，而不是误报为找不到 Git。重新选择工作区后即可恢复。
- **刷新失败**：若之前已有成功结果且刷新失败，会保留旧数据并显示“可能已过期”的警告，同时保留“重试”，不会把旧结果静默当成最新状态。
- **交互细节**：打开浮层后键盘焦点进入浮层，切换子视图后焦点留在浮层；关闭后回到徽标。`prefers-reduced-motion` 下禁用动画；触屏下放大点击目标。

## 安装

要求：DSH `>=0.3.0-rc.2 <0.4.0-0`；本机需要可用的 `git`。使用“新建工作树”还需要启用 DSH 的实验性工作树服务（`@deepseek-ai/dsh-experimental-tool-worktree` 或包含它的 bundle）。

### 从源码目录安装

```powershell
git clone https://github.com/wandaiqiange/dsh-branch-status.git
```

打开 DSH 的 **插件 → 添加插件**，选择克隆下来的 `dsh-branch-status` 目录；安装后在插件页确认 **新建会话分支徽标** 处于启用状态。重新打开一个新建会话并选择一个 Git 工程的工作区即可看到徽标。

### 通过插件索引安装（发现）

DSH 的插件“发现”页使用用户自行添加的 JSON 索引源，没有内置的中心化商店。本仓库在 [`market/index.json`](market/index.json) 提供了一个只包含本插件的最小索引：

1. 在 DSH 的 **插件 → 实验性插件** 中启用 **自定义插件索引**；
2. 打开 **发现 → 添加索引源**，填入：
   `https://raw.githubusercontent.com/wandaiqiange/dsh-branch-status/main/market/index.json`
3. 在索引中搜索 **新建会话分支徽标**（或 `dsh-branch-status`）并安装。

索引中的版本指向本仓库某个具体的 Git 提交，安装不需要 npm 发布，也不需要预先克隆。GitHub 的仓库 topics 与 `package.json` 的 `keywords` 便于在 GitHub 上被搜索到，但 DSH 插件页不会仅凭 topics 自动发现插件——要出现在“发现”页，需要添加上面的索引源（或你所在的团队/社区索引）。

## 配置（可选）

在 profile 的 `cordis.patch.yml` 中覆盖插件的行配置：

```yaml
- id: dsh-branch-status
  config:
    gitCommand: git   # Git 可执行文件；默认使用 PATH 中的 git
    timeoutMs: 5000   # 单次 Git 查询的超时（毫秒）
    cacheTtlMs: 1500  # 相同会话的短缓存时间（毫秒）
```

### 关于 Node 与工作树

DSH 的 `worktrees` 服务内部用 `node` 分配目录。某些 Desktop 安装没有把 Node 放进 `PATH`（本机就是如此），此时该服务的 `nodeCommand` 默认值 `node` 会找不到。插件在调用创建工作树时会临时把 DSH 自带运行时中的 Node 目录（`<DSH_HOME>/dsh-runtimes/*/dependencies/node/bin`）加入 `PATH`，调用结束后恢复；找不到时按错误提示处理。也可以在 profile 中把 `worktree` 服务的 `nodeCommand` 配置为 Node 可执行文件的绝对路径。

## 结构

| 文件 | 作用 |
| --- | --- |
| [`index.js`](index.js) | Host 插件：注册 `GET /dsh-branch-status/status`、`/branches`、`/changes`、`/diff` 与 `POST /worktree`、`/switch`；所有端点只接受 DSH 会话 id，由 Host 从 `workingDirectory` 解析该会话真正的目录 |
| [`git.js`](git.js) | Git 查询与解析：`status --porcelain=v2`、分支列表、改动文件列表、逐文件 diff，以及带校验的 `git switch` |
| [`client.js`](client.js) | 注册到 `conversation.hero.options` 插槽的徽标、详情浮层、改动/差异视图、切换分支与工作树表单 |
| [`locale/`](locale/) | 插件页的中英文标题与说明 |
| [`market/index.json`](market/index.json) | 可选的插件市场索引 |
| [`test/`](test/) | 解析、真实仓库集成（含切换分支/冲突拒绝/跟踪分支）、HTTP 契约、切换与工作树处理器、插件接线测试 |
| [`package.json`](package.json) | bundle 与 Web Client 清单、版本与兼容范围 |
| [`cordis.patch.yml`](cordis.patch.yml) | 将 Host 插件行插入 DSH profile 的补丁 |
| [`icon.svg`](icon.svg) | 插件图标 |

- 插件没有运行时第三方依赖，也无需构建步骤。
- 所有端点沿用 DSH Web 服务器默认的登录鉴权，没有匿名访问；浏览器只能提交会话 id、引用和分支名，不能提交任意路径。`POST /worktree` 与 `POST /switch` 的引用只接受 `refs/heads/*` 与 `refs/remotes/*`；工作树的新分支名与目标路径由 DSH 工作树服务校验，切换目标必须存在于当前仓库的分支列表中。
- Client 不读取其他插件的 DOM，只通过插槽渲染自己的界面，使用 `--dsw-alias-*` 主题令牌。

## 已知限制

- 只支持**本机**工程：会话若通过 SSH 等远程执行主机运行，不提供分支、改动或工作树操作。
- 不提供进入、退出、恢复或清理已有工作树的管理界面；这些操作请使用终端、IDE 或 DSH 的工作树工具。
- 切换分支不自动 `fetch`，也不提供切换到某个提交的游离 HEAD 模式；目标必须是本地分支或可创建本地跟踪分支的远端跟踪引用。冲突时不会强制切换或自动 stash。
- 本地改动视图是只读的：不提供暂存、取消暂存、还原、丢弃或编辑文件。
- 不包含 PR/MR、代码审查、检查状态或代码托管集成。
- 按设计，新建工作树只会从所选提交创建，不会携带原检出的未提交改动；需要保留的内容请先在原检出中提交。
- 改动计数按 Git 状态条目计：未跟踪目录通常算一条；同一文件同时有暂存和未暂存改动时，会分别出现在“已暂存”和“未暂存”中。改动文件列表则会把未跟踪目录展开为具体文件。
- `git status` 在超大仓库上可能超过 `timeoutMs`；此时徽标显示“分支不可用”，浮层给出原因，可调大超时。
- 创建工作树失败时可能留下已分配的目录或分支（由 DSH 工作树服务报告并保留）；当前插件不会自动删除这些产物，请按提示手动处理或重试。
- 如果通过 DSH 官方实验性 Forge 启用了“新建工作树”选项，它的控件会出现在同一新建会话行；两者互不依赖。

## 开发

```powershell
node --check index.js
node --check git.js
node --check client.js
node --test test/git.test.mjs test/host.test.mjs
```

需要 Node 与 `git`（集成测试会在临时目录创建仓库并在结束时清理）。

## 许可

[MIT](LICENSE)
