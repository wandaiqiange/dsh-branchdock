window.__ModuleLoader__.load({
  id: 'dsh-branch-status',
  factory(require) {
    var module = { exports: {} }
    var exports = module.exports
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useLayoutEffect, useRef } = React

    const NS = 'dsh-branch-status'
    const SLOT_ID = 'dsh-branch-status'
    const ENDPOINT = '/dsh-branch-status/status'
    const BRANCHES_ENDPOINT = '/dsh-branch-status/branches'
    const CHANGES_ENDPOINT = '/dsh-branch-status/changes'
    const DIFF_ENDPOINT = '/dsh-branch-status/diff'
    const WORKTREE_ENDPOINT = '/dsh-branch-status/worktree'
    const SWITCH_ENDPOINT = '/dsh-branch-status/switch'
    const POLL_MS = 15000
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

    const zh = {
      'badge.loading': '读取分支…',
      'badge.branchTitle': '当前分支 {branch}。点击查看详情。',
      'badge.detachedTitle': '游离 HEAD（{commit}）。点击查看详情。',
      'badge.errorTitle': '无法读取当前分支状态。点击查看详情。',
      'badge.dirty': '{count} 处未提交改动',
      'badge.dirtyShort': '改动',
      'badge.ahead': '领先上游 {count} 个提交',
      'badge.behind': '落后上游 {count} 个提交',
      'badge.staleHint': '刷新失败，显示的可能不是最新状态。',
      'badge.detached': '游离 HEAD',
      'badge.unknownHead': 'HEAD',
      'badge.error': '分支不可用',
      'popover.title': '当前分支',
      'popover.close': '关闭',
      'popover.repo': '仓库',
      'popover.commit': '最新提交',
      'popover.upstream': '上游分支',
      'popover.changes': '工作区改动',
      'popover.clean': '干净，无未提交改动',
      'popover.noCommit': '尚无提交',
      'popover.noUpstream': '未设置上游分支',
      'popover.synced': '与上游同步',
      'popover.aheadOnly': '领先 {count} 个提交',
      'popover.behindOnly': '落后 {count} 个提交',
      'popover.diverged': '领先 {ahead} 个，落后 {behind} 个提交',
      'popover.trackNote': '领先/落后按本地远端跟踪引用计算。',
      'popover.staged': '已暂存 {count}',
      'popover.unstaged': '未暂存 {count}',
      'popover.untracked': '未跟踪 {count}',
      'popover.conflicted': '冲突 {count}',
      'popover.worktree': '链接工作树',
      'popover.worktreeTitle': '此目录是链接到主仓库的 Git 工作树。',
      'popover.detachedBadge': '游离 HEAD',
      'popover.detachedNote': 'HEAD 未指向任何分支。',
      'popover.note': '详情只读 · 切换分支与新建工作树会修改本地工程',
      'popover.refresh': '刷新',
      'popover.refreshing': '刷新中…',
      'popover.copy': '复制分支名',
      'popover.copied': '已复制',
      'popover.copyFailed': '复制失败',
      'popover.retry': '重试',
      'popover.loading': '正在读取分支状态…',
      'popover.errorHeading': '无法读取当前分支',
      'popover.staleTitle': '显示的状态可能已过期',
      'popover.staleDetail': '刷新失败：{message}',
      'error.hint.git': '请确认 Git 可用，或在工程目录中重试。',
      'error.unsupported': '当前会话运行在远程主机上，本插件暂只支持本机工程。',
      'error.timeout': 'Git 读取超时，工程可能较大或磁盘正忙。',
      'error.unavailable': '未找到可用的 Git。',
      'error.generic': '读取当前分支状态失败。',
      'error.network': '无法连接 DSH 服务。',
      'error.session': '会话尚未就绪，请稍后重试。',
      'error.auth': '登录状态已失效，请重新连接。',
      'error.directoryMissing': '当前会话的工作目录不存在或已被移除。请重新选择工作区，或新建一个会话。',
      'details.viewChanges': '查看改动…',
      'details.newWorktree': '新建工作树…',
      'notice.worktreeCreated': '已创建并进入工作树 {branch}',
      'changes.title': '工作区改动',
      'changes.loading': '正在读取改动…',
      'changes.empty': '没有改动',
      'changes.back': '返回',
      'changes.retry': '重试',
      'changes.note': '只读 · 不会暂存、丢弃或还原文件',
      'changes.truncated': '改动太多，仅列出前 {count} 个文件。',
      'changes.fileCount': '{count} 个改动文件',
      'diff.title': '文件差异',
      'diff.loading': '正在读取差异…',
      'diff.empty': '没有可显示的文本差异（可能是二进制文件或仅权限变化）。',
      'diff.truncated': '差异较大，仅显示前一部分内容。',
      'diff.binary': '二进制文件，Git 不显示具体内容。',
      'diff.readOnlyNote': '只读预览',
      'diff.errorTitle': '无法读取这个文件的差异',
      'worktree.title': '新建工作树',
      'worktree.baseLabel': '基分支',
      'worktree.baseHead': '当前 HEAD（{label}）',
      'worktree.localGroup': '本地分支',
      'worktree.remoteGroup': '远端分支（会先拉取）',
      'worktree.nameLabel': '新分支名',
      'worktree.namePlaceholder': '留空自动生成（dsh-…）',
      'worktree.hint': '默认会在仓库的 .agents/worktrees/ 下创建独立检出；原检出的未提交改动不会带过去。选择远端分支时会先拉取它。',
      'worktree.create': '创建工作树',
      'worktree.creating': '正在创建工作树…',
      'worktree.creatingHint': '这可能需要一点时间，请保持页面打开。',
      'worktree.cancel': '取消',
      'worktree.loadingBranches': '正在读取分支…',
      'worktree.branchesError': '无法读取分支列表',
      'worktree.retry': '重试',
      'worktree.noCommit': '当前仓库尚无提交，无法新建工作树。',
      'worktree.error.invalid': '分支名无效，请使用合法的 Git 分支名。',
      'worktree.error.exists': '该分支或工作树目录已存在，请换一个分支名。',
      'worktree.error.locked': '目标工作树被锁定，无法创建工作树。',
      'worktree.error.unavailable': '当前 DSH 没有可用的工作树服务。请启用 dsh-experimental-tool-worktree。',
      'worktree.error.timeout': '创建工作树超时。',
      'worktree.error.agent': '会话尚未就绪，请稍后再试。',
      'worktree.error.command': 'Git 操作失败：{message}',
      'worktree.error.generic': '创建工作树失败。',
      'details.switchBranch': '切换分支…',
      'notice.branchSwitched': '已切换到分支 {branch}',
      'switch.title': '切换分支',
      'switch.targetLabel': '目标分支',
      'switch.placeholder': '选择要切换到的分支…',
      'switch.remoteGroup': '远端分支（创建本地跟踪分支）',
      'switch.hint': '切换会更新当前工程的检出分支。未提交的改动不会自动丢弃；如果与新分支冲突，Git 会拒绝切换。选择远端分支会创建一个同名的本地跟踪分支。',
      'switch.submit': '切换分支',
      'switch.switching': '正在切换分支…',
      'switch.workingHint': '正在检出文件，请保持页面打开。',
      'switch.none': '没有其他可切换的分支。',
      'switch.loading': '正在读取分支…',
      'switch.error.invalid': '请选择要切换到的分支。',
      'switch.error.notFound': '所选分支已不存在，请重新打开列表后再试。',
      'switch.error.localExists': '已存在同名本地分支，请在“本地分支”里选择它。',
      'switch.error.failed': '切换分支失败：{message}',
      'switch.error.generic': '切换分支失败。',
      'switch.error.notGit': '当前工作区不是 Git 仓库，无法切换分支。',
      'branches.search': '搜索或切换到其他分支…',
      'branches.noMatch': '没有匹配的分支',
      'branches.switchingTo': '正在切换到 {branch}…',
      'branches.tip': '点击分支即可切换；冲突时 Git 会拒绝，不会丢弃未提交改动。',
      'worktree.searchBase': '搜索基分支…',
    }

    const en = {
      'badge.loading': 'Reading branch…',
      'badge.branchTitle': 'Current branch: {branch}. Click for details.',
      'badge.detachedTitle': 'Detached HEAD ({commit}). Click for details.',
      'badge.errorTitle': 'Cannot read the current branch. Click for details.',
      'badge.dirty': '{count} uncommitted changes',
      'badge.dirtyShort': 'changes',
      'badge.ahead': '{count} commits ahead of upstream',
      'badge.behind': '{count} commits behind upstream',
      'badge.staleHint': 'Refresh failed; this may not be the latest state.',
      'badge.detached': 'Detached HEAD',
      'badge.unknownHead': 'HEAD',
      'badge.error': 'Branch unavailable',
      'popover.title': 'Current branch',
      'popover.close': 'Close',
      'popover.repo': 'Repository',
      'popover.commit': 'Latest commit',
      'popover.upstream': 'Upstream',
      'popover.changes': 'Working tree',
      'popover.clean': 'Clean, no uncommitted changes',
      'popover.noCommit': 'No commits yet',
      'popover.noUpstream': 'No upstream branch',
      'popover.synced': 'Up to date with upstream',
      'popover.aheadOnly': '{count} commits ahead',
      'popover.behindOnly': '{count} commits behind',
      'popover.diverged': '{ahead} ahead, {behind} behind',
      'popover.trackNote': 'Ahead/behind uses local remote-tracking refs.',
      'popover.staged': '{count} staged',
      'popover.unstaged': '{count} unstaged',
      'popover.untracked': '{count} untracked',
      'popover.conflicted': '{count} conflicted',
      'popover.worktree': 'Linked worktree',
      'popover.worktreeTitle': 'This directory is a Git worktree linked to a main repository.',
      'popover.detachedBadge': 'Detached HEAD',
      'popover.detachedNote': 'HEAD does not point to a branch.',
      'popover.note': 'Details are read-only · switching and worktree creation change the local project',
      'popover.refresh': 'Refresh',
      'popover.refreshing': 'Refreshing…',
      'popover.copy': 'Copy branch',
      'popover.copied': 'Copied',
      'popover.copyFailed': 'Copy failed',
      'popover.retry': 'Retry',
      'popover.loading': 'Reading branch status…',
      'popover.errorHeading': 'Cannot read the current branch',
      'popover.staleTitle': 'This status may be out of date',
      'popover.staleDetail': 'Refresh failed: {message}',
      'error.hint.git': 'Make sure Git is available and try again.',
      'error.unsupported': 'This session runs on a remote host; only local projects are supported.',
      'error.timeout': 'Git timed out. The repository may be large or the disk busy.',
      'error.unavailable': 'No Git executable was found.',
      'error.generic': 'Could not read the current branch.',
      'error.network': 'Cannot reach the DSH service.',
      'error.session': 'The session is not ready yet. Please retry shortly.',
      'error.auth': 'Your sign-in has expired. Reconnect and try again.',
      'error.directoryMissing': "This session's working directory is missing or was removed. Choose a workspace again or start a new session.",
      'details.viewChanges': 'View changes…',
      'details.newWorktree': 'New worktree…',
      'notice.worktreeCreated': 'Created and entered worktree {branch}',
      'changes.title': 'Working tree changes',
      'changes.loading': 'Reading changes…',
      'changes.empty': 'No changes',
      'changes.back': 'Back',
      'changes.retry': 'Retry',
      'changes.note': 'Read-only · nothing is staged, discarded, or restored',
      'changes.truncated': 'Too many changes; only the first {count} files are listed.',
      'changes.fileCount': '{count} changed files',
      'diff.title': 'File diff',
      'diff.loading': 'Reading diff…',
      'diff.empty': 'No textual diff to show (it may be binary or a mode-only change).',
      'diff.truncated': 'Large diff; only part of it is shown.',
      'diff.binary': 'Binary file; Git does not show its contents.',
      'diff.readOnlyNote': 'Read-only preview',
      'diff.errorTitle': 'Cannot read the diff for this file',
      'worktree.title': 'New worktree',
      'worktree.baseLabel': 'Base branch',
      'worktree.baseHead': 'Current HEAD ({label})',
      'worktree.localGroup': 'Local branches',
      'worktree.remoteGroup': 'Remote branches (fetched first)',
      'worktree.nameLabel': 'New branch name',
      'worktree.namePlaceholder': 'Leave empty to generate one (dsh-…)',
      'worktree.hint': "Defaults to a separate checkout under the repo's .agents/worktrees/; uncommitted changes stay in the original checkout. A remote base is fetched first.",
      'worktree.create': 'Create worktree',
      'worktree.creating': 'Creating worktree…',
      'worktree.creatingHint': 'This may take a moment. Keep this page open.',
      'worktree.cancel': 'Cancel',
      'worktree.loadingBranches': 'Reading branches…',
      'worktree.branchesError': 'Cannot read the branch list',
      'worktree.retry': 'Retry',
      'worktree.noCommit': 'This repository has no commits yet, so a worktree cannot be created.',
      'worktree.error.invalid': 'Invalid branch name. Use a valid Git branch name.',
      'worktree.error.exists': 'That branch or worktree directory already exists. Choose another branch name.',
      'worktree.error.locked': 'The target worktree is locked and cannot be created.',
      'worktree.error.unavailable': 'No DSH worktree service is available. Enable dsh-experimental-tool-worktree.',
      'worktree.error.timeout': 'Creating the worktree timed out.',
      'worktree.error.agent': 'The session is not ready yet. Please retry shortly.',
      'worktree.error.command': 'Git failed: {message}',
      'worktree.error.generic': 'Could not create the worktree.',
      'details.switchBranch': 'Switch branch…',
      'notice.branchSwitched': 'Switched to branch {branch}',
      'switch.title': 'Switch branch',
      'switch.targetLabel': 'Target branch',
      'switch.placeholder': 'Choose a branch to switch to…',
      'switch.remoteGroup': 'Remote branches (local tracking branch created)',
      'switch.hint': 'Switching updates the checkout of the current project. Uncommitted changes are never discarded; if they conflict, Git refuses the switch. Choosing a remote branch creates a local tracking branch with the same name.',
      'switch.submit': 'Switch branch',
      'switch.switching': 'Switching branch…',
      'switch.workingHint': 'Checking out files; keep this page open.',
      'switch.none': 'There are no other branches to switch to.',
      'switch.loading': 'Reading branches…',
      'switch.error.invalid': 'Choose a branch to switch to.',
      'switch.error.notFound': 'The selected branch no longer exists. Reopen the list and try again.',
      'switch.error.localExists': 'A local branch with that name already exists; select it under Local branches.',
      'switch.error.failed': 'Could not switch branches: {message}',
      'switch.error.generic': 'Could not switch branches.',
      'switch.error.notGit': 'This workspace is not a Git repository, so branches cannot be switched.',
      'branches.search': 'Search or switch to another branch…',
      'branches.noMatch': 'No branches match your search',
      'branches.switchingTo': 'Switching to {branch}…',
      'branches.tip': 'Click a branch to switch. If local changes conflict, Git refuses and nothing is discarded.',
      'worktree.searchBase': 'Search base branches…',
    }

    const CSS = `
.dbs-root { display: inline-flex; align-items: center; min-width: 0; flex: none; }
.dbs-trigger {
  display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: min(260px, 44vw);
  height: 28px; padding: 0 8px; border: 0; border-radius: 8px; background: transparent;
  color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 13px; font-weight: 500;
  line-height: 20px; white-space: nowrap; cursor: pointer; box-sizing: border-box;
}
.dbs-trigger:hover, .dbs-trigger[aria-expanded="true"] {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dbs-trigger:focus-visible, .dbs-close:focus-visible, .dbs-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
}
.dbs-trigger[data-dbs-state="error"] { color: var(--dsw-alias-state-warn-primary); }
.dbs-name {
  min-width: 0; overflow: hidden; text-overflow: ellipsis;
  font-family: ${MONO}; font-size: 12.5px; font-weight: 500;
}
.dbs-dirty {
  flex: none; display: inline-flex; align-items: center; gap: 3px;
  color: var(--dsw-alias-state-warn-primary); font-size: 11px; line-height: 16px;
  font-variant-numeric: tabular-nums; font-family: ${MONO};
}
.dbs-dirty-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.dbs-dirty-unit { color: var(--dsw-alias-label-secondary); font-family: inherit; }
.dbs-stale { flex: none; display: inline-flex; align-items: center; color: var(--dsw-alias-state-warn-primary); }
.dbs-sync { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; font-family: ${MONO}; }
.dbs-chevron {
  flex: none; display: inline-flex; align-items: center; color: var(--dsw-alias-label-tertiary);
  transition: transform 120ms ease;
}
.dbs-trigger[aria-expanded="true"] .dbs-chevron { transform: rotate(180deg); }
.dbs-loading {
  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 8px;
  color: var(--dsw-alias-label-tertiary); font-size: 12.5px; white-space: nowrap;
  animation: dbs-appear 180ms ease both; animation-delay: 220ms;
}
.dbs-spinner {
  flex: none; width: 12px; height: 12px; border-radius: 50%; box-sizing: border-box;
  border: 1.5px solid color-mix(in srgb, var(--dsw-alias-label-tertiary) 30%, transparent);
  border-top-color: var(--dsw-alias-label-secondary);
  animation: dbs-spin 800ms linear infinite;
}
@keyframes dbs-spin { to { transform: rotate(360deg); } }
@keyframes dbs-appear { from { opacity: 0; } to { opacity: 1; } }
.dbs-popover {
  position: fixed; z-index: 2147483000; box-sizing: border-box;
  width: min(360px, calc(100vw - 16px)); max-height: min(480px, calc(100vh - 16px)); overflow: auto;
  padding: 14px 14px 10px; border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-overlay));
  -webkit-backdrop-filter: blur(22px) saturate(1.3);
  backdrop-filter: blur(22px) saturate(1.3);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
  font-size: 13px; line-height: 20px; text-align: left; white-space: normal;
  animation: dbs-pop-in 120ms ease-out;
}
.dbs-popover:focus { outline: none; }
@keyframes dbs-pop-in { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: none; } }
.dbs-head { display: flex; align-items: flex-start; gap: 8px; }
.dbs-head-main { min-width: 0; flex: 1; }
.dbs-caption { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 16px; }
.dbs-branch { margin-top: 3px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.dbs-branch-text {
  min-width: 0; overflow-wrap: anywhere;
  font-family: ${MONO}; font-size: 14px; font-weight: 600; line-height: 20px;
}
.dbs-badge {
  display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-brand-primary); font-size: 11px; font-weight: 500; line-height: 18px; white-space: nowrap;
}
.dbs-badge-warn {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}
.dbs-close {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-tertiary); cursor: pointer; font: inherit; font-size: 16px; line-height: 1;
}
.dbs-close:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dbs-rows { margin: 10px 0 0; display: flex; flex-direction: column; }
.dbs-row {
  display: flex; gap: 12px; padding: 7px 0;
  border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 70%, transparent);
}
.dbs-label { flex: none; width: 72px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 20px; }
.dbs-value { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.dbs-value-main { overflow-wrap: anywhere; }
.dbs-mono { font-family: ${MONO}; font-size: 12px; line-height: 18px; }
.dbs-sub { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 17px; overflow-wrap: anywhere; }
.dbs-path { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }
.dbs-muted { color: var(--dsw-alias-label-tertiary); }
.dbs-chips { display: flex; flex-wrap: wrap; gap: 4px 6px; }
.dbs-chip {
  display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 5px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 20px; white-space: nowrap;
}
.dbs-chip-warn {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}
.dbs-clean { color: var(--dsw-alias-label-secondary); }
.dbs-msg { padding: 12px 0 4px; display: flex; flex-direction: column; gap: 4px; color: var(--dsw-alias-label-secondary); }
.dbs-banner {
  display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 8px 10px;
  border-radius: 8px; color: var(--dsw-alias-state-warn-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent);
  font-size: 12px; line-height: 17px;
}
.dbs-banner svg { margin-top: 1px; }
.dbs-banner-main { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dbs-banner-title { font-weight: 600; }
.dbs-banner-detail { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dbs-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 8px; padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 70%, transparent);
}
.dbs-note { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 16px; }
.dbs-actions { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.dbs-btn {
  height: 26px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 12px; line-height: 26px;
  cursor: pointer; white-space: nowrap;
}
.dbs-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dbs-btn:disabled { opacity: 0.5; cursor: default; }
.dbs-btn-accent { color: var(--dsw-alias-brand-primary); font-weight: 500; }
.dbs-btn-accent:hover:not(:disabled) { color: var(--dsw-alias-brand-primary); }
.dbs-linkbtn {
  align-self: flex-start; margin: 1px 0 0; padding: 0; border: 0; background: transparent;
  color: var(--dsw-alias-brand-primary); font-family: inherit; font-size: 12px; font-weight: 500;
  line-height: 18px; cursor: pointer; white-space: nowrap;
}
.dbs-linkbtn:hover { text-decoration: underline; }
.dbs-widebtn {
  display: flex; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box;
  width: 100%; margin-top: 10px; padding: 7px 10px; border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent);
  color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; font-weight: 500;
  line-height: 20px; cursor: pointer; white-space: nowrap;
}
.dbs-widebtn:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  border-color: var(--dsw-alias-border-l2);
}
.dbs-widebtn:disabled { opacity: 0.55; cursor: default; }
.dbs-wide-actions { display: flex; gap: 6px; margin-top: 10px; }
.dbs-wide-actions .dbs-widebtn {
  flex: 1 1 0; width: auto; min-width: 0; margin-top: 0; padding-left: 6px; padding-right: 6px;
}
.dbs-search {
  display: flex; align-items: center; gap: 8px; box-sizing: border-box; height: 34px; padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent);
  color: var(--dsw-alias-label-tertiary);
}
.dbs-search:focus-within { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l1)); }
.dbs-search input {
  flex: 1; min-width: 0; border: 0; padding: 0; outline: none; background: transparent;
  color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; line-height: 20px;
}
.dbs-search input::placeholder { color: var(--dsw-alias-label-tertiary); }
.dbs-search input:disabled { opacity: 0.55; }
.dbs-search-wrap { margin-top: 12px; }
.dbs-branch-scroll { max-height: 190px; overflow: auto; margin-top: 8px; display: flex; flex-direction: column; gap: 1px; padding-right: 2px; }
.dbs-branch-scroll-picker { max-height: 130px; margin-top: 4px; }
.dbs-branch-group { padding: 8px 8px 3px; font-size: 11px; line-height: 15px; color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.dbs-branch-row {
  display: flex; align-items: center; gap: 8px; box-sizing: border-box; width: 100%; min-height: 30px;
  padding: 5px 8px; border: 0; border-radius: 7px; background: transparent;
  color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 12.5px; line-height: 18px;
  text-align: left; cursor: pointer;
}
.dbs-branch-row:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dbs-branch-row:disabled { cursor: default; opacity: 0.6; }
.dbs-branch-row-current { color: var(--dsw-alias-label-primary); cursor: default; }
.dbs-branch-row-current:hover { background: transparent; color: var(--dsw-alias-label-primary); }
.dbs-branch-row svg { color: var(--dsw-alias-label-tertiary); }
.dbs-branch-row-current svg { color: var(--dsw-alias-brand-primary); }
.dbs-branch-name {
  min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-family: ${MONO}; font-size: 12px;
}
.dbs-branch-prefix { flex: none; color: var(--dsw-alias-label-tertiary); font-family: ${MONO}; font-size: 12px; }
.dbs-branch-check { flex: none; display: inline-flex; color: var(--dsw-alias-brand-primary); margin-left: auto; }
.dbs-branch-note { padding: 10px 8px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 17px; }
.dbs-meta { margin-top: 10px; display: flex; flex-direction: column; gap: 5px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 17px; }
.dbs-meta-line { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.dbs-meta-key { flex: none; color: var(--dsw-alias-label-tertiary); }
.dbs-meta-value { min-width: 0; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dbs-meta-path {
  display: block; color: var(--dsw-alias-label-tertiary); font-family: ${MONO}; font-size: 11px; line-height: 15px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dbs-meta-ref { min-width: 0; color: var(--dsw-alias-label-secondary); font-family: ${MONO}; font-size: 11.5px; line-height: 17px; overflow-wrap: anywhere; }
.dbs-meta-dim { color: var(--dsw-alias-label-tertiary); }
.dbs-meta-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; min-width: 0; }
.dbs-divider { height: 1px; margin: 11px 0 0; border: 0; background: color-mix(in srgb, var(--dsw-alias-border-l1) 70%, transparent); }
.dbs-picker-btn {
  display: flex; align-items: center; gap: 7px; box-sizing: border-box; width: 100%; height: 34px;
  padding: 0 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent);
  color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; line-height: 20px;
  cursor: pointer; text-align: left;
}
.dbs-picker-btn:hover:not(:disabled) {
  border-color: var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
}
.dbs-picker-btn:disabled { opacity: 0.55; cursor: default; }
.dbs-picker-btn > svg { flex: none; color: var(--dsw-alias-label-tertiary); }
.dbs-picker-btn .dbs-chevron { margin-left: auto; color: var(--dsw-alias-label-tertiary); }
.dbs-picker-btn[aria-expanded="true"] .dbs-chevron { transform: rotate(180deg); }
.dbs-picker-value {
  min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-family: ${MONO}; font-size: 12px;
}
.dbs-picker-panel {
  margin-top: 5px; padding: 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent);
}
.dbs-branch-row:focus-visible, .dbs-picker-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px;
}
.dbs-notice {
  display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 8px 10px;
  border-radius: 8px; color: var(--dsw-alias-state-success-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 13%, transparent);
  font-size: 12px; line-height: 17px; overflow-wrap: anywhere;
}
.dbs-subhead { display: flex; align-items: center; gap: 4px; min-width: 0; flex: 1; }
.dbs-back {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; padding: 0; border: 0; border-radius: 6px; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer; font-family: inherit; font-size: 16px; line-height: 1;
}
.dbs-back:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dbs-back:disabled { opacity: 0.45; cursor: default; }
.dbs-subtitle {
  min-width: 0; font-size: 13px; font-weight: 600; line-height: 20px;
  color: var(--dsw-alias-label-primary); overflow-wrap: anywhere;
}
.dbs-subbody { margin-top: 10px; }
.dbs-state {
  display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
  padding: 12px 0 2px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 18px;
}
.dbs-state-row { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.dbs-error-text { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
.dbs-filelist { display: flex; flex-direction: column; margin-top: 2px; }
.dbs-file {
  display: flex; align-items: baseline; gap: 8px; width: 100%; box-sizing: border-box;
  padding: 7px 2px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 55%, transparent);
  background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer;
}
.dbs-file:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.dbs-file-status {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; border-radius: 5px; font-family: ${MONO}; font-size: 11px; font-weight: 600;
  line-height: 18px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.dbs-file-status.dbs-tone-mod { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent); }
.dbs-file-status.dbs-tone-add { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 13%, transparent); }
.dbs-file-status.dbs-tone-del { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 13%, transparent); }
.dbs-file-status.dbs-tone-ren { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent); }
.dbs-file-status.dbs-tone-conflict { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); }
.dbs-file-path {
  min-width: 0; flex: 1; font-family: ${MONO}; font-size: 11.5px; line-height: 17px;
  color: var(--dsw-alias-label-primary); overflow-wrap: anywhere;
}
.dbs-file-orig { display: block; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 15px; }
.dbs-file-chevron { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 17px; }
.dbs-form { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.dbs-field { display: flex; flex-direction: column; gap: 4px; }
.dbs-field-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; line-height: 17px; }
.dbs-select, .dbs-input {
  box-sizing: border-box; width: 100%; height: 32px; padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12.5px; line-height: 30px;
}
.dbs-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.dbs-select:disabled, .dbs-input:disabled { opacity: 0.55; cursor: default; }
.dbs-select option, .dbs-select optgroup {
  background-color: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
}
.dbs-form-hint { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 17px; overflow-wrap: anywhere; }
.dbs-form-error {
  padding: 7px 9px; border-radius: 7px; font-size: 12px; line-height: 17px; overflow-wrap: anywhere;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.dbs-form-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 2px; }
.dbs-primary {
  height: 30px; padding: 0 12px; border-radius: 7px; cursor: pointer; white-space: nowrap;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent);
  color: var(--dsw-alias-brand-primary); font-family: inherit; font-size: 12.5px; font-weight: 600; line-height: 28px;
}
.dbs-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.dbs-primary:disabled { opacity: 0.55; cursor: default; }
.dbs-trigger:focus-visible, .dbs-close:focus-visible, .dbs-btn:focus-visible, .dbs-linkbtn:focus-visible,
.dbs-widebtn:focus-visible, .dbs-back:focus-visible, .dbs-file:focus-visible, .dbs-primary:focus-visible,
.dbs-select:focus-visible, .dbs-input:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
}
.dbs-diff {
  box-sizing: border-box; width: 100%; margin: 10px 0 0; padding: 8px 10px;
  max-height: 280px; overflow: auto; border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 70%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  color: var(--dsw-alias-label-secondary); font-family: ${MONO}; font-size: 11px; line-height: 16.5px;
  white-space: pre; tab-size: 4;
}
.dbs-diff-add { color: var(--dsw-alias-state-success-primary); }
.dbs-diff-del { color: var(--dsw-alias-state-error-primary); }
.dbs-diff-hunk { color: var(--dsw-alias-brand-primary); }
.dbs-diff-meta { color: var(--dsw-alias-label-tertiary); }
@media (prefers-reduced-motion: reduce) {
  .dbs-spinner, .dbs-popover, .dbs-loading { animation: none; }
  .dbs-chevron { transition: none; }
}
@media (pointer: coarse) {
  .dbs-trigger { height: 36px; padding: 0 10px; }
  .dbs-close { width: 36px; height: 36px; }
  .dbs-btn { height: 36px; padding: 0 12px; line-height: 36px; }
  .dbs-actions { gap: 8px; }
  .dbs-back { width: 36px; height: 36px; }
  .dbs-widebtn { min-height: 40px; }
  .dbs-select, .dbs-input { height: 38px; line-height: 36px; }
  .dbs-primary { height: 38px; line-height: 36px; padding: 0 14px; }
  .dbs-file { padding: 10px 2px; }
}
`

    /**
     * Read a localized string with a built-in fallback and {name} interpolation.
     * @param {((key: string, vars?: object) => string) | undefined} t Locale function.
     * @param {string} key Translation key.
     * @param {string} fallback English fallback.
     * @param {Record<string, unknown>} [vars] Interpolation values.
     * @returns {string} Text to render.
     */
    function textOf(t, key, fallback, vars) {
      let value
      try {
        value = typeof t === 'function' ? t(key, vars) : undefined
      } catch {
        value = undefined
      }
      if (typeof value !== 'string' || value === '' || value === key) value = fallback
      if (vars !== undefined) {
        value = value.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
      }
      return value
    }

    /**
     * Let a long ref wrap after its slashes instead of in the middle of a segment.
     * The rendered characters stay exactly the original string.
     * @param {unknown} value Ref or branch name.
     * @returns {React.ReactNode} Text with word-break opportunities after each slash.
     */
    function breakable(value) {
      const parts = String(value ?? '').split(/(\/)/)
      return parts.map((part, index) => (
        part === '/' ? h(React.Fragment, { key: `break-${index}` }, '/', h('wbr')) : part
      ))
    }

    /**
     * Ask the Host for one Session's checkout state.
     * @param {string} sessionId Session id.
     * @param {boolean} fresh Bypass the Host's short cache.
     * @param {AbortSignal} signal Cancels the request.
     * @returns {Promise<object>} The Host's status payload.
     */
    async function fetchStatus(sessionId, fresh, signal) {
      const params = new URLSearchParams()
      params.set('sessionId', sessionId)
      if (fresh) params.set('fresh', '1')
      const response = await fetch(`${ENDPOINT}?${params.toString()}`, {
        method: 'GET',
        headers: { accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        signal,
      })
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok || payload === null || typeof payload !== 'object' || payload.ok !== true) {
        const message = payload !== null && typeof payload === 'object' && payload.error !== undefined && typeof payload.error.message === 'string'
          ? payload.error.message
          : `HTTP ${response.status}`
        const error = new Error(message)
        error.status = response.status
        error.code = payload !== null && typeof payload === 'object' && payload.error !== undefined ? payload.error.code : undefined
        throw error
      }
      return payload.data
    }

    /**
     * Call one of the plugin's JSON endpoints and unwrap the `{ ok, data }` envelope.
     * @param {string} url Same-origin endpoint URL.
     * @param {{ method?: string, body?: string, headers?: Record<string, string>, signal?: AbortSignal }} [init] Request options.
     * @returns {Promise<any>} The response data.
     */
    async function fetchJsonData(url, init = {}) {
      const headers = { accept: 'application/json', ...(init.headers ?? {}) }
      if (init.body !== undefined) headers['content-type'] = 'application/json'
      const response = await fetch(url, {
        method: init.method ?? 'GET',
        headers,
        cache: 'no-store',
        credentials: 'same-origin',
        signal: init.signal,
        ...(init.body === undefined ? {} : { body: init.body }),
      })
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok || payload === null || typeof payload !== 'object' || payload.ok !== true) {
        const message = payload !== null && typeof payload === 'object' && payload.error !== undefined && typeof payload.error.message === 'string'
          ? payload.error.message
          : `HTTP ${response.status}`
        const error = new Error(message)
        error.status = response.status
        error.code = payload !== null && typeof payload === 'object' && payload.error !== undefined ? payload.error.code : undefined
        throw error
      }
      return payload.data
    }

    /** @param {string} endpoint Query endpoint. @param {string} sessionId Session id. @returns {string} URL. */
    function sessionQuery(endpoint, sessionId) {
      const params = new URLSearchParams()
      params.set('sessionId', sessionId)
      return `${endpoint}?${params.toString()}`
    }

    /** @param {string} sessionId Session id. @param {AbortSignal} signal Cancellation. @returns {Promise<object>} Branch payload. */
    function fetchBranches(sessionId, signal) {
      return fetchJsonData(sessionQuery(BRANCHES_ENDPOINT, sessionId), { signal })
    }

    /** @param {string} sessionId Session id. @param {AbortSignal} signal Cancellation. @returns {Promise<object>} Changes payload. */
    function fetchChanges(sessionId, signal) {
      return fetchJsonData(sessionQuery(CHANGES_ENDPOINT, sessionId), { signal })
    }

    /** @param {string} sessionId Session id. @param {string} path Changed file path. @param {AbortSignal} signal Cancellation. @returns {Promise<object>} Diff payload. */
    function fetchDiff(sessionId, path, signal) {
      const params = new URLSearchParams()
      params.set('sessionId', sessionId)
      params.set('path', path)
      return fetchJsonData(`${DIFF_ENDPOINT}?${params.toString()}`, { signal })
    }

    /** @param {string} sessionId Session id. @param {{ from?: string, name?: string }} request Worktree request. @returns {Promise<object>} Created worktree. */
    function requestWorktree(sessionId, request) {
      return fetchJsonData(WORKTREE_ENDPOINT, { method: 'POST', body: JSON.stringify({ sessionId, ...request }) })
    }

    /** @param {string} sessionId Session id. @param {string} branch Full branch ref. @returns {Promise<object>} Switch outcome. */
    function requestSwitch(sessionId, branch) {
      return fetchJsonData(SWITCH_ENDPOINT, { method: 'POST', body: JSON.stringify({ sessionId, branch }) })
    }

    function Svg({ size, children, ...rest }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { flex: 'none', display: 'block' },
          ...rest,
        },
        children,
      )
    }

    function BranchIcon({ size = 14 }) {
      return h(
        Svg,
        { size },
        h('circle', { key: 'c1', cx: 6, cy: 5, r: 2.2 }),
        h('circle', { key: 'c2', cx: 6, cy: 19, r: 2.2 }),
        h('circle', { key: 'c3', cx: 18, cy: 8, r: 2.2 }),
        h('path', { key: 'p1', d: 'M6 7.2v9.6' }),
        h('path', { key: 'p2', d: 'M18 10.2c0 4.3-4.6 4.3-10.1 5.7' }),
      )
    }

    function ChevronIcon({ size = 12 }) {
      return h(Svg, { size }, h('path', { d: 'M6 9l6 6 6-6' }))
    }

    function WarningIcon({ size = 14 }) {
      return h(
        Svg,
        { size },
        h('path', { key: 'p1', d: 'M12 4.2 21 19.4H3L12 4.2Z' }),
        h('path', { key: 'p2', d: 'M12 10v4.4' }),
        h('path', { key: 'p3', d: 'M12 17.2v.1' }),
      )
    }

    function SearchIcon({ size = 14 }) {
      return h(
        Svg,
        { size },
        h('circle', { key: 'c', cx: 11, cy: 11, r: 6.4 }),
        h('path', { key: 'p', d: 'M16 16l4.4 4.4' }),
      )
    }

    function CheckIcon({ size = 13 }) {
      return h(Svg, { size }, h('path', { d: 'M5 12.5l4.2 4.2L19 7' }))
    }

    /**
     * @param {unknown} error Error thrown by the status request.
     * @param {(key: string, fallback: string, vars?: object) => string} tr Translator.
     * @returns {string} Localized message.
     */
    function requestErrorText(error, tr) {
      const code = error !== null && typeof error === 'object' ? error.code : undefined
      const status = error !== null && typeof error === 'object' ? error.status : undefined
      if (code === 'session-not-found') return tr('error.session', 'The session is not ready yet. Please retry shortly.')
      if (code === 'directory-missing' || code === 'no-directory') return tr('error.directoryMissing', "This session's working directory is missing or was removed. Choose a workspace again or start a new session.")
      if (status === 401 || status === 403) return tr('error.auth', 'Your sign-in has expired. Reconnect and try again.')
      if (error instanceof TypeError) return tr('error.network', 'Cannot reach the DSH service.')
      if (error instanceof Error && error.message !== '') return error.message
      return tr('error.generic', 'Could not read the current branch.')
    }

    /**
     * @param {{ code?: string, message?: string }} info Inspection error.
     * @param {(key: string, fallback: string, vars?: object) => string} tr Translator.
     * @returns {string} Localized message.
     */
    function inspectErrorText(info, tr) {
      if (info.code === 'directory-missing' || info.code === 'no-directory') return tr('error.directoryMissing', "This session's working directory is missing or was removed. Choose a workspace again or start a new session.")
      if (info.code === 'timeout') return tr('error.timeout', 'Git timed out. The repository may be large or the disk busy.')
      if (info.code === 'git-unavailable') return tr('error.unavailable', 'No Git executable was found.')
      if (info.code === 'output-too-large') return tr('error.generic', 'Could not read the current branch.')
      if (typeof info.message === 'string' && info.message !== '') return info.message
      return tr('error.generic', 'Could not read the current branch.')
    }

    /**
     * @param {string} status Single-letter status from a changes payload.
     * @returns {'mod' | 'add' | 'del' | 'ren' | 'conflict' | 'other'} Styling group.
     */
    function fileTone(status) {
      if (status === 'M' || status === 'T') return 'mod'
      if (status === 'A' || status === '?' || status === 'C') return 'add'
      if (status === 'D') return 'del'
      if (status === 'R') return 'ren'
      if (status === 'U') return 'conflict'
      return 'other'
    }

    /**
     * @param {unknown} error Worktree HTTP failure.
     * @param {(key: string, fallback: string, vars?: object) => string} tr Translator.
     * @returns {string} Localized explanation.
     */
    function worktreeErrorText(error, tr) {
      const code = error !== null && typeof error === 'object' ? error.code : undefined
      const message = error instanceof Error
        ? error.message
        : error !== null && typeof error === 'object' && typeof error.message === 'string'
          ? error.message
          : ''
      if (code === 'WORKTREE_INVALID_ARGUMENT' || code === 'invalid-name' || code === 'invalid-base') {
        return tr('worktree.error.invalid', 'Invalid branch name. Use a valid Git branch name.')
      }
      if (code === 'WORKTREE_ALREADY_EXISTS') return tr('worktree.error.exists', 'That branch or worktree directory already exists. Choose another branch name.')
      if (code === 'WORKTREE_LOCKED') return tr('worktree.error.locked', 'The target worktree is locked and cannot be created.')
      if (code === 'WORKTREE_UNAVAILABLE' || code === 'worktree-unavailable') {
        return tr('worktree.error.unavailable', 'No DSH worktree service is available. Enable dsh-experimental-tool-worktree.')
      }
      if (code === 'WORKTREE_TIMEOUT') return tr('worktree.error.timeout', 'Creating the worktree timed out.')
      if (code === 'agent-unavailable' || code === 'session-not-found') {
        return tr('worktree.error.agent', 'The session is not ready yet. Please retry shortly.')
      }
      if (code === 'WORKTREE_COMMAND_FAILED' || code === 'WORKTREE_OUTPUT_TOO_LARGE') {
        return tr('worktree.error.command', 'Git failed: {message}', { message })
      }
      if (message !== '') return message
      return tr('worktree.error.generic', 'Could not create the worktree.')
    }

    /**
     * @param {unknown} error Branch switch HTTP failure.
     * @param {(key: string, fallback: string, vars?: object) => string} tr Translator.
     * @returns {string} Localized explanation.
     */
    function branchSwitchErrorText(error, tr) {
      const code = error !== null && typeof error === 'object' ? error.code : undefined
      const message = error instanceof Error
        ? error.message
        : error !== null && typeof error === 'object' && typeof error.message === 'string'
          ? error.message
          : ''
      if (code === 'switch-invalid-branch' || code === 'invalid-branch') return tr('switch.error.invalid', 'Choose a branch to switch to.')
      if (code === 'switch-branch-not-found') return tr('switch.error.notFound', 'The selected branch no longer exists. Reopen the list and try again.')
      if (code === 'switch-local-exists') return tr('switch.error.localExists', 'A local branch with that name already exists; select it under Local branches.')
      if (code === 'directory-missing' || code === 'no-directory') return tr('error.directoryMissing', "This session's working directory is missing or was removed. Choose a workspace again or start a new session.")
      if (code === 'switch-not-git') return tr('switch.error.notGit', 'This workspace is not a Git repository, so branches cannot be switched.')
      if (code === 'switch-failed' || code === 'timeout' || code === 'git-unavailable' || code === 'output-too-large') {
        return tr('switch.error.failed', 'Could not switch branches: {message}', { message })
      }
      if (message !== '') return message
      return tr('switch.error.generic', 'Could not switch branches.')
    }

    /**
     * Describe where a checkout lives, without repeating the repository name
     * the row already shows above it. Long locations keep their last folders
     * and stay one line; the full checkout path remains the row's tooltip.
     * @param {string} value Absolute checkout root.
     * @returns {string} A short location hint.
     */
    function parentHint(value) {
      if (typeof value !== 'string' || value === '') return ''
      const separator = value.includes('\\') ? '\\' : '/'
      const parent = value.replace(/[\\/][^\\/]+[\\/]*$/, '')
      if (parent === '') return separator
      const parts = parent.split(/[\\/]+/).filter(Boolean)
      if (parts.length <= 3) return parent
      const prefix = parent.startsWith('/') ? separator : ''
      return `${prefix}…${separator}${parts.slice(-2).join(separator)}`
    }

    /**
     * The badge and its read-only details popover.
     * @param {object} props Slot props plus the injected session id and loader.
     * @returns {React.ReactNode} The badge, or null outside a Git checkout.
     */
    function BranchBadge(props) {
      const { sessionId, loadStatus, useDocumentPortal, t } = props
      const tr = (key, fallback, vars) => textOf(t, key, fallback, vars)
      const Portal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : null
      const popoverId = React.useId()

      const [info, setInfo] = useState(null)
      const [error, setError] = useState(null)
      const [loading, setLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [open, setOpen] = useState(false)
      const [pos, setPos] = useState(null)
      const [copied, setCopied] = useState(null)
      const [view, setView] = useState('details')
      const [notice, setNotice] = useState(null)
      const [changesState, setChangesState] = useState({ loading: false, data: null, error: null })
      const [diffState, setDiffState] = useState({ loading: false, file: null, data: null, error: null })
      const [branchesState, setBranchesState] = useState({ loading: false, data: null, error: null })
      const [wtBase, setWtBase] = useState('')
      const [wtName, setWtName] = useState('')
      const [wtSubmitting, setWtSubmitting] = useState(false)
      const [wtError, setWtError] = useState(null)
      const [branchQuery, setBranchQuery] = useState('')
      const [switchTarget, setSwitchTarget] = useState('')
      const [switching, setSwitching] = useState(false)
      const [switchError, setSwitchError] = useState(null)
      const [pickerQuery, setPickerQuery] = useState('')
      const [basePickerOpen, setBasePickerOpen] = useState(false)

      const triggerRef = useRef(null)
      const popoverRef = useRef(null)
      const searchInputRef = useRef(null)
      const basePickerRef = useRef(null)
      const requestSeq = useRef(0)
      const controllerRef = useRef(null)
      const alive = useRef(true)
      const copiedTimer = useRef(null)
      const loadRef = useRef(null)
      const infoRef = useRef(null)
      infoRef.current = info
      const viewSeq = useRef(0)
      const viewAbort = useRef(null)
      const noticeTimer = useRef(null)
      const switchSeq = useRef(0)

      const load = (fresh, options = {}) => {
        if (typeof loadStatus !== 'function') return
        const seq = ++requestSeq.current
        if (controllerRef.current !== null) {
          try {
            controllerRef.current.abort()
          } catch {
            // The previous request already settled.
          }
        }
        const controller = new AbortController()
        controllerRef.current = controller
        if (options.manual === true && alive.current) setRefreshing(true)
        Promise.resolve()
          .then(() => loadStatus(fresh, controller.signal))
          .then(
            (result) => {
              if (!alive.current || seq !== requestSeq.current) return
              const previous = infoRef.current
              // A failed refresh must not silently pass off the previous reading as current:
              // keep it visible but marked stale until a later read succeeds.
              if (result !== null && typeof result === 'object' && result.kind === 'error'
                && previous !== null && typeof previous === 'object' && previous.kind === 'git') {
                setError(result)
                setLoading(false)
                setRefreshing(false)
                return
              }
              setError(null)
              setInfo(result !== undefined ? result : null)
              setLoading(false)
              setRefreshing(false)
            },
            (reason) => {
              if (!alive.current || seq !== requestSeq.current) return
              if (controller.signal.aborted) return
              setError(reason)
              setLoading(false)
              setRefreshing(false)
            },
          )
      }
      loadRef.current = load

      const abortViewRequest = () => {
        viewSeq.current += 1
        if (viewAbort.current !== null) {
          try {
            viewAbort.current.abort()
          } catch {
            // The previous subview request already settled.
          }
          viewAbort.current = null
        }
      }

      const beginViewRequest = () => {
        abortViewRequest()
        const controller = new AbortController()
        viewAbort.current = controller
        return { seq: viewSeq.current, signal: controller.signal }
      }

      const clearNotice = () => {
        if (noticeTimer.current !== null) {
          clearTimeout(noticeTimer.current)
          noticeTimer.current = null
        }
        setNotice(null)
      }

      const showNotice = (text) => {
        if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
        setNotice(text)
        noticeTimer.current = setTimeout(() => {
          noticeTimer.current = null
          if (alive.current) setNotice(null)
        }, 7000)
      }

      const resetSubview = () => {
        abortViewRequest()
        if (noticeTimer.current !== null) {
          clearTimeout(noticeTimer.current)
          noticeTimer.current = null
        }
        setView('details')
        setNotice(null)
        setChangesState({ loading: false, data: null, error: null })
        setDiffState({ loading: false, file: null, data: null, error: null })
        setBranchesState({ loading: false, data: null, error: null })
        setWtBase('')
        setWtName('')
        setWtSubmitting(false)
        setWtError(null)
        setBranchQuery('')
        setSwitchTarget('')
        setSwitching(false)
        setSwitchError(null)
        setPickerQuery('')
        setBasePickerOpen(false)
        switchSeq.current += 1
      }

      const loadBranchesForForm = () => {
        const { seq, signal } = beginViewRequest()
        setBranchesState({ loading: true, data: null, error: null })
        fetchBranches(sessionId, signal).then(
          (data) => {
            if (!alive.current || seq !== viewSeq.current) return
            setBranchesState({ loading: false, data, error: null })
          },
          (reason) => {
            if (!alive.current || seq !== viewSeq.current || signal.aborted) return
            setBranchesState({ loading: false, data: null, error: reason })
          },
        )
      }

      const openChangesView = () => {
        const current = infoRef.current
        if (current === null || typeof current !== 'object' || current.kind !== 'git') return
        clearNotice()
        setView('changes')
        setDiffState({ loading: false, file: null, data: null, error: null })
        const { seq, signal } = beginViewRequest()
        setChangesState({ loading: true, data: null, error: null })
        fetchChanges(sessionId, signal).then(
          (data) => {
            if (!alive.current || seq !== viewSeq.current) return
            setChangesState({ loading: false, data, error: null })
          },
          (reason) => {
            if (!alive.current || seq !== viewSeq.current || signal.aborted) return
            setChangesState({ loading: false, data: null, error: reason })
          },
        )
      }

      const openDiffView = (file) => {
        if (file === null || typeof file !== 'object' || typeof file.path !== 'string') return
        clearNotice()
        setView('diff')
        const { seq, signal } = beginViewRequest()
        setDiffState({ loading: true, file, data: null, error: null })
        fetchDiff(sessionId, file.path, signal).then(
          (data) => {
            if (!alive.current || seq !== viewSeq.current) return
            setDiffState({ loading: false, file, data, error: null })
          },
          (reason) => {
            if (!alive.current || seq !== viewSeq.current || signal.aborted) return
            setDiffState({ loading: false, file, data: null, error: reason })
          },
        )
      }

      const openWorktreeView = () => {
        const current = infoRef.current
        if (current === null || typeof current !== 'object' || current.kind !== 'git') return
        clearNotice()
        setView('worktree')
        setWtBase('')
        setWtName('')
        setWtError(null)
        setWtSubmitting(false)
        setPickerQuery('')
        setBasePickerOpen(false)
        setBranchesState({ loading: false, data: null, error: null })
        loadBranchesForForm()
      }

      const submitWorktree = (event) => {
        if (event !== undefined && event !== null && typeof event.preventDefault === 'function') event.preventDefault()
        if (wtSubmitting) return
        const current = infoRef.current
        if (current === null || typeof current !== 'object' || current.kind !== 'git') return
        const name = wtName.trim()
        const payload = {}
        if (wtBase !== '') payload.from = wtBase
        if (name !== '') payload.name = name
        setWtSubmitting(true)
        setWtError(null)
        Promise.resolve()
          .then(() => requestWorktree(sessionId, payload))
          .then(
            (created) => {
              if (!alive.current) return
              setWtSubmitting(false)
              abortViewRequest()
              setView('details')
              setWtBase('')
              setWtName('')
              const branch = created !== null && typeof created === 'object' && typeof created.branch === 'string' && created.branch !== '' ? created.branch : name
              clearNotice()
              showNotice(tr('notice.worktreeCreated', 'Created and entered worktree {branch}', { branch }))
              loadRef.current(true, { silent: true })
              loadBranchesForForm()
            },
            (reason) => {
              if (!alive.current) return
              setWtSubmitting(false)
              setWtError(worktreeErrorText(reason, tr))
            },
          )
      }

      const performSwitch = (ref, label) => {
        if (switching || typeof ref !== 'string' || ref === '') return
        const current = infoRef.current
        if (current === null || typeof current !== 'object' || current.kind !== 'git') return
        const seq = ++switchSeq.current
        setSwitching(true)
        setSwitchTarget(typeof label === 'string' && label !== '' ? label : ref)
        setSwitchError(null)
        Promise.resolve()
          .then(() => requestSwitch(sessionId, ref))
          .then(
            (result) => {
              if (!alive.current || seq !== switchSeq.current) return
              setSwitching(false)
              setSwitchTarget('')
              setBranchQuery('')
              const branch = result !== null && typeof result === 'object' && typeof result.branch === 'string' && result.branch !== ''
                ? result.branch
                : ref.replace(/^refs\/(heads|remotes)\//, '')
              clearNotice()
              showNotice(tr('notice.branchSwitched', 'Switched to branch {branch}', { branch }))
              loadRef.current(true, { silent: true })
              loadBranchesForForm()
            },
            (reason) => {
              if (!alive.current || seq !== switchSeq.current) return
              setSwitching(false)
              setSwitchTarget('')
              setSwitchError(branchSwitchErrorText(reason, tr))
            },
          )
      }

      // Mounted flag, plus aborting whatever request is still in flight.
      useEffect(() => {
        alive.current = true
        return () => {
          alive.current = false
          requestSeq.current += 1
          if (controllerRef.current !== null) controllerRef.current.abort()
          if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
          if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
          viewSeq.current += 1
          if (viewAbort.current !== null) viewAbort.current.abort()
        }
      }, [])

      // A new Session (or the first mount) starts from a clean slate.
      useEffect(() => {
        setInfo(null)
        setError(null)
        setLoading(true)
        setRefreshing(false)
        setOpen(false)
        setPos(null)
        setCopied(null)
        resetSubview()
        loadRef.current(false)
        return () => {
          // Invalidate the previous Session's in-flight result.
          requestSeq.current += 1
          if (controllerRef.current !== null) controllerRef.current.abort()
        }
      }, [sessionId])

      // Keep the badge current while the blank Session stays on screen.
      useEffect(() => {
        const refreshOnReturn = () => {
          if (document.visibilityState === 'visible') loadRef.current(true, { silent: true })
        }
        const onVisibility = () => {
          if (document.visibilityState === 'visible') loadRef.current(true, { silent: true })
        }
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') loadRef.current(false, { silent: true })
        }, POLL_MS)
        window.addEventListener('focus', refreshOnReturn)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          clearInterval(timer)
          window.removeEventListener('focus', refreshOnReturn)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [sessionId])

      // Dismiss the popover on outside press or Escape.
      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (triggerRef.current !== null && target instanceof Node && triggerRef.current.contains(target)) return
          if (popoverRef.current !== null && target instanceof Node && popoverRef.current.contains(target)) return
          setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          setOpen(false)
          if (triggerRef.current !== null) triggerRef.current.focus()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open])

      // Move keyboard focus into the portalled dialog when it opens. Closing
      // (Escape or the close button) returns focus to the badge.
      useEffect(() => {
        if (!open) return undefined
        const frame = requestAnimationFrame(() => {
          const search = view === 'details' ? searchInputRef.current : null
          if (search !== null) {
            try {
              search.focus({ preventScroll: true })
              return
            } catch {
              // Fall through to the dialog container.
            }
          }
          const popover = popoverRef.current
          if (popover === null) return
          try {
            popover.focus({ preventScroll: true })
          } catch {
            popover.focus()
          }
        })
        return () => cancelAnimationFrame(frame)
      }, [open, view])

      // Clear copy feedback when the popover closes.
      useEffect(() => {
        if (open) return
        abortViewRequest()
        setCopied(null)
        if (copiedTimer.current !== null) {
          clearTimeout(copiedTimer.current)
          copiedTimer.current = null
        }
      }, [open])

      // Anchor the portalled popover to the trigger, clamped to the viewport.
      useLayoutEffect(() => {
        if (!open) {
          setPos(null)
          return undefined
        }
        const update = () => {
          const trigger = triggerRef.current
          const popover = popoverRef.current
          if (trigger === null || popover === null) return
          const rect = trigger.getBoundingClientRect()
          const width = popover.offsetWidth || Math.min(340, window.innerWidth - 16)
          const height = popover.offsetHeight
          const margin = 8
          let left = rect.right - width
          if (left + width > window.innerWidth - margin) left = window.innerWidth - width - margin
          if (left < margin) left = margin
          let top = rect.bottom + 8
          if (height > 0 && top + height > window.innerHeight - margin) {
            top = Math.max(margin, Math.min(rect.top - 8 - height, window.innerHeight - height - margin))
          }
          setPos((previous) => (previous !== null && previous.left === left && previous.top === top ? previous : { left, top }))
        }
        update()
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)
        return () => {
          window.removeEventListener('resize', update)
          window.removeEventListener('scroll', update, true)
        }
      }, [open, view, info, error, refreshing, notice, changesState, diffState, branchesState, wtError, wtSubmitting, switchError, switching, switchTarget, branchQuery, pickerQuery, basePickerOpen, wtBase])

      const onTrigger = () => {
        if (open) {
          setOpen(false)
          return
        }
        setOpen(true)
        setCopied(null)
        resetSubview()
        // The badge may have been resting for a while: read the checkout again.
        loadRef.current(true, { silent: true })
        const current = infoRef.current
        if (current !== null && typeof current === 'object' && current.kind === 'git') loadBranchesForForm()
      }

      const closePopover = () => {
        setOpen(false)
        if (triggerRef.current !== null) triggerRef.current.focus()
      }

      const onCopy = () => {
        if (info === null || info.kind !== 'git' || typeof info.branch !== 'string' || info.branch === '') return
        const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
        if (clipboard === undefined || typeof clipboard.writeText !== 'function') {
          setCopied('failed')
          return
        }
        Promise.resolve(clipboard.writeText(info.branch)).then(
          () => {
            if (alive.current) setCopied('copied')
          },
          () => {
            if (alive.current) setCopied('failed')
          },
        )
        if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
        copiedTimer.current = setTimeout(() => {
          copiedTimer.current = null
          if (alive.current) setCopied(null)
        }, 1600)
      }

      // ---- Render ----------------------------------------------------------

      if (loading && info === null && error === null) {
        return h(
          'span',
          { className: 'dbs-root', 'data-dbs-root': '' },
          h('style', { key: 'style' }, CSS),
          h(
            'span',
            { className: 'dbs-loading', role: 'status' },
            h('span', { className: 'dbs-spinner', 'aria-hidden': true }),
            h('span', null, tr('badge.loading', 'Reading branch…')),
          ),
        )
      }

      if (error === null && info !== null && info.kind === 'notGit') return null

      const git = info !== null && typeof info === 'object' && info.kind === 'git' ? info : null
      const stale = git !== null && error !== null
      let failure = null
      if (error !== null) {
        if (typeof error === 'object' && error !== null && error.kind === 'error') {
          failure = {
            message: inspectErrorText(error, tr),
            hint: error.code === 'timeout' || error.code === 'git-unavailable'
              ? tr('error.hint.git', 'Make sure Git is available and try again.')
              : null,
          }
        } else {
          const code = error !== null && typeof error === 'object' ? error.code : undefined
          const status = error !== null && typeof error === 'object' ? error.status : undefined
          const networkFailure = error instanceof TypeError
          failure = {
            message: requestErrorText(error, tr),
            hint: code === 'session-not-found' || code === 'directory-missing' || code === 'no-directory' || status === 401 || status === 403 || networkFailure
              ? null
              : tr('error.hint.git', 'Make sure Git is available and try again.'),
          }
        }
      } else if (git === null) {
        if (info !== null && typeof info === 'object' && info.kind === 'error') {
          failure = {
            message: inspectErrorText(info, tr),
            hint: info.code === 'timeout' || info.code === 'git-unavailable'
              ? tr('error.hint.git', 'Make sure Git is available and try again.')
              : null,
          }
        } else if (info !== null && typeof info === 'object' && info.kind === 'unsupported') {
          failure = { message: tr('error.unsupported', 'This session runs on a remote host; only local projects are supported.'), hint: null }
        } else {
          failure = { message: tr('error.generic', 'Could not read the current branch.'), hint: null }
        }
      }

      const dirtyTotal = git !== null ? (Number(git.changed) || 0) + (Number(git.untracked) || 0) : 0
      const ahead = git !== null ? Number(git.ahead) || 0 : 0
      const behind = git !== null ? Number(git.behind) || 0 : 0
      const displayName = git === null
        ? tr('badge.error', 'Branch unavailable')
        : typeof git.branch === 'string' && git.branch !== ''
          ? git.branch
          : git.detached === true
            ? tr('badge.detached', 'Detached HEAD')
            : tr('badge.unknownHead', 'HEAD')

      const tipParts = []
      if (git !== null) {
        tipParts.push(
          git.detached === true
            ? tr('badge.detachedTitle', 'Detached HEAD ({commit}). Click for details.', { commit: git.shortHead ?? '—' })
            : tr('badge.branchTitle', 'Current branch: {branch}. Click for details.', { branch: displayName }),
        )
        if (dirtyTotal > 0) tipParts.push(tr('badge.dirty', '{count} uncommitted changes', { count: dirtyTotal }))
        if (ahead > 0) tipParts.push(tr('badge.ahead', '{count} commits ahead of upstream', { count: ahead }))
        if (behind > 0) tipParts.push(tr('badge.behind', '{count} commits behind upstream', { count: behind }))
        if (stale) tipParts.push(tr('badge.staleHint', 'Refresh failed; this may not be the latest state.'))
      } else {
        tipParts.push(tr('badge.errorTitle', 'Cannot read the current branch. Click for details.'))
        if (failure !== null) tipParts.push(failure.message)
      }
      const ariaLabel = tipParts.join(' · ')

      const trigger = h(
        'button',
        {
          ref: triggerRef,
          type: 'button',
          className: 'dbs-trigger',
          'data-dbs-state': git !== null ? (stale ? 'stale' : git.detached === true ? 'detached' : 'branch') : 'error',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-controls': popoverId,
          'aria-label': ariaLabel,
          title: ariaLabel,
          onClick: onTrigger,
        },
        git !== null ? h(BranchIcon, { size: 14 }) : h(WarningIcon, { size: 14 }),
        h('span', { className: 'dbs-name' }, displayName),
        git !== null && dirtyTotal > 0
          ? h(
              'span',
              { className: 'dbs-dirty', 'aria-hidden': 'true', title: tr('badge.dirty', '{count} uncommitted changes', { count: dirtyTotal }) },
              h('span', { className: 'dbs-dirty-dot' }),
              String(dirtyTotal),
              h('span', { className: 'dbs-dirty-unit' }, ` ${tr('badge.dirtyShort', 'changes')}`),
            )
          : null,
        git !== null && ahead > 0
          ? h('span', { className: 'dbs-sync', 'aria-hidden': 'true', title: tr('badge.ahead', '{count} commits ahead of upstream', { count: ahead }) }, `↑${ahead}`)
          : null,
        git !== null && behind > 0
          ? h('span', { className: 'dbs-sync', 'aria-hidden': 'true', title: tr('badge.behind', '{count} commits behind upstream', { count: behind }) }, `↓${behind}`)
          : null,
        stale
          ? h('span', { className: 'dbs-stale', 'aria-hidden': 'true' }, h(WarningIcon, { size: 13 }))
          : null,
        h('span', { className: 'dbs-chevron', 'aria-hidden': 'true' }, h(ChevronIcon, { size: 12 })),
      )

      let popover = null
      if (open) {
        const closeButton = h(
          'button',
          { type: 'button', className: 'dbs-close', 'aria-label': tr('popover.close', 'Close'), title: tr('popover.close', 'Close'), onClick: closePopover },
          '×',
        )
        const refreshButton = h(
          'button',
          {
            type: 'button',
            className: 'dbs-btn',
            onClick: () => loadRef.current(true, { manual: true }),
            disabled: refreshing,
            'aria-busy': refreshing,
          },
          refreshing
            ? tr('popover.refreshing', 'Refreshing…')
            : stale || git === null
              ? tr('popover.retry', 'Retry')
              : tr('popover.refresh', 'Refresh'),
        )
        const goBack = () => {
          if (view === 'worktree' && wtSubmitting) return
          abortViewRequest()
          if (view === 'diff') {
            setView('changes')
            setDiffState({ loading: false, file: null, data: null, error: null })
          } else {
            setView('details')
          }
        }
        const backButton = h(
          'button',
          {
            type: 'button',
            className: 'dbs-back',
            'aria-label': tr('changes.back', 'Back'),
            title: tr('changes.back', 'Back'),
            onClick: goBack,
            disabled: view === 'worktree' && wtSubmitting,
          },
          '←',
        )
        const subHeader = (title) => h(
          'div',
          { className: 'dbs-head' },
          h('div', { className: 'dbs-subhead' }, backButton, h('span', { className: 'dbs-subtitle' }, title)),
          closeButton,
        )

        let body
        if (git === null) {
          body = h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'dbs-head' },
              h(
                'div',
                { className: 'dbs-head-main' },
                h('div', { className: 'dbs-caption' }, tr('popover.title', 'Current branch')),
                h(
                  'div',
                  { className: 'dbs-branch' },
                  h(WarningIcon, { size: 16 }),
                  h('span', { className: 'dbs-branch-text' }, tr('popover.errorHeading', 'Cannot read the current branch')),
                ),
              ),
              closeButton,
            ),
            h(
              'div',
              { className: 'dbs-msg' },
              h('span', null, failure !== null ? failure.message : tr('popover.loading', 'Reading branch status…')),
              failure !== null && failure.hint !== null ? h('span', { className: 'dbs-sub' }, failure.hint) : null,
            ),
            h(
              'div',
              { className: 'dbs-foot' },
              h('span', { className: 'dbs-note' }, tr('popover.note', 'Details are read-only · switching and worktree creation change the local project')),
              h('div', { className: 'dbs-actions' }, refreshButton),
            ),
          )
        } else if (view === 'changes') {
          const cs = changesState
          let content
          if (cs.loading) {
            content = h(
              'div',
              { className: 'dbs-state', role: 'status' },
              h('span', { className: 'dbs-state-row' }, h('span', { className: 'dbs-spinner', 'aria-hidden': true }), h('span', null, tr('changes.loading', 'Reading changes…'))),
            )
          } else if (cs.error !== null) {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, requestErrorText(cs.error, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: openChangesView }, tr('changes.retry', 'Retry')),
            )
          } else if (cs.data !== null && typeof cs.data === 'object' && cs.data.kind === 'changes') {
            const files = Array.isArray(cs.data.files) ? cs.data.files : []
            if (files.length === 0) {
              content = h('div', { className: 'dbs-state' }, h('span', { className: 'dbs-clean' }, tr('changes.empty', 'No changes')))
            } else {
              content = h(
                React.Fragment,
                null,
                h('div', { className: 'dbs-sub' }, tr('changes.fileCount', '{count} changed files', { count: cs.data.total ?? files.length })),
                h(
                  'div',
                  { className: 'dbs-filelist' },
                  files.map((file) => h(
                    'button',
                    { key: `${file.path}|${file.status}`, type: 'button', className: 'dbs-file', title: file.path, onClick: () => openDiffView(file) },
                    h('span', { className: `dbs-file-status dbs-tone-${fileTone(file.status)}`, 'aria-hidden': 'true' }, file.status),
                    h(
                      'span',
                      { className: 'dbs-file-path' },
                      file.path,
                      file.origPath !== null && file.origPath !== undefined
                        ? h('span', { className: 'dbs-file-orig' }, `← ${file.origPath}`)
                        : null,
                    ),
                    h('span', { className: 'dbs-file-chevron', 'aria-hidden': 'true' }, '›'),
                  )),
                ),
                cs.data.truncated === true
                  ? h('div', { className: 'dbs-form-hint' }, tr('changes.truncated', 'Too many changes; only the first {count} files are listed.', { count: files.length }))
                  : null,
              )
            }
          } else if (cs.data !== null && typeof cs.data === 'object' && cs.data.kind === 'error') {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, inspectErrorText(cs.data, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: openChangesView }, tr('changes.retry', 'Retry')),
            )
          } else if (cs.data !== null && typeof cs.data === 'object' && cs.data.kind === 'unsupported') {
            content = h('div', { className: 'dbs-state' }, tr('error.unsupported', 'This session runs on a remote host; only local projects are supported.'))
          } else {
            content = h('div', { className: 'dbs-state' }, tr('error.generic', 'Could not read the current branch.'))
          }
          body = h(
            React.Fragment,
            null,
            subHeader(tr('changes.title', 'Working tree changes')),
            h('div', { className: 'dbs-subbody' }, content),
            h('div', { className: 'dbs-foot' }, h('span', { className: 'dbs-note' }, tr('changes.note', 'Read-only · nothing is staged, discarded, or restored'))),
          )
        } else if (view === 'diff') {
          const ds = diffState
          const file = ds.file
          let content
          if (ds.loading) {
            content = h(
              'div',
              { className: 'dbs-state', role: 'status' },
              h('span', { className: 'dbs-state-row' }, h('span', { className: 'dbs-spinner', 'aria-hidden': true }), h('span', null, tr('diff.loading', 'Reading diff…'))),
            )
          } else if (ds.error !== null) {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, requestErrorText(ds.error, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: () => openDiffView(file) }, tr('changes.retry', 'Retry')),
            )
          } else if (ds.data !== null && typeof ds.data === 'object' && ds.data.kind === 'diff') {
            const patch = typeof ds.data.patch === 'string' ? ds.data.patch : ''
            if (patch === '') {
              content = h('div', { className: 'dbs-state' }, h('span', { className: 'dbs-form-hint' }, tr('diff.empty', 'No textual diff to show (it may be binary or a mode-only change).')))
            } else {
              const diffLines = patch.split('\n').map((line, index) => {
                let tone = ''
                if (line.startsWith('@@')) tone = 'dbs-diff-hunk'
                else if (line.startsWith('diff ') || line.startsWith('index ') || line.startsWith('--- ') || line.startsWith('+++ ')) tone = 'dbs-diff-meta'
                else if (line.startsWith('+')) tone = 'dbs-diff-add'
                else if (line.startsWith('-')) tone = 'dbs-diff-del'
                return h('span', { key: index, className: tone }, `${line}\n`)
              })
              content = h(
                React.Fragment,
                null,
                ds.data.binary === true ? h('div', { className: 'dbs-form-hint' }, tr('diff.binary', 'Binary file; Git does not show its contents.')) : null,
                h('pre', { className: 'dbs-diff', tabIndex: 0, 'aria-label': tr('diff.title', 'File diff') }, diffLines),
                ds.data.truncated === true ? h('div', { className: 'dbs-form-hint' }, tr('diff.truncated', 'Large diff; only part of it is shown.')) : null,
              )
            }
          } else if (ds.data !== null && typeof ds.data === 'object' && ds.data.kind === 'error') {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, inspectErrorText(ds.data, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: () => openDiffView(file) }, tr('changes.retry', 'Retry')),
            )
          } else {
            content = h('div', { className: 'dbs-state' }, tr('error.generic', 'Could not read the current branch.'))
          }
          body = h(
            React.Fragment,
            null,
            subHeader(file !== null && file !== undefined ? file.path : tr('diff.title', 'File diff')),
            h('div', { className: 'dbs-subbody' }, content),
            h('div', { className: 'dbs-foot' }, h('span', { className: 'dbs-note' }, tr('diff.readOnlyNote', 'Read-only preview'))),
          )
        } else if (view === 'worktree') {
          const bs = branchesState
          let content
          if (git.head === null || git.head === undefined) {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-state-row' }, h(WarningIcon, { size: 14 }), h('span', null, tr('worktree.noCommit', 'This repository has no commits yet, so a worktree cannot be created.'))),
            )
          } else if (bs.loading) {
            content = h(
              'div',
              { className: 'dbs-state', role: 'status' },
              h('span', { className: 'dbs-state-row' }, h('span', { className: 'dbs-spinner', 'aria-hidden': true }), h('span', null, tr('worktree.loadingBranches', 'Reading branches…'))),
            )
          } else if (bs.error !== null) {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, requestErrorText(bs.error, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: loadBranchesForForm }, tr('worktree.retry', 'Retry')),
            )
          } else if (bs.data !== null && typeof bs.data === 'object' && bs.data.kind === 'branches') {
            const local = Array.isArray(bs.data.local) ? bs.data.local : []
            const remotes = Array.isArray(bs.data.remotes) ? bs.data.remotes : []
            const currentBranch = typeof git.branch === 'string' && git.branch !== '' ? git.branch : null
            const headLabel = currentBranch ?? (git.shortHead ?? tr('badge.detached', 'Detached HEAD'))
            const localOptions = local.filter(branch => branch.name !== currentBranch)
            const selectedBranch = wtBase === '' ? null : [...local, ...remotes].find(branch => branch.ref === wtBase) ?? null
            const baseHeadLabel = tr('worktree.baseHead', 'Current HEAD ({label})', { label: headLabel })
            const baseLabel = wtBase === '' ? baseHeadLabel : selectedBranch !== null ? selectedBranch.name : wtBase
            const pickerNeedle = pickerQuery.trim().toLowerCase()
            const pickerMatches = (text) => pickerNeedle === '' || text.toLowerCase().includes(pickerNeedle)
            const showHead = pickerMatches(baseHeadLabel)
            const pickerLocals = localOptions.filter(branch => pickerMatches(branch.name))
            const pickerRemotes = remotes.filter(branch => pickerMatches(branch.name))
            const chooseBase = (value) => {
              setWtBase(value)
              setBasePickerOpen(false)
              setPickerQuery('')
              setWtError(null)
              requestAnimationFrame(() => {
                if (basePickerRef.current !== null) basePickerRef.current.focus()
              })
            }
            const pickerGroups = []
            if (showHead) {
              pickerGroups.push(h(
                'button',
                { key: 'head', type: 'button', className: 'dbs-branch-row', onClick: () => chooseBase('') },
                h(BranchIcon, { size: 13 }),
                h('span', { className: 'dbs-branch-name' }, baseHeadLabel),
                wtBase === '' ? h('span', { className: 'dbs-branch-check' }, h(CheckIcon)) : null,
              ))
            }
            if (pickerLocals.length > 0) {
              pickerGroups.push(h('div', { key: 'local-label', className: 'dbs-branch-group' }, tr('worktree.localGroup', 'Local branches')))
              for (const branch of pickerLocals) {
                pickerGroups.push(h(
                  'button',
                  { key: branch.ref, type: 'button', className: 'dbs-branch-row', onClick: () => chooseBase(branch.ref) },
                  h(BranchIcon, { size: 13 }),
                  h('span', { className: 'dbs-branch-name' }, branch.name),
                  wtBase === branch.ref ? h('span', { className: 'dbs-branch-check' }, h(CheckIcon)) : null,
                ))
              }
            }
            if (pickerRemotes.length > 0) {
              pickerGroups.push(h('div', { key: 'remote-label', className: 'dbs-branch-group' }, tr('worktree.remoteGroup', 'Remote branches (fetched first)')))
              for (const branch of pickerRemotes) {
                pickerGroups.push(h(
                  'button',
                  { key: branch.ref, type: 'button', className: 'dbs-branch-row', onClick: () => chooseBase(branch.ref) },
                  h(BranchIcon, { size: 13 }),
                  h('span', { className: 'dbs-branch-name' }, branch.name),
                  wtBase === branch.ref ? h('span', { className: 'dbs-branch-check' }, h(CheckIcon)) : null,
                ))
              }
            }
            content = h(
              'form',
              { className: 'dbs-form', onSubmit: submitWorktree },
              h(
                'div',
                { className: 'dbs-field' },
                h('span', { className: 'dbs-field-label' }, tr('worktree.baseLabel', 'Base branch')),
                h(
                  'button',
                  {
                    ref: basePickerRef,
                    type: 'button',
                    id: `${popoverId}-base`,
                    className: 'dbs-picker-btn',
                    disabled: wtSubmitting,
                    'aria-expanded': basePickerOpen,
                    'aria-haspopup': 'listbox',
                    onClick: () => {
                      if (wtSubmitting) return
                      setBasePickerOpen(open => !open)
                      setPickerQuery('')
                    },
                  },
                  h(BranchIcon, { size: 14 }),
                  h('span', { className: 'dbs-picker-value' }, baseLabel),
                  h('span', { className: 'dbs-chevron', 'aria-hidden': 'true' }, h(ChevronIcon, { size: 12 })),
                ),
                basePickerOpen
                  ? h(
                      'div',
                      { className: 'dbs-picker-panel', role: 'group', 'aria-label': tr('worktree.baseLabel', 'Base branch') },
                      h(
                        'div',
                        { className: 'dbs-search' },
                        h(SearchIcon, { size: 14 }),
                        h('input', {
                          type: 'search',
                          'aria-label': tr('worktree.searchBase', 'Search base branches…'),
                          placeholder: tr('worktree.searchBase', 'Search base branches…'),
                          value: pickerQuery,
                          autoFocus: true,
                          autoComplete: 'off',
                          spellCheck: false,
                          onChange: (event) => setPickerQuery(event.currentTarget.value),
                        }),
                      ),
                      h(
                        'div',
                        { className: 'dbs-branch-scroll dbs-branch-scroll-picker' },
                        pickerGroups.length > 0 ? pickerGroups : h('div', { className: 'dbs-branch-note' }, tr('branches.noMatch', 'No branches match your search')),
                      ),
                    )
                  : null,
              ),
              h(
                'div',
                { className: 'dbs-field' },
                h('label', { className: 'dbs-field-label', htmlFor: `${popoverId}-name` }, tr('worktree.nameLabel', 'New branch name')),
                h('input', {
                  id: `${popoverId}-name`,
                  type: 'text',
                  className: 'dbs-input',
                  value: wtName,
                  maxLength: 200,
                  autoComplete: 'off',
                  spellCheck: false,
                  placeholder: tr('worktree.namePlaceholder', 'Leave empty to generate one (dsh-…)'),
                  disabled: wtSubmitting,
                  autoFocus: true,
                  onChange: (event) => { setWtName(event.currentTarget.value); setWtError(null) },
                }),
              ),
              h('div', { className: 'dbs-form-hint' }, tr('worktree.hint', "Defaults to a separate checkout under the repo's .agents/worktrees/; uncommitted changes stay in the original checkout. A remote base is fetched first.")),
              wtError !== null ? h('div', { className: 'dbs-form-error', role: 'alert' }, wtError) : null,
              wtSubmitting ? h('div', { className: 'dbs-form-hint', role: 'status' }, tr('worktree.creatingHint', 'This may take a moment. Keep this page open.')) : null,
              h(
                'div',
                { className: 'dbs-form-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dbs-btn',
                    disabled: wtSubmitting,
                    onClick: () => {
                      if (wtSubmitting) return
                      abortViewRequest()
                      setView('details')
                    },
                  },
                  tr('worktree.cancel', 'Cancel'),
                ),
                h(
                  'button',
                  { type: 'submit', className: 'dbs-primary', disabled: wtSubmitting || bs.loading, 'aria-busy': wtSubmitting },
                  wtSubmitting ? tr('worktree.creating', 'Creating worktree…') : tr('worktree.create', 'Create worktree'),
                ),
              ),
            )
          } else if (bs.data !== null && typeof bs.data === 'object' && bs.data.kind === 'error') {
            content = h(
              'div',
              { className: 'dbs-state' },
              h('span', { className: 'dbs-error-text' }, inspectErrorText(bs.data, tr)),
              h('button', { type: 'button', className: 'dbs-primary', onClick: loadBranchesForForm }, tr('worktree.retry', 'Retry')),
            )
          } else {
            content = h('div', { className: 'dbs-state' }, tr('error.generic', 'Could not read the current branch.'))
          }
          body = h(
            React.Fragment,
            null,
            subHeader(tr('worktree.title', 'New worktree')),
            h('div', { className: 'dbs-subbody' }, content),
          )
        } else {
          const staged = Number(git.staged) || 0
          const unstaged = Number(git.unstaged) || 0
          const conflicted = Number(git.conflicted) || 0
          const untracked = Number(git.untracked) || 0
          const clean = staged + unstaged + conflicted + untracked === 0
          const badges = []
          if (git.isWorktree === true) {
            badges.push(h('span', { key: 'worktree', className: 'dbs-badge', title: tr('popover.worktreeTitle', 'This directory is a Git worktree linked to a main repository.') }, tr('popover.worktree', 'Linked worktree')))
          }
          if (git.detached === true) {
            badges.push(h('span', { key: 'detached', className: 'dbs-badge dbs-badge-warn' }, tr('popover.detachedBadge', 'Detached HEAD')))
          }

          let upstreamLine
          if (typeof git.upstream === 'string' && git.upstream !== '') {
            const syncText = ahead > 0 && behind > 0
              ? tr('popover.diverged', '{ahead} ahead, {behind} behind', { ahead, behind })
              : ahead > 0
                ? tr('popover.aheadOnly', '{count} commits ahead', { count: ahead })
                : behind > 0
                  ? tr('popover.behindOnly', '{count} commits behind', { count: behind })
                  : tr('popover.synced', 'Up to date with upstream')
            upstreamLine = h(
              React.Fragment,
              null,
              h('span', { className: 'dbs-meta-key' }, tr('popover.upstream', 'Upstream')),
              h('span', { className: 'dbs-meta-ref', title: tr('popover.trackNote', 'Ahead/behind uses local remote-tracking refs.') }, breakable(git.upstream)),
              h('span', { className: 'dbs-meta-dim' }, syncText),
            )
          } else {
            upstreamLine = h(
              React.Fragment,
              null,
              h('span', { className: 'dbs-meta-key' }, tr('popover.upstream', 'Upstream')),
              h('span', { className: 'dbs-meta-dim' }, tr('popover.noUpstream', 'No upstream branch')),
            )
          }

          const chips = []
          if (conflicted > 0) chips.push(h('span', { key: 'conflicted', className: 'dbs-chip dbs-chip-warn' }, tr('popover.conflicted', '{count} conflicted', { count: conflicted })))
          if (staged > 0) chips.push(h('span', { key: 'staged', className: 'dbs-chip' }, tr('popover.staged', '{count} staged', { count: staged })))
          if (unstaged > 0) chips.push(h('span', { key: 'unstaged', className: 'dbs-chip' }, tr('popover.unstaged', '{count} unstaged', { count: unstaged })))
          if (untracked > 0) chips.push(h('span', { key: 'untracked', className: 'dbs-chip' }, tr('popover.untracked', '{count} untracked', { count: untracked })))
          const changesLine = h(
            React.Fragment,
            null,
            h('span', { className: 'dbs-meta-key' }, tr('popover.changes', 'Working tree')),
            clean
              ? h('span', { className: 'dbs-meta-dim' }, tr('popover.clean', 'Clean, no uncommitted changes'))
              : h(
                  React.Fragment,
                  null,
                  h('div', { className: 'dbs-meta-chips' }, chips),
                  h('button', { type: 'button', className: 'dbs-linkbtn', onClick: openChangesView }, tr('details.viewChanges', 'View changes…')),
                ),
          )

          const bs = branchesState
          let branchListContent
          if (bs.loading) {
            branchListContent = h(
              'div',
              { className: 'dbs-branch-note dbs-state-row', role: 'status' },
              h('span', { className: 'dbs-spinner', 'aria-hidden': true }),
              h('span', null, tr('switch.loading', 'Reading branches…')),
            )
          } else if (bs.error !== null) {
            branchListContent = h(
              'div',
              { className: 'dbs-branch-note' },
              h('div', { className: 'dbs-error-text' }, requestErrorText(bs.error, tr)),
              h('button', { type: 'button', className: 'dbs-linkbtn', onClick: loadBranchesForForm }, tr('worktree.retry', 'Retry')),
            )
          } else if (bs.data !== null && typeof bs.data === 'object' && bs.data.kind === 'branches') {
            const local = Array.isArray(bs.data.local) ? bs.data.local : []
            const allRemotes = Array.isArray(bs.data.remotes) ? bs.data.remotes : []
            const currentBranch = typeof git.branch === 'string' && git.branch !== '' ? git.branch : null
            const currentName = currentBranch ?? (git.detached === true ? tr('badge.detached', 'Detached HEAD') : tr('badge.unknownHead', 'HEAD'))
            const needle = branchQuery.trim().toLowerCase()
            const matches = (text) => needle === '' || text.toLowerCase().includes(needle)
            const localOptions = local.filter(branch => branch.name !== currentBranch && matches(branch.name))
            const localNames = new Set(local.map(branch => branch.name))
            const remoteShort = (name) => {
              const slash = name.indexOf('/')
              return slash >= 0 ? name.slice(slash + 1) : name
            }
            const remoteOptions = allRemotes.filter(branch => !localNames.has(remoteShort(branch.name)) && matches(branch.name))
            const rows = []
            if (matches(currentName)) {
              rows.push(h(
                'div',
                { key: 'current', className: 'dbs-branch-row dbs-branch-row-current', 'aria-current': 'true' },
                h(BranchIcon, { size: 13 }),
                h('span', { className: 'dbs-branch-name' }, currentName),
                h('span', { className: 'dbs-branch-check' }, h(CheckIcon, { size: 13 })),
              ))
            }
            let hasAlternatives = false
            if (localOptions.length > 0) {
              hasAlternatives = true
              rows.push(h('div', { key: 'local-group', className: 'dbs-branch-group' }, tr('worktree.localGroup', 'Local branches')))
              for (const branch of localOptions) {
                rows.push(h(
                  'button',
                  { key: branch.ref, type: 'button', className: 'dbs-branch-row', disabled: switching, title: branch.name, onClick: () => performSwitch(branch.ref, branch.name) },
                  h(BranchIcon, { size: 13 }),
                  h('span', { className: 'dbs-branch-name' }, branch.name),
                ))
              }
            }
            if (remoteOptions.length > 0) {
              hasAlternatives = true
              rows.push(h('div', { key: 'remote-group', className: 'dbs-branch-group' }, tr('switch.remoteGroup', 'Remote branches (local tracking branch created)')))
              for (const branch of remoteOptions) {
                const slash = branch.name.indexOf('/')
                const prefix = slash >= 0 ? branch.name.slice(0, slash + 1) : ''
                const rest = slash >= 0 ? branch.name.slice(slash + 1) : branch.name
                rows.push(h(
                  'button',
                  { key: branch.ref, type: 'button', className: 'dbs-branch-row', disabled: switching, title: branch.name, onClick: () => performSwitch(branch.ref, branch.name) },
                  h(BranchIcon, { size: 13 }),
                  prefix !== '' ? h('span', { className: 'dbs-branch-prefix' }, prefix) : null,
                  h('span', { className: 'dbs-branch-name' }, rest),
                ))
              }
            }
            if (rows.length === 0) {
              branchListContent = h('div', { className: 'dbs-branch-note' }, tr('branches.noMatch', 'No branches match your search'))
            } else if (!hasAlternatives && needle === '') {
              branchListContent = h(React.Fragment, null, rows, h('div', { className: 'dbs-branch-note' }, tr('switch.none', 'There are no other branches to switch to.')))
            } else {
              branchListContent = h(React.Fragment, null, rows)
            }
          } else if (bs.data !== null && typeof bs.data === 'object' && bs.data.kind === 'error') {
            branchListContent = h(
              'div',
              { className: 'dbs-branch-note' },
              h('div', { className: 'dbs-error-text' }, inspectErrorText(bs.data, tr)),
              h('button', { type: 'button', className: 'dbs-linkbtn', onClick: loadBranchesForForm }, tr('worktree.retry', 'Retry')),
            )
          } else if (bs.data !== null && typeof bs.data === 'object' && bs.data.kind === 'unsupported') {
            branchListContent = h('div', { className: 'dbs-branch-note' }, tr('error.unsupported', 'This session runs on a remote host; only local projects are supported.'))
          } else {
            branchListContent = h('div', { className: 'dbs-branch-note' }, tr('error.generic', 'Could not read the current branch.'))
          }

          body = h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'dbs-head' },
              h(
                'div',
                { className: 'dbs-head-main' },
                h('div', { className: 'dbs-caption' }, tr('popover.title', 'Current branch')),
                h(
                  'div',
                  { className: 'dbs-branch' },
                  h(BranchIcon, { size: 16 }),
                  h('span', { className: 'dbs-branch-text' }, breakable(displayName)),
                  badges,
                ),
              ),
              closeButton,
            ),
            stale && failure !== null
              ? h(
                  'div',
                  { className: 'dbs-banner', role: 'status' },
                  h(WarningIcon, { size: 14 }),
                  h(
                    'div',
                    { className: 'dbs-banner-main' },
                    h('div', { className: 'dbs-banner-title' }, tr('popover.staleTitle', 'This status may be out of date')),
                    h('div', { className: 'dbs-banner-detail' }, tr('popover.staleDetail', 'Refresh failed: {message}', { message: failure.message })),
                  ),
                )
              : null,
            h(
              'div',
              { className: 'dbs-meta' },
              h(
                'div',
                { className: 'dbs-meta-line' },
                h('span', { className: 'dbs-meta-key' }, tr('popover.repo', 'Repository')),
                h('span', { className: 'dbs-meta-value', title: git.repoRoot ?? undefined }, git.repoName ?? '—'),
                h('span', { className: 'dbs-meta-dim' }, `· ${git.shortHead ?? tr('popover.noCommit', 'No commits yet')}`),
              ),
              typeof git.repoRoot === 'string' && git.repoRoot !== ''
                ? h('span', { className: 'dbs-meta-path', title: git.repoRoot }, parentHint(git.repoRoot))
                : null,
              h('div', { className: 'dbs-meta-line' }, upstreamLine),
              h('div', { className: 'dbs-meta-line' }, changesLine),
              git.detached === true
                ? h('div', { className: 'dbs-meta-dim' }, tr('popover.detachedNote', 'HEAD does not point to any branch.'))
                : null,
            ),
            notice !== null
              ? h('div', { className: 'dbs-notice', role: 'status' }, h('span', { 'aria-hidden': 'true' }, '✓'), h('span', null, notice))
              : null,
            h('hr', { className: 'dbs-divider' }),
            h(
              'div',
              { className: 'dbs-search-wrap' },
              h(
                'div',
                { className: 'dbs-search' },
                h(SearchIcon, { size: 14 }),
                h('input', {
                  ref: searchInputRef,
                  type: 'search',
                  'aria-label': tr('branches.search', 'Search or switch to another branch…'),
                  placeholder: tr('branches.search', 'Search or switch to another branch…'),
                  value: branchQuery,
                  autoComplete: 'off',
                  spellCheck: false,
                  disabled: switching,
                  onChange: (event) => { setBranchQuery(event.currentTarget.value); setSwitchError(null) },
                }),
              ),
            ),
            switching
              ? h(
                  'div',
                  { className: 'dbs-branch-note dbs-state-row', role: 'status' },
                  h('span', { className: 'dbs-spinner', 'aria-hidden': true }),
                  h('span', null, tr('branches.switchingTo', 'Switching to {branch}…', { branch: switchTarget })),
                )
              : null,
            switchError !== null
              ? h('div', { className: 'dbs-form-error', role: 'alert', style: { marginTop: '8px' } }, switchError)
              : null,
            h('div', { className: 'dbs-branch-scroll' }, branchListContent),
            h('div', { className: 'dbs-form-hint', style: { marginTop: '8px' } }, tr('branches.tip', 'Click a branch to switch. If local changes conflict, Git refuses and nothing is discarded.')),
            h(
              'div',
              { className: 'dbs-foot' },
              h(
                'div',
                { className: 'dbs-actions', style: { marginLeft: 'auto' } },
                typeof git.branch === 'string' && git.branch !== ''
                  ? h(
                      'button',
                      { type: 'button', className: 'dbs-btn', onClick: onCopy, disabled: switching, title: tr('popover.copy', 'Copy branch') },
                      copied === 'copied'
                        ? tr('popover.copied', 'Copied')
                        : copied === 'failed'
                          ? tr('popover.copyFailed', 'Copy failed')
                          : tr('popover.copy', 'Copy branch'),
                    )
                  : null,
                refreshButton,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dbs-btn dbs-btn-accent',
                    onClick: openWorktreeView,
                    disabled: switching || git.head === null || git.head === undefined,
                    title: git.head === null || git.head === undefined
                      ? tr('worktree.noCommit', 'This repository has no commits yet, so a worktree cannot be created.')
                      : undefined,
                  },
                  tr('details.newWorktree', 'New worktree…'),
                ),
              ),
            ),
          )
        }

        const dialogLabel = view === 'changes'
          ? tr('changes.title', 'Working tree changes')
          : view === 'diff'
            ? tr('diff.title', 'File diff')
            : view === 'worktree'
              ? tr('worktree.title', 'New worktree')
              : tr('popover.title', 'Current branch')
        popover = h(
          'div',
          {
            ref: popoverRef,
            id: popoverId,
            className: 'dbs-popover',
            role: 'dialog',
            'aria-label': dialogLabel,
            'data-dbs-popover': '',
            tabIndex: -1,
            style: pos === null ? { left: '-9999px', top: '-9999px' } : { left: `${pos.left}px`, top: `${pos.top}px` },
          },
          body,
        )
      }

      return h(
        'span',
        { className: 'dbs-root', 'data-dbs-root': '' },
        h('style', { key: 'style' }, CSS),
        trigger,
        popover !== null ? (Portal !== null ? h(Portal, { key: 'portal' }, popover) : popover) : null,
      )
    }

    /**
     * @param {import('@deepseek-ai/cordis').Context} ctx Client plugin context.
     * @returns {void}
     */
    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dsh-branch-status: dictionaries',
      )

      ctx.effect(
        () => ctx.slots.inject('conversation.hero.options', () =>
          ctx.slots.register(
            {
              name: 'conversation.hero.options',
              id: SLOT_ID,
              order: 0,
              locale: NS,
              inject: (sessionId) => ({
                sessionId: String(sessionId),
                loadStatus: (fresh, signal) => fetchStatus(String(sessionId), fresh === true, signal),
              }),
            },
            BranchBadge,
          ),
        ),
        'dsh-branch-status: new-session branch badge',
      )
    }

    exports.inject = ['slots', 'locale']
    exports.apply = apply
    return module.exports
  },
})
