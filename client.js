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
      'popover.note': '只读 · 不会切换分支',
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
      'popover.note': 'Read-only · never switches branches',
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
  width: min(340px, calc(100vw - 16px)); max-height: min(460px, calc(100vh - 16px)); overflow: auto;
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
@media (prefers-reduced-motion: reduce) {
  .dbs-spinner, .dbs-popover, .dbs-loading { animation: none; }
  .dbs-chevron { transition: none; }
}
@media (pointer: coarse) {
  .dbs-trigger { height: 36px; padding: 0 10px; }
  .dbs-close { width: 36px; height: 36px; }
  .dbs-btn { height: 36px; padding: 0 12px; line-height: 36px; }
  .dbs-actions { gap: 8px; }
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

    /**
     * @param {unknown} error Error thrown by the status request.
     * @param {(key: string, fallback: string, vars?: object) => string} tr Translator.
     * @returns {string} Localized message.
     */
    function requestErrorText(error, tr) {
      const code = error !== null && typeof error === 'object' ? error.code : undefined
      const status = error !== null && typeof error === 'object' ? error.status : undefined
      if (code === 'session-not-found') return tr('error.session', 'The session is not ready yet. Please retry shortly.')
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
      if (info.code === 'timeout') return tr('error.timeout', 'Git timed out. The repository may be large or the disk busy.')
      if (info.code === 'git-unavailable') return tr('error.unavailable', 'No Git executable was found.')
      if (info.code === 'output-too-large') return tr('error.generic', 'Could not read the current branch.')
      if (typeof info.message === 'string' && info.message !== '') return info.message
      return tr('error.generic', 'Could not read the current branch.')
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

      const triggerRef = useRef(null)
      const popoverRef = useRef(null)
      const requestSeq = useRef(0)
      const controllerRef = useRef(null)
      const alive = useRef(true)
      const copiedTimer = useRef(null)
      const loadRef = useRef(null)
      const infoRef = useRef(null)
      infoRef.current = info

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

      // Mounted flag, plus aborting whatever request is still in flight.
      useEffect(() => {
        alive.current = true
        return () => {
          alive.current = false
          requestSeq.current += 1
          if (controllerRef.current !== null) controllerRef.current.abort()
          if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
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
          const popover = popoverRef.current
          if (popover === null) return
          try {
            popover.focus({ preventScroll: true })
          } catch {
            popover.focus()
          }
        })
        return () => cancelAnimationFrame(frame)
      }, [open])

      // Clear copy feedback when the popover closes.
      useEffect(() => {
        if (open) return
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
      }, [open, info, error, refreshing])

      const onTrigger = () => {
        if (open) {
          setOpen(false)
          return
        }
        setOpen(true)
        setCopied(null)
        // The badge may have been resting for a while: read the checkout again.
        loadRef.current(true, { silent: true })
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
            hint: code === 'session-not-found' || status === 401 || status === 403 || networkFailure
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
              h('span', { className: 'dbs-note' }, tr('popover.note', 'Read-only · never switches branches')),
              h('div', { className: 'dbs-actions' }, refreshButton),
            ),
          )
        } else {
          const Row = (key, label, value) => h(
            'div',
            { className: 'dbs-row', key },
            h('span', { className: 'dbs-label' }, label),
            h('div', { className: 'dbs-value' }, value),
          )
          const rows = []
          rows.push(
            Row(
              'repo',
              tr('popover.repo', 'Repository'),
              h(
                React.Fragment,
                null,
                h('span', { className: 'dbs-value-main' }, git.repoName ?? '—'),
                typeof git.repoRoot === 'string' && git.repoRoot !== ''
                  ? h('span', { className: 'dbs-sub dbs-mono dbs-path', title: git.repoRoot }, parentHint(git.repoRoot))
                  : null,
              ),
            ),
          )
          rows.push(
            Row(
              'commit',
              tr('popover.commit', 'Latest commit'),
              h(
                'span',
                { className: git.shortHead !== null && git.shortHead !== undefined ? 'dbs-mono' : 'dbs-muted' },
                git.shortHead ?? tr('popover.noCommit', 'No commits yet'),
              ),
            ),
          )

          let upstreamValue
          if (typeof git.upstream === 'string' && git.upstream !== '') {
            const syncText = ahead > 0 && behind > 0
              ? tr('popover.diverged', '{ahead} ahead, {behind} behind', { ahead, behind })
              : ahead > 0
                ? tr('popover.aheadOnly', '{count} commits ahead', { count: ahead })
                : behind > 0
                  ? tr('popover.behindOnly', '{count} commits behind', { count: behind })
                  : tr('popover.synced', 'Up to date with upstream')
            upstreamValue = h(
              React.Fragment,
              null,
              h('span', { className: 'dbs-mono dbs-value-main' }, breakable(git.upstream)),
              h('span', { className: 'dbs-sub' }, syncText),
              h('span', { className: 'dbs-sub' }, tr('popover.trackNote', 'Ahead/behind uses local remote-tracking refs.')),
            )
          } else {
            upstreamValue = h('span', { className: 'dbs-muted' }, tr('popover.noUpstream', 'No upstream branch'))
          }
          rows.push(Row('upstream', tr('popover.upstream', 'Upstream'), upstreamValue))

          const staged = Number(git.staged) || 0
          const unstaged = Number(git.unstaged) || 0
          const conflicted = Number(git.conflicted) || 0
          const untracked = Number(git.untracked) || 0
          let changesValue
          if (staged + unstaged + conflicted + untracked === 0) {
            changesValue = h('span', { className: 'dbs-clean' }, tr('popover.clean', 'Clean, no uncommitted changes'))
          } else {
            const chips = []
            if (conflicted > 0) chips.push(h('span', { key: 'conflicted', className: 'dbs-chip dbs-chip-warn' }, tr('popover.conflicted', '{count} conflicted', { count: conflicted })))
            if (staged > 0) chips.push(h('span', { key: 'staged', className: 'dbs-chip' }, tr('popover.staged', '{count} staged', { count: staged })))
            if (unstaged > 0) chips.push(h('span', { key: 'unstaged', className: 'dbs-chip' }, tr('popover.unstaged', '{count} unstaged', { count: unstaged })))
            if (untracked > 0) chips.push(h('span', { key: 'untracked', className: 'dbs-chip' }, tr('popover.untracked', '{count} untracked', { count: untracked })))
            changesValue = h('div', { className: 'dbs-chips' }, chips)
          }
          rows.push(Row('changes', tr('popover.changes', 'Working tree'), changesValue))

          const badges = []
          if (git.isWorktree === true) {
            badges.push(h('span', { key: 'worktree', className: 'dbs-badge', title: tr('popover.worktreeTitle', 'This directory is a Git worktree linked to a main repository.') }, tr('popover.worktree', 'Linked worktree')))
          }
          if (git.detached === true) {
            badges.push(h('span', { key: 'detached', className: 'dbs-badge dbs-badge-warn' }, tr('popover.detachedBadge', 'Detached HEAD')))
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
            h('div', { className: 'dbs-rows' }, rows),
            git.detached === true
              ? h('div', { className: 'dbs-sub' }, tr('popover.detachedNote', 'HEAD does not point to any branch.'))
              : null,
            h(
              'div',
              { className: 'dbs-foot' },
              h('span', { className: 'dbs-note' }, tr('popover.note', 'Read-only · never switches branches')),
              h(
                'div',
                { className: 'dbs-actions' },
                typeof git.branch === 'string' && git.branch !== ''
                  ? h(
                      'button',
                      { type: 'button', className: 'dbs-btn', onClick: onCopy, title: tr('popover.copy', 'Copy branch') },
                      copied === 'copied'
                        ? tr('popover.copied', 'Copied')
                        : copied === 'failed'
                          ? tr('popover.copyFailed', 'Copy failed')
                          : tr('popover.copy', 'Copy branch'),
                    )
                  : null,
                refreshButton,
              ),
            ),
          )
        }

        popover = h(
          'div',
          {
            ref: popoverRef,
            id: popoverId,
            className: 'dbs-popover',
            role: 'dialog',
            'aria-label': tr('popover.title', 'Current branch'),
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
