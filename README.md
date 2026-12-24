# 🌿 分支坞 · dsh-branchdock

> **DSH 新建会话页上的 Git 小坞**：开聊之前，先看清分支、切好分支、开好工作树。

**分支坞（Branch Dock）** 是 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的一个轻量 Git 插件：在新建会话页的工作区选择行旁显示当前分支、未提交改动和上游同步状态；点开后可以搜索并**一键切换分支**、只读查看**本地改动与文件 diff**，或直接**新建一条分支和 worktree**，在新检出里开始这次会话。

*English: a compact Git dock for the DSH New Session screen — see the current branch and uncommitted changes, search and switch branches in one click, inspect read-only file diffs, and create a new branch + linked worktree before the first message. No model request is made.*

`DSH ^0.4.0-alpha.1` · `Git ≥ 2.23` · `MIT` · 无运行时依赖

<a id="toc"></a>
## 🧭 目录

- [✨ 亮点](#features)
- [🖼️ 界面速览](#preview)
- [🚀 快速开始](#install)
- [🎮 使用指南](#usage)
  - [🔁 一键切换分支](#switch)
  - [📄 只读查看改动与 diff](#changes)
  - [🌳 新建工作树](#worktree)
- [⚙️ 配置](#config)
- [🧩 结构](#structure)
- [⚠️ 已知限制](#limits)
- [🛠️ 开发](#development)
- [📄 许可](#license)

<a id="features"></a>
## ✨ 亮点

| | 能力 | 说明 |
| --- | --- | --- |
| 👀 | **状态一眼可见** | 分支名、`● N 改动`、`↑领先 / ↓落后` 直接显示在新建会话行右侧；非 Git 目录自动隐藏 |
| 🔁 | **搜索即切换** | 打开就是搜索框 + 分组分支列表，当前分支带对勾；点一下分支就切换，不再有二级表单和原生下拉框 |
| 📄 | **改动能看明白** | 改动文件列表（含重命名原路径）与逐文件 diff；新增/删除行有颜色区分 |
| 🌳 | **开工前就分好工** | 选当前 HEAD、本地分支或远端分支作为基分支；新分支名可留空自动生成；创建后会话直接进入新 worktree |
| 🛡️ | **不粗暴改代码** | 切换分支只用普通 `git switch`，从不带 `--force` / `--discard` / `stash`；冲突时 Git 拒绝，改动原样保留 |
| 🤖 | **不打扰模型** | 所有查询、diff、切换和工作树创建都不进入提示词、不消耗模型请求 |
| 🧊 | **无依赖、即装即用** | Host + Web Client 纯 JS，无需构建，没有第三方运行时依赖 |

<a id="preview"></a>
## 🖼️ 界面速览

新建会话页的行右侧：

```text
此计算机 · my-project       标准模式           ⑂ feature/login  ● 2 改动  ↑1  ⌄
```

点开后的「分支坞」大致长这样：

```text
┌─────────────────────────────────────────┐
│ 当前分支                                 │
│ ⑂ feature/login                         │
│ 仓库 my-project · a1b2c3d               │
│ 上游 origin/feature/login · 领先 1 个提交 │
│ 工作区改动 [未暂存 1] [未跟踪 1] 查看改动… │
│ ─────────────────────────────────────── │
│ 🔍 搜索或切换到其他分支…                │
│  ⑂ feature/login                    ✓   │
│  本地分支                                │
│  ⑂ master                               │
│  ⑂ release/2.1                          │
│  远端分支（创建本地跟踪分支）            │
│  ⑂ origin  /hotfix/2.1                  │
│ 点击分支即可切换；冲突时 Git 会拒绝…     │
│            复制分支名  刷新  新建工作树… │
└─────────────────────────────────────────┘
```

> 🎨 浮层使用 DSH 主题令牌与紧凑的圆角排版，深浅主题都能融入；支持键盘焦点、`Esc` 关闭与触屏放大点击区域。

<a id="install"></a>
## 🚀 快速开始

**环境要求**

- 🧩 DSH `^0.4.0-alpha.1`（当前适配 `0.4.0-alpha.1`）
- 🌿 本机有可用的 `git`（支持 `git switch`，建议 ≥ 2.23）
- 🌳 要用「新建工作树」：profile 需启用 DSH 实验性工作树服务（`@deepseek-ai/dsh-experimental-tool-worktree` 或包含它的 bundle）

### 方式一：源码目录安装（推荐）

```powershell
git clone https://github.com/wandaiqiange/dsh-branchdock.git
```

1. 打开 DSH 的 **插件 → 添加插件**
2. 选择克隆下来的 `dsh-branchdock` 目录
3. 在插件页确认 **分支坞** 已启用
4. 重新打开一个「新建会话」，选择一个 Git 工程的工作区 —— 行右侧就会出现分支徽标 ✨

### 方式二：通过插件索引安装（发现）

DSH 的「发现」页读取用户自行添加的 JSON 索引源，没有内置的中心化商店。本仓库在 [`market/index.json`](market/index.json) 提供了一个只包含本插件的最小索引：

1. 在 DSH 的 **插件 → 实验性插件** 中启用 **自定义插件索引**
2. 打开 **发现 → 添加索引源**，填入：

   ```text
   https://raw.githubusercontent.com/wandaiqiange/dsh-branchdock/main/market/index.json
   ```

3. 搜索 **分支坞**（或 `dsh-branchdock`）并安装

> 💡 索引中的版本固定指向某个 Git 提交，不需要 npm 发布，也不用预先克隆。GitHub 的 topics 与 `package.json` 的 keywords 只方便在 GitHub 上被搜到 —— 要出现在 DSH 的「发现」页，仍需添加索引源。

<a id="usage"></a>
## 🎮 使用指南

### 🏷️ 先读懂徽标

| 徽标上的内容 | 含义 |
| --- | --- |
| `⑂ master` | 当前检出的分支；名字太长会省略，悬停看全名 |
| `● 3 改动` | 未提交改动数：已跟踪且有改动的文件数 + 未跟踪条目数；干净时不显示 |
| `↑2` / `↓1` | 相对上游分支领先 / 落后的提交数（仅非零时显示） |
| `⚠ 分支不可用` | Git 读取失败或工作目录不可用；点开看原因并重试 |

「工作树」/「游离 HEAD」等状态会以小标签显示在详情标题旁。摘要区还会展示仓库名、所在目录提示、最新提交短哈希、上游与同步状态，以及已暂存/未暂存/未跟踪/冲突数量。

<a id="switch"></a>
### 🔁 一键切换分支

打开徽标后，摘要下方就是**自动聚焦的搜索框**和分支列表：

- 🎯 当前分支置顶并带 ✓；本地分支、远端分支分组排列
- ⌨️ 输入关键词即时过滤，清空即恢复全部
- 🖱️ **点击本地分支行立即切换**，不需要二次确认或另开表单
- 🌐 仅存在于远端跟踪引用里的分支也可点选：会创建同名本地跟踪分支并切过去（`git switch --create <名字> --track <远端引用>`），不会自动 `fetch`
- 🚫 不安全的覆盖会被拒绝：不存在的分支、已有同名本地分支的远端引用、被另一个 worktree 检出的分支，以及会覆盖未提交改动的切换，都会在搜索框下方给出原因
- ⏳ 切换过程中列表和搜索框会暂时禁用并显示「正在切换到 …」；成功后徽标和摘要刷新，并显示绿色提示「已切换到分支 …」

> 🛡️ **安全边界**：插件只执行普通的 `git switch`，从不使用 `--force`、`--discard-changes`、`--merge`、`--orphan` 或 `git stash`。未提交改动若与新分支冲突，Git 会拒绝切换，分支和改动保持原状；若无冲突，改动按 Git 默认行为跟随到工作区。

<a id="changes"></a>
### 📄 只读查看改动与 diff

有未提交改动时，摘要里的 **查看改动…** 可以打开：

- 🗂️ **工作区改动**：按状态列出改动文件（含重命名原路径）；未跟踪目录会展开为具体文件
- 🔍 **文件差异**：点任一文件查看相对 `HEAD` 的文本 diff（未跟踪文件与 `/dev/null` 比较）
- 🎨 新增行、删除行、hunk 头、元信息有颜色区分；二进制文件会给出提示
- 📏 最多列出 500 个文件；单文件 diff 最多保留 60,000 个字符，超出提示已截断
- 🔒 全程只读：不暂存、不丢弃、不还原、不编辑

<a id="worktree"></a>
### 🌳 新建工作树

在详情浮层点 **新建工作树…**：

1. **基分支**：默认当前 `HEAD`。点基分支按钮可展开**可搜索的选择器**，筛选本地分支或远端跟踪分支；选择远端分支时会先只拉取该分支；选中后自动收起
2. **新分支名**：输入框自动聚焦；可留空由 DSH 工作树服务生成（默认 `dsh-` 前缀），也可以自己填
3. 点 **创建工作树**：由 DSH 的 `worktrees` 服务基于所选提交创建新分支和链接工作树（默认在仓库的 `.agents/worktrees/<分支名>`），并把当前会话切入这个新检出

创建过程中会显示「正在创建工作树…」；失败时错误直接显示在表单里，可修改后重试。成功后徽标变为新分支，摘要旁出现「链接工作树」标签。

> ⚠️ 原检出的未提交改动**不会**带到新工作树，它们留在原工程。想带过去请先提交。创建失败时可能保留已分配的目录/分支（按 DSH 服务的错误提示手动处理）。

<a id="config"></a>
## ⚙️ 配置

在 profile 的 `cordis.patch.yml` 中可覆盖行配置：

```yaml
- id: dsh-branchdock
  config:
    gitCommand: git   # Git 可执行文件；默认使用 PATH 中的 git
    timeoutMs: 5000   # 单次 Git 读取的超时（毫秒）
    cacheTtlMs: 1500  # 相同会话的短缓存时间（毫秒）
```

### 🟢 关于 Node 与工作树

DSH 的 `worktrees` 服务内部用 `node` 分配目录。某些 Desktop 安装没有把 Node 放进 `PATH` 时，该服务的 `nodeCommand` 默认值 `node` 会找不到。插件在创建工作树时会临时把 DSH 自带运行时里的 Node 目录（`<DSH_HOME>/dsh-runtimes/*/dependencies/node/bin`）加入 `PATH`，调用结束后恢复；找不到时如实显示错误。也可以在 profile 中把 `worktree` 服务的 `nodeCommand` 配置为 Node 可执行文件的绝对路径。

<a id="structure"></a>
## 🧩 结构

```text
Client (新建会话页 slot) ── HTTP GET/POST ──▶ Host 插件 ──▶ git（只读查询 / switch）
                                                   └────────▶ DSH worktrees 服务（新建工作树）
```

| 文件 | 作用 |
| --- | --- |
| [`index.js`](index.js) | Host 插件：注册 `GET /dsh-branchdock/status`、`/branches`、`/changes`、`/diff` 与 `POST /worktree`、`/switch`；只接受 DSH 会话 id，由 Host 从 `workingDirectory` 解析会话真正的目录 |
| [`git.js`](git.js) | Git 查询与解析：`status --porcelain=v2`、分支列表、改动文件列表、逐文件 diff，以及带校验的 `git switch` |
| [`client.js`](client.js) | 注册到 `conversation.hero.options` 插槽的徽标、详情浮层、改动/差异视图、分支列表与工作树表单 |
| [`locale/`](locale/) | 插件页的中英文标题与说明（分支坞 / Branch Dock） |
| [`market/index.json`](market/index.json) | 可选的插件市场索引（`dsh-branchdock` 0.5.0-alpha.1） |
| [`test/`](test/) | 解析、真实仓库集成（切换分支/冲突拒绝/跟踪分支）、HTTP 契约、switch/worktree 处理器与插件接线测试 |
| [`package.json`](package.json) | bundle 与 Web Client 清单、版本与兼容范围 |
| [`cordis.patch.yml`](cordis.patch.yml) | 把 Host 插件行插入 DSH profile 的补丁 |
| [`icon.svg`](icon.svg) | 插件图标 |

**安全与权限**

- 🔐 所有端点沿用 DSH Web 服务器默认的登录鉴权，没有匿名访问
- 🧭 浏览器只提交会话 id、完整的 `refs/heads/*` 或 `refs/remotes/*` 引用和分支名，**不能提交任意路径**
- 🌳 新分支名与目标路径由 DSH worktree 服务校验；切换目标必须存在于当前仓库的分支列表里
- 🎨 Client 不读取其他插件的 DOM，只通过插槽渲染自己的界面，使用 `--dsw-alias-*` 主题令牌

**行为备注**

- 🔄 挂载时读取一次；停留在新建会话页时每 15 秒刷新；窗口重新获得焦点、页面重新可见、打开详情或手动点「刷新」时立即刷新；Host 有 1.5 秒短缓存
- 📂 工作区是仓库子目录时，仍显示整个仓库的当前分支；改动文件路径相对仓库根目录
- 🚫 非 Git 仓库（或裸仓库）中徽标隐藏；远程执行主机的会话显示无法读取的原因
- 🩹 工作目录被移走/删除时，会明确提示「工作目录不存在或已被移除」，重新选择工作区即可恢复，不会误报 Git 丢失
- 🌫️ 刷新失败会保留上次结果但标记「可能已过期」，并提供重试

<a id="limits"></a>
## ⚠️ 已知限制

- 🖥️ 仅支持**本机**工程；SSH 等远程执行主机不提供分支、改动或工作树操作
- 🌳 不提供进入/退出/恢复/清理已有工作树的管理界面（用终端、IDE 或 DSH 的工作树工具）
- 🔁 切换分支不自动 `fetch`，也不支持切到某个提交的游离 HEAD；目标须是本地分支或可创建本地跟踪分支的远端跟踪引用
- 📄 本地改动视图只读：不支持暂存、取消暂存、还原、丢弃或编辑
- 🔗 不包含 PR/MR、代码审查、检查状态或代码托管集成
- 📦 新建工作树只从所选提交创建，不携带原检出的未提交改动
- 🧮 徽标改动计数按 Git 状态条目：未跟踪目录算一条；同一文件既暂存又未暂存会分别出现在两个分类中（改动文件列表则展开未跟踪目录）
- ⏱️ 超大仓库的 `git status` 可能超过 `timeoutMs`，此时显示「分支不可用」，可调大超时
- 🧹 创建工作树失败时可能留下 DSH 服务保留的目录/分支，插件不自动清理
- 🧩 若启用 DSH 官方实验性 Forge 的「新建工作树」选项，其控件会出现在同一行；两者互不依赖

<a id="development"></a>
## 🛠️ 开发

```powershell
node --check index.js
node --check git.js
node --check client.js
node --test test/git.test.mjs test/host.test.mjs test/client.test.mjs
```

需要 Node 与 `git`；集成测试在临时目录创建仓库、分支与 worktree，并在结束时清理。

<a id="license"></a>
## 📄 许可

[MIT](LICENSE) · 由 [wandaiqiange](https://github.com/wandaiqiange) 维护

---

<p align="center"><sub>🌿 分支坞 · 保持轻盈，把 Git 放在顺手的位置。</sub></p>
