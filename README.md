# dsh-branch-status

在 DeepSeek Harness（DSH）的**新建会话**页直接显示当前工作区的 Git 分支，不必打开 IDE 核对，也不用先问 AI “现在在哪个分支”。

*Read-only Git branch badge for the DSH New Session screen — see the current branch, uncommitted changes and upstream status before sending the first message. No model request is made.*

## 作用

选中一个 Git 工程作为新建会话的工作区后，工作区、智能体预设这一行的右侧会出现一个分支徽标：

| 徽标上的内容 | 含义 |
| --- | --- |
| `⑂ master` | 当前检出的分支；分支名过长时截断，悬停可看全名 |
| `● 3 改动` | 未提交改动数（已跟踪且有改动的文件数 + 未跟踪条目数）；干净时不显示 |
| `↑2` / `↓1` | 相对上游分支领先 / 落后的提交数（仅非零时显示） |
| `⚠ 分支不可用` | Git 读取失败；仍可点击查看原因并重试 |

点击徽标打开**只读**详情浮层：

- **仓库**：仓库名与所在目录的简短提示，悬停可看完整路径。
- **最新提交**：`HEAD` 的短哈希；新仓库尚无提交时显示“尚无提交”。
- **上游分支**：上游名称，以及“与上游同步 / 领先 N / 落后 N / 领先 A，落后 B”；未设置上游时给出提示。领先/落后按本地远端跟踪引用计算，不会联网刷新。
- **工作区改动**：`已暂存`、`未暂存`、`未跟踪`、`冲突` 的数量；干净时显示“干净，无未提交改动”。
- 链接工作树（linked worktree）显示“链接工作树”标签；分离头指针（detached HEAD）显示“游离 HEAD”标签和提交哈希。
- 浮层底部提供“复制分支名”和“刷新”；按 `Esc`、点击关闭按钮或浮层外部即可关闭。

## 行为

- **只读**：只执行 `git --no-optional-locks status --porcelain=v2 --branch` 与 `git rev-parse`，不会切换、创建或删除分支，不写文件，不执行 `fetch/pull/push`。
- **不经过模型**：分支信息只渲染在界面上，不进入会话记录或提示词，不消耗模型请求。
- **自动更新**：挂载时读取一次；停留在新建会话页时每 15 秒刷新；窗口重新获得焦点、页面重新可见、打开详情或手动点“刷新”时立即刷新。Host 端有 1.5 秒短缓存，避免重复渲染触发重复的 Git 进程。
- **范围**：分支、领先/落后与改动统计针对工作区所在的 Git 检出；工作区是仓库子目录时仍显示整个仓库的当前分支。
- **非 Git 目录**：工作区不是 Git 仓库（或位于裸仓库中）时徽标隐藏。当前会话通过远程执行主机运行时，不读取本机同名路径，而是显示无法读取的原因。
- **刷新失败**：若之前已有成功结果且刷新失败，会保留旧数据并显示“可能已过期”的警告，同时保留“重试”，不会把旧结果静默当成最新状态。
- **交互细节**：打开详情浮层后键盘焦点进入浮层，关闭后回到徽标；`prefers-reduced-motion` 下禁用动画；触屏下放大点击目标。

## 安装

要求：DSH `>=0.3.0-rc.2 <0.4.0-0`；本机需要可用的 `git`。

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

## 结构

| 文件 | 作用 |
| --- | --- |
| [`index.js`](index.js) | Host 插件：注册 `GET /dsh-branch-status/status?sessionId=…`；只接受 DSH 会话 id，在 Host 端从 `workingDirectory` 解析该会话真正的目录 |
| [`git.js`](git.js) | 只读 Git 查询与 `--porcelain=v2 --branch` 解析 |
| [`client.js`](client.js) | 注册到 `conversation.hero.options` 插槽的徽标与详情浮层（只在新建会话页出现） |
| [`locale/`](locale/) | 插件页的中英文标题与说明 |
| [`market/index.json`](market/index.json) | 可选的插件市场索引 |
| [`test/`](test/) | 解析、真实仓库集成、HTTP 契约与插件接线测试 |
| [`package.json`](package.json) | bundle 与 Web Client 清单、版本与兼容范围 |
| [`cordis.patch.yml`](cordis.patch.yml) | 将 Host 插件行插入 DSH profile 的补丁 |
| [`icon.svg`](icon.svg) | 插件图标 |

- 插件没有运行时第三方依赖，也无需构建步骤。
- 端点沿用 DSH Web 服务器默认的登录鉴权，没有匿名访问；浏览器只能提交会话 id，不能提交任意路径。
- Client 不读取其他插件的 DOM，只通过插槽渲染自己的界面，使用 `--dsw-alias-*` 主题令牌。

## 已知限制

- 只支持**本机**工程：会话若通过 SSH 等远程执行主机运行，不提供远程分支信息。
- 只**展示**分支，不提供切换分支、检出或新建工作树。需要这些操作时请使用终端、IDE 或 DSH 的工作树工具。
- 改动计数按 Git 状态条目计：未跟踪目录通常算一条；同一文件同时有暂存和未暂存改动时，会分别出现在“已暂存”和“未暂存”中。
- `git status` 在超大仓库上可能超过 `timeoutMs`；此时徽标显示“分支不可用”，浮层给出原因，可调大超时。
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
