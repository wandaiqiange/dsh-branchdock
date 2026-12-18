/**
 * Read-only Git inspection for the New Session branch badge.
 *
 * One `git status --porcelain=v2 --branch` call yields the checked-out branch,
 * the HEAD commit, the upstream's ahead/behind counts and the change summary.
 * A second `git rev-parse` only names the repository root and tells a linked
 * worktree from the main checkout. Nothing here writes to the repository.
 */
import { execFile } from 'node:child_process'
import { realpathSync, statSync } from 'node:fs'
import path from 'node:path'

export const DEFAULT_GIT_COMMAND = 'git'
export const DEFAULT_TIMEOUT_MS = 5000
export const MAX_OUTPUT_BYTES = 8 * 1024 * 1024
const MAX_MESSAGE_LENGTH = 320

/** Variables that could redirect Git to a repository other than the one in `cwd`. */
const LOCATION_VARIABLES = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_COMMON_DIR',
  'GIT_NAMESPACE',
  'GIT_PREFIX',
  'GIT_CEILING_DIRECTORIES',
  'GIT_DISCOVERY_ACROSS_FILESYSTEM',
]

/**
 * Environment for a read-only Git query: no inherited repository selector, no
 * optional index lock, no prompts, no pager and no lazy object fetching.
 * @returns {NodeJS.ProcessEnv} A fresh environment object.
 */
function gitEnvironment() {
  const env = { ...process.env }
  for (const key of LOCATION_VARIABLES) delete env[key]
  env.GIT_OPTIONAL_LOCKS = '0'
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_PAGER = 'cat'
  env.GIT_NO_LAZY_FETCH = '1'
  env.LC_ALL = 'C'
  return env
}

/**
 * @param {unknown} error An error thrown by a caller.
 * @returns {string} A single-line message bounded for the wire.
 */
export function safeMessage(error) {
  const raw = error instanceof Error ? error.message : String(error ?? 'unknown error')
  const first = raw.split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? 'unknown error'
  return first.slice(0, MAX_MESSAGE_LENGTH)
}

/**
 * Check that the Session's recorded directory still exists before spawning Git.
 * A removed worktree or project directory must not be reported as missing Git.
 * @param {string} cwd Session working directory.
 * @returns {{ kind: 'error', code: string, message: string } | null} Error result, or null when usable.
 */
function missingDirectoryError(cwd) {
  if (typeof cwd !== 'string' || cwd === '') {
    return { kind: 'error', code: 'no-directory', message: 'No working directory is recorded for this session' }
  }
  try {
    if (!statSync(cwd).isDirectory()) {
      return { kind: 'error', code: 'directory-missing', message: 'The working directory of this session no longer exists' }
    }
  } catch {
    return { kind: 'error', code: 'directory-missing', message: 'The working directory of this session no longer exists' }
  }
  return null
}

/**
 * @param {string} stderr Git's diagnostic stream.
 * @param {string | undefined} fallback Message to use when stderr is empty.
 * @returns {string} The first useful diagnostic line.
 */
function diagnostic(stderr, fallback) {
  const first = String(stderr ?? '').split(/\r?\n/).map(line => line.trim()).find(Boolean)
  const message = first ?? fallback ?? 'git failed'
  return message.slice(0, MAX_MESSAGE_LENGTH)
}

/**
 * Run Git without a shell, in a bounded child process.
 * @param {string} cwd Directory to query.
 * @param {readonly string[]} args Arguments after the global `-C <cwd>`.
 * @param {{ gitCommand?: string, timeoutMs?: number, okExitCodes?: readonly number[] }} options Executable, deadline, and non-zero exits to accept (for `git diff --no-index`).
 * @returns {Promise<{ ok: true, stdout: string } | { ok: false, code: 'timeout' | 'output-too-large' | 'git-unavailable' | 'exit', stderr: string, message: string }>} Outcome.
 */
export function runGit(cwd, args, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== ''
    ? options.gitCommand
    : DEFAULT_GIT_COMMAND
  const requestedTimeout = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS
  const timeoutMs = Math.max(1, Math.floor(requestedTimeout))
  const argv = ['--no-optional-locks', '-C', cwd, ...args]
  return new Promise((resolve) => {
    execFile(gitCommand, argv, {
      cwd,
      env: gitEnvironment(),
      encoding: 'utf8',
      timeout: timeoutMs,
      maxBuffer: MAX_OUTPUT_BYTES,
      windowsHide: true,
      shell: false,
    }, (error, stdout, stderr) => {
      if (error === null || error === undefined) {
        resolve({ ok: true, stdout: String(stdout ?? '') })
        return
      }
      const text = String(stderr ?? '')
      if (error.killed || error.signal) {
        resolve({ ok: false, code: 'timeout', stderr: text, message: `git did not answer within ${timeoutMs} ms` })
        return
      }
      if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
        resolve({ ok: false, code: 'output-too-large', stderr: text, message: 'git produced more output than the badge can read' })
        return
      }
      if (typeof error.code === 'number' && Array.isArray(options.okExitCodes) && options.okExitCodes.includes(error.code)) {
        resolve({ ok: true, stdout: String(stdout ?? '') })
        return
      }
      if (typeof error.code === 'string') {
        // ENOENT (no such git executable or cwd), EACCES, and other spawn errors.
        resolve({ ok: false, code: 'git-unavailable', stderr: text, message: diagnostic(text, safeMessage(error)) })
        return
      }
      resolve({ ok: false, code: 'exit', stderr: text, message: diagnostic(text, safeMessage(error)) })
    })
  })
}

/**
 * Parse the output of `git status --porcelain=v2 --branch`.
 *
 * Recognized records: branch headers (`# branch.*`), ordinary and renamed
 * changes (`1 `, `2 `), unmerged entries (`u `), and untracked entries (`? `).
 * Path text is never interpreted, only the two status characters are read.
 *
 * @param {string} text Porcelain v2 output.
 * @returns {{
 *   branch: string | null, head: string | null, shortHead: string | null, detached: boolean,
 *   upstream: string | null, ahead: number, behind: number,
 *   staged: number, unstaged: number, conflicted: number, untracked: number, changed: number,
 * }} Parsed checkout state. `changed` counts tracked files with any change; `staged` and
 *   `unstaged` count the two index sides separately, so one file may count in both.
 */
export function parsePorcelainV2(text) {
  const state = {
    branch: null,
    head: null,
    detached: false,
    upstream: null,
    ahead: 0,
    behind: 0,
    staged: 0,
    unstaged: 0,
    conflicted: 0,
    untracked: 0,
    changed: 0,
  }
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (raw === '') continue
    if (raw.startsWith('# branch.oid ')) {
      const oid = raw.slice('# branch.oid '.length).trim()
      state.head = oid === '' || oid === '(initial)' ? null : oid
      continue
    }
    if (raw.startsWith('# branch.head ')) {
      const head = raw.slice('# branch.head '.length).trim()
      state.detached = head === '(detached)'
      state.branch = state.detached || head === '' ? null : head
      continue
    }
    if (raw.startsWith('# branch.upstream ')) {
      const upstream = raw.slice('# branch.upstream '.length).trim()
      state.upstream = upstream === '' ? null : upstream
      continue
    }
    if (raw.startsWith('# branch.ab ')) {
      const match = /^\+(\d+) -(\d+)$/.exec(raw.slice('# branch.ab '.length).trim())
      if (match !== null) {
        state.ahead = Number(match[1])
        state.behind = Number(match[2])
      }
      continue
    }
    if (raw.startsWith('1 ') || raw.startsWith('2 ')) {
      // `1 <XY> ...` or `2 <XY> ...`: the second token is the index/worktree status pair.
      const xy = raw.split(' ', 3)[1] ?? '..'
      if (xy[0] !== undefined && xy[0] !== '.') state.staged += 1
      if (xy[1] !== undefined && xy[1] !== '.') state.unstaged += 1
      state.changed += 1
      continue
    }
    if (raw.startsWith('u ')) {
      state.conflicted += 1
      state.changed += 1
      continue
    }
    if (raw.startsWith('? ')) {
      state.untracked += 1
    }
  }
  return {
    branch: state.branch,
    head: state.head,
    shortHead: state.head === null ? null : state.head.slice(0, 7),
    detached: state.detached,
    upstream: state.upstream,
    ahead: state.ahead,
    behind: state.behind,
    staged: state.staged,
    unstaged: state.unstaged,
    conflicted: state.conflicted,
    untracked: state.untracked,
    changed: state.changed,
  }
}

/**
 * Inspect the checkout that contains `cwd`.
 * @param {string} cwd The Session's working directory.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and deadline.
 * @returns {Promise<
 *   | { kind: 'git', repoRoot: string | null, repoName: string | null, isWorktree: boolean,
 *       branch: string | null, head: string | null, shortHead: string | null, detached: boolean,
 *       upstream: string | null, ahead: number, behind: number,
 *       staged: number, unstaged: number, conflicted: number, untracked: number, changed: number }
 *   | { kind: 'notGit' }
 *   | { kind: 'error', code: string, message: string }
 * >} Status to show; `notGit` stays silent in the UI.
 */
export async function inspectGitStatus(cwd, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== ''
    ? options.gitCommand
    : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS
  const missing = missingDirectoryError(cwd)
  if (missing !== null) return missing
  const status = await runGit(cwd, [
    '-c', 'core.quotepath=false',
    'status', '--porcelain=v2', '--branch', '--untracked-files=normal',
  ], { gitCommand, timeoutMs })
  if (!status.ok) {
    if (status.code === 'exit' && /not a git repository|must be run in a work tree/i.test(status.stderr)) {
      return { kind: 'notGit' }
    }
    return { kind: 'error', code: status.code, message: status.message }
  }
  const parsed = parsePorcelainV2(status.stdout)

  // Repository root and whether the checkout is a linked worktree. This is
  // display context only: failure to read it leaves the branch information intact.
  let repoRoot = null
  let repoName = null
  let isWorktree = false
  const rev = await runGit(cwd, ['rev-parse', '--show-toplevel', '--git-dir', '--git-common-dir'], { gitCommand, timeoutMs })
  if (rev.ok) {
    const lines = rev.stdout.split(/\r?\n/)
    if (typeof lines[0] === 'string' && lines[0] !== '') {
      repoRoot = path.normalize(lines[0])
      try {
        // Git can report a Windows 8.3 short path; show the real checkout path.
        repoRoot = realpathSync.native(repoRoot)
      } catch {
        // Keep Git's answer when the real path cannot be resolved.
      }
      const name = path.basename(repoRoot)
      repoName = name === '' ? null : name
    }
    if (typeof lines[1] === 'string' && lines[1] !== '' && typeof lines[2] === 'string' && lines[2] !== '') {
      isWorktree = path.resolve(cwd, lines[1]) !== path.resolve(cwd, lines[2])
      if (isWorktree) {
        // The top-level of a linked worktree is its own checkout directory.
        // Name the repository after the main checkout that owns the shared Git dir.
        const mainCheckout = path.basename(path.dirname(path.resolve(cwd, lines[2])))
        if (mainCheckout !== '') repoName = mainCheckout
      }
    }
  }
  return { kind: 'git', repoRoot, repoName, isWorktree, ...parsed }
}

/**
 * Parse the NUL-delimited records of `git status --porcelain=v2 -z --untracked-files=all`.
 * Paths are returned verbatim (no Git quoting), which keeps spaces and non-ASCII names usable
 * for later `git diff -- <path>` calls. Records of ignored entries are skipped.
 *
 * @param {string} text Raw NUL-delimited porcelain v2 output.
 * @param {number} [limit] Largest number of file entries returned.
 * @returns {{ files: Array<{ path: string, origPath: string | null, status: string, staged: boolean, unstaged: boolean, conflicted: boolean, untracked: boolean }>, total: number, truncated: boolean }} File list, total record count, and whether the list was cut at `limit`.
 */
export function parseWorkingTreeFiles(text, limit = 500) {
  const max = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 500
  const tokens = String(text ?? '').split('\0')
  const files = []
  let total = 0
  const push = (file) => {
    total += 1
    if (files.length < max) files.push(file)
  }
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token === '' || token.startsWith('# ') || token.startsWith('! ')) continue
    if (token.startsWith('? ')) {
      push({ path: token.slice(2), origPath: null, status: '?', staged: false, unstaged: false, conflicted: false, untracked: true })
      continue
    }
    if (token.startsWith('1 ') || token.startsWith('2 ')) {
      const parts = token.split(' ')
      const xy = parts[1] ?? '..'
      const renamed = token.startsWith('2 ')
      // `1 <XY> <sub> <mH> <mI> <mW> <hH> <hI> <path>`
      // `2 <XY> <sub> <mH> <mI> <mW> <hH> <hI> <X><score> <path>\0<origPath>`
      const pathStart = renamed ? 9 : 8
      const filePath = parts.slice(pathStart).join(' ')
      if (filePath === '') continue
      let origPath = null
      if (renamed) {
        origPath = tokens[index + 1] ?? null
        index += 1
      }
      const x = xy[0] ?? '.'
      const y = xy[1] ?? '.'
      push({
        path: filePath,
        origPath,
        status: x !== '.' ? x : y !== '.' ? y : 'M',
        staged: x !== '.',
        unstaged: y !== '.',
        conflicted: false,
        untracked: false,
      })
      continue
    }
    if (token.startsWith('u ')) {
      // `u <XY> <sub> <m1> <m2> <m3> <mW> <h1> <h2> <h3> <path>`
      const filePath = token.split(' ').slice(10).join(' ')
      if (filePath === '') continue
      push({ path: filePath, origPath: null, status: 'U', staged: false, unstaged: false, conflicted: true, untracked: false })
    }
  }
  return { files, total, truncated: total > files.length }
}

/**
 * Parse `git for-each-ref --format=%(refname) %(objectname:short) %(symref)`.
 * Symbolic refs such as `refs/remotes/origin/HEAD` are left out.
 * @param {string} text Ref lines.
 * @returns {{ local: Array<{ ref: string, name: string, commit: string }>, remotes: Array<{ ref: string, name: string, commit: string }> }} Local branches under `refs/heads/` and remote-tracking branches under `refs/remotes/`.
 */
export function parseBranchRefs(text) {
  const local = []
  const remotes = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (raw.trim() === '') continue
    const parts = raw.trim().split(' ')
    const ref = parts[0] ?? ''
    const commit = parts[1] ?? ''
    const symref = parts[2] ?? ''
    if (symref !== '' || !ref.startsWith('refs/')) continue
    if (ref.startsWith('refs/heads/')) {
      local.push({ ref, name: ref.slice('refs/heads/'.length), commit })
    } else if (ref.startsWith('refs/remotes/')) {
      remotes.push({ ref, name: ref.slice('refs/remotes/'.length), commit })
    }
  }
  return { local, remotes }
}

/**
 * @param {unknown} stdout Git's rev-parse top-level output.
 * @returns {string} Normalized checkout root, using the real Windows path when possible.
 */
function checkoutRootOf(stdout) {
  const first = String(stdout ?? '').split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? ''
  let root = path.normalize(first)
  try {
    root = realpathSync.native(root)
  } catch {
    // Keep Git's answer when the real path cannot be resolved.
  }
  return root
}

/**
 * List local and remote-tracking branches of the checkout containing `cwd`.
 * Read-only.
 * @param {string} cwd Session working directory.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and deadline.
 * @returns {Promise<{ kind: 'branches', local: Array<{ ref: string, name: string, commit: string }>, remotes: Array<{ ref: string, name: string, commit: string }> } | { kind: 'notGit' } | { kind: 'error', code: string, message: string }>} Branch listing.
 */
export async function listBranches(cwd, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== '' ? options.gitCommand : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS
  const missing = missingDirectoryError(cwd)
  if (missing !== null) return missing
  const top = await runGit(cwd, ['rev-parse', '--show-toplevel'], { gitCommand, timeoutMs })
  if (!top.ok) {
    if (top.code === 'exit' && /not a git repository|must be run in a work tree/i.test(top.stderr)) return { kind: 'notGit' }
    return { kind: 'error', code: top.code, message: top.message }
  }
  const root = checkoutRootOf(top.stdout)
  const refs = await runGit(root, [
    'for-each-ref', '--sort=refname',
    '--format=%(refname) %(objectname:short) %(symref)',
    'refs/heads', 'refs/remotes',
  ], { gitCommand, timeoutMs })
  if (!refs.ok) return { kind: 'error', code: refs.code, message: refs.message }
  return { kind: 'branches', ...parseBranchRefs(refs.stdout) }
}

/**
 * List the working tree's uncommitted changes with verbatim paths.
 * Read-only; untracked files are expanded (not collapsed to directories).
 * @param {string} cwd Session working directory.
 * @param {{ gitCommand?: string, timeoutMs?: number, limit?: number }} options Executable, deadline, and file limit.
 * @returns {Promise<{ kind: 'changes', repoRoot: string, files: Array<object>, total: number, truncated: boolean } | { kind: 'notGit' } | { kind: 'error', code: string, message: string }>} Changes.
 */
export async function readWorkingTreeChanges(cwd, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== '' ? options.gitCommand : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS
  const missing = missingDirectoryError(cwd)
  if (missing !== null) return missing
  const top = await runGit(cwd, ['rev-parse', '--show-toplevel'], { gitCommand, timeoutMs })
  if (!top.ok) {
    if (top.code === 'exit' && /not a git repository|must be run in a work tree/i.test(top.stderr)) return { kind: 'notGit' }
    return { kind: 'error', code: top.code, message: top.message }
  }
  const root = checkoutRootOf(top.stdout)
  const status = await runGit(root, [
    '-c', 'core.quotepath=false',
    'status', '--porcelain=v2', '-z', '--untracked-files=all',
  ], { gitCommand, timeoutMs })
  if (!status.ok) {
    if (status.code === 'exit' && /not a git repository|must be run in a work tree/i.test(status.stderr)) return { kind: 'notGit' }
    return { kind: 'error', code: status.code, message: status.message }
  }
  const parsed = parseWorkingTreeFiles(status.stdout, options.limit ?? 500)
  return { kind: 'changes', repoRoot: root, ...parsed }
}

/**
 * Read the textual diff of one file that is part of the current working tree
 * changes. The path must name a file in the status listing; arbitrary paths
 * and `..` traversal are refused. Read-only.
 * @param {string} cwd Session working directory.
 * @param {string} filePath Repo-relative path from `readWorkingTreeChanges`.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and deadline.
 * @returns {Promise<object>} `{ kind: 'diff', patch, truncated, binary, ... }`, an inspection error, or `{ kind: 'notGit' }`.
 */
export async function readFileDiff(cwd, filePath, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== '' ? options.gitCommand : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS
  if (typeof filePath !== 'string' || filePath === '' || filePath.includes('\0')) {
    return { kind: 'error', code: 'invalid-path', message: 'A changed file path is required' }
  }
  const changes = await readWorkingTreeChanges(cwd, { gitCommand, timeoutMs })
  if (changes.kind !== 'changes') return changes
  const file = changes.files.find((entry) => entry.path === filePath)
  if (file === undefined) {
    return { kind: 'error', code: 'unknown-file', message: 'The file is not part of the current changes' }
  }
  const resolved = path.resolve(changes.repoRoot, filePath)
  const relative = path.relative(changes.repoRoot, resolved)
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    return { kind: 'error', code: 'invalid-path', message: 'The file path is outside the repository' }
  }
  let args
  if (file.untracked) {
    args = ['-c', 'core.quotepath=false', 'diff', '--no-index', '--no-color', '--no-ext-diff', '--', '/dev/null', file.path]
  } else {
    const head = await runGit(changes.repoRoot, ['rev-parse', '--verify', '--quiet', 'HEAD'], { gitCommand, timeoutMs })
    args = head.ok
      ? ['-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--no-textconv', 'HEAD', '--', file.path]
      : ['-c', 'core.quotepath=false', 'diff', '--cached', '--no-color', '--no-ext-diff', '--no-textconv', '--', file.path]
  }
  // `git diff --no-index` exits 1 when the two files differ; that is success for an untracked file's patch.
  const result = await runGit(changes.repoRoot, args, { gitCommand, timeoutMs, okExitCodes: file.untracked ? [0, 1] : [0] })
  if (!result.ok) return { kind: 'error', code: result.code, message: result.message }
  const MAX_DIFF_CHARS = 60000
  const raw = result.stdout
  const binary = /\bBinary files .* differ\b/.test(raw) || raw.includes('GIT binary patch')
  return {
    kind: 'diff',
    path: file.path,
    origPath: file.origPath,
    status: file.status,
    staged: file.staged,
    unstaged: file.unstaged,
    conflicted: file.conflicted,
    untracked: file.untracked,
    patch: raw.length > MAX_DIFF_CHARS ? raw.slice(0, MAX_DIFF_CHARS) : raw,
    truncated: raw.length > MAX_DIFF_CHARS,
    binary,
  }
}

/**
 * Switch the checkout containing `cwd` to a local branch, or create and
 * switch to a local tracking branch for a remote-tracking ref. The target ref
 * must exist in the current repository's branch listing. No force, discard,
 * reset or stash option is ever passed: Git refuses a switch that would
 * overwrite local changes. The switch may take longer than a read, so it gets
 * at least 60 seconds even when the read deadline is shorter.
 *
 * @param {string} cwd Session working directory.
 * @param {string} ref Full ref: `refs/heads/<name>` or `refs/remotes/<remote>/<branch>`.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and read deadline.
 * @returns {Promise<{ kind: 'switched', branch: string, ref: string, tracking: boolean } | { kind: 'error', code: string, message: string }>} Outcome.
 */
export async function switchBranch(cwd, ref, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== '' ? options.gitCommand : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS
  const missing = missingDirectoryError(cwd)
  if (missing !== null) return missing
  if (typeof ref !== 'string' || ref === '' || /[\s\0]/.test(ref) || ref.length > 500) {
    return { kind: 'error', code: 'switch-invalid-branch', message: 'A branch must be selected' }
  }
  const branches = await listBranches(cwd, { gitCommand, timeoutMs })
  if (branches.kind === 'notGit') {
    return { kind: 'error', code: 'switch-not-git', message: 'This workspace is not inside a Git repository' }
  }
  if (branches.kind !== 'branches') return branches

  let localName
  let startPoint = null
  let trackingRef = null
  if (ref.startsWith('refs/heads/')) {
    const found = branches.local.find(branch => branch.ref === ref)
    if (found === undefined) {
      return { kind: 'error', code: 'switch-branch-not-found', message: 'The selected local branch no longer exists' }
    }
    localName = found.name
  } else if (ref.startsWith('refs/remotes/')) {
    const found = branches.remotes.find(branch => branch.ref === ref)
    if (found === undefined) {
      return { kind: 'error', code: 'switch-branch-not-found', message: 'The selected remote branch no longer exists' }
    }
    const slash = found.name.indexOf('/')
    const suffix = slash >= 0 ? found.name.slice(slash + 1) : ''
    if (suffix === '' || suffix.startsWith('-')) {
      return { kind: 'error', code: 'switch-invalid-branch', message: 'The remote branch cannot be used as a local branch name' }
    }
    if (branches.local.some(branch => branch.name === suffix)) {
      return { kind: 'error', code: 'switch-local-exists', message: `A local branch named ${suffix} already exists; select it under Local branches` }
    }
    localName = suffix
    startPoint = found.name
    trackingRef = found.ref
  } else {
    return { kind: 'error', code: 'switch-invalid-branch', message: 'A branch must be selected' }
  }
  if (localName.startsWith('-')) {
    return { kind: 'error', code: 'switch-invalid-branch', message: 'Invalid branch name' }
  }

  // git switch is deliberate: no --force, --discard-changes, --merge or --orphan.
  // If local changes conflict, Git exits non-zero and leaves the checkout unchanged.
  const args = startPoint === null
    ? ['switch', localName]
    : ['switch', '--create', localName, '--track', startPoint]
  const result = await runGit(cwd, args, { gitCommand, timeoutMs: Math.max(timeoutMs, 60000) })
  if (!result.ok) {
    if (result.code === 'exit') return { kind: 'error', code: 'switch-failed', message: result.message }
    return { kind: 'error', code: result.code, message: result.message }
  }
  return { kind: 'switched', branch: localName, ref, tracking: trackingRef !== null }
}
